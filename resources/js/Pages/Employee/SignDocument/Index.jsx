import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, router, usePage } from '@inertiajs/react';
import EmployeeLayout from '@/Layouts/EmployeeLayout';
import { Icon, PageHeader, PanelHeader, StatusBadge } from '@/Components/EmployeeUI';

const MAX_BATCH_FILES = 10;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per berkas
const DOWNLOAD_RETENTION_HOURS = 72; // 3 hari dalam satuan jam
const DOWNLOAD_RETENTION_MS = DOWNLOAD_RETENTION_HOURS * 60 * 60 * 1000;
const ACCEPTED_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'csv'];
const ACCEPTED_MIME_TYPES = new Set([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'application/csv',
    'text/comma-separated-values',
    'application/vnd.ms-excel',
]);

const STATUS_FILTER_OPTIONS = [
    { value: 'semua', label: 'Semua Status' },
    { value: 'Valid', label: 'Valid' },
    { value: 'Menunggu', label: 'Menunggu' },
    { value: 'Diproses', label: 'Diproses' },
    { value: 'Gagal', label: 'Gagal' },
    { value: 'Dicabut', label: 'Dicabut' },
];

const INDONESIAN_MONTHS = {
    jan: 0,
    januari: 0,
    feb: 1,
    februari: 1,
    mar: 2,
    maret: 2,
    apr: 3,
    april: 3,
    mei: 4,
    jun: 5,
    juni: 5,
    jul: 6,
    juli: 6,
    agu: 7,
    agt: 7,
    agustus: 7,
    sep: 8,
    sept: 8,
    september: 8,
    okt: 9,
    oktober: 9,
    nov: 10,
    november: 10,
    des: 11,
    desember: 11,
};

function getFileExtension(filename) {
    const parts = String(filename || '').toLowerCase().split('.');
    return parts.length > 1 ? parts.pop() : '';
}

function isSupportedDocumentFile(file) {
    const ext = getFileExtension(file?.name);
    if (ACCEPTED_EXTENSIONS.includes(ext)) return true;
    if (file?.type && ACCEPTED_MIME_TYPES.has(file.type)) return true;
    return false;
}

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / Math.pow(1024, exponent);
    return `${value.toFixed(exponent === 0 ? 0 : 2).replace('.', ',')} ${units[exponent]}`;
}

function formatTitleFromFilename(filename) {
    return String(filename || '')
        .replace(/\.(pdf|docx|xlsx|csv)$/i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseFlexibleDate(value) {
    if (!value) return null;
    const direct = new Date(value);
    if (!Number.isNaN(direct.getTime())) return direct;

    const match = String(value)
        .trim()
        .match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:[,\s]+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?)?/);
    if (!match) return null;

    const day = Number(match[1]);
    const monthIndex = INDONESIAN_MONTHS[match[2].toLowerCase()];
    const year = Number(match[3]);
    const hour = match[4] !== undefined ? Number(match[4]) : 0;
    const minute = match[5] !== undefined ? Number(match[5]) : 0;
    const second = match[6] !== undefined ? Number(match[6]) : 0;

    if (monthIndex === undefined) return null;
    const parsed = new Date(year, monthIndex, day, hour, minute, second);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getDownloadExpiryInfo(doc, nowMs = Date.now()) {
    if (!doc) return null;

    let expiryDate = null;
    if (doc.download_expires_at || doc.expires_at) {
        expiryDate = parseFlexibleDate(doc.download_expires_at || doc.expires_at);
    } else {
        const signedDate = parseFlexibleDate(doc.signed_at_iso || doc.signed_at);
        if (signedDate) {
            expiryDate = new Date(signedDate.getTime() + DOWNLOAD_RETENTION_MS);
        }
    }

    if (!expiryDate) {
        return {
            formatted: `${DOWNLOAD_RETENTION_HOURS} jam sejak waktu sign`,
            remainingText: null,
            isExpired: false,
        };
    }

    const formatted = expiryDate.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    const diffMs = expiryDate.getTime() - nowMs;
    if (diffMs <= 0) {
        return {
            formatted,
            remainingText: '0 jam 00 mnt 00 dtk',
            isExpired: true,
        };
    }

    const totalHours = Math.floor(diffMs / 3600000);
    const minutes = Math.floor((diffMs % 3600000) / 60000);
    const seconds = Math.floor((diffMs % 60000) / 1000);

    const remainingText = `${totalHours} jam ${String(minutes).padStart(2, '0')} mnt ${String(seconds).padStart(2, '0')} dtk`;

    return {
        formatted,
        remainingText,
        isExpired: false,
    };
}

function FileFormatBadge({ filename, extension }) {
    const ext = String(extension || getFileExtension(filename) || 'FILE').toUpperCase();
    const styles = {
        PDF: 'bg-[#FCEBEC] text-[#8B0F14] ring-1 ring-inset ring-[#8B0F14]/20',
        DOCX: 'bg-[#EEF2FF] text-[#3730A3] ring-1 ring-inset ring-[#3730A3]/20',
        XLSX: 'bg-[#E6F4EA] text-[#1E8E3E] ring-1 ring-inset ring-[#1E8E3E]/20',
        CSV: 'bg-[#E8F1FD] text-[#1A56DB] ring-1 ring-inset ring-[#1A56DB]/20',
    };

    return (
        <span
            className={`inline-flex shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wide ${
                styles[ext] || 'bg-[#F3F4F6] text-[#525252]'
            }`}
        >
            {ext}
        </span>
    );
}

function DownloadIcon({ className = 'h-3.5 w-3.5' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4"
            />
        </svg>
    );
}

function PencilEditIcon({ className = 'h-3.5 w-3.5' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125"
            />
        </svg>
    );
}

function MoreDotsIcon({ className = 'h-4 w-4' }) {
    return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
            <circle cx="12" cy="5" r="1.75" />
            <circle cx="12" cy="12" r="1.75" />
            <circle cx="12" cy="19" r="1.75" />
        </svg>
    );
}

