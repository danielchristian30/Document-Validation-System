import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import Navbar from '@/Components/Navbar';
import Footer from '@/Components/Footer';

function FAQItem({ question, answer, isOpen, onToggle }) {
    return (
        <div className="border-b border-[#E5E7EB] last:border-none">
            <button
                type="button"
                aria-expanded={isOpen}
                onClick={onToggle}
                className="flex w-full items-center justify-between gap-4 py-5 text-left transition hover:text-[#8B0F14] focus:outline-none"
            >
                <span
                    className={`font-montserrat text-sm font-bold leading-snug transition-colors sm:text-base ${
                        isOpen ? 'text-[#8B0F14]' : 'text-[#262626]'
                    }`}
                >
                    {question}
                </span>
                <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isOpen
                            ? 'bg-[#8B0F14] text-white'
                            : 'bg-[#FCEBEC] text-[#8B0F14]'
                    }`}
                >
                    <svg
                        className={`h-4 w-4 transform transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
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
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                    isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                }`}
            >
                <p className="pb-5 pr-4 text-sm leading-relaxed text-[#525252] sm:pr-10">
                    {answer}
                </p>
            </div>
        </div>
    );
}

export default function Welcome({ auth }) {
    const [openFaqIndex, setOpenFaqIndex] = useState(null);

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

            <div className="bg-[#F5F5F5] font-dmsans text-[#262626] selection:bg-[#8B0F14] selection:text-white">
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
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm text-white shadow-sm backdrop-blur-md">
                            <svg className="h-4 w-4 text-[#1E8E3E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Layanan Resmi Pemerintah Kota Denpasar
                        </div>

                        <h2 className="max-w-4xl font-montserrat text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
                            Cek Keaslian Dokumen Resmi Secara <span className="text-[#E6001A]">Real-Time</span>
                        </h2>

                        <p className="mt-6 max-w-2xl text-lg text-gray-200">
                            Pastikan dokumen dari pemerintah kota Denpasar benar-benar asli. Sistem otomatis mendeteksi perubahan isi dokumen sekecil apa pun untuk mencegah pemalsuan data.
                        </p>

                        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                            <a href="/validasi" className="flex items-center justify-center gap-2 rounded-[8px] bg-[#8B0F14] px-8 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F]">
                                Mulai Cek Dokumen
                            </a>
                        </div>
                    </div>
                </section>

                {/* --- SECTION 2: CARA KERJA SIVALDEN --- */}
                <section id="cara-kerja" className="bg-white py-20 sm:py-24">
                    <div className="mx-auto max-w-7xl px-6 lg:px-8">
                        <div className="mx-auto max-w-2xl text-center">
                            <span className="inline-flex items-center rounded-full bg-[#FCEBEC] px-3.5 py-1 text-xs font-semibold text-[#8B0F14]">
                                Mudah & Cepat
                            </span>
                            <h2 className="mt-3 font-montserrat text-3xl font-extrabold tracking-tight text-[#262626] sm:text-4xl">
                                Cara Kerja SIVALDEN
                            </h2>
                            <p className="mt-3 text-base leading-relaxed text-[#7F8C8D] sm:text-lg">
                                Cukup ikuti 4 langkah sederhana berikut untuk memastikan keaslian dokumen digital Anda tanpa perlu keahlian teknis.
                            </p>
                        </div>

                        {/* 4 Kartu Langkah */}
                        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {steps.map((step) => (
                                <div
                                    key={step.id}
                                    className="group relative flex flex-col rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#8B0F14]/30 hover:bg-white hover:shadow-md"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14] transition-colors group-hover:bg-[#8B0F14] group-hover:text-white">
                                            {step.icon}
                                        </div>
                                        <span className="font-montserrat text-xs font-bold tracking-wider text-[#9CA3AF]">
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
                            ))}
                        </div>
                    </div>
                </section>

                {/* --- SECTION 3: LAYANAN BANTUAN & FAQ (ACCORDION TUNGGAL) --- */}
                <section id="faq-bantuan" className="border-t border-[#E5E7EB] bg-[#F5F5F5] px-6 py-20 sm:py-24">
                    <div className="mx-auto max-w-4xl">
                        <div className="mb-12 text-center">
                            <span className="inline-flex items-center rounded-full bg-[#FCEBEC] px-3.5 py-1 text-xs font-semibold text-[#8B0F14]">
                                Pusat Bantuan
                            </span>
                            <h2 className="mt-3 font-montserrat text-3xl font-extrabold text-[#262626] sm:text-4xl">
                                Pertanyaan yang Sering Diajukan
                            </h2>
                            <p className="mt-3 text-base text-[#7F8C8D]">
                                Jawaban singkat seputar cara memeriksa dokumen dan mengatasi kendala yang mungkin Anda temui.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-[#E5E7EB] bg-white px-6 py-2 shadow-sm sm:px-8">
                            {faqs.map((faq, index) => (
                                <FAQItem
                                    key={index}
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
                <div id="kontak">
                    <Footer />
                </div>
            </div>
        </>
    );
}