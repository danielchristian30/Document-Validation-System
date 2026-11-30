import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { PageHeader } from '@/Components/AdminUI';

const INITIAL_CATEGORIES = [
    {
        id: 1,
        name: 'Surat Keputusan (SK)',
        description: 'Keputusan resmi kepala dinas atau ketua tim pelaksana kegiatan.',
        documents_count: 24,
        is_active: true,
        created_at: '2026-09-10T08:30:00',
        deactivated_at: null,
    },
    {
        id: 2,
        name: 'Nota Dinas',
        description: 'Komunikasi internal antarbidang terkait koordinasi teknis dan administrasi.',
        documents_count: 41,
        is_active: true,
        created_at: '2026-09-12T10:15:00',
        deactivated_at: null,
    },
    {
        id: 3,
        name: 'Berita Acara Serah Terima (BAST)',
        description: 'Dokumen pengesahan serah terima hasil pekerjaan, aset, atau data statistik.',
        documents_count: 18,
        is_active: true,
        created_at: '2026-09-15T14:20:00',
        deactivated_at: null,
    },
    {
        id: 4,
        name: 'Surat Tugas',
        description: 'Penugasan resmi pegawai untuk kegiatan lapangan, rapat koordinasi, atau workshop.',
        documents_count: 33,
        is_active: true,
        created_at: '2026-10-01T09:00:00',
        deactivated_at: null,
    },
    {
        id: 5,
        name: 'Laporan Evaluasi Kegiatan',
        description: 'Laporan berkala hasil evaluasi program kerja dan capaian indikator bidang.',
        documents_count: 12,
        is_active: true,
        created_at: '2026-10-14T11:45:00',
        deactivated_at: null,
    },
    {
        id: 6,
        name: 'Surat Edaran Internal (Lama)',
        description: 'Format surat edaran versi sebelumnya yang sudah digantikan tata naskah baru.',
        documents_count: 5,
        is_active: false,
        created_at: '2026-08-05T08:00:00',
        deactivated_at: '2026-10-20T16:10:00',
    },
];

const NAV_DIRECTION_KEY = 'sivalden_doc_mgmt_nav_dir';

const isCategoryActive = (category) =>
    category?.is_active === 1 || category?.is_active === true;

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

function AnimatedActionMenu({ item, position, widthClass = 'w-48', onClose, children }) {
    const [shouldRender, setShouldRender] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const lastStateRef = useRef({ item: null, position: { top: 0, left: 0 } });

    if (item) {
        lastStateRef.current = { item, position };
    }

    const activeItemId = item?.id ?? null;

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let frameId1 = 0;
        let frameId2 = 0;
        let exitTimer = 0;

        if (activeItemId !== null) {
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
    }, [activeItemId]);

    useEffect(() => {
        if (activeItemId === null) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeItemId, onClose]);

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

