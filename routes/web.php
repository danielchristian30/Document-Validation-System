<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Http\Controllers\Superadmin\DashboardController as SuperadminDashboardController;
use App\Http\Controllers\Superadmin\UserManagementController as SuperadminUserManagementController;
use App\Http\Controllers\Superadmin\IpBlockListController as SuperadminIpBlockListController;
use App\Http\Controllers\Superadmin\SystemLogController as SuperadminSystemLogsController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\EmployeeManagementController as AdminEmployeeManagementController;
use App\Http\Controllers\Employee\DashboardController as EmployeeDashboardController;
use App\Http\Controllers\Admin\DocumentCategoryController as AdminDocumentCategoryController;
use App\Http\Controllers\Admin\DocumentRevocationController as AdminDocumentRevocationController;
use App\Http\Controllers\Admin\DocumentRecapController as AdminDocumentRecapController;
use App\Http\Controllers\Employee\SignDocumentController as EmployeeSignDocumentController;
use App\Http\Controllers\Public\DocumentValidationController as PublicDocumentValidationController;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        // 'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});
    
// Routing berdasarkan Role
Route::get('/dashboard', function (Request $request) {
    $role = $request->user()->role;      
    return match($role) {
        'superadmin'    => redirect()->route('superadmin.dashboard'),
        'admin'         => redirect()->route('admin.dashboard'),
        'employee'      => redirect()->route('employee.dashboard'),
        default         => abort(403, 'Role tidak terdaftar'),
    };
})->middleware(['auth','superadmin.whitelist'])->name('dashboard');

// Route Superadmin
Route::middleware(['auth', 'role:superadmin','superadmin.whitelist'])->group(function () {
    Route::get('/superadmin/dashboard', [SuperadminDashboardController::class, 'index'])->name('superadmin.dashboard');

    // UserManagement
    Route::get('/superadmin/users', [SuperadminUserManagementController::class, 'index'])->name('superadmin.users.index');
    Route::post('/superadmin/users', [SuperadminUserManagementController::class, 'store'])->name('superadmin.users.store');
    Route::put('/superadmin/users/{user}', [SuperadminUserManagementController::class, 'update'])->name('superadmin.users.update');
    Route::delete('/superadmin/users/{user}', [SuperadminUserManagementController::class, 'destroy'])->name('superadmin.users.destroy');

    // IpBlockList
    Route::get('/superadmin/ip-blocklist', [SuperadminIpBlockListController::class, 'index'])->name('superadmin.ip-blocklist.index');
    Route::post('/superadmin/ip-blocklist', [SuperadminIpBlockListController::class, 'store'])->name('superadmin.ip-blocklist.store');
    Route::delete('/superadmin/ip-blocklist/{blockedIp}', [SuperadminIpBlockListController::class, 'destroy'])->name('superadmin.ip-blocklist.destroy');
    
    // SystemLogs
    Route::get('/superadmin/system-logs', [SuperadminSystemLogsController::class, 'index'])->name('superadmin.system-logs.index');

});

// Route Admin
Route::middleware(['auth', 'role:admin'])->group(function () {
    Route::get('/admin/dashboard', [AdminDashboardController::class, 'index'])->name('admin.dashboard');
    
    // Employee Management
    Route::get('/admin/employee-management', [AdminEmployeeManagementController::class, 'index'])->name('admin.employee-management.index');
    Route::post('/admin/employee-management', [AdminEmployeeManagementController::class, 'store'])->name('admin.employee-management.store');
    Route::put('/admin/employee-management/{employee}', [AdminEmployeeManagementController::class, 'update'])->name('admin.employee-management.update');
    Route::delete('/admin/employee-management/{employee}', [AdminEmployeeManagementController::class, 'destroy'])->name('admin.employee-management.destroy');
    
    
    // Document Management
    Route::prefix('admin/document-management')
        ->name('admin.document-management.')
        ->group(function () {
            Route::redirect('/', '/admin/document-management/categories')->name('index');

            // Categories
            Route::get('/categories', [AdminDocumentCategoryController::class, 'index'])->name('categories.index');
            Route::post('/categories', [AdminDocumentCategoryController::class, 'store'])->name('categories.store');
            Route::put('/categories/{category}', [AdminDocumentCategoryController::class, 'update'])->name('categories.update');
            Route::delete('/categories/{category}', [AdminDocumentCategoryController::class, 'destroy'])->name('categories.destroy');

            // Revocations
            Route::get('/revocations', [AdminDocumentRevocationController::class, 'index'])->name('revocations.index');
            Route::patch('/revocations/{document}', [AdminDocumentRevocationController::class, 'revoke'])->name('revocations.revoke');
        });

        // Document Recap
        Route::get('/admin/document-recap', [AdminDocumentRecapController::class, 'index'])->name('admin.document-recap.index');
});

// Route Employee
Route::middleware(['auth', 'role:employee'])->group(function () {
    Route::get('/employee/dashboard', [EmployeeDashboardController::class, 'index'])->name('employee.dashboard');
    Route::get('/employee/sign-document', [EmployeeSignDocumentController::class, 'index'])->name('employee.sign-document.index');
    Route::post('/employee/sign-document', [EmployeeSignDocumentController::class, 'store'])->name('employee.sign-document.store');
    Route::get('/employee/sign-document/{document}/download', [EmployeeSignDocumentController::class, 'download'])->name('employee.sign-document.download');
});

Route::middleware(['auth','superadmin.whitelist'])->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// Route Validasi Dokumen (Masyarakat)
Route::get('/validasi', [PublicDocumentValidationController::class, 'index'])->name('validasi');
Route::post('/validasi', [PublicDocumentValidationController::class, 'verify'])
    ->middleware('throttle:20,1')
    ->name('validasi.verify');

// Route Pengujian Halaman Error (Hanya aktif saat local / APP_DEBUG=true)
if (app()->isLocal() || config('app.debug')) {
    Route::get('/test-error/{code}', function (Request $request, int $code) {
        abort_unless(in_array($code, [401, 403, 404, 419, 429, 500, 501, 503], true), 404);
        abort($code, (string) $request->query('message', ''));
    })->whereNumber('code')->name('test.error');
}

require __DIR__.'/auth.php';