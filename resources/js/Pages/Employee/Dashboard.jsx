import React from 'react';
import { Head, usePage, Link } from '@inertiajs/react';
import EmployeeLayout from '@/Layouts/EmployeeLayout';
import { Icon, PageHeader, PanelHeader, StatCard, StatusBadge } from '@/Components/EmployeeUI';

const docs = [
    {
        id: 1,
        name: 'Laporan Statistik Kependudukan Triwulan III',
        category: 'Laporan Statistik',
        date: '18 Nov 2026 · 09.42',
        status: 'Valid',
    },
    {
        id: 2,
        name: 'Data Perkembangan Ekonomi Daerah',
        category: 'Data Sektoral',
        date: '17 Nov 2026 · 08.50',
        status: 'Valid',
    },
    {
        id: 3,
        name: 'Berita Acara Verifikasi Walidata Kominfo',
        category: 'Berita Acara',
        date: '15 Nov 2026 · 15.16',
        status: 'Gagal',
    },
];

export default function EmployeeDashboard({ user: pageUser }) {
    const { props } = usePage();
    const user = pageUser || props.auth?.user || {};
    const displayName = user.name || user.username || 'Ni Made Puspita';
    const bidangValue = user.bidang || user.division || 'Bidang Statistik';
    const bidang = typeof bidangValue === 'object'
        ? bidangValue.name || 'Bidang Statistik'
        : bidangValue;

    const activities = [
        {
            title: 'Dokumen berhasil ditandatangani',
            description: 'Laporan Statistik Kependudukan Triwulan III',
            meta: 'SHA-256 Terbit',
            time: '09.42 WITA',
            icon: 'check',
            tone: 'green',
        },
        {
            title: 'Dokumen baru diunggah',
            description: 'Data Perkembangan Ekonomi Daerah',
            meta: 'Data Sektoral',
            time: '08.50 WITA',
            icon: 'document',
            tone: 'maroon',
        },
        {
            title: 'Ekstraksi PDF gagal diproses',
            description: 'Berita Acara Verifikasi Walidata Kominfo',
            meta: 'Perlu OCR / Unggah Ulang',
            time: 'Kemarin',
            icon: 'shield',
            tone: 'red',
        },
    ];

    const activityTones = {
        maroon: 'bg-[#FCEBEC] text-[#8B0F14]',
        green: 'bg-[#E6F4EA] text-[#1E8E3E]',
        red: 'bg-[#FCEBEC] text-[#D92020]',
    };

    return (
        <EmployeeLayout>
            <Head title="Dashboard Pegawai" />

            <PageHeader
                title={`Dashboard Pegawai ${bidang}`}
                description={`Halo, ${displayName}. Unggah dokumen resmi sesuai kategori bidang, pantau hasil ekstraksi hash, dan kelola tanda tangan digital Anda.`}
                action={
                    <Link
                        href="/employee/document-upload"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 sm:w-auto"
                    >
                        <Icon name="upload" size={16} />
                        Sign Dokumen
                    </Link>
                }
            />

            {/* Ruang lingkup bidang */}
            <section className="group mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14] transition-transform duration-200 group-hover:scale-110">
                            <Icon name="building" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                Unit Kerja & Pegawai Aktif
                            </p>
                            <p className="mt-1 truncate font-montserrat text-sm font-bold text-[#262626]">
                                {bidang} · {displayName}
                            </p>
                        </div>
                    </div>

                    <Link
                        href="/validasi"
                        className="w-fit text-[11px] font-semibold text-[#8B0F14] transition-colors hover:text-[#E6001A] hover:underline"
                    >
                        Buka Portal Validasi Publik →
                    </Link>
                </div>
            </section>

            {/* Statistik dokumen pegawai */}
            <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                <StatCard
                    label="Total Dokumen"
                    value="24"
                    detail={`Dokumen yang Anda unggah pada ${bidang}`}
                    icon="document"
                    tone="maroon"
                />
                <StatCard
                    label="Dokumen Valid"
                    value="22"
                    detail="Hash SHA-256 & signature sah"
                    icon="check"
                    tone="green"
                />
                <div className="col-span-2 lg:col-span-1">
                    <StatCard
                        label="Gagal / Dicabut"
                        value="2"
                        detail="Kendala ekstraksi atau dicabut"
                        icon="shield"
                        tone="red"
                    />
                </div>
            </section>

            {/* Dokumen dan aktivitas pegawai */}
            <section className="mt-8 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,.85fr)]">
                <div className="min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
                    <div className="p-4 sm:p-6">
                        <PanelHeader
                            title="Dokumen Terbaru Anda"
                            subtitle={`Dokumen yang baru Anda proses pada ${bidang}`}
                            action={
                                <Link
                                    href="/employee/document-upload"
                                    className="w-fit text-[11px] font-semibold text-[#8B0F14] transition-colors hover:text-[#E6001A] hover:underline"
                                >
                                    Sign dokumen baru
                                </Link>
                            }
                        />
                    </div>

                    {/* Tampilan mobile */}
                    <div className="divide-y divide-[#E5E7EB] md:hidden">
                        {docs.map((doc) => (
                            <article
                                key={doc.id}
                                className="group space-y-2 p-4 transition-colors duration-200 hover:bg-[#FCEBEC]/20"
                            >
                                <p className="text-xs font-bold text-[#262626] transition-colors group-hover:text-[#8B0F14]">
                                    {doc.name}
                                </p>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[10px] text-[#7F8C8D]">
                                        {doc.category} · {doc.date}
                                    </span>
                                    <StatusBadge status={doc.status} />
                                </div>
                            </article>
                        ))}
                    </div>

                    {/* Tampilan desktop */}
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[620px] text-left text-xs">
                            <thead className="bg-[#F9FAFB] text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                <tr>
                                    <th className="px-5 py-3">Dokumen</th>
                                    <th className="px-5 py-3">Kategori</th>
                                    <th className="px-5 py-3">Tanggal</th>
                                    <th className="px-5 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E5E7EB]">
                                {docs.map((doc) => (
                                    <tr key={doc.id} className="transition-colors duration-150 hover:bg-[#FCEBEC]/30">
                                        <td className="px-5 py-4">
                                            <b className="font-semibold text-[#262626]">{doc.name}</b>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className="inline-flex rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                {doc.category}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-[10px] text-[#7F8C8D]">{doc.date}</td>
                                        <td className="px-5 py-4">
                                            <StatusBadge status={doc.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="border-t border-[#E5E7EB] px-4 py-3 text-[10px] text-[#7F8C8D]">
                        Data demonstrasi · frontend saja
                    </div>
                </div>

                <div className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                    <PanelHeader
                        title="Aktivitas Terbaru"
                        subtitle="Perubahan terakhir pada dokumen yang Anda unggah."
                    />

                    <div className="mt-4 space-y-3">
                        {activities.map((activity, index) => (
                            <div
                                key={index}
                                className="group flex min-w-0 gap-3 rounded-xl border border-transparent p-2 transition-all duration-200 hover:border-[#E5E7EB] hover:bg-[#FAFAFA]"
                            >
                                <span
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110 ${activityTones[activity.tone]}`}
                                >
                                    <Icon name={activity.icon} className="h-4 w-4" />
                                </span>
                                <div className="min-w-0 flex-1 border-b border-[#F0F1F2] pb-3 last:border-0 last:pb-0">
                                    <p className="text-xs font-semibold text-[#262626]">{activity.title}</p>
                                    <p className="mt-1 text-[10px] leading-4 text-[#7F8C8D]">{activity.description}</p>
                                    <p className="mt-1 text-[10px] text-[#9CA3AF]">
                                        {activity.meta} | {activity.time}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </EmployeeLayout>
    );
}