import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, usePage } from '@inertiajs/react';
import ExcelJS from 'exceljs';
import AdminLayout from '@/Layouts/AdminLayout';
import { EmptyState, Icon, PageHeader, PanelHeader, SearchField, StatusBadge } from '@/Components/AdminUI';
import StatCard, { StatCardGrid } from '@/Components/StatCard';

// Data rekapitulasi berdasarkan periode (7 Hari, 30 Hari, Semua Data)
const RECAP_DATA = {
  '7hari': {
    total: 64,
    valid: 60,
    revoked: 4,
    topValidated: [
      { id: '1', document_number: 'DOC-2026-0001', title: 'Laporan Validasi Data Statistik Sektoral 2026', verifications: 42 },
      { id: '2', document_number: 'DOC-2026-0004', title: 'Surat Keterangan Domisili Usaha', verifications: 31 },
      { id: '3', document_number: 'DOC-2026-0007', title: 'Kompilasi Data Kependudukan Triwulan III', verifications: 24 },
      { id: '4', document_number: 'DOC-2026-0009', title: 'Profil Wilayah Kecamatan Denpasar Barat', verifications: 18 },
      { id: '5', document_number: 'DOC-2026-0012', title: 'Berita Acara Rekonsiliasi Data Sektoral', verifications: 11 },
    ],
    cats: [
      ['Laporan Statistik', 24],
      ['Data Sektoral', 18],
      ['Profil Wilayah', 12],
      ['Surat Keterangan', 6],
      ['Dokumen Lainnya', 4],
    ],
  },
  '30hari': {
    total: 248,
    valid: 232,
    revoked: 16,
    topValidated: [
      { id: '1', document_number: 'DOC-2026-0001', title: 'Laporan Validasi Data Statistik Sektoral 2026', verifications: 168 },
      { id: '2', document_number: 'DOC-2026-0007', title: 'Kompilasi Data Kependudukan Triwulan III', verifications: 129 },
      { id: '3', document_number: 'DOC-2026-0004', title: 'Surat Keterangan Domisili Usaha', verifications: 94 },
      { id: '4', document_number: 'DOC-2026-0015', title: 'Surat Izin Penelitian Sektor TIK', verifications: 76 },
      { id: '5', document_number: 'DOC-2026-0009', title: 'Profil Wilayah Kecamatan Denpasar Barat', verifications: 53 },
    ],
    cats: [
      ['Laporan Statistik', 92],
      ['Data Sektoral', 68],
      ['Profil Wilayah', 51],
      ['Dokumen Lainnya', 37],
    ],
  },
  semua: {
    total: 2480,
    valid: 2382,
    revoked: 98,
    topValidated: [
      { id: '1', document_number: 'DOC-2026-0001', title: 'Laporan Validasi Data Statistik Sektoral 2026', verifications: 1420 },
      { id: '2', document_number: 'DOC-2026-0007', title: 'Kompilasi Data Kependudukan Triwulan III', verifications: 1105 },
      { id: '3', document_number: 'DOC-2026-0009', title: 'Profil Wilayah Kecamatan Denpasar Barat', verifications: 892 },
      { id: '4', document_number: 'DOC-2026-0004', title: 'Surat Keterangan Domisili Usaha', verifications: 764 },
      { id: '5', document_number: 'DOC-2026-0015', title: 'Surat Izin Penelitian Sektor TIK', verifications: 618 },
    ],
    cats: [
      ['Laporan Statistik', 912],
      ['Data Sektoral', 684],
      ['Profil Wilayah', 526],
      ['Dokumen Lainnya', 358],
    ],
  },
};

const PERIOD_OPTIONS = [
  { value: '7hari', label: '7 Hari Terakhir' },
  { value: '30hari', label: '30 Hari Terakhir' },
  { value: 'semua', label: 'Semua Data' },
];

const PERIOD_LABELS = {
  '7hari': '7 Hari Terakhir',
  '30hari': '30 Hari Terakhir',
  semua: 'Semua Data',
};

const MONTH_MAP = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  sep: 8,
  okt: 9,
  nov: 10,
  des: 11,
};

const BAR_SHADES = [
  'bg-[#8B0F14]',
  'bg-[#A3161C]',
  'bg-[#B8252B]',
  'bg-[#CC444A]',
  'bg-[#DC6B70]',
];

// Seed Log Aktivitas Dokumen
const INITIAL_LOGS = [
  { id: 1, document: 'Surat Keterangan Domisili', category: 'Surat Keterangan', actor: 'Ni Made Puspita', action: 'Dokumen ditandatangani', date: '28 Okt 2026, 09.42', status: 'Valid' },
  { id: 2, document: 'Surat Permohonan Informasi', category: 'Surat Permohonan', actor: 'I Putu Aditya', action: 'Dokumen diunggah', date: '28 Okt 2026, 09.15', status: 'Valid' },
  { id: 3, document: 'Surat Rekomendasi Usaha', category: 'Surat Rekomendasi', actor: 'Ni Luh Sari', action: 'Kategori diperbarui', date: '28 Okt 2026, 08.58', status: 'Valid' },
  { id: 4, document: 'Surat Pengantar RT/RW', category: 'Surat Pengantar', actor: 'I Made Wira', action: 'Dokumen diperiksa', date: '27 Okt 2026, 16.35', status: 'Valid' },
  { id: 5, document: 'Surat Keterangan Usaha', category: 'Surat Keterangan', actor: 'Ni Made Puspita', action: 'Dokumen disahkan', date: '27 Okt 2026, 15.20', status: 'Valid' },
  { id: 6, document: 'Surat Keterangan Tidak Mampu', category: 'Surat Keterangan', actor: 'I Kadek Mahendra', action: 'Dokumen diterbitkan', date: '27 Okt 2026, 13.04', status: 'Valid' },
  { id: 7, document: 'Surat Rekomendasi Kegiatan', category: 'Surat Rekomendasi', actor: 'Komang Pradnya', action: 'Dokumen dicabut', date: '27 Okt 2026, 11.45', status: 'Dicabut' },
  { id: 8, document: 'Laporan Rekapitulasi Data Sektoral', category: 'Data Sektoral', actor: 'I Putu Aditya', action: 'Dokumen diunggah', date: '26 Okt 2026, 14.10', status: 'Valid' },
  { id: 9, document: 'Surat Izin Penelitian Sektor TIK', category: 'Surat Permohonan', actor: 'Ni Made Puspita', action: 'Dokumen disahkan', date: '26 Okt 2026, 11.20', status: 'Valid' },
  { id: 10, document: 'Profil Wilayah Denpasar Barat', category: 'Profil Wilayah', actor: 'Ni Luh Sari', action: 'Dokumen diterbitkan', date: '25 Okt 2026, 16.45', status: 'Valid' },
  { id: 11, document: 'Surat Permohonan Walidata', category: 'Surat Permohonan', actor: 'I Made Wira', action: 'Dokumen diunggah', date: '25 Okt 2026, 10.30', status: 'Valid' },
  { id: 12, document: 'Berita Acara Statistik Sektoral', category: 'Data Sektoral', actor: 'I Putu Aditya', action: 'Dokumen dicabut', date: '24 Okt 2026, 09.15', status: 'Dicabut' },
  { id: 13, document: 'Kompilasi Data Kependudukan Triwulan III', category: 'Laporan Statistik', actor: 'Ni Made Puspita', action: 'Dokumen diterbitkan', date: '12 Okt 2026, 14.20', status: 'Valid' },
  { id: 14, document: 'Surat Tugas Tim Survei Lapangan', category: 'Surat Pengantar', actor: 'I Made Wira', action: 'Dokumen disahkan', date: '05 Okt 2026, 10.05', status: 'Valid' },
  { id: 15, document: 'Laporan Evaluasi Statistik Sektoral', category: 'Laporan Statistik', actor: 'I Putu Aditya', action: 'Dokumen diunggah', date: '18 Sep 2026, 15.40', status: 'Valid' },
  { id: 16, document: 'Profil Demografi Kecamatan Denpasar Selatan', category: 'Profil Wilayah', actor: 'Ni Luh Sari', action: 'Dokumen diterbitkan', date: '22 Agu 2026, 11.10', status: 'Valid' },
];

