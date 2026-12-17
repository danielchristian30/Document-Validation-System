import { useState } from 'react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, useForm } from '@inertiajs/react';

export default function ResetPassword({ token, email }) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        token: token,
        email: email || '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout
            title="Atur Ulang Kata Sandi"
            subtitle="Buat kata sandi baru yang kuat untuk mengamankan kembali akun SIVALDEN Anda."
            backHref={route('login')}
            backLabel="Kembali ke Halaman Masuk"
        >
            <Head title="Atur Ulang Kata Sandi" />

            <form onSubmit={submit} className="mt-6 space-y-4 sm:space-y-5">
                {/* INPUT EMAIL */}
                <div>
                    <label
                        htmlFor="email"
                        className="block font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#262626] sm:text-xs"
                    >
                        Alamat Email
                    </label>
                    <div className="group relative mt-1.5">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition-colors duration-200 group-focus-within:text-[#8B0F14]">
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </span>
                        <input
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            autoComplete="username"
                            onChange={(e) => setData('email', e.target.value)}
                            className={`w-full rounded-[10px] border py-2.5 pl-10 pr-3.5 text-base font-medium text-[#262626] placeholder-[#7F8C8D]/60 transition-all duration-200 focus:outline-none sm:text-sm ${
                                errors.email
                                    ? 'border-[#D92020] bg-[#D92020]/5 focus:border-[#D92020] focus:ring-2 focus:ring-[#D92020]/15'
                                    : 'border-[#E5E7EB] bg-[#FAFAFA]/60 hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:bg-white focus:ring-2 focus:ring-[#8B0F14]/15'
                            }`}
                        />
                    </div>
                    {errors.email && (
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#D92020]">
                            <svg className="mt-0.5 h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{errors.email}</span>
                        </p>
                    )}
                </div>

                {/* INPUT KATA SANDI BARU */}
                <div>
                    <label
                        htmlFor="password"
                        className="block font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#262626] sm:text-xs"
                    >
                        Kata Sandi Baru
                    </label>
                    <div className="group relative mt-1.5">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition-colors duration-200 group-focus-within:text-[#8B0F14]">
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                        </span>
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            autoComplete="new-password"
                            autoFocus
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Minimal 8 karakter"
                            className={`w-full rounded-[10px] border py-2.5 pl-10 pr-11 text-base font-medium text-[#262626] placeholder-[#7F8C8D]/60 transition-all duration-200 focus:outline-none sm:text-sm ${
                                errors.password
                                    ? 'border-[#D92020] bg-[#D92020]/5 focus:border-[#D92020] focus:ring-2 focus:ring-[#D92020]/15'
                                    : 'border-[#E5E7EB] bg-[#FAFAFA]/60 hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:bg-white focus:ring-2 focus:ring-[#8B0F14]/15'
                            }`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#7F8C8D] transition-all duration-150 hover:bg-[#F3F4F6] hover:text-[#262626] active:scale-90"
                        >
                            {showPassword ? (
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.003 10.003 0 012.122-.136c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m-1.748 1.748L3 3l18 18" />
                                </svg>
                            ) : (
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                            )}
                        </button>
                    </div>
                    {errors.password && (
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#D92020]">
                            <svg className="mt-0.5 h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{errors.password}</span>
                        </p>
                    )}
                </div>

                {/* INPUT KONFIRMASI KATA SANDI */}
                <div>
                    <label
                        htmlFor="password_confirmation"
                        className="block font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#262626] sm:text-xs"
                    >
                        Konfirmasi Kata Sandi Baru
                    </label>
                    <div className="group relative mt-1.5">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition-colors duration-200 group-focus-within:text-[#8B0F14]">
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                        </span>
                        <input
                            id="password_confirmation"
                            type={showConfirmPassword ? 'text' : 'password'}
                            name="password_confirmation"
                            value={data.password_confirmation}
                            autoComplete="new-password"
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            placeholder="Ulangi kata sandi baru"
                            className={`w-full rounded-[10px] border py-2.5 pl-10 pr-11 text-base font-medium text-[#262626] placeholder-[#7F8C8D]/60 transition-all duration-200 focus:outline-none sm:text-sm ${
                                errors.password_confirmation
                                    ? 'border-[#D92020] bg-[#D92020]/5 focus:border-[#D92020] focus:ring-2 focus:ring-[#D92020]/15'
                                    : 'border-[#E5E7EB] bg-[#FAFAFA]/60 hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:bg-white focus:ring-2 focus:ring-[#8B0F14]/15'
                            }`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#7F8C8D] transition-all duration-150 hover:bg-[#F3F4F6] hover:text-[#262626] active:scale-90"
                        >
                            {showConfirmPassword ? (
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.003 10.003 0 012.122-.136c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m-1.748 1.748L3 3l18 18" />
                                </svg>
                            ) : (
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                            )}
                        </button>
                    </div>
                    {errors.password_confirmation && (
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#D92020]">
                            <svg className="mt-0.5 h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{errors.password_confirmation}</span>
                        </p>
                    )}
                </div>

                {/* TOMBOL SIMPAN */}
                <div className="pt-1">
                    <button
                        type="submit"
                        disabled={processing}
                        className="group flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#8B0F14] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#6B0A0F] hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-[#7F8C8D]/40 disabled:shadow-none"
                    >
                        {processing ? (
                            <>
                                <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                                <span>Menyimpan Kata Sandi...</span>
                            </>
                        ) : (
                            <span>Simpan Kata Sandi Baru</span>
                        )}
                    </button>
                </div>
            </form>
        </GuestLayout>
    );
}