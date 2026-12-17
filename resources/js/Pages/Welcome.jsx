import { Head, Link } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Navbar from '@/Components/Navbar';
import Footer from '@/Components/Footer';

const EASE_OUT_CLASS = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

function useInViewOnce(options = {}) {
    const { threshold = 0.12, rootMargin = '0px 0px -48px 0px' } = options;
    const ref = useRef(null);
    const [isInView, setIsInView] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion || typeof window.IntersectionObserver === 'undefined') {
            setIsInView(true);
            return undefined;
        }

        const element = ref.current;
        if (!element) return undefined;

        // Jika elemen sudah terlihat atau sudah terlewati saat pertama dimuat (mis. lewat anchor link)
        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96) {
            setIsInView(true);
            return undefined;
        }

        const observer = new window.IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    observer.unobserve(entry.target);
                }
            },
            { threshold, rootMargin }
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, [threshold, rootMargin]);

    return [ref, isInView];
}

function FAQItem({ question, answer, isOpen, onToggle, isVisible, index }) {
    return (
        <div
            style={{ transitionDelay: isVisible ? `${Math.min(index, 6) * 55}ms` : '0ms' }}
            className={`border-b border-[#E5E7EB] last:border-none transform-gpu transition-[opacity,transform] duration-[420ms] ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
        >
            <button
                type="button"
                aria-expanded={isOpen}
                onClick={onToggle}
                className="group flex w-full items-center justify-between gap-4 py-5 text-left transition-colors duration-200 hover:text-[#8B0F14] focus:outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-[#8B0F14]/25"
            >
                <span
                    className={`font-montserrat text-sm font-bold leading-snug transition-colors duration-200 sm:text-base ${
                        isOpen ? 'text-[#8B0F14]' : 'text-[#262626] group-hover:text-[#8B0F14]'
                    }`}
                >
                    {question}
                </span>
                <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transform-gpu transition-[background-color,color,transform] duration-200 group-hover:scale-105 group-active:scale-95 motion-reduce:transition-none motion-reduce:transform-none ${
                        isOpen
                            ? 'bg-[#8B0F14] text-white'
                            : 'bg-[#FCEBEC] text-[#8B0F14]'
                    }`}
                >
                    <svg
                        className={`h-4 w-4 transform-gpu transition-transform duration-300 ${EASE_OUT_CLASS} motion-reduce:transition-none ${
                            isOpen ? 'rotate-180' : 'rotate-0'
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </span>
            </button>

            <div
                inert={isOpen ? undefined : ''}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ${EASE_OUT_CLASS} motion-reduce:transition-none ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
            >
                <div className="overflow-hidden">
                    <p
                        className={`pb-5 pr-4 text-sm leading-relaxed text-[#525252] transform-gpu transition-transform duration-300 ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none sm:pr-10 ${
                            isOpen ? 'translate-y-0' : '-translate-y-1.5'
                        }`}
                    >
                        {answer}
                    </p>
                </div>
            </div>
        </div>
    );
}

export default function Welcome({ auth }) {
    const [openFaqIndex, setOpenFaqIndex] = useState(null);
    const [isHeroEntered, setIsHeroEntered] = useState(false);

    const [stepsHeaderRef, stepsHeaderInView] = useInViewOnce({ threshold: 0.15 });
    const [stepsGridRef, stepsGridInView] = useInViewOnce({ threshold: 0.1 });
    const [faqHeaderRef, faqHeaderInView] = useInViewOnce({ threshold: 0.15 });
    const [faqListRef, faqListInView] = useInViewOnce({ threshold: 0.08 });
    const [footerRef, footerInView] = useInViewOnce({ threshold: 0.02, rootMargin: '0px 0px -16px 0px' });

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setIsHeroEntered(true);
            return undefined;
        }

        let frameId1 = 0;
        let frameId2 = 0;

        frameId1 = window.requestAnimationFrame(() => {
            frameId2 = window.requestAnimationFrame(() => {
                setIsHeroEntered(true);
            });
        });

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
        };
    }, []);

    const heroItemClass = `transform-gpu transition-[opacity,transform] duration-[580ms] ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none ${
        isHeroEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
    }`;

    const revealItemClass = (visible) =>
        `transform-gpu transition-[opacity,transform] duration-[520ms] ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none ${
            visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`;

    const steps = [
        {
            id: 1,
            title: 'Unggah Dokumen',
            description: 'Pilih berkas dokumen digital resmi Anda (format PDF, Excel, atau CSV) pada halaman pengecekan.',
            icon: (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
            ),
        },
        {
            id: 2,
            title: 'Pemeriksaan Otomatis',
            description: 'Sistem membaca isi dan keutuhan berkas secara otomatis dalam hitungan detik.',
            icon: (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
            ),
        },
        {
            id: 3,
            title: 'Pencocokan Data Resmi',
            description: 'Kode pengaman dokumen dicocokkan langsung dengan arsip resmi Pemerintah Kota Denpasar.',
            icon: (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
            ),
        },
        {
            id: 4,
            title: 'Hasil Langsung Muncul',
            description: 'Ketahui seketika apakah dokumen tersebut asli dan sah, atau sudah pernah diubah.',
            icon: (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
        },
    ];

    const faqs = [
        {
            question: 'Bagaimana jika dokumen dinyatakan "Tidak Valid"?',
            answer: 'Artinya isi dokumen tersebut sudah berbeda dari versi aslinya—misalnya ada tulisan, angka, atau tanggal yang diubah. Jangan gunakan dokumen tersebut dan segera konfirmasi ke instansi penerbit atau kanal pengaduan resmi Diskominfos Kota Denpasar.',
        },
        {
            question: 'Apakah dokumen yang saya unggah akan disimpan di server?',
            answer: 'Tidak sama sekali. SIVALDEN menjaga penuh privasi Anda. Berkas yang Anda unggah hanya dibaca sementara untuk mencocokkan keasliannya, lalu langsung dihapus otomatis dari sistem setelah pengecekan selesai.',
        },
        {
            question: 'Format file apa saja yang bisa dicek di SIVALDEN?',
            answer: 'Saat ini Anda dapat memeriksa keaslian dokumen digital resmi berformat PDF, Excel (XLSX), maupun CSV yang diterbitkan oleh instansi di lingkungan Pemerintah Kota Denpasar.',
        },
        {
            question: 'Mengapa dokumen asli saya gagal terbaca saat diperiksa?',
            answer: 'Pastikan berkas yang diunggah adalah file digital asli yang diunduh langsung dari sumber resmi—bukan hasil foto kamera, scan ulang, atau file yang sudah dikompres sehingga kode keamanannya tidak berubah.',
        },
        {
            question: 'Di mana saya bisa mendapatkan dokumen resmi Kota Denpasar?',
            answer: (
                <>
                    Anda dapat mengunduh dokumen dan data resmi melalui portal terbuka Pemerintah Kota Denpasar{' '}
                    <a
                        href="https://dota.denpasarkota.go.id"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#8B0F14] underline decoration-[#8B0F14]/40 underline-offset-2 transition hover:text-[#6B0A0F] hover:decoration-[#6B0A0F]"
                    >
                        dota.denpasarkota.go.id
                    </a>{' '}
                    atau langsung dari dinas dan instansi penerbit terkait.
                </>
            ),
        },
        {
            question: 'Siapa yang dapat dihubungi jika mengalami kendala?',
            answer: 'Anda dapat menghubungi tim layanan bantuan Diskominfos Kota Denpasar melalui WhatsApp Pengaduan, Email resmi, atau nomor layanan bantuan yang tertera pada bagian bawah halaman ini.',
        },
    ];

    return (
        <>
            <Head title="Selamat Datang" />

            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    html {
                        scroll-behavior: smooth;
                    }
                }
            `}</style>

            <div className="overflow-x-clip bg-[#F5F5F5] font-dmsans text-[#262626] selection:bg-[#8B0F14] selection:text-white">
                {/* Navbar */}
                <Navbar auth={auth} />

                {/* --- SECTION 1: HERO (DIPERTAHANKAN UTUH) --- */}
                <section
                    className="relative flex min-h-[calc(100vh-73px)] w-full items-center overflow-hidden bg-cover bg-fixed bg-center"
                    style={{ backgroundImage: `url('/assets/bajra-sandhi_landscape.webp')` }}
                >
                    {/* Dark Overlay */}
                    <div className="absolute inset-0 z-0 bg-black/75"></div>

                    <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start px-6 py-20 text-left lg:py-32">
                        <div
                            style={{ transitionDelay: isHeroEntered ? '0ms' : '0ms' }}
                            className={`mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm text-white shadow-sm backdrop-blur-md ${heroItemClass}`}
                        >
                            <svg className="h-4 w-4 text-[#1E8E3E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Layanan Resmi Pemerintah Kota Denpasar
                        </div>

                        <h2
                            style={{ transitionDelay: isHeroEntered ? '90ms' : '0ms' }}
                            className={`max-w-4xl font-montserrat text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl ${heroItemClass}`}
                        >
                            Cek Keaslian Dokumen Resmi Secara <span className="text-[#E6001A]">Real-Time</span>
                        </h2>

                        <p
                            style={{ transitionDelay: isHeroEntered ? '180ms' : '0ms' }}
                            className={`mt-6 max-w-2xl text-lg text-gray-200 ${heroItemClass}`}
                        >
                            Pastikan dokumen dari pemerintah kota Denpasar benar-benar asli. Sistem otomatis mendeteksi perubahan isi dokumen sekecil apa pun untuk mencegah pemalsuan data.
                        </p>

                        <div
                            style={{ transitionDelay: isHeroEntered ? '270ms' : '0ms' }}
                            className={`mt-10 flex flex-col gap-4 sm:flex-row ${heroItemClass}`}
                        >
                            <a
                                href="/validasi"
                                className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-[8px] bg-[#8B0F14] px-8 py-3.5 text-base font-semibold text-white shadow-sm transform-gpu transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[#6B0A0F] hover:shadow-lg active:translate-y-0 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
                            >
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transform-gpu transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
                                />
                                <span className="relative z-10">Mulai Cek Dokumen</span>
                            </a>
                        </div>
                    </div>
                </section>

                {/* --- SECTION 2: CARA KERJA SIVALDEN --- */}
                <section id="cara-kerja" className="bg-white py-20 sm:py-24">
                    <div className="mx-auto max-w-7xl px-6 lg:px-8">
                        <div ref={stepsHeaderRef} className="mx-auto max-w-2xl text-center">
                            <span
                                style={{ transitionDelay: stepsHeaderInView ? '0ms' : '0ms' }}
                                className={`inline-flex items-center rounded-full bg-[#FCEBEC] px-3.5 py-1 text-xs font-semibold text-[#8B0F14] ${revealItemClass(stepsHeaderInView)}`}
                            >
                                Mudah & Cepat
                            </span>
                            <h2
                                style={{ transitionDelay: stepsHeaderInView ? '80ms' : '0ms' }}
                                className={`mt-3 font-montserrat text-3xl font-extrabold tracking-tight text-[#262626] sm:text-4xl ${revealItemClass(stepsHeaderInView)}`}
                            >
                                Cara Kerja SIVALDEN
                            </h2>
                            <p
                                style={{ transitionDelay: stepsHeaderInView ? '160ms' : '0ms' }}
                                className={`mt-3 text-base leading-relaxed text-[#7F8C8D] sm:text-lg ${revealItemClass(stepsHeaderInView)}`}
                            >
                                Cukup ikuti 4 langkah sederhana berikut untuk memastikan keaslian dokumen digital Anda tanpa perlu keahlian teknis.
                            </p>
                        </div>

                        {/* 4 Kartu Langkah (Wrapper scroll-reveal terpisah agar hover tanpa delay) */}
                        <div ref={stepsGridRef} className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {steps.map((step, index) => (
                                <div
                                    key={step.id}
                                    style={{ transitionDelay: stepsGridInView ? `${index * 85}ms` : '0ms' }}
                                    className={`transform-gpu transition-[opacity,transform] duration-[540ms] ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none ${
                                        stepsGridInView
                                            ? 'opacity-100 translate-y-0 scale-100'
                                            : 'opacity-0 translate-y-5 scale-[0.98]'
                                    }`}
                                >
                                    <div className="group relative flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-6 transform-gpu transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-[#8B0F14]/30 hover:bg-white hover:shadow-md motion-reduce:transition-none motion-reduce:transform-none">
                                        <div className="flex items-center justify-between">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14] transform-gpu transition-[background-color,color,transform] duration-200 group-hover:scale-105 group-hover:bg-[#8B0F14] group-hover:text-white motion-reduce:transition-none motion-reduce:transform-none">
                                                {step.icon}
                                            </div>
                                            <span className="font-montserrat text-xs font-bold tracking-wider text-[#9CA3AF] transition-colors duration-200 group-hover:text-[#8B0F14]">
                                                LANGKAH 0{step.id}
                                            </span>
                                        </div>

                                        <h3 className="mt-5 font-montserrat text-lg font-bold text-[#262626]">
                                            {step.title}
                                        </h3>
                                        <p className="mt-2 text-sm leading-relaxed text-[#525252]">
                                            {step.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* --- SECTION 3: LAYANAN BANTUAN & FAQ (ACCORDION TUNGGAL) --- */}
                <section id="faq-bantuan" className="border-t border-[#E5E7EB] bg-[#F5F5F5] px-6 py-20 sm:py-24">
                    <div className="mx-auto max-w-4xl">
                        <div ref={faqHeaderRef} className="mb-12 text-center">
                            <span
                                style={{ transitionDelay: faqHeaderInView ? '0ms' : '0ms' }}
                                className={`inline-flex items-center rounded-full bg-[#FCEBEC] px-3.5 py-1 text-xs font-semibold text-[#8B0F14] ${revealItemClass(faqHeaderInView)}`}
                            >
                                Pusat Bantuan
                            </span>
                            <h2
                                style={{ transitionDelay: faqHeaderInView ? '80ms' : '0ms' }}
                                className={`mt-3 font-montserrat text-3xl font-extrabold text-[#262626] sm:text-4xl ${revealItemClass(faqHeaderInView)}`}
                            >
                                Pertanyaan yang Sering Diajukan
                            </h2>
                            <p
                                style={{ transitionDelay: faqHeaderInView ? '160ms' : '0ms' }}
                                className={`mt-3 text-base text-[#7F8C8D] ${revealItemClass(faqHeaderInView)}`}
                            >
                                Jawaban singkat seputar cara memeriksa dokumen dan mengatasi kendala yang mungkin Anda temui.
                            </p>
                        </div>

                        <div
                            ref={faqListRef}
                            className={`rounded-2xl border border-[#E5E7EB] bg-white px-6 py-2 shadow-sm sm:px-8 transform-gpu transition-[opacity,transform] duration-[520ms] ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none ${
                                faqListInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
                            }`}
                        >
                            {faqs.map((faq, index) => (
                                <FAQItem
                                    key={index}
                                    index={index}
                                    isVisible={faqListInView}
                                    question={faq.question}
                                    answer={faq.answer}
                                    isOpen={openFaqIndex === index}
                                    onToggle={() =>
                                        setOpenFaqIndex((prev) => (prev === index ? null : index))
                                    }
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* Footer (Sudah memuat id="kontak" di dalamnya) */}
                <div
                    id="kontak"
                    ref={footerRef}
                    className={`transform-gpu transition-[opacity,transform] duration-[520ms] ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none ${
                        footerInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                    }`}
                >
                    <Footer />
                </div>
            </div>
        </>
    );
}