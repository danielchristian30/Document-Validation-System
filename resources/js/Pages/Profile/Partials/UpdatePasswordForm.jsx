import InputError from '@/Components/InputError';
import { Transition } from '@headlessui/react';
import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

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

export default function UpdatePasswordForm({ className = '' }) {
    const passwordInput = useRef(null);
    const currentPasswordInput = useRef(null);

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowCurrentPassword(false);
                setShowNewPassword(false);
                setShowConfirmPassword(false);
            },
            onError: (validationErrors) => {
                if (validationErrors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (validationErrors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    const getInputClass = (hasError) =>
        `block w-full rounded-lg border px-3.5 py-2.5 pr-10 text-base text-[#262626] placeholder-[#9CA3AF] transition focus:outline-none sm:text-xs ${
            hasError
                ? 'border-[#D92020] bg-[#D92020]/5 focus:border-[#D92020] focus:ring-1 focus:ring-[#D92020]'
                : 'border-[#E5E7EB] bg-white hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:ring-1 focus:ring-[#8B0F14]'
        }`;

    return (
        <section className={className}>
            <header className="flex items-start gap-3 border-b border-[#E5E7EB] pb-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                </span>
                <div className="min-w-0">
                    <h2 className="font-montserrat text-base font-bold text-[#262626]">
                        Perbarui Kata Sandi
                    </h2>
                    <p className="mt-0.5 text-xs leading-5 text-[#7F8C8D]">
                        Pastikan akun Anda menggunakan kata sandi yang panjang dan acak agar tetap aman.
                    </p>
                </div>
            </header>

            <form onSubmit={updatePassword} className="mt-5 space-y-4">
                <div>
                    <label htmlFor="current_password" className="block text-xs font-semibold text-[#262626]">
                        Kata Sandi Saat Ini <span className="text-[#D92020]">*</span>
                    </label>

                    <div className="relative mt-1.5">
                        <input
                            id="current_password"
                            ref={currentPasswordInput}
                            value={data.current_password}
                            onChange={(e) => setData('current_password', e.target.value)}
                            type={showCurrentPassword ? 'text' : 'password'}
                            placeholder="Masukkan kata sandi saat ini"
                            autoComplete="current-password"
                            className={getInputClass(Boolean(errors.current_password))}
                        />
                        <PasswordVisibilityToggle
                            visible={showCurrentPassword}
                            onToggle={() => setShowCurrentPassword((prev) => !prev)}
                            label={showCurrentPassword ? 'Sembunyikan kata sandi saat ini' : 'Tampilkan kata sandi saat ini'}
                        />
                    </div>

                    <InputError message={errors.current_password} className="mt-1.5 text-[11px] text-[#D92020]" />
                </div>

                <div>
                    <label htmlFor="password" className="block text-xs font-semibold text-[#262626]">
                        Kata Sandi Baru <span className="text-[#D92020]">*</span>
                    </label>

                    <div className="relative mt-1.5">
                        <input
                            id="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            type={showNewPassword ? 'text' : 'password'}
                            placeholder="Masukkan kata sandi baru (minimal 8 karakter)"
                            autoComplete="new-password"
                            className={getInputClass(Boolean(errors.password))}
                        />
                        <PasswordVisibilityToggle
                            visible={showNewPassword}
                            onToggle={() => setShowNewPassword((prev) => !prev)}
                            label={showNewPassword ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                        />
                    </div>

                    <InputError message={errors.password} className="mt-1.5 text-[11px] text-[#D92020]" />
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="block text-xs font-semibold text-[#262626]">
                        Konfirmasi Kata Sandi Baru <span className="text-[#D92020]">*</span>
                    </label>

                    <div className="relative mt-1.5">
                        <input
                            id="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            type={showConfirmPassword ? 'text' : 'password'}
                            placeholder="Ulangi kata sandi baru"
                            autoComplete="new-password"
                            className={getInputClass(Boolean(errors.password_confirmation))}
                        />
                        <PasswordVisibilityToggle
                            visible={showConfirmPassword}
                            onToggle={() => setShowConfirmPassword((prev) => !prev)}
                            label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                        />
                    </div>

                    <InputError message={errors.password_confirmation} className="mt-1.5 text-[11px] text-[#D92020]" />
                </div>

                <div className="flex flex-col gap-3 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:flex-wrap sm:items-center">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex w-full items-center justify-center rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {processing ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                    </button>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out duration-200"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out duration-200"
                        leaveTo="opacity-0"
                    >
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3 py-1 text-xs font-semibold text-[#1E8E3E]">
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            Tersimpan
                        </span>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
