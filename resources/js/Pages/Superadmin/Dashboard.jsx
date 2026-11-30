import React, { useState, useEffect } from 'react';
import { Head } from '@inertiajs/react';
import SuperadminLayout from '@/Layouts/SuperadminLayout';
import { PageHeader } from '@/Components/SuperadminUI';

function formatDateTime(value) {
    if (!value) return '-';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    });
}

function Icon({ name, className = 'h-5 w-5' }) {
    const icons = {
        users: (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
        ),
        ban: (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
        ),
        clipboard: (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
        ),
        shield: (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l9 4v5c0 5-4.03 9-9 10-4.97-1-9-5-9-10V7l9-4z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
            </svg>
        ),
        check: (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
        ),
        close: (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
        ),
    };

    return icons[name] || null;
}

function PanelHeader({ title, subtitle, action }) {
    return (
        <div className="flex flex-col gap-2 border-b border-[#E5E7EB] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h3 className="font-montserrat text-base font-bold text-[#262626]">{title}</h3>
                <p className="mt-0.5 text-xs text-[#7F8C8D]">{subtitle}</p>
            </div>
            {action}
        </div>
    );
}

function StatCard({ label, value, detail, icon, tone = 'maroon', children }) {
    const tones = {
        maroon: {
            value: 'text-[#262626]',
            iconBg: 'bg-[#FCEBEC]',
            iconText: 'text-[#8B0F14]',
        },
        amber: {
            value: 'text-[#A66A00]',
            iconBg: 'bg-[#FFF4D6]',
            iconText: 'text-[#A66A00]',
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
        <div className="group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-6">
            <div>
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">{label}</p>
                        <h3 className={`mt-2 font-montserrat text-2xl font-extrabold sm:text-3xl ${toneStyle.value}`}>
                            {value}
                        </h3>
                    </div>
                    <div className={`shrink-0 rounded-xl p-2.5 transition-transform duration-200 group-hover:scale-110 sm:p-3 ${toneStyle.iconBg} ${toneStyle.iconText}`}>
                        <Icon name={icon} className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                </div>
                {children}
            </div>

            <div className="mt-3 border-t border-[#E5E7EB] pt-3 text-[11px] text-[#7F8C8D] sm:mt-4 sm:text-xs">
                {detail}
            </div>
        </div>
    );
}

export default function SuperadminDashboard({ user, stats, recentActivities = [] }) {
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

    const totalUsers = (stats?.activeUsers ?? 0) + (stats?.inactiveUsers ?? 0);

    return (
        <SuperadminLayout>
            <Head title="Dashboard Superadmin" />

            <div className="w-full min-w-0">
                <div className={glideTransitionClass}>
                    <PageHeader
                        title="Dashboard Superadmin"
                        description={`Halo, ${user?.name || 'Superadmin'}. Pantau pengguna sistem, keamanan akses, dan aktivitas log secara menyeluruh.`}
                    />
                </div>

                <div className={glideTransitionClass}>
                    {/* 3 Card Statistik */}
                    <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                        <StatCard
                            label="Total Pengguna Sistem"
                            value={totalUsers.toLocaleString('id-ID')}
                            icon="users"
                            tone="maroon"
                            detail={
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                    <span>Admin: <strong className="text-[#262626]">{stats?.totalAdmins ?? 0}</strong></span>
                                    <span>Pegawai: <strong className="text-[#262626]">{stats?.totalEmployees ?? 0}</strong></span>
                                </div>
                            }
                        >
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center rounded-full bg-[#E6F4EA] px-2.5 py-0.5 text-[10px] font-semibold text-[#1E8E3E]">
                                    {stats?.activeUsers ?? 0} Aktif
                                </span>
                                <span className="inline-flex items-center rounded-full bg-[#FCEBEC] px-2.5 py-0.5 text-[10px] font-semibold text-[#D92020]">
                                    {stats?.inactiveUsers ?? 0} Nonaktif
                                </span>
                            </div>
                        </StatCard>

                        <StatCard
                            label="IP Address Diblokir"
                            value={(stats?.blockedIPs ?? 0).toLocaleString('id-ID')}
                            detail="Mitigasi aktif serangan brute-force"
                            icon="ban"
                            tone="red"
                        />

                        <div className="col-span-2 lg:col-span-1">
                            <StatCard
                                label="Audit Logs Hari Ini"
                                value={(stats?.auditLogs ?? 0).toLocaleString('id-ID')}
                                detail="Terekam polimorfik secara real-time"
                                icon="clipboard"
                                tone="green"
                            />
                        </div>
                    </section>

                    {/* Aktivitas Keamanan Terbaru */}
                    <section className="mt-8 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                        <PanelHeader
                            title="Aktivitas Sistem Terbaru"
                            subtitle="Log peristiwa keamanan dan aktivitas sistem secara langsung."
                            action={
                                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F5F5F5] px-3 py-1 text-[10px] font-semibold text-[#7F8C8D]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#1E8E3E]" />
                                    Pembaruan otomatis
                                </span>
                            }
                        />

                        <div className="mt-4 space-y-2.5">
                            {recentActivities.length > 0 ? (
                                recentActivities.map((item) => (
                                    <div
                                        key={item.id}
                                        className="group flex min-w-0 flex-col gap-2.5 rounded-xl border border-transparent p-3 transition-all duration-200 hover:border-[#E5E7EB] hover:bg-[#FAFAFA] sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="flex min-w-0 items-start gap-3 sm:items-center">
                                            <span
                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110 ${
                                                    item.is_success
                                                        ? 'bg-[#E6F4EA] text-[#1E8E3E]'
                                                        : 'bg-[#FCEBEC] text-[#D92020]'
                                                }`}
                                            >
                                                <Icon name={item.is_success ? 'check' : 'close'} className="h-4 w-4" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-mono text-xs font-semibold text-[#262626]">
                                                        {item.ip_address}
                                                    </span>
                                                    <span className="rounded-md bg-[#F5F5F5] px-2 py-0.5 text-[10px] font-semibold text-[#525252]">
                                                        {item.causer_name}
                                                    </span>
                                                </div>
                                                <p className="mt-1 break-words text-[11px] leading-4 text-[#7F8C8D]">
                                                    {item.description}
                                                </p>
                                            </div>
                                        </div>

                                        <span className="pl-12 font-mono text-[10px] text-[#9CA3AF] sm:shrink-0 sm:pl-0 sm:text-right">
                                            {formatDateTime(item.created_at)}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="py-12 text-center">
                                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                                        <Icon name="shield" className="h-6 w-6" />
                                    </div>
                                    <p className="mt-3 font-montserrat text-sm font-bold text-[#262626]">
                                        Belum ada aktivitas keamanan
                                    </p>
                                    <p className="mt-1 text-xs text-[#7F8C8D]">
                                        Aktivitas dan log sistem akan muncul di sini secara otomatis.
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </SuperadminLayout>
    );
}