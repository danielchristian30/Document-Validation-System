<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeManagementController extends Controller
{
    /**
     * Memastikan pengguna yang sedang login adalah Admin
     * dan memiliki bidang yang ditetapkan.
     */
    private function resolveAdminBidang(Request $request): string
    {
        /** @var User|null $admin */
        $admin = $request->user();

        abort_unless(
            $admin && $admin->role === 'admin',
            403,
            'Akses ditolak.'
        );

        abort_if(
            blank($admin->bidang),
            403,
            'Admin belum memiliki bidang yang ditetapkan.'
        );

        return $admin->bidang;
    }

    /**
     * Memastikan target adalah employee dalam bidang
     * yang sama dengan Admin yang sedang login.
     */
    private function authorizeTargetEmployee(
        User $employee,
        string $adminBidang
    ): void {
        abort_unless(
            $employee->role === 'employee'
                && $employee->bidang === $adminBidang,
            403,
            'Anda tidak memiliki wewenang untuk mengelola pegawai dari bidang lain.'
        );
    }

    /**
     * Melakukan normalisasi input sebelum validasi.
     *
     * Name    : trim
     * Username: trim + lowercase
     * Email   : trim + lowercase
     */
    private function normalizeInput(Request $request): void
    {
        $normalized = [];

        $fields = [
            'name' => 'trim',
            'username' => 'lower',
            'email' => 'lower',
        ];

        foreach ($fields as $field => $operation) {
            $value = $request->input($field);

            // Biarkan validasi menangani input non-string.
            if (! is_string($value)) {
                continue;
            }

            $value = trim($value);

            if ($operation === 'lower') {
                $value = strtolower($value);
            }

            $normalized[$field] = $value;
        }

        $request->merge($normalized);
    }

    /**
     * Menampilkan seluruh pegawai berdasarkan bidang Admin.
     *
     * Menggunakan client-side pagination karena jumlah
     * pegawai relatif stabil dan tidak bertambah setiap hari.
     */
    public function index(Request $request): Response
    {
        $bidang = $this->resolveAdminBidang($request);

        $employees = User::query()
            ->where('role', 'employee')
            ->where('bidang', $bidang)
            ->orderBy('name')
            ->get([
                'id',
                'name',
                'username',
                'email',
                'bidang',
                'is_active',
                'created_at',
                'deactivated_at'
            ]);

        return Inertia::render('Admin/EmployeeManagement/Index', [
            'employees' => $employees,
            'bidang' => $bidang,
        ]);
    }

    /**
     * Membuat akun pegawai baru.
     */
    public function store(Request $request): RedirectResponse
    {
        $bidang = $this->resolveAdminBidang($request);

        // Normalisasi sebelum validasi.
        $this->normalizeInput($request);

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
            ],

            'username' => [
                'required',
                'string',
                'min:4',
                'max:15',
                'alpha_dash',
                Rule::unique('users', 'username'),
            ],

            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],

            'password' => [
                'required',
                'string',
                Password::min(8),
                'confirmed'
            ],
        ], [
            'username.unique' => 'Username sudah digunakan oleh akun lain.',
            'username.alpha_dash' => 'Username hanya boleh berisi huruf, angka, tanda hubung (-), dan garis bawah (_).',
            'email.unique' => 'Alamat email sudah terdaftar.',
            'password.min' => 'Password minimal harus terdiri dari 8 karakter.',
        ]);

        $employee = DB::transaction(function () use ($validated, $bidang) {
            return User::create([
                'name' => $validated['name'],
                'username' => $validated['username'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'role' => 'employee',
                'bidang' => $bidang,
                'is_active' => true,
            ]);
        });

        /*
         * Audit log created ditangani otomatis oleh
         * Spatie LogsActivity pada model User.
         *
         * Tidak perlu memanggil AuditLogger::log()
         * untuk menghindari duplikasi activity_log.
         */

        return back()->with(
            'success',
            "Pegawai {$employee->name} berhasil ditambahkan."
        );
    }

    /**
     * Memperbarui profil dan/atau password pegawai.
     */
    public function update(
        Request $request,
        User $employee
    ): RedirectResponse {
        $bidang = $this->resolveAdminBidang($request);

        // Pemeriksaan otorisasi sebelum validasi.
        $this->authorizeTargetEmployee($employee, $bidang);

        // Normalisasi sebelum validasi.
        $this->normalizeInput($request);

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
            ],

            'username' => [
                'required',
                'string',
                'min:4',
                'max:15',
                'alpha_dash',
                Rule::unique('users', 'username')
                    ->ignore($employee->id),
            ],

            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')
                    ->ignore($employee->id),
            ],

            'password' => [
                'nullable',
                'string',
                Password::min(8),
                'confirmed',
            ],
        ], [
            'username.unique' => 'Username sudah digunakan oleh akun lain.',
            'username.alpha_dash' => 'Username hanya boleh berisi huruf, angka, tanda hubung (-), dan garis bawah (_).',
            'email.unique' => 'Alamat email sudah terdaftar.',
            'password.min' => 'Password minimal harus terdiri dari 8 karakter.',
        ]);

        $result = DB::transaction(function () use (
            $employee,
            $validated,
            $bidang
        ) {
            // Ambil ulang data dengan row lock.
            $employee = User::query()
                ->lockForUpdate()
                ->findOrFail($employee->getKey());

            // Periksa kembali otorisasi target.
            $this->authorizeTargetEmployee($employee, $bidang);

            $updateData = [
                'name' => $validated['name'],
                'username' => $validated['username'],
                'email' => $validated['email'],
            ];

            // Password hanya diperbarui jika ada input baru.
            if (! empty($validated['password'])) {
                $updateData['password'] = Hash::make(
                    $validated['password']
                );
            }

            $employee->fill($updateData);

            // Periksa perubahan sebelum menyimpan.
            $dirtyFields = array_keys($employee->getDirty());

            $passwordChanged = in_array(
                'password',
                $dirtyFields,
                true
            );

            $profileFields = array_values(
                array_diff($dirtyFields, ['password'])
            );

            $profileChanged = ! empty($profileFields);

            // Simpan hanya jika ada perubahan.
            if (! empty($dirtyFields)) {
                $employee->save();
            }

            /*
             * Perubahan profil akan dicatat otomatis
             * oleh Spatie LogsActivity pada model User.
             *
             * AuditLogger hanya digunakan untuk password,
             * karena password tidak termasuk logOnly().
             */
            if ($passwordChanged) {
                AuditLogger::log(
                    'user-management',
                    "Admin mengubah password pegawai {$employee->username}.",
                    'password_changed',
                    [
                        'target_user_id' => $employee->id,
                        'target_username' => $employee->username,
                        'target_bidang' => $employee->bidang,
                    ]
                );
            }

            return [
                'name' => $employee->name,
                'changed' => ! empty($dirtyFields),
                'profile_changed' => $profileChanged,
                'password_changed' => $passwordChanged,
            ];
        });

        if (! $result['changed']) {
            return back()->with(
                'success',
                'Tidak ada perubahan data pegawai.'
            );
        }

        return back()->with(
            'success',
            "Data pegawai {$result['name']} berhasil diperbarui."
        );
    }

    /**
     * Mengaktifkan atau menonaktifkan akun pegawai.
     */
    public function destroy(Request $request, User $employee): RedirectResponse
    {

        $bidang = $this->resolveAdminBidang($request);

        // Pemeriksaan otorisasi awal.
        $this->authorizeTargetEmployee($employee, $bidang);

        $result = DB::transaction(function () use (
            $employee,
            $bidang
        ) {
            // Ambil ulang target dengan row lock.
            $employee = User::query()
                ->lockForUpdate()
                ->findOrFail($employee->getKey());

            // Verifikasi ulang role dan bidang target.
            $this->authorizeTargetEmployee($employee, $bidang);

            $nextStatus = ! (bool) $employee->is_active;

            $employee->update([
                'is_active' => $nextStatus,
                'deactivated_at' => $nextStatus ? null : now(),
            ]);

            return [
                'name' => $employee->name,
                'status' => $nextStatus,
            ];
        });

        $message = $result['status']
            ? "Akun pegawai {$result['name']} berhasil diaktifkan kembali."
            : "Akun pegawai {$result['name']} berhasil dinonaktifkan.";

        return back()->with('success', $message);
    }
}