function getNiceScaleMax(maxVal) {
  if (maxVal <= 0) return 30;
  if (maxVal <= 15) return Math.max(3, Math.ceil(maxVal / 3) * 3);
  if (maxVal <= 60) return Math.ceil(maxVal / 15) * 15;
  if (maxVal <= 300) return Math.ceil(maxVal / 60) * 60;
  return Math.ceil(maxVal / 300) * 300;
}

function formatAnimatedValue(val, decimals = 0) {
  if (decimals > 0) {
    return Number(val).toFixed(decimals).replace('.', ',');
  }
  return Math.round(Number(val)).toLocaleString('id-ID');
}

function AnimatedNumber({ value, triggerKey = 0, decimals = 0, suffix = '', duration = 750 }) {
  const numericTarget = Number(value) || 0;
  const [displayValue, setDisplayValue] = useState(numericTarget);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setDisplayValue(numericTarget);
      return undefined;
    }

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setDisplayValue(numericTarget);
      return undefined;
    }

    let frameId = 0;
    let startTime = null;

    setDisplayValue(0);

    const step = (timestamp) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      setDisplayValue(numericTarget * eased);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(numericTarget);
      }
    };

    frameId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [numericTarget, triggerKey, duration]);

  return (
    <>
      {formatAnimatedValue(displayValue, decimals)}
      {suffix}
    </>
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
        className={`relative my-auto max-h-[calc(100dvh-1rem)] w-full ${maxWidthClass} overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 shadow-2xl transform-gpu transition-[transform,opacity] motion-reduce:transition-none sm:max-h-[calc(100dvh-2rem)] sm:p-6 ${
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

function LoadingIcon({ className = 'h-4 w-4 text-white' }) {
  return (
    <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseLogTimestamp(log) {
  if (log.created_at) {
    const parsedIso = new Date(log.created_at);
    if (!Number.isNaN(parsedIso.getTime())) return parsedIso;
  }

  const match = String(log.date || '').match(
    /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})(?:,\s*(\d{1,2})[.:](\d{2}))?/
  );
  if (!match) return null;

  const day = Number(match[1]);
  const month = MONTH_MAP[match[2].toLowerCase()];
  const year = Number(match[3]);
  const hour = match[4] ? Number(match[4]) : 0;
  const minute = match[5] ? Number(match[5]) : 0;

  if (month === undefined) return null;
  return new Date(year, month, day, hour, minute, 0);
}

function filterLogsByPeriod(logsList, targetPeriod) {
  if (targetPeriod === 'semua') return logsList;

  const days = targetPeriod === '7hari' ? 7 : 30;
  const datedLogs = logsList.map((item) => ({
    item,
    parsedDate: parseLogTimestamp(item),
  }));

  const hasIsoDate = datedLogs.some((entry) => Boolean(entry.item.created_at));
  const validDates = datedLogs
    .map((entry) => entry.parsedDate)
    .filter((dateObj) => dateObj instanceof Date && !Number.isNaN(dateObj.getTime()));

  const referenceDate = hasIsoDate
    ? new Date()
    : validDates.length > 0
      ? new Date(Math.max(...validDates.map((d) => d.getTime())))
      : new Date();

  const cutoff = new Date(referenceDate);
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - (days - 1));

  return datedLogs
    .filter(({ parsedDate }) => parsedDate && parsedDate >= cutoff)
    .map(({ item }) => item);
}

export default function DocumentRecapIndex() {
  const { props } = usePage();
  const bidang =
    props.auth?.user?.bidang ||
    props.auth?.user?.division ||
    'Bidang Statistik';

  const [period, setPeriod] = useState('30hari');
  const [exportPeriod, setExportPeriod] = useState('30hari');
  const [activeBarIndex, setActiveBarIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(false);
  const [animCycle, setAnimCycle] = useState(0);
  const [isChartReady, setIsChartReady] = useState(false);
  const [toast, setToast] = useState(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportingFormat, setExportingFormat] = useState(null);

  const isExporting = exportingFormat !== null;

  const activePeriodIndex = Math.max(
    0,
    PERIOD_OPTIONS.findIndex((option) => option.value === exportPeriod)
  );

  // State Log Aktivitas, Search, Paginasi, & Refresh
  const [logs] = useState(INITIAL_LOGS);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const itemsPerPage = 5;

  useEffect(() => {
    setMounted(true);

    if (typeof window === 'undefined') {
      setIsPageVisible(true);
      return undefined;
    }

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setIsPageVisible(true);
      return undefined;
    }

    let frame1 = 0;
    let frame2 = 0;
    frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => {
        setIsPageVisible(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(frame1);
      window.cancelAnimationFrame(frame2);
    };
  }, []);

  // Jalankan ulang animasi gauge, batang, progres kategori, dan angka saat period berubah atau refresh
  useEffect(() => {
    setActiveBarIndex(0);

    if (typeof window === 'undefined') {
      setIsChartReady(true);
      return undefined;
    }

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setIsChartReady(true);
      return undefined;
    }

    setIsChartReady(false);
    let frame1 = 0;
    let frame2 = 0;

    frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => {
        setIsChartReady(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(frame1);
      window.cancelAnimationFrame(frame2);
    };
  }, [period, animCycle]);

  // Tutup toast otomatis setelah 4.5 detik (Kecuali tipe loading)
  useEffect(() => {
    if (!toast || toast.type === 'loading') return undefined;

    const timer = window.setTimeout(() => {
      setToast(null);
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [toast]);

  const d = RECAP_DATA[period] || RECAP_DATA['30hari'];
  const topValidatedList = (d.topValidated || []).map((item) => ({
    ...item,
    verifications: Number(item.verifications ?? item.checks ?? 0),
  }));
  const pct = (n, totalVal = d.total) =>
    totalVal > 0 ? `${((n / totalVal) * 100).toFixed(1).replace('.', ',')}%` : '0,0%';
  const pctNum = (n, totalVal = d.total) =>
    totalVal > 0 ? (n / totalVal) * 100 : 0;

  // Perhitungan Statistik Chart Verifikasi Terbanyak
  const totalTopVerifications = topValidatedList.reduce((sum, item) => sum + item.verifications, 0);
  const avgTopVerificationsNum = topValidatedList.length > 0
    ? totalTopVerifications / topValidatedList.length
    : 0;
  const highestShareNum = topValidatedList[0]
    ? pctNum(topValidatedList[0].verifications, totalTopVerifications)
    : 0;
  const rawMaxValidated = Math.max(...topValidatedList.map((x) => x.verifications), 0);
  const yAxisMax = getNiceScaleMax(rawMaxValidated);
  const yAxisTicks = [
    yAxisMax,
    Math.round((yAxisMax * 2) / 3),
    Math.round(yAxisMax / 3),
    0,
  ];
  const activeValidatedDoc = topValidatedList[activeBarIndex] || topValidatedList[0] || null;
  const maxCat = Math.max(...d.cats.map((x) => x[1]), 1);

  // Perhitungan Donut Chart Status (Performance Gauge Sweep)
  const validRatio = pctNum(d.valid);
  const revokedRatio = pctNum(d.revoked);
  const donutRadius = 42;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const validArcLength = (validRatio / 100) * donutCircumference;
  const revokedArcLength = (revokedRatio / 100) * donutCircumference;

  // Filter berdasarkan kata kunci pencarian
  const searchedLogs = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (!keyword) return true;
      return [log.document, log.category, log.actor, log.action]
        .some((val) => val.toLowerCase().includes(keyword));
    });
  }, [logs, searchQuery]);

  // Filter log tabel utama berdasarkan periode aktif di halaman
  const filteredLogs = useMemo(
    () => filterLogsByPeriod(searchedLogs, period),
    [searchedLogs, period]
  );

  // Data untuk modal ekspor berdasarkan exportPeriod yang dipilih di modal
  const exportRecap = RECAP_DATA[exportPeriod] || RECAP_DATA['30hari'];
  const exportLogsList = useMemo(
    () => filterLogsByPeriod(searchedLogs, exportPeriod),
    [searchedLogs, exportPeriod]
  );

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedLogs = filteredLogs.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, period]);

  const handleOpenExportModal = () => {
    setExportPeriod(period);
    setShowExportModal(true);
  };

  // Handler Refresh dengan Toast Konsisten + Replay Animasi Statistik
  const handleRefreshLogs = () => {
    setIsRefreshing(true);
    setToast({
      id: Date.now(),
      type: 'loading',
      message: 'Sedang memuat ulang statistik dan log aktivitas dokumen...',
    });

    setTimeout(() => {
      setIsRefreshing(false);
      setAnimCycle((prev) => prev + 1);
      setToast({
        id: Date.now(),
        type: 'success',
        message: 'Statistik dan log aktivitas dokumen berhasil diperbarui.',
      });
    }, 600);
  };

  // --- EXPORT EXCEL (.xlsx ASLI VIA EXCELJS - 2 WORKSHEET) ---
  const handleExportExcel = async () => {
    setExportingFormat('excel');

    try {
      const periodLabel = PERIOD_LABELS[exportPeriod] || exportPeriod;
      const printedAt = new Date().toLocaleString('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short',
      });

      const workbook = new ExcelJS.Workbook();
      workbook.creator = `SIVALDEN - ${bidang}`;
      workbook.created = new Date();

      const thinBorder = {
        top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
        left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
        bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
        right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      };

      const applyRangeBorder = (sheet, startRow, endRow, startCol, endCol) => {
        for (let r = startRow; r <= endRow; r += 1) {
          const row = sheet.getRow(r);
          for (let c = startCol; c <= endCol; c += 1) {
            row.getCell(c).border = thinBorder;
          }
        }
      };

      // =========================================================================
      // WORKSHEET 1: RINGKASAN REKAPITULASI
      // =========================================================================
      const summarySheet = workbook.addWorksheet('Ringkasan Rekapitulasi');
      summarySheet.columns = [
        { width: 8 },
        { width: 24 },
        { width: 38 },
        { width: 18 },
        { width: 22 },
      ];

      // Kop Instansi
      summarySheet.mergeCells('A1:E1');
      const titleCell = summarySheet.getCell('A1');
      titleCell.value = 'SIVALDEN — PEMERINTAH KOTA DENPASAR';
      titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B0F14' } };
      titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      summarySheet.getRow(1).height = 28;

      summarySheet.mergeCells('A2:E2');
      const subTitleCell = summarySheet.getCell('A2');
      subTitleCell.value = 'LAPORAN REKAPITULASI & LOG AKTIVITAS DOKUMEN';
      subTitleCell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF8B0F14' } };
      subTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCEBEC' } };
      subTitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      summarySheet.getRow(2).height = 22;

      const filterText = searchQuery.trim()
        ? `Kata kunci: "${searchQuery.trim()}"`
        : 'Semua Aktivitas Dokumen';

      const metaRows = [
        ['Unit / Bidang', bidang],
        ['Periode Rekapitulasi', periodLabel],
        ['Filter Pencarian', filterText],
        ['Waktu Unduh', `${printedAt} WITA`],
      ];

      metaRows.forEach(([label, val], idx) => {
        const rowIdx = 3 + idx;
        summarySheet.mergeCells(`A${rowIdx}:B${rowIdx}`);
        summarySheet.mergeCells(`C${rowIdx}:E${rowIdx}`);

        const labelCell = summarySheet.getCell(`A${rowIdx}`);
        labelCell.value = label;
        labelCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
        labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
        labelCell.alignment = { vertical: 'middle', indent: 1 };

        const valCell = summarySheet.getCell(`C${rowIdx}`);
        valCell.value = val;
        valCell.font = {
          name: 'Calibri',
          size: 10,
          bold: label === 'Periode Rekapitulasi',
          color: { argb: label === 'Periode Rekapitulasi' ? 'FF8B0F14' : 'FF262626' },
        };
        valCell.alignment = { vertical: 'middle', indent: 1 };
        summarySheet.getRow(rowIdx).height = 20;
      });
      applyRangeBorder(summarySheet, 1, 6, 1, 5);

      // Section 1: Ringkasan Statistik Dokumen
      let cursorRow = 8;
      summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
      const sec1Header = summarySheet.getCell(`A${cursorRow}`);
      sec1Header.value = '1. RINGKASAN STATISTIK DOKUMEN';
      sec1Header.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      sec1Header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
      sec1Header.alignment = { vertical: 'middle', indent: 1 };
      summarySheet.getRow(cursorRow).height = 22;

      cursorRow += 1;
      const sec1Cols = summarySheet.getRow(cursorRow);
      sec1Cols.values = ['No', 'Indikator', 'Keterangan', 'Jumlah', 'Persentase'];
      sec1Cols.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
      sec1Cols.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      sec1Cols.alignment = { vertical: 'middle', horizontal: 'center' };
      sec1Cols.height = 20;

      const statRows = [
        [1, 'Total Dokumen', 'Seluruh dokumen pada periode terpilih', exportRecap.total, '100,0%', 'FF262626'],
        [2, 'Dokumen Valid', 'Dokumen sah dan berlaku', exportRecap.valid, pct(exportRecap.valid, exportRecap.total), 'FF1E8E3E'],
        [3, 'Dokumen Dicabut', 'Dokumen dinyatakan tidak berlaku', exportRecap.revoked, pct(exportRecap.revoked, exportRecap.total), 'FFD92020'],
      ];

      statRows.forEach(([no, label, desc, count, share, hexColor]) => {
        cursorRow += 1;
        const row = summarySheet.getRow(cursorRow);
        row.values = [no, label, desc, count, share];
        row.height = 20;
        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).font = { name: 'Calibri', size: 10, bold: true, color: { argb: hexColor } };
        row.getCell(2).alignment = { vertical: 'middle' };
        row.getCell(3).alignment = { vertical: 'middle' };
        row.getCell(4).numFmt = '#,##0';
        row.getCell(4).font = { name: 'Calibri', size: 10, bold: true, color: { argb: hexColor } };
        row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(5).font = { name: 'Calibri', size: 10, color: { argb: hexColor } };
        row.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
      });
      applyRangeBorder(summarySheet, 8, cursorRow, 1, 5);

      // Section 2: Rekapitulasi per Kategori Dokumen
      cursorRow += 2;
      const sec2Start = cursorRow;
      summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
      const sec2Header = summarySheet.getCell(`A${cursorRow}`);
      sec2Header.value = '2. REKAPITULASI PER KATEGORI DOKUMEN';
      sec2Header.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      sec2Header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
      sec2Header.alignment = { vertical: 'middle', indent: 1 };
      summarySheet.getRow(cursorRow).height = 22;

      cursorRow += 1;
      const sec2Cols = summarySheet.getRow(cursorRow);
      sec2Cols.values = ['No', 'Kategori Dokumen', 'Keterangan', 'Jumlah Berkas', 'Persentase'];
      sec2Cols.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
      sec2Cols.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      sec2Cols.alignment = { vertical: 'middle', horizontal: 'center' };
      sec2Cols.height = 20;

      exportRecap.cats.forEach(([label, value], idx) => {
        cursorRow += 1;
        const row = summarySheet.getRow(cursorRow);
        row.values = [
          idx + 1,
          label,
          `Kelompok dokumen ${label}`,
          value,
          pct(value, exportRecap.total),
        ];
        row.height = 20;
        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).font = { name: 'Calibri', size: 10, bold: true };
        row.getCell(2).alignment = { vertical: 'middle' };
        row.getCell(3).alignment = { vertical: 'middle' };
        row.getCell(4).numFmt = '#,##0';
        row.getCell(4).font = { name: 'Calibri', size: 10, bold: true };
        row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
      });
      applyRangeBorder(summarySheet, sec2Start, cursorRow, 1, 5);

      // Section 3: Dokumen Paling Sering Diverifikasi
      cursorRow += 2;
      const sec3Start = cursorRow;
      summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
      const sec3Header = summarySheet.getCell(`A${cursorRow}`);
      sec3Header.value = `3. DOKUMEN PALING SERING DIVERIFIKASI (${periodLabel.toUpperCase()})`;
      sec3Header.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      sec3Header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
      sec3Header.alignment = { vertical: 'middle', indent: 1 };
      summarySheet.getRow(cursorRow).height = 22;

      cursorRow += 1;
      const sec3Cols = summarySheet.getRow(cursorRow);
      sec3Cols.values = ['No', 'Nomor Dokumen', 'Judul Dokumen', 'Total Verifikasi', 'Persentase'];
      sec3Cols.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
      sec3Cols.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      sec3Cols.alignment = { vertical: 'middle', horizontal: 'center' };
      sec3Cols.height = 20;

      const exportTopValidated = (exportRecap.topValidated || []).map((item) => ({
        ...item,
        verifications: Number(item.verifications ?? item.checks ?? 0),
      }));
      const exportTopVerificationsSum = exportTopValidated.reduce(
        (sum, item) => sum + item.verifications,
        0
      );

      if (exportTopValidated.length > 0) {
        exportTopValidated.forEach((item, idx) => {
          cursorRow += 1;
          const row = summarySheet.getRow(cursorRow);
          row.values = [
            idx + 1,
            item.document_number,
            item.title,
            item.verifications,
            pct(item.verifications, exportTopVerificationsSum),
          ];
          row.height = 20;
          row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
          row.getCell(2).font = { name: 'Consolas', size: 10, bold: true, color: { argb: 'FF8B0F14' } };
          row.getCell(2).alignment = { vertical: 'middle' };
          row.getCell(3).font = { name: 'Calibri', size: 10, bold: true };
          row.getCell(3).alignment = { vertical: 'middle' };
          row.getCell(4).numFmt = '#,##0';
          row.getCell(4).font = { name: 'Calibri', size: 10, bold: true };
          row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
          row.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
        });
      } else {
        cursorRow += 1;
        summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
        const emptyTopCell = summarySheet.getCell(`A${cursorRow}`);
        emptyTopCell.value = 'Belum ada riwayat verifikasi validitas pada periode ini.';
        emptyTopCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF7F8C8D' } };
        emptyTopCell.alignment = { vertical: 'middle', horizontal: 'center' };
        summarySheet.getRow(cursorRow).height = 22;
      }
      applyRangeBorder(summarySheet, sec3Start, cursorRow, 1, 5);

      // =========================================================================
      // WORKSHEET 2: LOG AKTIVITAS DOKUMEN
      // =========================================================================
      const logSheet = workbook.addWorksheet('Log Aktivitas Dokumen');
      logSheet.columns = [
        { key: 'no', width: 6 },
        { key: 'document', width: 36 },
        { key: 'category', width: 22 },
        { key: 'action', width: 24 },
        { key: 'actor', width: 22 },
        { key: 'date', width: 22 },
        { key: 'status', width: 14 },
      ];

      logSheet.mergeCells('A1:G1');
      const lTitle = logSheet.getCell('A1');
      lTitle.value = `LOG AKTIVITAS DOKUMEN — ${periodLabel.toUpperCase()} (${exportLogsList.length} DATA)`;
      lTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      lTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B0F14' } };
      lTitle.alignment = { vertical: 'middle', indent: 1 };
      logSheet.getRow(1).height = 26;

      logSheet.mergeCells('A2:G2');
      const lSub = logSheet.getCell('A2');
      lSub.value = `SIVALDEN · ${bidang} · Dicetak: ${printedAt} WITA`;
      lSub.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF525252' } };
      lSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCEBEC' } };
      lSub.alignment = { vertical: 'middle', indent: 1 };
      logSheet.getRow(2).height = 20;

      const headerRow = logSheet.getRow(4);
      headerRow.values = [
        'No',
        'Nama Dokumen',
        'Kategori',
        'Aktivitas',
        'Pelaksana',
        'Waktu',
        'Status',
      ];
      headerRow.height = 24;
      headerRow.eachCell((cell) => {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = thinBorder;
      });

      if (exportLogsList.length > 0) {
        exportLogsList.forEach((log, idx) => {
          const row = logSheet.getRow(5 + idx);
          const isValid = log.status === 'Valid';
          const bgHex = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF9FAFB';

          row.values = [
            idx + 1,
            log.document,
            log.category,
            log.action,
            log.actor,
            log.date,
            log.status,
          ];
          row.height = 21;

          row.eachCell((cell, colNumber) => {
            cell.border = thinBorder;
            cell.alignment = {
              vertical: 'middle',
              horizontal: colNumber === 1 || colNumber === 7 ? 'center' : 'left',
              wrapText: true,
            };

            if (colNumber === 7) {
              cell.font = {
                name: 'Calibri',
                size: 10,
                bold: true,
                color: { argb: isValid ? 'FF1E8E3E' : 'FFD92020' },
              };
              cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: isValid ? 'FFEAF6EE' : 'FFFDECEC' },
              };
            } else {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };
              cell.font = {
                name: 'Calibri',
                size: 10,
                bold: colNumber === 2,
                color: { argb: 'FF262626' },
              };
            }
          });
        });
      } else {
        logSheet.mergeCells('A5:G5');
        const emptyCell = logSheet.getCell('A5');
        emptyCell.value = 'Tidak ada data aktivitas dokumen pada rentang waktu yang dipilih.';
        emptyCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF7F8C8D' } };
        emptyCell.alignment = { vertical: 'middle', horizontal: 'center' };
        logSheet.getRow(5).height = 24;
        applyRangeBorder(logSheet, 5, 5, 1, 7);
      }

      logSheet.views = [{ state: 'frozen', ySplit: 4 }];
      logSheet.autoFilter = {
        from: { row: 4, column: 1 },
        to: { row: 4, column: 7 },
      };

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slugBidang = bidang.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const dateStamp = new Date().toISOString().slice(0, 10);

      link.href = url;
      link.download = `rekap-dokumen-${slugBidang}-${exportPeriod}-${dateStamp}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setShowExportModal(false);
      setToast({
        id: Date.now(),
        type: 'success',
        message: `Rekapitulasi Excel (.xlsx) periode ${periodLabel} berhasil diunduh.`,
      });
    } catch (error) {
      setToast({
        id: Date.now(),
        type: 'error',
        message: 'Gagal membuat file Excel (.xlsx). Pastikan package exceljs terpasang.',
      });
    } finally {
      setExportingFormat(null);
    }
  };

  // --- EXPORT PDF (Layout A4 Terstruktur Menyerupai Sistem) ---
  const handleExportPdf = () => {
    setExportingFormat('pdf');

    const periodLabel = PERIOD_LABELS[exportPeriod] || exportPeriod;
    const printedAt = new Date().toLocaleString('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short',
    });

    const catRowsHtml = exportRecap.cats
      .map(
        ([label, value], idx) => `
          <tr>
            <td class="center">${idx + 1}</td>
            <td>${escapeHtml(label)}</td>
            <td class="right bold">${value.toLocaleString('id-ID')}</td>
            <td class="right muted">${pct(value, exportRecap.total)}</td>
          </tr>
        `
      )
      .join('');

    const exportTopValidated = (exportRecap.topValidated || []).map((item) => ({
      ...item,
      verifications: Number(item.verifications ?? item.checks ?? 0),
    }));
    const topValidatedRowsHtml =
      exportTopValidated.length > 0
        ? exportTopValidated
            .map(
              (item, idx) => `
                <tr>
                  <td class="center">${idx + 1}</td>
                  <td>
                    <div class="bold">${escapeHtml(item.title)}</div>
                    <div class="sub mono">${escapeHtml(item.document_number)}</div>
                  </td>
                  <td class="right bold nowrap">${item.verifications.toLocaleString('id-ID')} verifikasi</td>
                </tr>
              `
            )
            .join('')
        : `
          <tr>
            <td colspan="3" class="center muted" style="padding: 12px;">
              Belum ada riwayat verifikasi validitas.
            </td>
          </tr>
        `;

    const logRowsHtml =
      exportLogsList.length > 0
        ? exportLogsList
            .map((log, idx) => {
              const isValid = log.status === 'Valid';
              return `
                <tr>
                  <td class="center">${idx + 1}</td>
                  <td>
                    <div class="bold">${escapeHtml(log.document)}</div>
                    <div class="sub">${escapeHtml(log.category)}</div>
                  </td>
                  <td>${escapeHtml(log.action)}</td>
                  <td>${escapeHtml(log.actor)}</td>
                  <td class="nowrap muted">${escapeHtml(log.date)}</td>
                  <td class="center">
                    <span class="badge ${isValid ? 'badge-valid' : 'badge-revoked'}">
                      ${escapeHtml(log.status)}
                    </span>
                  </td>
                </tr>
              `;
            })
            .join('')
        : `
          <tr>
            <td colspan="6" class="center muted" style="padding: 16px;">
              Tidak ada data aktivitas yang sesuai filter.
            </td>
          </tr>
        `;

    const printHtml = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title>Rekapitulasi Dokumen - ${escapeHtml(bidang)}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
            color: #262626;
            font-size: 10pt;
            line-height: 1.45;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .kop {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 3px solid #8B0F14;
            padding-bottom: 12px;
            margin-bottom: 16px;
          }
          .kop-brand { display: flex; align-items: center; gap: 10px; }
          .kop-logo {
            width: 36px; height: 36px; border-radius: 8px;
            background: #8B0F14; color: #FFFFFF;
            display: flex; align-items: center; justify-content: center;
            font-weight: 800; font-size: 13pt;
          }
          .kop-title { font-size: 13pt; font-weight: 800; color: #262626; }
          .kop-sub { font-size: 8.5pt; color: #7F8C8D; }
          .kop-meta { text-align: right; font-size: 8.5pt; color: #525252; }

          .report-header {
            background: #F9FAFB;
            border: 1px solid #E5E7EB;
            border-left: 4px solid #8B0F14;
            border-radius: 6px;
            padding: 10px 14px;
            margin-bottom: 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .report-header h1 { font-size: 12pt; font-weight: 800; color: #262626; }
          .report-header p { font-size: 8.5pt; color: #7F8C8D; margin-top: 2px; }

          .stats-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 16px;
          }
          .stat-box {
            border: 1px solid #E5E7EB;
            border-radius: 8px;
            padding: 10px 12px;
            background: #FFFFFF;
          }
          .stat-label { font-size: 7.5pt; font-weight: 700; text-transform: uppercase; color: #7F8C8D; letter-spacing: 0.04em; }
          .stat-val { font-size: 16pt; font-weight: 800; margin-top: 4px; }
          .stat-desc { font-size: 8pt; color: #7F8C8D; margin-top: 2px; }
          .text-maroon { color: #8B0F14; }
          .text-green { color: #1E8E3E; }
          .text-red { color: #D92020; }

          .two-col {
            display: grid;
            grid-template-columns: 1.35fr 1fr;
            gap: 12px;
            margin-bottom: 16px;
            align-items: start;
          }
          .section-title {
            font-size: 9pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: #262626;
            margin-bottom: 6px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8.5pt;
          }
          th {
            background: #8B0F14;
            color: #FFFFFF;
            font-weight: 700;
            text-align: left;
            padding: 7px 8px;
            border: 1px solid #8B0F14;
            font-size: 8pt;
            text-transform: uppercase;
            letter-spacing: 0.03em;
          }
          th.center, td.center { text-align: center; }
          th.right, td.right { text-align: right; }
          td {
            padding: 6px 8px;
            border: 1px solid #E5E7EB;
            vertical-align: middle;
          }
          tbody tr:nth-child(even) { background: #F9FAFB; }
          .bold { font-weight: 700; }
          .mono { font-family: Consolas, 'Courier New', monospace; }
          .sub { font-size: 7.5pt; color: #7F8C8D; margin-top: 1px; }
          .muted { color: #7F8C8D; }
          .nowrap { white-space: nowrap; }

          .badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 9999px;
            font-size: 7.5pt;
            font-weight: 700;
          }
          .badge-valid { background: #EAF6EE; color: #1E8E3E; border: 1px solid #1E8E3E; }
          .badge-revoked { background: #FDECEC; color: #D92020; border: 1px solid #D92020; }

          .footer {
            margin-top: 18px;
            padding-top: 8px;
            border-top: 1px solid #E5E7EB;
            display: flex;
            justify-content: space-between;
            font-size: 7.5pt;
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

        <div class="report-header">
          <div>
            <h1>Laporan Rekapitulasi & Log Aktivitas Dokumen</h1>
            <p>Periode Data: <strong>${escapeHtml(periodLabel)}</strong></p>
          </div>
          <div style="font-size: 8.5pt; color: #8B0F14; font-weight: 700;">
            Total ${exportLogsList.length} Log Aktivitas
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-box">
            <div class="stat-label">Total Dokumen</div>
            <div class="stat-val text-maroon">${exportRecap.total.toLocaleString('id-ID')}</div>
            <div class="stat-desc">Secara Keseluruhan</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Dokumen Valid</div>
            <div class="stat-val text-green">${exportRecap.valid.toLocaleString('id-ID')}</div>
            <div class="stat-desc">${pct(exportRecap.valid, exportRecap.total)} dari total dokumen</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Dokumen Dicabut</div>
            <div class="stat-val text-red">${exportRecap.revoked.toLocaleString('id-ID')}</div>
            <div class="stat-desc">${pct(exportRecap.revoked, exportRecap.total)} dari total dokumen</div>
          </div>
        </div>

        <div class="two-col">
          <div>
            <div class="section-title">Verifikasi Terbanyak</div>
            <table>
              <thead>
                <tr>
                  <th class="center" style="width: 34px;">No</th>
                  <th>Dokumen</th>
                  <th class="right">Jumlah</th>
                </tr>
              </thead>
              <tbody>${topValidatedRowsHtml}</tbody>
            </table>
          </div>

          <div>
            <div class="section-title">Rekap per Kategori</div>
            <table>
              <thead>
                <tr>
                  <th class="center" style="width: 34px;">No</th>
                  <th>Kategori</th>
                  <th class="right">Jumlah</th>
                  <th class="right">Persentase</th>
                </tr>
              </thead>
              <tbody>${catRowsHtml}</tbody>
            </table>
          </div>
        </div>

        <div>
          <div class="section-title">Aktivitas Dokumen Terbaru</div>
          <table>
            <thead>
              <tr>
                <th class="center" style="width: 34px;">No</th>
                <th>Dokumen & Kategori</th>
                <th>Aktivitas</th>
                <th>Pelaksana</th>
                <th>Waktu</th>
                <th class="center">Status</th>
              </tr>
            </thead>
            <tbody>${logRowsHtml}</tbody>
          </table>
        </div>

        <div class="footer">
          <span>Dokumen ini dihasilkan secara otomatis oleh sistem SIVALDEN.</span>
          <span>Dinas Komunikasi, Informatika dan Statistik Kota Denpasar</span>
        </div>
      </body>
      </html>
    `;

    setShowExportModal(false);
    setExportingFormat(null);

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(printHtml);
      doc.close();
    }

    setToast({
      id: Date.now(),
      type: 'success',
      message: `Dialog cetak PDF (${periodLabel}) siap. Pilih "Save as PDF" untuk menyimpan berkas.`,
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

  const statusItems = [
    ['Valid', d.valid, 'bg-[#1E8E3E]', 'Dokumen sah dan berlaku.'],
    ['Dicabut', d.revoked, 'bg-[#D92020]', 'Dokumen dinyatakan tidak berlaku.'],
  ];

  const getSectionRevealClass = (delayClass = '') =>
    `transform-gpu transition-[opacity,transform] duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${delayClass} ${
      isPageVisible ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0'
    }`;

  return (
    <AdminLayout>
      <Head title="Rekapitulasi Dokumen" />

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

      {/* MODAL DOWNLOAD REKAP DOKUMEN (EXCEL .XLSX & PDF) */}
      <AnimatedModal
        isOpen={showExportModal}
        disabled={isExporting}
        maxWidthClass="max-w-lg"
        onClose={() => setShowExportModal(false)}
      >
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
              <Icon name="download" size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="font-montserrat text-sm font-bold text-[#262626] sm:text-base">
                Download Rekapitulasi Dokumen
              </h3>
              <p className="mt-0.5 text-xs text-[#7F8C8D]">
                Tentukan rentang waktu rekap dan pilih format berkas unduhan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowExportModal(false)}
            disabled={isExporting}
            aria-label="Tutup modal download rekap"
            className="shrink-0 rounded-lg p-1.5 text-[#7F8C8D] transition duration-200 hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Pilihan Rentang Waktu Rekap */}
        <div className="mt-4">
          <label className="block font-montserrat text-xs font-bold text-[#262626]">
            Rentang Waktu Rekap
          </label>
          <div
            role="radiogroup"
            aria-label="Rentang Waktu Rekap"
            className="relative mt-2 grid grid-cols-3 rounded-xl border border-[#E5E7EB] bg-[#F5F5F5] p-1"
          >
            <div
              aria-hidden="true"
              style={{
                width: 'calc((100% - 0.5rem) / 3)',
                transform: `translateX(${activePeriodIndex * 100}%)`,
              }}
              className={`pointer-events-none absolute bottom-1 left-1 top-1 rounded-lg bg-[#8B0F14] shadow-sm transform-gpu transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isExporting ? 'opacity-60' : 'opacity-100'
              }`}
            />

            {PERIOD_OPTIONS.map((option) => {
              const isSelected = exportPeriod === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isExporting}
                  onClick={() => setExportPeriod(option.value)}
                  className={`relative z-10 rounded-lg px-1.5 py-2 text-center text-[10px] font-semibold leading-tight transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0F14]/40 disabled:cursor-not-allowed disabled:opacity-50 sm:px-2 sm:text-xs ${
                    isSelected
                      ? 'text-white'
                      : 'text-[#525252] hover:text-[#262626]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Ringkasan Parameter Laporan Bidang */}
        <div className="mt-4 space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
            <span className="shrink-0 text-[#7F8C8D]">Unit / Bidang</span>
            <span className="truncate font-semibold text-[#262626]">{bidang}</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
            <span className="shrink-0 text-[#7F8C8D]">Periode Rekap</span>
            <span className="font-semibold text-[#8B0F14] transition-colors duration-200">
              {PERIOD_LABELS[exportPeriod]}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
            <span className="shrink-0 text-[#7F8C8D]">Total Dokumen Periode</span>
            <span className="font-mono font-semibold text-[#262626]">
              {exportRecap.total.toLocaleString('id-ID')} dokumen
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="shrink-0 text-[#7F8C8D]">Log Aktivitas Terfilter</span>
            <span
              className={`font-mono font-semibold transition-colors duration-200 ${
                exportLogsList.length === 0 ? 'text-[#D92020]' : 'text-[#262626]'
              }`}
            >
              {exportLogsList.length.toLocaleString('id-ID')} data
            </span>
          </div>
        </div>

        {/* Pilihan Format Unduhan (Excel .xlsx & PDF) */}
        <div className="mt-4 space-y-2.5">
          <div className="group flex flex-col gap-3 rounded-xl border border-[#1E8E3E]/25 bg-[#E6F4EA]/40 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1E8E3E]/40 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6F4EA] text-[#1E8E3E] transition-transform duration-200 group-hover:scale-105">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M9 4v16M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="font-montserrat text-xs font-bold text-[#262626]">
                  Microsoft Excel (.xlsx)
                </p>
                <p className="mt-0.5 text-[11px] leading-4 text-[#525252]">
                  Format native .xlsx (2 sheet) berisi ringkasan statistik, kategori, verifikasi terbanyak, dan log aktivitas dokumen.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExporting}
              className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1E8E3E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#166E2E] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {exportingFormat === 'excel' ? (
                <>
                  <LoadingIcon />
                  Memproses...
                </>
              ) : (
                <>
                  <Icon name="download" size={15} />
                  Excel
                </>
              )}
            </button>
          </div>

          <div className="group flex flex-col gap-3 rounded-xl border border-[#8B0F14]/20 bg-[#FCEBEC]/40 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B0F14]/40 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FCEBEC] text-[#8B0F14] transition-transform duration-200 group-hover:scale-105">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="font-montserrat text-xs font-bold text-[#262626]">
                  Dokumen PDF (.pdf)
                </p>
                <p className="mt-0.5 text-[11px] leading-4 text-[#525252]">
                  Laporan resmi siap cetak ukuran A4 dengan kop instansi, kartu ringkasan, dan tabel terstruktur.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExporting}
              className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#8B0F14] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {exportingFormat === 'pdf' ? (
                <>
                  <LoadingIcon />
                  Memproses...
                </>
              ) : (
                <>
                  <Icon name="download" size={15} />
                  PDF
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="mt-5 flex justify-end border-t border-[#E5E7EB] pt-4">
          <button
            type="button"
            onClick={() => setShowExportModal(false)}
            disabled={isExporting}
            className="w-full rounded-lg border border-[#E5E7EB] bg-white px-5 py-2.5 text-xs font-semibold text-[#525252] transition duration-200 hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            Batal
          </button>
        </div>
      </AnimatedModal>

      {/* Header */}
      <div className={getSectionRevealClass()}>
        <PageHeader
          title="Rekapitulasi Dokumen"
          description={`Ringkasan rekapitulasi dan log aktivitas dokumen yang dikelola ${bidang}.`}
        />
      </div>

      {/* Filter Periode */}
      <section
        className={`mb-5 flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between ${getSectionRevealClass('delay-[60ms]')}`}
      >
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#262626]">Periode Rekapitulasi</p>
          <p className="mt-1 text-[10px] text-[#7F8C8D]">
            Pilih rentang waktu untuk melihat ringkasan rekapitulasi.
          </p>
        </div>
        <label className="flex w-full flex-col gap-1.5 text-xs sm:w-auto sm:flex-row sm:items-center sm:gap-2">
          <span className="text-[#7F8C8D]">Periode</span>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#262626] outline-none transition-colors duration-200 focus:border-[#8B0F14] sm:w-auto sm:min-w-[180px]"
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {/* Metric Cards */}
      <StatCardGrid
        variant="compact"
        rounded="xl"
        baseDelay={110}
        triggerKey={animCycle}
        className="grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
      >
        <StatCard
          label="Total Dokumen"
          value={d.total}
          detail="Secara Keseluruhan"
          icon={<Icon name="document" size={19} />}
          tone="maroon"
        />
        <StatCard
          label="Dokumen Valid"
          value={d.valid}
          detail={`${pct(d.valid)} dari total`}
          icon={<Icon name="check" size={19} />}
          tone="green"
        />
        <StatCard
          className="sm:col-span-2 lg:col-span-1"
          label="Dokumen Dicabut"
          value={d.revoked}
          detail={`${pct(d.revoked)} dari total`}
          icon={<Icon name="shield" size={19} />}
          tone="red"
        />
      </StatCardGrid>

      {/* BARIS VISUALISASI 1: STATISTIK VERIFIKASI TERBANYAK (7 KOLOM) & KOMPOSISI STATUS (5 KOLOM) */}
      <section className={`mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12 ${getSectionRevealClass('delay-[160ms]')}`}>
        {/* 1. Grafik Statistik Dokumen Paling Sering Diverifikasi */}
        <div className="flex min-w-0 flex-col rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-5 lg:col-span-7">
          <PanelHeader
            title="Statistik Dokumen dengan Verifikasi Terbanyak"
            subtitle="Distribusi verifikasi validitas publik tertinggi."
            action={
              <span className="w-fit shrink-0 rounded-full bg-[#FCEBEC] px-2.5 py-0.5 text-[10px] font-semibold text-[#8B0F14]">
                Top {topValidatedList.length} Dokumen
              </span>
            }
          />

          {/* Strip Indikator Statistik (Responsif Mobile 1 Kolom -> Tablet/Desktop 3 Kolom) */}
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
            <div className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 transition-colors duration-200 hover:border-[#8B0F14]/25 sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7F8C8D]">
                Total Verifikasi Top {topValidatedList.length}
              </p>
              <p className="font-montserrat text-sm font-extrabold text-[#262626] sm:mt-0.5 sm:text-base">
                <AnimatedNumber value={totalTopVerifications} triggerKey={animCycle} duration={750} />{' '}
                <span className="text-[10px] font-normal text-[#7F8C8D]">verifikasi</span>
              </p>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 transition-colors duration-200 hover:border-[#8B0F14]/25 sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7F8C8D]">
                Rata-rata Verifikasi
              </p>
              <p className="font-montserrat text-sm font-extrabold text-[#262626] sm:mt-0.5 sm:text-base">
                <AnimatedNumber value={avgTopVerificationsNum} decimals={1} triggerKey={animCycle} duration={800} />{' '}
                <span className="text-[10px] font-normal text-[#7F8C8D]">/dok</span>
              </p>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 transition-colors duration-200 hover:border-[#8B0F14]/25 sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7F8C8D]">
                Proporsi Tertinggi
              </p>
              <p className="font-montserrat text-sm font-extrabold text-[#8B0F14] sm:mt-0.5 sm:text-base">
                <AnimatedNumber value={highestShareNum} decimals={1} suffix="%" triggerKey={animCycle} duration={850} />
              </p>
            </div>
          </div>

          {/* Vertical Statistical Column Chart dengan Y-Axis & Gridlines */}
          {topValidatedList.length > 0 ? (
            <>
              <div className="mt-5 overflow-x-auto pb-1">
                <div className="flex min-w-[320px] gap-2 sm:gap-3">
                  {/* Sumbu Y (Skala Numerik) */}
                  <div className="flex h-48 shrink-0 flex-col justify-between pb-9 text-right font-mono text-[10px] text-[#7F8C8D]">
                    {yAxisTicks.map((tick, idx) => (
                      <span key={idx} className="leading-none">
                        {tick.toLocaleString('id-ID')}
                      </span>
                    ))}
                  </div>

                  {/* Area Plot Grafik */}
                  <div className="relative min-w-0 flex-1">
                    {/* Garis Kisi Horizontal (Gridlines) */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 bottom-9 flex flex-col justify-between">
                      {yAxisTicks.map((_, idx) => (
                        <div
                          key={idx}
                          className={`w-full border-b ${
                            idx === yAxisTicks.length - 1
                              ? 'border-[#D1D5DB]'
                              : 'border-dashed border-[#E5E7EB]'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Batang Vertikal Interaktif */}
                    <div className="relative z-10 flex h-48 items-end gap-1.5 px-1 sm:gap-3 sm:px-2">
                      {topValidatedList.map((item, idx) => {
                        const heightPct = Math.max((item.verifications / yAxisMax) * 100, 6);
                        const isActive = idx === activeBarIndex;
                        const sharePct = pct(item.verifications, totalTopVerifications);

                        return (
                          <button
                            key={item.id || idx}
                            type="button"
                            onMouseEnter={() => setActiveBarIndex(idx)}
                            onFocus={() => setActiveBarIndex(idx)}
                            onClick={() => setActiveBarIndex(idx)}
                            aria-label={`${item.title} (${item.verifications} verifikasi)`}
                            className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end focus:outline-none"
                          >
                            {/* Area Batang (156px = h-48 minus 36px label X) */}
                            <div className="flex h-[156px] w-full flex-col items-center justify-end">
                              <span
                                className={`mb-1 font-mono text-[10px] font-bold transition-colors duration-200 ${
                                  isActive ? 'text-[#8B0F14]' : 'text-[#525252]'
                                }`}
                              >
                                <AnimatedNumber
                                  value={item.verifications}
                                  triggerKey={animCycle}
                                  duration={650 + idx * 75}
                                />
                              </span>

                              <div
                                style={{
                                  height: isChartReady ? `${heightPct}%` : '0%',
                                  transitionDelay: `${idx * 75}ms`,
                                }}
                                className={`relative flex w-full max-w-[44px] flex-col items-center justify-start overflow-hidden rounded-t-lg transform-gpu transition-[height,opacity,transform,box-shadow] duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                                  BAR_SHADES[idx] || 'bg-[#8B0F14]'
                                } ${
                                  isActive
                                    ? 'ring-2 ring-[#8B0F14]/30 ring-offset-1 brightness-105'
                                    : 'opacity-85 group-hover:-translate-y-0.5 group-hover:opacity-100'
                                }`}
                              >
                                {heightPct >= 28 && isChartReady && (
                                  <span className="mt-1.5 hidden text-[9px] font-semibold text-white/95 sm:inline">
                                    {sharePct}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Label Sumbu X (Nama Dokumen) */}
                            <div className="mt-2 flex h-7 w-full items-start justify-center px-0.5">
                              <span
                                title={item.title}
                                className={`line-clamp-2 w-full break-words text-center text-[9px] leading-[12px] transition-colors duration-200 sm:text-[10px] sm:leading-[13px] ${
                                  isActive ? 'font-bold text-[#8B0F14]' : 'font-medium text-[#525252]'
                                }`}
                              >
                                {item.title}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Panel Sorotan Dokumen Terpilih (Judul Lengkap Tanpa Terpotong) */}
              {activeValidatedDoc && (
                <div
                  key={`${period}-${activeValidatedDoc.id}`}
                  className="mt-4 flex flex-col gap-2 rounded-xl border border-[#8B0F14]/20 bg-[#FCEBEC]/45 px-3.5 py-2.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold text-[#8B0F14]">
                      {activeValidatedDoc.document_number}
                    </p>
                    <p className="mt-0.5 break-words text-xs font-bold text-[#262626]">
                      {activeValidatedDoc.title}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#8B0F14]/15 pt-2 sm:flex-col sm:items-end sm:justify-center sm:gap-0.5 sm:border-t-0 sm:pt-0">
                    <span className="font-montserrat text-sm font-extrabold text-[#262626]">
                      {activeValidatedDoc.verifications.toLocaleString('id-ID')} verifikasi
                    </span>
                    <span className="text-[10px] font-semibold text-[#8B0F14]">
                      Persentase {pct(activeValidatedDoc.verifications, totalTopVerifications)}
                    </span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-[#7F8C8D]">
              Belum ada riwayat verifikasi validitas pada periode ini.
            </div>
          )}
        </div>

        {/* 2. Komposisi Status dengan SVG Performance Gauge Donut Chart */}
        <div className="flex min-w-0 flex-col rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-5 lg:col-span-5">
          <PanelHeader
            title="Persentase Komposisi Status Dokumen"
            subtitle="Proporsi validitas dokumen pada periode."
          />

          <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
            {/* Donut Performance Gauge SVG (Selalu Berdampingan di Semua Layar) */}
            <div className="flex flex-row items-center justify-center gap-3.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-left sm:gap-5 sm:p-4">
              <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
                <svg className="h-full w-full overflow-visible" viewBox="0 0 112 112" aria-hidden="true">
                  {/* Track Lingkaran Dasar */}
                  <circle
                    cx="56"
                    cy="56"
                    r={donutRadius}
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="14"
                  />

                  {/* Busur Hijau (Valid) dengan Rotasi & Sweep Performance Gauge */}
                  <g
                    style={{
                      transform: isChartReady ? 'rotate(-90deg)' : 'rotate(-165deg)',
                      transformOrigin: '56px 56px',
                    }}
                    className="transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                  >
                    <circle
                      cx="56"
                      cy="56"
                      r={donutRadius}
                      fill="none"
                      stroke="#1E8E3E"
                      strokeWidth="14"
                      strokeLinecap={validArcLength > 6 ? 'round' : 'butt'}
                      strokeDasharray={`${isChartReady ? validArcLength : 0} ${donutCircumference}`}
                      strokeDashoffset="0"
                      className="transition-[stroke-dasharray] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                    />
                  </g>

                  {/* Busur Merah (Dicabut) Menyusul Setelah Busur Hijau */}
                  <g
                    style={{
                      transform: isChartReady ? 'rotate(-90deg)' : 'rotate(-165deg)',
                      transformOrigin: '56px 56px',
                    }}
                    className="transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                  >
                    <circle
                      cx="56"
                      cy="56"
                      r={donutRadius}
                      fill="none"
                      stroke="#D92020"
                      strokeWidth="14"
                      strokeDasharray={`${isChartReady ? revokedArcLength : 0} ${donutCircumference}`}
                      strokeDashoffset={isChartReady ? -validArcLength : 0}
                      style={{ transitionDelay: '180ms' }}
                      className="transition-[stroke-dasharray,stroke-dashoffset] duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                    />
                  </g>
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-montserrat text-xs font-extrabold text-[#262626] sm:text-sm">
                    <AnimatedNumber value={validRatio} decimals={1} suffix="%" triggerKey={animCycle} duration={900} />
                  </span>
                  <span className="text-[8px] font-semibold uppercase tracking-wider text-[#1E8E3E] sm:text-[9px]">
                    Valid
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1.5 text-xs sm:flex-initial sm:space-y-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7F8C8D]">
                    Rasio Keabsahan
                  </p>
                  <p className="mt-0.5 font-montserrat text-base font-extrabold text-[#262626]">
                    <AnimatedNumber value={d.valid} triggerKey={animCycle} duration={850} />{' '}
                    <span className="text-xs font-normal text-[#7F8C8D]">
                      / {d.total.toLocaleString('id-ID')}
                    </span>
                  </p>
                </div>
                <p className="text-[11px] leading-4 text-[#525252]">
                  Tingkat pencabutan dokumen berada pada angka{' '}
                  <strong className="text-[#D92020]">
                    <AnimatedNumber value={revokedRatio} decimals={1} suffix="%" triggerKey={animCycle} duration={900} />
                  </strong>.
                </p>
              </div>
            </div>

            {/* Rincian Kartu Status */}
            <div className="space-y-3">
              {statusItems.map(([label, value, color, desc]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3 transition-colors duration-200 hover:border-[#D1D5DB]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-xs font-semibold text-[#262626]">
                      <i className={`h-2.5 w-2.5 shrink-0 rounded-full ${color}`} />
                      {label}
                    </span>
                    <b className="text-xs text-[#262626]">
                      <AnimatedNumber value={value} triggerKey={animCycle} duration={800} />{' '}
                      <span className="font-normal text-[#7F8C8D]">
                        ({pct(value)})
                      </span>
                    </b>
                  </div>
                  <p className="ml-4 mt-1 text-[10px] text-[#7F8C8D]">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BARIS VISUALISASI 2: DISTRIBUSI DOKUMEN PER KATEGORI */}
      <section
        className={`mt-4 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-5 ${getSectionRevealClass('delay-[210ms]')}`}
      >
        <PanelHeader
          title="Distribusi Dokumen per Kategori"
          subtitle="Proporsi jumlah berkas berdasarkan kelompok kategori dokumen."
          action={
            <span className="w-fit shrink-0 rounded-full bg-[#FCEBEC] px-2.5 py-0.5 text-[10px] font-semibold text-[#8B0F14]">
              {d.cats.length} Kategori
            </span>
          }
        />

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {d.cats.map(([label, value], idx) => {
            const catBarWidth = (value / maxCat) * 100;
            return (
              <div
                key={`${label}-${idx}`}
                className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B0F14]/25 hover:shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-[#262626]" title={label}>
                    {label}
                  </span>
                  <span className="shrink-0 rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#8B0F14] shadow-xs">
                    <AnimatedNumber value={pctNum(value)} decimals={1} suffix="%" triggerKey={animCycle} duration={750 + idx * 60} />
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-montserrat text-base font-extrabold text-[#262626]">
                    <AnimatedNumber value={value} triggerKey={animCycle} duration={700 + idx * 60} />
                  </span>
                  <span className="text-[10px] text-[#7F8C8D]">dokumen</span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
                  <div
                    className="h-full rounded-full bg-[#8B0F14] transition-[width] duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                    style={{
                      width: isChartReady ? `${catBarWidth}%` : '0%',
                      transitionDelay: `${idx * 65}ms`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* LOG AKTIVITAS DOKUMEN DENGAN SEARCH, REFRESH, DOWNLOAD REKAP & PAGINASI */}
      <section
        className={`mt-6 min-w-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm ${getSectionRevealClass('delay-[260ms]')}`}
      >
        {/* HEADER TABEL: SEARCH, REFRESH & DOWNLOAD REKAP */}
        <div className="flex flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-5">
          <div className="min-w-0">
            <h3 className="font-montserrat text-base font-bold text-[#262626]">
              Aktivitas Dokumen Terbaru
            </h3>
            <p className="mt-0.5 text-xs text-[#7F8C8D]">
              Jejak aktivitas dokumen pada rentang {PERIOD_LABELS[period]}.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center lg:w-auto">
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="min-w-0 flex-1 sm:w-64 sm:flex-initial">
                <SearchField
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Cari aktivitas..."
                />
              </div>
              <button
                type="button"
                onClick={handleRefreshLogs}
                disabled={isRefreshing}
                title="Refresh Statistik & Log Aktivitas"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#7F8C8D] shadow-sm transition duration-200 hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-95 disabled:opacity-50"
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

            <button
              type="button"
              onClick={handleOpenExportModal}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition duration-200 hover:bg-[#6B0A0F] active:scale-95 sm:w-auto"
            >
              <Icon name="download" size={15} />
              Download Rekap
            </button>
          </div>
        </div>

        {/* MOBILE VIEW */}
        <div className="divide-y divide-[#E5E7EB] md:hidden">
          {paginatedLogs.length ? (
            paginatedLogs.map((log) => (
              <article key={log.id} className="space-y-2.5 p-4 transition-colors duration-150 hover:bg-[#FCEBEC]/15">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FCEBEC] text-[#8B0F14]">
                    <Icon name="document" size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-xs font-bold text-[#262626]">{log.document}</p>
                    <p className="mt-0.5 text-[10px] text-[#7F8C8D]">{log.category}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F1F2] pt-2">
                  <span className="text-[11px] font-semibold text-[#525252]">{log.action}</span>
                  <StatusBadge status={log.status} />
                </div>
                <p className="break-words text-[10px] text-[#9CA3AF]">
                  {log.actor} · {log.date}
                </p>
              </article>
            ))
          ) : (
            <EmptyState title="Aktivitas tidak ditemukan" />
          )}
        </div>

        {/* DESKTOP TABLE VIEW */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-[#F9FAFB] font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#7F8C8D]">
              <tr>
                <th className="px-5 py-3">Dokumen</th>
                <th className="px-5 py-3">Aktivitas</th>
                <th className="px-5 py-3">Pelaksana</th>
                <th className="px-5 py-3">Waktu</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {paginatedLogs.length ? (
                paginatedLogs.map((log) => (
                  <tr key={log.id} className="transition-colors duration-150 hover:bg-[#FCEBEC]/20">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#262626]">{log.document}</p>
                      <p className="mt-0.5 text-[10px] text-[#7F8C8D]">
                        {log.category}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-[#525252]">{log.action}</td>
                    <td className="px-5 py-3.5 text-[#525252]">{log.actor}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-[10px] text-[#7F8C8D]">
                      {log.date}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={log.status} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>
                    <EmptyState title="Aktivitas tidak ditemukan" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* NAVIGASI PAGINASI (PAGES) */}
        <div className="flex flex-col gap-3 border-t border-[#E5E7EB] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-center text-xs text-[#7F8C8D] sm:text-left">
            Menampilkan{' '}
            <span className="font-semibold text-[#262626]">{filteredLogs.length === 0 ? 0 : startIndex + 1}</span>{' '}
            hingga{' '}
            <span className="font-semibold text-[#262626]">{Math.min(startIndex + itemsPerPage, filteredLogs.length)}</span>{' '}
            dari <span className="font-semibold text-[#262626]">{filteredLogs.length}</span> aktivitas
          </p>

          {totalPages > 1 && (
            <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-end">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] transition duration-150 hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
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
                  className={`hidden h-8 min-w-[32px] rounded-lg text-xs font-semibold transition duration-150 sm:inline-flex sm:items-center sm:justify-center ${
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
                className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#262626] transition duration-150 hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Selanjutnya
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Info / Disclaimer */}
      <div className={`mt-5 flex items-start gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-3 text-[10px] leading-5 text-[#7F8C8D] ${getSectionRevealClass('delay-[300ms]')}`}>
        <Icon name="alert" size={15} className="mt-0.5 shrink-0 text-[#8B0F14]" />
        <p>
          Angka dan riwayat pada halaman ini merupakan data demonstrasi. Integrasi backend
          harus menghitung rekap berdasarkan dokumen milik bidang yang sedang terhubung.
        </p>
      </div>
    </AdminLayout>
  );
}