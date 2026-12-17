<?php

namespace App\Http\Controllers\Superadmin;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Illuminate\Support\Str;
use App\Support\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;

class UserManagementController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'bidang' => [
                'nullable',
                Rule::in(config('access.bidang')),
            ],
        ]);

        $query = User::query();

        if (!empty($validated['bidang'])) {
            $query->where('bidang', $validated['bidang']);
        }

        /** @var \Illuminate\Database\Eloquent\Collection<int, User> $userRecords */
        $userRecords = $query->latest()->get();

        $users = $userRecords->map(function (User $user): array {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'role' => $user->role,
                'bidang' => $user->bidang,
                'is_active' => (bool) $user->is_active,
                'deactivated_at' => $user->deactivated_at,
                'created_at' => $user->created_at,
                'is_protected_superadmin' => $this->isAuthorizedSuperadmin($user),
            ];
        });

        return Inertia::render('Superadmin/Users/Index', [
            'users' => $users,
            'rolesList' => config('access.roles'),
            'bidangList' => config('access.bidang'),
            'currentUserRole' => 'superadmin',
            'selectedBidang' => $validated['bidang'] ?? null,
        ]);
    }

    public function store(Request $request)
    {
        // Normalisasi input
        $request->merge([
            'name' => is_string($request->input('name'))
                ? trim($request->input('name'))
                : $request->input('name'),

            'username' => is_string($request->input('username'))
                ? Str::lower(trim($request->input('username')))
                : $request->input('username'),

            'email' => is_string($request->input('email'))
                ? Str::lower(trim($request->input('email')))
                : $request->input('email'),
        ]);

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255'
            ],

            'username' => [
                'required',
                'string',
                'min:4',
                'max:15',
                'alpha_dash',
                Rule::unique('users', 'username')
            ],
            
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
                'ends_with:@denpasarkota.com',
            ],

            'password' => [
                'required',
                'string',
                Password::min(8),
                'confirmed',
            ],

            'role' => [
                'required',
                Rule::in(config('access.roles')),
            ],

            'bidang' => [
                'required',
                Rule::in(config('access.bidang')),
            ],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'bidang' => $validated['bidang'],
            'is_active' => true,
        ]);

        return back()->with('success', "Pengguna {$user['name']} berhasil ditambahkan.");
    }

    
    public function update(Request $request, User $user)
    {

        // Lindungi akun superadmin dari perubahan melalui fitur ini.
        if ($this->isAuthorizedSuperadmin($user)) {
            AuditLogger::log(
                logName: 'security',
                description: 'Percobaan perubahan data akun superadmin yang dilindungi ditolak.',
                event: 'unauthorized_action',
                customProperties: [
                    'target_user_id' => $user->id,
                    'target_username' => $user->username,
                    'target_email' => $user->email,
                    'action' => 'toggle_user_status',
                ]
            );
        
            return back()->with(
                'error',
                'Akun superadmin tidak dapat diedit melalui fitur ini.'
            );
        }

        // Normalisasi input
        $request->merge([
            'name' => is_string($request->input('name'))
                ? trim($request->input('name'))
                : $request->input('name'),

            'username' => is_string($request->input('username'))
                ? Str::lower(trim($request->input('username')))
                : $request->input('username'),

            'email' => is_string($request->input('email'))
                ? Str::lower(trim($request->input('email')))
                : $request->input('email'),
        ]);

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255'
            ],

            'username' => [
                'required',
                'string',
                'min:4',
                'max:15',
                'alpha_dash',
                Rule::unique('users', 'username')->ignore($user->id)
            ],

            'email' => [
                'required',
                'email',
                'max:255',
                'string',
                Rule::unique('users', 'email')->ignore($user->id),
                'ends_with:@denpasarkota.com',
            ],
            'password' => [
                'nullable',
                'string',
                Password::min(8),
                'confirmed',
            ],
            'role' => [
                'required',
                Rule::in(config('access.roles')),
            ],
            'bidang' => [
                'required',
                Rule::in(config('access.bidang')),
            ],
        ], [
            'username.unique' => 'Username sudah digunakan oleh akun lain.',
            'username.alpha_dash' => 'Username hanya boleh berisi huruf, angka, tanda hubung (-), dan garis bawah (_).',
            'email.unique' => 'Alamat email sudah terdaftar.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
            'password.min' => 'Password minimal harus terdiri dari 8 karakter.',
        ]);

        $result = DB::transaction(function () use(
            $user,
            $validated
        ) {
            // Ambil ulang user dengan row lock
            $user = User::query()
                ->lockForUpdate()
                ->findOrFail($user->getKey());
            
            $data = [
                'name' => $validated['name'],
                'username' => $validated['username'],
                'email' => $validated['email'],
                'role' => $validated['role'],
                'bidang' => $validated['bidang'],
            ];

            $passwordChanged = ! empty($validated['password'])
                && ! Hash::check(
                    $validated['password'],
                    $user->password
                );
            
            if($passwordChanged) {
                $data['password'] = Hash::make(
                    $validated['password']
                );
            }

            $user->fill($data);

            // Periksa perubahan sebelum disimpan
            $dirtyFields = array_keys($user->getDirty());

            $profileFields = array_values(
                array_diff($dirtyFields, ['password'])
            );

            $profileChanged = ! empty($profileFields);

            if (! empty($dirtyFields)) {
                $user->save();
            }

            if ($passwordChanged) {
                AuditLogger::log(
                    logName: 'user-management',
                    description: "Superadmin mengubah password pengguna {$user->name}.",
                    event: 'password_changed',
                    customProperties: [
                        'target_user_id' => $user->id,
                        'target_username' => $user->username,
                        'target_role' => $user->role,
                        'target_bidang' => $user->bidang,
                    ]
                );
            }
             return [
                'name' => $user->name,
                'changed' => ! empty($dirtyFields),
            ];
        });

        if (! $result['changed']) {
            return back()->with(
                'success',
                'Tidak ada perubahan data pengguna.'
            );
        }

        return back()->with(
            'success',
            "Data pengguna {$result['name']} berhasil diperbarui."
        );
    }

    
/**
 * Menonaktifkan atau mengaktifkan kembali user.
 * Menggunakan soft delete berbasis periode waktu, bukan menghapus data secara permanen secara langsung.
 */
    public function destroy(Request $request, User $user)
        {
            
            if ($this->isAuthorizedSuperadmin($user)) {
                AuditLogger::log(
                    logName: 'security',
                    description: "Percobaan penonaktifan akun Superadmin ditolak oleh sistem.",
                    event: 'unauthorized_action',
                    customProperties: [
                        'user_id' => $user->id,
                    ]
                );
                return back()->with(
                    'error',
                    'Akun Superadmin yang terdaftar dalam whitelist tidak bisa dinonaktifkan.'
                );
                
            }

            if ((string) $request->user()->id === (string) $user->id) {
                return back()->with(
                    'error',
                    'Anda tidak dapat menonaktifkan akun sendiri.'
                );
            }

            $newActiveState = !(bool) $user->is_active;

            $user->update([
                'is_active' => $newActiveState,
                'deactivated_at' => $newActiveState ? null : now(),
            ]);

            return back()->with(
                'success',
                $newActiveState
                    ? "Akun  {$user['name']} berhasil diaktifkan kembali."
                    : "Akun {$user['name']} berhasil dinonaktifkan."
            );
        }

}