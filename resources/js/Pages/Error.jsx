import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import Footer from '@/Components/Footer';

const ERROR_CONFIG = {
    401: {
        code: '401',
        pageTitle: 'Autentikasi Diperlukan',
        description:
            'Sesi masuk Anda tidak ditemukan atau telah berakhir. Silakan masuk kembali menggunakan akun resmi untuk mengakses layanan SIVALDEN.',
        primaryAction: 'login',
        showBackButton: false,
    },
    403: {
        code: '403',
        pageTitle: 'Akses Ditolak',
        description:
            'Akun atau alamat IP Anda tidak memiliki hak akses untuk membuka halaman maupun menjalankan tindakan ini.',
        primaryAction: 'home',
        showBackButton: true,
    },
    404: {
        code: '404',
        pageTitle: 'Halaman Tidak Ditemukan',
        description:
            'Halaman yang Anda tuju tidak tersedia, telah dipindahkan, atau data dokumen yang dicari sudah dihapus dari sistem.',
        primaryAction: 'home',
        showBackButton: true,
    },
    419: {
        code: '419',
        pageTitle: 'Sesi Halaman Kedaluwarsa',
        description:
            'Sesi keamanan formulir telah kedaluwarsa karena halaman terlalu lama tidak aktif. Muat ulang halaman untuk memperbarui sesi.',
        primaryAction: 'reload',
        showBackButton: false,
    },
    429: {
        code: '429',
        pageTitle: 'Terlalu Banyak Permintaan',
        description:
            'Sistem membatasi akses sementara karena terdeteksi terlalu banyak permintaan dalam waktu singkat. Tunggu beberapa saat lalu coba lagi.',
        primaryAction: 'reload',
        showBackButton: true,
    },
    500: {
        code: '500',
        pageTitle: 'Gangguan Server',
        description:
            'Terjadi kendala internal pada server saat memproses permintaan Anda. Silakan muat ulang halaman atau coba kembali beberapa saat lagi.',
        primaryAction: 'reload',
        showBackButton: false,
    },
    501: {
        code: '501',
        pageTitle: 'Layanan Tidak Tersedia',
        description:
            'Permintaan atau metode layanan yang dikirimkan tidak didukung oleh server SIVALDEN.',
        primaryAction: 'home',
        showBackButton: true,
    },
    503: {
        code: '503',
        pageTitle: 'Pemeliharaan Sistem',
        description:
            'Sistem SIVALDEN sedang dalam pemeliharaan terjadwal untuk peningkatan layanan. Silakan periksa kembali dalam beberapa menit.',
        primaryAction: 'reload',
        showBackButton: false,
    },
};

export default function ErrorPage({ status = 404 }) {
    const { props } = usePage();
    const auth = props?.auth ?? { user: null };
    const user = auth?.user;

    const config = ERROR_CONFIG[status] || {
        code: String(status),
        pageTitle: 'Terjadi Kendala',
        description:
            'Permintaan Anda tidak dapat diproses saat ini. Silakan kembali ke beranda atau muat ulang halaman.',
        primaryAction: 'home',
        showBackButton: true,
    };

    const homeUrl = user
        ? user.role === 'superadmin'
            ? '/superadmin/dashboard'
            : user.role === 'admin'
              ? '/admin/dashboard'
              : user.role === 'employee'
                ? '/employee/dashboard'
                : '/'
        : '/';

    const handleBack = () => {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = homeUrl;
        }
    };

    const handleReload = () => {
        window.location.reload();
    };

    return (
        <>
            <Head title={`${config.code} - ${config.pageTitle} | SIVALDEN`} />

            <div className="flex min-h-screen flex-col bg-[#F5F5F5] font-dmsans text-[#262626] selection:bg-[#8B0F14] selection:text-white">
                <Navbar auth={auth} />

                <main className="relative flex flex-1 items-center border-b border-[#E5E7EB] bg-white">
                    <div className="absolute inset-y-0 left-0 w-1.5 bg-[#8B0F14]" aria-hidden="true" />

                    <div className="mx-auto w-full max-w-5xl px-6 py-20 sm:py-28 lg:px-8">
                        <h1 className="select-none font-montserrat text-7xl font-extrabold leading-none tracking-tighter text-[#262626]/85 sm:text-8xl lg:text-[8.5rem]">
                            {config.code}
                        </h1>

                        <p className="mt-6 max-w-xl text-base leading-relaxed text-[#7F8C8D] sm:text-lg">
                            {config.description}
                        </p>

                        <div className="mt-10 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
                            {config.primaryAction === 'home' && (
                                <Link
                                    href={homeUrl}
                                    className="inline-flex items-center justify-center rounded-[8px] bg-[#8B0F14] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F]"
                                >
                                    {user ? 'Kembali ke Dashboard' : 'Kembali ke Beranda'}
                                </Link>
                            )}

                            {config.primaryAction === 'login' && (
                                <a
                                    href="/login"
                                    className="inline-flex items-center justify-center rounded-[8px] bg-[#8B0F14] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F]"
                                >
                                    Masuk ke Sistem
                                </a>
                            )}

                            {config.primaryAction === 'reload' && (
                                <button
                                    type="button"
                                    onClick={handleReload}
                                    className="inline-flex items-center justify-center rounded-[8px] bg-[#8B0F14] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F]"
                                >
                                    Muat Ulang Halaman
                                </button>
                            )}
                        </div>
                    </div>
                </main>

                <div id="kontak">
                    <Footer />
                </div>
            </div>
        </>
    );
}