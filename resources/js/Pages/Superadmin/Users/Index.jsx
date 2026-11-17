import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, usePage } from '@inertiajs/react';
import SuperadminLayout from '@/Layouts/SuperadminLayout';
import { PageHeader } from '@/Components/SuperadminUI';
import CreateEditModal from './CreateEdit';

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

    if (type === 'users') {
        return (
            <svg {...common}>
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        );
    }

    if (type === 'admin') {
        return (
            <svg {...common}>
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
        );
    }

    return (
        <svg {...common}>
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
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

export default function UsersIndex({
    users = [],
    rolesList = [],
    bidangList = [],
}) {
    const [activeTab, setActiveTab] = useState('active');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeDropdown, setActiveDropdown] = useState(null);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });

    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const [selectedUser, setSelectedUser] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showFormModal, setShowFormModal] = useState(false);
    const [mounted, setMounted] = useState(false);

    const { flash, auth } = usePage().props;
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

    const safeUsers = Array.isArray(users) ? users : [];
    const activeUsers = safeUsers.filter((u) => u.is_active === 1 || u.is_active === true);
    const inactiveUsers = safeUsers.filter((u) => u.is_active === 0 || u.is_active === false);

    const totalUsersCount = safeUsers.length;
    const adminCount = safeUsers.filter((u) => u.role?.toLowerCase() === 'admin').length;
    const employeeCount = safeUsers.filter((u) => u.role?.toLowerCase() === 'employee').length;

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery]);

    useEffect(() => {
        const handleScroll = () => setActiveDropdown(null);
        window.addEventListener('scroll', handleScroll, true);
        return () => window.removeEventListener('scroll', handleScroll, true);
    }, []);

    const toggleDropdown = (id, e) => {
        e.stopPropagation();
        if (activeDropdown === id) {
            setActiveDropdown(null);
        } else {
            const rect = e.currentTarget.getBoundingClientRect();
            setDropdownPos({
                top: Math.min(rect.bottom + 4, Math.max(12, window.innerHeight - 240)),
                left: Math.min(Math.max(16, rect.right - 192), Math.max(16, window.innerWidth - 208)),
            });
            setActiveDropdown(id);
        }
    };

    const closeDropdown = () => setActiveDropdown(null);

    const handleCreateUser = () => {
        setSelectedUser(null);
        setShowFormModal(true);
        closeDropdown();
    };

    const handleEditUser = (user) => {
        setSelectedUser(user);
        setShowFormModal(true);
        closeDropdown();
    };

    const handleViewProfile = (user) => {
        setSelectedUser(user);
        setShowDetailModal(true);
        closeDropdown();
    };

    const handleDeleteClick = (user) => {
        setSelectedUser(user);
        setShowDeleteModal(true);
        closeDropdown();
    };

    const handleConfirmDeactivate = () => {
        if (!selectedUser) return;

        if (String(auth?.user?.id) === String(selectedUser.id)) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Anda tidak dapat menonaktifkan akun sendiri.',
            });
            setShowDeleteModal(false);
            setSelectedUser(null);
            return;
        }

        if (selectedUser.role === 'superadmin') {
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Akun Superadmin tidak bisa dinonaktifkan.',
            });
            setShowDeleteModal(false);
            setSelectedUser(null);
            return;
        }

        setToast({
            id: Date.now(),
            type: 'loading',
            message: selectedUser.is_active
                ? `Sedang menonaktifkan akun ${selectedUser.name}...`
                : `Sedang mengaktifkan kembali akun ${selectedUser.name}...`,
        });

        router.delete(route('superadmin.users.destroy', selectedUser.id), {
            preserveScroll: true,
            onSuccess: () => {
                setShowDeleteModal(false);
                setSelectedUser(null);
            },
            onError: () => {
                setToast({
                    id: Date.now(),
                    type: 'error',
                    message: 'Permintaan gagal diproses. Periksa kembali koneksi dan data pengguna.',
                });
            },
        });
    };

    const currentList = activeTab === 'active' ? activeUsers : inactiveUsers;
    const filteredUsers = currentList.filter(
        (u) =>
            u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
<<<<<<< HEAD
            u.username && u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
=======
            (u.username && u.username.toLowerCase().includes(searchQuery.toLowerCase())) ||
>>>>>>> origin/feature/admin-ui
            u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (u.bidang && u.bidang.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);

    return (
        <div onClick={closeDropdown} className="min-h-full w-full min-w-0">
            <Head title="Manajemen Pengguna - SIVALDEN" />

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

            {/* HEADER PAGE */}
            <PageHeader
                title="Manajemen Pengguna"
                description="Kelola akun Admin dan Pegawai operasional berdasarkan peran dan bidang, pantau hak akses, serta nonaktifkan akun terindikasi diretas."
            />

            {/* STATISTIC CARDS */}
            <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                <StatCard
                    label="Total Pengguna"
                    value={totalUsersCount.toLocaleString('id-ID')}
                    detail="Seluruh akun terdaftar"
                    icon="users"
                    tone="maroon"
                />
                <StatCard
                    label="User Admin"
                    value={adminCount.toLocaleString('id-ID')}
                    detail="Hak akses pengelola bidang"
                    icon="admin"
                    tone="neutral"
                />
                <div className="col-span-2 lg:col-span-1">
                    <StatCard
                        label="User Pegawai"
                        value={employeeCount.toLocaleString('id-ID')}
                        detail="Pengguna operasional bidang"
                        icon="employee"
                        tone="neutral"
                    />
                </div>
            </section>

            {/* CARD MANAJEMEN TABEL */}
            <section className="mt-8 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
                {/* TAB SWITCHER & SEARCH BAR */}
                <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                    <div className="grid min-w-0 grid-cols-2 gap-2 min-[480px]:flex">
                        <button
                            type="button"
                            onClick={() => setActiveTab('active')}
                            className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition min-[480px]:w-auto min-[480px]:px-4 ${
                                activeTab === 'active'
                                    ? 'bg-[#1E8E3E] text-white shadow-sm'
                                    : 'bg-[#F5F5F5] text-[#7F8C8D] hover:bg-[#E5E7EB] hover:text-[#262626]'
                            }`}
                        >
                            <span>Pengguna Aktif</span>
                            <span
                                className={`rounded-full px-2 py-0.5 text-[10px] ${
                                    activeTab === 'active'
                                        ? 'bg-white/20 text-white'
                                        : 'bg-[#E5E7EB] text-[#262626]'
                                }`}
                            >
                                {activeUsers.length}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('inactive')}
                            className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition min-[480px]:w-auto min-[480px]:px-4 ${
                                activeTab === 'inactive'
                                    ? 'bg-[#D92020] text-white shadow-sm'
                                    : 'bg-[#F5F5F5] text-[#7F8C8D] hover:bg-[#E5E7EB] hover:text-[#262626]'
                            }`}
                        >
                            <span>Pengguna Nonaktif</span>
                            <span
                                className={`rounded-full px-2 py-0.5 text-[10px] ${
                                    activeTab === 'inactive'
                                        ? 'bg-white/20 text-white'
                                        : 'bg-[#E5E7EB] text-[#262626]'
                                }`}
                            >
                                {inactiveUsers.length}
                            </span>
                        </button>
                    </div>

                    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                        <div className="relative w-full min-w-0 sm:w-64 lg:w-72">
                            <input
                                type="text"
                                placeholder="Cari nama, email, role, atau bidang..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-lg border border-[#E5E7EB] bg-[#F5F5F5] py-2 pl-9 pr-3 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                            />
                            <svg
                                className="absolute left-3 top-2.5 h-4 w-4 text-[#7F8C8D]"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>

                        <button
                            type="button"
                            onClick={handleCreateUser}
                            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 sm:w-auto"
                        >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Tambah User Baru
                        </button>
                    </div>
                </div>

                {/* MOBILE USER CARDS */}
                <div className="divide-y divide-[#E5E7EB] md:hidden">
                    {paginatedUsers.length > 0 ? (
                        paginatedUsers.map((u) => (
                            <article key={u.id} className="group space-y-3 p-4 transition-colors duration-200 hover:bg-[#FCEBEC]/20">
                                <div className="flex min-w-0 items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8B0F14] font-montserrat text-sm font-bold text-white">
                                            {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="break-words font-montserrat text-sm font-bold text-[#262626] transition-colors group-hover:text-[#8B0F14]">
                                                {u.name}
                                            </p>
                                            <p className="mt-0.5 break-all text-[11px] text-[#7F8C8D]">{u.email}</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        aria-label={`Aksi untuk ${u.name}`}
                                        onClick={(e) => toggleDropdown(u.id, e)}
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                                    >
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                        </svg>
                                    </button>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <span className="inline-flex max-w-full break-words rounded-md bg-[#FCEBEC] px-2.5 py-1 text-[10px] font-semibold uppercase text-[#8B0F14]">
                                        {u.role}
                                    </span>
                                    <span className="inline-flex max-w-full break-words rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                        {u.bidang || '-'}
                                    </span>
                                </div>

                                <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F9FAFB] p-3 text-xs">
                                    <div className="min-w-0">
                                        <dt className="text-[10px] text-[#7F8C8D]">Status</dt>
                                        <dd className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${u.is_active ? 'bg-[#E6F4EA] text-[#1E8E3E]' : 'bg-[#FCEBEC] text-[#D92020]'}`}>
                                            <span className={`h-1.5 w-1.5 rounded-full ${u.is_active ? 'bg-[#1E8E3E]' : 'bg-[#D92020]'}`} />
                                            {u.is_active ? 'Aktif' : 'Nonaktif'}
                                        </dd>
                                    </div>
                                    <div className="min-w-0">
                                        <dt className="text-[10px] text-[#7F8C8D]">{activeTab === 'active' ? 'Waktu Dibuat' : 'Waktu Dinonaktifkan'}</dt>
                                        <dd className="mt-1 break-words font-mono text-[10px] leading-4 text-[#525252]">
                                            {activeTab === 'active'
                                                ? (u.created_at ? new Date(u.created_at).toLocaleString('id-ID') : '-')
                                                : (u.deactivated_at ? new Date(u.deactivated_at).toLocaleString('id-ID') : '-')}
                                        </dd>
                                    </div>
                                </dl>
                            </article>
                        ))
                    ) : (
                        <div className="px-4 py-10 text-center">
                            <p className="text-sm font-semibold text-[#262626]">Tidak ada data pengguna</p>
                            <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau tab yang dipilih.</p>
                        </div>
                    )}
                </div>

                {/* DESKTOP/TABLET TABLE */}
                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[760px] text-left text-xs">
                        <thead className="bg-[#F9FAFB] font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                            <tr>
                                <th className="px-6 py-3.5">Nama</th>
                                <th className="px-6 py-3.5">Role</th>
                                <th className="px-6 py-3.5">Bidang</th>
                                {activeTab === 'active' ? (
                                    <>
                                        <th className="px-6 py-3.5">Waktu Dibuat</th>
                                        <th className="px-6 py-3.5">Status</th>
                                    </>
                                ) : (
                                    <>
                                        <th className="px-6 py-3.5">Status</th>
                                        <th className="px-6 py-3.5">Waktu Dinonaktifkan</th>
                                    </>
                                )}
                                <th className="px-6 py-3.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E7EB] bg-white">
                            {paginatedUsers.length > 0 ? (
                                paginatedUsers.map((u) => (
                                    <tr key={u.id} className="transition-colors duration-150 hover:bg-[#FCEBEC]/30">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8B0F14] font-montserrat text-xs font-bold text-white">
                                                    {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-montserrat font-bold text-[#262626]">
                                                        {u.name}
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] text-[#7F8C8D]">{u.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center rounded-md bg-[#FCEBEC] px-2.5 py-1 text-[10px] font-semibold uppercase text-[#8B0F14]">
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                {u.bidang || '-'}
                                            </span>
                                        </td>
                                        {activeTab === 'active' ? (
                                            <>
                                                <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                    {u.created_at ? new Date(u.created_at).toLocaleString('id-ID') : '-'}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-2.5 py-1 text-[10px] font-semibold text-[#1E8E3E]">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-[#1E8E3E]" />
                                                        Aktif
                                                    </span>
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-6 py-4">
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCEBEC] px-2.5 py-1 text-[10px] font-semibold text-[#D92020]">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-[#D92020]" />
                                                        Nonaktif
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                    {u.deactivated_at ? new Date(u.deactivated_at).toLocaleString('id-ID') : '-'}
                                                </td>
                                            </>
                                        )}
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end">
                                                <button
                                                    type="button"
                                                    aria-label={`Aksi untuk ${u.name}`}
                                                    onClick={(e) => toggleDropdown(u.id, e)}
                                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                                                >
                                                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center">
                                        <p className="text-sm font-semibold text-[#262626]">Tidak ada data pengguna ditemukan.</p>
                                        <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau tab yang dipilih.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* PAGINASI */}
                <div className="flex flex-col gap-4 border-t border-[#E5E7EB] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <p className="text-xs text-[#7F8C8D]">
                        Menampilkan{' '}
                        <span className="font-semibold text-[#262626]">
                            {filteredUsers.length === 0 ? 0 : startIndex + 1}
                        </span>{' '}
                        hingga{' '}
                        <span className="font-semibold text-[#262626]">
                            {Math.min(startIndex + itemsPerPage, filteredUsers.length)}
                        </span>{' '}
                        dari <span className="font-semibold text-[#262626]">{filteredUsers.length}</span> pengguna
                    </p>

                    {totalPages > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
                            <span className="px-1 text-xs text-[#7F8C8D] sm:hidden">Halaman {currentPage} / {totalPages}</span>
                            <button
                                type="button"
                                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Sebelumnya
                            </button>

                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                <button
                                    key={page}
                                    type="button"
                                    onClick={() => setCurrentPage(page)}
                                    className={`hidden h-8 min-w-[32px] rounded-lg text-xs font-semibold transition sm:inline-flex sm:items-center sm:justify-center ${
                                        currentPage === page
                                            ? 'bg-[#8B0F14] text-white shadow-sm'
                                            : 'border border-[#E5E7EB] bg-white text-[#262626] hover:bg-[#F5F5F5]'
                                    }`}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Selanjutnya
                            </button>
                        </div>
                    )}
                </div>
            </section>

            {/* DROPDOWN MENU ACTION */}
            {activeDropdown && (
                <div
                    style={{ top: `${dropdownPos.top}px`, left: `${dropdownPos.left}px` }}
                    onClick={(e) => e.stopPropagation()}
                    className="fixed z-50 w-48 rounded-lg border border-[#E5E7EB] bg-white py-1 text-left shadow-xl"
                >
                    {(() => {
                        const u = currentList.find((item) => item.id === activeDropdown);
                        if (!u) return null;
                        return (
                            <>
                                <button
                                    type="button"
                                    onClick={() => handleViewProfile(u)}
                                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                                >
                                    <svg className="h-4 w-4 text-[#7F8C8D]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                    Lihat Profil
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleEditUser(u)}
                                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                                >
                                    <svg className="h-4 w-4 text-[#7F8C8D]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    Edit Profil
                                </button>

                                <hr className="my-1 border-[#E5E7EB]" />

                                {u.is_active ? (
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteClick(u)}
                                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#D92020] transition hover:bg-[#FCEBEC]"
                                    >
                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                        </svg>
                                        Nonaktifkan Akun
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteClick(u)}
                                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#1E8E3E] transition hover:bg-[#E6F4EA]"
                                    >
                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        Aktifkan Kembali
                                    </button>
                                )}
                            </>
                        );
                    })()}
                </div>
            )}

            {/* MODAL FORM CREATE & EDIT */}
            <CreateEditModal
                show={showFormModal}
                onClose={() => setShowFormModal(false)}
                user={selectedUser}
                rolesList={rolesList}
                bidangList={bidangList}
            />

            {/* MODAL DETAIL PROFIL */}
            {mounted && showDetailModal && selectedUser && createPortal(
                <div
                    className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/40 p-2 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) setShowDetailModal(false);
                    }}
                >
                    <div
                        className="relative my-auto max-h-[calc(100dvh-1rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-2xl transition-all sm:max-h-[calc(100dvh-2rem)] sm:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                            <div className="flex items-center gap-3.5">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#8B0F14] font-montserrat text-base font-bold text-white shadow-sm">
                                    {selectedUser.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <h3 className="break-words font-montserrat text-base font-bold text-[#262626]">
                                        {selectedUser.name}
                                    </h3>
                                    <p className="break-all text-xs text-[#7F8C8D]">{selectedUser.email}</p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowDetailModal(false)}
                                aria-label="Tutup detail"
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                            >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="mt-5 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Nama Lengkap</span>
                                <span className="font-semibold text-[#262626]">{selectedUser.name}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Username</span>
                                <span className="font-semibold text-[#262626]">{selectedUser.username}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Email</span>
                                <span className="break-all font-medium text-[#262626] sm:text-right">{selectedUser.email}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Role (Peran)</span>
                                <span className="font-bold uppercase text-[#8B0F14]">{selectedUser.role}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Bidang</span>
                                <span className="font-semibold uppercase text-[#262626]">{selectedUser.bidang || '-'}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Status Akun</span>
                                <span className={`font-bold ${selectedUser.is_active ? 'text-[#1E8E3E]' : 'text-[#D92020]'}`}>
                                    {selectedUser.is_active ? 'Aktif' : 'Nonaktif'}
                                </span>
                            </div>
                            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Waktu Dibuat</span>
                                <span className="font-mono text-[#262626]">
                                    {selectedUser.created_at ? new Date(selectedUser.created_at).toLocaleString('id-ID') : '-'}
                                </span>
                            </div>
                            {!selectedUser.is_active && selectedUser.deactivated_at && (
                                <div className="flex flex-col gap-1 border-t border-[#E5E7EB] pt-2.5 sm:flex-row sm:items-center sm:justify-between">
                                    <span className="text-[#7F8C8D]">Dinonaktifkan Pada</span>
                                    <span className="font-mono font-semibold text-[#D92020]">
                                        {new Date(selectedUser.deactivated_at).toLocaleString('id-ID')}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="mt-5 flex justify-end border-t border-[#E5E7EB] pt-4">
                            <button
                                type="button"
                                onClick={() => setShowDetailModal(false)}
                                className="w-full rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#6B0A0F] sm:w-auto"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL KONFIRMASI */}
            {mounted && showDeleteModal && selectedUser && createPortal(
                <div
                    className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/40 p-2 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) setShowDeleteModal(false);
                    }}
                >
                    <div
                        className="relative my-auto max-h-[calc(100dvh-1rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-2xl transition-all sm:max-h-[calc(100dvh-2rem)] sm:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start gap-3.5">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${selectedUser.is_active ? 'bg-[#FCEBEC] text-[#D92020]' : 'bg-[#E6F4EA] text-[#1E8E3E]'}`}>
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                    {selectedUser.is_active ? 'Nonaktifkan Akun Pengguna?' : 'Aktifkan Kembali Akun?'}
                                </h3>
                                <p className="mt-1.5 text-xs leading-5 text-[#7F8C8D]">
                                    {selectedUser.is_active
                                        ? `Akun ${selectedUser.name} akan dinonaktifkan. Pengguna tidak akan dapat mengakses sistem SIVALDEN.`
                                        : `Akun ${selectedUser.name} akan diaktifkan kembali dan dapat mengakses sistem.`}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end sm:gap-2.5">
                            <button
                                type="button"
                                onClick={() => setShowDeleteModal(false)}
                                className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] sm:w-auto"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDeactivate}
                                className={`w-full rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition sm:w-auto ${selectedUser.is_active ? 'bg-[#D92020] hover:bg-[#B51A1A]' : 'bg-[#1E8E3E] hover:bg-[#166E2E]'}`}
                            >
                                {selectedUser.is_active ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

UsersIndex.layout = (page) => <SuperadminLayout>{page}</SuperadminLayout>;