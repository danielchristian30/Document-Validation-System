import React, { useState, useEffect } from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { PageHeader } from '@/Components/AdminUI';

function formatDateTime(isoString) {
    if (!isoString) return '-';

    const date = new Date(isoString);

    if (Number.isNaN(date.getTime())) {
        return isoString;
    }

    return date.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatTimeOnly(isoString) {
    if (!isoString) return '-';

    const date = new Date(isoString);

    if (Number.isNaN(date.getTime())) {
        return isoString;
    }

    return date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatStatus(status) {
    const statuses = {
        signed: 'Valid',
        revoked: 'Dicabut',
        pending: 'Menunggu',
        processing: 'Diproses',
        failed: 'Gagal',
        draft: 'Draft',
    };

    return statuses[status] || status || 'Tidak diketahui';
}

function Icon({ name, className = 'h-5 w-5' }) {
    const icons = {
        building: (
            <svg
                className={className}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01M14 9v.01M14 12v.01M14 15v.01M14 18v.01"
                />
            </svg>
        ),
        document: (
            <svg
                className={className}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
            </svg>
        ),
        check: (
            <svg
                className={className}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                />
            </svg>
        ),
        shield: (
            <svg
                className={className}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 3l9 4v5c0 5-4.03 9-9 10-4.97-1-9-5-9-10V7l9-4z"
                />
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12l2 2 4-4"
                />
            </svg>
        ),
        alert: (
            <svg
                className={className}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                />
            </svg>
        ),
        refresh: (
            <svg
                className={className}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
            </svg>
        ),
    };

    return icons[name] || null;
}

function PanelHeader({ title, subtitle, action }) {
    return (
        <div className="flex flex-col gap-2 border-b border-[#E5E7EB] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
                <h3 className="font-montserrat text-base font-bold text-[#262626]">
                    {title}
                </h3>

                <p className="mt-0.5 text-xs text-[#7F8C8D]">
                    {subtitle}
                </p>
            </div>

            {action}
        </div>
    );
}

function StatCard({
    label,
    value,
    detail,
    icon,
    tone = 'maroon',
}) {
    const tones = {
        maroon: {
            value: 'text-[#262626]',
            iconBg: 'bg-[#FCEBEC]',
            iconText: 'text-[#8B0F14]',
        },
        green: {
            value: 'text-[#1E8E3E]',
            iconBg: 'bg-[#E6F4EA]',
            iconText: 'text-[#1E8E3E]',
        },
        red: {
            value: 'text-[#D92020]',
            iconBg: 'bg-[#FCEBEC]',
            iconText: 'text-[#D92020]',
        },
    };

    const toneStyle = tones[tone] || tones.maroon;

    return (
        <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-6">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                        {label}
                    </p>

                    <h3 className={`mt-2 font-montserrat text-2xl font-extrabold sm:text-3xl ${toneStyle.value}`}>
                        {value}
                    </h3>
                </div>

                <div className={`shrink-0 rounded-xl p-2.5 transition-transform duration-200 group-hover:scale-110 sm:p-3 ${toneStyle.iconBg} ${toneStyle.iconText}`}>
                    <Icon
                        name={icon}
                        className="h-5 w-5 sm:h-6 sm:w-6"
                    />
                </div>
            </div>

            <p className="mt-3 border-t border-[#E5E7EB] pt-3 text-[11px] text-[#7F8C8D] sm:mt-4 sm:text-xs">
                {detail}
            </p>
        </div>
    );
}

function StatusBadge({ status }) {
    const styles = {
        signed: 'bg-[#E6F4EA] text-[#1E8E3E]',
        revoked: 'bg-[#FCEBEC] text-[#D92020]',
        pending: 'bg-[#FFF7E6] text-[#A16207]',
        processing: 'bg-[#EAF2FF] text-[#1D4ED8]',
        failed: 'bg-[#FCEBEC] text-[#D92020]',
        draft: 'bg-[#F5F5F5] text-[#525252]',
    };

    const normalizedStatus = String(status || '').toLowerCase();

    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                styles[normalizedStatus] ||
                'bg-[#F5F5F5] text-[#525252]'
            }`}
        >
            {formatStatus(status)}
        </span>
    );
}

export default function AdminDashboard({
    bidang = 'Bidang',
    stats = {},
    recentDocuments = [],
    recentActivities = [],
}) {
    const [isEntered, setIsEntered] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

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

    const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
    }`;

    const total = Number(stats.total ?? 0);
    const valid = Number(stats.valid ?? 0);
    const revoked = Number(stats.revoked ?? 0);

    const safeDocuments = Array.isArray(recentDocuments)
        ? recentDocuments.slice(0, 5)
        : [];

    const safeActivities = Array.isArray(recentActivities)
        ? recentActivities.slice(0, 5)
        : [];

    const activityTones = {
        maroon: 'bg-[#FCEBEC] text-[#8B0F14]',
        green: 'bg-[#E6F4EA] text-[#1E8E3E]',
        red: 'bg-[#FCEBEC] text-[#D92020]',
    };

    return (
        <AdminLayout>
            <Head title="Dashboard Admin" />

            <div className="w-full min-w-0">
                <div className={glideTransitionClass}>
                    <PageHeader
                        title={`Dashboard Admin ${bidang}`}
                        description={`Pantau dokumen, aktivitas pegawai, dan status keabsahan dokumen pada bidang ${bidang}.`}
                    />
                </div>

                <div className={glideTransitionClass}>
                    {/* Ruang lingkup bidang */}
                    <section className="group mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14] transition-transform duration-200 group-hover:scale-110">
                                    <Icon
                                        name="building"
                                        className="h-5 w-5"
                                    />
                                </span>

                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                        Ruang Lingkup Bidang
                                    </p>

                                    <p className="mt-1 truncate font-montserrat text-sm font-bold text-[#262626]">
                                        {bidang}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Statistik khusus bidang */}
                    <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                        <StatCard
                            label="Total Dokumen"
                            value={total}
                            detail={`Seluruh dokumen pada bidang ${bidang}`}
                            icon="document"
                            tone="maroon"
                        />

                        <StatCard
                            label="Dokumen Valid"
                            value={valid}
                            detail="Sudah ditandatangani"
                            icon="check"
                            tone="green"
                        />

                        <div className="col-span-2 lg:col-span-1">
                            <StatCard
                                label="Dokumen Dicabut"
                                value={revoked}
                                detail="Tidak lagi berlaku"
                                icon="shield"
                                tone="red"
                            />
                        </div>
                    </section>

                    {/* Dokumen dan aktivitas bidang */}
                    <section className="mt-8 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,.85fr)]">

                        {/* Panel dokumen terbaru */}
                        <div className="min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
                            <div className="p-4 sm:p-6">
                                <PanelHeader
                                    title="Dokumen Terbaru"
                                    subtitle={`Dokumen terbaru yang diunggah oleh pegawai bidang ${bidang}`}
                                    action={
                                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F5F5F5] px-3 py-1 text-[10px] font-semibold text-[#7F8C8D]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#1E8E3E]" />
                                            Pembaruan otomatis
                                        </span>
                                    }
                                />
                            </div>

                            {safeDocuments.length === 0 ? (
                                <div className="px-6 py-10 text-center text-xs text-[#7F8C8D]">
                                    Belum ada dokumen pada bidang {bidang}.
                                </div>
                            ) : (
                                <>
                                    {/* Tampilan mobile */}
                                    <div className="divide-y divide-[#E5E7EB] md:hidden">
                                        {safeDocuments.map((doc) => (
                                            <article
                                                key={doc.id}
                                                className="group space-y-2 p-4 transition-colors duration-200 hover:bg-[#FCEBEC]/20"
                                            >
                                                <p className="break-words text-xs font-bold text-[#262626] transition-colors group-hover:text-[#8B0F14]">
                                                    {doc.name}
                                                </p>

                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-[10px] text-[#7F8C8D]">
                                                        {doc.owner} · {formatDateTime(doc.created_at)}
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
                                                    <th className="px-5 py-3">
                                                        Dokumen
                                                    </th>
                                                    <th className="px-5 py-3">
                                                        Pegawai
                                                    </th>
                                                    <th className="px-5 py-3">
                                                        Tanggal
                                                    </th>
                                                    <th className="px-5 py-3">
                                                        Status
                                                    </th>
                                                </tr>
                                            </thead>

                                            <tbody className="divide-y divide-[#E5E7EB]">
                                                {safeDocuments.map((doc) => (
                                                    <tr
                                                        key={doc.id}
                                                        className="transition-colors duration-150 hover:bg-[#FCEBEC]/30"
                                                    >
                                                        <td className="px-5 py-4">
                                                            <b className="break-words font-semibold text-[#262626]">
                                                                {doc.name}
                                                            </b>
                                                        </td>

                                                        <td className="px-5 py-4 text-[#525252]">
                                                            {doc.owner}
                                                        </td>

                                                        <td className="px-5 py-4 text-[10px] text-[#7F8C8D]">
                                                            {formatDateTime(doc.created_at)}
                                                        </td>

                                                        <td className="px-5 py-4">
                                                            <StatusBadge status={doc.status} />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Panel aktivitas terbaru */}
                        <div className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                            <PanelHeader
                                title="Aktivitas Terbaru"
                                subtitle="Perubahan terakhir pada dokumen bidang."
                                action={
                                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F5F5F5] px-3 py-1 text-[10px] font-semibold text-[#7F8C8D]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#1E8E3E]" />
                                        Pembaruan otomatis
                                    </span>
                                }
                            />

                            {safeActivities.length === 0 ? (
                                <div className="py-10 text-center text-xs text-[#7F8C8D]">
                                    Belum ada aktivitas dokumen terbaru.
                                </div>
                            ) : (
                                <div className="mt-4 space-y-3">
                                    {safeActivities.map((activity) => (
                                        <div
                                            key={activity.id}
                                            className="group flex min-w-0 gap-3 rounded-xl border border-transparent p-2 transition-all duration-200 hover:border-[#E5E7EB] hover:bg-[#FAFAFA]"
                                        >
                                            <span
                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110 ${
                                                    activityTones[activity.tone] ||
                                                    activityTones.maroon
                                                }`}
                                            >
                                                <Icon
                                                    name={activity.icon}
                                                    className="h-4 w-4"
                                                />
                                            </span>

                                            <div className="min-w-0 flex-1 border-b border-[#F0F1F2] pb-3 last:border-0 last:pb-0">
                                                <p className="text-xs font-semibold text-[#262626]">
                                                    {activity.title}
                                                </p>

                                                <p className="mt-1 break-words text-[10px] leading-4 text-[#7F8C8D]">
                                                    {activity.description}
                                                </p>

                                                <p className="mt-1 text-[10px] text-[#9CA3AF]">
                                                    {activity.actor}
                                                    {' · '}
                                                    {formatTimeOnly(activity.created_at)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </AdminLayout>
    );
}
