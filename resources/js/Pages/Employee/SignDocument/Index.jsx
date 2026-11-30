import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import EmployeeLayout from '@/Layouts/EmployeeLayout';
import {
    EmptyState,
    FilterTabs,
    Icon,
    ModalPortal,
    PageHeader,
    PanelHeader,
    SearchField,
    StatCard,
    StatusBadge,
    ToastPortal,
} from '@/Components/EmployeeUI';

const DUMMY_CATEGORIES = [
    { id: '9d4e8a12-1b3c-4f5a-8e9d-100000000001', name: 'Laporan Statistik' },
    { id: '9d4e8a12-1b3c-4f5a-8e9d-100000000002', name: 'Data Sektoral' },
    { id: '9d4e8a12-1b3c-4f5a-8e9d-100000000003', name: 'Profil Wilayah' },
    { id: '9d4e8a12-1b3c-4f5a-8e9d-100000000004', name: 'Surat Keterangan' },
    { id: '9d4e8a12-1b3c-4f5a-8e9d-100000000005', name: 'Surat Rekomendasi' },
    { id: '9d4e8a12-1b3c-4f5a-8e9d-100000000006', name: 'Berita Acara' },
];

const INITIAL_MY_DOCUMENTS = [
    {
        id: '9d5f1a10-7c2b-41d8-9a11-200000000001',
        category_id: '9d4e8a12-1b3c-4f5a-8e9d-100000000001',
        category_name: 'Laporan Statistik',
        name: 'Laporan Statistik Sektoral Triwulan III 2026',
        file_name: 'laporan-statistik-triwulan-3-2026.pdf',
        file_size: '1,42 MB',
        file_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        file_signature: 'SIG-DPS-2026-9F8A7C6E5D4B3A21',
        status: 'Valid',
        error_message: null,
        uploaded_at: '18 Nov 2026 · 10.15',
    },
    {
        id: '9d5f1a10-7c2b-41d8-9a11-200000000002',
        category_id: '9d4e8a12-1b3c-4f5a-8e9d-100000000002',
        category_name: 'Data Sektoral',
        name: 'Rekapitulasi Indikator Kependudukan Denpasar Selatan',
        file_name: 'indikator-kependudukan-densel.pdf',
        file_size: '890 KB',
        file_hash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
        file_signature: 'SIG-DPS-2026-3C1E8B4A9D7F2E10',
        status: 'Valid',
        error_message: null,
        uploaded_at: '17 Nov 2026 · 14.32',
    },
    {
        id: '9d5f1a10-7c2b-41d8-9a11-200000000003',
        category_id: '9d4e8a12-1b3c-4f5a-8e9d-100000000003',
        category_name: 'Profil Wilayah',
        name: 'Profil Infrastruktur Digital Kecamatan Denpasar Barat',
        file_name: 'profil-tik-denbar-2026.pdf',
        file_size: '2,15 MB',
        file_hash: '7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451',
        file_signature: 'SIG-DPS-2026-6A5D4C3B2E1F0987',
        status: 'Valid',
        error_message: null,
        uploaded_at: '16 Nov 2026 · 09.48',
    },
    {
        id: '9d5f1a10-7c2b-41d8-9a11-200000000004',
        category_id: '9d4e8a12-1b3c-4f5a-8e9d-100000000006',
        category_name: 'Berita Acara',
        name: 'Berita Acara Verifikasi Walidata Kominfo',
        file_name: 'ba-verifikasi-walidata-scan.pdf',
        file_size: '3,80 MB',
        file_hash: null,
        file_signature: null,
        status: 'Gagal',
        error_message: 'Struktur teks PDF tidak dapat diekstrak (berkas hasil pindaian tanpa lapisan OCR).',
        uploaded_at: '15 Nov 2026 · 16.05',
    },
    {
        id: '9d5f1a10-7c2b-41d8-9a11-200000000005',
        category_id: '9d4e8a12-1b3c-4f5a-8e9d-100000000004',
        category_name: 'Surat Keterangan',
        name: 'Surat Keterangan Validasi Dataset Terbuka',
        file_name: 'sk-validasi-dataset-2026.pdf',
        file_size: '540 KB',
        file_hash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
        file_signature: 'SIG-DPS-2026-8B7A6C5D4E3F2A19',
        status: 'Valid',
        error_message: null,
        uploaded_at: '14 Nov 2026 · 11.20',
    },
    {
        id: '9d5f1a10-7c2b-41d8-9a11-200000000006',
        category_id: '9d4e8a12-1b3c-4f5a-8e9d-100000000005',
        category_name: 'Surat Rekomendasi',
        name: 'Surat Rekomendasi Integrasi Sistem Informasi Daerah',
        file_name: 'rekomendasi-integrasi-simda.pdf',
        file_size: '715 KB',
        file_hash: 'fcde2b2edba56bf408601fb721fe9b5c338d10ee429ea04fae5511b68fbf8fb9',
        file_signature: 'SIG-DPS-2026-1D2E3F4A5B6C7D8E',
        status: 'Valid',
        error_message: null,
        uploaded_at: '12 Nov 2026 · 13.50',
    },
];

