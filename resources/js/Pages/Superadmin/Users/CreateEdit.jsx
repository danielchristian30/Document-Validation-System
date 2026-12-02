import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from '@inertiajs/react';

const EMAIL_DOMAIN = '@denpasarkota.com';

function PasswordVisibilityToggle({ visible, onToggle, label }) {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={label}
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#7F8C8D] transition hover:bg-[#F3F4F6] hover:text-[#262626] active:scale-90"
        >
            {visible ? (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.003 10.003 0 012.122-.136c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m-1.748 1.748L3 3l18 18" />
                </svg>
            ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
            )}
        </button>
    );
}

export default function CreateEditModal({
    show,
    onClose,
    user = null,
    rolesList = [],
    bidangList = [],
    onSuccess,
}) {
    const [shouldRender, setShouldRender] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const activeUserRef = useRef(user);

    if (show) {
        activeUserRef.current = user;
    }

    const currentUser = show ? user : activeUserRef.current;
    const isEdit = Boolean(currentUser);

    const {
        data,
        setData,
        post,
        put,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm({
        name: '',
        username: '',
        email: '',
        role: '',
        bidang: '',
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let frameId1 = 0;
        let frameId2 = 0;
        let exitTimer = 0;

        if (show) {
            setShouldRender(true);

            if (prefersReducedMotion) {
                setIsVisible(true);
            } else {
                frameId1 = window.requestAnimationFrame(() => {
                    frameId2 = window.requestAnimationFrame(() => {
                        setIsVisible(true);
                    });
                });
            }
        } else {
            setIsVisible(false);
            exitTimer = window.setTimeout(
                () => {
                    setShouldRender(false);
                },
                prefersReducedMotion ? 0 : 220
            );
        }

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
            window.clearTimeout(exitTimer);
        };
    }, [show]);

    useEffect(() => {
        if (!show) return;

        clearErrors();
        setShowPassword(false);
        setShowConfirmPassword(false);

        setData({
            name: user?.name || '',
            username: user?.username || '',
            email: user?.email ? `${user.email.split('@')[0]}${EMAIL_DOMAIN}` : '',
            role: user?.role || '',
            bidang: user?.bidang || '',
            password: '',
            password_confirmation: '',
        });
    }, [show, user]);

    useEffect(() => {
        if (!show || processing) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                clearErrors();
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [show, processing, onClose, clearErrors]);

    if (typeof document === 'undefined' || !shouldRender) return null;

    const closeModal = () => {
        if (processing) return;

        clearErrors();
        onClose();
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                if (onSuccess) {
                    onSuccess(!isEdit);
                } else {
                    onClose();
                }
            },
        };

        if (isEdit) {
            put(route('superadmin.users.update', currentUser.id), options);
        } else {
            post(route('superadmin.users.store'), options);
        }
    };

    const getInputClass = (hasError, extra = '') =>
        `w-full rounded-lg border px-3.5 py-2.5 text-base text-[#262626] placeholder-[#9CA3AF] transition focus:outline-none sm:text-xs ${
            hasError
                ? 'border-[#D92020] bg-[#D92020]/5 focus:border-[#D92020] focus:ring-1 focus:ring-[#D92020]'
                : 'border-[#E5E7EB] bg-white hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:ring-1 focus:ring-[#8B0F14]'
        } ${extra}`;

    const errorClass = 'mt-1 text-[11px] text-[#D92020]';

    const labelClass = 'mb-1.5 block text-xs font-semibold text-[#262626]';

    const modalContent = (
        <div
            inert={isVisible ? undefined : ''}
            className={`fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/40 p-2 backdrop-blur-sm transition-opacity duration-[260ms] ease-out motion-reduce:transition-none sm:items-center sm:p-4 ${
                isVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) closeModal();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                className={`relative my-auto max-h-[calc(100dvh-1rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-2xl transform-gpu transition-[transform,opacity] motion-reduce:transition-none sm:max-h-[calc(100dvh-2rem)] sm:p-6 ${
                    isVisible
                        ? 'translate-y-0 scale-100 opacity-100 duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                        : 'translate-y-2.5 scale-[0.96] opacity-0 duration-[200ms] ease-in'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* HEADER */}
                <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                    <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                        </span>
                        <div className="min-w-0">
                            <h3 className="font-montserrat text-base font-bold text-[#262626] sm:text-lg">
                                {isEdit ? 'Edit Profil Pengguna' : 'Tambah Pengguna Baru'}
                            </h3>

                            <p className="mt-0.5 text-xs leading-5 text-[#7F8C8D]">
                                {isEdit
                                    ? 'Perbarui informasi akun dan hak akses pengguna.'
                                    : 'Isi formulir di bawah ini untuk menambahkan akun operasional baru.'}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={closeModal}
                        disabled={processing}
                        className="shrink-0 rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626] disabled:opacity-50"
                        aria-label="Tutup modal"
                    >
                        <svg
                            className="h-5 w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                    </button>
                </div>

                {/* FORM */}
                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    {/* NAMA */}
                    <div>
                        <label htmlFor="superadmin_user_name" className={labelClass}>
                            Nama Lengkap <span className="text-[#D92020]">*</span>
                        </label>

                        <input
                            id="superadmin_user_name"
                            type="text"
                            name="name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Masukkan nama lengkap"
                            autoComplete="name"
                            required
                            className={getInputClass(Boolean(errors.name))}
                        />

                        {errors.name && <p className={errorClass}>{errors.name}</p>}
                    </div>

                    {/* USERNAME */}
                    <div>
                        <label htmlFor="superadmin_user_username" className={labelClass}>
                            Username <span className="text-[#D92020]">*</span>
                        </label>

                        <input
                            id="superadmin_user_username"
                            type="text"
                            name="username"
                            value={data.username}
                            onChange={(e) => setData('username', e.target.value)}
                            placeholder="Masukkan username"
                            autoComplete="username"
                            required
                            className={getInputClass(Boolean(errors.username))}
                        />

                        {errors.username && <p className={errorClass}>{errors.username}</p>}
                    </div>

                    {/* EMAIL */}
                    <div>
                        <label htmlFor="superadmin_user_email" className={labelClass}>
                            Alamat Email <span className="text-[#D92020]">*</span>
                        </label>

                        <div className="flex w-full">
                            <input
                                id="superadmin_user_email"
                                type="text"
                                name="email"
                                value={data.email.split('@')[0].replace(/@/g, '')}
                                onChange={(e) => {
                                    const emailPrefix = e.target.value
                                        .split('@')[0]
                                        .replace(/\s+/g, '');

                                    setData(
                                        'email',
                                        emailPrefix ? `${emailPrefix}${EMAIL_DOMAIN}` : ''
                                    );
                                }}
                                placeholder="nama.pengguna"
                                autoComplete="off"
                                required
                                aria-label="Nama email"
                                className={`w-full min-w-0 rounded-l-lg rounded-r-none border px-3.5 py-2.5 text-base text-[#262626] placeholder-[#9CA3AF] transition focus:z-10 focus:outline-none sm:text-xs ${
                                    errors.email
                                        ? 'border-[#D92020] bg-[#D92020]/5 focus:border-[#D92020] focus:ring-1 focus:ring-[#D92020]'
                                        : 'border-[#E5E7EB] bg-white hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:ring-1 focus:ring-[#8B0F14]'
                                }`}
                            />

                            <span className="inline-flex shrink-0 items-center rounded-r-lg border border-l-0 border-[#E5E7EB] bg-[#F9FAFB] px-3 text-xs font-medium text-[#525252]">
                                {EMAIL_DOMAIN}
                            </span>
                        </div>

                        {errors.email && <p className={errorClass}>{errors.email}</p>}
                    </div>

                    {/* ROLE DAN BIDANG */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="superadmin_user_role" className={labelClass}>
                                Role (Peran) <span className="text-[#D92020]">*</span>
                            </label>

                            <div className="relative">
                                <select
                                    id="superadmin_user_role"
                                    name="role"
                                    value={data.role}
                                    onChange={(e) => setData('role', e.target.value)}
                                    required
                                    style={{ backgroundImage: 'none' }}
                                    className={getInputClass(Boolean(errors.role), 'appearance-none pr-9')}
                                >
                                    <option value="">-- Pilih Role --</option>

                                    {rolesList.map((role) => (
                                        <option key={role} value={role}>
                                            {role.toUpperCase()}
                                        </option>
                                    ))}
                                </select>
                                <svg
                                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8C8D]"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>

                            {errors.role && <p className={errorClass}>{errors.role}</p>}
                        </div>

                        <div>
                            <label htmlFor="superadmin_user_bidang" className={labelClass}>
                                Bidang / Unit Kerja <span className="text-[#D92020]">*</span>
                            </label>

                            <div className="relative">
                                <select
                                    id="superadmin_user_bidang"
                                    name="bidang"
                                    value={data.bidang}
                                    onChange={(e) => setData('bidang', e.target.value)}
                                    required
                                    style={{ backgroundImage: 'none' }}
                                    className={getInputClass(Boolean(errors.bidang), 'appearance-none pr-9')}
                                >
                                    <option value="">-- Pilih Bidang --</option>

                                    {bidangList.map((bidang) => (
                                        <option key={bidang} value={bidang}>
                                            {bidang}
                                        </option>
                                    ))}
                                </select>
                                <svg
                                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8C8D]"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>

                            {errors.bidang && <p className={errorClass}>{errors.bidang}</p>}
                        </div>
                    </div>

                    {/* PASSWORD */}
                    <div>
                        <label htmlFor="superadmin_user_password" className={labelClass}>
                            Password{' '}
                            {isEdit ? (
                                <span className="text-[11px] font-normal text-[#7F8C8D]">
                                    (Kosongkan jika tidak diubah)
                                </span>
                            ) : (
                                <span className="text-[#D92020]">*</span>
                            )}
                        </label>

                        <div className="relative">
                            <input
                                id="superadmin_user_password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Minimal 8 karakter"
                                autoComplete="new-password"
                                required={!isEdit}
                                minLength={8}
                                className={getInputClass(Boolean(errors.password), 'pr-10')}
                            />
                            <PasswordVisibilityToggle
                                visible={showPassword}
                                onToggle={() => setShowPassword((prev) => !prev)}
                                label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                            />
                        </div>

                        {errors.password && <p className={errorClass}>{errors.password}</p>}
                    </div>

                    {/* KONFIRMASI PASSWORD */}
                    <div>
                        <label htmlFor="superadmin_user_password_confirmation" className={labelClass}>
                            Konfirmasi Password{' '}
                            {!isEdit && <span className="text-[#D92020]">*</span>}
                        </label>

                        <div className="relative">
                            <input
                                id="superadmin_user_password_confirmation"
                                type={showConfirmPassword ? 'text' : 'password'}
                                name="password_confirmation"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                placeholder="Ulangi password"
                                autoComplete="new-password"
                                required={!isEdit || data.password.length > 0}
                                className={getInputClass(Boolean(errors.password_confirmation), 'pr-10')}
                            />
                            <PasswordVisibilityToggle
                                visible={showConfirmPassword}
                                onToggle={() => setShowConfirmPassword((prev) => !prev)}
                                label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
                            />
                        </div>

                        {errors.password_confirmation && (
                            <p className={errorClass}>{errors.password_confirmation}</p>
                        )}
                    </div>

                    {/* FOOTER */}
                    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-2.5">
                        <button
                            type="button"
                            onClick={closeModal}
                            disabled={processing}
                            className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] disabled:opacity-50 sm:w-auto"
                        >
                            Batal
                        </button>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        >
                            {processing
                                ? 'Menyimpan...'
                                : isEdit
                                  ? 'Simpan Perubahan'
                                  : 'Tambah User'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}