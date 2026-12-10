import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router } from '@inertiajs/react';
import ExcelJS from 'exceljs';
import SuperadminLayout from '@/Layouts/SuperadminLayout';
import { PageHeader } from '@/Components/SuperadminUI';
import StatCard, { StatCardGrid } from '@/Components/StatCard';

const LOGS_URL = '/superadmin/system-logs';

const logNameOptions = [
    { value: 'Semua Log', label: 'Semua Log' },
    { value: 'default', label: 'default' },
    { value: 'authentication', label: 'authentication' },
    { value: 'user-management', label: 'user-management' },
    { value: 'security', label: 'security' },
    { value: 'document-activity', label: 'document-activity' },
];

const roleOptions = [
    'Semua Role',
    'Superadmin',
    'Admin',
    'Pegawai',
];

const EXPORT_PERIOD_OPTIONS = [
    { value: '7hari', label: '7 Hari Terakhir' },
    { value: '30hari', label: '30 Hari Terakhir' },
    { value: 'semua', label: 'Semua Data' },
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

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function summarizeUserAgent(ua) {
    if (!ua || typeof ua !== 'string') return 'Tidak tersedia';

    let browser = '';
    if (/Edg\/([\d.]+)/i.test(ua)) browser = `Edge ${RegExp.$1.split('.')[0]}`;
    else if (/OPR\/([\d.]+)/i.test(ua)) browser = `Opera ${RegExp.$1.split('.')[0]}`;
    else if (/Chrome\/([\d.]+)/i.test(ua)) browser = `Chrome ${RegExp.$1.split('.')[0]}`;
    else if (/Firefox\/([\d.]+)/i.test(ua)) browser = `Firefox ${RegExp.$1.split('.')[0]}`;
    else if (/Version\/([\d.]+).*Safari/i.test(ua)) browser = `Safari ${RegExp.$1.split('.')[0]}`;

    let os = '';
    if (/Windows NT 10\.0/i.test(ua)) os = 'Windows 10/11';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Android ([\d.]+)/i.test(ua)) os = `Android ${RegExp.$1}`;
    else if (/iPhone|iPad/i.test(ua)) os = 'iOS';
    else if (/Mac OS X/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    if (browser && os) return `${browser} · ${os}`;
    if (browser || os) return browser || os;
    return ua.length > 48 ? `${ua.slice(0, 45)}...` : ua;
}

function extractExtraProperties(properties) {
    if (!properties || typeof properties !== 'object') return null;

    const ignoredKeys = new Set(['ip', 'user_agent', 'method', 'route']);
    const filtered = Object.entries(properties).reduce((acc, [key, val]) => {
        if (!ignoredKeys.has(key)) {
            acc[key] = val;
        }
        return acc;
    }, {});

    return Object.keys(filtered).length > 0 ? filtered : null;
}

function getEventTone(event) {
    const lower = String(event || '').toLowerCase();

    const isDanger = [
        'access_denied',
        'blocked',
        'login_failed',
        'deleted',
        'deactivated',
        'force_deleted',
        'revoked',
        'failed',
    ].includes(lower) || /(fail|block|denied|delet|deactivat|revok)/.test(lower);

    if (isDanger) return 'danger';

    const isSuccess = [
        'created',
        'login',
        'login_success',
        'activated',
        'restored',
        'unblocked',
        'signed',
    ].includes(lower) || /(creat|success|activat|unblock|restor|sign)/.test(lower);

    if (isSuccess) return 'success';

    const isWarning = [
        'updated',
        'exported',
        'password_changed',
        'role_updated',
    ].includes(lower) || /(updat|edit|export|chang)/.test(lower);

    if (isWarning) return 'warning';

    return 'neutral';
}

function buildLogDetailText(log) {
    const parts = [
        `Log ID: ${log.id ?? '—'}`,
        `Subject: ${log.subject_type || '—'} (ID: ${log.subject_id ?? '—'})`,
        `Causer: ${log.causer_type || '—'} (ID: ${log.causer_id ?? '—'})`,
        `Request: ${[log.properties?.method, log.properties?.route].filter(Boolean).join(' ') || '—'}`,
        `Batch UUID: ${log.batch_uuid || '—'}`,
        `Updated At: ${formatDateTime(log.updated_at)}`,
        `Properties: ${JSON.stringify(log.properties || {})}`,
    ];

    return parts.join(' | ');
}

function LogNameBadge({ logName }) {
    const normalized = (logName || 'default').toLowerCase();

    const styles = {
        security: 'bg-[#FCEBEC] text-[#8B0F14] ring-1 ring-inset ring-[#8B0F14]/20',
        authentication: 'bg-[#FFF4D6] text-[#A66A00] ring-1 ring-inset ring-[#A66A00]/20',
        'user-management': 'bg-[#E6F4EA] text-[#1E8E3E] ring-1 ring-inset ring-[#1E8E3E]/20',
        'document-activity': 'bg-[#E8F1FD] text-[#1A56DB] ring-1 ring-inset ring-[#1A56DB]/20',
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
    const tone = getEventTone(normalizedEvent);

    let badgeStyle = 'bg-[#F3F4F6] text-[#525252]';
    let dotStyle = 'bg-[#737373]';

    if (tone === 'danger') {
        badgeStyle = 'bg-[#FCEBEC] text-[#D92020]';
        dotStyle = 'bg-[#D92020]';
    } else if (tone === 'success') {
        badgeStyle = 'bg-[#E6F4EA] text-[#1E8E3E]';
        dotStyle = 'bg-[#1E8E3E]';
    } else if (tone === 'warning') {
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

function DownloadIcon() {
    return (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" />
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

function LoadingIcon({ className = 'h-4 w-4 text-[#8B0F14]' }) {
    return (
        <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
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
    exportLogs,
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
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportPeriod, setExportPeriod] = useState('7hari');
    const [exportingFormat, setExportingFormat] = useState(null);
    const [toast, setToast] = useState(null);
    const [mounted, setMounted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Drag-to-scroll untuk tabel desktop: klik-tahan lalu geser ke kiri/kanan.
    const tableScrollRef = useRef(null);
    const tableDragRef = useRef({
        isPointerDown: false,
        startX: 0,
        scrollLeft: 0,
        hasDragged: false,
    });
    const [isTableDragging, setIsTableDragging] = useState(false);

    const handleTableMouseDown = (event) => {
        if (event.button !== 0) return;

        // Jangan mengambil alih interaksi tombol/link di dalam tabel.
        if (event.target.closest('button, a, input, select, textarea, [role="button"]')) {
            return;
        }

        const container = event.currentTarget;
        tableDragRef.current = {
            isPointerDown: true,
            startX: event.clientX,
            scrollLeft: container.scrollLeft,
            hasDragged: false,
        };
    };

    const handleTableMouseMove = (event) => {
        const drag = tableDragRef.current;
        if (!drag.isPointerDown) return;

        const deltaX = event.clientX - drag.startX;

        if (Math.abs(deltaX) > 4) {
            drag.hasDragged = true;
            setIsTableDragging(true);
            event.preventDefault();
        }

        if (drag.hasDragged && tableScrollRef.current) {
            tableScrollRef.current.scrollLeft = drag.scrollLeft - deltaX;
        }
    };

    const stopTableDragging = () => {
        tableDragRef.current.isPointerDown = false;
        setIsTableDragging(false);
    };

    const handleTableClickCapture = (event) => {
        // Mencegah klik tidak sengaja setelah pengguna selesai menggeser tabel.
        if (tableDragRef.current.hasDragged) {
            event.preventDefault();
            event.stopPropagation();
            tableDragRef.current.hasDragged = false;
        }
    };

    const isExporting = exportingFormat !== null;

    const activePeriodIndex = Math.max(
        0,
        EXPORT_PERIOD_OPTIONS.findIndex((option) => option.value === exportPeriod)
    );

    const handleOpenExportModal = () => {
        setExportPeriod('7hari');
        setShowExportModal(true);
    };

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
                only: ['logs', 'exportLogs', 'stats', 'filters'],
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
            only: ['logs', 'exportLogs', 'stats', 'filters'],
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
                only: ['logs', 'exportLogs', 'stats', 'filters'],
                onStart: () => setIsLoading(true),
                onFinish: () => setIsLoading(false),
            }
        );
    };

    const formatNumber = (value) => {
        return Number(value ?? 0).toLocaleString('id-ID');
    };

    const sourceLogsForExport = useMemo(() => {
        if (Array.isArray(exportLogs)) return exportLogs;
        return paginatedLogs;
    }, [exportLogs, paginatedLogs]);

    const logsForExport = useMemo(() => {
        if (exportPeriod === 'semua') {
            return sourceLogsForExport;
        }

        const days = exportPeriod === '7hari' ? 7 : 30;
        const cutoff = new Date();
        cutoff.setHours(0, 0, 0, 0);
        cutoff.setDate(cutoff.getDate() - (days - 1));

        return sourceLogsForExport.filter((log) => {
            if (!log.created_at) return false;
            const parsed = new Date(log.created_at);
            if (Number.isNaN(parsed.getTime())) return false;
            return parsed >= cutoff;
        });
    }, [sourceLogsForExport, exportPeriod]);

    const recapBreakdown = useMemo(() => {
        const total = logsForExport.length;
        const byLogNameMap = new Map();
        const byEventMap = new Map();

        logsForExport.forEach((log) => {
            const nameKey = log.log_name || 'default';
            byLogNameMap.set(nameKey, (byLogNameMap.get(nameKey) || 0) + 1);

            const eventKey = log.event || 'unknown';
            byEventMap.set(eventKey, (byEventMap.get(eventKey) || 0) + 1);
        });

        const byLogName = Array.from(byLogNameMap.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([name, count]) => ({
                name,
                count,
                pct: total > 0 ? `${((count / total) * 100).toFixed(1).replace('.', ',')}%` : '0,0%',
            }));

        const byEvent = Array.from(byEventMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([event, count]) => ({
                event,
                count,
                tone: getEventTone(event),
                pct: total > 0 ? `${((count / total) * 100).toFixed(1).replace('.', ',')}%` : '0,0%',
            }));

        return { total, byLogName, byEvent };
    }, [logsForExport]);

    const getPeriodLabel = () => {
        return EXPORT_PERIOD_OPTIONS.find((item) => item.value === exportPeriod)?.label || 'Semua Data';
    };

    const activeFilterSummary = useMemo(() => {
        const parts = [];
        if (logNameFilter !== 'Semua Log') parts.push(`Log: ${logNameFilter}`);
        if (roleFilter !== 'Semua Role') parts.push(`Role: ${roleFilter}`);
        if (search.trim() !== '') parts.push(`Kata kunci: "${search.trim()}"`);
        return parts.length > 0 ? parts.join(' · ') : 'Semua Kategori & Role';
    }, [logNameFilter, roleFilter, search]);

    // --- 1. EXPORT CSV LENGKAP ---
    const exportCSV = () => {
        if (logsForExport.length === 0) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: `Tidak ada data log pada rentang "${getPeriodLabel()}".`,
            });
            return;
        }

        const headers = [
            'No',
            'DateTime (Created At)',
            'Updated At',
            'Log Name',
            'Description',
            'Causer Name',
            'Causer Role',
            'Causer Type',
            'Causer ID',
            'IP Address',
            'User Agent',
            'Event',
            'Log ID',
            'Subject Type',
            'Subject ID',
            'HTTP Method',
            'Route',
            'Batch UUID',
            'Properties (JSON)',
            'Detail Lengkap',
        ];

        const rows = logsForExport.map((log, idx) => [
            idx + 1,
            formatDateTime(log.created_at),
            formatDateTime(log.updated_at),
            log.log_name || 'default',
            log.description || 'Tidak ada deskripsi',
            log.causer_name || '—',
            log.causer_role || '—',
            log.causer_type || '—',
            log.causer_id ?? '—',
            log.properties?.ip || '—',
            log.properties?.user_agent || 'Tidak tersedia',
            log.event || '—',
            log.id ?? '—',
            log.subject_type || '—',
            log.subject_id ?? '—',
            log.properties?.method || '—',
            log.properties?.route || '—',
            log.batch_uuid || '—',
            JSON.stringify(log.properties || {}),
            buildLogDetailText(log),
        ]);

        const escapeCSV = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

        const csv = [headers, ...rows]
            .map((row) => row.map(escapeCSV).join(','))
            .join('\r\n');

        const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        const dateStamp = new Date().toISOString().slice(0, 10);

        anchor.href = url;
        anchor.download = `sivalden-system-logs-${exportPeriod}-${dateStamp}.csv`;

        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);

        setShowExportModal(false);
        setToast({
            id: Date.now(),
            type: 'success',
            message: `${logsForExport.length} data log (${getPeriodLabel()}) berhasil diekspor ke CSV.`,
        });
    };

    // --- 2. EXPORT EXCEL (.xlsx ASLI VIA EXCELJS - 2 WORKSHEET LENGKAP) ---
    const exportExcel = async () => {
        if (logsForExport.length === 0) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: `Tidak ada data log pada rentang "${getPeriodLabel()}".`,
            });
            return;
        }

        setExportingFormat('excel');

        try {
            const periodLabel = getPeriodLabel();
            const printedAt = new Date().toLocaleString('id-ID', {
                dateStyle: 'long',
                timeStyle: 'short',
            });

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'SIVALDEN - Pemerintah Kota Denpasar';
            workbook.created = new Date();

            const thinBorder = {
                top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
                left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
                bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
                right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
            };

            const applyRangeBorder = (sheet, startRow, endRow, startCol, endCol) => {
                for (let r = startRow; r <= endRow; r += 1) {
                    const row = sheet.getRow(r);
                    for (let c = startCol; c <= endCol; c += 1) {
                        row.getCell(c).border = thinBorder;
                    }
                }
            };

            // WORKSHEET 1: RINGKASAN AUDIT
            const summarySheet = workbook.addWorksheet('Ringkasan Audit');
            summarySheet.columns = [
                { width: 8 },
                { width: 34 },
                { width: 18 },
                { width: 18 },
                { width: 38 },
            ];

            summarySheet.mergeCells('A1:E1');
            const titleCell = summarySheet.getCell('A1');
            titleCell.value = 'SIVALDEN — PEMERINTAH KOTA DENPASAR';
            titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
            titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B0F14' } };
            titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            summarySheet.getRow(1).height = 28;

            summarySheet.mergeCells('A2:E2');
            const subTitleCell = summarySheet.getCell('A2');
            subTitleCell.value = 'LAPORAN REKAPITULASI SYSTEM LOGS (AUDIT TRAIL)';
            subTitleCell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF8B0F14' } };
            subTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCEBEC' } };
            subTitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            summarySheet.getRow(2).height = 22;

            const metaRows = [
                ['Hak Akses', 'Superadmin SIVALDEN'],
                ['Periode Cetak Rekap', periodLabel],
                ['Filter Aktif', activeFilterSummary],
                ['Waktu Unduh', `${printedAt} WITA`],
            ];

            metaRows.forEach(([label, val], idx) => {
                const rowIdx = 3 + idx;
                summarySheet.mergeCells(`A${rowIdx}:B${rowIdx}`);
                summarySheet.mergeCells(`C${rowIdx}:E${rowIdx}`);

                const labelCell = summarySheet.getCell(`A${rowIdx}`);
                labelCell.value = label;
                labelCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
                labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
                labelCell.alignment = { vertical: 'middle', indent: 1 };

                const valCell = summarySheet.getCell(`C${rowIdx}`);
                valCell.value = val;
                valCell.font = {
                    name: 'Calibri',
                    size: 10,
                    bold: label === 'Periode Cetak Rekap',
                    color: { argb: label === 'Periode Cetak Rekap' ? 'FF8B0F14' : 'FF262626' },
                };
                valCell.alignment = { vertical: 'middle', indent: 1 };
                summarySheet.getRow(rowIdx).height = 20;
            });
            applyRangeBorder(summarySheet, 1, 6, 1, 5);

            // Section 1: Ringkasan Statistik
            let cursorRow = 8;
            summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
            const sec1Header = summarySheet.getCell(`A${cursorRow}`);
            sec1Header.value = '1. RINGKASAN STATISTIK AKTIVITAS SISTEM';
            sec1Header.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
            sec1Header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
            sec1Header.alignment = { vertical: 'middle', indent: 1 };
            summarySheet.getRow(cursorRow).height = 22;

            cursorRow += 1;
            const sec1Cols = summarySheet.getRow(cursorRow);
            sec1Cols.values = ['No', 'Indikator Audit', 'Jumlah', 'Porsi', 'Keterangan'];
            sec1Cols.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
            sec1Cols.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
            sec1Cols.alignment = { vertical: 'middle', horizontal: 'center' };
            sec1Cols.height = 20;

            const statSummaryRows = [
                [1, 'Log pada Laporan Ini', logsForExport.length, '100,0%', `Sesuai rentang ${periodLabel}`, 'FF8B0F14'],
                [2, 'Total Log Tersedia di Sistem', Number(stats?.total ?? 0), '—', 'Seluruh riwayat activity log', 'FF262626'],
                [3, 'Aktivitas Hari Ini', Number(stats?.today ?? 0), '—', 'Berdasarkan waktu hari ini', 'FFA66A00'],
                [4, 'Aktivitas Admin', Number(stats?.admin ?? 0), '—', 'Catatan aktivitas oleh role Admin', 'FF1E8E3E'],
                [5, 'Aktivitas Pegawai', Number(stats?.employee ?? 0), '—', 'Catatan aktivitas oleh role Pegawai', 'FF262626'],
            ];

            statSummaryRows.forEach(([no, label, count, share, desc, hexColor]) => {
                cursorRow += 1;
                const row = summarySheet.getRow(cursorRow);
                row.values = [no, label, count, share, desc];
                row.height = 20;
                row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                row.getCell(2).font = { name: 'Calibri', size: 10, bold: true, color: { argb: hexColor } };
                row.getCell(2).alignment = { vertical: 'middle' };
                row.getCell(3).numFmt = '#,##0';
                row.getCell(3).font = { name: 'Calibri', size: 10, bold: true, color: { argb: hexColor } };
                row.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
                row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
                row.getCell(5).alignment = { vertical: 'middle' };
            });
            applyRangeBorder(summarySheet, 8, cursorRow, 1, 5);

            // Section 2: Distribusi Log Name
            cursorRow += 2;
            const sec2Start = cursorRow;
            summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
            const sec2Header = summarySheet.getCell(`A${cursorRow}`);
            sec2Header.value = '2. DISTRIBUSI KATEGORI LOG (LOG NAME)';
            sec2Header.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
            sec2Header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
            sec2Header.alignment = { vertical: 'middle', indent: 1 };
            summarySheet.getRow(cursorRow).height = 22;

            cursorRow += 1;
            const sec2Cols = summarySheet.getRow(cursorRow);
            sec2Cols.values = ['No', 'Log Name', 'Jumlah', 'Proporsi', 'Keterangan'];
            sec2Cols.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
            sec2Cols.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
            sec2Cols.alignment = { vertical: 'middle', horizontal: 'center' };
            sec2Cols.height = 20;

            recapBreakdown.byLogName.forEach((item, idx) => {
                cursorRow += 1;
                const row = summarySheet.getRow(cursorRow);
                row.values = [idx + 1, item.name, item.count, item.pct, `Channel log ${item.name}`];
                row.height = 20;
                row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                row.getCell(2).font = { name: 'Consolas', size: 10, bold: true };
                row.getCell(2).alignment = { vertical: 'middle' };
                row.getCell(3).numFmt = '#,##0';
                row.getCell(3).font = { name: 'Calibri', size: 10, bold: true };
                row.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
                row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
                row.getCell(5).alignment = { vertical: 'middle' };
            });
            applyRangeBorder(summarySheet, sec2Start, cursorRow, 1, 5);

            // Section 3: Ringkasan Event Teratas
            cursorRow += 2;
            const sec3Start = cursorRow;
            summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
            const sec3Header = summarySheet.getCell(`A${cursorRow}`);
            sec3Header.value = '3. RINGKASAN EVENT AKTIVITAS TERATAS';
            sec3Header.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
            sec3Header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
            sec3Header.alignment = { vertical: 'middle', indent: 1 };
            summarySheet.getRow(cursorRow).height = 22;

            cursorRow += 1;
            const sec3Cols = summarySheet.getRow(cursorRow);
            sec3Cols.values = ['No', 'Nama Event', 'Frekuensi', 'Proporsi', 'Klasifikasi Status'];
            sec3Cols.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
            sec3Cols.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
            sec3Cols.alignment = { vertical: 'middle', horizontal: 'center' };
            sec3Cols.height = 20;

            recapBreakdown.byEvent.forEach((item, idx) => {
                cursorRow += 1;
                const row = summarySheet.getRow(cursorRow);
                const statusLabel =
                    item.tone === 'danger'
                        ? 'Kritis / Ditolak / Dihapus'
                        : item.tone === 'success'
                          ? 'Berhasil / Aktif'
                          : item.tone === 'warning'
                            ? 'Perubahan / Ekspor'
                            : 'Aktivitas Umum';
                const textHex =
                    item.tone === 'danger'
                        ? 'FFD92020'
                        : item.tone === 'success'
                          ? 'FF1E8E3E'
                          : item.tone === 'warning'
                            ? 'FFA66A00'
                            : 'FF525252';

                row.values = [idx + 1, item.event, item.count, item.pct, statusLabel];
                row.height = 20;
                row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                row.getCell(2).font = { name: 'Consolas', size: 10, bold: true, color: { argb: textHex } };
                row.getCell(2).alignment = { vertical: 'middle' };
                row.getCell(3).numFmt = '#,##0';
                row.getCell(3).font = { name: 'Calibri', size: 10, bold: true };
                row.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
                row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
                row.getCell(5).alignment = { vertical: 'middle' };
            });
            applyRangeBorder(summarySheet, sec3Start, cursorRow, 1, 5);

            // WORKSHEET 2: RINCIAN SYSTEM LOGS
            const detailSheet = workbook.addWorksheet('Rincian System Logs');
            detailSheet.columns = [
                { key: 'no', width: 6 },
                { key: 'datetime', width: 22 },
                { key: 'log_name', width: 20 },
                { key: 'description', width: 34 },
                { key: 'causer', width: 28 },
                { key: 'ip', width: 17 },
                { key: 'user_agent', width: 38 },
                { key: 'event', width: 18 },
                { key: 'detail_subject', width: 26 },
                { key: 'detail_request', width: 28 },
                { key: 'detail_batch', width: 24 },
                { key: 'detail_properties', width: 44 },
            ];

            detailSheet.mergeCells('A1:L1');
            const dTitle = detailSheet.getCell('A1');
            dTitle.value = `RINCIAN RIWAYAT SYSTEM LOGS — ${periodLabel.toUpperCase()} (${logsForExport.length} CATATAN)`;
            dTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
            dTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B0F14' } };
            dTitle.alignment = { vertical: 'middle', indent: 1 };
            detailSheet.getRow(1).height = 26;

            detailSheet.mergeCells('A2:L2');
            const dSub = detailSheet.getCell('A2');
            dSub.value = `SIVALDEN Pemerintah Kota Denpasar · Filter: ${activeFilterSummary} · Dicetak: ${printedAt} WITA`;
            dSub.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF525252' } };
            dSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCEBEC' } };
            dSub.alignment = { vertical: 'middle', indent: 1 };
            detailSheet.getRow(2).height = 20;

            const headerRow = detailSheet.getRow(4);
            headerRow.values = [
                'No',
                'DateTime',
                'Log Name',
                'Description',
                'Causer (Pelaku & Role)',
                'IP Address',
                'User Agent',
                'Event',
                'Detail: Subject & Log ID',
                'Detail: Method & Route',
                'Detail: Batch & Updated At',
                'Detail: Properties (JSON)',
            ];
            headerRow.height = 24;
            headerRow.eachCell((cell) => {
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
                cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
                cell.border = thinBorder;
            });

            logsForExport.forEach((log, idx) => {
                const rowIndex = 5 + idx;
                const row = detailSheet.getRow(rowIndex);
                const tone = getEventTone(log.event);

                const causerFull = [
                    `${log.causer_name || 'Sistem'} (${log.causer_role || '—'})`,
                    `${log.causer_type || '—'} · ID: ${log.causer_id ?? '—'}`,
                ].join('\n');

                const subjectDetail = [
                    `Log ID: ${log.id ?? '—'}`,
                    `Subject Type: ${log.subject_type || '—'}`,
                    `Subject ID: ${log.subject_id ?? '—'}`,
                ].join('\n');

                const requestDetail = [
                    `Method: ${log.properties?.method || '—'}`,
                    `Route: ${log.properties?.route || '—'}`,
                ].join('\n');

                const batchDetail = [
                    `Batch UUID: ${log.batch_uuid || '—'}`,
                    `Updated: ${formatDateTime(log.updated_at)}`,
                ].join('\n');

                row.values = [
                    idx + 1,
                    formatDateTime(log.created_at),
                    log.log_name || 'default',
                    log.description || 'Tidak ada deskripsi',
                    causerFull,
                    log.properties?.ip || '—',
                    log.properties?.user_agent || 'Tidak tersedia',
                    log.event || '—',
                    subjectDetail,
                    requestDetail,
                    batchDetail,
                    JSON.stringify(log.properties || {}),
                ];

                const bgHex = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF9FAFB';
                const eventTextHex =
                    tone === 'danger'
                        ? 'FFD92020'
                        : tone === 'success'
                          ? 'FF1E8E3E'
                          : tone === 'warning'
                            ? 'FFA66A00'
                            : 'FF525252';
                const eventBgHex =
                    tone === 'danger'
                        ? 'FFFCEBEC'
                        : tone === 'success'
                          ? 'FFE6F4EA'
                          : tone === 'warning'
                            ? 'FFFFF4D6'
                            : 'FFF3F4F6';

                row.eachCell((cell, colNumber) => {
                    cell.border = thinBorder;
                    cell.alignment = {
                        vertical: 'top',
                        horizontal: colNumber === 1 || colNumber === 8 ? 'center' : 'left',
                        wrapText: true,
                    };

                    if (colNumber === 8) {
                        cell.font = { name: 'Consolas', size: 9, bold: true, color: { argb: eventTextHex } };
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: eventBgHex } };
                    } else {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };
                        if ([3, 6, 12].includes(colNumber)) {
                            cell.font = { name: 'Consolas', size: 9, color: { argb: 'FF262626' } };
                        } else if (colNumber === 4) {
                            cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
                        } else {
                            cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF262626' } };
                        }
                    }
                });
            });

            detailSheet.views = [{ state: 'frozen', ySplit: 4 }];
            detailSheet.autoFilter = {
                from: { row: 4, column: 1 },
                to: { row: 4, column: 12 },
            };

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            const dateStamp = new Date().toISOString().slice(0, 10);

            anchor.href = url;
            anchor.download = `sivalden-rekap-system-logs-${exportPeriod}-${dateStamp}.xlsx`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);

            setShowExportModal(false);
            setToast({
                id: Date.now(),
                type: 'success',
                message: `Rekap System Logs Excel (.xlsx) periode ${periodLabel} berhasil diunduh.`,
            });
        } catch (error) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Gagal membuat file Excel (.xlsx). Pastikan package exceljs terpasang.',
            });
        } finally {
            setExportingFormat(null);
        }
    };

    // --- 3. EXPORT PDF (A4 LANDSCAPE PRESISI, ANTI-POTONG & ANTI-OVERFLOW) ---
    // --- 3. EXPORT PDF (TANPA BADGE KOTAK — TEKS BERWARNA BERSIH) ---
    const exportPDF = async () => {
        if (logsForExport.length === 0) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: `Tidak ada data log pada rentang "${getPeriodLabel()}".`,
            });
            return;
        }

        const getLogNameColorClass = (logName) => {
            const normalized = String(logName || 'default').toLowerCase();
            if (normalized === 'security') return 'pdf-tone-maroon';
            if (normalized === 'authentication') return 'pdf-tone-warning';
            if (normalized === 'user-management') return 'pdf-tone-success';
            if (normalized === 'document-activity') return 'pdf-tone-info';
            return 'pdf-tone-neutral';
        };

        const periodLabel = getPeriodLabel();
        const printedAt = new Date().toLocaleString('id-ID', {
            dateStyle: 'long',
            timeStyle: 'short',
        });
        const logoUrl = `${window.location.origin}/assets/logo.webp`;

        const logNameRowsHtml = recapBreakdown.byLogName
            .map(
                (item, idx) => `
                <tr>
                    <td class="pdf-center">${idx + 1}</td>
                    <td><span class="pdf-status-text ${getLogNameColorClass(item.name)}">${escapeHtml(item.name)}</span></td>
                    <td class="pdf-right pdf-bold">${item.count.toLocaleString('id-ID')}</td>
                    <td class="pdf-right pdf-muted">${item.pct}</td>
                </tr>
            `
            )
            .join('');

        const eventRowsHtml = recapBreakdown.byEvent
            .map(
                (item, idx) => `
                <tr>
                    <td class="pdf-center">${idx + 1}</td>
                    <td><span class="pdf-status-text pdf-tone-${item.tone}">${escapeHtml(item.event)}</span></td>
                    <td class="pdf-right pdf-bold">${item.count.toLocaleString('id-ID')}</td>
                    <td class="pdf-right pdf-muted">${item.pct}</td>
                </tr>
            `
            )
            .join('');

        const detailRowsHtml = logsForExport
            .map((log, idx) => {
                const tone = getEventTone(log.event);
                const logNameColor = getLogNameColorClass(log.log_name);
                const routeInfo = [log.properties?.method, log.properties?.route].filter(Boolean).join(' ') || '—';
                const createdStr = formatDateTime(log.created_at);
                const updatedStr = formatDateTime(log.updated_at);
                const uaSummary = summarizeUserAgent(log.properties?.user_agent);
                const extraProps = extractExtraProperties(log.properties);

                return `
                <tr>
                    <td class="pdf-center">${idx + 1}</td>
                    <td>
                        <div class="pdf-bold">${escapeHtml(createdStr)}</div>
                        ${updatedStr !== createdStr ? `<div class="pdf-sub">Upd: ${escapeHtml(updatedStr)}</div>` : ''}
                    </td>
                    <td>
                        <span class="pdf-status-text ${logNameColor}">${escapeHtml(log.log_name || 'default')}</span>
                    </td>
                    <td>
                        <div class="pdf-bold">${escapeHtml(log.description || 'Tidak ada deskripsi')}</div>
                    </td>
                    <td>
                        <div class="pdf-bold">${escapeHtml(log.causer_name || '—')}</div>
                        <div class="pdf-sub">${escapeHtml(log.causer_role || '—')} · ${escapeHtml(log.causer_type || '—')}</div>
                        ${log.causer_id ? `<div class="pdf-sub pdf-mono">ID: ${escapeHtml(log.causer_id)}</div>` : ''}
                    </td>
                    <td>
                        <div class="pdf-mono pdf-bold">${escapeHtml(log.properties?.ip || '—')}</div>
                        <div class="pdf-sub">${escapeHtml(uaSummary)}</div>
                    </td>
                    <td class="pdf-center">
                        <span class="pdf-status-text pdf-tone-${tone}">${escapeHtml(log.event || '—')}</span>
                    </td>
                    <td class="pdf-detail-cell">
                        <div><strong>Log ID:</strong> ${escapeHtml(log.id ?? '—')} · <strong>Subj:</strong> ${escapeHtml(log.subject_type || '—')}${log.subject_id ? ` (${escapeHtml(log.subject_id)})` : ''}</div>
                        <div><strong>Req:</strong> <span class="pdf-mono">${escapeHtml(routeInfo)}</span></div>
                        ${log.batch_uuid ? `<div><strong>Batch:</strong> <span class="pdf-mono">${escapeHtml(log.batch_uuid)}</span></div>` : ''}
                        ${extraProps ? `<div class="pdf-props-text">${escapeHtml(JSON.stringify(extraProps))}</div>` : ''}
                    </td>
                </tr>
            `;
            })
            .join('');

        const reportMarkup = `
            <style>
                #sivalden-pdf-export-root {
                    box-sizing: border-box;
                    width: 1046px;
                    max-width: 1046px;
                    margin: 0;
                    padding: 0;
                    background: #FFFFFF;
                    color: #262626;
                    font-family: 'Segoe UI', Roboto, Arial, sans-serif;
                    font-size: 11px;
                    line-height: 1.42;
                }
                #sivalden-pdf-export-root *,
                #sivalden-pdf-export-root *::before,
                #sivalden-pdf-export-root *::after {
                    box-sizing: border-box;
                }
                #sivalden-pdf-export-root table {
                    border-collapse: collapse;
                    border-spacing: 0;
                }
                #sivalden-pdf-export-root .pdf-layout {
                    width: 100%;
                    table-layout: fixed;
                }
                #sivalden-pdf-export-root .pdf-layout > tbody > tr > td {
                    border: none;
                    padding: 0;
                    vertical-align: top;
                }
                #sivalden-pdf-export-root .pdf-kop {
                    border-bottom: 3px solid #8B0F14;
                    padding-bottom: 10px;
                    margin-bottom: 12px;
                }
                #sivalden-pdf-export-root .pdf-logo {
                    width: 42px;
                    height: 42px;
                    object-fit: contain;
                    display: block;
                }
                #sivalden-pdf-export-root .pdf-kop-title {
                    font-size: 16px;
                    font-weight: 800;
                    color: #262626;
                    letter-spacing: 0.02em;
                    line-height: 1.2;
                }
                #sivalden-pdf-export-root .pdf-kop-sub {
                    font-size: 10px;
                    color: #7F8C8D;
                    margin-top: 2px;
                }
                #sivalden-pdf-export-root .pdf-kop-meta {
                    text-align: right;
                    font-size: 10px;
                    color: #525252;
                    line-height: 1.45;
                }
                #sivalden-pdf-export-root .pdf-report-header {
                    background: #F9FAFB;
                    border: 1px solid #E5E7EB;
                    border-left: 4px solid #8B0F14;
                    border-radius: 6px;
                    padding: 10px 14px;
                    margin-bottom: 12px;
                }
                #sivalden-pdf-export-root .pdf-report-header h1 {
                    margin: 0;
                    font-size: 13.5px;
                    font-weight: 800;
                    color: #262626;
                    line-height: 1.3;
                }
                #sivalden-pdf-export-root .pdf-report-header p {
                    margin: 3px 0 0 0;
                    font-size: 10px;
                    color: #525252;
                }
                #sivalden-pdf-export-root .pdf-count-text {
                    font-size: 11px;
                    font-weight: 800;
                    color: #8B0F14;
                }
                #sivalden-pdf-export-root .pdf-stat-card {
                    border: 1px solid #E5E7EB;
                    border-radius: 8px;
                    padding: 10px 12px;
                    background: #FFFFFF;
                }
                #sivalden-pdf-export-root .pdf-stat-label {
                    font-size: 9px;
                    font-weight: 700;
                    text-transform: uppercase;
                    color: #7F8C8D;
                    letter-spacing: 0.03em;
                }
                #sivalden-pdf-export-root .pdf-stat-val {
                    font-size: 18px;
                    font-weight: 800;
                    margin-top: 4px;
                    line-height: 1.15;
                }
                #sivalden-pdf-export-root .pdf-stat-desc {
                    font-size: 9.5px;
                    color: #7F8C8D;
                    margin-top: 4px;
                }
                #sivalden-pdf-export-root .pdf-text-maroon { color: #8B0F14; }
                #sivalden-pdf-export-root .pdf-text-amber { color: #A66A00; }
                #sivalden-pdf-export-root .pdf-text-green { color: #1E8E3E; }
                #sivalden-pdf-export-root .pdf-section-title {
                    font-size: 10.5px;
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: 0.04em;
                    color: #262626;
                    margin: 0 0 6px 0;
                }
                #sivalden-pdf-export-root table.pdf-data-table {
                    width: 100%;
                    table-layout: fixed;
                    border-collapse: collapse;
                    font-size: 9.5px;
                }
                #sivalden-pdf-export-root table.pdf-data-table thead {
                    display: table-header-group;
                }
                #sivalden-pdf-export-root table.pdf-data-table tr,
                #sivalden-pdf-export-root .pdf-no-break {
                    break-inside: avoid;
                    page-break-inside: avoid;
                }
                #sivalden-pdf-export-root table.pdf-data-table th {
                    background: #8B0F14;
                    color: #FFFFFF;
                    font-weight: 700;
                    text-align: left;
                    padding: 7px 6px;
                    border: 1px solid #8B0F14;
                    font-size: 9px;
                    text-transform: uppercase;
                    letter-spacing: 0.02em;
                    line-height: 1.25;
                    overflow-wrap: break-word;
                    word-wrap: break-word;
                }
                #sivalden-pdf-export-root table.pdf-data-table th.pdf-center,
                #sivalden-pdf-export-root table.pdf-data-table td.pdf-center {
                    text-align: center;
                }
                #sivalden-pdf-export-root table.pdf-data-table th.pdf-right,
                #sivalden-pdf-export-root table.pdf-data-table td.pdf-right {
                    text-align: right;
                }
                #sivalden-pdf-export-root table.pdf-data-table td {
                    padding: 6px 6px;
                    border: 1px solid #E5E7EB;
                    vertical-align: top;
                    line-height: 1.38;
                    overflow-wrap: break-word;
                    word-wrap: break-word;
                    word-break: break-word;
                }
                #sivalden-pdf-export-root table.pdf-data-table tbody tr:nth-child(even) {
                    background: #F9FAFB;
                }
                #sivalden-pdf-export-root .pdf-bold { font-weight: 700; }
                #sivalden-pdf-export-root .pdf-mono { font-family: Consolas, 'Courier New', monospace; }
                #sivalden-pdf-export-root .pdf-muted { color: #7F8C8D; }
                #sivalden-pdf-export-root .pdf-sub {
                    font-size: 8.5px;
                    color: #7F8C8D;
                    margin-top: 2px;
                    line-height: 1.3;
                }
                #sivalden-pdf-export-root .pdf-detail-cell {
                    font-size: 8.8px;
                    line-height: 1.38;
                }
                #sivalden-pdf-export-root .pdf-props-text {
                    margin-top: 3px;
                    font-family: Consolas, 'Courier New', monospace;
                    font-size: 8px;
                    color: #525252;
                    line-height: 1.35;
                    word-break: break-all;
                }
                #sivalden-pdf-export-root .pdf-status-text {
                    font-family: Consolas, 'Courier New', monospace;
                    font-size: 9px;
                    font-weight: 700;
                    line-height: 1.3;
                }
                #sivalden-pdf-export-root .pdf-tone-danger { color: #D92020; }
                #sivalden-pdf-export-root .pdf-tone-success { color: #1E8E3E; }
                #sivalden-pdf-export-root .pdf-tone-warning { color: #A66A00; }
                #sivalden-pdf-export-root .pdf-tone-info { color: #1A56DB; }
                #sivalden-pdf-export-root .pdf-tone-maroon { color: #8B0F14; }
                #sivalden-pdf-export-root .pdf-tone-neutral { color: #404040; }
                #sivalden-pdf-export-root .pdf-footer {
                    margin-top: 14px;
                    padding-top: 8px;
                    border-top: 1px solid #E5E7EB;
                    font-size: 9px;
                    color: #7F8C8D;
                }
            </style>

            <div id="sivalden-pdf-export-root">
                <!-- KOP INSTANSI -->
                <div class="pdf-kop pdf-no-break">
                    <table class="pdf-layout">
                        <colgroup>
                            <col style="width: 54px;" />
                            <col />
                            <col style="width: 260px;" />
                        </colgroup>
                        <tbody>
                            <tr>
                                <td style="vertical-align: middle;">
                                    <img
                                        src="${escapeHtml(logoUrl)}"
                                        alt="Logo SIVALDEN"
                                        class="pdf-logo"
                                        onerror="this.style.display='none'"
                                    />
                                </td>
                                <td style="vertical-align: middle;">
                                    <div class="pdf-kop-title">SIVALDEN</div>
                                    <div class="pdf-kop-sub">Sistem Validasi Dokumen Elektronik · Pemerintah Kota Denpasar</div>
                                </td>
                                <td class="pdf-kop-meta" style="vertical-align: middle;">
                                    <div><strong>Role:</strong> Superadmin SIVALDEN</div>
                                    <div><strong>Dicetak:</strong> ${escapeHtml(printedAt)} WITA</div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- HEADER LAPORAN -->
                <div class="pdf-report-header pdf-no-break">
                    <table class="pdf-layout">
                        <colgroup>
                            <col />
                            <col style="width: 185px;" />
                        </colgroup>
                        <tbody>
                            <tr>
                                <td style="vertical-align: middle;">
                                    <h1>Laporan Rekapitulasi System Logs (Audit Trail)</h1>
                                    <p>Periode Cetak: <strong>${escapeHtml(periodLabel)}</strong> &nbsp;·&nbsp; Filter: ${escapeHtml(activeFilterSummary)}</p>
                                </td>
                                <td style="text-align: right; vertical-align: middle;">
                                    <span class="pdf-count-text">Total ${logsForExport.length.toLocaleString('id-ID')} Catatan Log</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- 4 KARTU STATISTIK -->
                <table class="pdf-layout pdf-no-break" style="margin-bottom: 14px;">
                    <colgroup>
                        <col style="width: 24.25%;" />
                        <col style="width: 1%;" />
                        <col style="width: 24.25%;" />
                        <col style="width: 1%;" />
                        <col style="width: 24.25%;" />
                        <col style="width: 1%;" />
                        <col style="width: 24.25%;" />
                    </colgroup>
                    <tbody>
                        <tr>
                            <td>
                                <div class="pdf-stat-card">
                                    <div class="pdf-stat-label">Log pada Laporan</div>
                                    <div class="pdf-stat-val pdf-text-maroon">${logsForExport.length.toLocaleString('id-ID')}</div>
                                    <div class="pdf-stat-desc">Rentang ${escapeHtml(periodLabel)}</div>
                                </div>
                            </td>
                            <td></td>
                            <td>
                                <div class="pdf-stat-card">
                                    <div class="pdf-stat-label">Aktivitas Hari Ini</div>
                                    <div class="pdf-stat-val pdf-text-amber">${formatNumber(stats?.today)}</div>
                                    <div class="pdf-stat-desc">Berdasarkan waktu hari ini</div>
                                </div>
                            </td>
                            <td></td>
                            <td>
                                <div class="pdf-stat-card">
                                    <div class="pdf-stat-label">Aktivitas Admin</div>
                                    <div class="pdf-stat-val pdf-text-green">${formatNumber(stats?.admin)}</div>
                                    <div class="pdf-stat-desc">Catatan oleh role Admin</div>
                                </div>
                            </td>
                            <td></td>
                            <td>
                                <div class="pdf-stat-card">
                                    <div class="pdf-stat-label">Aktivitas Pegawai</div>
                                    <div class="pdf-stat-val">${formatNumber(stats?.employee)}</div>
                                    <div class="pdf-stat-desc">Catatan oleh role Pegawai</div>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <!-- RINGKASAN KATEGORI & EVENT (2 KOLOM SEJAJAR) -->
                <table class="pdf-layout pdf-no-break" style="margin-bottom: 14px;">
                    <colgroup>
                        <col style="width: 49.2%;" />
                        <col style="width: 1.6%;" />
                        <col style="width: 49.2%;" />
                    </colgroup>
                    <tbody>
                        <tr>
                            <td>
                                <div class="pdf-section-title">Distribusi Kategori Log (Log Name)</div>
                                <table class="pdf-data-table">
                                    <colgroup>
                                        <col style="width: 8%;" />
                                        <col style="width: 54%;" />
                                        <col style="width: 20%;" />
                                        <col style="width: 18%;" />
                                    </colgroup>
                                    <thead>
                                        <tr>
                                            <th class="pdf-center">No</th>
                                            <th>Log Name</th>
                                            <th class="pdf-right">Jumlah</th>
                                            <th class="pdf-right">Porsi</th>
                                        </tr>
                                    </thead>
                                    <tbody>${logNameRowsHtml}</tbody>
                                </table>
                            </td>
                            <td></td>
                            <td>
                                <div class="pdf-section-title">Ringkasan Event Aktivitas</div>
                                <table class="pdf-data-table">
                                    <colgroup>
                                        <col style="width: 8%;" />
                                        <col style="width: 54%;" />
                                        <col style="width: 20%;" />
                                        <col style="width: 18%;" />
                                    </colgroup>
                                    <thead>
                                        <tr>
                                            <th class="pdf-center">No</th>
                                            <th>Event</th>
                                            <th class="pdf-right">Jumlah</th>
                                            <th class="pdf-right">Porsi</th>
                                        </tr>
                                    </thead>
                                    <tbody>${eventRowsHtml}</tbody>
                                </table>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <!-- TABEL RINCIAN LOG -->
                <div>
                    <div class="pdf-section-title">Rincian Riwayat Activity Log (Lengkap)</div>
                    <table class="pdf-data-table">
                        <colgroup>
                            <col style="width: 4%;" />
                            <col style="width: 11%;" />
                            <col style="width: 10%;" />
                            <col style="width: 16%;" />
                            <col style="width: 13%;" />
                            <col style="width: 12%;" />
                            <col style="width: 10%;" />
                            <col style="width: 24%;" />
                        </colgroup>
                        <thead>
                            <tr>
                                <th class="pdf-center">No</th>
                                <th>Waktu (WITA)</th>
                                <th>Log Name</th>
                                <th>Deskripsi</th>
                                <th>Pelaku (Causer)</th>
                                <th>IP &amp; Perangkat</th>
                                <th class="pdf-center">Event</th>
                                <th>Detail (Subject, Request &amp; Metadata)</th>
                            </tr>
                        </thead>
                        <tbody>${detailRowsHtml}</tbody>
                    </table>
                </div>

                <!-- FOOTER -->
                <div class="pdf-footer pdf-no-break">
                    <table class="pdf-layout">
                        <colgroup>
                            <col style="width: 55%;" />
                            <col style="width: 45%;" />
                        </colgroup>
                        <tbody>
                            <tr>
                                <td>Dokumen audit log ini dihasilkan secara otomatis oleh sistem SIVALDEN.</td>
                                <td style="text-align: right;">Dinas Komunikasi, Informatika dan Statistik Kota Denpasar</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        setExportingFormat('pdf');
        setShowExportModal(false);

        let hostElement = null;
        let overlayStyle = null;

        try {
            const html2pdfModule = await import('html2pdf.js');
            const html2pdf = html2pdfModule.default || html2pdfModule;

            hostElement = document.createElement('div');
            hostElement.setAttribute('aria-hidden', 'true');
            hostElement.style.cssText =
                'position:fixed;left:-12000px;top:0;width:1046px;height:auto;overflow:visible;opacity:1;pointer-events:none;background:#FFFFFF;';
            hostElement.innerHTML = reportMarkup;
            document.body.appendChild(hostElement);

            overlayStyle = document.createElement('style');
            overlayStyle.textContent =
                '.html2pdf__overlay{opacity:0!important;pointer-events:none!important;}';
            document.head.appendChild(overlayStyle);

            const reportElement = hostElement.querySelector('#sivalden-pdf-export-root');

            const logoImg = reportElement?.querySelector('.pdf-logo');
            if (logoImg && !logoImg.complete) {
                await new Promise((resolve) => {
                    logoImg.onload = resolve;
                    logoImg.onerror = resolve;
                    window.setTimeout(resolve, 2000);
                });
            }

            if (document.fonts?.ready) {
                await document.fonts.ready;
            }

            await new Promise((resolve) => {
                window.requestAnimationFrame(() => {
                    window.requestAnimationFrame(resolve);
                });
            });

            const dateStamp = new Date().toISOString().slice(0, 10);
            await html2pdf()
                .set({
                    margin: [10, 10, 10, 10],
                    filename: `sivalden-system-logs-${exportPeriod}-${dateStamp}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: {
                        scale: 2,
                        useCORS: true,
                        backgroundColor: '#FFFFFF',
                        logging: false,
                        width: 1046,
                        windowWidth: 1046,
                        scrollX: 0,
                        scrollY: 0,
                    },
                    jsPDF: {
                        unit: 'mm',
                        format: 'a4',
                        orientation: 'landscape',
                    },
                    pagebreak: {
                        mode: ['css', 'legacy'],
                        avoid: ['tr', '.pdf-no-break'],
                    },
                })
                .from(reportElement)
                .save();

            setToast({
                id: Date.now(),
                type: 'success',
                message: `Rekap System Logs PDF periode ${periodLabel} berhasil diunduh.`,
            });
        } catch (error) {
            console.error('Proses ekspor PDF mengalami error:', error);
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Gagal membuat file PDF. Silakan coba lagi.',
            });
        } finally {
            if (hostElement) hostElement.remove();
            if (overlayStyle) overlayStyle.remove();
            setExportingFormat(null);
        }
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
            <Head title="System Logs" />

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
                    <StatCardGrid variant="dashboard" className="mt-6 grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                        <StatCard
                            label="Total Log Tersedia"
                            value={Number(stats?.total ?? 0)}
                            detail="Seluruh riwayat aktivitas"
                            icon={<SummaryIcon type="total" />}
                            tone="maroon"
                        />
                        <StatCard
                            label="Aktivitas Hari Ini"
                            value={Number(stats?.today ?? 0)}
                            detail="Berdasarkan waktu hari ini"
                            icon={<SummaryIcon type="today" />}
                            tone="amber"
                        />
                        <StatCard
                            label="Aktivitas Admin"
                            value={Number(stats?.admin ?? 0)}
                            detail="Catatan oleh role Admin"
                            icon={<SummaryIcon type="admin" />}
                            tone="green"
                        />
                        <StatCard
                            label="Aktivitas Pegawai"
                            value={Number(stats?.employee ?? 0)}
                            detail="Catatan oleh role Pegawai"
                            icon={<SummaryIcon type="employee" />}
                            tone="maroon"
                        />
                    </StatCardGrid>

                    {/* Log table */}
                    <section className="mt-8 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
                        {/* Header Tabel, Search Bar, dan Tombol Cetak/Ekspor */}
                        <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                            <div className="min-w-0">
                                <h2 className="font-montserrat text-base font-bold text-[#262626]">
                                    Riwayat Aktivitas pada System
                                </h2>

                                <p className="mt-0.5 text-xs text-[#7F8C8D]">
                                    Kolom utama mengikuti field Spatie Activity Log dan metadata request pada properties.
                                </p>
                            </div>

                            {/* Search + Cetak & Ekspor Rekap */}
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
                                    onClick={handleOpenExportModal}
                                    disabled={sourceLogsForExport.length === 0 || isLoading}
                                    className="inline-flex h-[38px] w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                >
                                    <DownloadIcon />
                                    Download Logs
                                </button>
                            </div>
                        </div>

                        {/* Filter Bar */}
                        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center">
                                <div className="relative w-full min-w-0 lg:w-48">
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
                                <div
                                    ref={tableScrollRef}
                                    className={`hidden max-w-full overflow-x-auto overscroll-x-contain md:block ${
                                        isTableDragging ? 'cursor-grabbing select-none' : 'cursor-grab'
                                    }`}
                                    onMouseDown={handleTableMouseDown}
                                    onMouseMove={handleTableMouseMove}
                                    onMouseUp={stopTableDragging}
                                    onMouseLeave={stopTableDragging}
                                    onClickCapture={handleTableClickCapture}
                                    onDragStart={(event) => event.preventDefault()}
                                    aria-label="Tabel system logs. Klik dan tahan lalu geser untuk melihat kolom lainnya."
                                >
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

            {/* MODAL CETAK REKAP SYSTEM LOGS (EXCEL .XLSX, PDF, CSV) */}
            <AnimatedModal
                isOpen={showExportModal}
                disabled={isExporting}
                maxWidthClass="max-w-lg"
                onClose={() => setShowExportModal(false)}
            >
                <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                            <DownloadIcon />
                        </div>
                        <div>
                            <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                Cetak & Unduh Rekap System Logs
                            </h3>
                            <p className="mt-0.5 text-xs text-[#7F8C8D]">
                                Tentukan rentang waktu audit dan pilih format berkas unduhan.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowExportModal(false)}
                        disabled={isExporting}
                        aria-label="Tutup modal cetak rekap"
                        className="rounded-lg p-1.5 text-[#7F8C8D] transition duration-200 hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <CloseIcon />
                    </button>
                </div>

                {/* Pilihan Rentang Waktu Cetak */}
                <div className="mt-4">
                    <label className="block font-montserrat text-xs font-bold text-[#262626]">
                        Rentang Waktu Rekap
                    </label>
                    <div
                        role="radiogroup"
                        aria-label="Rentang Waktu Rekap"
                        className="relative mt-2 grid grid-cols-3 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1"
                    >
                        <div
                            aria-hidden="true"
                            style={{
                                width: 'calc((100% - 0.5rem) / 3)',
                                transform: `translateX(${activePeriodIndex * 100}%)`,
                            }}
                            className={`pointer-events-none absolute bottom-1 left-1 top-1 rounded-lg bg-[#8B0F14] shadow-sm transform-gpu transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                                isExporting ? 'opacity-60' : 'opacity-100'
                            }`}
                        />

                        {EXPORT_PERIOD_OPTIONS.map((option) => {
                            const isSelected = exportPeriod === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    disabled={isExporting}
                                    onClick={() => setExportPeriod(option.value)}
                                    className={`relative z-10 whitespace-nowrap rounded-lg px-2 py-2 text-center text-[11px] font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0F14]/40 disabled:cursor-not-allowed disabled:opacity-50 sm:text-xs ${
                                        isSelected
                                            ? 'text-white'
                                            : 'text-[#525252] hover:text-[#262626]'
                                    }`}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Ringkasan Parameter Audit */}
                <div className="mt-4 space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
                        <span className="text-[#7F8C8D]">Periode Rekap</span>
                        <span className="font-semibold text-[#8B0F14] transition-colors duration-200">
                            {getPeriodLabel()}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
                        <span className="text-[#7F8C8D]">Filter Tabel</span>
                        <span className="max-w-[240px] truncate font-medium text-[#262626]" title={activeFilterSummary}>
                            {activeFilterSummary}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[#7F8C8D]">Catatan Log Siap Cetak</span>
                        <span
                            className={`font-mono font-semibold transition-colors duration-200 ${
                                logsForExport.length === 0 ? 'text-[#D92020]' : 'text-[#262626]'
                            }`}
                        >
                            {formatNumber(logsForExport.length)} log
                        </span>
                    </div>
                </div>

                {/* Pilihan Format Unduhan */}
                <div className="mt-4 space-y-2.5">
                    {/* Opsi Excel .xlsx */}
                    <div className="group flex flex-col gap-3 rounded-xl border border-[#1E8E3E]/25 bg-[#E6F4EA]/40 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1E8E3E]/40 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6F4EA] text-[#1E8E3E] transition-transform duration-200 group-hover:scale-105">
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M9 4v16M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <p className="font-montserrat text-xs font-bold text-[#262626]">
                                    Microsoft Excel (.xlsx)
                                </p>
                                <p className="mt-0.5 text-[11px] leading-4 text-[#525252]">
                                    Format native .xlsx (2 sheet) lengkap dengan DateTime, Log Name, Description, Causer, IP, User Agent, Event & Detail.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={exportExcel}
                            disabled={isExporting}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1E8E3E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#166E2E] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {exportingFormat === 'excel' ? (
                                <>
                                    <LoadingIcon className="h-4 w-4 text-white" />
                                    Memproses...
                                </>
                            ) : (
                                <>
                                    <DownloadIcon />
                                    Excel
                                </>
                            )}
                        </button>
                    </div>

                    {/* Opsi PDF */}
                    <div className="group flex flex-col gap-3 rounded-xl border border-[#8B0F14]/20 bg-[#FCEBEC]/40 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B0F14]/40 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FCEBEC] text-[#8B0F14] transition-transform duration-200 group-hover:scale-105">
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <p className="font-montserrat text-xs font-bold text-[#262626]">
                                    Dokumen PDF (.pdf)
                                </p>
                                <p className="mt-0.5 text-[11px] leading-4 text-[#525252]">
                                    Laporan audit siap cetak A4 Landscape mencakup semua kolom & rincian metadata log.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={exportPDF}
                            disabled={isExporting}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#8B0F14] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {exportingFormat === 'pdf' ? (
                                <>
                                    <LoadingIcon className="h-4 w-4 text-white" />
                                    Memproses...
                                </>
                            ) : (
                                <>
                                    <DownloadIcon />
                                    PDF
                                </>
                            )}
                        </button>
                    </div>

                    {/* Opsi CSV */}
                    <div className="group flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D1D5DB] hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E5E7EB]/70 text-[#262626] transition-transform duration-200 group-hover:scale-105">
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h10M4 18h7" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <p className="font-montserrat text-xs font-bold text-[#262626]">
                                    Data Mentah CSV (.csv)
                                </p>
                                <p className="mt-0.5 text-[11px] leading-4 text-[#525252]">
                                    Seluruh kolom Spatie Activity Log termasuk User Agent, JSON properties, dan detail lengkap.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={exportCSV}
                            disabled={isExporting}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#262626] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#171717] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <DownloadIcon />
                            CSV
                        </button>
                    </div>
                </div>

                <div className="mt-5 flex justify-end border-t border-[#E5E7EB] pt-4">
                    <button
                        type="button"
                        onClick={() => setShowExportModal(false)}
                        disabled={isExporting}
                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-5 py-2.5 text-xs font-semibold text-[#525252] transition duration-200 hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                    >
                        Batal
                    </button>
                </div>
            </AnimatedModal>

            {/* DETAIL MODAL */}
            <AnimatedModal
                isOpen={Boolean(selectedLog)}
                maxWidthClass="max-w-2xl"
                onClose={() => setSelectedLog(null)}
            >
                {selectedLog && (
                    <>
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
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-95"
                            >
                                <CloseIcon />
                            </button>
                        </div>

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

                        <div className="mt-4 rounded-xl border border-[#E5E7EB] p-4">
                            <h3 className="mb-2 font-montserrat text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                Properties (JSON)
                            </h3>

                            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#F9FAFB] p-3 font-mono text-[11px] leading-5 text-[#525252]">
                                {JSON.stringify(selectedLog.properties || {}, null, 2)}
                            </pre>
                        </div>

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