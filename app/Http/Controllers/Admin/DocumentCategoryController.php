<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreDocumentCategoryRequest;
use App\Http\Requests\Admin\UpdateDocumentCategoryRequest;
use App\Models\Category;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DocumentCategoryController extends Controller
{
    /**
     * Validasi identitas admin dan kepemilikan bidang
     */
    private function resolveAdminBidang(Request $request): string
    {
        /** @var User|null $admin */
        $admin = $request->user();

        if (!$admin || $admin->role !== 'admin' || !is_string($admin->bidang) || trim($admin->bidang) === '') {
            abort(403, 'Akses ditolak. Akun admin tidak memiliki penetapan bidang yang sah.');
        }

        return trim($admin->bidang);
    }

    /**
     * Menampilkan daftar kategori aktif dan nonaktif sesuai bidang admin
     */
    public function index(Request $request): Response
    {
        $bidang = $this->resolveAdminBidang($request);

        $categories = Category::query()
            ->where('bidang', $bidang)
            ->withCount('documents')
            ->orderByDesc('created_at')
            ->get()
            ->map(function ($category) {
                /** @var Category $category */
                return [
                    'id' => $category->id,
                    'name' => $category->name,
                    'documents_count' => (int) ($category->documents_count ?? 0),
                    'is_active' => (bool) $category->is_active,
                    'created_at' => $category->created_at?->toIso8601String(),
                    'deactivated_at' => $category->deactivated_at?->toIso8601String(),
                ];
            })
            ->values();

        return Inertia::render('Admin/DocumentManagement/Categories/Index', [
            'categories' => $categories,
            'bidang' => $bidang,
        ]);
    }

    /**
     * Simpan kategori baru sesuai masing masing bidang admin
     */
    public function store(StoreDocumentCategoryRequest $request): RedirectResponse
    {
        $bidang = $this->resolveAdminBidang($request);
        $validated = $request->validated();

        $category = DB::transaction(function () use ($bidang, $validated): Category {
            return Category::create([
                'bidang' => $bidang,
                'name' => $validated['name'],
                'is_active' => true,
                'deactivated_at' => null,
            ]);
        });

        return redirect()
            ->route('admin.document-management.categories.index')
            ->with('success', "Kategori \"{$category->name}\" berhasil ditambahkan.");
    }

    /**
     * Perbarui nama kategori
     */
    public function update(UpdateDocumentCategoryRequest $request, string $category): RedirectResponse
    {
        $bidang = $this->resolveAdminBidang($request);
        $validated = $request->validated();

        $updatedCategory = DB::transaction(function () use ($bidang, $validated, $category): Category {
            /** @var Category $lockedCategory */
            $lockedCategory = Category::query()
                ->whereKey($category)
                ->lockForUpdate()
                ->firstOrFail();

            if (trim((string) $lockedCategory->bidang) !== $bidang) {
                abort(403, 'Anda tidak berwenang mengubah kategori milik bidang lain.');
            }

            $lockedCategory->update([
                'name' => $validated['name'],
            ]);

            return $lockedCategory;
        });

        return redirect()
            ->route('admin.document-management.categories.index')
            ->with('success', "Kategori \"{$updatedCategory->name}\" berhasil diperbarui.");
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $category): RedirectResponse
    {
        $bidang = $this->resolveAdminBidang($request);

        [$categoryName, $isNowActive] = DB::transaction(function () use ($bidang, $category): array {
            /** @var Category $lockedCategory */
            $lockedCategory = Category::query()
                ->whereKey($category)
                ->lockForUpdate()
                ->firstOrFail();

            if (trim((string) $lockedCategory->bidang) !== $bidang) {
                abort(403, 'Anda tidak berwenang mengubah status kategori milik bidang lain.');
            }

            $nextActive = !$lockedCategory->is_active;

            $lockedCategory->update([
                'is_active' => $nextActive,
                'deactivated_at' => $nextActive ? null : now(),
            ]);

            return [$lockedCategory->name, $nextActive];
        });

        $message = $isNowActive
            ? "Kategori \"{$categoryName}\" berhasil diaktifkan kembali."
            : "Kategori \"{$categoryName}\" berhasil dinonaktifkan.";

        return redirect()
            ->route('admin.document-management.categories.index')
            ->with('success', $message);
    }
}
