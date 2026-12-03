import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, usePage } from '@inertiajs/react';
import ExcelJS from 'exceljs';
import AdminLayout from '@/Layouts/AdminLayout';
import { EmptyState, Icon, PageHeader, PanelHeader, SearchField, StatCard, StatusBadge } from '@/Components/AdminUI';

// Data rekapitulasi berdasarkan periode (7 Hari, 30 Hari, Semua Data)
const RECAP_DATA = {
  '7hari': {
    total: 64,
    valid: 60,
    revoked: 4,
    trend: [
      ['Sen', 8],
      ['Sel', 11],
      ['Rab', 9],
      ['Kam', 12],
      ['Jum', 10],
      ['Sab', 7],
      ['Min', 7],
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
    trend: [
      ['Minggu 1', 34],
      ['Minggu 2', 48],
      ['Minggu 3', 57],
      ['Minggu 4', 62],
      ['Minggu 5', 47],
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
    trend: [
      ['Jun', 302],
      ['Jul', 344],
      ['Agu', 376],
      ['Sep', 402],
      ['Okt', 498],
      ['Nov', 558],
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

  // Gunakan waktu saat ini jika data dari API (created_at), atau tanggal log terbaru jika data seed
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

  const [isEntered, setIsEntered] = useState(false);
  const [period, setPeriod] = useState('30hari');
  const [exportPeriod, setExportPeriod] = useState('30hari');
  const [mounted, setMounted] = useState(false);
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

  const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
    isEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
  }`;

  // Tutup toast otomatis setelah 4.5 detik (Kecuali tipe loading)
  useEffect(() => {
    if (!toast || toast.type === 'loading') return undefined;

    const timer = window.setTimeout(() => {
      setToast(null);
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [toast]);

  const d = RECAP_DATA[period] || RECAP_DATA['30hari'];
  const pct = (n, totalVal = d.total) =>
    totalVal > 0 ? `${((n / totalVal) * 100).toFixed(1).replace('.', ',')}%` : '0,0%';
  const validWidth = d.total > 0 ? (d.valid / d.total) * 100 : 0;
  const revokedWidth = d.total > 0 ? (d.revoked / d.total) * 100 : 0;
  const maxTrend = Math.max(...d.trend.map((x) => x[1]), 1);
  const maxCat = Math.max(...d.cats.map((x) => x[1]), 1);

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

  // Handler Refresh dengan Toast Konsisten
  const handleRefreshLogs = () => {
    setIsRefreshing(true);
    setToast({
      id: Date.now(),
      type: 'loading',
      message: 'Sedang memuat ulang log aktivitas dokumen...',
    });

    setTimeout(() => {
      setIsRefreshing(false);
      setToast({
        id: Date.now(),
        type: 'success',
        message: 'Log aktivitas dokumen berhasil diperbarui.',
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
        { width: 32 },
        { width: 18 },
        { width: 18 },
        { width: 36 },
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
      sec1Cols.values = ['No', 'Indikator', 'Jumlah', 'Persentase', 'Keterangan'];
      sec1Cols.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
      sec1Cols.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      sec1Cols.alignment = { vertical: 'middle', horizontal: 'center' };
      sec1Cols.height = 20;

      const statRows = [
        [1, 'Total Dokumen', exportRecap.total, '100,0%', 'Seluruh dokumen pada periode terpilih', 'FF262626'],
        [2, 'Dokumen Valid', exportRecap.valid, pct(exportRecap.valid, exportRecap.total), 'Dokumen sah dan berlaku', 'FF1E8E3E'],
        [3, 'Dokumen Dicabut', exportRecap.revoked, pct(exportRecap.revoked, exportRecap.total), 'Dokumen dinyatakan tidak berlaku', 'FFD92020'],
      ];

      statRows.forEach(([no, label, count, share, desc, hexColor]) => {
        cursorRow += 1;
        const row = summarySheet.getRow(cursorRow);
        row.values = [no, label, count, share, desc];
        row.height = 20;
        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).font = { name: 'Calibri', size: 10, bold: true, color: { argb: hexColor } };
        row.getCell(2).alignment = { vertical: 'middle' };
        row.getCell(3).numFmt = '#,##0';
        row.getCell(3).font = { name: 'Calibri', size: 10, bold: true, color: { argb: hexColor } };
        row.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(4).font = { name: 'Calibri', size: 10, color: { argb: hexColor } };
        row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(5).alignment = { vertical: 'middle' };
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
      sec2Cols.values = ['No', 'Kategori Dokumen', 'Jumlah Berkas', 'Proporsi', 'Keterangan'];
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
          value,
          pct(value, exportRecap.total),
          `Kelompok dokumen ${label}`,
        ];
        row.height = 20;
        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).font = { name: 'Calibri', size: 10, bold: true };
        row.getCell(2).alignment = { vertical: 'middle' };
        row.getCell(3).numFmt = '#,##0';
        row.getCell(3).font = { name: 'Calibri', size: 10, bold: true };
        row.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(5).alignment = { vertical: 'middle' };
      });
      applyRangeBorder(summarySheet, sec2Start, cursorRow, 1, 5);

      // Section 3: Tren Dokumen
      cursorRow += 2;
      const sec3Start = cursorRow;
      summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
      const sec3Header = summarySheet.getCell(`A${cursorRow}`);
      sec3Header.value = `3. TREN DOKUMEN (${periodLabel.toUpperCase()})`;
      sec3Header.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      sec3Header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF262626' } };
      sec3Header.alignment = { vertical: 'middle', indent: 1 };
      summarySheet.getRow(cursorRow).height = 22;

      cursorRow += 1;
      const sec3Cols = summarySheet.getRow(cursorRow);
      sec3Cols.values = ['No', 'Rentang Waktu', 'Jumlah Dokumen', 'Proporsi', 'Keterangan'];
      sec3Cols.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF262626' } };
      sec3Cols.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      sec3Cols.alignment = { vertical: 'middle', horizontal: 'center' };
      sec3Cols.height = 20;

      exportRecap.trend.forEach(([label, value], idx) => {
        cursorRow += 1;
        const row = summarySheet.getRow(cursorRow);
        row.values = [
          idx + 1,
          label,
          value,
          pct(value, exportRecap.total),
          `Distribusi dokumen pada ${label}`,
        ];
        row.height = 20;
        row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        row.getCell(2).font = { name: 'Calibri', size: 10, bold: true };
        row.getCell(2).alignment = { vertical: 'middle' };
        row.getCell(3).numFmt = '#,##0';
        row.getCell(3).font = { name: 'Calibri', size: 10, bold: true };
        row.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
        row.getCell(5).alignment = { vertical: 'middle' };
      });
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

    const trendRowsHtml = exportRecap.trend
      .map(
        ([label, value], idx) => `
          <tr>
            <td class="center">${idx + 1}</td>
            <td>${escapeHtml(label)}</td>
            <td class="right bold">${value.toLocaleString('id-ID')}</td>
          </tr>
        `
      )
      .join('');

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
            grid-template-columns: 1fr 1.35fr;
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
            <div class="stat-desc">Dokumen pada periode</div>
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
            <div class="section-title">Tren Dokumen</div>
            <table>
              <thead>
                <tr>
                  <th class="center" style="width: 34px;">No</th>
                  <th>Rentang</th>
                  <th class="right">Jumlah</th>
                </tr>
              </thead>
              <tbody>${trendRowsHtml}</tbody>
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
                  <th class="right">Porsi</th>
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
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
              <Icon name="download" size={20} />
            </div>
            <div>
              <h3 className="font-montserrat text-base font-bold text-[#262626]">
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
            className="rounded-lg p-1.5 text-[#7F8C8D] transition duration-200 hover:bg-[#F5F5F5] hover:text-[#262626] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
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
            {/* Sliding Indicator (konsisten maroon SIVALDEN) */}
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
                  className={`relative z-10 whitespace-nowrap rounded-lg px-2 py-2 text-center text-[11px] font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0F14]/40 disabled:cursor-not-allowed disabled:opacity-50 sm:text-xs ${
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
            <span className="text-[#7F8C8D]">Unit / Bidang</span>
            <span className="font-semibold text-[#262626]">{bidang}</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
            <span className="text-[#7F8C8D]">Periode Rekap</span>
            <span className="font-semibold text-[#8B0F14] transition-colors duration-200">
              {PERIOD_LABELS[exportPeriod]}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
            <span className="text-[#7F8C8D]">Total Dokumen Periode</span>
            <span className="font-mono font-semibold text-[#262626]">
              {exportRecap.total.toLocaleString('id-ID')} dokumen
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7F8C8D]">Log Aktivitas Terfilter</span>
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
          {/* Opsi Excel .xlsx (Hijau) */}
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
                  Format native .xlsx (2 sheet) berisi ringkasan statistik, kategori, tren, dan log aktivitas dokumen.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExporting}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1E8E3E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#166E2E] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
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

          {/* Opsi PDF (Merah SIVALDEN) */}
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
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#8B0F14] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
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

      <div className="w-full min-w-0">
        {/* Header */}
        <div className={glideTransitionClass}>
          <PageHeader
            title="Rekapitulasi Dokumen"
            description={`Ringkasan rekapitulasi dan log aktivitas dokumen yang dikelola ${bidang}.`}
          />
        </div>

        <div className={glideTransitionClass}>
          {/* Filter Periode */}
          <section className="mb-5 flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold text-[#262626]">Periode Rekapitulasi</p>
              <p className="mt-1 text-[10px] text-[#7F8C8D]">
                Pilih rentang waktu untuk melihat ringkasan rekapitulasi.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <span className="text-[#7F8C8D]">Periode</span>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="min-w-[170px] rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#262626] outline-none focus:border-[#8B0F14]"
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
          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <StatCard
              label="Total Dokumen"
              value={d.total.toLocaleString('id-ID')}
              detail="Dokumen pada periode"
              icon="document"
              tone="maroon"
            />
            <StatCard
              label="Dokumen Valid"
              value={d.valid.toLocaleString('id-ID')}
              detail={`${pct(d.valid)} dari total`}
              icon="check"
              tone="green"
            />
            <div className="col-span-2 lg:col-span-1">
              <StatCard
                label="Dokumen Dicabut"
                value={d.revoked.toLocaleString('id-ID')}
                detail={`${pct(d.revoked)} dari total`}
                icon="shield"
                tone="red"
              />
            </div>
          </section>

          {/* 1 BARIS GRID: TREN DOKUMEN, KOMPOSISI STATUS, REKAP PER KATEGORI */}
          <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* 1. Bar Chart Tren */}
            <div className="flex min-w-0 flex-col rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">
              <PanelHeader
                title="Tren Dokumen"
                subtitle="Jumlah dokumen masuk pada rentang waktu."
              />
              <div className="mt-5 flex flex-1 items-end overflow-x-auto pb-1">
                <div className="flex h-44 w-full min-w-[240px] items-end gap-2 border-b border-l border-[#E5E7EB] px-2 pb-2 pl-3">
                  {d.trend.map(([label, value]) => (
                    <div
                      key={label}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="text-[9px] font-semibold text-[#525252]">
                        {value}
                      </span>
                      <div
                        className="flex w-full max-w-10 items-end"
                        style={{ height: `${Math.max((value / maxTrend) * 78, 5)}%` }}
                      >
                        <div className="h-full w-full rounded-t-md bg-[#8B0F14] transition-all duration-300" />
                      </div>
                      <span className="w-full truncate text-center text-[9px] text-[#7F8C8D]">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Breakdown Status */}
            <div className="flex min-w-0 flex-col rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">
              <PanelHeader
                title="Komposisi Status"
                subtitle="Perbandingan status dokumen pada periode."
              />

              <div className="mt-5 flex flex-1 flex-col justify-center">
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F5F5F5]">
                  <div
                    className="bg-[#1E8E3E] transition-all duration-300"
                    style={{ width: `${validWidth}%` }}
                  />
                  <div
                    className="bg-[#D92020] transition-all duration-300"
                    style={{ width: `${revokedWidth}%` }}
                  />
                </div>

                <div className="mt-5 space-y-4">
                  {statusItems.map(([label, value, color, desc]) => (
                    <div key={label} className="rounded-lg bg-[#F9FAFB] p-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-xs font-semibold text-[#262626]">
                          <i className={`h-2.5 w-2.5 shrink-0 rounded-full ${color}`} />
                          {label}
                        </span>
                        <b className="text-xs text-[#262626]">
                          {value.toLocaleString('id-ID')}{' '}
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

            {/* 3. Progress per Kategori (Scrollable saat kategori banyak) */}
            <div className="flex min-w-0 flex-col rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm sm:p-5">
              <PanelHeader
                title="Rekap Kategori"
                subtitle="Jumlah dokumen berdasarkan kelompok."
                action={
                  <span className="w-fit shrink-0 rounded-full bg-[#FCEBEC] px-2.5 py-0.5 text-[10px] font-semibold text-[#8B0F14]">
                    {d.cats.length} Kategori
                  </span>
                }
              />
              <div className="mt-4 max-h-48 space-y-3.5 overflow-y-auto pr-1.5 [scrollbar-color:#D1D5DB_transparent] [scrollbar-width:thin]">
                {d.cats.map(([label, value], idx) => (
                  <div key={`${label}-${idx}`}>
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="truncate text-xs text-[#525252]" title={label}>
                        {label}
                      </span>
                      <b className="shrink-0 text-xs text-[#262626]">
                        {value.toLocaleString('id-ID')}
                      </b>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#F1F2F3]">
                      <div
                        className="h-full rounded-full bg-[#8B0F14] transition-all duration-300"
                        style={{ width: `${(value / maxCat) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* LOG AKTIVITAS DOKUMEN DENGAN SEARCH, REFRESH, DOWNLOAD REKAP & PAGINASI */}
          <section className="mt-6 min-w-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
            {/* HEADER TABEL: SEARCH, REFRESH & DOWNLOAD REKAP */}
            <div className="flex flex-col gap-4 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-5">
              <div>
                <h3 className="font-montserrat text-base font-bold text-[#262626]">
                  Aktivitas Dokumen Terbaru
                </h3>
                <p className="mt-0.5 text-xs text-[#7F8C8D]">
                  Jejak aktivitas dokumen pada rentang {PERIOD_LABELS[period]}.
                </p>
              </div>

              <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center lg:w-auto">
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <div className="w-full sm:w-64">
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
                    title="Refresh Log Aktivitas"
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

                <button
                  type="button"
                  onClick={handleOpenExportModal}
                  className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 sm:w-auto"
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
                  <article key={log.id} className="space-y-2.5 p-4">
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
                    <p className="text-[10px] text-[#9CA3AF]">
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
                      <tr key={log.id} className="transition hover:bg-[#FCEBEC]/20">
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
            <div className="flex flex-col gap-4 border-t border-[#E5E7EB] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-[#7F8C8D]">
                Menampilkan{' '}
                <span className="font-semibold text-[#262626]">{filteredLogs.length === 0 ? 0 : startIndex + 1}</span>{' '}
                hingga{' '}
                <span className="font-semibold text-[#262626]">{Math.min(startIndex + itemsPerPage, filteredLogs.length)}</span>{' '}
                dari <span className="font-semibold text-[#262626]">{filteredLogs.length}</span> aktivitas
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

          {/* Info / Disclaimer */}
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-3 text-[10px] leading-5 text-[#7F8C8D]">
            <Icon name="alert" size={15} className="mt-0.5 shrink-0 text-[#8B0F14]" />
            <p>
              Angka dan riwayat pada halaman ini merupakan data demonstrasi. Integrasi backend
              harus menghitung rekap berdasarkan dokumen milik bidang yang sedang terhubung.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}