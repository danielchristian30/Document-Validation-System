import React, { useState, useEffect, useRef } from 'react';
import { Head, router } from '@inertiajs/react';
import SuperadminLayout from '@/Layouts/SuperadminLayout';
import { PageHeader } from '@/Components/SuperadminUI';
import StatCard, { StatCardGrid } from '@/Components/StatCard';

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

export default function SuperadminDashboard({ user, stats, recentActivities = [] }) {
    const [isEntered, setIsEntered] = useState(false);
    const [hasCompletedEntrance, setHasCompletedEntrance] = useState(false);

    const isReloadingRef = useRef(false);
    const seenIdsRef = useRef(null);
    const highlightTimersRef = useRef(new Map());
    const [highlightedIds, setHighlightedIds] = useState(() => new Set());

    // 1. Transisi masuk halaman + tandai selesai setelah stagger awal beres
    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setIsEntered(true);
            setHasCompletedEntrance(true);
            return undefined;
        }

        let frameId1 = 0;
        let frameId2 = 0;

        frameId1 = window.requestAnimationFrame(() => {
            frameId2 = window.requestAnimationFrame(() => {
                setIsEntered(true);
            });
        });

        const entranceDoneTimer = window.setTimeout(() => {
            setHasCompletedEntrance(true);
        }, 650);

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
            window.clearTimeout(entranceDoneTimer);
        };
    }, []);

    // 2. Partial reload otomatis setiap 15 detik (berhenti saat tab tidak aktif)
    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const intervalId = window.setInterval(() => {
            if (document.hidden || isReloadingRef.current) return;

            router.reload({
                only: ['stats', 'recentActivities'],
                preserveScroll: true,
                preserveState: true,
                onStart: () => {
                    isReloadingRef.current = true;
                },
                onFinish: () => {
                    isReloadingRef.current = false;
                },
            });
        }, 15000);

        return () => window.clearInterval(intervalId);
    }, []);

    // 3. Deteksi log baru masuk untuk memicu flash highlight sementara
    useEffect(() => {
        if (seenIdsRef.current === null) {
            seenIdsRef.current = new Set(recentActivities.map((item) => item.id));
            return;
        }

        const newIds = [];
        recentActivities.forEach((item) => {
            if (!seenIdsRef.current.has(item.id)) {
                seenIdsRef.current.add(item.id);
                newIds.push(item.id);
            }
        });

        if (newIds.length === 0) return;

        setHighlightedIds((prev) => {
            const next = new Set(prev);
            newIds.forEach((id) => next.add(id));
            return next;
        });

        newIds.forEach((id) => {
            if (highlightTimersRef.current.has(id)) {
                window.clearTimeout(highlightTimersRef.current.get(id));
            }

            const timerId = window.setTimeout(() => {
                setHighlightedIds((prev) => {
                    if (!prev.has(id)) return prev;
                    const next = new Set(prev);
                    next.delete(id);
                    return next;
                });
                highlightTimersRef.current.delete(id);
            }, 1600);

            highlightTimersRef.current.set(id, timerId);
        });
    }, [recentActivities]);

    // Bersihkan timer highlight saat komponen unmount
    useEffect(() => {
        const timers = highlightTimersRef.current;
        return () => {
            timers.forEach((timerId) => window.clearTimeout(timerId));
            timers.clear();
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
                    <StatCardGrid variant="dashboard" className="mt-6 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                        <StatCard
                            label="Total Pengguna Sistem"
                            value={totalUsers}
                            icon={<Icon name="users" className="h-5 w-5 sm:h-6 sm:w-6" />}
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
                            value={stats?.blockedIPs ?? 0}
                            detail="Mitigasi aktif serangan brute-force"
                            icon={<Icon name="ban" className="h-5 w-5 sm:h-6 sm:w-6" />}
                            tone="red"
                        />

                        <StatCard
                            className="col-span-2 lg:col-span-1"
                            label="Audit Logs Hari Ini"
                            value={stats?.auditLogs ?? 0}
                            detail="Terekam polimorfik secara real-time"
                            icon={<Icon name="clipboard" className="h-5 w-5 sm:h-6 sm:w-6" />}
                            tone="green"
                        />
                    </StatCardGrid>

                    {/* Aktivitas Keamanan Terbaru */}
                    <section className="mt-8 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                        <PanelHeader
                            title="Aktivitas Sistem Terbaru"
                            subtitle="Log peristiwa keamanan dan aktivitas sistem secara langsung."
                            action={
                                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#F5F5F5] px-3 py-1 text-[10px] font-semibold text-[#7F8C8D]">
                                    <span className="relative flex h-2 w-2">
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1E8E3E] opacity-75 motion-reduce:hidden" />
                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1E8E3E]" />
                                    </span>
                                    Pembaruan otomatis
                                </span>
                            }
                        />

                        <div className="mt-4 space-y-2.5">
                            {recentActivities.length > 0 ? (
                                recentActivities.map((item, idx) => {
                                    const isHighlighted = highlightedIds.has(item.id);
                                    const staggerDelay = Math.min(idx * 40, 240);

                                    const rowHighlightClass = isHighlighted
                                        ? item.is_success
                                            ? 'border-[#1E8E3E]/30 bg-[#E6F4EA]/70'
                                            : 'border-[#D92020]/30 bg-[#FCEBEC]/70'
                                        : 'border-transparent hover:border-[#E5E7EB] hover:bg-[#FAFAFA]';

                                    return (
                                        <div
                                            key={item.id}
                                            style={{
                                                transitionDelay: hasCompletedEntrance ? '0ms' : `${staggerDelay}ms`,
                                            }}
                                            className={`group flex min-w-0 flex-col gap-2.5 rounded-xl border p-3 transform-gpu transition-[transform,opacity,background-color,border-color] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:flex-row sm:items-center sm:justify-between ${
                                                isEntered ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                                            } ${rowHighlightClass}`}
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
                                    );
                                })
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