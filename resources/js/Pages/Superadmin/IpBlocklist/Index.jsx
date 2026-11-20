import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import SuperadminLayout from '@/Layouts/SuperadminLayout';
import { PageHeader } from '@/Components/SuperadminUI';

function StatIcon({ type }) {
    const common = {
        className: 'h-5 w-5 sm:h-6 sm:w-6',
        fill: 'none',
        viewBox: '0 0 24 24',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
    };

    if (type === 'shield') {
        return (
            <svg {...common}>
                <path d="M12 3 19 6v5c0 4.5-3 7.5-7 10-4-2.5-7-5.5-7-10V6l7-3Z" />
                <path d="m9 12 2 2 4-4" />
            </svg>
        );
    }

    if (type === 'zap') {
        return (
            <svg {...common}>
                <path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z" />
            </svg>
        );
    }

    return (
        <svg {...common}>
            <path d="M12 3v18M3 12h18" />
            <circle cx="12" cy="12" r="9" />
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
        red: {
            value: 'text-[#D92020]',
            iconBg: 'bg-[#FCEBEC]',
            iconText: 'text-[#D92020]',
        },
        neutral: {
            value: 'text-[#262626]',
            iconBg: 'bg-[#F3F4F6]',
            iconText: 'text-[#525252]',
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
                    <StatIcon type={icon} />
                </div>
            </div>
            <p className="mt-3 border-t border-[#E5E7EB] pt-3 text-[11px] text-[#7F8C8D] sm:mt-4 sm:text-xs">
                {detail}
            </p>
        </div>
    );
}

function CustomSelect({ options, value, onChange, placeholder }) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, []);

    return (
        <div className="relative mt-1.5 w-full" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`flex min-h-[40px] w-full items-center justify-between rounded-lg border bg-white px-3.5 py-2.5 text-xs transition-colors duration-150 focus:outline-none ${
                    isOpen
                        ? 'border-[#8B0F14] ring-1 ring-[#8B0F14]'
                        : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
                } ${value ? 'font-medium text-[#262626]' : 'text-[#9CA3AF]'}`}
            >
                <span className="truncate text-left leading-normal">{value || placeholder}</span>
                <svg
                    className={`ml-2 h-4 w-4 shrink-0 text-[#7F8C8D] transition-transform duration-200 ease-out ${
                        isOpen ? 'rotate-180 text-[#8B0F14]' : 'rotate-0'
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            <div
                className={`absolute left-0 right-0 z-[60] mt-1.5 max-h-52 origin-top overflow-y-auto overscroll-contain rounded-xl border border-[#E5E7EB] bg-white py-1.5 shadow-xl transition-all duration-200 ease-out ${
                    isOpen
                        ? 'pointer-events-auto translate-y-0 scale-y-100 opacity-100'
                        : 'pointer-events-none -translate-y-2 scale-y-95 opacity-0'
                }`}
            >
                {options.length > 0 ? (
                    options.map((option) => (
                        <button
                            key={option}
                            type="button"
                            onClick={() => {
                                onChange(option);
                                setIsOpen(false);
                            }}
                            className={`flex min-h-[40px] w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors duration-100 hover:bg-[#FCEBEC] hover:text-[#8B0F14] active:bg-[#FCEBEC] ${
                                value === option
                                    ? 'bg-[#FCEBEC]/70 font-semibold text-[#8B0F14]'
                                    : 'text-[#262626]'
                            }`}
                        >
                            <span className="pr-2 leading-relaxed">{option}</span>
                            {value === option && (
                                <svg
                                    className="h-4 w-4 shrink-0 text-[#8B0F14]"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2.5}
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                            )}
                        </button>
                    ))
                ) : (
                    <div className="px-3.5 py-3 text-xs text-[#7F8C8D]">
                        Belum ada pilihan alasan.
                    </div>
                )}
            </div>
        </div>
    );
}

export default function IPBlocklistIndex({
    blockedIps,
    reasonOptions = [],
}) {
    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState('Semua');
    const [showModal, setShowModal] = useState(false);
    const [selectedUnblockIP, setSelectedUnblockIP] = useState(null);
    const [isCustomReason, setIsCustomReason] = useState(false);
    const [mounted, setMounted] = useState(false);

    const { flash } = usePage().props;
    const [toast, setToast] = useState(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        const message = flash?.error || flash?.success;

        if (!message) return;

        setToast({
            id: Date.now(),
            type: flash?.error ? 'error' : 'success',
            message,
        });
    }, [flash?.error, flash?.success]);

    useEffect(() => {
        if (!toast || toast.type === 'loading') return;

        const timer = window.setTimeout(() => {
            setToast(null);
        }, 4500);

        return () => window.clearTimeout(timer);
    }, [toast]);

    const availableReasons = reasonOptions;

    const { data, setData, post, processing, reset, errors } = useForm({
        ip_address: '',
        reason: '',
    });

    const safeBlockedIps = blockedIps && Array.isArray(blockedIps.data)
        ? blockedIps.data
        : [];

    const filteredIPs = safeBlockedIps.filter((item) => {
        const keyword = search.trim().toLowerCase();

        const matchesSearch =
            item.ip_address.toLowerCase().includes(keyword) ||
            (item.reason && item.reason.toLowerCase().includes(keyword));

        const sourceLabel = item.source === 'automatic' ? 'Otomatis' : 'Manual';
        const matchesFilter = activeFilter === 'Semua' || sourceLabel === activeFilter;

        return matchesSearch && matchesFilter;
    });

    const automaticCount = safeBlockedIps.filter(
        (item) => item.source === 'automatic'
    ).length;

    const manualCount = safeBlockedIps.filter(
        (item) => item.source === 'manual'
    ).length;

    const closeModal = () => {
        setShowModal(false);
        setIsCustomReason(false);
        reset();
    };

    const handleSelectReason = (selectedOption) => {
        if (selectedOption === 'Lainnya...') {
            setIsCustomReason(true);
            setData('reason', '');
        } else {
            setIsCustomReason(false);
            setData('reason', selectedOption);
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        setToast({
            id: Date.now(),
            type: 'loading',
            message: `Sedang memblokir alamat IP ${data.ip_address}...`,
        });

        post(route('superadmin.ip-blocklist.store'), {
            preserveScroll: true,
            onSuccess: () => {
                closeModal();
            },
            onError: () => {
                setToast({
                    id: Date.now(),
                    type: 'error',
                    message: 'Gagal memblokir IP. Periksa kembali format IP dan alasan pemblokiran.',
                });
            },
        });
    };

    const confirmUnblockIP = () => {
        if (!selectedUnblockIP) return;

        setToast({
            id: Date.now(),
            type: 'loading',
            message: `Sedang membuka blokir IP ${selectedUnblockIP.ip_address}...`,
        });

        router.delete(
            route('superadmin.ip-blocklist.destroy', selectedUnblockIP.id),
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedUnblockIP(null);
                },
                onError: () => {
                    setToast({
                        id: Date.now(),
                        type: 'error',
                        message: 'Permintaan gagal diproses. Periksa kembali koneksi Anda.',
                    });
                },
            }
        );
    };

    return (
        <SuperadminLayout>
            <Head title="IP Blocklist - SIVALDEN" />

            {/* TOAST ALERT */}
            {mounted && toast && createPortal(
                <>
                    <style>{`
                        @keyframes sivalden-toast-progress {
                            from { width: 100%; }
                            to { width: 0%; }
                        }
                        @keyframes sivalden-toast-loading {
                            from { transform: translateX(-110%); }
                            to { transform: translateX(280%); }
                        }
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
                            <div className={`shrink-0 ${
                                toast.type === 'error'
                                    ? 'text-[#D92020]'
                                    : toast.type === 'loading'
                                        ? 'text-[#8B0F14]'
                                        : 'text-[#1E8E3E]'
                            }`}>
                                {toast.type === 'loading' ? (
                                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <circle className="opacity-25" cx="12" cy="12" r="9" strokeWidth="3" />
                                        <path className="opacity-75" strokeLinecap="round" strokeWidth="3" d="M21 12a9 9 0 00-9-9" />
                                    </svg>
                                ) : toast.type === 'error' ? (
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
                                onClick={() => setToast(null)}
                                aria-label="Tutup notifikasi"
                                className="shrink-0 rounded p-1 text-[#9CA3AF] transition hover:bg-[#F3F4F6] hover:text-[#262626]"
                            >
                                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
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
                                    style={{ animation: 'sivalden-toast-progress 4500ms linear forwards' }}
                                />
                            )}
                        </div>
                    </div>
                </>,
                document.body
            )}

            <div className="w-full min-w-0">
                <PageHeader
                    title="IP Blocklist"
                    description="Kelola alamat IP yang diblokir untuk membantu melindungi sistem dari akses mencurigakan."
                />

                {/* Summary cards */}
                <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                    <StatCard
                        label="Total IP Diblokir"
                        value={(blockedIps?.total ?? safeBlockedIps.length).toLocaleString('id-ID')}
                        detail="Alamat IP dalam daftar blokir aktif"
                        icon="shield"
                        tone="maroon"
                    />
                    <StatCard
                        label="Blokir Otomatis"
                        value={automaticCount.toLocaleString('id-ID')}
                        detail="Dipicu sistem keamanan"
                        icon="zap"
                        tone="red"
                    />
                    <div className="col-span-2 lg:col-span-1">
                        <StatCard
                            label="Blokir Manual"
                            value={manualCount.toLocaleString('id-ID')}
                            detail="Ditambahkan administrator"
                            icon="manual"
                            tone="neutral"
                        />
                    </div>
                </section>

                {/* Main table panel */}
                <section className="mt-8 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
                    {/* Header Tabel & Search Bar Responsif */}
                    <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                        <div className="min-w-0">
                            <h2 className="font-montserrat text-base font-bold text-[#262626]">
                                Daftar IP yang Diblokir
                            </h2>

                            <p className="mt-0.5 text-xs text-[#7F8C8D]">
                                Pantau alasan, sumber, dan masa berlaku pemblokiran.
                            </p>
                        </div>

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
                                    placeholder="Cari IP atau alasan..."
                                    className="w-full rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] py-2 pl-9 pr-3 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowModal(true)}
                                className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 sm:w-auto"
                            >
                                <svg
                                    className="h-4 w-4"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
                                </svg>
                                Blokir IP
                            </button>
                        </div>
                    </div>

                    {/* Filter */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 sm:px-6">
                        {['Semua', 'Manual', 'Otomatis'].map((filter) => (
                            <button
                                key={filter}
                                type="button"
                                onClick={() => setActiveFilter(filter)}
                                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                                    activeFilter === filter
                                        ? 'bg-[#8B0F14] text-white shadow-sm'
                                        : 'border border-[#E5E7EB] bg-white text-[#525252] hover:bg-[#F5F5F5]'
                                }`}
                            >
                                {filter}
                            </button>
                        ))}

                        <span className="ml-auto text-xs text-[#7F8C8D]">
                            <strong className="text-[#262626]">{filteredIPs.length}</strong> data
                        </span>
                    </div>

                    {/* MOBILE IP CARDS */}
                    <div className="divide-y divide-[#E5E7EB] md:hidden">
                        {filteredIPs.length > 0 ? (
                            filteredIPs.map((item) => {
                                const sourceLabel = item.source === 'automatic' ? 'Otomatis' : 'Manual';

                                return (
                                    <article key={item.id} className="group space-y-3 p-4 transition-colors duration-200 hover:bg-[#FCEBEC]/20">
                                        <div className="flex min-w-0 items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FCEBEC] text-[#8B0F14]">
                                                    <svg
                                                        className="h-4 w-4"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                        strokeWidth={1.8}
                                                    >
                                                        <circle cx="12" cy="12" r="9" />
                                                        <path strokeLinecap="round" d="m5.6 5.6 12.8 12.8M18.4 5.6 5.6 18.4" />
                                                    </svg>
                                                </span>

                                                <span className="break-all font-mono text-xs font-semibold text-[#262626]">
                                                    {item.ip_address}
                                                </span>
                                            </div>

                                            <span
                                                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                                    item.source === 'automatic'
                                                        ? 'bg-[#FCEBEC] text-[#D92020]'
                                                        : 'bg-[#F3F4F6] text-[#525252]'
                                                }`}
                                            >
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${
                                                        item.source === 'automatic' ? 'bg-[#D92020]' : 'bg-[#737373]'
                                                    }`}
                                                />
                                                {sourceLabel}
                                            </span>
                                        </div>

                                        <p className="break-words text-xs text-[#525252]">
                                            <span className="font-semibold text-[#7F8C8D]">Alasan: </span>
                                            {item.reason || '-'}
                                        </p>

                                        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F9FAFB] p-3 text-xs">
                                            <div className="min-w-0">
                                                <dt className="text-[10px] text-[#7F8C8D]">Waktu Diblokir</dt>
                                                <dd className="mt-1 font-mono text-[10px] text-[#525252]">
                                                    {new Date(item.created_at).toLocaleString('id-ID')}
                                                </dd>
                                            </div>

                                            <div className="min-w-0">
                                                <dt className="text-[10px] text-[#7F8C8D]">Kedaluwarsa</dt>
                                                <dd className="mt-1 font-mono text-[10px] text-[#525252]">
                                                    {item.expires_at ? (
                                                        new Date(item.expires_at).toLocaleString('id-ID')
                                                    ) : (
                                                        <span className="font-semibold text-[#8B0F14]">Permanen</span>
                                                    )}
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="flex justify-end pt-1">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedUnblockIP(item)}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D92020]/30 px-3 py-1.5 text-[11px] font-semibold text-[#D92020] transition hover:bg-[#FCEBEC]"
                                            >
                                                Buka blokir
                                            </button>
                                        </div>
                                    </article>
                                );
                            })
                        ) : (
                            <div className="px-4 py-10 text-center">
                                <p className="text-sm font-semibold text-[#262626]">Tidak ada IP ditemukan</p>
                                <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau filter pencarian.</p>
                            </div>
                        )}
                    </div>

                    {/* Desktop/tablet table */}
                    <div className="hidden max-w-full overflow-x-auto overscroll-x-contain md:block">
                        <table className="w-full min-w-[850px] border-collapse text-left text-xs">
                            <thead className="bg-[#F9FAFB] font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                <tr>
                                    <th className="px-6 py-3.5">Alamat IP</th>
                                    <th className="px-6 py-3.5">Alasan Pemblokiran</th>
                                    <th className="px-6 py-3.5">Sumber</th>
                                    <th className="px-6 py-3.5">Waktu Diblokir</th>
                                    <th className="px-6 py-3.5">Kedaluwarsa</th>
                                    <th className="px-6 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#E5E7EB]">
                                {filteredIPs.length > 0 ? (
                                    filteredIPs.map((item) => {
                                        const sourceLabel = item.source === 'automatic' ? 'Otomatis' : 'Manual';

                                        return (
                                            <tr key={item.id} className="transition-colors duration-150 hover:bg-[#FCEBEC]/30">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FCEBEC] text-[#8B0F14]">
                                                            <svg
                                                                className="h-4 w-4"
                                                                fill="none"
                                                                viewBox="0 0 24 24"
                                                                stroke="currentColor"
                                                                strokeWidth={1.8}
                                                            >
                                                                <circle cx="12" cy="12" r="9" />
                                                                <path strokeLinecap="round" d="m5.6 5.6 12.8 12.8M18.4 5.6 5.6 18.4" />
                                                            </svg>
                                                        </span>

                                                        <span className="font-mono text-xs font-semibold text-[#262626]">
                                                            {item.ip_address}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4 text-[#525252]">{item.reason || '-'}</td>

                                                <td className="px-6 py-4">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                                            item.source === 'automatic'
                                                                ? 'bg-[#FCEBEC] text-[#D92020]'
                                                                : 'bg-[#F3F4F6] text-[#525252]'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${
                                                                item.source === 'automatic' ? 'bg-[#D92020]' : 'bg-[#737373]'
                                                            }`}
                                                        />
                                                        {sourceLabel}
                                                    </span>
                                                </td>

                                                <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                    {new Date(item.created_at).toLocaleString('id-ID')}
                                                </td>

                                                <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                    {item.expires_at ? (
                                                        new Date(item.expires_at).toLocaleString('id-ID')
                                                    ) : (
                                                        <span className="font-semibold text-[#8B0F14]">Permanen</span>
                                                    )}
                                                </td>

                                                <td className="px-6 py-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedUnblockIP(item)}
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D92020]/30 px-3 py-1.5 text-[10px] font-semibold text-[#D92020] transition hover:bg-[#FCEBEC]"
                                                    >
                                                        Buka blokir
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center">
                                            <p className="text-sm font-semibold text-[#262626]">Tidak ada IP ditemukan</p>
                                            <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau filter pencarian.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {/* Modal Tambah IP Blokir */}
            {mounted && showModal && createPortal(
                <div
                    className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/40 p-3 backdrop-blur-sm sm:items-center sm:p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) closeModal();
                    }}
                >
                    <div
                        className="my-auto w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                            <div>
                                <h2 className="font-montserrat text-lg font-bold text-[#262626]">
                                    Blokir Alamat IP Manual
                                </h2>
                                <p className="mt-1 text-xs text-[#7F8C8D]">
                                    Tambahkan IP ke daftar blokir untuk mencegah akses ke sistem.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Tutup modal"
                                className="rounded-lg p-1 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                            >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#262626]">
                                    Alamat IP <span className="text-[#D92020]">*</span>
                                </label>

                                <input
                                    type="text"
                                    value={data.ip_address}
                                    onChange={(e) => setData('ip_address', e.target.value)}
                                    placeholder="Contoh: 192.168.1.50"
                                    className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                                />

                                {errors.ip_address && (
                                    <p className="mt-1 text-[11px] text-[#D92020]">{errors.ip_address}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#262626]">
                                    Alasan Pemblokiran <span className="text-[#D92020]">*</span>
                                </label>

                                <CustomSelect
                                    options={availableReasons}
                                    value={isCustomReason ? 'Lainnya...' : data.reason}
                                    onChange={handleSelectReason}
                                    placeholder="Pilih alasan pemblokiran"
                                />

                                {isCustomReason && (
                                    <div className="mt-2">
                                        <input
                                            type="text"
                                            value={data.reason}
                                            onChange={(e) => setData('reason', e.target.value)}
                                            placeholder="Ketik alasan pemblokiran secara manual..."
                                            className="w-full rounded-lg border border-[#E5E7EB] px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                                            autoFocus
                                        />
                                    </div>
                                )}

                                {errors.reason && (
                                    <p className="mt-1 text-[11px] text-[#D92020]">{errors.reason}</p>
                                )}

                                {availableReasons.length === 0 && (
                                    <p className="mt-1 text-xs text-[#7F8C8D]">
                                        Belum ada pilihan alasan. Pastikan data alasan sudah tersedia.
                                    </p>
                                )}
                            </div>

                            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end sm:gap-2.5">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] sm:w-auto"
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    disabled={processing || !data.reason || availableReasons.length === 0}
                                    className="w-full rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan & Blokir'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal Konfirmasi Unblock */}
            {mounted && selectedUnblockIP && createPortal(
                <div
                    className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/40 p-3 backdrop-blur-sm sm:items-center sm:p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) setSelectedUnblockIP(null);
                    }}
                >
                    <div
                        className="my-auto w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start gap-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCEBEC] text-[#D92020]">
                                <StatIcon type="shield" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <h2 className="font-montserrat text-base font-bold text-[#262626]">
                                    Yakin ingin membuka blokir IP?
                                </h2>
                                <p className="mt-1.5 text-xs leading-5 text-[#7F8C8D]">
                                    Alamat IP{' '}
                                    <span className="font-mono font-semibold text-[#262626]">
                                        {selectedUnblockIP.ip_address}
                                    </span>{' '}
                                    akan kembali diizinkan mengakses sistem.
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end sm:gap-2.5">
                            <button
                                type="button"
                                onClick={() => setSelectedUnblockIP(null)}
                                className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] sm:w-auto"
                            >
                                Batal
                            </button>

                            <button
                                type="button"
                                onClick={confirmUnblockIP}
                                className="w-full rounded-lg bg-[#D92020] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#B51A1A] sm:w-auto"
                            >
                                Ya, Cabut Blokir
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </SuperadminLayout>
    );
}