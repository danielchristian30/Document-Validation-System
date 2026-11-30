import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from '@inertiajs/react';

const EMAIL_DOMAIN = '@denpasarkota.com';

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

    const inputClass =
        'w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]';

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
                <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                    <div className="pr-4">
                        <h3 className="font-montserrat text-lg font-bold text-[#262626]">
                            {isEdit ? 'Edit Profil Pengguna' : 'Tambah Pengguna Baru'}
                        </h3>

                        <p className="mt-1 text-xs text-[#7F8C8D]">
                            {isEdit
                                ? 'Perbarui informasi akun dan hak akses pengguna.'
                                : 'Isi formulir di bawah ini untuk menambahkan akun operasional baru.'}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={closeModal}
                        disabled={processing}
                        className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626] disabled:opacity-50"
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
                        <label className={labelClass}>
                            Nama Lengkap <span className="text-[#D92020]">*</span>
                        </label>

                        <input
                            type="text"
                            name="name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Masukkan nama lengkap"
                            autoComplete="name"
                            required
                            className={inputClass}
                        />

                        {errors.name && <p className={errorClass}>{errors.name}</p>}
                    </div>

                    {/* USERNAME */}
                    <div>
                        <label className={labelClass}>
                            Username <span className="text-[#D92020]">*</span>
                        </label>

                        <input
                            type="text"
                            name="username"
                            value={data.username}
                            onChange={(e) => setData('username', e.target.value)}
                            placeholder="Masukkan username"
                            autoComplete="username"
                            required
                            className={inputClass}
                        />

                        {errors.username && <p className={errorClass}>{errors.username}</p>}
                    </div>

                    {/* EMAIL */}
                    <div>
                        <label className={labelClass}>
                            Alamat Email <span className="text-[#D92020]">*</span>
                        </label>

                        <div className="flex w-full">
                            <input
                                type="text"
                                name="email"
                                value={data.email.split('@')[0].replace(/@/g, '')}
                                onChange={(e) => {
                                    const emailPrefix = e.target.value.split('@')[0].trim();

                                    setData(
                                        'email',
                                        emailPrefix ? `${emailPrefix}${EMAIL_DOMAIN}` : ''
                                    );
                                }}
                                placeholder="Masukkan nama email"
                                autoComplete="off"
                                required
                                aria-label="Nama email"
                                className="w-full min-w-0 rounded-l-lg rounded-r-none border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:z-10 focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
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
                            <label className={labelClass}>
                                Role (Peran) <span className="text-[#D92020]">*</span>
                            </label>

                            <select
                                name="role"
                                value={data.role}
                                onChange={(e) => setData('role', e.target.value)}
                                required
                                className={inputClass}
                            >
                                <option value="">-- Pilih Role --</option>

                                {rolesList.map((role) => (
                                    <option key={role} value={role}>
                                        {role.toUpperCase()}
                                    </option>
                                ))}
                            </select>

                            {errors.role && <p className={errorClass}>{errors.role}</p>}
                        </div>

                        <div>
                            <label className={labelClass}>
                                Bidang / Unit Kerja <span className="text-[#D92020]">*</span>
                            </label>

                            <select
                                name="bidang"
                                value={data.bidang}
                                onChange={(e) => setData('bidang', e.target.value)}
                                required
                                className={inputClass}
                            >
                                <option value="">-- Pilih Bidang --</option>

                                {bidangList.map((bidang) => (
                                    <option key={bidang} value={bidang}>
                                        {bidang}
                                    </option>
                                ))}
                            </select>

                            {errors.bidang && <p className={errorClass}>{errors.bidang}</p>}
                        </div>
                    </div>

                    {/* PASSWORD */}
                    <div>
                        <label className={labelClass}>
                            Password{' '}
                            {isEdit ? (
                                <span className="text-[11px] font-normal text-[#7F8C8D]">
                                    (Kosongkan jika tidak diubah)
                                </span>
                            ) : (
                                <span className="text-[#D92020]">*</span>
                            )}
                        </label>

                        <input
                            type="password"
                            name="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Minimal 8 karakter"
                            autoComplete="new-password"
                            required={!isEdit}
                            minLength={8}
                            className={inputClass}
                        />

                        {errors.password && <p className={errorClass}>{errors.password}</p>}
                    </div>

                    {/* KONFIRMASI PASSWORD */}
                    <div>
                        <label className={labelClass}>
                            Konfirmasi Password{' '}
                            {!isEdit && <span className="text-[#D92020]">*</span>}
                        </label>

                        <input
                            type="password"
                            name="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            placeholder="Ulangi password"
                            autoComplete="new-password"
                            required={!isEdit || data.password.length > 0}
                            className={inputClass}
                        />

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