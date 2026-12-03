import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { PageHeader } from '@/Components/AdminUI';
import StatCard from '@/Components/StatCard';

const NAV_DIRECTION_KEY = 'sivalden_doc_mgmt_nav_dir';

const isDocumentValid = (doc) => !doc?.is_revoked;

function AnimatedModal({ isOpen, onClose, disabled = false, maxWidthClass = 'max-w-md', children }) {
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

function AnimatedActionMenu({ item, position, widthClass = 'w-52', onClose, children }) {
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

function DocumentValidityStatus({ isRevoked }) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                !isRevoked
                    ? 'bg-[#1E8E3E]/10 text-[#1E8E3E]'
                    : 'bg-[#D92020]/10 text-[#D92020]'
            }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${
                    !isRevoked ? 'bg-[#1E8E3E]' : 'bg-[#D92020]'
                }`}
            />
            {!isRevoked ? 'Valid' : 'Dicabut'}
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

    if (type === 'revoked') {
        return (
            <svg {...common}>
                <path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
        );
    }

    return (
        <svg {...common}>
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
    );
}


function ActionButton({ document, isOpen = false, onClick }) {
    return (
        <button
            type="button"
            aria-label={`Aksi untuk ${document.title}`}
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

function DocumentRevocationsIndex({ documents = [], bidang: propBidang = null }) {
    const { auth, flash } = usePage().props;
    const bidang = propBidang || auth?.user?.bidang || auth?.user?.division || 'Bidang Statistik';

    const [slideDirection] = useState(() => {
        if (typeof window === 'undefined') return 'neutral';
        const direction = window.sessionStorage.getItem(NAV_DIRECTION_KEY) || 'neutral';
        window.sessionStorage.removeItem(NAV_DIRECTION_KEY);
        return direction;
    });
    const [isEntered, setIsEntered] = useState(false);

    const [mounted, setMounted] = useState(false);
    const [toast, setToast] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState('valid');
    const [tabSlideDirection, setTabSlideDirection] = useState('forward');
    const [isTabEntered, setIsTabEntered] = useState(true);
    const tabFrameRef = useRef({ frame1: 0, frame2: 0 });
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const [activeDropdown, setActiveDropdown] = useState(null);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
    const [selectedDocument, setSelectedDocument] = useState(null);

    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showRevokeModal, setShowRevokeModal] = useState(false);
    const [revokeReason, setRevokeReason] = useState('');
    const [revokeError, setRevokeError] = useState('');
    const [processing, setProcessing] = useState(false);
    const [copiedField, setCopiedField] = useState(null);
    const copyTimerRef = useRef(null);

    useEffect(() => {
        setMounted(true);

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setIsEntered(true);
            return () => {
                window.clearTimeout(copyTimerRef.current);
            };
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
            window.clearTimeout(copyTimerRef.current);
        };
    }, []);

    useEffect(() => {
        if (flash?.success) {
            setToast({
                id: Date.now(),
                type: 'success',
                message: flash.success,
            });
        } else if (flash?.error) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: flash.error,
            });
        }
    }, [flash]);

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

        setTabSlideDirection(nextTab === 'revoked' ? 'forward' : 'backward');
        setIsTabEntered(false);
        setActiveTab(nextTab);

        tabFrameRef.current.frame1 = window.requestAnimationFrame(() => {
            tabFrameRef.current.frame2 = window.requestAnimationFrame(() => {
                setIsTabEntered(true);
            });
        });
    };

    const initialOffsetClass =
        slideDirection === 'forward'
            ? 'opacity-0 translate-x-6'
            : slideDirection === 'backward'
              ? 'opacity-0 -translate-x-6'
              : 'opacity-0 translate-y-2.5';

    const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'opacity-100 translate-x-0 translate-y-0' : initialOffsetClass
    }`;

    const tabPanelTransitionClass = isTabEntered
        ? 'transform-gpu opacity-100 translate-x-0 transition-[transform,opacity] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
        : `transform-gpu opacity-0 transition-none ${
              tabSlideDirection === 'forward' ? 'translate-x-5' : '-translate-x-5'
          }`;

    const validDocuments = documents.filter((doc) => isDocumentValid(doc));
    const revokedDocuments = documents.filter((doc) => !isDocumentValid(doc));
    const currentDocuments = activeTab === 'valid' ? validDocuments : revokedDocuments;

    const filteredDocuments = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();

        return currentDocuments.filter((doc) => {
            if (!keyword) return true;

            return [doc.document_number, doc.title, doc.category_name, doc.signer_name]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(keyword));
        });
    }, [currentDocuments, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredDocuments.length / itemsPerPage));
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedDocuments = filteredDocuments.slice(startIndex, startIndex + itemsPerPage);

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
            left: Math.min(Math.max(16, rect.right - 208), Math.max(16, window.innerWidth - 224)),
        });
        setActiveDropdown(id);
    };

    const activeDropdownDocument = useMemo(
        () => documents.find((item) => item.id === activeDropdown) || null,
        [documents, activeDropdown]
    );

    const detailDocument = useMemo(() => {
        if (!selectedDocument) return null;
        return documents.find((doc) => doc.id === selectedDocument.id) || selectedDocument;
    }, [documents, selectedDocument]);

    const detailHash = String(detailDocument?.hash ?? detailDocument?.file_hash ?? '').trim();
    const detailSignature = String(detailDocument?.signature ?? detailDocument?.file_signature ?? '').trim();

    const closeDetailModal = () => {
        setShowDetailModal(false);
        setCopiedField(null);
        window.clearTimeout(copyTimerRef.current);
    };

    const handleCopyCryptoValue = async (field, value) => {
        const normalized = String(value ?? '').trim();
        if (!normalized || typeof navigator === 'undefined' || !navigator.clipboard) return;

        try {
            await navigator.clipboard.writeText(normalized);
            setCopiedField(field);
            window.clearTimeout(copyTimerRef.current);
            copyTimerRef.current = window.setTimeout(() => {
                setCopiedField((current) => (current === field ? null : current));
            }, 2000);
        } catch {
            // Abaikan jika izin clipboard dibatasi browser
        }
    };

    const openDetailModal = (document) => {
        setSelectedDocument(document);
        setCopiedField(null);
        window.clearTimeout(copyTimerRef.current);
        setShowDetailModal(true);
        closeDropdown();
    };

    const openRevokeModal = (document) => {
        setSelectedDocument(document);
        setRevokeReason('');
        setRevokeError('');
        setShowRevokeModal(true);
        closeDropdown();
    };

    const handleConfirmRevoke = (event) => {
        event.preventDefault();
        if (!selectedDocument || processing) return;

        const trimmedReason = revokeReason.trim();
        if (!trimmedReason) {
            setRevokeError('Alasan pencabutan validitas wajib diisi.');
            return;
        }

        setProcessing(true);
        setRevokeError('');
        setToast({
            id: Date.now(),
            type: 'loading',
            message: `Sedang mencabut validitas dokumen ${selectedDocument.document_number}...`,
        });

        router.patch(
            route('admin.document-management.revocations.revoke', selectedDocument.id),
            { revoked_reason: trimmedReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setShowRevokeModal(false);
                    setSelectedDocument(null);
                    setRevokeReason('');
                },
                onError: (errors) => {
                    const errorMessage = errors.revoked_reason || 'Gagal mencabut validitas dokumen.';
                    setRevokeError(errorMessage);
                    setToast({
                        id: Date.now(),
                        type: 'error',
                        message: errorMessage,
                    });
                },
                onFinish: () => setProcessing(false),
            }
        );
    };

    return (
        <>
            <Head title="Pencabutan Validitas Dokumen - SIVALDEN" />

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
                        title="Pencabutan Validitas Dokumen"
                        description={`Pantau status tanda tangan digital dokumen  pada ${bidang} dan pencabutan validitas apabila ditemukan kesalahan.`}
                    />
                </div>

                {/* SUB-NAVIGASI MODUL MANAJEMEN DOKUMEN (ANCHORED) */}
                <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] pb-3">
                    <Link
                        href="/admin/document-management/categories"
                        preserveScroll
                        onClick={() => {
                            if (typeof window !== 'undefined') {
                                window.sessionStorage.setItem(NAV_DIRECTION_KEY, 'backward');
                            }
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#525252] transition-all duration-200 hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-[0.98]"
                    >
                        Kategori Dokumen
                    </Link>
                    <Link
                        href="/admin/document-management/revocations"
                        preserveScroll
                        className="inline-flex items-center gap-2 rounded-lg bg-[#8B0F14] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200"
                    >
                        Pencabutan Dokumen
                    </Link>
                </div>

                {/* AREA KONTEN UTAMA (SLIDE + FADE) */}
                <div className={`${glideTransitionClass} space-y-5 sm:space-y-6`}>
                    {/* STATISTIC CARDS */}
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                        <StatCard
                            index={0}
                            label="Total Dokumen"
                            value={documents.length}
                            detail={`Tercatat pada ${bidang}`}
                            icon={<StatIcon type="document" />}
                        />
                        <StatCard
                            index={1}
                            label="Dokumen Valid"
                            value={validDocuments.length}
                            detail="Tanda tangan aktif & terverifikasi"
                            icon={<StatIcon type="check" />}
                            tone="green"
                        />
                        <div className="col-span-2 lg:col-span-1">
                            <StatCard
                                index={2}
                                label="Dokumen Dicabut"
                                value={revokedDocuments.length}
                                detail="Validitas tanda tangan dibatalkan"
                                icon={<StatIcon type="revoked" />}
                                tone="red"
                            />
                        </div>
                    </div>

                    {/* DOCUMENT TABLE CARD */}
                    <section className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
                        {/* FILTER & SEARCH BAR */}
                        <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                            {/* SEGMENTED TAB SWITCHER DENGAN SLIDING PILL */}
                            <div
                                role="tablist"
                                aria-label="Filter status validitas dokumen"
                                className="relative grid min-w-0 grid-cols-2 rounded-[10px] bg-[#F5F5F5] p-1 min-[480px]:inline-grid"
                            >
                                <span
                                    aria-hidden="true"
                                    className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-[7px] shadow-sm transform-gpu transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                                        activeTab === 'valid'
                                            ? 'translate-x-0 bg-[#1E8E3E]'
                                            : 'translate-x-full bg-[#D92020]'
                                    }`}
                                />
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'valid'}
                                    onClick={() => switchTab('valid')}
                                    className={`relative z-10 flex w-full items-center justify-center gap-2 rounded-[7px] px-3 py-1.5 text-xs font-bold transition-colors duration-200 min-[480px]:px-4 ${
                                        activeTab === 'valid'
                                            ? 'text-white'
                                            : 'text-[#7F8C8D] hover:text-[#262626]'
                                    }`}
                                >
                                    <span>Dokumen Valid</span>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] transition-colors duration-200 ${
                                            activeTab === 'valid'
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#E5E7EB] text-[#262626]'
                                        }`}
                                    >
                                        {validDocuments.length}
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'revoked'}
                                    onClick={() => switchTab('revoked')}
                                    className={`relative z-10 flex w-full items-center justify-center gap-2 rounded-[7px] px-3 py-1.5 text-xs font-bold transition-colors duration-200 min-[480px]:px-4 ${
                                        activeTab === 'revoked'
                                            ? 'text-white'
                                            : 'text-[#7F8C8D] hover:text-[#262626]'
                                    }`}
                                >
                                    <span>Dokumen Dicabut</span>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] transition-colors duration-200 ${
                                            activeTab === 'revoked'
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#E5E7EB] text-[#262626]'
                                        }`}
                                    >
                                        {revokedDocuments.length}
                                    </span>
                                </button>
                            </div>

                            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                                <div className="relative w-full min-w-0 sm:w-72 lg:w-80">
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(event) => setSearchQuery(event.target.value)}
                                        placeholder="Cari nomor dokumen, judul, penandatangan..."
                                        className="w-full rounded-[8px] border border-[#E5E7EB] bg-[#F5F5F5] py-2 pl-9 pr-3 text-xs text-[#262626] outline-none transition focus:border-[#8B0F14] focus:bg-white focus:ring-1 focus:ring-[#8B0F14]"
                                    />
                                    <svg className="absolute left-3 top-2.5 h-4 w-4 text-[#7F8C8D]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                            </div>
                        </div>

                        {/* TAB PANEL CONTENT (DIRECTIONAL SLIDE + FADE) */}
                        <div role="tabpanel" className={tabPanelTransitionClass}>
                            {/* MOBILE DOCUMENT CARDS */}
                            <div className="divide-y divide-[#E5E7EB] md:hidden">
                                {paginatedDocuments.length > 0 ? (
                                    paginatedDocuments.map((doc) => (
                                        <article key={doc.id} className="space-y-3 p-4">
                                            <div className="flex min-w-0 items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                                                        <StatIcon type="document" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-mono text-[11px] font-semibold text-[#8B0F14]">
                                                            {doc.document_number}
                                                        </p>
                                                        <p className="mt-0.5 break-words font-montserrat text-sm font-bold text-[#262626]">
                                                            {doc.title}
                                                        </p>
                                                        <p className="mt-0.5 text-[11px] text-[#7F8C8D]">
                                                            Penandatangan: {doc.signer_name}
                                                        </p>
                                                    </div>
                                                </div>
                                                <ActionButton
                                                    document={doc}
                                                    isOpen={activeDropdown === doc.id}
                                                    onClick={(event) => toggleDropdown(doc.id, event)}
                                                />
                                            </div>

                                            <div className="flex flex-wrap gap-2">
                                                <span className="inline-flex max-w-full break-words rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                    {doc.category_name}
                                                </span>
                                            </div>

                                            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F9FAFB] p-3 text-xs">
                                                <div className="min-w-0">
                                                    <dt className="text-[10px] text-[#7F8C8D]">Status Validitas</dt>
                                                    <dd className="mt-1">
                                                        <DocumentValidityStatus isRevoked={doc.is_revoked} />
                                                    </dd>
                                                </div>
                                                <div className="min-w-0">
                                                    <dt className="text-[10px] text-[#7F8C8D]">
                                                        {activeTab === 'valid' ? 'Waktu Ditandatangani' : 'Waktu Dicabut'}
                                                    </dt>
                                                    <dd className="mt-1 break-words font-mono text-[10px] leading-4 text-[#525252]">
                                                        {activeTab === 'valid'
                                                            ? doc.signed_at
                                                                ? new Date(doc.signed_at).toLocaleString('id-ID')
                                                                : '-'
                                                            : doc.revoked_at
                                                              ? new Date(doc.revoked_at).toLocaleString('id-ID')
                                                              : '-'}
                                                    </dd>
                                                </div>
                                            </dl>
                                        </article>
                                    ))
                                ) : (
                                    <div className="px-4 py-10 text-center">
                                        <p className="text-sm font-semibold text-[#262626]">Tidak ada dokumen</p>
                                        <p className="mt-1 text-xs text-[#7F8C8D]">Coba ubah kata kunci atau tab yang dipilih.</p>
                                    </div>
                                )}
                            </div>

                            {/* DESKTOP / TABLET TABLE */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full min-w-[820px] text-left text-xs font-dmsans">
                                    <thead className="bg-[#F5F5F5] font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                        <tr>
                                            <th className="px-6 py-3.5">Dokumen</th>
                                            <th className="px-6 py-3.5">Kategori</th>
                                            <th className="px-6 py-3.5">Penandatangan</th>
                                            {activeTab === 'valid' ? (
                                                <>
                                                    <th className="px-6 py-3.5">Waktu Ditandatangani</th>
                                                    <th className="px-6 py-3.5">Status</th>
                                                </>
                                            ) : (
                                                <>
                                                    <th className="px-6 py-3.5">Status</th>
                                                    <th className="px-6 py-3.5">Waktu Dicabut</th>
                                                </>
                                            )}
                                            <th className="px-6 py-3.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#E5E7EB] bg-white">
                                        {paginatedDocuments.length > 0 ? (
                                            paginatedDocuments.map((doc) => (
                                                <tr key={doc.id} className="transition hover:bg-[#FCEBEC]/20">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                                                                <StatIcon type="document" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="font-montserrat font-bold text-[#262626]">
                                                                    {doc.title}
                                                                </p>
                                                                <p className="mt-0.5 font-mono text-[11px] text-[#7F8C8D]">
                                                                    {doc.document_number}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="inline-flex max-w-[180px] rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                            {doc.category_name}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-[#525252]">
                                                        {doc.signer_name}
                                                    </td>
                                                    {activeTab === 'valid' ? (
                                                        <>
                                                            <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                                {doc.signed_at
                                                                    ? new Date(doc.signed_at).toLocaleString('id-ID')
                                                                    : '-'}
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <DocumentValidityStatus isRevoked={doc.is_revoked} />
                                                            </td>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <td className="px-6 py-4">
                                                                <DocumentValidityStatus isRevoked={doc.is_revoked} />
                                                            </td>
                                                            <td className="whitespace-nowrap px-6 py-4 font-mono text-[11px] text-[#7F8C8D]">
                                                                {doc.revoked_at
                                                                    ? new Date(doc.revoked_at).toLocaleString('id-ID')
                                                                    : '-'}
                                                            </td>
                                                        </>
                                                    )}
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex justify-end">
                                                            <ActionButton
                                                                document={doc}
                                                                isOpen={activeDropdown === doc.id}
                                                                onClick={(event) => toggleDropdown(doc.id, event)}
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={6} className="py-12 text-center">
                                                    <p className="text-sm font-semibold text-[#262626]">Tidak ada dokumen ditemukan.</p>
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
                                    <span className="font-semibold text-[#262626]">{filteredDocuments.length === 0 ? 0 : startIndex + 1}</span>{' '}
                                    hingga{' '}
                                    <span className="font-semibold text-[#262626]">{Math.min(startIndex + itemsPerPage, filteredDocuments.length)}</span>{' '}
                                    dari <span className="font-semibold text-[#262626]">{filteredDocuments.length}</span> dokumen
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
                    item={activeDropdownDocument}
                    position={dropdownPos}
                    widthClass="w-52"
                    onClose={closeDropdown}
                >
                    {(doc) => (
                        <>
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => openDetailModal(doc)}
                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                            >
                                <svg className="h-4 w-4 text-[#7F8C8D]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Lihat Detail Dokumen
                            </button>
                            {!doc.is_revoked && (
                                <>
                                    <hr className="my-1 border-[#E5E7EB]" />
                                    <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => openRevokeModal(doc)}
                                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-[#D92020] transition hover:bg-[#D92020]/10"
                                    >
                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                        </svg>
                                        Cabut Validitas (Revoke)
                                    </button>
                                </>
                            )}
                        </>
                    )}
                </AnimatedActionMenu>
            </div>

            {/* MODAL DETAIL DOKUMEN */}
            <AnimatedModal
                isOpen={showDetailModal && Boolean(detailDocument)}
                maxWidthClass="max-w-xl"
                onClose={closeDetailModal}
            >
                {detailDocument && (
                    <>
                        {/* HEADER MODAL */}
                        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                            <div className="flex items-center gap-3.5">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14] shadow-sm">
                                    <StatIcon type="document" />
                                </div>
                                <div className="min-w-0">
                                    <p className="font-mono text-xs font-semibold text-[#8B0F14]">
                                        {detailDocument.document_number}
                                    </p>
                                    <h3 className="break-words font-montserrat text-base font-bold text-[#262626]">
                                        {detailDocument.title}
                                    </h3>
                                </div>
                            </div>

                            <button
                                type="button"
                                aria-label="Tutup detail"
                                onClick={closeDetailModal}
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                            >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* BLOK 1: INFORMASI UMUM DOKUMEN */}
                        <div className="mt-5 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Nomor Dokumen</span>
                                <span className="font-mono font-semibold text-[#262626]">{detailDocument.document_number}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Kategori</span>
                                <span className="font-semibold uppercase text-[#262626]">{detailDocument.category_name}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Bidang</span>
                                <span className="font-semibold uppercase text-[#262626]">{bidang}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Penandatangan</span>
                                <span className="font-semibold text-[#262626]">{detailDocument.signer_name}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Waktu Ditandatangani</span>
                                <span className="font-mono text-[#262626]">
                                    {detailDocument.signed_at ? new Date(detailDocument.signed_at).toLocaleString('id-ID') : '-'}
                                </span>
                            </div>
                            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Status Validitas</span>
                                <DocumentValidityStatus isRevoked={detailDocument.is_revoked} />
                            </div>
                        </div>

                        {/* BLOK 2: NILAI HASH & SIGNATURE */}
                        <div className="mt-4 space-y-3.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
                            <p className="font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                Verifikasi Kriptografi Dokumen
                            </p>

                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <label className="block text-[11px] font-semibold text-[#525252]">
                                        Nilai Hash (SHA-256)
                                    </label>
                                    {detailHash && (
                                        <button
                                            type="button"
                                            onClick={() => handleCopyCryptoValue('hash', detailHash)}
                                            className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#525252] transition hover:border-[#8B0F14]/30 hover:text-[#8B0F14] active:scale-95"
                                        >
                                            {copiedField === 'hash' ? 'Tersalin' : 'Salin'}
                                        </button>
                                    )}
                                </div>
                                <div className="mt-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-[11px] leading-relaxed text-[#262626] break-all select-all">
                                    {detailHash || '-'}
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <label className="block text-[11px] font-semibold text-[#525252]">
                                        Nilai Signature (EdDSA)
                                    </label>
                                    {detailSignature && (
                                        <button
                                            type="button"
                                            onClick={() => handleCopyCryptoValue('signature', detailSignature)}
                                            className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#525252] transition hover:border-[#8B0F14]/30 hover:text-[#8B0F14] active:scale-95"
                                        >
                                            {copiedField === 'signature' ? 'Tersalin' : 'Salin'}
                                        </button>
                                    )}
                                </div>
                                <div className="mt-1.5 max-h-28 overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-[11px] leading-relaxed text-[#262626] break-all select-all">
                                    {detailSignature || '-'}
                                </div>
                            </div>
                        </div>

                        {/* BLOK 3: FORM INFORMASI PENCABUTAN (MUNCUL JIKA DOKUMEN SUDAH DICABUT) */}
                        {detailDocument.is_revoked && (
                            <div className="mt-4 space-y-3.5 rounded-xl border border-[#D92020]/25 bg-[#FDECEC]/40 p-4 text-xs">
                                <div className="flex items-center gap-2 border-b border-[#D92020]/15 pb-2.5">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#D92020]/10 text-[#D92020]">
                                        <StatIcon type="revoked" />
                                    </span>
                                    <p className="font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#D92020]">
                                        Informasi Pencabutan Validitas
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-[#525252]">
                                            Waktu Dicabut (revoked_at)
                                        </label>
                                        <div className="mt-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-[11px] font-semibold text-[#D92020]">
                                            {detailDocument.revoked_at
                                                ? new Date(detailDocument.revoked_at).toLocaleString('id-ID')
                                                : '-'}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-semibold text-[#525252]">
                                            Dicabut Oleh (revoked_by)
                                        </label>
                                        <div className="mt-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#262626]">
                                            {detailDocument.revoked_by || '-'}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[11px] font-semibold text-[#525252]">
                                        Alasan Pencabutan (revoked_reason)
                                    </label>
                                    <div className="mt-1.5 min-h-[68px] rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs leading-5 text-[#262626] break-words">
                                        {detailDocument.revoked_reason || '-'}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* FOOTER MODAL */}
                        <div className="mt-5 flex justify-end border-t border-[#E5E7EB] pt-4">
                            <button
                                type="button"
                                onClick={closeDetailModal}
                                className="w-full rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#6B0A0F] sm:w-auto"
                            >
                                Tutup
                            </button>
                        </div>
                    </>
                )}
            </AnimatedModal>

            {/* MODAL KONFIRMASI PENCABUTAN VALIDITAS DOKUMEN */}
            <AnimatedModal
                isOpen={showRevokeModal && Boolean(selectedDocument)}
                disabled={processing}
                onClose={() => setShowRevokeModal(false)}
            >
                {selectedDocument && (
                    <>
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FCEBEC] text-[#D92020]">
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                    Cabut Validitas Dokumen?
                                </h3>
                                <p className="mt-1.5 text-xs leading-5 text-[#7F8C8D]">
                                    Tanda tangan digital pada dokumen{' '}
                                    <span className="font-mono font-semibold text-[#262626]">
                                        {selectedDocument.document_number}
                                    </span>{' '}
                                    akan dibatalkan secara permanen dan status verifikasi publik akan berubah menjadi tidak valid.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleConfirmRevoke} className="mt-5">
                            <div>
                                <label className="block text-xs font-semibold text-[#262626]">
                                    Alasan Pencabutan <span className="text-[#D92020]">*</span>
                                </label>
                                <textarea
                                    rows={3}
                                    value={revokeReason}
                                    onChange={(e) => {
                                        setRevokeReason(e.target.value);
                                        if (revokeError) setRevokeError('');
                                    }}
                                    placeholder="Tuliskan alasan pencabutan validitas dokumen secara jelas..."
                                    className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#D92020] focus:outline-none focus:ring-1 focus:ring-[#D92020]"
                                />
                                {revokeError && (
                                    <p className="mt-1 text-[11px] text-[#D92020]">{revokeError}</p>
                                )}
                            </div>

                            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end sm:gap-2.5">
                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => setShowRevokeModal(false)}
                                    className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] disabled:opacity-50 sm:w-auto"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-lg bg-[#D92020] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#B51A1A] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                >
                                    {processing ? 'Memproses...' : 'Ya, Cabut Validitas'}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </AnimatedModal>
        </>
    );
}

DocumentRevocationsIndex.layout = (page) => <AdminLayout>{page}</AdminLayout>;

export default DocumentRevocationsIndex;