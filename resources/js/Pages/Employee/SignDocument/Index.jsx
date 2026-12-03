import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, router, usePage } from '@inertiajs/react';
import EmployeeLayout from '@/Layouts/EmployeeLayout';
import { Icon, PageHeader, PanelHeader, StatusBadge } from '@/Components/EmployeeUI';
import StatCard, { StatCardGrid } from '@/Components/StatCard';

const MAX_BATCH_FILES = 10;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per berkas
const ACCEPTED_EXTENSIONS = ['pdf', 'csv', 'xlsx'];
const ACCEPTED_MIME_TYPES = new Set([
    'application/pdf',
    'text/csv',
    'application/csv',
    'text/comma-separated-values',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const DEFAULT_CATEGORIES = [
    { id: 1, name: 'Laporan Statistik' },
    { id: 2, name: 'Data Sektoral' },
    { id: 3, name: 'Profil Wilayah' },
    { id: 4, name: 'Berita Acara' },
    { id: 5, name: 'Surat Keterangan' },
    { id: 6, name: 'Dokumen Lainnya' },
];

const INITIAL_DOCUMENTS = [
    {
        id: 1,
        title: 'Laporan Statistik Kependudukan Triwulan III',
        category: 'Laporan Statistik',
        file_name: 'laporan-statistik-kependudukan-tw3-2026.pdf',
        file_size: '1,42 MB',
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        signed_at: '18 Nov 2026, 09.42 WITA',
        status: 'Valid',
    },
    {
        id: 2,
        title: 'Data Perkembangan Ekonomi Daerah',
        category: 'Data Sektoral',
        file_name: 'data-perkembangan-ekonomi-daerah-2026.xlsx',
        file_size: '2,18 MB',
        sha256: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
        signed_at: '17 Nov 2026, 08.50 WITA',
        status: 'Valid',
    },
    {
        id: 3,
        title: 'Berita Acara Verifikasi Walidata Kominfo',
        category: 'Berita Acara',
        file_name: 'ba-verifikasi-walidata-kominfo-scan.pdf',
        file_size: '3,75 MB',
        sha256: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        signed_at: '15 Nov 2026, 15.16 WITA',
        status: 'Gagal',
    },
    {
        id: 4,
        title: 'Profil Demografi Kecamatan Denpasar Selatan',
        category: 'Profil Wilayah',
        file_name: 'profil-demografi-densel-2026.csv',
        file_size: '485 KB',
        sha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
        signed_at: '11 Nov 2026, 14.05 WITA',
        status: 'Valid',
    },
    {
        id: 5,
        title: 'Rekapitulasi Indikator Kinerja Utama Bidang',
        category: 'Laporan Statistik',
        file_name: 'rekap-iku-bidang-statistik-2026.xlsx',
        file_size: '960 KB',
        sha256: '6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b',
        signed_at: '06 Nov 2026, 11.24 WITA',
        status: 'Valid',
    },
    {
        id: 6,
        title: 'Draft Awal Matriks Data Sektoral',
        category: 'Data Sektoral',
        file_name: 'draft-matriks-data-sektoral-v1.csv',
        file_size: '740 KB',
        sha256: 'd4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35',
        signed_at: '02 Nov 2026, 10.12 WITA',
        status: 'Dicabut',
    },
];

const STATUS_FILTER_OPTIONS = [
    { value: 'semua', label: 'Semua Status' },
    { value: 'Valid', label: 'Valid' },
    { value: 'Menunggu', label: 'Menunggu' },
    { value: 'Gagal', label: 'Gagal' },
    { value: 'Dicabut', label: 'Dicabut' },
];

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
        .replace(/\.(pdf|csv|xlsx)$/i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatStatus(status) {
    const map = {
        signed: 'Valid',
        valid: 'Valid',
        revoked: 'Dicabut',
        dicabut: 'Dicabut',
        pending: 'Menunggu',
        menunggu: 'Menunggu',
        processing: 'Diproses',
        diproses: 'Diproses',
        failed: 'Gagal',
        gagal: 'Gagal',
    };
    const key = String(status || '').toLowerCase();
    return map[key] || status || 'Valid';
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function FileFormatBadge({ filename }) {
    const ext = getFileExtension(filename).toUpperCase() || 'FILE';
    const styles = {
        PDF: 'bg-[#FCEBEC] text-[#8B0F14] ring-1 ring-inset ring-[#8B0F14]/20',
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

async function computeFileSha256(file) {
    if (typeof window !== 'undefined' && window.crypto?.subtle && file?.arrayBuffer) {
        const buffer = await file.arrayBuffer();
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    }

    const seed = `${file.name}-${file.size}-${file.lastModified}`;
    let hex = '';
    for (let i = 0; i < 64; i += 1) {
        const code = seed.charCodeAt(i % seed.length) + i * 17;
        hex += (code % 16).toString(16);
    }
    return hex;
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
    categories: pageCategories,
    documents: pageDocuments,
}) {
    const { props } = usePage();
    const user = props.auth?.user || {};
    const displayName = user.name || user.username || 'Ni Made Puspita';
    const bidangRaw = user.bidang || user.division || 'Bidang Statistik';
    const bidang =
        typeof bidangRaw === 'object'
            ? bidangRaw.name || 'Bidang Statistik'
            : bidangRaw;

    const categoryOptions = useMemo(() => {
        if (Array.isArray(pageCategories) && pageCategories.length > 0) {
            return pageCategories.map((cat, idx) =>
                typeof cat === 'string'
                    ? { id: idx + 1, name: cat }
                    : { id: cat.id ?? idx + 1, name: cat.name || cat.title || `Kategori ${idx + 1}` }
            );
        }
        return DEFAULT_CATEGORIES;
    }, [pageCategories]);

    const [isEntered, setIsEntered] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [toast, setToast] = useState(null);

    // State daftar dokumen pegawai
    const [documents, setDocuments] = useState(() => {
        if (Array.isArray(pageDocuments) && pageDocuments.length > 0) {
            return pageDocuments.map((doc, idx) => ({
                id: doc.id ?? idx + 1,
                title: doc.title || doc.name || 'Dokumen Tanpa Judul',
                category: doc.category?.name || doc.category || 'Umum',
                file_name: doc.file_name || doc.original_name || 'dokumen.pdf',
                file_size: doc.file_size || '-',
                sha256: doc.sha256 || doc.hash || '-',
                signed_at: doc.signed_at || doc.created_at || '-',
                status: formatStatus(doc.status),
            }));
        }
        return INITIAL_DOCUMENTS;
    });

    // State Form & Antrean Penandatanganan Digital (Batch maks 10: PDF, CSV, XLSX)
    const fileInputRef = useRef(null);
    const prepTimersRef = useRef(new Map());
    const [selectedCategory, setSelectedCategory] = useState(categoryOptions[0]?.name || 'Laporan Statistik');
    // Array<{ id, file, title, defaultTitle, stage: 'preparing' | 'ready' | 'signing' | 'done', progress: number }>
    const [queuedFiles, setQueuedFiles] = useState([]);
    const [isDragging, setIsDragging] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [signProgress, setSignProgress] = useState(0); // 0 -> 100 (garis indikator tanpa angka)
    const [formErrors, setFormErrors] = useState({});

    // State Filter, Search, Paginasi & Modal Detail
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('semua');
    const [currentPage, setCurrentPage] = useState(1);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState(null);
    const itemsPerPage = 5;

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

    // Bersihkan seluruh timer staging antrean saat komponen unmount
    useEffect(() => {
        const timersMap = prepTimersRef.current;
        return () => {
            timersMap.forEach((entry) => {
                if (entry.timeoutId) window.clearTimeout(entry.timeoutId);
                if (entry.intervalId) window.clearInterval(entry.intervalId);
            });
            timersMap.clear();
        };
    }, []);

    useEffect(() => {
        if (!toast || toast.type === 'loading') return undefined;
        const timer = window.setTimeout(() => setToast(null), 4500);
        return () => window.clearTimeout(timer);
    }, [toast]);

    const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
    }`;

    // Status kesiapan antrean di panel kanan
    const isPreparingFiles = useMemo(
        () => queuedFiles.some((item) => item.stage === 'preparing'),
        [queuedFiles]
    );
    const readyFilesCount = useMemo(
        () => queuedFiles.filter((item) => item.stage === 'ready' || item.stage === 'done').length,
        [queuedFiles]
    );

    // Statistik Dinamis Berdasarkan Daftar Dokumen
    const statsSummary = useMemo(() => {
        const total = documents.length;
        const valid = documents.filter((doc) => doc.status === 'Valid').length;
        const issues = documents.filter((doc) => doc.status === 'Gagal' || doc.status === 'Dicabut').length;
        return { total, valid, issues };
    }, [documents]);

    // Filter & Pencarian Tabel Riwayat
    const filteredDocuments = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        return documents.filter((doc) => {
            const matchStatus = statusFilter === 'semua' || doc.status === statusFilter;
            if (!matchStatus) return false;
            if (!keyword) return true;
            return [doc.title, doc.category, doc.file_name, doc.sha256]
                .some((val) => String(val || '').toLowerCase().includes(keyword));
        });
    }, [documents, searchQuery, statusFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredDocuments.length / itemsPerPage));
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedDocuments = filteredDocuments.slice(startIndex, startIndex + itemsPerPage);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter]);

    const clearItemPrepTimer = (id) => {
        const existing = prepTimersRef.current.get(id);
        if (existing) {
            if (existing.timeoutId) window.clearTimeout(existing.timeoutId);
            if (existing.intervalId) window.clearInterval(existing.intervalId);
            prepTimersRef.current.delete(id);
        }
    };

    const clearAllPrepTimers = () => {
        prepTimersRef.current.forEach((entry) => {
            if (entry.timeoutId) window.clearTimeout(entry.timeoutId);
            if (entry.intervalId) window.clearInterval(entry.intervalId);
        });
        prepTimersRef.current.clear();
    };

    // Simulasi pemuatan & pemeriksaan berkas di panel kanan (0 -> 100%) sebelum siap di-sign
    const startFilePreparationSimulation = (itemId, delayMs = 0) => {
        clearItemPrepTimer(itemId);

        const durationMs = 1150;
        const tickMs = 40;

        const timeoutId = window.setTimeout(() => {
            const startTime = Date.now();
            const intervalId = window.setInterval(() => {
                const elapsed = Date.now() - startTime;
                const rawRatio = Math.min(1, elapsed / durationMs);
                const easedProgress = Math.round((1 - Math.pow(1 - rawRatio, 2.2)) * 100);

                if (rawRatio >= 1) {
                    clearItemPrepTimer(itemId);
                    setQueuedFiles((prev) =>
                        prev.map((item) =>
                            item.id === itemId && item.stage === 'preparing'
                                ? { ...item, stage: 'ready', progress: 100 }
                                : item
                        )
                    );
                } else {
                    setQueuedFiles((prev) =>
                        prev.map((item) =>
                            item.id === itemId && item.stage === 'preparing'
                                ? { ...item, progress: Math.max(8, easedProgress) }
                                : item
                        )
                    );
                }
            }, tickMs);

            prepTimersRef.current.set(itemId, { timeoutId: null, intervalId });
        }, delayMs);

        prepTimersRef.current.set(itemId, { timeoutId, intervalId: null });
    };

    const handleCopyText = async (text, label = 'Teks') => {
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

    const handleAddFiles = (fileList) => {
        const incoming = Array.from(fileList || []);
        if (incoming.length === 0) return;

        const remainingSlots = MAX_BATCH_FILES - queuedFiles.length;
        if (remainingSlots <= 0) {
            setFormErrors((prev) => ({
                ...prev,
                files: `Batas maksimal ${MAX_BATCH_FILES} berkas per batch telah tercapai.`,
            }));
            setToast({
                id: Date.now(),
                type: 'error',
                message: `Maksimal ${MAX_BATCH_FILES} berkas (PDF, CSV, XLSX) dalam satu batch upload.`,
            });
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
                stage: 'preparing',
                progress: 4,
            });
        }

        if (validItems.length > 0) {
            setQueuedFiles((prev) => [...prev, ...validItems]);
            setFormErrors((prev) => ({ ...prev, files: undefined, titles: undefined }));

            validItems.forEach((item, idx) => {
                startFilePreparationSimulation(item.id, idx * 220);
            });
        }

        const warnings = [];
        if (rejectedFormat > 0) {
            warnings.push(`${rejectedFormat} berkas bukan PDF/CSV/XLSX diabaikan`);
        }
        if (rejectedSize > 0) {
            warnings.push(`${rejectedSize} berkas melebihi 10 MB diabaikan`);
        }
        if (truncatedCount > 0) {
            warnings.push(`maksimal ${MAX_BATCH_FILES} berkas per batch (${truncatedCount} berkas tidak ditambahkan)`);
        }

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
        clearItemPrepTimer(id);
        setQueuedFiles((prev) => prev.filter((item) => item.id !== id));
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
        if (formErrors.titles) {
            setFormErrors((prev) => ({ ...prev, titles: undefined }));
        }
    };

    const handleResetForm = () => {
        clearAllPrepTimers();
        setSelectedCategory(categoryOptions[0]?.name || 'Laporan Statistik');
        setQueuedFiles([]);
        setSignProgress(0);
        setFormErrors({});
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSignSubmit = async (event) => {
        event.preventDefault();

        if (isPreparingFiles) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Tunggu hingga seluruh berkas di antrean selesai dimuat sebelum melakukan Sign.',
            });
            return;
        }

        const nextErrors = {};
        if (!selectedCategory) {
            nextErrors.category = 'Pilih kategori dokumen bidang.';
        }
        if (queuedFiles.length === 0) {
            nextErrors.files = 'Unggah minimal 1 berkas PDF, CSV, atau XLSX (maksimal 10 berkas).';
        } else if (queuedFiles.some((item) => !item.title.trim())) {
            nextErrors.titles = 'Setiap dokumen dalam antrean wajib memiliki judul sebelum ditandatangani.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setFormErrors(nextErrors);
            setToast({
                id: Date.now(),
                type: 'error',
                message: nextErrors.files || nextErrors.titles || 'Periksa kembali isian formulir Anda.',
            });
            return;
        }

        setIsSubmitting(true);
        setSignProgress(5);
        setQueuedFiles((prev) =>
            prev.map((item) => ({ ...item, stage: 'signing', progress: 0 }))
        );
        setToast({
            id: Date.now(),
            type: 'loading',
            message: 'Menghitung hash SHA-256 & menandatangani dokumen...',
        });

        try {
            // Penghitungan hash SHA-256 & animasi demo per berkas SETELAH tombol Sign diklik
            const hashedBatch = [];
            const totalItems = queuedFiles.length;

            for (let i = 0; i < totalItems; i += 1) {
                const item = queuedFiles[i];

                setQueuedFiles((prev) =>
                    prev.map((q) =>
                        q.id === item.id ? { ...q, stage: 'signing', progress: 35 } : q
                    )
                );
                setSignProgress(Math.round(8 + (i / totalItems) * 65 + (25 / totalItems)));

                const sha256 = await computeFileSha256(item.file);
                hashedBatch.push({
                    ...item,
                    sha256,
                });

                // Jeda animasi bertahap agar alur demo terlihat jelas di panel kanan
                await new Promise((resolve) => window.setTimeout(resolve, 420));

                setQueuedFiles((prev) =>
                    prev.map((q) =>
                        q.id === item.id ? { ...q, stage: 'done', progress: 100 } : q
                    )
                );
                setSignProgress(Math.round(8 + ((i + 1) / totalItems) * 65));
            }

            const hasBackendRoute =
                typeof route === 'function' &&
                typeof route().has === 'function' &&
                route().has('employee.sign-document.store');

            if (hasBackendRoute) {
                const formData = new FormData();
                formData.append('category', selectedCategory);
                hashedBatch.forEach((item, index) => {
                    formData.append(`documents[${index}][title]`, item.title.trim());
                    formData.append(`documents[${index}][sha256]`, item.sha256);
                    formData.append(`documents[${index}][file]`, item.file);
                });

                router.post(route('employee.sign-document.store'), formData, {
                    forceFormData: true,
                    preserveScroll: true,
                    onProgress: (progress) => {
                        if (progress?.percentage) {
                            const mapped = Math.round(73 + (progress.percentage / 100) * 22);
                            setSignProgress((prev) => Math.max(prev, Math.min(95, mapped)));
                        }
                    },
                    onSuccess: () => {
                        setSignProgress(100);
                        window.setTimeout(() => {
                            setIsSubmitting(false);
                            handleResetForm();
                            setToast({
                                id: Date.now(),
                                type: 'success',
                                message: `${hashedBatch.length} dokumen berhasil diverifikasi dan ditandatangani.`,
                            });
                        }, 300);
                    },
                    onError: (errors) => {
                        setIsSubmitting(false);
                        setSignProgress(0);
                        setQueuedFiles((prev) =>
                            prev.map((q) => ({ ...q, stage: 'ready', progress: 100 }))
                        );
                        setFormErrors(errors || {});
                        setToast({
                            id: Date.now(),
                            type: 'error',
                            message: 'Gagal memproses tanda tangan dokumen. Periksa kembali berkas Anda.',
                        });
                    },
                });
                return;
            }

            // Mode demonstrasi interaktif: garis progres mulus hingga 100%
            setSignProgress(86);
            await new Promise((resolve) => window.setTimeout(resolve, 260));
            setSignProgress(95);
            await new Promise((resolve) => window.setTimeout(resolve, 240));
            setSignProgress(100);
            await new Promise((resolve) => window.setTimeout(resolve, 320));

            const nowStr = new Date().toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });

            const newlySignedDocs = hashedBatch.map((item, index) => ({
                id: Date.now() + index,
                title: item.title.trim(),
                category: selectedCategory,
                file_name: item.file.name,
                file_size: formatBytes(item.file.size),
                sha256: item.sha256,
                signed_at: `${nowStr} WITA`,
                status: 'Valid',
            }));

            setDocuments((prev) => [...newlySignedDocs, ...prev]);
            setIsSubmitting(false);
            handleResetForm();

            if (newlySignedDocs.length === 1) {
                setSelectedDocument(newlySignedDocs[0]);
            }

            setToast({
                id: Date.now(),
                type: 'success',
                message:
                    newlySignedDocs.length === 1
                        ? `Dokumen "${newlySignedDocs[0].title}" berhasil ditandatangani (SHA-256 terbit).`
                        : `${newlySignedDocs.length} dokumen batch berhasil ditandatangani (SHA-256 terbit).`,
            });
        } catch {
            setIsSubmitting(false);
            setSignProgress(0);
            setQueuedFiles((prev) =>
                prev.map((q) => ({ ...q, stage: 'ready', progress: 100 }))
            );
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Terjadi kesalahan saat menghitung hash SHA-256 berkas.',
            });
        }
    };

    const handleRefreshDocuments = () => {
        setIsRefreshing(true);
        setToast({
            id: Date.now(),
            type: 'loading',
            message: 'Memuat ulang daftar dokumen tanda tangan digital...',
        });

        window.setTimeout(() => {
            setIsRefreshing(false);
            setToast({
                id: Date.now(),
                type: 'success',
                message: 'Daftar dokumen berhasil diperbarui.',
            });
        }, 550);
    };

    // Cetak Bukti Tanda Tangan Digital (Layout A4 Konsisten SIVALDEN)
    const handlePrintReceipt = (docItem) => {
        if (!docItem) return;

        const extLabel = getFileExtension(docItem.file_name).toUpperCase() || 'DOKUMEN';
        const printedAt = new Date().toLocaleString('id-ID', {
            dateStyle: 'long',
            timeStyle: 'short',
        });

        const printHtml = `
            <!DOCTYPE html>
            <html lang="id">
            <head>
                <meta charset="utf-8" />
                <title>Bukti Tanda Tangan Digital - ${escapeHtml(docItem.title)}</title>
                <style>
                    @page { size: A4 portrait; margin: 16mm; }
                    * { box-sizing: border-box; margin: 0; padding: 0; }
                    body {
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
                        color: #262626;
                        font-size: 10pt;
                        line-height: 1.5;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                    .kop {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        border-bottom: 3px solid #8B0F14;
                        padding-bottom: 12px;
                        margin-bottom: 18px;
                    }
                    .kop-brand { display: flex; align-items: center; gap: 10px; }
                    .kop-logo {
                        width: 38px; height: 38px; border-radius: 8px;
                        background: #8B0F14; color: #FFFFFF;
                        display: flex; align-items: center; justify-content: center;
                        font-weight: 800; font-size: 13pt;
                    }
                    .kop-title { font-size: 13pt; font-weight: 800; color: #262626; }
                    .kop-sub { font-size: 8.5pt; color: #7F8C8D; }
                    .kop-meta { text-align: right; font-size: 8.5pt; color: #525252; }

                    .banner {
                        background: #F9FAFB;
                        border: 1px solid #E5E7EB;
                        border-left: 4px solid #8B0F14;
                        border-radius: 6px;
                        padding: 12px 14px;
                        margin-bottom: 18px;
                    }
                    .banner h1 { font-size: 12pt; font-weight: 800; color: #262626; }
                    .banner p { font-size: 8.5pt; color: #7F8C8D; margin-top: 2px; }

                    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
                    td {
                        padding: 9px 10px;
                        border: 1px solid #E5E7EB;
                        vertical-align: top;
                        font-size: 9.5pt;
                    }
                    td.label {
                        width: 32%;
                        background: #F9FAFB;
                        font-weight: 700;
                        color: #525252;
                    }
                    .mono { font-family: Consolas, 'Courier New', monospace; word-break: break-all; font-size: 8.5pt; }
                    .badge-valid {
                        display: inline-block;
                        padding: 2px 10px;
                        border-radius: 9999px;
                        background: #EAF6EE;
                        color: #1E8E3E;
                        border: 1px solid #1E8E3E;
                        font-weight: 700;
                        font-size: 8.5pt;
                    }
                    .footer {
                        margin-top: 24px;
                        padding-top: 10px;
                        border-top: 1px solid #E5E7EB;
                        display: flex;
                        justify-content: space-between;
                        font-size: 8pt;
                        color: #7F8C8D;
                    }
                </style>
            </head>
            <body>
                <div class="kop">
                    <div class="kop-brand">
                        <div class="kop-logo">SV</div>
                        <div>
                            <div class="kop-title">SIVALDEN</div>
                            <div class="kop-sub">Sistem Validasi Dokumen Elektronik · Pemerintah Kota Denpasar</div>
                        </div>
                    </div>
                    <div class="kop-meta">
                        <div><strong>Unit:</strong> ${escapeHtml(bidang)}</div>
                        <div><strong>Dicetak:</strong> ${escapeHtml(printedAt)} WITA</div>
                    </div>
                </div>

                <div class="banner">
                    <h1>Sertifikat Bukti Penandatanganan Dokumen Elektronik</h1>
                    <p>Dokumen telah terdaftar pada sistem SIVALDEN dengan sidik jari kriptografis SHA-256.</p>
                </div>

                <table>
                    <tr>
                        <td class="label">Judul Dokumen</td>
                        <td><strong>${escapeHtml(docItem.title)}</strong></td>
                    </tr>
                    <tr>
                        <td class="label">Kategori Bidang</td>
                        <td>${escapeHtml(docItem.category)}</td>
                    </tr>
                    <tr>
                        <td class="label">Berkas (${escapeHtml(extLabel)})</td>
                        <td>${escapeHtml(docItem.file_name)} (${escapeHtml(docItem.file_size)})</td>
                    </tr>
                    <tr>
                        <td class="label">Penandatangan & Unit Kerja</td>
                        <td>${escapeHtml(displayName)} — ${escapeHtml(bidang)}</td>
                    </tr>
                    <tr>
                        <td class="label">Waktu Penandatanganan</td>
                        <td>${escapeHtml(docItem.signed_at)}</td>
                    </tr>
                    <tr>
                        <td class="label">Status</td>
                        <td><span class="badge-valid">${escapeHtml(docItem.status)}</span></td>
                    </tr>
                    <tr>
                        <td class="label">Sidik Jari SHA-256</td>
                        <td class="mono">${escapeHtml(docItem.sha256)}</td>
                    </tr>
                </table>

                <div class="footer">
                    <span>Verifikasi publik dapat dilakukan melalui portal resmi SIVALDEN.</span>
                    <span>Dinas Komunikasi, Informatika dan Statistik Kota Denpasar</span>
                </div>
            </body>
            </html>
        `;

        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);

        const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
        if (frameDoc) {
            frameDoc.open();
            frameDoc.write(printHtml);
            frameDoc.close();
        }

        setToast({
            id: Date.now(),
            type: 'success',
            message: 'Bukti penandatanganan digital siap dicetak atau disimpan sebagai PDF.',
        });

        window.setTimeout(() => {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
            window.setTimeout(() => {
                if (document.body.contains(iframe)) {
                    document.body.removeChild(iframe);
                }
            }, 1500);
        }, 250);
    };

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
                                        <FileFormatBadge filename={selectedDocument.file_name} />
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
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition duration-200 hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-95"
                            >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="mt-4 space-y-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-xs">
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
                                <span className="shrink-0 text-[#7F8C8D]">Berkas Dokumen</span>
                                <span className="truncate font-medium text-[#262626]">
                                    {selectedDocument.file_name} ({selectedDocument.file_size})
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-2">
                                <span className="shrink-0 text-[#7F8C8D]">Penandatangan</span>
                                <span className="font-semibold text-[#262626]">
                                    {displayName}
                                </span>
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

                        {/* Kotak Sidik Jari SHA-256 */}
                        <div className="mt-4 rounded-xl border border-[#8B0F14]/20 bg-[#FCEBEC]/45 p-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B0F14]">
                                    Sidik Jari Kriptografis (SHA-256)
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleCopyText(selectedDocument.sha256, 'Hash SHA-256')}
                                    className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-[#8B0F14] shadow-xs transition hover:bg-[#8B0F14] hover:text-white active:scale-95"
                                >
                                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                    </svg>
                                    Salin Hash
                                </button>
                            </div>
                            <p className="mt-2 break-all rounded-lg border border-[#8B0F14]/15 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-[#262626]">
                                {selectedDocument.sha256}
                            </p>
                        </div>

                        <div className="mt-5 flex flex-col gap-2 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <Link
                                href="/validasi"
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#8B0F14]/25 bg-[#FCEBEC]/50 px-4 py-2 text-xs font-semibold text-[#8B0F14] transition hover:bg-[#8B0F14] hover:text-white active:scale-95"
                            >
                                Cek di Portal Validasi
                            </Link>

                            <div className="flex flex-col gap-2 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => setSelectedDocument(null)}
                                    className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] active:scale-95"
                                >
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </AnimatedModal>

            <div className="w-full min-w-0">
                {/* Header Halaman */}
                <div className={glideTransitionClass}>
                    <PageHeader
                        title="Sign Dokumen Digital"
                        description={`Unggah hingga ${MAX_BATCH_FILES} dokumen (PDF, CSV, XLSX) sekaligus pada ${bidang} untuk penerbitan sidik jari SHA-256 dan tanda tangan elektronik.`}
                    />
                </div>

                <div className={glideTransitionClass}>
                    {/* Metric Cards Ringkasan dengan Animasi Count-Up dari 0 */}
                    <StatCardGrid variant="dashboard" className="mt-5 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                        <StatCard
                            label="Total Dokumen Anda"
                            value={Number(statsSummary.total)}
                            detail={`Dokumen terdaftar pada ${bidang}`}
                            icon={<Icon name="document" className="h-5 w-5 sm:h-6 sm:w-6" />}
                            tone="maroon"
                        />
                        <StatCard
                            label="Dokumen Valid"
                            value={Number(statsSummary.valid)}
                            detail="SHA-256 & signature aktif"
                            icon={<Icon name="check" className="h-5 w-5 sm:h-6 sm:w-6" />}
                            tone="green"
                        />
                        <div className="col-span-2 lg:col-span-1">
                            <StatCard
                                label="Gagal / Dicabut"
                                value={Number(statsSummary.issues)}
                                detail="Perlu unggah ulang atau tidak berlaku"
                                icon={<Icon name="shield" className="h-5 w-5 sm:h-6 sm:w-6" />}
                                tone="red"
                            />
                        </div>
                    </StatCardGrid>

                    {/* SECTION UTAMA: CARD SIGN LEBAR (KIRI) + PANEL ANTREAN COMPACT (KANAN) */}
                    <section className="mt-5 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,1.72fr)_minmax(265px,0.78fr)] xl:grid-cols-[minmax(0,1.95fr)_minmax(285px,0.75fr)]">
                        {/* KIRI: CARD UNGGAH & TOMBOL SIGN (LEBAR & LUAS) */}
                        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                            <div>
                                <PanelHeader
                                    title="Unggah & Tandatangani Dokumen"
                                    subtitle="Pilih kategori lalu unggah berkas PDF, CSV, atau XLSX. Hash SHA-256 dihitung saat tombol Sign diklik."
                                />

                                <form id="sign-batch-form" onSubmit={handleSignSubmit} className="mt-4 space-y-4">
                                    {/* Kategori Dokumen */}
                                    <div>
                                        <label
                                            htmlFor="doc-category"
                                            className="block font-montserrat text-xs font-bold text-[#262626]"
                                        >
                                            Kategori Dokumen <span className="text-[#D92020]">*</span>
                                        </label>
                                        <select
                                            id="doc-category"
                                            value={selectedCategory}
                                            onChange={(e) => setSelectedCategory(e.target.value)}
                                            disabled={isSubmitting}
                                            className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs text-[#262626] outline-none transition focus:border-[#8B0F14] disabled:opacity-60"
                                        >
                                            {categoryOptions.map((cat) => (
                                                <option key={cat.id} value={cat.name}>
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Dropzone Batch Upload PDF, CSV, XLSX */}
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="block font-montserrat text-xs font-bold text-[#262626]">
                                                Berkas Dokumen (PDF, CSV, XLSX) <span className="text-[#D92020]">*</span>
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
                                                if (!isSubmitting) {
                                                    handleAddFiles(e.dataTransfer?.files);
                                                }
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
                                                        ? 'border-[#1E8E3E]/45 bg-[#E6F4EA]/20 hover:border-[#8B0F14] hover:bg-[#FCEBEC]/20'
                                                        : 'border-[#D1D5DB] bg-[#F9FAFB] hover:border-[#8B0F14] hover:bg-[#FCEBEC]/25'
                                            }`}
                                        >
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept=".pdf,.csv,.xlsx,application/pdf,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                                multiple
                                                disabled={isSubmitting}
                                                className="hidden"
                                                onChange={(e) => handleAddFiles(e.target.files)}
                                            />

                                            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#8B0F14] shadow-xs transition-transform duration-200 group-hover:scale-105">
                                                <Icon name="upload" size={20} />
                                            </div>

                                            <div className="mt-2.5">
                                                <p className="text-xs font-semibold text-[#262626] sm:text-sm">
                                                    Seret & lepas berkas di sini, atau{' '}
                                                    <span className="text-[#8B0F14] underline">pilih dari perangkat</span>
                                                </p>
                                                <p className="mt-1 text-[11px] text-[#7F8C8D]">
                                                    Mendukung <strong className="text-[#525252]">PDF</strong>,{' '}
                                                    <strong className="text-[#525252]">CSV</strong>, dan{' '}
                                                    <strong className="text-[#525252]">XLSX</strong> hingga {MAX_BATCH_FILES} berkas sekaligus.
                                                </p>
                                            </div>
                                        </div>

                                        {formErrors.files && (
                                            <p className="mt-1.5 text-[11px] font-medium text-[#D92020]">
                                                {formErrors.files}
                                            </p>
                                        )}
                                        {formErrors.titles && (
                                            <p className="mt-1.5 text-[11px] font-medium text-[#D92020]">
                                                {formErrors.titles}
                                            </p>
                                        )}
                                    </div>
                                </form>
                            </div>

                            {/* Footer Aksi + Indikator Garis Loading 0 -> 100 (Tanpa Angka) */}
                            <div className="mt-5 border-t border-[#E5E7EB] pt-4">
                                {isSubmitting && (
                                    <div
                                        role="progressbar"
                                        aria-label="Memproses tanda tangan dokumen"
                                        className="mb-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FCEBEC]"
                                    >
                                        <div
                                            style={{ width: `${signProgress}%` }}
                                            className="h-full rounded-full bg-gradient-to-r from-[#8B0F14] via-[#B8141B] to-[#E6001A] transition-[width] duration-300 ease-out motion-reduce:transition-none"
                                        />
                                    </div>
                                )}

                                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={handleResetForm}
                                        disabled={isSubmitting || queuedFiles.length === 0}
                                        className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                    >
                                        Reset Antrean
                                    </button>

                                    <button
                                        type="submit"
                                        form="sign-batch-form"
                                        disabled={isSubmitting || isPreparingFiles}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <LoadingSpinner />
                                                Memproses Tanda Tangan...
                                            </>
                                        ) : isPreparingFiles ? (
                                            <>
                                                <LoadingSpinner />
                                                Menyiapkan Berkas...
                                            </>
                                        ) : (
                                            <>
                                                <Icon name="shield" size={16} />
                                                {queuedFiles.length > 1
                                                    ? `Sign ${queuedFiles.length} Dokumen Sekaligus`
                                                    : 'Sign & Terbitkan Validasi'}
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* KANAN: PANEL ANTREAN DOKUMEN COMPACT DENGAN INDIKATOR JUDUL AUTO-DETECT */}
                        <div className="flex min-w-0 flex-col rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-5">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h3 className="font-montserrat text-sm font-bold text-[#262626]">
                                        Antrean Dokumen
                                    </h3>
                                    <p className="mt-0.5 text-[11px] leading-4 text-[#7F8C8D]">
                                        {isPreparingFiles
                                            ? 'Memuat & mendeteksi judul dari nama berkas...'
                                            : isSubmitting
                                              ? 'Menghitung SHA-256 & tanda tangan...'
                                              : queuedFiles.length > 0
                                                ? 'Judul otomatis dari nama berkas — klik judul untuk mengubah.'
                                                : 'Siap dihitung SHA-256 & sign.'}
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
                                    <p className="mt-2 text-xs font-semibold text-[#262626]">
                                        Antrean kosong
                                    </p>
                                    <p className="mt-1 text-[11px] leading-4 text-[#7F8C8D]">
                                        Pilih berkas <strong className="text-[#525252]">PDF, CSV, XLSX</strong> di panel kiri (maks. 10 berkas).
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-3.5 flex flex-1 flex-col justify-between gap-2.5">
                                    <div className="max-h-[296px] space-y-2.5 overflow-y-auto overscroll-contain pr-0.5">
                                        {queuedFiles.map((item, idx) => {
                                            const itemLoading = item.stage === 'preparing' || item.stage === 'signing';
                                            const itemDone = item.stage === 'done';
                                            const isEditable = !isSubmitting && item.stage !== 'preparing';
                                            const isDefaultTitle = item.title.trim() === item.defaultTitle;

                                            return (
                                                <div
                                                    key={item.id}
                                                    className={`rounded-xl border p-2.5 transition-colors ${
                                                        item.stage === 'preparing'
                                                            ? 'border-[#8B0F14]/25 bg-[#FCEBEC]/20'
                                                            : item.stage === 'signing'
                                                              ? 'border-[#8B0F14]/45 bg-[#FCEBEC]/35'
                                                              : itemDone
                                                                ? 'border-[#1E8E3E]/35 bg-[#E6F4EA]/25'
                                                                : 'border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#8B0F14]/30 hover:bg-white'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        {itemLoading ? (
                                                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#FCEBEC]">
                                                                <LoadingSpinner className="h-3 w-3 text-[#8B0F14]" />
                                                            </span>
                                                        ) : itemDone ? (
                                                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#E6F4EA] text-[#1E8E3E]">
                                                                <Icon name="check" size={12} />
                                                            </span>
                                                        ) : (
                                                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#FCEBEC] font-montserrat text-[10px] font-bold text-[#8B0F14]">
                                                                {idx + 1}
                                                            </span>
                                                        )}

                                                        <div className="min-w-0 flex-1 space-y-1">
                                                            {/* Penanda bahwa judul masih default deteksi sistem dari nama file */}
                                                            <div className="flex items-center justify-between gap-1.5">
                                                                {isDefaultTitle ? (
                                                                    <span
                                                                        title="Judul ini dideteksi otomatis oleh sistem dari nama berkas. Klik kolom di bawah untuk mengubah."
                                                                        className="inline-flex min-w-0 items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-semibold text-[#92400E]"
                                                                    >
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-flex min-w-0 items-center gap-1 rounded bg-[#E6F4EA] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#1E8E3E]">
                                                                        <svg className="h-2.5 w-2.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                                        </svg>
                                                                        <span className="truncate">Judul disesuaikan</span>
                                                                    </span>
                                                                )}

                                                                {isEditable && (
                                                                    isDefaultTitle ? (
                                                                        <span className="shrink-0 text-[9.5px] font-medium text-[#8B0F14]">
                                                                            Klik untuk ubah
                                                                        </span>
                                                                    ) : (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleResetQueuedTitle(item.id)}
                                                                            title="Kembalikan judul ke deteksi otomatis nama berkas"
                                                                            className="shrink-0 text-[9.5px] font-semibold text-[#7F8C8D] underline transition hover:text-[#8B0F14]"
                                                                        >
                                                                            Reset default
                                                                        </button>
                                                                    )
                                                                )}
                                                            </div>

                                                            {/* Input Judul Dokumen dengan Ikon Edit */}
                                                            <div className="relative">
                                                                <input
                                                                    type="text"
                                                                    value={item.title}
                                                                    disabled={!isEditable}
                                                                    aria-label={`Judul dokumen untuk ${item.file.name}`}
                                                                    onChange={(e) => handleUpdateQueuedTitle(item.id, e.target.value)}
                                                                    placeholder="Masukkan judul dokumen..."
                                                                    className={`w-full rounded border bg-white py-1 pl-2 pr-6 text-[11px] font-semibold text-[#262626] outline-none transition focus:border-solid focus:border-[#8B0F14] disabled:bg-[#F9FAFB] disabled:text-[#7F8C8D] ${
                                                                        isDefaultTitle && isEditable
                                                                            ? 'border-dashed border-[#8B0F14]/40'
                                                                            : 'border-solid border-[#E5E7EB]'
                                                                    }`}
                                                                />
                                                                {isEditable && (
                                                                    <svg
                                                                        aria-hidden="true"
                                                                        className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#9CA3AF]"
                                                                        fill="none"
                                                                        viewBox="0 0 24 24"
                                                                        stroke="currentColor"
                                                                        strokeWidth={2}
                                                                    >
                                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                                                                    </svg>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center justify-between gap-1 text-[10px] text-[#7F8C8D]">
                                                                <div className="flex min-w-0 items-center gap-1">
                                                                    <FileFormatBadge filename={item.file.name} />
                                                                    <span className="min-w-0 truncate">{item.file.name}</span>
                                                                    <span className="shrink-0">· {formatBytes(item.file.size)}</span>
                                                                </div>

                                                                {item.stage === 'preparing' ? (
                                                                    <span className="shrink-0 font-semibold text-[#8B0F14]">
                                                                        Memuat...
                                                                    </span>
                                                                ) : item.stage === 'signing' ? (
                                                                    <span className="shrink-0 font-semibold text-[#8B0F14]">
                                                                        Signing...
                                                                    </span>
                                                                ) : itemDone ? (
                                                                    <span className="shrink-0 font-semibold text-[#1E8E3E]">
                                                                        Selesai
                                                                    </span>
                                                                ) : (
                                                                    <span className="shrink-0 font-semibold text-[#1E8E3E]">
                                                                        Siap
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            disabled={isSubmitting}
                                                            onClick={() => handleRemoveQueuedFile(item.id)}
                                                            aria-label={`Hapus ${item.file.name}`}
                                                            title="Hapus dari antrean"
                                                            className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#7F8C8D] transition hover:border-[#D92020]/30 hover:bg-[#FCEBEC] hover:text-[#D92020] disabled:opacity-40"
                                                        >
                                                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                                            </svg>
                                                        </button>
                                                    </div>

                                                    {/* Garis indikator loading per berkas (0 - 100 tanpa angka) */}
                                                    {itemLoading && (
                                                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#FCEBEC]">
                                                            <div
                                                                style={{ width: `${item.progress}%` }}
                                                                className="h-full rounded-full bg-gradient-to-r from-[#8B0F14] to-[#D92020] transition-[width] duration-150 ease-out motion-reduce:transition-none"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2 text-[10px] text-[#7F8C8D]">
                                        <span>Status antrean</span>
                                        <span className="font-semibold text-[#262626]">
                                            {readyFilesCount} dari {queuedFiles.length} berkas siap
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* TABEL RIWAYAT DOKUMEN YANG DITANDATANGANI */}
                    <section className="mt-6 min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
                        {/* Header Kontrol: Pencarian, Filter Status & Refresh */}
                        <div className="flex flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                            <div className="min-w-0">
                                <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                    Riwayat Dokumen Ditandatangani
                                </h3>
                                <p className="mt-0.5 text-xs text-[#7F8C8D]">
                                    Daftar dokumen yang telah Anda proses pada {bidang}.
                                </p>
                            </div>

                            <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center lg:w-auto">
                                {/* Input Pencarian */}
                                <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-initial">
                                    <svg
                                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Cari judul, nama berkas, hash..."
                                        className="w-full rounded-lg border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-xs text-[#262626] outline-none transition focus:border-[#8B0F14]"
                                    />
                                </div>

                                {/* Filter Status & Refresh */}
                                <div className="flex items-center gap-2">
                                    <select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        aria-label="Filter status dokumen"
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
                                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#7F8C8D] shadow-sm transition hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-95 disabled:opacity-50"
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

                        {/* TAMPILAN MOBILE */}
                        <div className="divide-y divide-[#E5E7EB] md:hidden">
                            {paginatedDocuments.length > 0 ? (
                                paginatedDocuments.map((doc) => (
                                    <article
                                        key={doc.id}
                                        className="space-y-2.5 p-4 transition-colors duration-150 hover:bg-[#FCEBEC]/20"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="break-words text-xs font-bold text-[#262626]">
                                                    {doc.title}
                                                </p>
                                                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#7F8C8D]">
                                                    <FileFormatBadge filename={doc.file_name} />
                                                    <span className="truncate">
                                                        {doc.file_name} ({doc.file_size})
                                                    </span>
                                                </div>
                                            </div>
                                            <StatusBadge status={doc.status} />
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#7F8C8D]">
                                            <span>{doc.category} · {doc.signed_at}</span>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 border-t border-[#F0F1F2] pt-2">
                                            <span className="truncate font-mono text-[10px] text-[#7F8C8D]">
                                                SHA-256: {doc.sha256.slice(0, 16)}...
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedDocument(doc)}
                                                className="shrink-0 rounded-md bg-[#FCEBEC] px-2.5 py-1 text-[10px] font-semibold text-[#8B0F14] transition hover:bg-[#8B0F14] hover:text-white"
                                            >
                                                Detail Bukti
                                            </button>
                                        </div>
                                    </article>
                                ))
                            ) : (
                                <div className="px-6 py-10 text-center text-xs text-[#7F8C8D]">
                                    Tidak ada dokumen yang sesuai dengan filter pencarian.
                                </div>
                            )}
                        </div>

                        {/* TAMPILAN DESKTOP */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full min-w-[760px] text-left text-xs">
                                <thead className="bg-[#F9FAFB] font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                    <tr>
                                        <th className="px-5 py-3">Judul & Berkas Dokumen</th>
                                        <th className="px-5 py-3">Kategori</th>
                                        <th className="px-5 py-3">Hash SHA-256</th>
                                        <th className="px-5 py-3">Waktu Sign</th>
                                        <th className="px-5 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {paginatedDocuments.length > 0 ? (
                                        paginatedDocuments.map((doc) => (
                                            <tr
                                                key={doc.id}
                                                className="transition-colors duration-150 hover:bg-[#FCEBEC]/25"
                                            >
                                                <td className="px-5 py-3.5">
                                                    <p className="font-semibold text-[#262626]">
                                                        {doc.title}
                                                    </p>
                                                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#7F8C8D]">
                                                        <FileFormatBadge filename={doc.file_name} />
                                                        <span>
                                                            {doc.file_name} · {doc.file_size}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <span className="inline-flex rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                        {doc.category}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyText(doc.sha256, 'Hash SHA-256')}
                                                        title="Klik untuk menyalin hash lengkap"
                                                        className="inline-flex items-center gap-1.5 rounded bg-[#F9FAFB] px-2 py-1 font-mono text-[10px] text-[#525252] transition hover:bg-[#FCEBEC] hover:text-[#8B0F14]"
                                                    >
                                                        <span>{doc.sha256.slice(0, 16)}...</span>
                                                        <svg className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                        </svg>
                                                    </button>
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
                                                        onClick={() => setSelectedDocument(doc)}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#262626] transition hover:border-[#8B0F14] hover:bg-[#FCEBEC] hover:text-[#8B0F14] active:scale-95"
                                                    >
                                                        Detail
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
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

                        {/* NAVIGASI PAGINASI */}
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
                                <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Sebelumnya
                                    </button>

                                    <span className="px-1 text-xs font-medium text-[#7F8C8D] sm:hidden">
                                        Halaman {currentPage} / {totalPages}
                                    </span>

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
                                        onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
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