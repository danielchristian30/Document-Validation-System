import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router } from '@inertiajs/react';
import SuperadminLayout from '@/Layouts/SuperadminLayout';
import { PageHeader } from '@/Components/SuperadminUI';

const LOGS_URL = '/superadmin/system-logs';

const logNameOptions = [
    { value: 'Semua Log', label: 'Semua Log' },
    { value: 'default', label: 'default' },
    { value: 'authentication', label: 'authentication' },
    { value: 'user-management', label: 'user-management' },
    { value: 'security', label: 'security' },
];

const roleOptions = [
    'Semua Role',
    'Superadmin',
    'Admin',
    'Pegawai',
];

function AnimatedModal({ isOpen, onClose, disabled = false, maxWidthClass = 'max-w-2xl', children }) {
    const [shouldRender, setShouldRender] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const lastChildrenRef = useRef(children);

    if (isOpen && children) {
        lastChildrenRef.current = children;
    }

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let frameId1 = 0;
        let frameId2 = 0;
        let exitTimer = 0;

        if (isOpen) {
            setShouldRender(true);

            if (prefersReducedMotion) {
                setIsVisible(true);
            } else {
                frameId1 = window.requestAnimationFrame(() => {
                    frameId2 = window.requestAnimationFrame(() => {
                        setIsVisible(true);
                    });
                });
            }
        } else {
            setIsVisible(false);
            exitTimer = window.setTimeout(
                () => {
                    setShouldRender(false);
                },
                prefersReducedMotion ? 0 : 220
            );
        }

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
            window.clearTimeout(exitTimer);
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || disabled) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, disabled, onClose]);

    if (typeof document === 'undefined' || !shouldRender) return null;

    const content = isOpen && children ? children : lastChildrenRef.current;

    return createPortal(
        <div
            inert={isVisible ? undefined : ''}
            className={`fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/40 p-2 backdrop-blur-sm transition-opacity duration-[260ms] ease-out motion-reduce:transition-none sm:items-center sm:p-4 ${
                isVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !disabled) {
                    onClose?.();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                onClick={(event) => event.stopPropagation()}
                className={`relative my-auto max-h-[calc(100dvh-1rem)] w-full ${maxWidthClass} overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-2xl transform-gpu transition-[transform,opacity] motion-reduce:transition-none sm:max-h-[calc(100dvh-2rem)] sm:p-6 ${
                    isVisible
                        ? 'translate-y-0 scale-100 opacity-100 duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                        : 'translate-y-2.5 scale-[0.96] opacity-0 duration-[200ms] ease-in'
                }`}
            >
                {content}
            </div>
        </div>,
        document.body
    );
}

function formatDateTime(value) {
    if (!value) return '-';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '-';

    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    });
}

function LogNameBadge({ logName }) {
    const normalized = (logName || 'default').toLowerCase();

    const styles = {
        security: 'bg-[#FCEBEC] text-[#8B0F14] ring-1 ring-inset ring-[#8B0F14]/20',
        authentication: 'bg-[#FFF4D6] text-[#A66A00] ring-1 ring-inset ring-[#A66A00]/20',
        'user-management': 'bg-[#E6F4EA] text-[#1E8E3E] ring-1 ring-inset ring-[#1E8E3E]/20',
        default: 'bg-[#F5F5F5] text-[#525252] ring-1 ring-inset ring-[#E5E7EB]',
    };

    const badgeStyle = styles[normalized] || styles.default;

    return (
        <span className={`inline-flex rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold ${badgeStyle}`}>
            {logName || 'default'}
        </span>
    );
}

function EventBadge({ event }) {
    const normalizedEvent = event || '—';
    const lower = normalizedEvent.toLowerCase();

    const isDanger = [
        'access_denied',
        'blocked',
        'login_failed',
        'deleted',
        'deactivated',
        'force_deleted',
    ].includes(lower) || /(fail|block|denied|delet|deactivat)/.test(lower);

    const isSuccess = [
        'created',
        'login',
        'login_success',
        'activated',
        'restored',
        'unblocked',
    ].includes(lower) || /(creat|success|activat|unblock|restor)/.test(lower);

    const isWarning = [
        'updated',
        'exported',
        'password_changed',
        'role_updated',
    ].includes(lower) || /(updat|edit|export|chang)/.test(lower);

    let badgeStyle = 'bg-[#F3F4F6] text-[#525252]';
    let dotStyle = 'bg-[#737373]';

    if (isDanger) {
        badgeStyle = 'bg-[#FCEBEC] text-[#D92020]';
        dotStyle = 'bg-[#D92020]';
    } else if (isSuccess) {
        badgeStyle = 'bg-[#E6F4EA] text-[#1E8E3E]';
        dotStyle = 'bg-[#1E8E3E]';
    } else if (isWarning) {
        badgeStyle = 'bg-[#FFF4D6] text-[#A66A00]';
        dotStyle = 'bg-[#A66A00]';
    }

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold ${badgeStyle}`}
        >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotStyle}`} />
            {normalizedEvent}
        </span>
    );
}

function SummaryIcon({ type }) {
    const common = {
        className: 'h-5 w-5 sm:h-6 sm:w-6',
        fill: 'none',
        viewBox: '0 0 24 24',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
    };

    if (type === 'today') {
        return (
            <svg {...common}>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
            </svg>
        );
    }

    if (type === 'admin') {
        return (
            <svg {...common}>
                <circle cx="12" cy="8" r="4" />
                <path d="M5 21v-2a7 7 0 0114 0v2" />
            </svg>
        );
    }

    if (type === 'employee') {
        return (
            <svg {...common}>
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20v-1.5a6.5 6.5 0 0111-4.6M16 11a3 3 0 100-6m2 9a5 5 0 013.5 4.8V20" />
            </svg>
        );
    }

    return (
        <svg {...common}>
            <path d="M4 5h16v14H4z" />
            <path d="M8 9h8M8 13h8M8 17h4" />
        </svg>
    );
}

function StatCard({ label, value, detail, icon, tone = 'maroon' }) {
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
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">{label}</p>
                    <h3 className={`mt-2 font-montserrat text-2xl font-extrabold sm:text-3xl ${toneStyle.value}`}>
                        {value}
                    </h3>
                </div>
                <div className={`shrink-0 rounded-xl p-2.5 transition-transform duration-200 group-hover:scale-110 sm:p-3 ${toneStyle.iconBg} ${toneStyle.iconText}`}>
                    <SummaryIcon type={icon} />
                </div>
            </div>
            <p className="mt-3 border-t border-[#E5E7EB] pt-3 text-[11px] text-[#7F8C8D] sm:mt-4 sm:text-xs">
                {detail}
            </p>
        </div>
    );
}

function ChevronDownIcon() {
    return (
        <svg
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8C8D]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
        >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
    );
}

function DetailIcon() {
    return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" d="M12 11v5m0-8h.01" />
        </svg>
    );
}

function SearchIcon() {
    return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" strokeLinejoin="round" d="m16 16 4 4" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
    );
}

function LoadingIcon() {
    return (
        <svg className="h-4 w-4 animate-spin text-[#8B0F14]" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
    );
}

function EmptyState() {
    return (
        <div className="px-4 py-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                <SearchIcon />
            </div>

            <p className="mt-3 font-montserrat text-sm font-bold text-[#262626]">
                Tidak ada log ditemukan
            </p>

            <p className="mt-1 text-xs text-[#7F8C8D]">
                Ubah kata kunci atau reset filter untuk melihat data lainnya.
            </p>
        </div>
    );
}

function DetailField({ label, value, mono = false }) {
    return (
        <div className="flex min-w-0 flex-col gap-1">
            <dt className="text-[#7F8C8D]">{label}</dt>
            <dd className={`break-words font-medium text-[#262626] ${mono ? 'font-mono' : ''}`}>
                {value ?? '—'}
            </dd>
        </div>
    );
}