function formatFileSize(bytes) {
    if (!bytes && bytes !== 0) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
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

export default function SignDocumentIndex() {
    const { props } = usePage();
    const categories = props.categories?.length ? props.categories : DUMMY_CATEGORIES;
    const bidangRaw = props.auth?.user?.bidang || props.auth?.user?.division || 'Bidang Statistik';
    const userBidang = typeof bidangRaw === 'object' ? bidangRaw.name || 'Bidang Statistik' : bidangRaw;

    const fileInputRef = useRef(null);
    const [mounted, setMounted] = useState(false);
    const [toast, setToast] = useState(null);

    // State Formulir Sign Dokumen
    const [selectedCategoryId, setSelectedCategoryId] = useState('');
    const [documentName, setDocumentName] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [previewResult, setPreviewResult] = useState(null);

    // State Riwayat & Filter
    const [documents, setDocuments] = useState(INITIAL_MY_DOCUMENTS);
    const [activeTab, setActiveTab] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    // Dropdown & Modal Detail
    const [activeDropdown, setActiveDropdown] = useState(null);
    const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
    const [detailDoc, setDetailDoc] = useState(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        const message = props.flash?.error || props.flash?.success;
        if (!message) return;

        setToast({
            id: Date.now(),
            type: props.flash?.error ? 'error' : 'success',
            message,
        });
    }, [props.flash?.error, props.flash?.success]);

    useEffect(() => {
        if (!toast || toast.type === 'loading') return undefined;

        const timer = window.setTimeout(() => setToast(null), 4500);
        return () => window.clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        const handleScroll = () => setActiveDropdown(null);
        window.addEventListener('scroll', handleScroll, true);
        return () => window.removeEventListener('scroll', handleScroll, true);
    }, []);

    const selectedCategory = useMemo(
        () => categories.find((cat) => String(cat.id) === String(selectedCategoryId)) || null,
        [categories, selectedCategoryId]
    );

    const handleFileChosen = (file) => {
        if (!file) return;
        setSelectedFile({
            name: file.name,
            size: formatFileSize(file.size),
            type: file.type || 'application/pdf',
        });

        if (!documentName.trim()) {
            const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
            setDocumentName(cleanTitle);
        }

        setPreviewResult(null);
    };

    const handleResetForm = () => {
        setSelectedCategoryId('');
        setDocumentName('');
        setSelectedFile(null);
        setPreviewResult(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSimulateSign = (event) => {
        event.preventDefault();

        if (!selectedCategoryId) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Silakan pilih kategori dokumen terlebih dahulu.',
            });
            return;
        }

        if (!documentName.trim()) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Nama dokumen wajib diisi sebelum proses tanda tangan.',
            });
            return;
        }

        if (!selectedFile) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: 'Pilih berkas dokumen PDF yang akan diunggah terlebih dahulu.',
            });
            return;
        }

        const nowLabel = new Date().toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }) + ' · ' + new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
        });

        const mockRecord = {
            id: `9d5f1a10-7c2b-41d8-9a11-${Date.now().toString().slice(-12)}`,
            category_id: selectedCategory.id,
            category_name: selectedCategory.name,
            name: documentName.trim(),
            file_name: selectedFile.name,
            file_size: selectedFile.size,
            file_hash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
            file_signature: `SIG-DPS-2026-${Math.random().toString(16).slice(2, 10).toUpperCase()}`,
            status: 'Valid',
            error_message: null,
            uploaded_at: nowLabel,
        };

        setPreviewResult(mockRecord);
        setDocuments((prev) => [mockRecord, ...prev]);
        setActiveTab('all');
        setToast({
            id: Date.now(),
            type: 'success',
            message: `Dokumen "${mockRecord.name}" berhasil diekstrak dan diterbitkan hash-nya.`,
        });
    };

    const handleCopyText = (text, label) => {
        if (!text) return;
        navigator.clipboard?.writeText(text);
        setActiveDropdown(null);
        setToast({
            id: Date.now(),
            type: 'success',
            message: `${label} berhasil disalin ke clipboard.`,
        });
    };

    const toggleDropdown = (id, event) => {
        event.stopPropagation();
        if (activeDropdown === id) {
            setActiveDropdown(null);
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        setDropdownPos({
            top: Math.min(rect.bottom + 4, Math.max(12, window.innerHeight - 170)),
            left: Math.min(Math.max(16, rect.right - 208), Math.max(16, window.innerWidth - 224)),
        });
        setActiveDropdown(id);
    };

    const validCount = useMemo(
        () => documents.filter((doc) => doc.status === 'Valid').length,
        [documents]
    );
    const failedCount = useMemo(
        () => documents.filter((doc) => doc.status !== 'Valid').length,
        [documents]
    );

    const filteredDocuments = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();

        return documents.filter((doc) => {
            const matchTab =
                activeTab === 'all' ||
                (activeTab === 'valid' && doc.status === 'Valid') ||
                (activeTab === 'failed' && doc.status !== 'Valid');
            const matchCategory = !filterCategory || String(doc.category_id) === String(filterCategory);
            const matchKeyword =
                !keyword ||
                [doc.name, doc.category_name, doc.file_name, doc.file_hash || '', doc.file_signature || '']
                    .some((val) => val.toLowerCase().includes(keyword));

            return matchTab && matchCategory && matchKeyword;
        });
    }, [documents, activeTab, filterCategory, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredDocuments.length / itemsPerPage));
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedDocuments = filteredDocuments.slice(startIndex, startIndex + itemsPerPage);

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, filterCategory, searchQuery]);

    return (
        <EmployeeLayout>
            <Head title="Sign Dokumen - SIVALDEN" />

            <div
                onClick={() => setActiveDropdown(null)}
                className="min-h-full w-full min-w-0 space-y-5 sm:space-y-6"
            >
                {/* PORTAL TOAST NOTIFICATION */}
                <ToastPortal
                    mounted={mounted}
                    toast={toast}
                    onClose={() => setToast(null)}
                />

                {/* PAGE HEADER */}
                <PageHeader
                    title="Sign & Registrasi Dokumen"
                    description={`Unggah dokumen resmi pada ${userBidang} sesuai kategori yang ditetapkan Admin Bidang untuk ekstraksi metadata dan penerbitan SHA-256 hash.`}
                />

                {/* STATISTIC CARDS */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                    <StatCard
                        label="Total Dokumen"
                        value={documents.length}
                        detail={`Diunggah pada ${userBidang}`}
                        icon="document"
                        tone="maroon"
                    />
                    <StatCard
                        label="Dokumen Valid"
                        value={validCount}
                        detail="Hash SHA-256 & signature sah"
                        icon="check"
                        tone="green"
                    />
                    <div className="col-span-2 lg:col-span-1">
                        <StatCard
                            label="Gagal / Perlu Cek"
                            value={failedCount}
                            detail="Kendala ekstraksi struktur PDF"
                            icon="shield"
                            tone="red"
                        />
                    </div>
                </div>

                {/* WORKSPACE SIGN DOKUMEN & PANEL EKSTRAKSI HASH */}
                <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
                    {/* FORMULIR UNGGAH DOKUMEN */}
                    <form
                        onSubmit={handleSimulateSign}
                        className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6"
                    >
                        <div className="space-y-5">
                            <PanelHeader
                                title="Formulir Pengajuan Sign Dokumen"
                                subtitle="Pilih kategori dari Admin Bidang, isi judul dokumen, dan unggah berkas PDF."
                            />

                            {/* Step 1: Pilih Kategori */}
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <label htmlFor="category_id" className="text-xs font-bold text-[#262626]">
                                        1. Kategori Dokumen <span className="text-[#D92020]">*</span>
                                    </label>
                                </div>
                                <select
                                    id="category_id"
                                    value={selectedCategoryId}
                                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                                    className="mt-1.5 w-full rounded-[8px] border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 py-2.5 text-xs text-[#262626] outline-none transition focus:border-[#8B0F14] focus:bg-white focus:ring-1 focus:ring-[#8B0F14]"
                                >
                                    <option value="">-- Pilih Kategori Dokumen --</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Step 2: Nama Dokumen */}
                            <div>
                                <label htmlFor="document_name" className="block text-xs font-bold text-[#262626]">
                                    2. Nama / Judul Dokumen <span className="text-[#D92020]">*</span>
                                </label>
                                <input
                                    id="document_name"
                                    type="text"
                                    value={documentName}
                                    onChange={(e) => setDocumentName(e.target.value)}
                                    placeholder="Contoh: Laporan Statistik Sektoral Triwulan IV 2026"
                                    className="mt-1.5 w-full rounded-[8px] border border-[#E5E7EB] bg-[#F5F5F5] px-3.5 py-2.5 text-xs text-[#262626] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#8B0F14] focus:bg-white focus:ring-1 focus:ring-[#8B0F14]"
                                />
                            </div>

                            {/* Step 3: Dropzone Upload Berkas */}
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-[#262626]">
                                        3. Unggah Berkas PDF <span className="text-[#D92020]">*</span>
                                    </span>
                                    <span className="text-[10px] font-medium text-[#7F8C8D]">
                                        Format PDF · Maks. 10 MB
                                    </span>
                                </div>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    onChange={(e) => handleFileChosen(e.target.files?.[0])}
                                    className="hidden"
                                />

                                {!selectedFile ? (
                                    <div
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => fileInputRef.current?.click()}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                fileInputRef.current?.click();
                                            }
                                        }}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            setIsDragging(true);
                                        }}
                                        onDragLeave={() => setIsDragging(false)}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            setIsDragging(false);
                                            handleFileChosen(e.dataTransfer.files?.[0]);
                                        }}
                                        className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
                                            isDragging
                                                ? 'border-[#8B0F14] bg-[#FCEBEC]/40'
                                                : 'border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#8B0F14] hover:bg-[#FCEBEC]/20'
                                        }`}
                                    >
                                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                                            <Icon name="upload" size={22} />
                                        </span>
                                        <p className="mt-3 text-xs font-bold text-[#262626]">
                                            Klik untuk memilih berkas atau seret file ke sini
                                        </p>
                                        <p className="mt-1 max-w-md text-[11px] text-[#7F8C8D]">
                                            Pastikan dokumen PDF memiliki lapisan teks terbaca agar ekstraksi dan hashing sistem berjalan lancar.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="mt-1.5 flex items-center justify-between gap-3 rounded-xl border border-[#8B0F14]/25 bg-[#FCEBEC]/25 p-3.5">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8B0F14] text-white">
                                                <Icon name="document" size={20} />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate font-montserrat text-xs font-bold text-[#262626]">
                                                    {selectedFile.name}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#7F8C8D]">
                                                    {selectedFile.size} · Siap diproses sistem
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                className="rounded-[8px] border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#262626] transition hover:bg-[#F5F5F5]"
                                            >
                                                Ganti
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedFile(null);
                                                    setPreviewResult(null);
                                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                                }}
                                                aria-label="Hapus file"
                                                className="rounded-[8px] border border-[#E5E7EB] bg-white p-1.5 text-[#D92020] transition hover:bg-[#FCEBEC]"
                                            >
                                                <Icon name="x" size={15} />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center sm:justify-end">
                            <button
                                type="button"
                                onClick={handleResetForm}
                                className="w-full rounded-[8px] border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-semibold text-[#525252] transition hover:bg-[#F5F5F5] sm:w-auto"
                            >
                                Reset Form
                            </button>
                            <button
                                type="submit"
                                className="inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 sm:w-auto"
                            >
                                <Icon name="shield" size={16} />
                                Sign & Hitung Hash
                            </button>
                        </div>
                    </form>

                    {/* PANEL EKSTRAKSI & HASH SISTEM */}
                    <aside className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                        <div>
                            <PanelHeader
                                title="Ekstraksi & Hash Sistem"
                                subtitle="Status pemrosesan kriptografi dokumen"
                                action={
                                    <StatusBadge
                                        status={
                                            previewResult
                                                ? previewResult.status
                                                : selectedFile
                                                  ? 'Siap Diproses'
                                                  : 'Menunggu Berkas'
                                        }
                                    />
                                }
                            />

                            <div className="mt-4 space-y-2.5">
                                {[
                                    {
                                        step: '01',
                                        title: 'Validasi Kategori & Berkas',
                                        desc: selectedCategory
                                            ? `Kategori: ${selectedCategory.name}`
                                            : 'Pilih kategori dari daftar Admin Bidang.',
                                        done: Boolean(selectedCategory && selectedFile),
                                    },
                                    {
                                        step: '02',
                                        title: 'Ekstraksi Konten Dokumen',
                                        desc: previewResult
                                            ? 'Konten dan metadata dokumen berhasil diekstrak.'
                                            : 'Sistem membaca teks dokumen saat dikirim.',
                                        done: Boolean(previewResult),
                                    },
                                    {
                                        step: '03',
                                        title: 'Penerbitan SHA-256 & Signature',
                                        desc: previewResult
                                            ? 'Sidik jari kriptografi dokumen telah sah.'
                                            : 'Hash unik diterbitkan untuk validasi publik.',
                                        done: Boolean(previewResult),
                                    },
                                ].map((item) => (
                                    <div
                                        key={item.step}
                                        className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                                            item.done
                                                ? 'border-[#1E8E3E]/25 bg-[#E6F4EA]/50'
                                                : 'border-[#E5E7EB] bg-[#F9FAFB]'
                                        }`}
                                    >
                                        <span
                                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-montserrat text-[11px] font-bold ${
                                                item.done
                                                    ? 'bg-[#1E8E3E] text-white'
                                                    : 'border border-[#E5E7EB] bg-white text-[#7F8C8D]'
                                            }`}
                                        >
                                            {item.done ? '✓' : item.step}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-[#262626]">{item.title}</p>
                                            <p className="mt-0.5 text-[11px] leading-4 text-[#7F8C8D]">{item.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                                <div>
                                    <div className="flex items-center justify-between">
                                        <span className="font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                            SHA-256 File Hash
                                        </span>
                                        {previewResult?.file_hash && (
                                            <button
                                                type="button"
                                                onClick={() => handleCopyText(previewResult.file_hash, 'Hash SHA-256')}
                                                className="text-[11px] font-semibold text-[#8B0F14] hover:text-[#E6001A] hover:underline"
                                            >
                                                Salin Hash
                                            </button>
                                        )}
                                    </div>
                                    <p className="mt-1.5 break-all rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-[11px] text-[#262626]">
                                        {previewResult?.file_hash || 'Belum tersedia — unggah dokumen terlebih dahulu.'}
                                    </p>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between">
                                        <span className="font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                            File Signature
                                        </span>
                                        {previewResult?.file_signature && (
                                            <button
                                                type="button"
                                                onClick={() => handleCopyText(previewResult.file_signature, 'File Signature')}
                                                className="text-[11px] font-semibold text-[#8B0F14] hover:text-[#E6001A] hover:underline"
                                            >
                                                Salin Signature
                                            </button>
                                        )}
                                    </div>
                                    <p className="mt-1.5 break-all rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-[11px] text-[#525252]">
                                        {previewResult?.file_signature || '-'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <p className="mt-4 border-t border-[#E5E7EB] pt-3 text-[11px] leading-4 text-[#7F8C8D]">
                            Nilai hash dan signature digunakan untuk memverifikasi integritas dokumen pada portal validasi publik.
                        </p>
                    </aside>
                </section>

                {/* TABEL RIWAYAT DOKUMEN YANG DI-SIGN */}
                <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
                    {/* FILTER, SEARCH & TAB SWITCHER (PATOKAN EMPLOYEE MANAGEMENT) */}
                    <div className="flex min-w-0 flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
                        <FilterTabs
                            value={activeTab}
                            onChange={setActiveTab}
                            options={[
                                { value: 'all', label: 'Semua Dokumen', count: documents.length, tone: 'all' },
                                { value: 'valid', label: 'Valid', count: validCount, tone: 'valid' },
                                { value: 'failed', label: 'Gagal', count: failedCount, tone: 'failed' },
                            ]}
                        />

                        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                            <select
                                value={filterCategory}
                                onChange={(e) => setFilterCategory(e.target.value)}
                                className="rounded-[8px] border border-[#E5E7EB] bg-[#F5F5F5] px-3 py-2 text-xs text-[#262626] outline-none transition focus:border-[#8B0F14] focus:bg-white focus:ring-1 focus:ring-[#8B0F14]"
                            >
                                <option value="">Semua Kategori</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>

                            <div className="w-full min-w-0 sm:w-64 lg:w-72">
                                <SearchField
                                    value={searchQuery}
                                    onChange={setSearchQuery}
                                    placeholder="Cari judul dokumen atau hash..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* MOBILE CARDS */}
                    <div className="divide-y divide-[#E5E7EB] md:hidden">
                        {paginatedDocuments.length > 0 ? (
                            paginatedDocuments.map((doc) => (
                                <article key={doc.id} className="space-y-3 p-4">
                                    <div className="flex min-w-0 items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="break-words font-montserrat text-sm font-bold text-[#262626]">
                                                {doc.name}
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-[#7F8C8D]">
                                                {doc.file_name} · {doc.file_size}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Aksi untuk ${doc.name}`}
                                            onClick={(event) => toggleDropdown(doc.id, event)}
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                                        >
                                            <ThreeDotsIcon />
                                        </button>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                            {doc.category_name}
                                        </span>
                                        <StatusBadge status={doc.status} />
                                    </div>

                                    <dl className="grid grid-cols-1 gap-2 rounded-lg bg-[#F9FAFB] p-3 text-xs">
                                        <div className="min-w-0">
                                            <dt className="text-[10px] text-[#7F8C8D]">SHA-256 Hash</dt>
                                            <dd className="mt-0.5 truncate font-mono text-[11px] font-semibold text-[#262626]">
                                                {doc.file_hash || 'Gagal diekstrak'}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between pt-1 text-[10px] text-[#7F8C8D]">
                                            <span>Diunggah: {doc.uploaded_at}</span>
                                            <button
                                                type="button"
                                                onClick={() => setDetailDoc(doc)}
                                                className="font-semibold text-[#8B0F14] hover:underline"
                                            >
                                                Detail →
                                            </button>
                                        </div>
                                    </dl>
                                </article>
                            ))
                        ) : (
                            <EmptyState />
                        )}
                    </div>

                    {/* DESKTOP TABLE */}
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[820px] text-left text-xs font-dmsans">
                            <thead className="bg-[#F5F5F5] font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                <tr>
                                    <th className="px-6 py-3.5">Dokumen</th>
                                    <th className="px-6 py-3.5">Kategori</th>
                                    <th className="px-6 py-3.5">SHA-256 Hash</th>
                                    <th className="px-6 py-3.5">Tanggal</th>
                                    <th className="px-6 py-3.5">Status</th>
                                    <th className="px-6 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E5E7EB] bg-white">
                                {paginatedDocuments.length > 0 ? (
                                    paginatedDocuments.map((doc) => (
                                        <tr key={doc.id} className="transition hover:bg-[#FCEBEC]/20">
                                            <td className="px-6 py-4">
                                                <p className="font-montserrat font-bold text-[#262626]">{doc.name}</p>
                                                <p className="mt-0.5 text-[11px] text-[#7F8C8D]">
                                                    {doc.file_name} · {doc.file_size}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex max-w-[180px] rounded-md bg-[#F5F5F5] px-2.5 py-1 text-[10px] font-medium uppercase text-[#262626]">
                                                    {doc.category_name}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 font-mono text-xs text-[#262626]">
                                                {doc.file_hash ? (
                                                    <span title={doc.file_hash}>
                                                        {doc.file_hash.slice(0, 16)}...{doc.file_hash.slice(-6)}
                                                    </span>
                                                ) : (
                                                    <span className="font-sans italic text-[#9CA3AF]">Tidak tersedia</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-[11px] text-[#7F8C8D]">
                                                {doc.uploaded_at}
                                            </td>
                                            <td className="px-6 py-4">
                                                <StatusBadge status={doc.status} />
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end">
                                                    <button
                                                        type="button"
                                                        aria-label={`Aksi untuk ${doc.name}`}
                                                        onClick={(event) => toggleDropdown(doc.id, event)}
                                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626]"
                                                    >
                                                        <ThreeDotsIcon />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={6}>
                                            <EmptyState />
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
                            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
                                <span className="px-1 text-xs text-[#7F8C8D] sm:hidden">
                                    Halaman {currentPage} / {totalPages}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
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

                {/* THREE-DOT ACTION MENU (PATOKAN EMPLOYEE MANAGEMENT) */}
                {activeDropdown && (
                    <div
                        style={{ top: `${dropdownPos.top}px`, left: `${dropdownPos.left}px` }}
                        onClick={(event) => event.stopPropagation()}
                        className="fixed z-[200] w-52 rounded-[8px] border border-[#E5E7EB] bg-white py-1 text-left shadow-xl"
                    >
                        {(() => {
                            const doc = documents.find((item) => item.id === activeDropdown);
                            if (!doc) return null;

                            return (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDetailDoc(doc);
                                            setActiveDropdown(null);
                                        }}
                                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                                    >
                                        <Icon name="eye" size={15} className="text-[#7F8C8D]" />
                                        Detail Hash & Signature
                                    </button>
                                    {doc.file_hash && (
                                        <>
                                            <hr className="my-1 border-[#E5E7EB]" />
                                            <button
                                                type="button"
                                                onClick={() => handleCopyText(doc.file_hash, 'SHA-256 Hash')}
                                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                                            >
                                                <Icon name="copy" size={15} className="text-[#7F8C8D]" />
                                                Salin SHA-256 Hash
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleCopyText(doc.file_signature, 'File Signature')}
                                                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#262626] transition hover:bg-[#F5F5F5] hover:text-[#8B0F14]"
                                            >
                                                <Icon name="key" size={15} className="text-[#7F8C8D]" />
                                                Salin Signature
                                            </button>
                                        </>
                                    )}
                                </>
                            );
                        })()}
                    </div>
                )}
            </div>

            {/* MODAL DETAIL DOKUMEN & HASH (STYLE SUPERADMIN / ADMIN) */}
            <ModalPortal
                mounted={mounted}
                show={Boolean(detailDoc)}
                onClose={() => setDetailDoc(null)}
                maxWidth="max-w-lg"
            >
                {detailDoc && (
                    <>
                        <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                            <div className="flex items-center gap-3.5">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#8B0F14] text-white shadow-sm">
                                    <Icon name="shield" size={20} />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="break-words font-montserrat text-base font-bold text-[#262626]">
                                        Detail Hasil Ekstraksi & Hash
                                    </h3>
                                    <p className="text-xs text-[#7F8C8D]">
                                        Metadata registrasi kriptografi dokumen
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                aria-label="Tutup detail"
                                onClick={() => setDetailDoc(null)}
                                className="rounded-lg p-1.5 text-[#7F8C8D] transition hover:bg-[#F5F5F5] hover:text-[#262626] focus:outline-none focus:ring-2 focus:ring-[#8B0F14]/20"
                            >
                                <Icon name="x" size={18} />
                            </button>
                        </div>

                        <div className="mt-5 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Nama Dokumen</span>
                                <span className="font-semibold text-[#262626] sm:text-right">{detailDoc.name}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Kategori</span>
                                <span className="font-bold uppercase text-[#8B0F14]">{detailDoc.category_name}</span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Berkas Asli</span>
                                <span className="font-medium text-[#262626]">
                                    {detailDoc.file_name} ({detailDoc.file_size})
                                </span>
                            </div>
                            <div className="flex flex-col gap-1 border-b border-[#E5E7EB] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Waktu Unggah</span>
                                <span className="text-[#262626]">{detailDoc.uploaded_at}</span>
                            </div>
                            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                <span className="text-[#7F8C8D]">Status Sistem</span>
                                <span className={`font-bold ${detailDoc.status === 'Valid' ? 'text-[#1E8E3E]' : 'text-[#D92020]'}`}>
                                    {detailDoc.status}
                                </span>
                            </div>
                        </div>

                        {detailDoc.error_message && (
                            <div className="mt-4 rounded-xl border border-[#D92020]/30 bg-[#FCEBEC] p-3.5 text-xs text-[#D92020]">
                                <p className="font-montserrat text-[11px] font-bold uppercase tracking-wide">
                                    Keterangan Kegagalan Ekstraksi
                                </p>
                                <p className="mt-1 leading-5">{detailDoc.error_message}</p>
                            </div>
                        )}

                        <div className="mt-4 space-y-3 text-xs">
                            <div>
                                <div className="mb-1.5 flex items-center justify-between">
                                    <span className="font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                        SHA-256 File Hash
                                    </span>
                                    {detailDoc.file_hash && (
                                        <button
                                            type="button"
                                            onClick={() => handleCopyText(detailDoc.file_hash, 'Hash SHA-256')}
                                            className="text-[11px] font-semibold text-[#8B0F14] hover:underline"
                                        >
                                            Salin Hash
                                        </button>
                                    )}
                                </div>
                                <div className="break-all rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 font-mono text-[11px] text-[#262626]">
                                    {detailDoc.file_hash || 'Tidak tersedia karena proses ekstraksi gagal.'}
                                </div>
                            </div>

                            <div>
                                <div className="mb-1.5 flex items-center justify-between">
                                    <span className="font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
                                        File Signature
                                    </span>
                                    {detailDoc.file_signature && (
                                        <button
                                            type="button"
                                            onClick={() => handleCopyText(detailDoc.file_signature, 'File Signature')}
                                            className="text-[11px] font-semibold text-[#8B0F14] hover:underline"
                                        >
                                            Salin Signature
                                        </button>
                                    )}
                                </div>
                                <div className="break-all rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 font-mono text-[11px] text-[#262626]">
                                    {detailDoc.file_signature || '-'}
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 flex justify-end border-t border-[#E5E7EB] pt-4">
                            <button
                                type="button"
                                onClick={() => setDetailDoc(null)}
                                className="w-full rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#6B0A0F] focus:outline-none focus:ring-2 focus:ring-[#8B0F14]/30 sm:w-auto"
                            >
                                Tutup
                            </button>
                        </div>
                    </>
                )}
            </ModalPortal>
        </EmployeeLayout>
    );
}