function CategoryStatus({ isActive }) {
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

function StatIcon({ type }) {
    const common = {
        className: 'h-[19px] w-[19px]',
        fill: 'none',
        viewBox: '0 0 24 24',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
    };

    if (type === 'check') {
        return (
            <svg {...common}>
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        );
    }

    if (type === 'archive') {
        return (
            <svg {...common}>
                <path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
        );
    }

    return (
        <svg {...common}>
            <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
    );
}

function StatCard({ label, value, detail, icon, tone = 'maroon' }) {
    const iconTone = {
        maroon: 'bg-[#FCEBEC] text-[#8B0F14]',
        green: 'bg-[#EAF6EE] text-[#1E8E3E]',
        red: 'bg-[#FDECEC] text-[#D92020]',
    };

    return (
        <div className="group relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-5">
            <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">{label}</p>
                <span className={`rounded-xl p-2.5 transition-transform duration-200 group-hover:scale-110 ${iconTone[tone]}`}>
                    <StatIcon type={icon} />
                </span>
            </div>
            <p className="mt-2 font-montserrat text-2xl font-extrabold text-[#262626] sm:mt-3 sm:text-3xl">{value}</p>
            <p className="mt-1 text-xs text-[#7F8C8D]">{detail}</p>
        </div>
    );
}

function ActionButton({ category, isOpen = false, onClick }) {
    return (
        <button
            type="button"
            aria-label={`Aksi untuk ${category.name}`}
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

function DocumentCategoriesIndex({ bidang: propBidang = null }) {
    const { auth } = usePage().props;
    const bidang = propBidang || auth?.user?.bidang || auth?.user?.division || 'Bidang Statistik';

    const [slideDirection] = useState(() => {
        if (typeof window === 'undefined') return 'neutral';
        const direction = window.sessionStorage.getItem(NAV_DIRECTION_KEY) || 'neutral';
        window.sessionStorage.removeItem(NAV_DIRECTION_KEY);
        return direction;
    });
    const [isEntered, setIsEntered] = useState(false);

    const [categories, setCategories] = useState(INITIAL_CATEGORIES);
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
    const [selectedCategory, setSelectedCategory] = useState(null);

    const [showFormModal, setShowFormModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
    });
    const [formErrors, setFormErrors] = useState({});
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        setMounted(true);

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setIsEntered(true);
            return;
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

    const initialOffsetClass =
        slideDirection === 'backward'
            ? 'opacity-0 -translate-x-6'
            : slideDirection === 'forward'
              ? 'opacity-0 translate-x-6'
              : 'opacity-0 translate-y-2.5';

    const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'opacity-100 translate-x-0 translate-y-0' : initialOffsetClass
    }`;

    const tabPanelTransitionClass = isTabEntered
        ? 'transform-gpu opacity-100 translate-x-0 transition-[transform,opacity] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
        : `transform-gpu opacity-0 transition-none ${
              tabSlideDirection === 'forward' ? 'translate-x-5' : '-translate-x-5'
          }`;

    const activeCategories = categories.filter((item) => isCategoryActive(item));
    const inactiveCategories = categories.filter((item) => !isCategoryActive(item));
    const currentCategories = activeTab === 'active' ? activeCategories : inactiveCategories;

    const filteredCategories = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();

        return currentCategories.filter((item) => {
            if (!keyword) return true;

            return [item.name, item.description]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(keyword));
        });
    }, [currentCategories, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredCategories.length / itemsPerPage));
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedCategories = filteredCategories.slice(startIndex, startIndex + itemsPerPage);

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

    const toggleDropdown = (id, event) => {
        event.stopPropagation();

        if (activeDropdown === id) {
            closeDropdown();
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        setDropdownPos({
            top: Math.min(rect.bottom + 4, Math.max(12, window.innerHeight - 170)),
            left: Math.min(Math.max(16, rect.right - 192), Math.max(16, window.innerWidth - 208)),
        });
        setActiveDropdown(id);
    };

    const activeDropdownCategory = useMemo(
        () => categories.find((item) => item.id === activeDropdown) || null,
        [categories, activeDropdown]
    );

    const openAddModal = () => {
        setSelectedCategory(null);
        setFormData({ name: '', description: '' });
        setFormErrors({});
        setShowFormModal(true);
        closeDropdown();
    };

    const openEditModal = (category) => {
        setSelectedCategory(category);
        setFormData({
            name: category.name || '',
            description: category.description || '',
        });
        setFormErrors({});
        setShowFormModal(true);
        closeDropdown();
    };

    const openDetailModal = (category) => {
        setSelectedCategory(category);
        setShowDetailModal(true);
        closeDropdown();
    };

    const openStatusModal = (category) => {
        setSelectedCategory(category);
        setShowStatusModal(true);
        closeDropdown();
    };

    const handleFormSubmit = (event) => {
        event.preventDefault();
        if (processing) return;

        const errors = {};
        const trimmedName = formData.name.trim();

        if (!trimmedName) {
            errors.name = 'Nama kategori wajib diisi.';
        }

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }

        setProcessing(true);
        setToast({
            id: Date.now(),
            type: 'loading',
            message: selectedCategory
                ? 'Sedang memperbarui kategori dokumen...'
                : 'Sedang menyimpan kategori dokumen baru...',
        });

        window.setTimeout(() => {
            if (selectedCategory) {
                setCategories((prev) =>
                    prev.map((item) =>
                        item.id === selectedCategory.id
                            ? {
                                  ...item,
                                  name: trimmedName,
                                  description: formData.description.trim(),
                              }
                            : item
                    )
                );
                setToast({
                    id: Date.now(),
                    type: 'success',
                    message: `Kategori "${trimmedName}" berhasil diperbarui.`,
                });
            } else {
                const newCategory = {
                    id: Date.now(),
                    name: trimmedName,
                    description: formData.description.trim(),
                    documents_count: 0,
                    is_active: true,
                    created_at: new Date().toISOString(),
                    deactivated_at: null,
                };
                setCategories((prev) => [newCategory, ...prev]);
                switchTab('active');
                setToast({
                    id: Date.now(),
                    type: 'success',
                    message: `Kategori "${trimmedName}" berhasil ditambahkan.`,
                });
            }

            setProcessing(false);
            setShowFormModal(false);
            setSelectedCategory(null);
        }, 400);
    };

    const handleConfirmStatus = () => {
        if (!selectedCategory || processing) return;

        const nextActive = !isCategoryActive(selectedCategory);
        setProcessing(true);

        window.setTimeout(() => {
            setCategories((prev) =>
                prev.map((item) =>
                    item.id === selectedCategory.id
                        ? {
                              ...item,
                              is_active: nextActive,
                              deactivated_at: nextActive ? null : new Date().toISOString(),
                          }
                        : item
                )
            );

            setToast({
                id: Date.now(),
                type: 'success',
                message: nextActive
                    ? `Kategori "${selectedCategory.name}" berhasil diaktifkan kembali.`
                    : `Kategori "${selectedCategory.name}" berhasil dinonaktifkan.`,
            });

            setProcessing(false);
            setShowStatusModal(false);
            setSelectedCategory(null);
        }, 350);
    };

    return (
        <>
            <Head title="Manajemen Kategori Dokumen - SIVALDEN" />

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
                        title="Manajemen Kategori Dokumen"
                        description={`Kelola klasifikasi kategori dokumen resmi pada ${bidang}, dan pantau status ketersediaan kategori.`}
                    />
                </div>

                {/* SUB-NAVIGASI MODUL MANAJEMEN DOKUMEN (ANCHORED) */}
                <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] pb-3">
                    <Link
                        href="/admin/document-management/categories"
                        preserveScroll
                        className="inline-flex items-center gap-2 rounded-lg bg-[#8B0F14] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200"
                    >
                        Kategori Dokumen
                    </Link>
                    <Link
                        href="/admin/document-management/revocations"
                        preserveScroll
                        onClick={() => {
                            if (typeof window !== 'undefined') {
                                window.sessionStorage.setItem(NAV_DIRECTION_KEY, 'forward');
                            }
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#525252] transition-all duration-200 hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-[0.98]"
                    >
                        Pencabutan Validitas
                    </Link>
                </div>

                {/* AREA KONTEN UTAMA (SLIDE + FADE) */}
                <div className={`${glideTransitionClass} space-y-5 sm:space-y-6`}>
                    {/* STATISTIC CARDS */}
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                        <StatCard
                            label="Total Kategori"
                            value={categories.length}
                            detail={`Terdaftar pada ${bidang}`}
                            icon="folder"
                        />
                        <StatCard
                            label="Kategori Aktif"
                            value={activeCategories.length}
                            detail="Dapat digunakan saat pengajuan"
                            icon="check"
                            tone="green"
                        />
                        <div className="col-span-2 lg:col-span-1">
                            <StatCard
                                label="Kategori Nonaktif"
                                value={inactiveCategories.length}
                                detail="Diarsipkan / tidak dapat dipilih"
                                icon="archive"
                                tone="red"
                            />
                        </div>
                    </div>

                    {/* CATEGORY TABLE CARD */}
                    <section className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
                        {/* FILTER, SEARCH, & TOMBOL TAMBAH KATEGORI */}
                        <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                            {/* SEGMENTED TAB SWITCHER DENGAN SLIDING PILL */}
                            <div
                                role="tablist"
                                aria-label="Filter status kategori dokumen"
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
                                    <span>Kategori Aktif</span>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] transition-colors duration-200 ${
                                            activeTab === 'active'
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#E5E7EB] text-[#262626]'
                                        }`}
                                    >
                                        {activeCategories.length}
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
                                    <span>Kategori Nonaktif</span>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] transition-colors duration-200 ${
                                            activeTab === 'inactive'
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#E5E7EB] text-[#262626]'
                                        }`}
                                    >
                                        {inactiveCategories.length}
                                    </span>
                                </button>
                            </div>

                            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                                <div className="relative w-full min-w-0 sm:w-64 lg:w-72">
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(event) => setSearchQuery(event.target.value)}
                                        placeholder="Cari nama kategori..."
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
                                    Tambah Kategori
                                </button>
                            </div>
                        </div>

                        {/* TAB PANEL CONTENT (DIRECTIONAL SLIDE + FADE) */}
                        <div role="tabpanel" className={tabPanelTransitionClass}>
                            {/* MOBILE CATEGORY CARDS */}
                            <div className="divide-y divide-[#E5E7EB] md:hidden">
                                {paginatedCategories.length > 0 ? (
                                    paginatedCategories.map((category) => (
                                        <article key={category.id} className="space-y-3 p-4">
                                            <div className="flex min-w-0 items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className="min-w-0">
                                                        <p className="break-words font-montserrat text-sm font-bold text-[#262626]">
                                                            {category.name}
                                                        </p>
                                                        <p className="mt-0.5 text-[11px] text-[#7F8C8D]">
                                                            {category.documents_count ?? 0} dokumen terkait
                                                        </p>
                                                    </div>
                                                </div>
                                                <ActionButton
                                                    category={category}
                                                    isOpen={activeDropdown === category.id}
                                                    onClick={(event) => toggleDropdown(category.id, event)}
                                                />
                                            </div>

                                            <p className="break-words text-xs leading-relaxed text-[#525252]">
                                                {category.description || '-'}
                                            </p>

                                            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F9FAFB] p-3 text-xs">
                                                <div className="min-w-0">
                                                    <dt className="text-[10px] text-[#7F8C8D]">Status</dt>
                                                    <dd className="mt-1">
                                                        <CategoryStatus isActive={category.is_active} />
                                                    </dd>
                                                </div>
                                                <div className="min-w-0">
                                                    <dt className="text-[10px] text-[#7F8C8D]">
                                                        {activeTab === 'active' ? 'Waktu Dibuat' : 'Waktu Dinonaktifkan'}
                                                    </dt>
                                                    <dd className="mt-1 break-words font-mono text-[10px] leading-4 text-[#525252]">
                                                        {activeTab === 'active'
                                                            ? category.created_at
                                                                ? new Date(category.created_at).toLocaleString('id-ID')
                                                                : '-'
                                                            : category.deactivated_at
                                                              ? new Date(category.deactivated_at).toLocaleString('id-ID')
                                                              : '-'}
                                                    </dd>
                                                </div>
                                            </dl>
                                        </article>
                                    ))
                                ) : (
                                    <div className="px-4 py-10 text-center">
                                        <p className="text-sm font-semibold text-[#262626]">Tidak ada kategori dokumen</p>
                                        <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau tab yang dipilih.</p>
                                    </div>
                                )}
                            </div>

                            {/* DESKTOP / TABLET TABLE */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full min-w-[820px] text-left text-xs font-dmsans">
                                    <thead className="bg-[#F5F5F5] font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                        <tr>
                                            <th className="px-6 py-3.5">Nama Kategori</th>
                                            <th className="px-6 py-3.5">Deskripsi</th>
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
                                        {paginatedCategories.length > 0 ? (
                                            paginatedCategories.map((category) => (
                                                <tr key={category.id} className="transition hover:bg-[#FCEBEC]/20">
                                                    <td className="px-6 py-4">
                                                        <div className="min-w-0">
                                                            <p className="font-montserrat font-bold text-[#262626]">
                                                                {category.name}
                                                            </p>
                                                            <p className="mt-0.5 text-[11px] text-[#7F8C8D]">
                                                                {category.documents_count ?? 0} dokumen terdaftar
                                                            </p>
                                                        </div>
                                                    </td>
                                                    <td className="max-w-xs px-6 py-4 text-[#525252]">
                                                        <p className="line-clamp-2">{category.description || '-'}</p>
                                                    </td>
                                                    {activeTab === 'active' ? (
                                                        <>
                                                            <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                                {category.created_at
                                                                    ? new Date(category.created_at).toLocaleString('id-ID')
                                                                    : '-'}
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <CategoryStatus isActive={category.is_active} />
                                                            </td>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <td className="px-6 py-4">
                                                                <CategoryStatus isActive={category.is_active} />
                                                            </td>
                                                            <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                                {category.deactivated_at
                                                                    ? new Date(category.deactivated_at).toLocaleString('id-ID')
                                                                    : '-'}
                                                            </td>
                                                        </>
                                                    )}
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex justify-end">
                                                            <ActionButton
                                                                category={category}
                                                                isOpen={activeDropdown === category.id}
                                                                onClick={(event) => toggleDropdown(category.id, event)}
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="py-12 text-center">
                                                    <p className="text-sm font-semibold text-[#262626]">Tidak ada kategori dokumen ditemukan.</p>
                                                    <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau tab yang dipilih.</p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* PAGINATION */}
                            <div className="flex flex-col gap-4 border-t border-[#E5E7EB] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                <p className="text-xs text-[#7F8C8D]">
                                    Menampilkan{' '}
                                    <span className="font-semibold text-[#262626]">{filteredCategories.length === 0 ? 0 : startIndex + 1}</span>{' '}
                                    hingga{' '}
                                    <span className="font-semibold text-[#262626]">{Math.min(startIndex + itemsPerPage, filteredCategories.length)}</span>{' '}
                                    dari <span className="font-semibold text-[#262626]">{filteredCategories.length}</span> kategori
                                </p>

                                {totalPages > 1 && (
                                    <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
                                        <span className="px-1 text-xs text-[#7F8C8D] sm:hidden">Halaman {currentPage} / {totalPages}</span>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage((previous) => Math.max(previous - 1, 1))}
                                            disabled={currentPage === 1}
                                            className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Sebelumnya
                                        </button>
                                        {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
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
                                            onClick={() => setCurrentPage((previous) => Math.min(previous + 1, totalPages))}
                                            disabled={currentPage === totalPages}
                                            className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Selanjutnya
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>

                {/* THREE-DOT ACTION MENU (SMOOTH SCALE + FADE) */}
                <AnimatedActionMenu
                    item={activeDropdownCategory}
                    position={dropdownPos}
                    widthClass="w-48"
                    onClose={closeDropdown}
                >
                    {(category) => (
                        <>
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => openDetailModal(category)}
                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                            >
                                <svg className="h-4 w-4 text-[#7F8C8D]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Lihat Detail
                            </button>
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => openEditModal(category)}
                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                            >
                                <svg className="h-4 w-4 text-[#7F8C8D]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                Edit Kategori
                            </button>
                            <hr className="my-1 border-[#E5E7EB]" />
                            {isCategoryActive(category) ? (
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => openStatusModal(category)}
                                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#D92020] transition hover:bg-[#D92020]/10"
                                >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                    </svg>
                                    Nonaktifkan Kategori
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => openStatusModal(category)}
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

            {/* MODAL TAMBAH / EDIT KATEGORI */}
            <AnimatedModal
                isOpen={showFormModal}
                disabled={processing}
                onClose={() => setShowFormModal(false)}
            >
                <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                    <div>
                        <h3 className="font-montserrat text-base font-bold text-[#262626]">
                            {selectedCategory ? 'Edit Kategori Dokumen' : 'Tambah Kategori Dokumen'}
                        </h3>
                        <p className="mt-1 text-xs text-[#7F8C8D]">
                            {selectedCategory
                                ? 'Perbarui informasi klasifikasi kategori dokumen.'
                                : `Tambahkan kategori dokumen baru untuk ${bidang}.`}
                        </p>
                    </div>

                    <button
                        type="button"
                        aria-label="Tutup modal"
                        disabled={processing}
                        onClick={() => setShowFormModal(false)}
                        className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626] disabled:opacity-50"
                    >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-[#262626]">
                            Nama Kategori <span className="text-[#D92020]">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="Contoh: Surat Keterangan Validasi"
                            className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                        />
                        {formErrors.name && (
                            <p className="mt-1 text-[11px] text-[#D92020]">{formErrors.name}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-[#262626]">
                            Deskripsi Kategori
                        </label>
                        <textarea
                            rows={3}
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Jelaskan kegunaan kategori dokumen ini..."
                            className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                        />
                    </div>

                    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end sm:gap-2.5">
                        <button
                            type="button"
                            disabled={processing}
                            onClick={() => setShowFormModal(false)}
                            className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] disabled:opacity-50 sm:w-auto"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] disabled:opacity-50 sm:w-auto"
                        >
                            {processing
                                ? 'Menyimpan...'
                                : selectedCategory
                                  ? 'Simpan Perubahan'
                                  : 'Simpan Kategori'}
                        </button>
                    </div>
                </form>
            </AnimatedModal>

            {/* MODAL DETAIL KATEGORI */}
            <AnimatedModal
                isOpen={showDetailModal && Boolean(selectedCategory)}
                onClose={() => setShowDetailModal(false)}
            >
                {selectedCategory && (
                    <>
                        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                            <div className="flex items-center gap-3.5">
                                <div className="min-w-0">
                                    <h3 className="break-words font-montserrat text-base font-bold text-[#262626]">
                                        {selectedCategory.name}
                                    </h3>
                                    <p className="text-xs text-[#7F8C8D]">{bidang}</p>
                                </div>
                            </div>

                            <button
                                type="button"
                                aria-label="Tutup detail"
                                onClick={() => setShowDetailModal(false)}
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                            >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="mt-5 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Nama Kategori</span>
                                <span className="font-semibold text-[#262626]">{selectedCategory.name}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Jumlah Dokumen</span>
                                <span className="font-semibold text-[#262626]">{selectedCategory.documents_count ?? 0} Dokumen</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Status</span>
                                <span className={`font-bold ${isCategoryActive(selectedCategory) ? 'text-[#1E8E3E]' : 'text-[#D92020]'}`}>
                                    {isCategoryActive(selectedCategory) ? 'Aktif' : 'Nonaktif'}
                                </span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Waktu Dibuat</span>
                                <span className="font-mono text-[#262626]">
                                    {selectedCategory.created_at ? new Date(selectedCategory.created_at).toLocaleString('id-ID') : '-'}
                                </span>
                            </div>
                            {!isCategoryActive(selectedCategory) && selectedCategory.deactivated_at && (
                                <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                    <span className="text-[#7F8C8D]">Dinonaktifkan Pada</span>
                                    <span className="font-mono font-semibold text-[#D92020]">
                                        {new Date(selectedCategory.deactivated_at).toLocaleString('id-ID')}
                                    </span>
                                </div>
                            )}
                            <div className="flex flex-col gap-1">
                                <span className="text-[#7F8C8D]">Deskripsi</span>
                                <span className="leading-5 text-[#262626]">{selectedCategory.description || '-'}</span>
                            </div>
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
                    </>
                )}
            </AnimatedModal>

            {/* MODAL KONFIRMASI NONAKTIFKAN / AKTIFKAN KATEGORI */}
            <AnimatedModal
                isOpen={showStatusModal && Boolean(selectedCategory)}
                disabled={processing}
                onClose={() => setShowStatusModal(false)}
            >
                {selectedCategory && (
                    <>
                        <div className="flex items-start gap-3.5">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${isCategoryActive(selectedCategory) ? 'bg-[#FCEBEC] text-[#D92020]' : 'bg-[#E6F4EA] text-[#1E8E3E]'}`}>
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                    {isCategoryActive(selectedCategory) ? 'Nonaktifkan Kategori Dokumen?' : 'Aktifkan Kembali Kategori?'}
                                </h3>
                                <p className="mt-1.5 text-xs leading-5 text-[#7F8C8D]">
                                    {isCategoryActive(selectedCategory)
                                        ? `Kategori ${selectedCategory.name} akan dinonaktifkan dan tidak dapat dipilih untuk dokumen baru.`
                                        : `Kategori ${selectedCategory.name} akan diaktifkan kembali dan tersedia untuk pengajuan dokumen.`}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end sm:gap-2.5">
                            <button
                                type="button"
                                disabled={processing}
                                onClick={() => setShowStatusModal(false)}
                                className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] disabled:opacity-50 sm:w-auto"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={processing}
                                onClick={handleConfirmStatus}
                                className={`w-full rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${
                                    isCategoryActive(selectedCategory)
                                        ? 'bg-[#D92020] hover:bg-[#B51A1A]'
                                        : 'bg-[#1E8E3E] hover:bg-[#166E2E]'
                                }`}
                            >
                                {processing
                                    ? 'Memproses...'
                                    : isCategoryActive(selectedCategory)
                                      ? 'Ya, Nonaktifkan'
                                      : 'Ya, Aktifkan'}
                            </button>
                        </div>
                    </>
                )}
            </AnimatedModal>
        </>
    );
}

DocumentCategoriesIndex.layout = (page) => <AdminLayout>{page}</AdminLayout>;

export default DocumentCategoriesIndex;