export default function SystemLogsIndex({
    logs,
    stats,
    filters,
}) {
    const paginatedLogs = logs?.data ?? [];

    const currentPage = logs?.current_page ?? 1;
    const lastPage = logs?.last_page ?? 1;
    const totalLogs = logs?.total ?? 0;

    const [isEntered, setIsEntered] = useState(false);
    const [search, setSearch] = useState(filters?.search ?? '');
    const [logNameFilter, setLogNameFilter] = useState(filters?.log_name ?? 'Semua Log');
    const [roleFilter, setRoleFilter] = useState(filters?.role ?? 'Semua Role');
    const [dateFilter, setDateFilter] = useState(filters?.date ?? 'Semua Waktu');

    const [selectedLog, setSelectedLog] = useState(null);
    const [toast, setToast] = useState(null);
    const [mounted, setMounted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const lastRequestedSearch = useRef((filters?.search ?? '').trim());
    const debounceTimer = useRef(null);

    useEffect(() => {
        setMounted(true);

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

    useEffect(() => {
        if (!toast) return undefined;

        const timer = window.setTimeout(() => {
            setToast(null);
        }, 4500);

        return () => window.clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        setSearch(filters?.search ?? '');
        setLogNameFilter(filters?.log_name ?? 'Semua Log');
        setRoleFilter(filters?.role ?? 'Semua Role');
        setDateFilter(filters?.date ?? 'Semua Waktu');
    }, [
        filters?.search,
        filters?.log_name,
        filters?.role,
        filters?.date,
    ]);

    const fetchLogs = (overrides = {}) => {
        const nextSearch = overrides.search !== undefined ? overrides.search : search;
        const nextLogName = overrides.log_name !== undefined ? overrides.log_name : logNameFilter;
        const nextRole = overrides.role !== undefined ? overrides.role : roleFilter;
        const nextDate = overrides.date !== undefined ? overrides.date : dateFilter;

        router.get(
            LOGS_URL,
            {
                search: nextSearch.trim() || null,
                log_name: nextLogName === 'Semua Log' ? null : nextLogName,
                role: nextRole === 'Semua Role' ? null : nextRole,
                date: nextDate === 'Semua Waktu' ? null : nextDate,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['logs', 'stats', 'filters'],
                onStart: () => setIsLoading(true),
                onFinish: () => setIsLoading(false),
            }
        );
    };

    useEffect(() => {
        const normalizedSearch = search.trim();

        if (normalizedSearch === lastRequestedSearch.current) {
            return undefined;
        }

        if (debounceTimer.current) {
            window.clearTimeout(debounceTimer.current);
        }

        debounceTimer.current = window.setTimeout(() => {
            lastRequestedSearch.current = normalizedSearch;
            fetchLogs({ search: normalizedSearch });
            debounceTimer.current = null;
        }, 400);

        return () => {
            if (debounceTimer.current) {
                window.clearTimeout(debounceTimer.current);
                debounceTimer.current = null;
            }
        };
    }, [search]);

    useEffect(() => {
        return () => {
            if (debounceTimer.current) {
                window.clearTimeout(debounceTimer.current);
            }
        };
    }, []);

    const handleDropdownChange = (key, value) => {
        if (debounceTimer.current) {
            window.clearTimeout(debounceTimer.current);
            debounceTimer.current = null;
        }

        lastRequestedSearch.current = search.trim();

        if (key === 'log_name') setLogNameFilter(value);
        if (key === 'role') setRoleFilter(value);
        if (key === 'date') setDateFilter(value);

        fetchLogs({ [key]: value });
    };

    const changePage = (url) => {
        if (!url || isLoading) return;

        router.visit(url, {
            preserveState: true,
            preserveScroll: true,
            only: ['logs', 'stats', 'filters'],
            onStart: () => setIsLoading(true),
            onFinish: () => setIsLoading(false),
        });
    };

    const resetFilters = () => {
        if (debounceTimer.current) {
            window.clearTimeout(debounceTimer.current);
            debounceTimer.current = null;
        }

        lastRequestedSearch.current = '';

        setSearch('');
        setLogNameFilter('Semua Log');
        setRoleFilter('Semua Role');
        setDateFilter('Semua Waktu');

        router.get(
            LOGS_URL,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['logs', 'stats', 'filters'],
                onStart: () => setIsLoading(true),
                onFinish: () => setIsLoading(false),
            }
        );
    };

    const formatNumber = (value) => {
        return Number(value ?? 0).toLocaleString('id-ID');
    };

    const exportCSV = () => {
        if (paginatedLogs.length === 0) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Tidak ada data log pada halaman ini.',
            });

            return;
        }

        const headers = [
            'ID',
            'Log Name',
            'Description',
            'Event',
            'Subject Type',
            'Subject ID',
            'Causer Type',
            'Causer ID',
            'Causer Name',
            'Causer Role',
            'IP',
            'User Agent',
            'HTTP Method',
            'Route',
            'Properties',
            'Batch UUID',
            'Created At',
            'Updated At',
        ];

        const rows = paginatedLogs.map((log) => [
            log.id,
            log.log_name,
            log.description,
            log.event,
            log.subject_type,
            log.subject_id,
            log.causer_type,
            log.causer_id,
            log.causer_name,
            log.causer_role,
            log.properties?.ip,
            log.properties?.user_agent,
            log.properties?.method,
            log.properties?.route,
            JSON.stringify(log.properties || {}),
            log.batch_uuid,
            log.created_at,
            log.updated_at,
        ]);

        const escapeCSV = (value) => {
            return `"${String(value ?? '').replace(/"/g, '""')}"`;
        };

        const csv = [headers, ...rows]
            .map((row) => row.map(escapeCSV).join(','))
            .join('\r\n');

        const blob = new Blob(
            ['\uFEFF', csv],
            { type: 'text/csv;charset=utf-8;' }
        );

        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');

        anchor.href = url;
        anchor.download = `sivalden-system-logs-page-${currentPage}-${new Date().toISOString().slice(0, 10)}.csv`;

        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();

        URL.revokeObjectURL(url);

        setToast({
            id: Date.now(),
            type: 'success',
            message: `${paginatedLogs.length} data log pada halaman ini berhasil diekspor.`,
        });
    };

    const selectClass =
        'h-[36px] w-full appearance-none rounded-lg border border-[#E5E7EB] bg-white pl-3.5 pr-9 text-xs font-medium text-[#525252] transition hover:border-[#D1D5DB] focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]';

    const hasActiveFilters =
        search.trim() !== '' ||
        logNameFilter !== 'Semua Log' ||
        roleFilter !== 'Semua Role' ||
        dateFilter !== 'Semua Waktu';

    return (
        <SuperadminLayout>
            <Head title="System Logs - SIVALDEN" />

            <div className="w-full min-w-0">
                {/* Header */}
                <div className={glideTransitionClass}>
                    <PageHeader
                        title="System Logs"
                        description="Telusuri catatan aktivitas sistem, termasuk waktu, event, pelaku, alamat IP, user agent, dan properties dari activity log."
                    />
                </div>

                <div className={glideTransitionClass}>
                    {/* Summary cards */}
                    <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                        <StatCard
                            label="Total Log Tersedia"
                            value={formatNumber(stats?.total)}
                            detail="Seluruh riwayat aktivitas"
                            icon="total"
                            tone="maroon"
                        />
                        <StatCard
                            label="Aktivitas Hari Ini"
                            value={formatNumber(stats?.today)}
                            detail="Berdasarkan waktu hari ini"
                            icon="today"
                            tone="amber"
                        />
                        <StatCard
                            label="Aktivitas Admin"
                            value={formatNumber(stats?.admin)}
                            detail="Catatan oleh role Admin"
                            icon="admin"
                            tone="green"
                        />
                        <StatCard
                            label="Aktivitas Pegawai"
                            value={formatNumber(stats?.employee)}
                            detail="Catatan oleh role Pegawai"
                            icon="employee"
                            tone="maroon"
                        />
                    </section>

                    {/* Log table */}
                    <section className="mt-8 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
                        {/* Header Tabel, Search Bar, dan Tombol Ekspor CSV */}
                        <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                            <div className="min-w-0">
                                <h2 className="font-montserrat text-base font-bold text-[#262626]">
                                    Riwayat Aktivitas pada System
                                </h2>

                                <p className="mt-0.5 text-xs text-[#7F8C8D]">
                                    Kolom utama mengikuti field Spatie Activity Log dan metadata request pada properties.
                                </p>
                            </div>

                            {/* Search + Ekspor CSV */}
                            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                                <div className="relative w-full min-w-0 sm:w-64 lg:w-72">
                                    <svg
                                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8C8D]"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                    >
                                        <circle cx="11" cy="11" r="7" />
                                        <path strokeLinecap="round" strokeLinejoin="round" d="m16 16 4 4" />
                                    </svg>

                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        placeholder="Cari deskripsi, user, IP, user agent..."
                                        className="h-[38px] w-full rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] pl-9 pr-3 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={exportCSV}
                                    disabled={paginatedLogs.length === 0 || isLoading}
                                    className="inline-flex h-[38px] w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                >
                                    <svg
                                        className="h-4 w-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3"
                                        />
                                    </svg>
                                    Ekspor CSV
                                </button>
                            </div>
                        </div>

                        {/* Filter Bar */}
                        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center">
                                <div className="relative w-full min-w-0 lg:w-44">
                                    <select
                                        value={logNameFilter}
                                        onChange={(event) => handleDropdownChange('log_name', event.target.value)}
                                        style={{ backgroundImage: 'none' }}
                                        className={selectClass}
                                    >
                                        {logNameOptions.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDownIcon />
                                </div>

                                <div className="relative w-full min-w-0 lg:w-40">
                                    <select
                                        value={roleFilter}
                                        onChange={(event) => handleDropdownChange('role', event.target.value)}
                                        style={{ backgroundImage: 'none' }}
                                        className={selectClass}
                                    >
                                        {roleOptions.map((role) => (
                                            <option key={role} value={role}>
                                                {role}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDownIcon />
                                </div>

                                <div className="relative w-full min-w-0 lg:w-44">
                                    <select
                                        value={dateFilter}
                                        onChange={(event) => handleDropdownChange('date', event.target.value)}
                                        style={{ backgroundImage: 'none' }}
                                        className={selectClass}
                                    >
                                        <option value="Semua Waktu">Semua Waktu</option>
                                        <option value="Hari Ini">Hari Ini</option>
                                        <option value="7 Hari Terakhir">7 Hari Terakhir</option>
                                    </select>
                                    <ChevronDownIcon />
                                </div>

                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    disabled={!hasActiveFilters}
                                    className="inline-flex h-[36px] w-full items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-[#525252] transition hover:border-[#8B0F14]/30 hover:bg-[#FCEBEC] hover:text-[#8B0F14] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-3 lg:w-auto"
                                >
                                    Reset filter
                                </button>
                            </div>

                            <div className="flex items-center justify-between gap-3 text-xs text-[#7F8C8D] lg:justify-end">
                                <span>
                                    <strong className="text-[#262626]">{formatNumber(totalLogs)}</strong> data
                                </span>

                                <span className="text-[#E5E7EB]">|</span>

                                <div
                                    className={`inline-flex items-center gap-1.5 text-[11px] transition-opacity duration-200 ${
                                        isLoading ? 'opacity-100' : 'opacity-0'
                                    }`}
                                >
                                    <LoadingIcon />
                                    <span>Memuat data...</span>
                                </div>
                            </div>
                        </div>

                        {/* Loading overlay & Table wrapper */}
                        <div className="relative">
                            <div
                                aria-hidden="true"
                                className={`absolute inset-0 z-10 bg-white/50 transition-opacity duration-200 motion-reduce:transition-none ${
                                    isLoading ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
                                }`}
                            />

                            <div
                                className={`transition-opacity duration-200 motion-reduce:transition-none ${
                                    isLoading ? 'opacity-65' : 'opacity-100'
                                }`}
                            >
                                {/* Mobile activity cards */}
                                <div className="divide-y divide-[#E5E7EB] md:hidden">
                                    {paginatedLogs.length > 0 ? (
                                        paginatedLogs.map((log) => (
                                            <article
                                                key={log.id}
                                                className="group space-y-3 p-4 transition-colors duration-200 hover:bg-[#FCEBEC]/20"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <LogNameBadge logName={log.log_name} />
                                                    <EventBadge event={log.event} />
                                                </div>

                                                <div>
                                                    <p className="break-words text-sm font-semibold leading-5 text-[#262626] transition-colors group-hover:text-[#8B0F14]">
                                                        {log.description || 'Tidak ada deskripsi'}
                                                    </p>

                                                    <p className="mt-1 font-mono text-[10px] text-[#7F8C8D]">
                                                        ID: {log.id} · Subject ID: {log.subject_id ?? '—'}
                                                    </p>
                                                </div>

                                                <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F9FAFB] p-3 text-[11px]">
                                                    <div className="min-w-0">
                                                        <dt className="text-[10px] text-[#7F8C8D]">Waktu</dt>
                                                        <dd className="mt-1 break-words text-[#262626]">
                                                            {formatDateTime(log.created_at)}
                                                        </dd>
                                                    </div>

                                                    <div className="min-w-0">
                                                        <dt className="text-[10px] text-[#7F8C8D]">Pelaku</dt>
                                                        <dd className="mt-1 break-words font-semibold text-[#262626]">
                                                            {log.causer_name || '—'}
                                                        </dd>
                                                        <dd className="mt-0.5 break-words text-[10px] text-[#7F8C8D]">
                                                            {log.causer_role || '—'}
                                                        </dd>
                                                    </div>

                                                    <div className="col-span-2 min-w-0">
                                                        <dt className="text-[10px] text-[#7F8C8D]">IP Address</dt>
                                                        <dd className="mt-1 break-all font-mono text-[#262626]">
                                                            {log.properties?.ip || '—'}
                                                        </dd>
                                                    </div>
                                                </dl>

                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedLog(log)}
                                                    className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#525252] transition hover:border-[#8B0F14]/30 hover:bg-[#FCEBEC] hover:text-[#8B0F14] active:scale-95"
                                                >
                                                    <DetailIcon />
                                                    Lihat detail
                                                </button>
                                            </article>
                                        ))
                                    ) : (
                                        <EmptyState />
                                    )}
                                </div>

                                {/* Desktop/tablet table */}
                                <div className="hidden max-w-full overflow-x-auto overscroll-x-contain md:block">
                                    <table className="w-full min-w-[1050px] border-collapse text-left text-xs">
                                        <thead className="bg-[#F9FAFB] font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                            <tr>
                                                <th className="px-5 py-3.5">DateTime</th>
                                                <th className="px-5 py-3.5">Log Name</th>
                                                <th className="px-5 py-3.5">Description</th>
                                                <th className="px-5 py-3.5">Causer</th>
                                                <th className="px-5 py-3.5">IP Address</th>
                                                <th className="px-5 py-3.5">User Agent</th>
                                                <th className="px-5 py-3.5">Event</th>
                                                <th className="px-5 py-3.5 text-right">Detail</th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-[#E5E7EB]">
                                            {paginatedLogs.length > 0 ? (
                                                paginatedLogs.map((log) => (
                                                    <tr
                                                        key={log.id}
                                                        className="transition-colors duration-150 hover:bg-[#FCEBEC]/30"
                                                    >
                                                        <td className="whitespace-nowrap px-5 py-4 text-[11px] text-[#7F8C8D]">
                                                            {formatDateTime(log.created_at)}
                                                        </td>

                                                        <td className="whitespace-nowrap px-5 py-4">
                                                            <LogNameBadge logName={log.log_name} />
                                                        </td>

                                                        <td className="min-w-[220px] px-5 py-4">
                                                            <p className="max-w-[280px] font-semibold text-[#262626]">
                                                                {log.description || 'Tidak ada deskripsi'}
                                                            </p>

                                                            <p className="mt-1 font-mono text-[10px] text-[#7F8C8D]">
                                                                ID: {log.id} · Subject ID: {log.subject_id ?? '—'}
                                                            </p>
                                                        </td>

                                                        <td className="px-5 py-4">
                                                            <p className="font-semibold text-[#262626]">
                                                                {log.causer_name || '—'}
                                                            </p>

                                                            <p className="mt-0.5 text-[11px] text-[#7F8C8D]">
                                                                {log.causer_role || '—'} · ID {log.causer_id ?? '—'}
                                                            </p>
                                                        </td>

                                                        <td className="whitespace-nowrap px-5 py-4 font-mono text-[#525252]">
                                                            {log.properties?.ip || '—'}
                                                        </td>

                                                        <td className="max-w-[230px] px-5 py-4 text-[#525252]">
                                                            <span
                                                                className="block max-w-[220px] truncate"
                                                                title={log.properties?.user_agent || 'Tidak tersedia'}
                                                            >
                                                                {log.properties?.user_agent || 'Tidak tersedia'}
                                                            </span>
                                                        </td>

                                                        <td className="whitespace-nowrap px-5 py-4">
                                                            <EventBadge event={log.event} />
                                                        </td>

                                                        <td className="px-5 py-4 text-right">
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedLog(log)}
                                                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-[10px] font-semibold text-[#525252] transition hover:border-[#8B0F14]/30 hover:bg-[#FCEBEC] hover:text-[#8B0F14] active:scale-95"
                                                            >
                                                                <DetailIcon />
                                                                Lihat detail
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={8}>
                                                        <EmptyState />
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Server-side pagination */}
                        <div className="flex flex-col gap-3 border-t border-[#E5E7EB] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                            <p className="text-xs text-[#7F8C8D]">
                                Menampilkan{' '}
                                <span className="font-semibold text-[#262626]">
                                    {formatNumber(logs?.from)}
                                </span>
                                {' '}–{' '}
                                <span className="font-semibold text-[#262626]">
                                    {formatNumber(logs?.to)}
                                </span>
                                {' '}dari{' '}
                                <span className="font-semibold text-[#262626]">
                                    {formatNumber(totalLogs)}
                                </span>
                                {' '}log
                            </p>

                            {logs?.links?.length > 0 && (
                                <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
                                    <span className="mr-1 text-[11px] text-[#7F8C8D] sm:hidden">
                                        Halaman {currentPage} / {lastPage}
                                    </span>

                                    {logs.links.map((link, index) => {
                                        const label = link.label
                                            .replace('&laquo;', '‹')
                                            .replace('&raquo;', '›');

                                        return (
                                            <button
                                                key={`${link.label}-${index}`}
                                                type="button"
                                                disabled={!link.url || link.active || isLoading}
                                                onClick={() => changePage(link.url)}
                                                className={`
                                                    h-8 min-w-8 rounded-lg px-3 text-xs font-semibold transition active:scale-95
                                                    ${
                                                        link.active
                                                            ? 'bg-[#8B0F14] text-white shadow-sm'
                                                            : 'border border-[#E5E7EB] bg-white text-[#262626] hover:bg-[#F5F5F5]'
                                                    }
                                                    disabled:cursor-not-allowed disabled:opacity-40
                                                `}
                                            >
                                                {label}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>

            {/* DETAIL MODAL */}
            <AnimatedModal
                isOpen={Boolean(selectedLog)}
                maxWidthClass="max-w-2xl"
                onClose={() => setSelectedLog(null)}
            >
                {selectedLog && (
                    <>
                        {/* Modal header */}
                        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                            <div className="pr-4">
                                <h2 className="font-montserrat text-lg font-bold text-[#262626]">
                                    Detail Activity Log
                                </h2>

                                <p className="mt-1 text-xs leading-5 text-[#7F8C8D]">
                                    Field log, actor, subject, timestamp, dan metadata request.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedLog(null)}
                                aria-label="Tutup detail"
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        {/* Description */}
                        <div className="mt-5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                        Description
                                    </p>

                                    <p className="mt-1 text-sm font-bold text-[#262626]">
                                        {selectedLog.description || 'Tidak ada deskripsi'}
                                    </p>
                                </div>

                                <EventBadge event={selectedLog.event} />
                            </div>

                            <div className="mt-3 flex items-center gap-2 text-xs text-[#525252]">
                                <span>Log Name:</span>
                                <LogNameBadge logName={selectedLog.log_name} />
                            </div>
                        </div>

                        {/* Log information */}
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="rounded-xl border border-[#E5E7EB] p-4">
                                <h3 className="mb-3 font-montserrat text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                    Informasi Activity Log
                                </h3>

                                <dl className="space-y-3 text-xs">
                                    <DetailField label="ID" value={selectedLog.id} />
                                    <DetailField label="Event" value={selectedLog.event} />
                                    <DetailField label="Subject Type" value={selectedLog.subject_type} />
                                    <DetailField label="Subject ID" value={selectedLog.subject_id} />
                                    <DetailField label="Causer Type" value={selectedLog.causer_type} />
                                    <DetailField label="Causer ID" value={selectedLog.causer_id} />
                                    <DetailField label="Batch UUID" value={selectedLog.batch_uuid} />
                                </dl>
                            </div>

                            {/* User and request */}
                            <div className="rounded-xl border border-[#E5E7EB] p-4">
                                <h3 className="mb-3 font-montserrat text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                    Pengguna dan Request
                                </h3>

                                <dl className="space-y-3 text-xs">
                                    <DetailField label="Causer" value={selectedLog.causer_name} />
                                    <DetailField label="Role" value={selectedLog.causer_role} />
                                    <DetailField label="IP Address" value={selectedLog.properties?.ip} mono />
                                    <DetailField label="HTTP Method" value={selectedLog.properties?.method} />
                                    <DetailField label="Route" value={selectedLog.properties?.route} />
                                    <DetailField label="User Agent" value={selectedLog.properties?.user_agent} />
                                </dl>
                            </div>
                        </div>

                        {/* Timestamp */}
                        <div className="mt-4 rounded-xl border border-[#E5E7EB] p-4">
                            <h3 className="mb-3 font-montserrat text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                Timestamp
                            </h3>

                            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                                <div>
                                    <p className="text-[#7F8C8D]">Created At</p>
                                    <p className="mt-1 font-medium text-[#262626]">
                                        {formatDateTime(selectedLog.created_at)}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[#7F8C8D]">Updated At</p>
                                    <p className="mt-1 font-medium text-[#262626]">
                                        {formatDateTime(selectedLog.updated_at)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Properties */}
                        <div className="mt-4 rounded-xl border border-[#E5E7EB] p-4">
                            <h3 className="mb-2 font-montserrat text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                Properties (JSON)
                            </h3>

                            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#F9FAFB] p-3 font-mono text-[11px] leading-5 text-[#525252]">
                                {JSON.stringify(selectedLog.properties || {}, null, 2)}
                            </pre>
                        </div>

                        {/* Modal footer */}
                        <div className="mt-5 flex justify-end border-t border-[#E5E7EB] pt-4">
                            <button
                                type="button"
                                onClick={() => setSelectedLog(null)}
                                className="w-full rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#6B0A0F] active:scale-95 sm:w-auto"
                            >
                                Tutup
                            </button>
                        </div>
                    </>
                )}
            </AnimatedModal>

            {/* Toast notification */}
            {mounted && toast && createPortal(
                <>
                    <style>
                        {`
                            @keyframes sivalden-logs-toast-progress {
                                from { width: 100%; }
                                to { width: 0%; }
                            }
                        `}
                    </style>

                    <div
                        key={toast.id}
                        role={toast.type === 'error' ? 'alert' : 'status'}
                        aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
                        className={`fixed left-1/2 top-4 z-[10000] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 overflow-hidden rounded-lg border border-[#E5E7EB] border-l-4 bg-white shadow-md ${
                            toast.type === 'error' ? 'border-l-[#D92020]' : 'border-l-[#1E8E3E]'
                        }`}
                    >
                        <div className="flex items-center gap-2.5 px-3.5 py-3">
                            <div
                                className={
                                    toast.type === 'error'
                                        ? 'shrink-0 text-[#D92020]'
                                        : 'shrink-0 text-[#1E8E3E]'
                                }
                            >
                                {toast.type === 'error' ? (
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                ) : (
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                )}
                            </div>

                            <div className="min-w-0 flex-1 text-sm leading-snug text-[#262626]">
                                <span className="mr-1.5 font-semibold">
                                    {toast.type === 'error' ? 'Gagal.' : 'Berhasil.'}
                                </span>

                                <span className="break-words text-[#525252]">
                                    {toast.message}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setToast(null)}
                                aria-label="Tutup notifikasi"
                                className="shrink-0 rounded p-1 text-[#9CA3AF] transition hover:bg-[#F3F4F6] hover:text-[#262626]"
                            >
                                <CloseIcon />
                            </button>
                        </div>

                        <div className="h-0.5 w-full overflow-hidden bg-[#F3F4F6]">
                            <div
                                className={`h-full ${
                                    toast.type === 'error' ? 'bg-[#D92020]' : 'bg-[#1E8E3E]'
                                }`}
                                style={{
                                    animation: 'sivalden-logs-toast-progress 4500ms linear forwards',
                                }}
                            />
                        </div>
                    </div>
                </>,
                document.body
            )}
        </SuperadminLayout>
    );
}