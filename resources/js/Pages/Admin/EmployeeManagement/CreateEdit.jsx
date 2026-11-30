import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from '@inertiajs/react';

const EMAIL_DOMAIN = '@denpasarkota.com';

export default function CreateEditModal({
    show,
    onClose,
    employee = null,
    bidang = '',
    onSuccess,
}) {
    const [shouldRender, setShouldRender] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const activeEmployeeRef = useRef(employee);

    if (show) {
        activeEmployeeRef.current = employee;
    }

    const currentEmployee = show ? employee : activeEmployeeRef.current;
    const isEdit = Boolean(currentEmployee);

    const {
        data,
        setData,
        post,
        put,
        processing,
        errors,
        clearErrors,
        setError,
        transform,
    } = useForm({
        name: '',
        username: '',
        email: '',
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

    // Isi form saat modal dibuka atau pegawai yang dipilih berubah.
    useEffect(() => {
        if (!show) return;

        clearErrors();
        setData({
            name: employee?.name || '',
            username:
                employee?.username ||
                (employee?.email ? employee.email.split('@')[0] : ''),
            email: employee?.email
                ? `${employee.email.split('@')[0]}${EMAIL_DOMAIN}`
                : '',
            password: '',
            password_confirmation: '',
        });
    }, [show, employee]);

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
        clearErrors();

        const trimmedName = data.name.trim();
        const trimmedUsername = data.username.trim();
        const emailPrefix = data.email.split('@')[0].trim();

        let hasClientError = false;

        if (!trimmedName) {
            setError('name', 'Nama lengkap wajib diisi.');
            hasClientError = true;
        }
        if (!trimmedUsername) {
            setError('username', 'Username wajib diisi.');
            hasClientError = true;
        }
        if (!emailPrefix) {
            setError('email', 'Alamat email wajib diisi.');
            hasClientError = true;
        }
        if (!isEdit && data.password.length < 8) {
            setError('password', 'Password minimal 8 karakter.');
            hasClientError = true;
        } else if (
            isEdit &&
            data.password.length > 0 &&
            data.password.length < 8
        ) {
            setError('password', 'Password minimal 8 karakter.');
            hasClientError = true;
        }
        if (data.password !== data.password_confirmation) {
            setError(
                'password_confirmation',
                'Konfirmasi password tidak cocok.'
            );
            hasClientError = true;
        }

        if (hasClientError) return;

        transform((currentData) => ({
            name: trimmedName,
            username: trimmedUsername,
            email: `${emailPrefix}${EMAIL_DOMAIN}`,
            ...(currentData.password
                ? {
                      password: currentData.password,
                      password_confirmation: currentData.password_confirmation,
                  }
                : {}),
        }));

        const requestOptions = {
            preserveScroll: true,
            onSuccess: () => {
                clearErrors();
                if (onSuccess) {
                    onSuccess(!isEdit);
                }
            },
        };

        if (isEdit) {
            put(route('admin.employee-management.update', currentEmployee.id), requestOptions);
        } else {
            post(route('admin.employee-management.store'), requestOptions);
        }
    };

    const inputClass =
        'w-full rounded-[8px] border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs text-[#262626] placeholder-[#7F8C8D] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]';

    const errorClass = 'mt-1 text-[11px] text-[#D92020]';

    const labelClass =
        'mb-1.5 block text-xs font-semibold text-[#262626]';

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
                className={`relative my-auto max-h-[calc(100dvh-1rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 shadow-2xl transform-gpu transition-[transform,opacity] motion-reduce:transition-none sm:max-h-[calc(100dvh-2rem)] sm:p-7 ${
                    isVisible
                        ? 'translate-y-0 scale-100 opacity-100 duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                        : 'translate-y-2.5 scale-[0.96] opacity-0 duration-[200ms] ease-in'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* HEADER */}
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                    <div>
                        <h3 className="font-montserrat text-lg font-bold text-[#262626]">
                            {isEdit
                                ? 'Edit Profil Pegawai'
                                : 'Tambah Pegawai Baru'}
                        </h3>

                        <p className="mt-0.5 text-xs text-[#7F8C8D]">
                            {isEdit
                                ? 'Perbarui informasi akun pegawai.'
                                : `Isi formulir di bawah ini untuk menambahkan akun operasional pegawai${bidang ? ` pada ${bidang}` : ''}.`}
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

                        {errors.name && (
                            <p className={errorClass}>{errors.name}</p>
                        )}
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

                        {errors.username && (
                            <p className={errorClass}>{errors.username}</p>
                        )}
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
                                value={data.email
                                    .split('@')[0]
                                    .replace(/@/g, '')}
                                onChange={(e) => {
                                    const emailPrefix = e.target.value
                                        .split('@')[0]
                                        .trim();

                                    setData(
                                        'email',
                                        emailPrefix
                                            ? `${emailPrefix}${EMAIL_DOMAIN}`
                                            : ''
                                    );
                                }}
                                placeholder="Masukkan nama email"
                                autoComplete="off"
                                required
                                aria-label="Nama email"
                                className="w-full min-w-0 rounded-l-[8px] rounded-r-none border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs text-[#262626] placeholder-[#7F8C8D] transition focus:z-10 focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                            />

                            <span className="inline-flex shrink-0 items-center rounded-r-[8px] border border-l-0 border-[#E5E7EB] bg-[#F9FAFB] px-3 text-xs text-[#626262]">
                                {EMAIL_DOMAIN}
                            </span>
                        </div>

                        {errors.email && (
                            <p className={errorClass}>{errors.email}</p>
                        )}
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

                        {errors.password && (
                            <p className={errorClass}>{errors.password}</p>
                        )}
                    </div>

                    {/* KONFIRMASI PASSWORD */}
                    <div>
                        <label className={labelClass}>
                            Konfirmasi Password{' '}
                            {!isEdit && (
                                <span className="text-[#D92020]">*</span>
                            )}
                        </label>

                        <input
                            type="password"
                            name="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(e) =>
                                setData('password_confirmation', e.target.value)
                            }
                            placeholder="Ulangi password"
                            autoComplete="new-password"
                            required={!isEdit || data.password.length > 0}
                            className={inputClass}
                        />

                        {errors.password_confirmation && (
                            <p className={errorClass}>
                                {errors.password_confirmation}
                            </p>
                        )}
                    </div>

                    {/* FOOTER */}
                    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                        <button
                            type="button"
                            onClick={closeModal}
                            disabled={processing}
                            className="w-full rounded-[8px] border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#262626] transition hover:bg-[#F5F5F5] disabled:opacity-50 sm:w-auto sm:py-2"
                        >
                            Batal
                        </button>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-[8px] bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:py-2"
                        >
                            {processing
                                ? 'Menyimpan...'
                                : isEdit
                                    ? 'Simpan Perubahan'
                                    : 'Tambah Pegawai'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}