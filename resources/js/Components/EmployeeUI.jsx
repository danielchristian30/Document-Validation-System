import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

const paths = {
    dashboard: (
        <>
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
        </>
    ),
    document: (
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8" />
    ),
    upload: (
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
    ),
    shield: (
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zM9 12l2 2 4-4" />
    ),
    check: (
        <path d="m5 12 4 4L19 6" />
    ),
    alert: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5m0 3h.01" />
        </>
    ),
    clock: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </>
    ),
    building: (
        <>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 21V9h6v12M7 7h.01M17 7h.01M7 13h.01M17 13h.01" />
        </>
    ),
    search: (
        <>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
        </>
    ),
    plus: (
        <path d="M12 5v14M5 12h14" />
    ),
    x: (
        <path d="m18 6-12 12M6 6l12 12" />
    ),
    copy: (
        <>
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </>
    ),
    eye: (
        <>
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
        </>
    ),
    key: (
        <path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4" />
    ),
    external: (
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />
    ),
};

export function Icon({ name, size = 18, className = '' }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            {paths[name] || paths.document}
        </svg>
    );
}

export function PageHeader({ title, description, action, eyebrow = 'Ruang Kerja Pegawai' }) {
    return (
        <div className="mb-6 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#8B0F14]">
                    {eyebrow}
                </p>
                <h1 className="break-words font-montserrat text-2xl font-extrabold text-[#262626] sm:text-3xl">
                    {title}
                </h1>
                {description && (
                    <p className="mt-2 max-w-3xl text-xs leading-5 text-[#7F8C8D] sm:text-sm sm:leading-6">
                        {description}
                    </p>
                )}
            </div>
            {action && (
                <div className="w-full shrink-0 sm:w-auto">
                    {action}
                </div>
            )}
        </div>
    );
}

