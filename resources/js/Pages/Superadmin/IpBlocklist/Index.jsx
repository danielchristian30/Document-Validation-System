import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Head, useForm, router } from '@inertiajs/react';
import SuperadminLayout from '@/Layouts/SuperadminLayout';

const HARDCODED_REASON_OPTIONS = [
    'Percobaan Masuk Gagal Berkali-kali (Brute Force)',
    'Aktivitas Trafik Berlebihan (DDoS / Flooding)',
    'Percobaan Akses Area Terlarang (Unauthorized Access)',
    'Pengiriman Kode/Perintah Berbahaya (Injection / XSS)',
    'Akses dari Jaringan Anonim/Berisiko (Proxy / VPN Mencurigakan)',
    'Penggunaan Bot atau Alat Otomatis (Web Scraping / Automation)',
    'Pemindaian Celah Keamanan (Port / Vulnerability Scanning)',
    'Pengiriman Pesan/Data Massal (Spamming)',
    'Reputasi IP Buruk (Global Cyber Threat List)',
    'Pemblokiran Manual oleh Pengelola Sistem (Kebijakan Internal)',
];

function StatIcon({ type }) {
    const common = {
        className: 'h-5 w-5',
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

    if (type === 'clock') {
        return (
            <svg {...common}>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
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

// Komponen Custom Dropdown dengan Animasi Meluncur Turun (Slide-Down) & Mobile Friendly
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
        <div className="relative mt-1 w-full" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-lg border bg-white px-3.5 py-2.5 text-xs transition-colors duration-150 focus:outline-none ${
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

            {/* Menu Options dengan animasi Slide Down murni tanpa delay */}
            <div
                className={`absolute left-0 right-0 z-[60] mt-1.5 max-h-52 overflow-y-auto overscroll-contain rounded-xl border border-[#E5E7EB] bg-white py-1.5 shadow-xl origin-top transition-all duration-200 ease-out ${
                    isOpen
                        ? 'opacity-100 translate-y-0 scale-y-100 pointer-events-auto'
                        : 'opacity-0 -translate-y-2 scale-y-95 pointer-events-none'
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

    // State untuk mendeteksi apakah Superadmin memilih opsi "Lainnya (Ketik Manual)"
    const [isCustomReason, setIsCustomReason] = useState(false);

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
            setData('reason', ''); // Kosongkan agar siap diketik manual
        } else {
            setIsCustomReason(false);
            setData('reason', selectedOption);
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        post(route('superadmin.ip-blocklist.store'), {
            preserveScroll: true,
            onSuccess: () => {
                closeModal();
            },
        });
    };

    const confirmUnblockIP = () => {
        if (!selectedUnblockIP) return;

        router.delete(
            route('superadmin.ip-blocklist.destroy', selectedUnblockIP.id),
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedUnblockIP(null);
                },
            }
        );
    };

    return (
        <SuperadminLayout>
            <Head title="IP Blocklist" />

            <div className="w-full min-w-0 space-y-5 sm:space-y-7">

                {/* Page heading */}
                <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="mt-1 font-montserrat text-2xl font-extrabold text-[#262626] sm:text-3xl">
                            IP Blocklist
                        </h1>

                        <p className="mt-1 max-w-2xl text-sm leading-6 text-[#7F8C8D]">
                            Kelola alamat IP yang diblokir untuk membantu melindungi sistem dari akses mencurigakan.
                        </p>
                    </div>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                    <div className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-5">
                        <div className="flex items-start justify-between">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                Total IP Diblokir
                            </p>

                            <span className="rounded-xl bg-[#FCEBEC] p-2.5 text-[#8B0F14] transition-transform duration-200 group-hover:scale-110">
                                <StatIcon type="shield" />
                            </span>
                        </div>

                        <p className="mt-2 font-montserrat text-2xl font-extrabold text-[#262626] sm:mt-3 sm:text-3xl">
                            {blockedIps?.total ?? safeBlockedIps.length}
                        </p>

                        <p className="mt-1 text-xs text-[#7F8C8D]">
                            Alamat IP dalam daftar blokir aktif
                        </p>
                    </div>

                    <div className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-5">
                        <div className="flex items-start justify-between">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                Blokir Otomatis
                            </p>

                            <span className="rounded-xl bg-[#FCEBEC] p-2.5 text-[#8B0F14] transition-transform duration-200 group-hover:scale-110">
                                <StatIcon type="zap" />
                            </span>
                        </div>

                        <p className="mt-2 font-montserrat text-2xl font-extrabold text-[#D92020] sm:mt-3 sm:text-3xl">
                            {automaticCount}
                        </p>

                        <p className="mt-1 text-xs text-[#7F8C8D]">
                            Dipicu sistem keamanan
                        </p>
                    </div>

                    <div className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-5 col-span-2 xl:col-span-1">
                        <div className="flex items-start justify-between">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                Blokir Manual
                            </p>

                            <span className="rounded-xl bg-[#F3F4F6] p-2.5 text-[#626262] transition-transform duration-200 group-hover:scale-110">
                                <StatIcon type="manual" />
                            </span>
                        </div>

                        <p className="mt-2 font-montserrat text-2xl font-extrabold text-[#262626] sm:mt-3 sm:text-3xl">
                            {manualCount}
                        </p>

                        <p className="mt-1 text-xs text-[#7F8C8D]">
                            Ditambahkan administrator
                        </p>
                    </div>
                </div>

                {/* Main table panel */}
                <section className="rounded-xl border border-[#E5E7EB] bg-white shadow-sm">

                    {/* Header Tabel & Search Bar Responsif */}
                    <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                        <div className="min-w-0">
                            <h2 className="font-montserrat text-base font-bold text-[#262626]">
                                Daftar IP yang Diblokir
                            </h2>

                            <p className="mt-1 text-xs text-[#7F8C8D]">
                                Pantau alasan, sumber, dan masa berlaku pemblokiran.
                            </p>
                        </div>

                        {/* Search bar */}
                        <div className="relative w-full min-w-0 lg:flex-1 lg:max-w-md">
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
                                className="w-full rounded-lg border border-[#E5E7EB] bg-white py-2.5 pl-9 pr-3 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                            />
                        </div>

                        {/* Button Blokir IP */}
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] focus:outline-none focus:ring-2 focus:ring-[#8B0F14] focus:ring-offset-2 lg:w-auto"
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

                    {/* Filter */}
                    <div className="flex flex-wrap items-center gap-2 px-4 pt-3 sm:px-6 sm:pt-4">
                        {['Semua', 'Manual', 'Otomatis'].map((filter) => (
                            <button
                                key={filter}
                                type="button"
                                onClick={() => setActiveFilter(filter)}
                                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                    activeFilter === filter
                                        ? 'bg-[#8B0F14] text-white shadow-sm'
                                        : 'border border-[#E5E7EB] bg-white text-[#626262] hover:bg-[#F9FAFB]'
                                }`}
                            >
                                {filter}
                            </button>
                        ))}

                        <span className="ml-auto text-xs text-[#7F8C8D]">
                            {filteredIPs.length} data
                        </span>
                    </div>

                    {/* MOBILE IP CARDS */}
                    <div className="divide-y divide-[#E5E7EB] md:hidden">
                        {filteredIPs.length > 0 ? (
                            filteredIPs.map((item) => {
                                const sourceLabel = item.source === 'automatic'
                                    ? 'Otomatis'
                                    : 'Manual';

                                return (
                                    <article key={item.id} className="space-y-3 p-4">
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

                                                <span className="font-mono text-xs font-semibold text-[#262626] break-all">
                                                    {item.ip_address}
                                                </span>
                                            </div>

                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold shrink-0 ${
                                                item.source === 'automatic'
                                                    ? 'bg-[#FCEBEC] text-[#8B0F14]'
                                                    : 'bg-[#F3F4F6] text-[#525252]'
                                            }`}>
                                                <span className={`h-1.5 w-1.5 rounded-full ${
                                                    item.source === 'automatic'
                                                        ? 'bg-[#D92020]'
                                                        : 'bg-[#737373]'
                                                }`} />

                                                {sourceLabel}
                                            </span>
                                        </div>

                                        <p className="text-xs text-[#626262] break-words">
                                            <span className="font-semibold text-[#7F8C8D]">
                                                Alasan:{' '}
                                            </span>
                                            {item.reason || '-'}
                                        </p>

                                        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F9FAFB] p-3 text-xs">
                                            <div className="min-w-0">
                                                <dt className="text-[10px] text-[#7F8C8D]">
                                                    Waktu Diblokir
                                                </dt>

                                                <dd className="mt-1 font-mono text-[11px] text-[#626262]">
                                                    {new Date(item.created_at).toLocaleString('id-ID')}
                                                </dd>
                                            </div>

                                            <div className="min-w-0">
                                                <dt className="text-[10px] text-[#7F8C8D]">
                                                    Kedaluwarsa
                                                </dt>

                                                <dd className="mt-1 font-mono text-[11px] text-[#626262]">
                                                    {item.expires_at
                                                        ? new Date(item.expires_at).toLocaleString('id-ID')
                                                        : <span className="font-medium text-[#8B0F14]">Permanen</span>
                                                    }
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="flex justify-end pt-1">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedUnblockIP(item)}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2C9CB] px-3 py-1.5 text-[11px] font-semibold text-[#8B0F14] transition hover:bg-[#FCEBEC]"
                                            >
                                                Buka blokir
                                            </button>
                                        </div>
                                    </article>
                                );
                            })
                        ) : (
                            <div className="px-4 py-10 text-center">
                                <p className="text-sm font-semibold text-[#262626]">
                                    Tidak ada IP ditemukan
                                </p>

                                <p className="mt-1 text-xs text-[#7F8C8D]">
                                    Coba ubah kata kunci atau filter pencarian.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Desktop/tablet table */}
                    <div className="mt-4 hidden max-w-full overflow-x-auto overscroll-x-contain md:block">
                        <table className="w-full min-w-[850px] border-collapse text-left">
                            <thead>
                                <tr className="border-y border-[#E5E7EB] bg-[#F9FAFB]">
                                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wide text-[#7F8C8D]">
                                        Alamat IP
                                    </th>
                                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wide text-[#7F8C8D]">
                                        Alasan Pemblokiran
                                    </th>
                                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wide text-[#7F8C8D]">
                                        Sumber
                                    </th>
                                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wide text-[#7F8C8D]">
                                        Waktu Diblokir
                                    </th>
                                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wide text-[#7F8C8D]">
                                        Kedaluwarsa
                                    </th>
                                    <th className="px-6 py-3.5 text-right text-[11px] font-bold uppercase tracking-wide text-[#7F8C8D]">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#E5E7EB]">
                                {filteredIPs.length > 0 ? (
                                    filteredIPs.map((item) => {
                                        const sourceLabel = item.source === 'automatic'
                                            ? 'Otomatis'
                                            : 'Manual';

                                        return (
                                            <tr key={item.id} className="transition hover:bg-[#FCFCFC]">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FCEBEC] text-[#8B0F14]">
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

                                                <td className="px-6 py-4 text-xs text-[#626262]">
                                                    {item.reason || '-'}
                                                </td>

                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                                        item.source === 'automatic'
                                                            ? 'bg-[#FCEBEC] text-[#8B0F14]'
                                                            : 'bg-[#F3F4F6] text-[#525252]'
                                                    }`}>
                                                        <span className={`h-1.5 w-1.5 rounded-full ${
                                                            item.source === 'automatic'
                                                                ? 'bg-[#D92020]'
                                                                : 'bg-[#737373]'
                                                        }`} />

                                                        {sourceLabel}
                                                    </span>
                                                </td>

                                                <td className="px-6 py-4 text-xs text-[#626262]">
                                                    {new Date(item.created_at).toLocaleString('id-ID')}
                                                </td>

                                                <td className="px-6 py-4 text-xs text-[#626262]">
                                                    {item.expires_at
                                                        ? new Date(item.expires_at).toLocaleString('id-ID')
                                                        : <span className="font-medium text-[#8B0F14]">Permanen</span>
                                                    }
                                                </td>

                                                <td className="px-6 py-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedUnblockIP(item)}
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2C9CB] px-3 py-2 text-[11px] font-semibold text-[#8B0F14] transition hover:bg-[#FCEBEC]"
                                                    >
                                                        Buka blokir
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-14 text-center">
                                            <p className="text-sm font-semibold text-[#262626]">
                                                Tidak ada IP ditemukan
                                            </p>

                                            <p className="mt-1 text-xs text-[#7F8C8D]">
                                                Coba ubah kata kunci atau filter pencarian.
                                            </p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {/* Modal Tambah IP Blokir */}
            {showModal && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                        <h2 className="text-lg font-bold text-[#262626]">
                            Blokir Alamat IP Manual
                        </h2>

                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#262626]">
                                    Alamat IP
                                </label>

                                <input
                                    type="text"
                                    value={data.ip_address}
                                    onChange={(e) => setData('ip_address', e.target.value)}
                                    placeholder="Contoh: 192.168.1.50"
                                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3.5 py-2.5 text-xs text-[#262626] focus:border-[#8B0F14] focus:ring-[#8B0F14]"
                                />

                                {errors.ip_address && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.ip_address}
                                    </p>
                                )}
                            </div>

                            {/* Dropdown Custom dengan Pilihan "Lainnya (Ketik Manual)" */}
                            <div>
                                <label className="block text-xs font-semibold text-[#262626]">
                                    Alasan Pemblokiran
                                </label>

                                <CustomSelect
                                    options={availableReasons}
                                    value={isCustomReason ? 'Lainnya...' : data.reason}
                                    onChange={handleSelectReason}
                                    placeholder="Pilih alasan pemblokiran"
                                />

                                {/* Input Text tambahan yang muncul otomatis jika memilih Lainnya */}
                                {isCustomReason && (
                                    <div className="mt-2">
                                        <input
                                            type="text"
                                            value={data.reason}
                                            onChange={(e) => setData('reason', e.target.value)}
                                            placeholder="Ketik alasan pemblokiran secara manual..."
                                            className="w-full rounded-lg border border-[#E5E7EB] px-3.5 py-2.5 text-xs text-[#262626] focus:border-[#8B0F14] focus:ring-[#8B0F14]"
                                            autoFocus
                                        />
                                    </div>
                                )}

                                {errors.reason && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.reason}
                                    </p>
                                )}

                                {availableReasons.length === 0 && (
                                    <p className="mt-1 text-xs text-[#7F8C8D]">
                                        Belum ada pilihan alasan. Pastikan data alasan sudah tersedia.
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded-lg border border-[#E5E7EB] px-4 py-2 text-xs font-semibold text-[#626262]"
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    disabled={processing || !data.reason || availableReasons.length === 0}
                                    className="rounded-lg bg-[#8B0F14] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6B0A0F] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Simpan & Blokir
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal Konfirmasi Unblock */}
            {selectedUnblockIP && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                        <h2 className="text-lg font-bold text-[#262626]">
                            Yakin ingin membuka blokir IP?
                        </h2>

                        <p className="mt-1 text-xs text-[#7F8C8D]">
                            Alamat IP{' '}
                            <span className="font-mono font-semibold text-[#262626]">
                                {selectedUnblockIP.ip_address}
                            </span>{' '}
                            akan kembali diizinkan mengakses sistem.
                        </p>

                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setSelectedUnblockIP(null)}
                                className="rounded-lg border border-[#E5E7EB] px-4 py-2 text-xs font-semibold text-[#626262]"
                            >
                                Batal
                            </button>

                            <button
                                type="button"
                                onClick={confirmUnblockIP}
                                className="rounded-lg bg-[#D92020] px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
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