function AnimatedModal({ isOpen, onClose, disabled = false, maxWidthClass = 'max-w-lg', children }) {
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

function LoadingSpinner({ className = 'h-4 w-4 text-white' }) {
    return (
        <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
    );
}

export default function SignDocumentIndex({
    categories = [],
    documents = [],
    has_pending_documents: hasPendingDocuments = false,
}) {
    const { props } = usePage();
    const user = props.auth?.user || {};
    const displayName = user.name || user.username || 'Pegawai';
    const bidang = typeof user.bidang === 'object' ? user.bidang?.name || 'Bidang' : user.bidang || 'Bidang';

    const [isEntered, setIsEntered] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [toast, setToast] = useState(null);
    const [nowMs, setNowMs] = useState(() => Date.now());

    // Form & Antrean Batch Upload (Default kategori kosong agar user wajib memilih)
    const fileInputRef = useRef(null);
    const [activeStep, setActiveStep] = useState(1); // Khusus tampilan mobile (< lg)
    const [selectedCategoryId, setSelectedCategoryId] = useState('');
    const [queuedFiles, setQueuedFiles] = useState([]);
    const [isDragging, setIsDragging] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [formErrors, setFormErrors] = useState({});

    // Filter, Search, Paginasi, Modal Detail & Dropdown Titik 3
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('semua');
    const [currentPage, setCurrentPage] = useState(1);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [openActionMenu, setOpenActionMenu] = useState(null);
    const itemsPerPage = 5;

    useEffect(() => {
        if (selectedCategoryId && !categories.some((c) => String(c.id) === String(selectedCategoryId))) {
            setSelectedCategoryId('');
        }
    }, [categories, selectedCategoryId]);

    useEffect(() => {
        if (props.flash?.error) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: props.flash.error,
            });
        }
    }, [props.flash?.error]);

    useEffect(() => {
        setMounted(true);
        if (typeof window === 'undefined') return undefined;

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

    // Live countdown timer setiap 1 detik saat menu titik 3 atau modal detail terbuka
    useEffect(() => {
        if (!openActionMenu && !selectedDocument) return undefined;

        setNowMs(Date.now());
        const timerId = window.setInterval(() => {
            setNowMs(Date.now());
        }, 1000);

        return () => window.clearInterval(timerId);
    }, [openActionMenu, selectedDocument]);

    // Auto-polling status selama masih ada dokumen yang diproses Queue Worker
    useEffect(() => {
        if (!hasPendingDocuments) return undefined;

        const intervalId = window.setInterval(() => {
            router.reload({
                only: ['documents', 'has_pending_documents'],
                preserveScroll: true,
                preserveState: true,
            });
        }, 2500);

        return () => window.clearInterval(intervalId);
    }, [hasPendingDocuments]);

    useEffect(() => {
        if (!toast || toast.type === 'loading') return undefined;
        const timer = window.setTimeout(() => setToast(null), 4500);
        return () => window.clearTimeout(timer);
    }, [toast]);

    // Tutup menu titik 3 saat klik di luar, Escape, atau scroll
    useEffect(() => {
        if (!openActionMenu) return undefined;

        const closeMenu = () => setOpenActionMenu(null);
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') closeMenu();
        };

        window.addEventListener('mousedown', closeMenu);
        window.addEventListener('resize', closeMenu);
        window.addEventListener('scroll', closeMenu, true);
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('mousedown', closeMenu);
            window.removeEventListener('resize', closeMenu);
            window.removeEventListener('scroll', closeMenu, true);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [openActionMenu]);

    const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
    }`;

    const selectedCategoryName = useMemo(() => {
        const found = categories.find((c) => String(c.id) === String(selectedCategoryId));
        return found?.name || '';
    }, [categories, selectedCategoryId]);

    const filteredDocuments = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        return documents.filter((doc) => {
            const matchStatus = statusFilter === 'semua' || doc.status === statusFilter;
            if (!matchStatus) return false;
            if (!keyword) return true;
            return [doc.document_number, doc.title, doc.category, doc.file_name, doc.sha256]
                .some((val) => String(val || '').toLowerCase().includes(keyword));
        });
    }, [documents, searchQuery, statusFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredDocuments.length / itemsPerPage));
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedDocuments = filteredDocuments.slice(startIndex, startIndex + itemsPerPage);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter]);

    const handleToggleActionMenu = (event, doc) => {
        event.stopPropagation();
        if (openActionMenu?.doc?.id === doc.id) {
            setOpenActionMenu(null);
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        const menuWidth = 264;
        const estimatedHeight = doc.can_download || doc.status === 'Valid' ? 164 : 88;
        const spaceBelow = window.innerHeight - rect.bottom;
        const openUpward = spaceBelow < estimatedHeight + 16 && rect.top > estimatedHeight + 16;

        const left = Math.min(
            Math.max(12, rect.right - menuWidth),
            window.innerWidth - menuWidth - 12
        );
        const top = openUpward ? rect.top - 6 : rect.bottom + 6;

        setNowMs(Date.now());
        setOpenActionMenu({
            doc,
            top,
            left,
            openUpward,
        });
    };

    const handleCopyText = async (text, label = 'Teks') => {
        if (!text) return;
        try {
            await navigator.clipboard?.writeText(text);
            setToast({
                id: Date.now(),
                type: 'success',
                message: `${label} berhasil disalin ke clipboard.`,
            });
        } catch {
            setToast({
                id: Date.now(),
                type: 'error',
                message: `Tidak dapat menyalin ${label.toLowerCase()} secara otomatis.`,
            });
        }
    };

    const handleCategoryChange = (nextCategoryId) => {
        setSelectedCategoryId(nextCategoryId);
        setFormErrors((prev) => ({ ...prev, category: undefined, category_id: undefined }));

        if (nextCategoryId && queuedFiles.length > 0) {
            setActiveStep(2);
        }
    };

    const handleAddFiles = (fileList) => {
        const incoming = Array.from(fileList || []);
        if (incoming.length === 0) return;

        const remainingSlots = MAX_BATCH_FILES - queuedFiles.length;
        if (remainingSlots <= 0) {
            setFormErrors((prev) => ({
                ...prev,
                files: `Batas maksimal ${MAX_BATCH_FILES} berkas per batch telah tercapai.`,
            }));
            return;
        }

        const validItems = [];
        let rejectedFormat = 0;
        let rejectedSize = 0;
        let truncatedCount = 0;

        for (const file of incoming) {
            if (!isSupportedDocumentFile(file)) {
                rejectedFormat += 1;
                continue;
            }
            if (file.size > MAX_FILE_SIZE_BYTES) {
                rejectedSize += 1;
                continue;
            }
            if (validItems.length >= remainingSlots) {
                truncatedCount += 1;
                continue;
            }

            const detectedTitle = formatTitleFromFilename(file.name);
            validItems.push({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                file,
                title: detectedTitle,
                defaultTitle: detectedTitle,
            });
        }

        if (validItems.length > 0) {
            setQueuedFiles((prev) => [...prev, ...validItems]);
            setFormErrors((prev) => ({ ...prev, files: undefined, titles: undefined }));

            if (selectedCategoryId) {
                setActiveStep(2);
            }
        }

        const warnings = [];
        if (rejectedFormat > 0) warnings.push(`${rejectedFormat} berkas bukan PDF/DOCX/XLSX/CSV diabaikan`);
        if (rejectedSize > 0) warnings.push(`${rejectedSize} berkas melebihi 10 MB diabaikan`);
        if (truncatedCount > 0) warnings.push(`maksimal ${MAX_BATCH_FILES} berkas per batch`);

        if (warnings.length > 0) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: `${warnings.join('; ')}.`,
            });
        }

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleRemoveQueuedFile = (id) => {
        setQueuedFiles((prev) => {
            const next = prev.filter((item) => item.id !== id);
            if (next.length === 0) {
                setActiveStep(1);
            }
            return next;
        });
        setFormErrors((prev) => ({ ...prev, files: undefined, titles: undefined }));
    };

    const handleUpdateQueuedTitle = (id, nextTitle) => {
        setQueuedFiles((prev) =>
            prev.map((item) => (item.id === id ? { ...item, title: nextTitle } : item))
        );
        if (formErrors.titles) {
            setFormErrors((prev) => ({ ...prev, titles: undefined }));
        }
    };

    const handleResetQueuedTitle = (id) => {
        setQueuedFiles((prev) =>
            prev.map((item) => (item.id === id ? { ...item, title: item.defaultTitle } : item))
        );
    };

    const handleResetForm = () => {
        setQueuedFiles([]);
        setSelectedCategoryId('');
        setActiveStep(1);
        setUploadProgress(0);
        setFormErrors({});
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSignSubmit = (event) => {
        event.preventDefault();

        const nextErrors = {};
        if (!selectedCategoryId) {
            nextErrors.category = 'Pilih kategori dokumen bidang terlebih dahulu.';
        }
        if (queuedFiles.length === 0) {
            nextErrors.files = 'Unggah minimal 1 berkas PDF, DOCX, XLSX, atau CSV (maksimal 10 berkas).';
        } else if (queuedFiles.some((item) => !item.title.trim())) {
            nextErrors.titles = 'Setiap dokumen dalam antrean wajib memiliki judul sebelum ditandatangani.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setFormErrors(nextErrors);
            if (nextErrors.category || nextErrors.files) {
                setActiveStep(1);
            }
            setToast({
                id: Date.now(),
                type: 'error',
                message: nextErrors.category || nextErrors.files || nextErrors.titles,
            });
            return;
        }

        setIsSubmitting(true);
        setUploadProgress(15);
        setToast({
            id: Date.now(),
            type: 'loading',
            message: `Mengunggah ${queuedFiles.length} berkas ke antrean penandatanganan...`,
        });

        const formData = new FormData();
        formData.append('category_id', selectedCategoryId);
        queuedFiles.forEach((item, index) => {
            formData.append(`documents[${index}][title]`, item.title.trim());
            formData.append(`documents[${index}][file]`, item.file);
        });

        router.post(route('employee.sign-document.store'), formData, {
            forceFormData: true,
            preserveScroll: true,
            onProgress: (progress) => {
                if (progress?.percentage) {
                    setUploadProgress(Math.min(95, Math.max(20, progress.percentage)));
                }
            },
            onSuccess: (page) => {
                setUploadProgress(100);
                setIsSubmitting(false);
                handleResetForm();
                setToast({
                    id: Date.now(),
                    type: 'success',
                    message:
                        page?.props?.flash?.success ||
                        'Dokumen masuk antrean dan sedang diproses untuk penerbitan nomor unik & tanda tangan.',
                });
            },
            onError: (errors) => {
                setIsSubmitting(false);
                setUploadProgress(0);
                setFormErrors(errors || {});
                const firstError = Object.values(errors || {})[0];
                setToast({
                    id: Date.now(),
                    type: 'error',
                    message: firstError || 'Gagal mengunggah dokumen. Periksa kembali isian Anda.',
                });
            },
        });
    };

    const handleRefreshDocuments = () => {
        setIsRefreshing(true);
        router.reload({
            only: ['documents', 'has_pending_documents'],
            preserveScroll: true,
            preserveState: true,
            onFinish: () => {
                setIsRefreshing(false);
                setToast({
                    id: Date.now(),
                    type: 'success',
                    message: 'Daftar dokumen berhasil diperbarui.',
                });
            },
        });
    };

    const selectedDocExpiry = useMemo(
        () => getDownloadExpiryInfo(selectedDocument, nowMs),
        [selectedDocument, nowMs]
    );

    return (
        <EmployeeLayout>
            <Head title="Sign Dokumen" />

            {/* TOAST ALERT SYSTEM */}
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
                                    <LoadingSpinner className="h-4 w-4 text-[#8B0F14]" />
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

            {/* PORTAL DROPDOWN MENU TITIK 3 (RIWAYAT DOKUMEN) */}
            {mounted && openActionMenu && createPortal(
                <div
                    role="menu"
                    onMouseDown={(event) => event.stopPropagation()}
                    style={{
                        top: `${openActionMenu.top}px`,
                        left: `${openActionMenu.left}px`,
                        transform: openActionMenu.openUpward ? 'translateY(-100%)' : 'none',
                    }}
                    className="fixed z-[9995] w-[264px] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-xl"
                >
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            const doc = openActionMenu.doc;
                            setOpenActionMenu(null);
                            setSelectedDocument(doc);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#262626] transition hover:bg-[#F5F5F5]"
                    >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#FCEBEC] text-[#8B0F14]">
                            <Icon name="shield" size={14} />
                        </span>
                        <span>Lihat Detail & Hash</span>
                    </button>

                    {(() => {
                        const expiryInfo = getDownloadExpiryInfo(openActionMenu.doc, nowMs);
                        const isAvailable = openActionMenu.doc.can_download && !expiryInfo?.isExpired;

                        if (isAvailable) {
                            return (
                                <a
                                    href={route('employee.sign-document.download', openActionMenu.doc.id)}
                                    role="menuitem"
                                    onClick={() => setOpenActionMenu(null)}
                                    className="group mt-1 flex w-full items-start gap-2.5 rounded-lg bg-[#FCEBEC]/45 px-3 py-2.5 text-left transition hover:bg-[#8B0F14] hover:text-white"
                                >
                                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#8B0F14] text-white group-hover:bg-white group-hover:text-[#8B0F14]">
                                        <DownloadIcon className="h-3.5 w-3.5" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-[#8B0F14] group-hover:text-white">
                                            Unduh Dokumen
                                        </p>
                                        {expiryInfo?.remainingText && (
                                            <div className="mt-1 inline-flex items-center gap-1 rounded bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#8B0F14] group-hover:bg-white/15 group-hover:text-white">
                                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#8B0F14] group-hover:bg-white" />
                                                <span>Sisa {expiryInfo.remainingText}</span>
                                            </div>
                                        )}
                                        {expiryInfo?.formatted && (
                                            <p className="mt-1 text-[10px] leading-tight text-[#7F8C8D] group-hover:text-white/85">
                                                Batas unduh: {expiryInfo.formatted}
                                            </p>
                                        )}
                                    </div>
                                </a>
                            );
                        }

                        if (openActionMenu.doc.status === 'Valid') {
                            return (
                                <div className="mt-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-[10px] leading-4 text-[#7F8C8D]">
                                    <p className="font-semibold text-[#525252]">Unduhan otomatis ditutup</p>
                                    <p className="mt-0.5">
                                        Masa simpan sementara {DOWNLOAD_RETENTION_HOURS} jam telah berakhir
                                        {expiryInfo?.formatted ? ` (${expiryInfo.formatted})` : ''}.
                                    </p>
                                </div>
                            );
                        }

                        return null;
                    })()}
                </div>,
                document.body
            )}

            {/* MODAL DETAIL & BUKTI TANDA TANGAN DIGITAL */}
            <AnimatedModal
                isOpen={Boolean(selectedDocument)}
                maxWidthClass="max-w-lg"
                onClose={() => setSelectedDocument(null)}
            >
                {selectedDocument && (
                    <div>
                        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                                    <Icon name="shield" size={20} />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                        Detail Tanda Tangan Digital
                                    </h3>
                                    <div className="mt-0.5 flex items-center gap-1.5">
                                        <FileFormatBadge
                                            filename={selectedDocument.file_name}
                                            extension={selectedDocument.file_extension}
                                        />
                                        <p className="truncate text-[11px] text-[#7F8C8D]">
                                            {selectedDocument.file_name}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedDocument(null)}
                                aria-label="Tutup modal detail dokumen"
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition duration-200 hover:bg-[#F5F5F5] hover:text-[#262626]"
                            >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="mt-4 space-y-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-xs">
                            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-2">
                                <span className="shrink-0 text-[#7F8C8D]">Nomor Dokumen</span>
                                {selectedDocument.document_number ? (
                                    <button
                                        type="button"
                                        onClick={() => handleCopyText(selectedDocument.document_number, 'Nomor Dokumen')}
                                        title="Salin nomor dokumen"
                                        className="inline-flex items-center gap-1.5 rounded bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#8B0F14] shadow-xs transition hover:bg-[#8B0F14] hover:text-white"
                                    >
                                        <span>{selectedDocument.document_number}</span>
                                    </button>
                                ) : (
                                    <span className="text-[#7F8C8D]">Belum diterbitkan</span>
                                )}
                            </div>
                            <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-2">
                                <span className="shrink-0 text-[#7F8C8D]">Judul Dokumen</span>
                                <span className="text-right font-semibold text-[#262626]">
                                    {selectedDocument.title}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-2">
                                <span className="shrink-0 text-[#7F8C8D]">Kategori Bidang</span>
                                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#262626] shadow-xs">
                                    {selectedDocument.category}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-2">
                                <span className="shrink-0 text-[#7F8C8D]">Cakupan Unit Konten</span>
                                <span className="font-semibold text-[#262626]">
                                    {selectedDocument.unit_summary}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-2">
                                <span className="shrink-0 text-[#7F8C8D]">Penandatangan</span>
                                <span className="font-semibold text-[#262626]">{displayName}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-2">
                                <span className="shrink-0 text-[#7F8C8D]">Waktu Sign</span>
                                <span className="text-[#525252]">{selectedDocument.signed_at}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <span className="shrink-0 text-[#7F8C8D]">Status</span>
                                <StatusBadge status={selectedDocument.status} />
                            </div>
                        </div>

                        {selectedDocument.error_message && (
                            <div className="mt-4 rounded-xl border border-[#D92020]/25 bg-[#FCEBEC]/60 p-3.5 text-xs text-[#8B0F14]">
                                <p className="font-bold">Keterangan Kegagalan:</p>
                                <p className="mt-1 leading-relaxed">{selectedDocument.error_message}</p>
                            </div>
                        )}

                        {selectedDocument.sha256 && (
                            <div className="mt-4 rounded-xl border border-[#8B0F14]/20 bg-[#FCEBEC]/45 p-3.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B0F14]">
                                        Sidik Jari Konten Kanonik (SHA-256)
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleCopyText(selectedDocument.sha256, 'Sidik Jari SHA-256')}
                                        className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-[#8B0F14] shadow-xs transition hover:bg-[#8B0F14] hover:text-white"
                                    >
                                        Salin Hash
                                    </button>
                                </div>
                                <p className="mt-2 break-all rounded-lg border border-[#8B0F14]/15 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-[#262626]">
                                    {selectedDocument.sha256}
                                </p>
                                <p className="mt-1.5 text-[10px] text-[#7F8C8D]">
                                    Dihitung dari konten teks ternormalisasi ({selectedDocument.unit_summary}) sehingga tahan terhadap perubahan metadata saat disimpan ulang.
                                </p>
                            </div>
                        )}

                        {selectedDocument.can_download && !selectedDocExpiry?.isExpired && selectedDocExpiry?.remainingText && (
                            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#8B0F14]/20 bg-[#FCEBEC]/40 px-3.5 py-2.5 text-[11px]">
                                <span className="text-[#525252]">Sisa waktu unduh ({DOWNLOAD_RETENTION_HOURS} jam):</span>
                                <span className="font-mono font-bold tabular-nums text-[#8B0F14]">
                                    {selectedDocExpiry.remainingText}
                                </span>
                            </div>
                        )}

                        {selectedDocument.status === 'Valid' && (!selectedDocument.can_download || selectedDocExpiry?.isExpired) && (
                            <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-[11px] text-[#7F8C8D]">
                                Berkas unduhan sementara sudah dihapus otomatis oleh sistem setelah melewati masa simpan {DOWNLOAD_RETENTION_HOURS} jam. Gunakan nomor dokumen atau hash SHA-256 di atas untuk verifikasi.
                            </div>
                        )}

                        <div className="mt-5 flex flex-col gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-2">
                                {selectedDocument.can_download && !selectedDocExpiry?.isExpired && (
                                    <a
                                        href={route('employee.sign-document.download', selectedDocument.id)}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#8B0F14] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F]"
                                    >
                                        <DownloadIcon className="h-3.5 w-3.5" />
                                        Unduh Dokumen
                                    </a>
                                )}

                                <Link
                                    href="/validasi"
                                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#8B0F14]/25 bg-[#FCEBEC]/50 px-4 py-2 text-xs font-semibold text-[#8B0F14] transition hover:bg-[#8B0F14] hover:text-white"
                                >
                                    Cek di Portal Validasi
                                </Link>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedDocument(null)}
                                className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5]"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                )}
            </AnimatedModal>

            <div className="w-full min-w-0">
                <div className={glideTransitionClass}>
                    <PageHeader
                        title="Sign Dokumen Digital"
                        description={`Unggah hingga ${MAX_BATCH_FILES} dokumen (PDF, Word DOCX, Excel XLSX, CSV) sekaligus pada ${bidang} untuk penerbitan nomor unik dokumen dan tanda tangan elektronik Ed25519.`}
                    />
                </div>

                <div className={glideTransitionClass}>
                    {/* INPUT FILE TERSEMBUNYI UNTUK DESKTOP & MOBILE */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx,.xlsx,.csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,application/vnd.ms-excel"
                        multiple
                        disabled={isSubmitting}
                        className="hidden"
                        onChange={(e) => handleAddFiles(e.target.files)}
                    />

                    {/* =====================================================================
                        TAMPILAN DESKTOP (lg ke atas): 2 CARD BERDAMPINGAN (KIRI UNGGAH, KANAN ANTREAN)
                       ===================================================================== */}
                    <section className="mt-5 hidden items-stretch gap-5 lg:grid lg:grid-cols-[minmax(0,1.72fr)_minmax(265px,0.78fr)] xl:grid-cols-[minmax(0,1.95fr)_minmax(285px,0.75fr)]">
                        {/* KIRI: FORM UNGGAH */}
                        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
                            <div>
                                <PanelHeader
                                    title="Unggah & Tandatangani Dokumen"
                                    subtitle="Pilih kategori bidang lalu unggah berkas PDF, Word (.docx), Excel (.xlsx), atau CSV (.csv). Setiap berkas diproses di antrean server untuk penerbitan nomor unik."
                                />

                                <form id="sign-batch-form-desktop" onSubmit={handleSignSubmit} className="mt-4 space-y-4">
                                    <div>
                                        <label
                                            htmlFor="doc-category-desktop"
                                            className="block font-montserrat text-xs font-bold text-[#262626]"
                                        >
                                            Kategori Dokumen <span className="text-[#D92020]">*</span>
                                        </label>
                                        <select
                                            id="doc-category-desktop"
                                            value={selectedCategoryId}
                                            onChange={(e) => handleCategoryChange(e.target.value)}
                                            disabled={isSubmitting || categories.length === 0}
                                            className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2 text-xs outline-none transition focus:border-[#8B0F14] disabled:opacity-60 ${
                                                formErrors.category || formErrors.category_id
                                                    ? 'border-[#D92020]'
                                                    : !selectedCategoryId
                                                      ? 'border-[#D1D5DB] text-[#7F8C8D]'
                                                      : 'border-[#E5E7EB] font-semibold text-[#262626]'
                                            }`}
                                        >
                                            <option value="" disabled>
                                                {categories.length === 0
                                                    ? `Belum ada kategori aktif pada ${bidang}`
                                                    : '-- Pilih Kategori Dokumen --'}
                                            </option>
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.id} className="text-[#262626]">
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                        {(formErrors.category || formErrors.category_id) && (
                                            <p className="mt-1 text-[11px] font-medium text-[#D92020]">
                                                {formErrors.category || formErrors.category_id}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="block font-montserrat text-xs font-bold text-[#262626]">
                                                Berkas Dokumen (PDF, DOCX, XLSX, CSV) <span className="text-[#D92020]">*</span>
                                            </label>
                                            <span className="text-[11px] font-semibold text-[#8B0F14]">
                                                Maks. {MAX_BATCH_FILES} berkas · 10 MB/file
                                            </span>
                                        </div>

                                        <div
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                if (!isSubmitting) setIsDragging(true);
                                            }}
                                            onDragLeave={() => setIsDragging(false)}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                setIsDragging(false);
                                                if (!isSubmitting) handleAddFiles(e.dataTransfer?.files);
                                            }}
                                            onClick={() => {
                                                if (!isSubmitting && queuedFiles.length < MAX_BATCH_FILES) {
                                                    fileInputRef.current?.click();
                                                }
                                            }}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if ((e.key === 'Enter' || e.key === ' ') && !isSubmitting) {
                                                    e.preventDefault();
                                                    fileInputRef.current?.click();
                                                }
                                            }}
                                            className={`group mt-1.5 cursor-pointer rounded-xl border-2 border-dashed px-6 py-7 text-center transition-all duration-200 ${
                                                isDragging
                                                    ? 'border-[#8B0F14] bg-[#FCEBEC]/50'
                                                    : formErrors.files
                                                      ? 'border-[#D92020] bg-[#FCEBEC]/20'
                                                      : queuedFiles.length > 0
                                                        ? 'border-[#1E8E3E]/45 bg-[#E6F4EA]/20 hover:border-[#8B0F14]'
                                                        : 'border-[#D1D5DB] bg-[#F9FAFB] hover:border-[#8B0F14] hover:bg-[#FCEBEC]/25'
                                            }`}
                                        >
                                            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#8B0F14] shadow-xs transition-transform duration-200 group-hover:scale-105">
                                                <Icon name="upload" size={20} />
                                            </div>

                                            <div className="mt-2.5">
                                                <p className="text-sm font-semibold text-[#262626]">
                                                    Seret & lepas berkas di sini, atau{' '}
                                                    <span className="text-[#8B0F14] underline">pilih dari perangkat</span>
                                                </p>
                                                <p className="mt-1 text-[11px] text-[#7F8C8D]">
                                                    Mendukung <strong className="text-[#525252]">PDF</strong>,{' '}
                                                    <strong className="text-[#525252]">Word (.docx)</strong>,{' '}
                                                    <strong className="text-[#525252]">Excel (.xlsx)</strong>, dan{' '}
                                                    <strong className="text-[#525252]">CSV</strong> hingga {MAX_BATCH_FILES} berkas sekaligus.
                                                </p>
                                            </div>
                                        </div>

                                        {formErrors.files && (
                                            <p className="mt-1.5 text-[11px] font-medium text-[#D92020]">{formErrors.files}</p>
                                        )}
                                        {formErrors.titles && (
                                            <p className="mt-1.5 text-[11px] font-medium text-[#D92020]">{formErrors.titles}</p>
                                        )}
                                    </div>
                                </form>
                            </div>

                            <div className="mt-5 border-t border-[#E5E7EB] pt-4">
                                {isSubmitting && (
                                    <div
                                        role="progressbar"
                                        aria-label="Mengunggah dokumen ke antrean"
                                        className="mb-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FCEBEC]"
                                    >
                                        <div
                                            style={{ width: `${uploadProgress}%` }}
                                            className="h-full rounded-full bg-gradient-to-r from-[#8B0F14] via-[#B8141B] to-[#E6001A] transition-[width] duration-300 ease-out"
                                        />
                                    </div>
                                )}

                                <div className="flex items-center justify-end gap-2.5">
                                    <button
                                        type="button"
                                        onClick={handleResetForm}
                                        disabled={isSubmitting || queuedFiles.length === 0}
                                        className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Reset Antrean
                                    </button>

                                    <button
                                        type="submit"
                                        form="sign-batch-form-desktop"
                                        disabled={isSubmitting || categories.length === 0}
                                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <LoadingSpinner />
                                                Mengunggah ke Antrean...
                                            </>
                                        ) : (
                                            <>
                                                <Icon name="shield" size={16} />
                                                {queuedFiles.length > 1
                                                    ? `Sign ${queuedFiles.length} Dokumen Sekaligus`
                                                    : 'Sign & Terbitkan Nomor Dokumen'}
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* KANAN: PANEL ANTREAN UPLOAD DESKTOP */}
                        <div className="flex min-w-0 flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h3 className="font-montserrat text-sm font-bold text-[#262626]">
                                        Antrean Unggah
                                    </h3>
                                    <p className="mt-0.5 text-[11px] leading-4 text-[#7F8C8D]">
                                        {queuedFiles.length > 0
                                            ? 'Klik kolom judul untuk mengubah sebelum di-sign.'
                                            : 'Berkas terpilih akan diproses 1 per 1 oleh worker.'}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-1">
                                    {queuedFiles.length > 0 && queuedFiles.length < MAX_BATCH_FILES && (
                                        <button
                                            type="button"
                                            disabled={isSubmitting}
                                            onClick={() => fileInputRef.current?.click()}
                                            className="rounded-full border border-[#8B0F14]/25 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#8B0F14] transition hover:bg-[#8B0F14] hover:text-white disabled:opacity-50"
                                        >
                                            + Tambah
                                        </button>
                                    )}
                                    <span className="inline-flex items-center rounded-full bg-[#FCEBEC] px-2 py-0.5 font-montserrat text-[10px] font-bold text-[#8B0F14]">
                                        {queuedFiles.length}/{MAX_BATCH_FILES}
                                    </span>
                                </div>
                            </div>

                            {queuedFiles.length === 0 ? (
                                <div className="mt-3.5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] bg-[#F9FAFB] px-3 py-5 text-center">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#7F8C8D] shadow-xs">
                                        <Icon name="document" size={18} />
                                    </div>
                                    <p className="mt-2 text-xs font-semibold text-[#262626]">Antrean kosong</p>
                                    <p className="mt-1 text-[11px] leading-4 text-[#7F8C8D]">
                                        Pilih berkas <strong className="text-[#525252]">PDF, DOCX, XLSX, CSV</strong> di panel kiri (maks. 10 berkas).
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-3 flex flex-1 flex-col justify-between gap-2.5">
                                    <div className="rounded-lg border border-[#8B0F14]/20 bg-[#FCEBEC]/45 px-2.5 py-2 text-[10px] leading-4 text-[#525252]">
                                        <strong className="text-[#8B0F14]">Judul dapat diedit:</strong> sesuaikan judul di bawah sebelum di-sign karena bersifat permanen.
                                    </div>

                                    <div className="max-h-[275px] space-y-2.5 overflow-y-auto overscroll-contain pr-0.5">
                                        {queuedFiles.map((item, idx) => {
                                            const isDefaultTitle = item.title.trim() === item.defaultTitle;

                                            return (
                                                <div
                                                    key={item.id}
                                                    className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-2.5 transition-colors hover:border-[#8B0F14]/35 hover:bg-white"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#FCEBEC] font-montserrat text-[10px] font-bold text-[#8B0F14]">
                                                            {idx + 1}
                                                        </span>

                                                        <div className="min-w-0 flex-1 space-y-1">
                                                            <div className="flex items-center justify-between gap-1.5">
                                                                {isDefaultTitle ? (
                                                                    <span className="text-[9.5px] font-semibold text-[#8B0F14]">
                                                                        Judul otomatis (klik untuk ubah)
                                                                    </span>
                                                                ) : (
                                                                    <span className="rounded bg-[#E6F4EA] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#1E8E3E]">
                                                                        Judul disesuaikan
                                                                    </span>
                                                                )}

                                                                {!isSubmitting && !isDefaultTitle && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleResetQueuedTitle(item.id)}
                                                                        className="shrink-0 text-[9.5px] font-semibold text-[#7F8C8D] underline hover:text-[#8B0F14]"
                                                                    >
                                                                        Reset
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <div className="relative">
                                                                <input
                                                                    type="text"
                                                                    value={item.title}
                                                                    disabled={isSubmitting}
                                                                    onChange={(e) => handleUpdateQueuedTitle(item.id, e.target.value)}
                                                                    placeholder="Masukkan judul dokumen..."
                                                                    className="w-full rounded-md border border-[#8B0F14]/35 bg-white py-1.5 pl-2.5 pr-7 text-[11px] font-semibold text-[#262626] outline-none transition hover:border-[#8B0F14] focus:border-[#8B0F14] focus:ring-2 focus:ring-[#8B0F14]/15"
                                                                />
                                                                <span
                                                                    title="Judul dapat diedit"
                                                                    className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#8B0F14]/75"
                                                                >
                                                                    <PencilEditIcon className="h-3 w-3" />
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center gap-1 text-[10px] text-[#7F8C8D]">
                                                                <FileFormatBadge filename={item.file.name} />
                                                                <span className="min-w-0 truncate">{item.file.name}</span>
                                                                <span className="shrink-0">· {formatBytes(item.file.size)}</span>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            disabled={isSubmitting}
                                                            onClick={() => handleRemoveQueuedFile(item.id)}
                                                            aria-label={`Hapus ${item.file.name}`}
                                                            className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#7F8C8D] transition hover:border-[#D92020]/30 hover:bg-[#FCEBEC] hover:text-[#D92020] disabled:opacity-40"
                                                        >
                                                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2 text-[10px] text-[#7F8C8D]">
                                        <span>Total antrean</span>
                                        <span className="font-semibold text-[#262626]">
                                            {queuedFiles.length} berkas siap diunggah
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* =====================================================================
                        TAMPILAN MOBILE (< lg): 2-STEP STEPPER TERPADU TANPA SCROLL
                       ===================================================================== */}
                    <section className="mt-5 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6 lg:hidden">
                        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] pb-4">
                            <PanelHeader
                                title="Unggah & Tandatangani Dokumen"
                                subtitle="Ikuti 2 langkah singkat berikut untuk memilih kategori bidang, menyesuaikan judul dokumen, lalu menerbitkan tanda tangan digital."
                            />

                            {/* INDIKATOR LANGKAH 1 & LANGKAH 2 */}
                            <div className="flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-1">
                                <button
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={() => setActiveStep(1)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                        activeStep === 1
                                            ? 'bg-[#8B0F14] text-white shadow-xs'
                                            : 'text-[#525252] hover:bg-white hover:text-[#262626]'
                                    }`}
                                >
                                    <span
                                        className={`flex h-4 w-4 items-center justify-center rounded-full font-montserrat text-[10px] font-bold ${
                                            activeStep === 1
                                                ? 'bg-white text-[#8B0F14]'
                                                : 'bg-[#E5E7EB] text-[#525252]'
                                        }`}
                                    >
                                        1
                                    </span>
                                    <span>Pilih Kategori & Berkas</span>
                                </button>

                                <span className="text-[#9CA3AF]">›</span>

                                <button
                                    type="button"
                                    disabled={isSubmitting || queuedFiles.length === 0 || !selectedCategoryId}
                                    onClick={() => setActiveStep(2)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                        activeStep === 2
                                            ? 'bg-[#8B0F14] text-white shadow-xs'
                                            : 'text-[#525252] hover:bg-white hover:text-[#262626]'
                                    }`}
                                >
                                    <span
                                        className={`flex h-4 w-4 items-center justify-center rounded-full font-montserrat text-[10px] font-bold ${
                                            activeStep === 2
                                                ? 'bg-white text-[#8B0F14]'
                                                : 'bg-[#E5E7EB] text-[#525252]'
                                        }`}
                                    >
                                        2
                                    </span>
                                    <span>Cek Judul & Sign</span>
                                    {queuedFiles.length > 0 && (
                                        <span
                                            className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                                                activeStep === 2
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-[#FCEBEC] text-[#8B0F14]'
                                            }`}
                                        >
                                            {queuedFiles.length}
                                        </span>
                                    )}
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSignSubmit} className="mt-5">
                            {activeStep === 1 ? (
                                /* LANGKAH 1: PILIH KATEGORI + DROPZONE BERKAS */
                                <div className="space-y-4">
                                    <div>
                                        <label
                                            htmlFor="doc-category-mobile"
                                            className="block font-montserrat text-xs font-bold text-[#262626]"
                                        >
                                            Kategori Dokumen <span className="text-[#D92020]">*</span>
                                        </label>
                                        <select
                                            id="doc-category-mobile"
                                            value={selectedCategoryId}
                                            onChange={(e) => handleCategoryChange(e.target.value)}
                                            disabled={isSubmitting || categories.length === 0}
                                            className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-xs outline-none transition focus:border-[#8B0F14] disabled:opacity-60 ${
                                                formErrors.category || formErrors.category_id
                                                    ? 'border-[#D92020]'
                                                    : !selectedCategoryId
                                                      ? 'border-[#D1D5DB] text-[#7F8C8D]'
                                                      : 'border-[#E5E7EB] font-semibold text-[#262626]'
                                            }`}
                                        >
                                            <option value="" disabled>
                                                {categories.length === 0
                                                    ? `Belum ada kategori aktif pada ${bidang}`
                                                    : '-- Pilih Kategori Dokumen --'}
                                            </option>
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.id} className="text-[#262626]">
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                        {(formErrors.category || formErrors.category_id) && (
                                            <p className="mt-1 text-[11px] font-medium text-[#D92020]">
                                                {formErrors.category || formErrors.category_id}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="block font-montserrat text-xs font-bold text-[#262626]">
                                                Berkas Dokumen (PDF, DOCX, XLSX, CSV) <span className="text-[#D92020]">*</span>
                                            </label>
                                            <span className="text-[11px] font-semibold text-[#8B0F14]">
                                                Maks. {MAX_BATCH_FILES} berkas · 10 MB/file
                                            </span>
                                        </div>

                                        <div
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                if (!isSubmitting) setIsDragging(true);
                                            }}
                                            onDragLeave={() => setIsDragging(false)}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                setIsDragging(false);
                                                if (!isSubmitting) handleAddFiles(e.dataTransfer?.files);
                                            }}
                                            onClick={() => {
                                                if (!isSubmitting && queuedFiles.length < MAX_BATCH_FILES) {
                                                    fileInputRef.current?.click();
                                                }
                                            }}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if ((e.key === 'Enter' || e.key === ' ') && !isSubmitting) {
                                                    e.preventDefault();
                                                    fileInputRef.current?.click();
                                                }
                                            }}
                                            className={`group mt-1.5 cursor-pointer rounded-xl border-2 border-dashed px-6 py-7 text-center transition-all duration-200 ${
                                                isDragging
                                                    ? 'border-[#8B0F14] bg-[#FCEBEC]/50'
                                                    : formErrors.files
                                                      ? 'border-[#D92020] bg-[#FCEBEC]/20'
                                                      : queuedFiles.length > 0
                                                        ? 'border-[#1E8E3E]/45 bg-[#E6F4EA]/20 hover:border-[#8B0F14]'
                                                        : 'border-[#D1D5DB] bg-[#F9FAFB] hover:border-[#8B0F14] hover:bg-[#FCEBEC]/25'
                                            }`}
                                        >
                                            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#8B0F14] shadow-xs transition-transform duration-200 group-hover:scale-105">
                                                <Icon name="upload" size={20} />
                                            </div>

                                            <div className="mt-2.5">
                                                <p className="text-xs font-semibold text-[#262626] sm:text-sm">
                                                    Seret & lepas berkas di sini, atau{' '}
                                                    <span className="text-[#8B0F14] underline">pilih dari perangkat</span>
                                                </p>
                                                <p className="mt-1 text-[11px] text-[#7F8C8D]">
                                                    Setelah berkas dipilih, Anda akan langsung diarahkan ke{' '}
                                                    <strong className="text-[#525252]">Langkah 2 (Review Judul & Sign)</strong> tanpa perlu scroll.
                                                </p>
                                            </div>
                                        </div>

                                        {formErrors.files && (
                                            <p className="mt-1.5 text-[11px] font-medium text-[#D92020]">{formErrors.files}</p>
                                        )}
                                    </div>

                                    {queuedFiles.length > 0 && (
                                        <div className="flex flex-col gap-2 rounded-xl border border-[#1E8E3E]/30 bg-[#E6F4EA]/35 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                                            <p className="text-xs font-medium text-[#262626]">
                                                <strong>{queuedFiles.length} berkas</strong> sudah masuk antrean.
                                                {!selectedCategoryId && ' Pilih kategori di atas untuk melanjutkan.'}
                                            </p>
                                            <button
                                                type="button"
                                                disabled={!selectedCategoryId}
                                                onClick={() => setActiveStep(2)}
                                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#8B0F14] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#6B0A0F] disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                Lanjut ke Cek Judul ({queuedFiles.length}) ›
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                /* LANGKAH 2: REVIEW & EDIT JUDUL ANTREAN + SUBMIT SIGN */
                                <div className="space-y-4">
                                    <div className="flex flex-col gap-2.5 rounded-xl border border-[#8B0F14]/20 bg-[#FCEBEC]/45 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                                <span className="text-[#7F8C8D]">Kategori terpilih:</span>
                                                <span className="rounded-md bg-white px-2.5 py-0.5 font-bold text-[#8B0F14] shadow-xs">
                                                    {selectedCategoryName || '-'}
                                                </span>
                                                <button
                                                    type="button"
                                                    disabled={isSubmitting}
                                                    onClick={() => setActiveStep(1)}
                                                    className="text-[11px] font-semibold text-[#525252] underline hover:text-[#8B0F14]"
                                                >
                                                    Ganti kategori
                                                </button>
                                            </div>
                                            <p className="text-[11px] leading-4 text-[#525252]">
                                                <strong className="text-[#8B0F14]">Periksa judul dokumen di bawah:</strong> judul terisi otomatis dari nama berkas dan{' '}
                                                <strong className="text-[#262626]">dapat diklik untuk diubah</strong>. Judul bersifat permanen setelah dokumen di-sign.
                                            </p>
                                        </div>

                                        {queuedFiles.length < MAX_BATCH_FILES && (
                                            <button
                                                type="button"
                                                disabled={isSubmitting}
                                                onClick={() => fileInputRef.current?.click()}
                                                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#8B0F14]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#8B0F14] shadow-xs transition hover:bg-[#8B0F14] hover:text-white disabled:opacity-50"
                                            >
                                                <span>+ Tambah Berkas</span>
                                                <span className="font-mono text-[10px]">
                                                    ({queuedFiles.length}/{MAX_BATCH_FILES})
                                                </span>
                                            </button>
                                        )}
                                    </div>

                                    {formErrors.titles && (
                                        <p className="text-[11px] font-medium text-[#D92020]">{formErrors.titles}</p>
                                    )}

                                    <div className="max-h-[320px] space-y-2.5 overflow-y-auto overscroll-contain pr-1">
                                        {queuedFiles.map((item, idx) => {
                                            const isDefaultTitle = item.title.trim() === item.defaultTitle;

                                            return (
                                                <div
                                                    key={item.id}
                                                    className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 transition-colors hover:border-[#8B0F14]/35 hover:bg-white"
                                                >
                                                    <div className="flex items-start gap-2.5">
                                                        <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#FCEBEC] font-montserrat text-[11px] font-bold text-[#8B0F14]">
                                                            {idx + 1}
                                                        </span>

                                                        <div className="min-w-0 flex-1 space-y-1.5">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <label
                                                                    htmlFor={`queue-title-mobile-${item.id}`}
                                                                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#262626]"
                                                                >
                                                                    <span>Judul Dokumen</span>
                                                                    <span className="font-normal text-[#8B0F14]">
                                                                        (Klik kolom untuk mengubah)
                                                                    </span>
                                                                </label>

                                                                <div className="flex items-center gap-2">
                                                                    {isDefaultTitle ? (
                                                                        <span className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] font-medium text-[#7F8C8D]">
                                                                            Otomatis dari nama file
                                                                        </span>
                                                                    ) : (
                                                                        <span className="rounded bg-[#E6F4EA] px-1.5 py-0.5 text-[10px] font-semibold text-[#1E8E3E]">
                                                                            Judul telah disesuaikan
                                                                        </span>
                                                                    )}

                                                                    {!isSubmitting && !isDefaultTitle && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleResetQueuedTitle(item.id)}
                                                                            className="text-[10px] font-semibold text-[#7F8C8D] underline hover:text-[#8B0F14]"
                                                                        >
                                                                            Reset
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div className="relative">
                                                                <input
                                                                    id={`queue-title-mobile-${item.id}`}
                                                                    type="text"
                                                                    value={item.title}
                                                                    disabled={isSubmitting}
                                                                    onChange={(e) =>
                                                                        handleUpdateQueuedTitle(item.id, e.target.value)
                                                                    }
                                                                    placeholder="Ketik judul resmi dokumen..."
                                                                    className="w-full rounded-lg border border-[#8B0F14]/35 bg-white py-2 pl-3 pr-9 text-xs font-semibold text-[#262626] shadow-2xs outline-none transition hover:border-[#8B0F14] focus:border-[#8B0F14] focus:ring-2 focus:ring-[#8B0F14]/15"
                                                                />
                                                                <span
                                                                    title="Judul dapat diedit"
                                                                    className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B0F14]/75"
                                                                >
                                                                    <PencilEditIcon className="h-3.5 w-3.5" />
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center gap-1.5 text-[10px] text-[#7F8C8D]">
                                                                <FileFormatBadge filename={item.file.name} />
                                                                <span className="min-w-0 truncate">{item.file.name}</span>
                                                                <span className="shrink-0">· {formatBytes(item.file.size)}</span>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            disabled={isSubmitting}
                                                            onClick={() => handleRemoveQueuedFile(item.id)}
                                                            aria-label={`Hapus ${item.file.name}`}
                                                            title="Hapus berkas dari antrean"
                                                            className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#7F8C8D] transition hover:border-[#D92020]/30 hover:bg-[#FCEBEC] hover:text-[#D92020] disabled:opacity-40"
                                                        >
                                                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="border-t border-[#E5E7EB] pt-4">
                                        {isSubmitting && (
                                            <div
                                                role="progressbar"
                                                aria-label="Mengunggah dokumen ke antrean"
                                                className="mb-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FCEBEC]"
                                            >
                                                <div
                                                    style={{ width: `${uploadProgress}%` }}
                                                    className="h-full rounded-full bg-gradient-to-r from-[#8B0F14] via-[#B8141B] to-[#E6001A] transition-[width] duration-300 ease-out"
                                                />
                                            </div>
                                        )}

                                        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                                            <button
                                                type="button"
                                                onClick={() => setActiveStep(1)}
                                                disabled={isSubmitting}
                                                className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                            >
                                                ‹ Kembali ke Langkah 1
                                            </button>

                                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                                                <button
                                                    type="button"
                                                    onClick={handleResetForm}
                                                    disabled={isSubmitting}
                                                    className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                                >
                                                    Reset Semua
                                                </button>

                                                <button
                                                    type="submit"
                                                    disabled={isSubmitting || categories.length === 0}
                                                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                                >
                                                    {isSubmitting ? (
                                                        <>
                                                            <LoadingSpinner />
                                                            Mengunggah ke Antrean...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Icon name="shield" size={16} />
                                                            {queuedFiles.length > 1
                                                                ? `Sign ${queuedFiles.length} Dokumen Sekaligus`
                                                                : 'Sign & Terbitkan Nomor Dokumen'}
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </form>
                    </section>

                    {/* =====================================================================
                        TABEL RIWAYAT DOKUMEN DITANDATANGANI
                       ===================================================================== */}
                    <section className="mt-6 min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
                        <div className="flex flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                        Riwayat Dokumen Ditandatangani
                                    </h3>
                                    {hasPendingDocuments && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FCEBEC] px-2.5 py-0.5 text-[10px] font-semibold text-[#8B0F14]">
                                            <LoadingSpinner className="h-2.5 w-2.5 text-[#8B0F14]" />
                                            Worker memproses...
                                        </span>
                                    )}
                                </div>
                                <p className="mt-0.5 text-xs text-[#7F8C8D]">
                                    Daftar dokumen yang telah Anda proses pada {bidang}.
                                </p>
                            </div>

                            <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center lg:w-auto">
                                <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-initial">
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Cari nomor dokumen, judul, berkas..."
                                        className="w-full rounded-lg border border-[#E5E7EB] bg-white py-2 pl-3 pr-3 text-xs text-[#262626] outline-none transition focus:border-[#8B0F14]"
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#262626] outline-none transition focus:border-[#8B0F14] sm:w-auto"
                                    >
                                        {STATUS_FILTER_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>

                                    <button
                                        type="button"
                                        onClick={handleRefreshDocuments}
                                        disabled={isRefreshing}
                                        title="Muat ulang daftar dokumen"
                                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#7F8C8D] shadow-sm transition hover:bg-[#F5F5F5] hover:text-[#262626] disabled:opacity-50"
                                    >
                                        <svg
                                            className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-[#8B0F14]' : ''}`}
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                            strokeWidth={2}
                                        >
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* TAMPILAN DESKTOP */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full min-w-[820px] text-left text-xs">
                                <thead className="bg-[#F9FAFB] font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                    <tr>
                                        <th className="px-5 py-3">Nomor & Judul Dokumen</th>
                                        <th className="px-5 py-3">Kategori</th>
                                        <th className="px-5 py-3">Sidik Jari Konten</th>
                                        <th className="px-5 py-3">Waktu Sign</th>
                                        <th className="px-5 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {paginatedDocuments.length > 0 ? (
                                        paginatedDocuments.map((doc) => {
                                            const isMenuOpen = openActionMenu?.doc?.id === doc.id;
                                            return (
                                                <tr
                                                    key={doc.id}
                                                    className="transition-colors duration-150 hover:bg-[#FCEBEC]/25"
                                                >
                                                    <td className="px-5 py-3.5">
                                                        {doc.document_number && (
                                                            <p className="font-mono text-[10px] font-bold text-[#8B0F14]">
                                                                {doc.document_number}
                                                            </p>
                                                        )}
                                                        <p className="font-semibold text-[#262626]">{doc.title}</p>
                                                        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#7F8C8D]">
                                                            <FileFormatBadge
                                                                filename={doc.file_name}
                                                                extension={doc.file_extension}
                                                            />
                                                            <span>
                                                                {doc.file_name} · {doc.file_size}
                                                                {doc.unit_count > 0 ? ` · ${doc.unit_summary}` : ''}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        <span className="inline-flex rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                            {doc.category}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        {doc.sha256 ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopyText(doc.sha256, 'Sidik Jari SHA-256')}
                                                                title="Klik untuk menyalin sidik jari konten lengkap"
                                                                className="inline-flex items-center gap-1.5 rounded bg-[#F9FAFB] px-2 py-1 font-mono text-[10px] text-[#525252] transition hover:bg-[#FCEBEC] hover:text-[#8B0F14]"
                                                            >
                                                                <span>{doc.sha256.slice(0, 16)}...</span>
                                                            </button>
                                                        ) : (
                                                            <span className="text-[10px] text-[#9CA3AF]">-</span>
                                                        )}
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-3.5 text-[10px] text-[#7F8C8D]">
                                                        {doc.signed_at}
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        <StatusBadge status={doc.status} />
                                                    </td>
                                                    <td className="px-5 py-3.5 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => handleToggleActionMenu(e, doc)}
                                                            aria-label={`Menu aksi untuk ${doc.title}`}
                                                            aria-expanded={isMenuOpen}
                                                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                                                                isMenuOpen
                                                                    ? 'border-[#8B0F14] bg-[#FCEBEC] text-[#8B0F14]'
                                                                    : 'border-[#E5E7EB] bg-white text-[#525252] hover:border-[#8B0F14]/40 hover:bg-[#FCEBEC]/40 hover:text-[#8B0F14]'
                                                            }`}
                                                        >
                                                            <MoreDotsIcon className="h-4 w-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr>
                                            <td colSpan={6} className="px-6 py-10 text-center text-xs text-[#7F8C8D]">
                                                Tidak ada dokumen yang sesuai dengan filter pencarian.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* TAMPILAN MOBILE */}
                        <div className="divide-y divide-[#E5E7EB] md:hidden">
                            {paginatedDocuments.length > 0 ? (
                                paginatedDocuments.map((doc) => {
                                    const isMenuOpen = openActionMenu?.doc?.id === doc.id;
                                    return (
                                        <article key={doc.id} className="space-y-2.5 p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                    {doc.document_number && (
                                                        <p className="font-mono text-[10px] font-bold text-[#8B0F14]">
                                                            {doc.document_number}
                                                        </p>
                                                    )}
                                                    <p className="break-words text-xs font-bold text-[#262626]">{doc.title}</p>
                                                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#7F8C8D]">
                                                        <FileFormatBadge
                                                            filename={doc.file_name}
                                                            extension={doc.file_extension}
                                                        />
                                                        <span className="truncate">
                                                            {doc.file_name} ({doc.file_size})
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    <StatusBadge status={doc.status} />
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleToggleActionMenu(e, doc)}
                                                        aria-label={`Menu aksi untuk ${doc.title}`}
                                                        aria-expanded={isMenuOpen}
                                                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                                                            isMenuOpen
                                                                ? 'border-[#8B0F14] bg-[#FCEBEC] text-[#8B0F14]'
                                                                : 'border-[#E5E7EB] bg-white text-[#525252]'
                                                        }`}
                                                    >
                                                        <MoreDotsIcon className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between border-t border-[#F0F1F2] pt-2 text-[10px] text-[#7F8C8D]">
                                                <span>{doc.category}</span>
                                                <span>{doc.signed_at}</span>
                                            </div>
                                        </article>
                                    );
                                })
                            ) : (
                                <div className="px-6 py-10 text-center text-xs text-[#7F8C8D]">
                                    Tidak ada dokumen yang sesuai dengan filter pencarian.
                                </div>
                            )}
                        </div>

                        {/* PAGINASI */}
                        <div className="flex flex-col gap-3 border-t border-[#E5E7EB] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                            <p className="text-center text-xs text-[#7F8C8D] sm:text-left">
                                Menampilkan{' '}
                                <span className="font-semibold text-[#262626]">
                                    {filteredDocuments.length === 0 ? 0 : startIndex + 1}
                                </span>{' '}
                                hingga{' '}
                                <span className="font-semibold text-[#262626]">
                                    {Math.min(startIndex + itemsPerPage, filteredDocuments.length)}
                                </span>{' '}
                                dari <span className="font-semibold text-[#262626]">{filteredDocuments.length}</span> dokumen
                            </p>

                            {totalPages > 1 && (
                                <div className="flex items-center justify-end gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] disabled:opacity-40"
                                    >
                                        Sebelumnya
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] disabled:opacity-40"
                                    >
                                        Selanjutnya
                                    </button>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </EmployeeLayout>
    );
}