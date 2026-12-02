import { useEffect, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Login({ status, canResetPassword }) {
    const [showPassword, setShowPassword] = useState(false);
    const [isEntered, setIsEntered] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        login: '',
        password: '',
        remember: false,
    });

    useEffect(() => {
        if (typeof window === 'undefined') {
            return () => reset('password');
        }

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setIsEntered(true);
            return () => reset('password');
        }

        let frameId1 = 0;
        let frameId2 = 0;

        frameId1 = window.requestAnimationFrame(() => {
            frameId2 = window.requestAnimationFrame(() => {
                setIsEntered(true);
            });
        });

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
            reset('password');
        };
    }, []);

    const submit = (e) => {
        e.preventDefault();
        post(route('login'));
    };

    const cardTransitionClass = `transform-gpu transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-3 scale-[0.99] opacity-0'
    }`;

    const contentStaggerClass = (delayClass) =>
        `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${delayClass} ${
            isEntered ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`;

    return (
        <>
            <Head title="Login" />

            <div className="flex min-h-dvh flex-col justify-center bg-[#F5F5F5] bg-[radial-gradient(circle_at_top,_rgba(139,15,20,0.05),_transparent_58%)] px-4 py-6 font-dmsans text-[#262626] selection:bg-[#8B0F14] selection:text-white sm:px-6 sm:py-12 lg:px-8">
                {/* CONTAINER CARD UTAMA */}
                <div
                    className={`mx-auto w-full max-w-[430px] overflow-hidden rounded-2xl border border-[#E5E7EB]/90 bg-white shadow-[0_12px_32px_-12px_rgba(38,38,38,0.12)] transition-shadow duration-300 hover:shadow-[0_16px_36px_-12px_rgba(38,38,38,0.16)] ${cardTransitionClass}`}
                >
                    {/* Bar Identitas Resmi 4px */}
                    <div
                        className={`h-1 w-full origin-left bg-gradient-to-r from-[#8B0F14] via-[#C8102E] to-[#8B0F14] transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                            isEntered ? 'scale-x-100' : 'scale-x-0'
                        }`}
                    />

                    <div className="px-5 py-7 sm:p-9">
                        {/* BRAND HEADER */}
                        <div className={`text-center ${contentStaggerClass('delay-75')}`}>
                            <Link
                                href="/"
                                className="group inline-flex items-center justify-center rounded-xl transition-transform duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0F14]/40 active:scale-95"
                            >
                                <img
                                    src="/assets/logo.avif"
                                    alt="Logo SIVALDEN"
                                    className="h-24 w-24 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-32 sm:w-32"
                                />
                            </Link>

                            <h1 className="mt-2 font-montserrat text-xl font-bold tracking-tight text-[#262626] sm:text-2xl">
                                SIVALDEN
                            </h1>
                            <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-[#7F8C8D]">
                                Masukkan kredensial username atau email resmi untuk mengelola validasi dokumen.
                            </p>
                        </div>

                        {/* STATUS NOTIFIKASI (JIKA ADA FLASH SESSION) */}
                        {status && (
                            <div
                                role="status"
                                className={`mt-5 rounded-xl border border-[#1E8E3E]/25 bg-[#1E8E3E]/10 px-3.5 py-2.5 text-center text-xs font-semibold text-[#1E8E3E] ${contentStaggerClass('delay-100')}`}
                            >
                                {status}
                            </div>
                        )}

                        {/* FORM LOGIN */}
                        <form
                            onSubmit={submit}
                            className={`mt-6 space-y-4 sm:mt-7 sm:space-y-5 ${contentStaggerClass('delay-150')}`}
                        >
                            {/* INPUT EMAIL / USERNAME */}
                            <div>
                                <label
                                    htmlFor="login"
                                    className="block font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#262626] sm:text-xs"
                                >
                                    Username / Email
                                </label>
                                <div className="group relative mt-1.5">
                                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition-colors duration-200 group-focus-within:text-[#8B0F14]">
                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </span>
                                    <input
                                        id="login"
                                        type="text"
                                        name="login"
                                        value={data.login}
                                        autoComplete="username"
                                        autoFocus
                                        onChange={(e) => setData('login', e.target.value)}
                                        placeholder="Username atau email@denpasarkota.com"
                                        className={`w-full rounded-[10px] border py-2.5 pl-10 pr-3.5 text-base font-medium text-[#262626] placeholder-[#7F8C8D]/60 transition-all duration-200 focus:outline-none sm:text-sm ${
                                            errors.login
                                                ? 'border-[#D92020] bg-[#D92020]/5 focus:border-[#D92020] focus:ring-2 focus:ring-[#D92020]/15'
                                                : 'border-[#E5E7EB] bg-[#FAFAFA]/60 hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:bg-white focus:ring-2 focus:ring-[#8B0F14]/15'
                                        }`}
                                    />
                                </div>
                                {errors.login && (
                                    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#D92020]">
                                        <svg className="mt-0.5 h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span>{errors.login}</span>
                                    </p>
                                )}
                            </div>

                            {/* INPUT PASSWORD */}
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <label
                                        htmlFor="password"
                                        className="block font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#262626] sm:text-xs"
                                    >
                                        Kata Sandi
                                    </label>
                                    {canResetPassword && (
                                        <Link
                                            href={route('password.request')}
                                            className="text-xs font-semibold text-[#8B0F14] transition-colors duration-150 hover:text-[#6B0A0F] hover:underline"
                                        >
                                            Lupa kata sandi?
                                        </Link>
                                    )}
                                </div>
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
                                        autoComplete="current-password"
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="••••••••"
                                        className={`w-full rounded-[10px] border py-2.5 pl-10 pr-11 text-base font-medium text-[#262626] placeholder-[#7F8C8D]/60 transition-all duration-200 focus:outline-none sm:text-sm ${
                                            errors.password
                                                ? 'border-[#D92020] bg-[#D92020]/5 focus:border-[#D92020] focus:ring-2 focus:ring-[#D92020]/15'
                                                : 'border-[#E5E7EB] bg-[#FAFAFA]/60 hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:bg-white focus:ring-2 focus:ring-[#8B0F14]/15'
                                        }`}
                                    />
                                    {/* TOGGLE SHOW/HIDE PASSWORD */}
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

                            {/* CHECKBOX INGAT SAYA */}
                            <div className="flex items-center pt-0.5">
                                <input
                                    id="remember"
                                    type="checkbox"
                                    name="remember"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="h-4 w-4 cursor-pointer rounded border-[#D1D5DB] text-[#8B0F14] accent-[#8B0F14] transition duration-150 focus:ring-[#8B0F14]"
                                />
                                <label
                                    htmlFor="remember"
                                    className="ml-2.5 block cursor-pointer select-none text-xs font-medium text-[#7F8C8D] transition-colors duration-150 hover:text-[#262626]"
                                >
                                    Ingat akun saya di perangkat ini
                                </label>
                            </div>

                            {/* TOMBOL SUBMIT */}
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
                                            <span>Memproses...</span>
                                        </>
                                    ) : (
                                        <span>Masuk</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* FOOTER CARD */}
                    <div className="border-t border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3.5 text-center sm:px-9 sm:py-4">
                        <Link
                            href="/"
                            className="group inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#7F8C8D] transition-colors duration-200 hover:text-[#8B0F14]"
                        >
                            <svg
                                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                            <span>Kembali ke Beranda SIVALDEN</span>
                        </Link>
                    </div>
                </div>

                {/* COPYRIGHT INFORMASI */}
                <p className={`mt-6 text-center text-[11px] text-[#7F8C8D] sm:mt-8 sm:text-xs ${contentStaggerClass('delay-200')}`}>
                    &copy; Diskominfos Pemerintah Kota Denpasar. Hak Cipta Dilindungi.
                </p>
            </div>
        </>
    );
}