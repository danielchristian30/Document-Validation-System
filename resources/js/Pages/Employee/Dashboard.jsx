import React, { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import EmployeeLayout from '@/Layouts/EmployeeLayout';
import { Icon, PageHeader, PanelHeader, StatusBadge } from '@/Components/EmployeeUI';
import StatCard, { StatCardGrid } from '@/Components/StatCard';

function formatDateTime(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;

    return date.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatStatus(status) {
    const statuses = {
        signed: 'Valid',
        valid: 'Valid',
        revoked: 'Dicabut',
        dicabut: 'Dicabut',
        pending: 'Menunggu',
        menunggu: 'Menunggu',
        processing: 'Diproses',
        diproses: 'Diproses',
        failed: 'Gagal',
        gagal: 'Gagal',
        draft: 'Draft',
    };

    const normalized = String(status || '').toLowerCase();
    return statuses[normalized] || status || 'Valid';
}

export default function EmployeeDashboard({
    user: pageUser,
    stats,
    recentDocuments,
    recentActivities,
    has_pending_documents: hasPendingDocuments = false,
}) {
    const { props } = usePage();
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

    useEffect(() => {
        if (!hasPendingDocuments) return undefined;

        const intervalId = window.setInterval(() => {
            router.reload({
                only: ['stats', 'recentDocuments', 'recentActivities', 'has_pending_documents'],
                preserveScroll: true,
                preserveState: true,
            });
        }, 3000);

        return () => window.clearInterval(intervalId);
    }, [hasPendingDocuments]);

    const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
    }`;

    const user = pageUser || props.auth?.user || {};
    const displayName = user.name || user.username || '';
    const bidangValue = user.bidang || user.division || '';
    const bidang =
        typeof bidangValue === 'object'
            ? bidangValue.name || ''
            : bidangValue;

    const totalDocs = Number(stats?.total ?? 0);
    const validDocs = Number(stats?.valid ?? 0);
    const issueDocs = Number(stats?.failed ?? 0) + Number(stats?.revoked ?? 0);

    const safeDocuments = Array.isArray(recentDocuments)
        ? recentDocuments.slice(0, 5).map((doc, idx) => ({
              id: doc.id ?? idx + 1,
              name: doc.name || doc.title || 'Dokumen Tanpa Judul',
              category: doc.category?.name || doc.category || 'Umum',
              date: doc.date || formatDateTime(doc.created_at),
              status: formatStatus(doc.status),
          }))
        : [];

    const safeActivities = Array.isArray(recentActivities)
        ? recentActivities.slice(0, 10)
        : [];

    const activityTones = {
        maroon: 'bg-[#FCEBEC] text-[#8B0F14]',
        green: 'bg-[#E6F4EA] text-[#1E8E3E]',
        red: 'bg-[#FCEBEC] text-[#D92020]',
    };

    return (
        <EmployeeLayout>
            <Head title="Dashboard Pegawai" />

            <div className="w-full min-w-0">
                <div className={glideTransitionClass}>
                    <PageHeader
                        title={`Dashboard Pegawai ${bidang}`}
                        description={`Halo, ${displayName}. Unggah dokumen resmi sesuai kategori bidang, pantau hasil ekstraksi hash, dan kelola tanda tangan digital Anda.`}
                    />
                </div>

                <div className={glideTransitionClass}>
                    {/* Ruang lingkup bidang */}
                    <section className="group mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14] transition-transform duration-200 group-hover:scale-110">
                                    <Icon name="building" className="h-5 w-5" />
                                </span>
                                <div className="min-w-0">
                                    <p className="mt-1 truncate font-montserrat text-xl font-bold text-[#262626]">
                                        {displayName}
                                    </p>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                        {bidang}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Statistik dokumen pegawai dengan animasi count-up */}
                    <StatCardGrid variant="dashboard" className="mt-6 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                        <StatCard
                            label="Total Dokumen"
                            value={totalDocs}
                            detail={`Dokumen yang Anda unggah pada ${bidang}`}
                            icon={<Icon name="document" className="h-5 w-5 sm:h-6 sm:w-6" />}
                            tone="maroon"
                        />
                        <StatCard
                            label="Dokumen Valid"
                            value={validDocs}
                            detail="Hash SHA-256 & signature sah"
                            icon={<Icon name="check" className="h-5 w-5 sm:h-6 sm:w-6" />}
                            tone="green"
                        />
                        <div className="col-span-2 lg:col-span-1">
                            <StatCard
                                label="Gagal / Dicabut"
                                value={issueDocs}
                                detail="Kendala ekstraksi atau dicabut"
                                icon={<Icon name="shield" className="h-5 w-5 sm:h-6 sm:w-6" />}
                                tone="red"
                            />
                        </div>
                    </StatCardGrid>

                    {/* Dokumen dan aktivitas pegawai */}
                    <section className="mt-8 grid grid-cols-1 gap-4 xl:min-h-[380px] xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,.85fr)]">
                        {/* Panel dokumen terbaru */}
                        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
                            <div className="p-4 sm:p-6">
                                <PanelHeader
                                    title="Dokumen Terbaru Anda"
                                    subtitle={`Dokumen yang baru Anda proses pada bidang ${bidang}`}
                                    action={
                                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F5F5F5] px-3 py-1 text-[10px] font-semibold text-[#7F8C8D]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#1E8E3E]" />
                                            Pembaruan otomatis
                                        </span>
                                    }
                                />
                            </div>

                            {safeDocuments.length === 0 ? (
                                <div className="flex flex-1 items-center justify-center px-6 py-10 text-center text-xs text-[#7F8C8D]">
                                    Belum ada dokumen yang Anda unggah pada {bidang}.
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
                                                        <td className="px-5 py-4">
                                                            <span className="inline-flex rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                                {doc.category}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4 text-[10px] text-[#7F8C8D]">
                                                            {doc.date}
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
                        <div className="flex min-w-0 flex-col rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                            <PanelHeader
                                title="Aktivitas Terbaru"
                                subtitle="Perubahan terakhir pada dokumen yang Anda unggah."
                                action={
                                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F5F5F5] px-3 py-1 text-[10px] font-semibold text-[#7F8C8D]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#1E8E3E]" />
                                        Pembaruan otomatis
                                    </span>
                                }
                            />

                            {safeActivities.length === 0 ? (
                                <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-[#7F8C8D]">
                                    Belum ada aktivitas dokumen terbaru.
                                </div>
                            ) : (
                                <div className="mt-4 min-h-0 flex-1 xl:relative">
                                    <div className="max-h-[320px] divide-y divide-[#F0F1F2] overflow-y-auto overscroll-contain pr-1.5 [scrollbar-width:thin] xl:absolute xl:inset-0 xl:max-h-none">
                                        {safeActivities.map((activity, index) => (
                                            <div
                                                key={activity.id || index}
                                                className="group flex min-w-0 gap-3 rounded-xl p-2.5 transition-colors duration-200 hover:bg-[#FAFAFA]"
                                            >
                                                <span
                                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110 ${
                                                        activityTones[activity.tone] || activityTones.maroon
                                                    }`}
                                                >
                                                    <Icon name={activity.icon} className="h-4 w-4" />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-semibold text-[#262626]">
                                                        {activity.title}
                                                    </p>
                                                    <p className="mt-1 break-words text-[10px] leading-4 text-[#7F8C8D]">
                                                        {activity.description}
                                                    </p>
                                                    <p className="mt-1 text-[10px] text-[#9CA3AF]">
                                                        {activity.meta} · {activity.time}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </EmployeeLayout>
    );
}