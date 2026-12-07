import { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';

export default function GuestLayout({
    title = 'SIVALDEN',
    subtitle = '',
    footerHref = '/',
    footerLabel = 'Kembali ke Beranda SIVALDEN',
    children,
}) {
    const [isEntered, setIsEntered] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return undefined;
        }

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setIsEntered(true);
            return undefined;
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
        };
    }, []);

    const cardTransitionClass = `transform-gpu transition-[transform,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-3 scale-[0.99] opacity-0'
    }`;

    const contentStaggerClass = (delayClass) =>
        `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${delayClass} ${
            isEntered ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`;

    return (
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
                                className="h-24 w-24 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-28 sm:w-28"
                            />
                        </Link>

                        <h1 className="mt-2 font-montserrat text-xl font-bold tracking-tight text-[#262626] sm:text-2xl">
                            {title}
                        </h1>

                        {subtitle && (
                            <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-[#7F8C8D]">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    {/* KONTEN HALAMAN */}
                    <div className={contentStaggerClass('delay-150')}>
                        {children}
                    </div>
                </div>

                {/* FOOTER CARD (Sama seperti tampilan Login) */}
                <div className="border-t border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3.5 text-center sm:px-9 sm:py-4">
                    <Link
                        href={footerHref}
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
                        <span>{footerLabel}</span>
                    </Link>
                </div>
            </div>

            {/* COPYRIGHT INFORMASI */}
            <p className={`mt-6 text-center text-[11px] text-[#7F8C8D] sm:mt-8 sm:text-xs ${contentStaggerClass('delay-200')}`}>
                &copy; Diskominfos Pemerintah Kota Denpasar. Hak Cipta Dilindungi.
            </p>
        </div>
    );
}
