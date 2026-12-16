import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Icon, PageHeader } from '@/Components/AdminUI';
import CreateEditModal from './CreateEdit';
import StatCard from '@/Components/StatCard';

const isEmployeeActive = (employee) =>
    employee?.is_active === 1 || employee?.is_active === true;

const normalizeEmployee = (employee, defaultBidang) => ({
    ...employee,
    username:
        employee?.username ||
        (employee?.email ? employee.email.split('@')[0] : '-'),
    bidang: employee?.bidang || defaultBidang,
    is_active:
        employee?.is_active !== undefined
            ? isEmployeeActive(employee)
            : employee?.status === 'Aktif',
});

const getEmployeeKey = (employee) =>
    employee?.id || employee?.uuid || employee?.email;

function getPaginationItems(currentPage, totalPages) {
    if (totalPages <= 13) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const endPages = [totalPages - 1, totalPages];

    if (currentPage <= 7) {
        return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, '...', ...endPages];
    }

    if (currentPage >= totalPages - 6) {
        const startTail = totalPages - 9;
        const tailPages = Array.from({ length: 10 }, (_, index) => startTail + index);
        return [1, 2, '...', ...tailPages];
    }

    const middlePages = Array.from({ length: 7 }, (_, index) => currentPage - 3 + index);
    return [1, 2, '...', ...middlePages, '...', ...endPages];
}

function AnimatedModal({ isOpen, onClose, disabled = false, children }) {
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
                className={`relative my-auto max-h-[calc(100dvh-1rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-2xl transform-gpu transition-[transform,opacity] motion-reduce:transition-none sm:max-h-[calc(100dvh-2rem)] sm:p-6 ${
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

function AnimatedActionMenu({ item, itemKey, position, widthClass = 'w-48', onClose, children }) {
    const [shouldRender, setShouldRender] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const lastStateRef = useRef({ item: null, position: { top: 0, left: 0 } });

    if (item) {
        lastStateRef.current = { item, position };
    }

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let frameId1 = 0;
        let frameId2 = 0;
        let exitTimer = 0;

        if (itemKey !== null && itemKey !== undefined) {
            setShouldRender(true);

            if (prefersReducedMotion) {
                setIsVisible(true);
            } else {
                setIsVisible(false);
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
                prefersReducedMotion ? 0 : 160
            );
        }

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
            window.clearTimeout(exitTimer);
        };
    }, [itemKey]);

    useEffect(() => {
        if (itemKey === null || itemKey === undefined) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [itemKey, onClose]);

    if (!shouldRender || !lastStateRef.current.item) return null;

    const currentItem = item || lastStateRef.current.item;
    const currentPos = item ? position : lastStateRef.current.position;

    return (
        <div
            role="menu"
            inert={isVisible ? undefined : ''}
            style={{ top: `${currentPos.top}px`, left: `${currentPos.left}px` }}
            onClick={(event) => event.stopPropagation()}
            className={`fixed z-[200] ${widthClass} origin-top-right rounded-[8px] border border-[#E5E7EB] bg-white py-1 text-left shadow-xl transform-gpu transition-[transform,opacity] motion-reduce:transition-none ${
                isVisible
                    ? 'translate-y-0 scale-100 opacity-100 duration-[200ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : '-translate-y-1.5 scale-95 opacity-0 duration-[150ms] ease-in pointer-events-none'
            }`}
        >
            {children(currentItem)}
        </div>
    );
}

function ThreeDotsIcon() {
    return (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
            />
        </svg>
    );
}

function EmployeeAvatar({ name, size = 'normal' }) {
    const initials = (name || 'Pegawai')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join('')
        .toUpperCase();

    return (
        <div
            className={`flex shrink-0 items-center justify-center rounded-full bg-[#8B0F14] font-montserrat font-bold text-white ${
                size === 'small'
                    ? 'h-9 w-9 text-xs'
                    : size === 'modal'
                      ? 'h-11 w-11 text-base shadow-sm'
                      : 'h-10 w-10 text-sm'
            }`}
        >
            {initials}
        </div>
    );
}

function EmployeeStatus({ isActive }) {
    const active = isActive === 1 || isActive === true;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                active
                    ? 'bg-[#1E8E3E]/10 text-[#1E8E3E]'
                    : 'bg-[#D92020]/10 text-[#D92020]'
            }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${
                    active ? 'bg-[#1E8E3E]' : 'bg-[#D92020]'
                }`}
            />
            {active ? 'Aktif' : 'Nonaktif'}
        </span>
    );
}

