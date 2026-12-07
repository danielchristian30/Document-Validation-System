import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link } from '@inertiajs/react';

export default function ForgotPassword() {
    return (
        <GuestLayout
            title="Lupa Kata Sandi?"
            subtitle="Pengaturan ulang kata sandi dilakukan melalui Administrator sistem untuk menjaga keamanan akun internal."
            footerHref="/"
            footerLabel="Kembali ke Beranda SIVALDEN"
        >
            <Head title="Lupa Kata Sandi" />

            <div className="mt-6 space-y-5">
                {/* KOTAK INFORMASI HUBUNGI ADMIN */}
                <div className="rounded-xl border border-[#8B0F14]/20 bg-[#FCEBEC]/45 p-4">
                    <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#8B0F14] text-white shadow-xs">
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                        </div>

                        <div className="min-w-0 flex-1">
                            <h2 className="font-montserrat text-xs font-bold uppercase tracking-wide text-[#8B0F14]">
                                Hubungi Administrator
                            </h2>
                            <p className="mt-1 text-xs leading-relaxed text-[#525252]">
                                Silakan hubungi <strong className="font-semibold text-[#262626]">Admin Bidang</strong>{' '}
                                untuk meminta pembaruan kata sandi akun Anda.
                            </p>
                        </div>
                    </div>

                    {/* DAFTAR DATA YANG PERLU DISIAPKAN */}
                    <div className="mt-3.5 border-t border-[#8B0F14]/15 pt-3">
                        <p className="font-montserrat text-[11px] font-bold text-[#262626]">
                            Sertakan data berikut saat menghubungi Admin:
                        </p>
                        <ul className="mt-1.5 space-y-1.5 text-xs text-[#525252]">
                            <li className="flex items-center gap-2">
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B0F14]" />
                                <span>Nama Lengkap &amp; NIP</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B0F14]" />
                                <span>Username atau Email Akun Terdaftar</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B0F14]" />
                                <span>Bidang / Unit Kerja</span>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* TOMBOL AKSI KEMBALI KE LOGIN */}
                <div className="space-y-2.5 pt-1">
                    <Link
                        href={route('login')}
                        className="group flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#8B0F14] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#6B0A0F] hover:shadow-md active:translate-y-0 active:scale-[0.98]"
                    >
                        <svg
                            className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                        </svg>
                        <span>Kembali ke Halaman Login</span>
                    </Link>
                </div>
            </div>
        </GuestLayout>
    );
}