export function PanelHeader({ title, subtitle, action }) {
    return (
        <div className="flex flex-col gap-2 border-b border-[#E5E7EB] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
                <h3 className="font-montserrat text-base font-bold text-[#262626]">{title}</h3>
                {subtitle && <p className="mt-0.5 text-xs text-[#7F8C8D]">{subtitle}</p>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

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
    amber: {
        value: 'text-[#A66A00]',
        iconBg: 'bg-[#FFF4D6]',
        iconText: 'text-[#A66A00]',
    },
    red: {
        value: 'text-[#D92020]',
        iconBg: 'bg-[#FCEBEC]',
        iconText: 'text-[#D92020]',
    },
};

export function StatCard({ label, value, detail, icon = 'document', tone = 'maroon' }) {
    const toneStyle = tones[tone] || tones.maroon;

    return (
        <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-6">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">{label}</p>
                    <h3 className={`mt-2 font-montserrat text-2xl font-extrabold sm:text-3xl ${toneStyle.value}`}>
                        {value}
                    </h3>
                </div>
                <div
                    className={`shrink-0 rounded-xl p-2.5 transition-transform duration-200 group-hover:scale-110 sm:p-3 ${toneStyle.iconBg} ${toneStyle.iconText}`}
                >
                    <Icon name={icon} className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
            </div>
            {detail && (
                <p className="mt-3 border-t border-[#E5E7EB] pt-3 text-[11px] text-[#7F8C8D] sm:mt-4 sm:text-xs">
                    {detail}
                </p>
            )}
        </div>
    );
}

const statusStyles = {
    Valid: 'bg-[#E6F4EA] text-[#1E8E3E]',
    Terverifikasi: 'bg-[#E6F4EA] text-[#1E8E3E]',
    'Siap Diproses': 'bg-[#FFF4D6] text-[#A66A00]',
    'Menunggu Berkas': 'bg-[#F5F5F5] text-[#525252]',
    Gagal: 'bg-[#FCEBEC] text-[#D92020]',
    Dicabut: 'bg-[#FCEBEC] text-[#D92020]',
};

export function StatusBadge({ status }) {
    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                statusStyles[status] || 'bg-[#F5F5F5] text-[#525252]'
            }`}
        >
            {status}
        </span>
    );
}

export function SearchField({ value, onChange, placeholder = 'Cari data...' }) {
    return (
        <label className="relative block min-w-0">
            <span className="sr-only">Cari</span>
            <Icon
                name="search"
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7F8C8D]"
            />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-[8px] border border-[#E5E7EB] bg-[#F5F5F5] py-2 pl-9 pr-3 text-xs text-[#262626] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#8B0F14] focus:bg-white focus:ring-1 focus:ring-[#8B0F14]"
            />
        </label>
    );
}

export function FilterTabs({ value, onChange, options = [] }) {
    const activeColors = {
        all: 'bg-[#8B0F14] text-white shadow-sm',
        valid: 'bg-[#1E8E3E] text-white shadow-sm',
        failed: 'bg-[#D92020] text-white shadow-sm',
    };

    return (
        <div className="flex flex-wrap gap-2">
            {options.map((opt) => {
                const isActive = value === opt.value;
                const activeClass = activeColors[opt.tone || opt.value] || 'bg-[#8B0F14] text-white shadow-sm';

                return (
                    <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChange(opt.value)}
                        className={`flex items-center justify-center gap-2 rounded-[8px] px-3 py-2 text-xs font-bold transition min-[480px]:px-4 ${
                            isActive
                                ? activeClass
                                : 'bg-[#F5F5F5] text-[#7F8C8D] hover:bg-[#E5E7EB] hover:text-[#262626]'
                        }`}
                    >
                        <span>{opt.label}</span>
                        {opt.count !== undefined && (
                            <span
                                className={`rounded-full px-2 py-0.5 text-[10px] ${
                                    isActive ? 'bg-white/20 text-white' : 'bg-[#E5E7EB] text-[#262626]'
                                }`}
                            >
                                {opt.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

export function EmptyState({
    title = 'Data tidak ditemukan',
    description = 'Coba ubah kata kunci atau filter yang digunakan.',
}) {
    return (
        <div className="px-4 py-12 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F5F5] text-[#9CA3AF]">
                <Icon name="document" size={19} />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#262626]">{title}</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[#7F8C8D]">{description}</p>
        </div>
    );
}

export function ToastPortal({ mounted, toast, onClose, duration = 4500 }) {
    if (!mounted || !toast) return null;

    return createPortal(
        <>
            <style>{`
                @keyframes sivalden-toast-progress { from { width: 100%; } to { width: 0%; } }
                @keyframes sivalden-toast-loading { from { transform: translateX(-110%); } to { transform: translateX(280%); } }
            `}</style>
            <div
                key={toast.id}
                role={toast.type === 'error' ? 'alert' : 'status'}
                aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
                className={`fixed left-1/2 top-4 z-[10000] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 overflow-hidden rounded-lg border border-[#E5E7EB] border-l-4 bg-white shadow-md ${
                    toast.type === 'error'
                        ? 'border-l-[#D92020]'
                        : toast.type === 'loading'
                          ? 'border-l-[#8B0F14]'
                          : 'border-l-[#1E8E3E]'
                }`}
            >
                <div className="flex items-center gap-2.5 px-3.5 py-3">
                    <div
                        className={`shrink-0 ${
                            toast.type === 'error'
                                ? 'text-[#D92020]'
                                : toast.type === 'loading'
                                  ? 'text-[#8B0F14]'
                                  : 'text-[#1E8E3E]'
                        }`}
                    >
                        {toast.type === 'loading' ? (
                            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <circle className="opacity-25" cx="12" cy="12" r="9" strokeWidth="3" />
                                <path className="opacity-75" strokeLinecap="round" strokeWidth="3" d="M21 12a9 9 0 00-9-9" />
                            </svg>
                        ) : toast.type === 'error' ? (
                            <Icon name="alert" size={16} />
                        ) : (
                            <Icon name="check" size={16} />
                        )}
                    </div>
                    <div className="min-w-0 flex-1 text-sm leading-snug text-[#262626]">
                        <span className="mr-1.5 font-semibold">
                            {toast.type === 'error'
                                ? 'Gagal.'
                                : toast.type === 'loading'
                                  ? 'Memproses.'
                                  : 'Berhasil.'}
                        </span>
                        <span className="break-words text-[#525252]">{toast.message}</span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup notifikasi"
                        className="shrink-0 rounded p-1 text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#262626]"
                    >
                        <Icon name="x" size={14} />
                    </button>
                </div>
                <div className="h-0.5 w-full overflow-hidden bg-[#F3F4F6]">
                    {toast.type === 'loading' ? (
                        <div
                            className="h-full w-2/5 bg-[#8B0F14]"
                            style={{ animation: 'sivalden-toast-loading 1.2s ease-in-out infinite' }}
                        />
                    ) : (
                        <div
                            className={`h-full ${toast.type === 'error' ? 'bg-[#D92020]' : 'bg-[#1E8E3E]'}`}
                            style={{ animation: `sivalden-toast-progress ${duration}ms linear forwards` }}
                        />
                    )}
                </div>
            </div>
        </>,
        document.body
    );
}

export function ModalPortal({ mounted, show, onClose, maxWidth = 'max-w-lg', children }) {
    useEffect(() => {
        if (!show) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [show, onClose]);

    if (!mounted || !show) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/40 p-2 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                className={`relative my-auto max-h-[calc(100dvh-1rem)] w-full ${maxWidth} overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-2xl transition-all sm:max-h-[calc(100dvh-2rem)] sm:p-6`}
                onClick={(event) => event.stopPropagation()}
            >
                {children}
            </div>
        </div>,
        document.body
    );
}