function ActionButton({ employee, isOpen = false, onClick }) {
    return (
        <button
            type="button"
            aria-label={`Aksi untuk ${employee.name}`}
            aria-expanded={isOpen}
            aria-haspopup="menu"
            onClick={onClick}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-all duration-150 active:scale-95 ${
                isOpen
                    ? 'border-[#8B0F14]/30 bg-[#FCEBEC]/50 text-[#8B0F14]'
                    : 'border-[#E5E7EB] text-[#7F8C8D] hover:bg-[#F5F5F5] hover:text-[#262626]'
            }`}
        >
            <ThreeDotsIcon />
        </button>
    );
}

export default function EmployeesIndex({
    employees: initialEmployees = [],
    bidang: propBidang = null,
}) {
    const { auth, flash } = usePage().props;
    const bidang = propBidang || auth?.user?.bidang || auth?.user?.division || 'Bidang Statistik';

    const employees = useMemo(() => {
        if (!Array.isArray(initialEmployees)) return [];
        return initialEmployees.map((emp) => normalizeEmployee(emp, bidang));
    }, [initialEmployees, bidang]);

    const [isEntered, setIsEntered] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [toast, setToast] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState('active');
    const [tabSlideDirection, setTabSlideDirection] = useState('forward');
    const [isTabEntered, setIsTabEntered] = useState(true);
    const tabFrameRef = useRef({ frame1: 0, frame2: 0 });
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const [activeDropdown, setActiveDropdown] = useState(null);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [showFormModal, setShowFormModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [statusProcessing, setStatusProcessing] = useState(false);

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
            window.cancelAnimationFrame(tabFrameRef.current.frame1);
            window.cancelAnimationFrame(tabFrameRef.current.frame2);
        };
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

    const switchTab = (nextTab) => {
        if (nextTab === activeTab) return;

        setActiveDropdown(null);
        setCurrentPage(1);

        if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setActiveTab(nextTab);
            setIsTabEntered(true);
            return;
        }

        window.cancelAnimationFrame(tabFrameRef.current.frame1);
        window.cancelAnimationFrame(tabFrameRef.current.frame2);

        setTabSlideDirection(nextTab === 'inactive' ? 'forward' : 'backward');
        setIsTabEntered(false);
        setActiveTab(nextTab);

        tabFrameRef.current.frame1 = window.requestAnimationFrame(() => {
            tabFrameRef.current.frame2 = window.requestAnimationFrame(() => {
                setIsTabEntered(true);
            });
        });
    };

    const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
    }`;

    const tabPanelTransitionClass = isTabEntered
        ? 'transform-gpu opacity-100 translate-x-0 transition-[transform,opacity] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
        : `transform-gpu opacity-0 transition-none ${
              tabSlideDirection === 'forward' ? 'translate-x-5' : '-translate-x-5'
          }`;

    const activeEmployees = employees.filter((employee) => isEmployeeActive(employee));
    const inactiveEmployees = employees.filter((employee) => !isEmployeeActive(employee));
    const currentEmployees = activeTab === 'active' ? activeEmployees : inactiveEmployees;

    const filteredEmployees = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();

        return currentEmployees.filter((employee) => {
            if (!keyword) return true;

            return [employee.name, employee.username, employee.email, employee.bidang]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(keyword));
        });
    }, [currentEmployees, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / itemsPerPage));
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedEmployees = filteredEmployees.slice(startIndex, startIndex + itemsPerPage);
    const paginationItems = useMemo(
        () => getPaginationItems(currentPage, totalPages),
        [currentPage, totalPages]
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    useEffect(() => {
        const handleScroll = () => setActiveDropdown(null);
        window.addEventListener('scroll', handleScroll, true);
        return () => window.removeEventListener('scroll', handleScroll, true);
    }, []);

    const closeDropdown = () => setActiveDropdown(null);

    const toggleDropdown = (key, event) => {
        event.stopPropagation();

        if (activeDropdown === key) {
            closeDropdown();
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        setDropdownPos({
            top: Math.min(rect.bottom + 4, Math.max(12, window.innerHeight - 170)),
            left: Math.min(Math.max(16, rect.right - 192), Math.max(16, window.innerWidth - 208)),
        });
        setActiveDropdown(key);
    };

    const activeDropdownEmployee = useMemo(
        () => employees.find((item) => getEmployeeKey(item) === activeDropdown) || null,
        [employees, activeDropdown]
    );

    const openAddModal = () => {
        setSelectedEmployee(null);
        setShowFormModal(true);
        closeDropdown();
    };

    const openEditModal = (employee) => {
        setSelectedEmployee(employee);
        setShowFormModal(true);
        closeDropdown();
    };

    const openDetailModal = (employee) => {
        setSelectedEmployee(employee);
        setShowDetailModal(true);
        closeDropdown();
    };

    const openStatusModal = (employee) => {
        setSelectedEmployee(employee);
        setShowStatusModal(true);
        closeDropdown();
    };

    const handleFormSuccess = (isCreated) => {
        if (isCreated) {
            switchTab('active');
        }
        setShowFormModal(false);
        setSelectedEmployee(null);
    };

    const handleConfirmStatus = () => {
        if (!selectedEmployee || statusProcessing) return;

        router.delete(
            route('admin.employee-management.destroy', selectedEmployee.id),
            {
                preserveScroll: true,
                onStart: () => setStatusProcessing(true),
                onFinish: () => setStatusProcessing(false),
                onSuccess: () => {
                    setShowStatusModal(false);
                    setSelectedEmployee(null);
                },
            }
        );
    };

    return (
        <AdminLayout>
            <Head title="Manajemen Pegawai - SIVALDEN" />

            <div
                onClick={closeDropdown}
                className="min-h-full w-full min-w-0 space-y-5 overflow-x-clip sm:space-y-6"
            >
                {/* TOAST NOTIFICATION SYSTEM (PORTAL) */}
                {mounted && toast && createPortal(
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
                                    className="shrink-0 rounded p-1 text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#262626]"
                                >
                                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <div className="h-0.5 w-full overflow-hidden bg-[#F3F4F6]">
                                {toast.type === 'loading' ? (
                                    <div className="h-full w-2/5 bg-[#8B0F14]" style={{ animation: 'sivalden-toast-loading 1.2s ease-in-out infinite' }} />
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

                {/* PAGE HEADER */}
                <div className={glideTransitionClass}>
                    <PageHeader
                        title="Manajemen Pegawai"
                        description={`Kelola akun pegawai yang berada dalam bidang ${bidang}, pantau status akses, dan perbarui informasi pegawai.`}
                    />
                </div>

                {/* AREA KONTEN UTAMA (SLIDE + FADE) */}
                <div className={`${glideTransitionClass} space-y-5 sm:space-y-6`}>
                    {/* STATISTIC CARDS */}
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                        <StatCard
                            index={0}
                            label="Total Pegawai"
                            value={employees.length}
                            detail={`Terdaftar pada ${bidang}`}
                            icon={<Icon name="users" size={19} />}
                        />
                        <StatCard
                            index={1}
                            label="Pegawai Aktif"
                            value={activeEmployees.length}
                            detail="Dapat mengakses sistem"
                            icon={<Icon name="check" size={19} />}
                            tone="green"
                        />
                        <div className="col-span-2 lg:col-span-1">
                            <StatCard
                                index={2}
                                label="Pegawai Nonaktif"
                                value={inactiveEmployees.length}
                                detail="Akses sedang dinonaktifkan"
                                icon={<Icon name="user-x" size={19} />}
                                tone="red"
                            />
                        </div>
                    </div>

                    {/* EMPLOYEE TABLE CARD */}
                    <section className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
                        {/* FILTER, SEARCH, & TOMBOL TAMBAH PEGAWAI */}
                        <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                            {/* SEGMENTED TAB SWITCHER DENGAN SLIDING PILL */}
                            <div
                                role="tablist"
                                aria-label="Filter status akun pegawai"
                                className="relative grid min-w-0 grid-cols-2 rounded-[10px] bg-[#F5F5F5] p-1 min-[480px]:inline-grid"
                            >
                                <span
                                    aria-hidden="true"
                                    className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-[7px] shadow-sm transform-gpu transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                                        activeTab === 'active'
                                            ? 'translate-x-0 bg-[#1E8E3E]'
                                            : 'translate-x-full bg-[#D92020]'
                                    }`}
                                />
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'active'}
                                    onClick={() => switchTab('active')}
                                    className={`relative z-10 flex w-full items-center justify-center gap-2 rounded-[7px] px-3 py-1.5 text-xs font-bold transition-colors duration-200 min-[480px]:px-4 ${
                                        activeTab === 'active'
                                            ? 'text-white'
                                            : 'text-[#7F8C8D] hover:text-[#262626]'
                                    }`}
                                >
                                    <span>Pegawai Aktif</span>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] transition-colors duration-200 ${
                                            activeTab === 'active'
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#E5E7EB] text-[#262626]'
                                        }`}
                                    >
                                        {activeEmployees.length}
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'inactive'}
                                    onClick={() => switchTab('inactive')}
                                    className={`relative z-10 flex w-full items-center justify-center gap-2 rounded-[7px] px-3 py-1.5 text-xs font-bold transition-colors duration-200 min-[480px]:px-4 ${
                                        activeTab === 'inactive'
                                            ? 'text-white'
                                            : 'text-[#7F8C8D] hover:text-[#262626]'
                                    }`}
                                >
                                    <span>Pegawai Nonaktif</span>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] transition-colors duration-200 ${
                                            activeTab === 'inactive'
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#E5E7EB] text-[#262626]'
                                        }`}
                                    >
                                        {inactiveEmployees.length}
                                    </span>
                                </button>
                            </div>

                            {/* SISI KANAN: SEARCH BAR & TOMBOL TAMBAH PEGAWAI */}
                            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                                <div className="relative w-full min-w-0 sm:w-64 lg:w-72">
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(event) => setSearchQuery(event.target.value)}
                                        placeholder="Cari nama, username, email..."
                                        className="w-full rounded-[8px] border border-[#E5E7EB] bg-[#F5F5F5] py-2 pl-9 pr-3 text-xs text-[#262626] outline-none transition focus:border-[#8B0F14] focus:bg-white focus:ring-1 focus:ring-[#8B0F14]"
                                    />
                                    <svg className="absolute left-3 top-2.5 h-4 w-4 text-[#7F8C8D]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>

                                <button
                                    type="button"
                                    onClick={openAddModal}
                                    className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-[8px] bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 sm:w-auto"
                                >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                    Tambah Pegawai
                                </button>
                            </div>
                        </div>

                        {/* TAB PANEL CONTENT (DIRECTIONAL SLIDE + FADE) */}
                        <div role="tabpanel" className={tabPanelTransitionClass}>
                            {/* MOBILE EMPLOYEE CARDS */}
                            <div className="divide-y divide-[#E5E7EB] md:hidden">
                                {paginatedEmployees.length > 0 ? (
                                    paginatedEmployees.map((employee) => {
                                        const rowKey = getEmployeeKey(employee);
                                        return (
                                            <article key={rowKey} className="space-y-3 p-4">
                                                <div className="flex min-w-0 items-start justify-between gap-3">
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <EmployeeAvatar name={employee.name} />
                                                        <div className="min-w-0">
                                                            <p className="break-words font-montserrat text-sm font-bold text-[#262626]">
                                                                {employee.name}
                                                            </p>
                                                            <p className="mt-0.5 font-mono text-[11px] text-[#525252]">
                                                                @{employee.username}
                                                            </p>
                                                            <p className="mt-0.5 break-all text-[11px] text-[#7F8C8D]">
                                                                {employee.email}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <ActionButton
                                                        employee={employee}
                                                        isOpen={activeDropdown === rowKey}
                                                        onClick={(event) => toggleDropdown(rowKey, event)}
                                                    />
                                                </div>

                                                <div className="flex flex-wrap gap-2">
                                                    <span className="inline-flex max-w-full break-words rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                        {employee.bidang || bidang}
                                                    </span>
                                                </div>

                                                <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F9FAFB] p-3 text-xs">
                                                    <div className="min-w-0">
                                                        <dt className="text-[10px] text-[#7F8C8D]">Status</dt>
                                                        <dd className="mt-1">
                                                            <EmployeeStatus isActive={employee.is_active} />
                                                        </dd>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <dt className="text-[10px] text-[#7F8C8D]">
                                                            {activeTab === 'active' ? 'Waktu Dibuat' : 'Waktu Dinonaktifkan'}
                                                        </dt>
                                                        <dd className="mt-1 break-words font-mono text-[10px] leading-4 text-[#525252]">
                                                            {activeTab === 'active'
                                                                ? employee.created_at
                                                                    ? new Date(employee.created_at).toLocaleString('id-ID')
                                                                    : '-'
                                                                : employee.deactivated_at
                                                                  ? new Date(employee.deactivated_at).toLocaleString('id-ID')
                                                                  : '-'}
                                                        </dd>
                                                    </div>
                                                </dl>
                                            </article>
                                        );
                                    })
                                ) : (
                                    <div className="px-4 py-10 text-center">
                                        <p className="text-sm font-semibold text-[#262626]">Tidak ada data pegawai</p>
                                        <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau tab yang dipilih.</p>
                                    </div>
                                )}
                            </div>

                            {/* DESKTOP / TABLET TABLE */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full min-w-[820px] text-left text-xs font-dmsans">
                                    <thead className="bg-[#F5F5F5] font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                        <tr>
                                            <th className="px-6 py-3.5">Nama Pegawai</th>
                                            <th className="px-6 py-3.5">Email</th>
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
                                        {paginatedEmployees.length > 0 ? (
                                            paginatedEmployees.map((employee) => {
                                                const rowKey = getEmployeeKey(employee);
                                                return (
                                                    <tr key={rowKey} className="transition hover:bg-[#FCEBEC]/20">
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <EmployeeAvatar name={employee.name} size="small" />
                                                                <p className="font-montserrat font-bold text-[#262626]">
                                                                    {employee.name}
                                                                </p>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-[#525252]">
                                                            {employee.email}
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <span className="inline-flex max-w-[180px] rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                                {employee.bidang || bidang}
                                                            </span>
                                                        </td>
                                                        {activeTab === 'active' ? (
                                                            <>
                                                                <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                                    {employee.created_at
                                                                        ? new Date(employee.created_at).toLocaleString('id-ID')
                                                                        : '-'}
                                                                </td>
                                                                <td className="px-6 py-4">
                                                                    <EmployeeStatus isActive={employee.is_active} />
                                                                </td>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <td className="px-6 py-4">
                                                                    <EmployeeStatus isActive={employee.is_active} />
                                                                </td>
                                                                <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                                    {employee.deactivated_at
                                                                        ? new Date(employee.deactivated_at).toLocaleString('id-ID')
                                                                        : '-'}
                                                                </td>
                                                            </>
                                                        )}
                                                        <td className="px-6 py-4 text-right">
                                                            <div className="flex justify-end">
                                                                <ActionButton
                                                                    employee={employee}
                                                                    isOpen={activeDropdown === rowKey}
                                                                    onClick={(event) => toggleDropdown(rowKey, event)}
                                                                />
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan={6} className="py-12 text-center">
                                                    <p className="text-sm font-semibold text-[#262626]">Tidak ada data pegawai ditemukan.</p>
                                                    <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau tab yang dipilih.</p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* PAGINATION */}
                            <div className="flex flex-col gap-3 border-t border-[#E5E7EB] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                <p className="text-center text-xs text-[#7F8C8D] sm:text-left">
                                    Menampilkan{' '}
                                    <span className="font-semibold text-[#262626]">{filteredEmployees.length === 0 ? 0 : startIndex + 1}</span>{' '}
                                    hingga{' '}
                                    <span className="font-semibold text-[#262626]">{Math.min(startIndex + itemsPerPage, filteredEmployees.length)}</span>{' '}
                                    dari <span className="font-semibold text-[#262626]">{filteredEmployees.length}</span> pegawai
                                </p>

                                {totalPages > 1 && (
                                    <nav aria-label="Navigasi halaman pegawai" className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage((previous) => Math.max(previous - 1, 1))}
                                            disabled={currentPage === 1}
                                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:text-[#9CA3AF] disabled:opacity-60 disabled:hover:bg-white"
                                        >
                                            <span aria-hidden="true">‹</span>
                                            <span>Sebelumnya</span>
                                        </button>

                                        <span className="px-1 text-xs font-medium text-[#7F8C8D] sm:hidden">
                                            Halaman {currentPage} / {totalPages}
                                        </span>

                                        {paginationItems.map((item, idx) =>
                                            item === '...' ? (
                                                <span
                                                    key={`ellipsis-${idx}`}
                                                    className="hidden h-8 min-w-[32px] select-none items-center justify-center rounded-lg px-1.5 text-xs font-medium text-[#7F8C8D] sm:inline-flex"
                                                >
                                                    ...
                                                </span>
                                            ) : (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => setCurrentPage(item)}
                                                    aria-current={currentPage === item ? 'page' : undefined}
                                                    className={`hidden h-8 min-w-[32px] rounded-lg px-2 text-xs font-semibold transition sm:inline-flex sm:items-center sm:justify-center ${
                                                        currentPage === item
                                                            ? 'bg-[#8B0F14] text-white shadow-xs'
                                                            : 'border border-[#E5E7EB] bg-white text-[#262626] hover:border-[#8B0F14]/40 hover:bg-[#FCEBEC]/40 hover:text-[#8B0F14]'
                                                    }`}
                                                >
                                                    {item}
                                                </button>
                                            )
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage((previous) => Math.min(previous + 1, totalPages))}
                                            disabled={currentPage === totalPages}
                                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:text-[#9CA3AF] disabled:opacity-60 disabled:hover:bg-white"
                                        >
                                            <span>Selanjutnya</span>
                                            <span aria-hidden="true">›</span>
                                        </button>
                                    </nav>
                                )}
                            </div>
                        </div>
                    </section>
                </div>

                {/* THREE-DOT ACTION MENU (SMOOTH SCALE + FADE) */}
                <AnimatedActionMenu
                    item={activeDropdownEmployee}
                    itemKey={activeDropdown}
                    position={dropdownPos}
                    widthClass="w-48"
                    onClose={closeDropdown}
                >
                    {(employee) => (
                        <>
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => openDetailModal(employee)}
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
                                role="menuitem"
                                onClick={() => openEditModal(employee)}
                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                            >
                                <svg className="h-4 w-4 text-[#7F8C8D]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                Edit Pegawai
                            </button>
                            <hr className="my-1 border-[#E5E7EB]" />
                            {isEmployeeActive(employee) ? (
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => openStatusModal(employee)}
                                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#D92020] transition hover:bg-[#D92020]/10"
                                >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                    </svg>
                                    Nonaktifkan Pegawai
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => openStatusModal(employee)}
                                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#1E8E3E] transition hover:bg-[#1E8E3E]/10"
                                >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    Aktifkan Kembali
                                </button>
                            )}
                        </>
                    )}
                </AnimatedActionMenu>
            </div>

            {/* MODAL FORM CREATE & EDIT (DARI KOMPONEN TERPISAH) */}
            <CreateEditModal
                show={showFormModal}
                onClose={() => setShowFormModal(false)}
                employee={selectedEmployee}
                bidang={bidang}
                onSuccess={handleFormSuccess}
            />

            {/* MODAL DETAIL PROFIL PEGAWAI */}
            <AnimatedModal
                isOpen={showDetailModal && Boolean(selectedEmployee)}
                onClose={() => setShowDetailModal(false)}
            >
                {selectedEmployee && (
                    <>
                        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                            <div className="flex items-center gap-3.5">
                                <EmployeeAvatar name={selectedEmployee.name} size="modal" />
                                <div className="min-w-0">
                                    <h3 className="break-words font-montserrat text-base font-bold text-[#262626]">
                                        {selectedEmployee.name}
                                    </h3>
                                    <p className="break-all text-xs text-[#7F8C8D]">{selectedEmployee.email}</p>
                                </div>
                            </div>

                            <button
                                type="button"
                                aria-label="Tutup detail"
                                onClick={() => setShowDetailModal(false)}
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626] focus:outline-none focus:ring-2 focus:ring-[#8B0F14]/20"
                            >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="mt-5 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Nama Lengkap</span>
                                <span className="font-semibold text-[#262626]">{selectedEmployee.name}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Username</span>
                                <span className="font-mono font-semibold text-[#262626]">{selectedEmployee.username}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Email</span>
                                <span className="break-all font-medium text-[#262626] sm:text-right">{selectedEmployee.email}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Role (Peran)</span>
                                <span className="font-bold uppercase text-[#8B0F14]">Pegawai</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Bidang</span>
                                <span className="font-semibold uppercase text-[#262626]">{selectedEmployee.bidang || bidang}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Status Akun</span>
                                <span className={`font-bold ${isEmployeeActive(selectedEmployee) ? 'text-[#1E8E3E]' : 'text-[#D92020]'}`}>
                                    {isEmployeeActive(selectedEmployee) ? 'Aktif' : 'Nonaktif'}
                                </span>
                            </div>
                            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Waktu Dibuat</span>
                                <span className="font-mono text-[#262626]">
                                    {selectedEmployee.created_at ? new Date(selectedEmployee.created_at).toLocaleString('id-ID') : '-'}
                                </span>
                            </div>
                            {!isEmployeeActive(selectedEmployee) && selectedEmployee.deactivated_at && (
                                <div className="flex flex-col gap-1 border-t border-[#E5E7EB] pt-2.5 sm:flex-row sm:items-center sm:justify-between">
                                    <span className="text-[#7F8C8D]">Dinonaktifkan Pada</span>
                                    <span className="font-mono font-semibold text-[#D92020]">
                                        {new Date(selectedEmployee.deactivated_at).toLocaleString('id-ID')}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="mt-5 flex justify-end border-t border-[#E5E7EB] pt-4">
                            <button
                                type="button"
                                onClick={() => setShowDetailModal(false)}
                                className="w-full rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#6B0A0F] focus:outline-none focus:ring-2 focus:ring-[#8B0F14]/30 sm:w-auto"
                            >
                                Tutup
                            </button>
                        </div>
                    </>
                )}
            </AnimatedModal>

            {/* MODAL KONFIRMASI NONAKTIFKAN / AKTIFKAN PEGAWAI */}
            <AnimatedModal
                isOpen={showStatusModal && Boolean(selectedEmployee)}
                disabled={statusProcessing}
                onClose={() => setShowStatusModal(false)}
            >
                {selectedEmployee && (
                    <>
                        <div className="flex items-start gap-3.5">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${isEmployeeActive(selectedEmployee) ? 'bg-[#FCEBEC] text-[#D92020]' : 'bg-[#E6F4EA] text-[#1E8E3E]'}`}>
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                    {isEmployeeActive(selectedEmployee) ? 'Nonaktifkan Akun Pegawai?' : 'Aktifkan Kembali Akun?'}
                                </h3>
                                <p className="mt-1.5 text-xs leading-5 text-[#7F8C8D]">
                                    {isEmployeeActive(selectedEmployee)
                                        ? `Akun ${selectedEmployee.name} akan dinonaktifkan. Pegawai tidak akan dapat mengakses sistem SIVALDEN.`
                                        : `Akun ${selectedEmployee.name} akan diaktifkan kembali dan dapat mengakses sistem.`}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end sm:gap-2.5">
                            <button
                                type="button"
                                disabled={statusProcessing}
                                onClick={() => setShowStatusModal(false)}
                                className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#8B0F14]/20 disabled:opacity-50 sm:w-auto"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={statusProcessing}
                                onClick={handleConfirmStatus}
                                className={`w-full rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${
                                    isEmployeeActive(selectedEmployee)
                                        ? 'bg-[#D92020] hover:bg-[#B51A1A] focus:ring-2 focus:ring-[#D92020]/30'
                                        : 'bg-[#1E8E3E] hover:bg-[#166E2E] focus:ring-2 focus:ring-[#1E8E3E]/30'
                                }`}
                            >
                                {statusProcessing
                                    ? 'Memproses...'
                                    : isEmployeeActive(selectedEmployee)
                                      ? 'Ya, Nonaktifkan'
                                      : 'Ya, Aktifkan'}
                            </button>
                        </div>
                    </>
                )}
            </AnimatedModal>
        </AdminLayout>
    );
}