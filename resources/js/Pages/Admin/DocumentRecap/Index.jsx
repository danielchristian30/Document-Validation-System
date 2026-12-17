import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, usePage } from '@inertiajs/react';
import ExcelJS from 'exceljs';
import AdminLayout from '@/Layouts/AdminLayout';
import { EmptyState, Icon, PageHeader, PanelHeader, SearchField, StatusBadge } from '@/Components/AdminUI';
import StatCard, { StatCardGrid } from '@/Components/StatCard';

const EMPTY_PERIOD_DATA = {
  total: 0,
  valid: 0,
  revoked: 0,
  topValidated: [],
  cats: [],
};

const DEFAULT_RECAP_DATA = {
  '7hari': EMPTY_PERIOD_DATA,
  '30hari': EMPTY_PERIOD_DATA,
  semua: EMPTY_PERIOD_DATA,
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

// =============================================================================
// NATIVE PDF 1.4 BINARY GENERATOR (DIRECT .PDF DOWNLOAD WITHOUT PRINT DIALOG)
// =============================================================================
function sanitizePdfText(value) {
  return String(value ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, '|')
    .replace(/\r?\n/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function escapePdfLiteral(value) {
  return sanitizePdfText(value)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function estimatePdfTextWidth(text, fontSize, isBold = false, isMono = false) {
  const clean = sanitizePdfText(text);
  if (isMono) {
    return clean.length * fontSize * 0.6;
  }
  let units = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if ('iIl1.,:;|!\'` '.includes(ch)) {
      units += 0.3;
    } else if ('mwMW@%#'.includes(ch)) {
      units += 0.84;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += isBold ? 0.68 : 0.63;
    } else if (ch >= '0' && ch <= '9') {
      units += 0.56;
    } else {
      units += isBold ? 0.56 : 0.52;
    }
  }
  return units * fontSize;
}

function wrapPdfLines(text, maxWidth, fontSize, isBold = false, isMono = false) {
  const clean = sanitizePdfText(text).trim();
  if (!clean) return ['-'];

  const words = clean.split(/\s+/);
  const lines = [];
  let currentLine = '';

  const pushBrokenWord = (word) => {
    let chunk = '';
    for (let i = 0; i < word.length; i += 1) {
      const candidate = chunk + word[i];
      if (estimatePdfTextWidth(candidate, fontSize, isBold, isMono) <= maxWidth || chunk.length === 0) {
        chunk = candidate;
      } else {
        lines.push(chunk);
        chunk = word[i];
      }
    }
    return chunk;
  };

  words.forEach((word) => {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (estimatePdfTextWidth(candidate, fontSize, isBold, isMono) <= maxWidth) {
      currentLine = candidate;
    } else if (!currentLine) {
      currentLine = pushBrokenWord(word);
    } else {
      lines.push(currentLine);
      if (estimatePdfTextWidth(word, fontSize, isBold, isMono) <= maxWidth) {
        currentLine = word;
      } else {
        currentLine = pushBrokenWord(word);
      }
    }
  });

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines.length > 0 ? lines : ['-'];
}

function rgbToPdfFill(rgb) {
  return `${(rgb[0] / 255).toFixed(3)} ${(rgb[1] / 255).toFixed(3)} ${(rgb[2] / 255).toFixed(3)} rg`;
}

function rgbToPdfStroke(rgb) {
  return `${(rgb[0] / 255).toFixed(3)} ${(rgb[1] / 255).toFixed(3)} ${(rgb[2] / 255).toFixed(3)} RG`;
}

function generateRecapPdfBytes({
  bidang,
  periodLabel,
  printedAt,
  searchQuery,
  exportRecap,
  exportLogsList,
  pct,
}) {
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 36;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const BOTTOM_LIMIT = PAGE_H - 44;

  const COLORS = {
    maroon: [139, 15, 20],
    maroonSoft: [252, 235, 236],
    dark: [38, 38, 38],
    body: [82, 82, 82],
    muted: [127, 140, 141],
    border: [229, 231, 235],
    zebra: [249, 250, 251],
    headerGray: [243, 244, 246],
    white: [255, 255, 255],
    green: [30, 142, 62],
    greenSoft: [234, 246, 238],
    red: [217, 32, 32],
    redSoft: [253, 236, 236],
  };

  const pages = [[]];
  let cursorY = MARGIN;

  const currentOps = () => pages[pages.length - 1];
  const toY = (topY) => (PAGE_H - topY).toFixed(2);

  const drawRect = (x, topY, w, h, { fill = null, stroke = null, lineWidth = 0.6 } = {}) => {
    const ops = currentOps();
    ops.push('q');
    if (fill) ops.push(rgbToPdfFill(fill));
    if (stroke) {
      ops.push(`${lineWidth.toFixed(2)} w`);
      ops.push(rgbToPdfStroke(stroke));
    }
    const opCode = fill && stroke ? 'B' : fill ? 'f' : 'S';
    ops.push(`${x.toFixed(2)} ${(PAGE_H - topY - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${opCode}`);
    ops.push('Q');
  };

  const drawLine = (x1, topY1, x2, topY2, stroke = COLORS.border, lineWidth = 0.6) => {
    const ops = currentOps();
    ops.push('q');
    ops.push(`${lineWidth.toFixed(2)} w`);
    ops.push(rgbToPdfStroke(stroke));
    ops.push(`${x1.toFixed(2)} ${toY(topY1)} m ${x2.toFixed(2)} ${toY(topY2)} l S`);
    ops.push('Q');
  };

  const drawText = (
    text,
    x,
    baselineTopY,
    { font = 'F1', size = 9, color = COLORS.dark, align = 'left', colWidth = 0 } = {}
  ) => {
    const isBold = font === 'F2' || font === 'F4';
    const isMono = font === 'F3' || font === 'F4';
    const textW = estimatePdfTextWidth(text, size, isBold, isMono);

    let drawX = x;
    if (align === 'center' && colWidth > 0) {
      drawX = x + Math.max(0, (colWidth - textW) / 2);
    } else if (align === 'right' && colWidth > 0) {
      drawX = x + Math.max(0, colWidth - textW);
    }

    const ops = currentOps();
    ops.push('BT');
    ops.push(`/${font} ${size.toFixed(1)} Tf`);
    ops.push(rgbToPdfFill(color));
    ops.push(`${drawX.toFixed(2)} ${toY(baselineTopY)} Td`);
    ops.push(`(${escapePdfLiteral(text)}) Tj`);
    ops.push('ET');
  };

  const startNewPage = () => {
    pages.push([]);
    cursorY = MARGIN;
  };

  const ensureSpace = (neededHeight, onPageBreak = null) => {
    if (cursorY + neededHeight > BOTTOM_LIMIT) {
      startNewPage();
      if (typeof onPageBreak === 'function') {
        onPageBreak();
      }
    }
  };

  const drawSectionTitle = (title) => {
    ensureSpace(34);
    drawText(title.toUpperCase(), MARGIN, cursorY + 11, {
      font: 'F2',
      size: 9,
      color: COLORS.dark,
    });
    cursorY += 17;
  };

  const drawTable = ({ columns, rows, emptyMessage }) => {
    const headerHeight = 22;

    const renderHeader = () => {
      drawRect(MARGIN, cursorY, CONTENT_W, headerHeight, {
        fill: COLORS.maroon,
        stroke: COLORS.maroon,
      });

      let colX = MARGIN;
      columns.forEach((col) => {
        drawText(col.header.toUpperCase(), colX + 6, cursorY + 14.5, {
          font: 'F2',
          size: 7.5,
          color: COLORS.white,
          align: col.align || 'left',
          colWidth: col.width - 12,
        });
        colX += col.width;
      });

      cursorY += headerHeight;
    };

    ensureSpace(headerHeight + 24);
    renderHeader();

    if (!rows || rows.length === 0) {
      const emptyH = 26;
      ensureSpace(emptyH, renderHeader);
      drawRect(MARGIN, cursorY, CONTENT_W, emptyH, {
        fill: COLORS.white,
        stroke: COLORS.border,
      });
      drawText(emptyMessage || 'Tidak ada data.', MARGIN + 6, cursorY + 16, {
        font: 'F1',
        size: 8.5,
        color: COLORS.muted,
        align: 'center',
        colWidth: CONTENT_W - 12,
      });
      cursorY += emptyH;
      return;
    }

    rows.forEach((rowCells, rowIndex) => {
      const cellLayouts = columns.map((col, colIdx) => {
        const cell = rowCells[colIdx] || {};
        const primaryFont = cell.mono ? (cell.bold ? 'F4' : 'F3') : cell.bold ? 'F2' : 'F1';
        const primarySize = cell.size || 8.2;
        const innerW = Math.max(16, col.width - 12);

        if (cell.badge) {
          return {
            cell,
            primaryFont,
            primarySize,
            lines: [sanitizePdfText(cell.text || '-')],
            subLines: [],
            neededHeight: 22,
          };
        }

        const lines = wrapPdfLines(
          cell.text ?? '-',
          innerW,
          primarySize,
          cell.bold,
          cell.mono
        );
        const subLines = cell.sub
          ? wrapPdfLines(cell.sub, innerW, 7.2, false, Boolean(cell.subMono))
          : [];

        const primaryBlockH = lines.length * (primarySize + 2.6);
        const subBlockH = subLines.length > 0 ? subLines.length * 9.5 + 1.5 : 0;
        const neededHeight = Math.max(21, primaryBlockH + subBlockH + 9);

        return {
          cell,
          primaryFont,
          primarySize,
          lines,
          subLines,
          neededHeight,
        };
      });

      const rowHeight = Math.max(...cellLayouts.map((layout) => layout.neededHeight));
      ensureSpace(rowHeight, renderHeader);

      const bgColor = rowIndex % 2 === 0 ? COLORS.white : COLORS.zebra;
      drawRect(MARGIN, cursorY, CONTENT_W, rowHeight, {
        fill: bgColor,
        stroke: COLORS.border,
      });

      let colX = MARGIN;
      columns.forEach((col, colIdx) => {
        if (colIdx > 0) {
          drawLine(colX, cursorY, colX, cursorY + rowHeight, COLORS.border, 0.5);
        }

        const layout = cellLayouts[colIdx];
        const { cell, primaryFont, primarySize, lines, subLines } = layout;

        if (cell.badge) {
          const isValid = cell.badge === 'Valid';
          const pillW = Math.min(col.width - 10, 54);
          const pillH = 14;
          const pillX = colX + (col.width - pillW) / 2;
          const pillY = cursorY + (rowHeight - pillH) / 2;

          drawRect(pillX, pillY, pillW, pillH, {
            fill: isValid ? COLORS.greenSoft : COLORS.redSoft,
            stroke: isValid ? COLORS.green : COLORS.red,
            lineWidth: 0.6,
          });
          drawText(cell.text || '-', pillX, pillY + 10.2, {
            font: 'F2',
            size: 7.2,
            color: isValid ? COLORS.green : COLORS.red,
            align: 'center',
            colWidth: pillW,
          });
        } else {
          let textY = cursorY + 12.5;
          lines.forEach((line) => {
            drawText(line, colX + 6, textY, {
              font: primaryFont,
              size: primarySize,
              color: cell.color || COLORS.dark,
              align: col.align || 'left',
              colWidth: col.width - 12,
            });
            textY += primarySize + 2.6;
          });

          if (subLines.length > 0) {
            textY += 0.5;
            subLines.forEach((subLine) => {
              drawText(subLine, colX + 6, textY, {
                font: cell.subMono ? 'F3' : 'F1',
                size: 7.2,
                color: COLORS.muted,
                align: col.align || 'left',
                colWidth: col.width - 12,
              });
              textY += 9.5;
            });
          }
        }

        colX += col.width;
      });

      cursorY += rowHeight;
    });
  };

  // ---------------------------------------------------------------------------
  // 1. KOP INSTANSI
  // ---------------------------------------------------------------------------
  drawRect(MARGIN, cursorY, 34, 34, { fill: COLORS.maroon });
  drawText('SV', MARGIN, cursorY + 22, {
    font: 'F2',
    size: 13,
    color: COLORS.white,
    align: 'center',
    colWidth: 34,
  });

  drawText('SIVALDEN', MARGIN + 44, cursorY + 14, {
    font: 'F2',
    size: 13.5,
    color: COLORS.dark,
  });
  drawText('Sistem Validasi Dokumen Elektronik - Pemerintah Kota Denpasar', MARGIN + 44, cursorY + 28, {
    font: 'F1',
    size: 8.2,
    color: COLORS.muted,
  });

  const metaColW = 195;
  const metaColX = PAGE_W - MARGIN - metaColW;
  drawText(`Unit: ${bidang}`, metaColX, cursorY + 14, {
    font: 'F2',
    size: 8.2,
    color: COLORS.body,
    align: 'right',
    colWidth: metaColW,
  });
  drawText(`Dicetak: ${printedAt} WITA`, metaColX, cursorY + 28, {
    font: 'F1',
    size: 8,
    color: COLORS.muted,
    align: 'right',
    colWidth: metaColW,
  });

  cursorY += 42;
  drawLine(MARGIN, cursorY, PAGE_W - MARGIN, cursorY, COLORS.maroon, 2.2);
  cursorY += 12;

  // ---------------------------------------------------------------------------
  // 2. HEADER LAPORAN & PERIODE
  // ---------------------------------------------------------------------------
  const filterNote = searchQuery?.trim()
    ? ` | Filter: "${searchQuery.trim()}"`
    : '';
  drawRect(MARGIN, cursorY, CONTENT_W, 42, {
    fill: COLORS.zebra,
    stroke: COLORS.border,
  });
  drawRect(MARGIN, cursorY, 4, 42, { fill: COLORS.maroon });

  drawText('Laporan Rekapitulasi & Log Aktivitas Dokumen', MARGIN + 14, cursorY + 17, {
    font: 'F2',
    size: 11,
    color: COLORS.dark,
  });
  drawText(`Periode Data: ${periodLabel}${filterNote}`, MARGIN + 14, cursorY + 31, {
    font: 'F1',
    size: 8.5,
    color: COLORS.muted,
  });
  drawText(`Total ${exportLogsList.length.toLocaleString('id-ID')} Log Aktivitas`, PAGE_W - MARGIN - 150, cursorY + 24, {
    font: 'F2',
    size: 8.5,
    color: COLORS.maroon,
    align: 'right',
    colWidth: 138,
  });

  cursorY += 54;

  // ---------------------------------------------------------------------------
  // 3. KARTU RINGKASAN STATISTIK (3 KOLOM)
  // ---------------------------------------------------------------------------
  const cardGap = 10;
  const cardW = (CONTENT_W - cardGap * 2) / 3;
  const cardH = 56;
  const statCards = [
    {
      label: 'TOTAL DOKUMEN',
      value: exportRecap.total.toLocaleString('id-ID'),
      desc: 'Secara Keseluruhan',
      color: COLORS.maroon,
    },
    {
      label: 'DOKUMEN VALID',
      value: exportRecap.valid.toLocaleString('id-ID'),
      desc: `${pct(exportRecap.valid, exportRecap.total)} dari total dokumen`,
      color: COLORS.green,
    },
    {
      label: 'DOKUMEN DICABUT',
      value: exportRecap.revoked.toLocaleString('id-ID'),
      desc: `${pct(exportRecap.revoked, exportRecap.total)} dari total dokumen`,
      color: COLORS.red,
    },
  ];

  statCards.forEach((card, idx) => {
    const x = MARGIN + idx * (cardW + cardGap);
    drawRect(x, cursorY, cardW, cardH, {
      fill: COLORS.white,
      stroke: COLORS.border,
    });
    drawRect(x, cursorY, cardW, 3, { fill: card.color });

    drawText(card.label, x + 10, cursorY + 15, {
      font: 'F2',
      size: 7.2,
      color: COLORS.muted,
    });
    drawText(card.value, x + 10, cursorY + 34, {
      font: 'F2',
      size: 15,
      color: card.color,
    });
    drawText(card.desc, x + 10, cursorY + 47, {
      font: 'F1',
      size: 7.5,
      color: COLORS.muted,
    });
  });

  cursorY += cardH + 18;

  // ---------------------------------------------------------------------------
  // 4. TABEL VERIFIKASI TERBANYAK
  // ---------------------------------------------------------------------------
  const exportTopValidated = (exportRecap.topValidated || []).map((item) => ({
    ...item,
    verifications: Number(item.verifications ?? item.checks ?? 0),
  }));

  drawSectionTitle('1. Statistik Verifikasi Terbanyak');
  drawTable({
    columns: [
      { header: 'No', width: 32, align: 'center' },
      { header: 'Nomor Dokumen', width: 155, align: 'left' },
      { header: 'Judul Dokumen', width: 241.28, align: 'left' },
      { header: 'Verifikasi', width: 95, align: 'right' },
    ],
    rows: exportTopValidated.map((item, idx) => [
      { text: String(idx + 1), color: COLORS.muted },
      { text: item.document_number || '-', mono: true, bold: true, color: COLORS.maroon },
      { text: item.title || '-', bold: true },
      { text: `${item.verifications.toLocaleString('id-ID')}x`, bold: true },
    ]),
    emptyMessage: 'Belum ada riwayat verifikasi validitas pada periode ini.',
  });

  cursorY += 16;

  // ---------------------------------------------------------------------------
  // 5. TABEL REKAPITULASI PER KATEGORI
  // ---------------------------------------------------------------------------
  drawSectionTitle('2. Rekapitulasi per Kategori Dokumen');
  drawTable({
    columns: [
      { header: 'No', width: 32, align: 'center' },
      { header: 'Kategori Dokumen', width: 311.28, align: 'left' },
      { header: 'Jumlah', width: 90, align: 'right' },
      { header: 'Persentase', width: 90, align: 'right' },
    ],
    rows: (exportRecap.cats || []).map(([label, value], idx) => [
      { text: String(idx + 1), color: COLORS.muted },
      { text: label || '-', bold: true },
      { text: Number(value || 0).toLocaleString('id-ID'), bold: true },
      { text: pct(value, exportRecap.total), color: COLORS.body },
    ]),
    emptyMessage: 'Belum ada data kategori dokumen pada periode ini.',
  });

  cursorY += 16;

  // ---------------------------------------------------------------------------
  // 6. TABEL LOG AKTIVITAS DOKUMEN TERBARU
  // ---------------------------------------------------------------------------
  drawSectionTitle('3. Aktivitas Dokumen Terbaru');
  drawTable({
    columns: [
      { header: 'No', width: 30, align: 'center' },
      { header: 'Dokumen & Kategori', width: 173.28, align: 'left' },
      { header: 'Aktivitas', width: 98, align: 'left' },
      { header: 'Pelaksana', width: 82, align: 'left' },
      { header: 'Waktu', width: 78, align: 'left' },
      { header: 'Status', width: 62, align: 'center' },
    ],
    rows: exportLogsList.map((log, idx) => [
      { text: String(idx + 1), color: COLORS.muted },
      { text: log.document || '-', sub: log.category || '-', bold: true },
      { text: log.action || '-', color: COLORS.body },
      { text: log.actor || '-', color: COLORS.body },
      { text: log.date || '-', size: 7.5, color: COLORS.muted },
      { text: log.status || '-', badge: log.status || 'Dicabut' },
    ]),
    emptyMessage: 'Tidak ada data aktivitas dokumen yang sesuai filter.',
  });

  // ---------------------------------------------------------------------------
  // 7. FOOTER HALAMAN PADA SETIAP HALAMAN
  // ---------------------------------------------------------------------------
  const totalPagesCount = pages.length;
  pages.forEach((pageOps, pageIdx) => {
    const footerTopY = PAGE_H - 30;
    pageOps.push('q');
    pageOps.push('0.60 w');
    pageOps.push(rgbToPdfStroke(COLORS.border));
    pageOps.push(`${MARGIN.toFixed(2)} ${(PAGE_H - footerTopY).toFixed(2)} m ${(PAGE_W - MARGIN).toFixed(2)} ${(PAGE_H - footerTopY).toFixed(2)} l S`);
    pageOps.push('Q');

    const leftText = 'Dihasilkan otomatis oleh SIVALDEN - Diskominfos Kota Denpasar';
    const rightText = `Halaman ${pageIdx + 1} dari ${totalPagesCount}`;
    const rightW = estimatePdfTextWidth(rightText, 7.5, true, false);

    pageOps.push('BT');
    pageOps.push('/F1 7.5 Tf');
    pageOps.push(rgbToPdfFill(COLORS.muted));
    pageOps.push(`${MARGIN.toFixed(2)} ${(PAGE_H - (footerTopY + 12)).toFixed(2)} Td`);
    pageOps.push(`(${escapePdfLiteral(leftText)}) Tj`);
    pageOps.push('ET');

    pageOps.push('BT');
    pageOps.push('/F2 7.5 Tf');
    pageOps.push(rgbToPdfFill(COLORS.body));
    pageOps.push(`${(PAGE_W - MARGIN - rightW).toFixed(2)} ${(PAGE_H - (footerTopY + 12)).toFixed(2)} Td`);
    pageOps.push(`(${escapePdfLiteral(rightText)}) Tj`);
    pageOps.push('ET');
  });

  // ---------------------------------------------------------------------------
  // 8. SERIALIZE PDF 1.4 OBJECTS & XREF TABLE
  // ---------------------------------------------------------------------------
  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogObjId = addObject('');
  const pagesObjId = addObject('');
  const fontF1Id = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontF2Id = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const fontF3Id = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');
  const fontF4Id = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>');

  const pageObjectIds = [];
  pages.forEach((pageOps) => {
    const streamContent = `${pageOps.join('\n')}\n`;
    const contentObjId = addObject(`<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream`);
    const pageObjId = addObject(
      `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 ${fontF1Id} 0 R /F2 ${fontF2Id} 0 R /F3 ${fontF3Id} 0 R /F4 ${fontF4Id} 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
    pageObjectIds.push(pageObjId);
  });

  objects[catalogObjId - 1] = `<< /Type /Catalog /Pages ${pagesObjId} 0 R >>`;
  objects[pagesObjId - 1] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`;

  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let byteOffset = 0;

  const pushStr = (str) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  objects.forEach((objBody, idx) => {
    offsets.push(byteOffset);
    pushStr(`${idx + 1} 0 obj\n${objBody}\nendobj\n`);
  });

  const xrefStart = byteOffset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogObjId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  );

  const totalLength = chunks.reduce((sum, arr) => sum + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let writePos = 0;
  chunks.forEach((arr) => {
    result.set(arr, writePos);
    writePos += arr.length;
  });

  return result;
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

export default function DocumentRecapIndex({ recapData, logs = [] }) {
  const { props } = usePage();
  const bidang = props.auth?.user?.bidang || 'Unit Kerja';
  const resolvedRecapData = recapData || DEFAULT_RECAP_DATA;
  const safeLogs = Array.isArray(logs) ? logs : [];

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

  // State Search, Paginasi, & Refresh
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

  const d = resolvedRecapData[period] || resolvedRecapData['30hari'] || EMPTY_PERIOD_DATA;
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
    return safeLogs.filter((log) => {
      if (!keyword) return true;
      return [log.document, log.category, log.actor, log.action]
        .some((val) => String(val ?? '').toLowerCase().includes(keyword));
    });
  }, [safeLogs, searchQuery]);

  // Filter log tabel utama berdasarkan periode aktif di halaman
  const filteredLogs = useMemo(
    () => filterLogsByPeriod(searchedLogs, period),
    [searchedLogs, period]
  );

  // Data untuk modal ekspor berdasarkan exportPeriod yang dipilih di modal
  const exportRecap = resolvedRecapData[exportPeriod] || resolvedRecapData['30hari'] || EMPTY_PERIOD_DATA;
  const exportLogsList = useMemo(
    () => filterLogsByPeriod(searchedLogs, exportPeriod),
    [searchedLogs, exportPeriod]
  );

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedLogs = filteredLogs.slice(startIndex, startIndex + itemsPerPage);
  const paginationItems = useMemo(
    () => getPaginationItems(currentPage, totalPages),
    [currentPage, totalPages]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, period]);

  const handleOpenExportModal = () => {
    setExportPeriod(period);
    setShowExportModal(true);
  };

  // Handler Refresh dengan Inertia Partial Reload + Replay Animasi Statistik
  const handleRefreshLogs = () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    setToast({
      id: Date.now(),
      type: 'loading',
      message: 'Sedang memuat ulang statistik dan log aktivitas dokumen...',
    });

    router.reload({
      only: ['recapData', 'logs'],
      preserveScroll: true,
      preserveState: true,
      onSuccess: () => {
        setAnimCycle((prev) => prev + 1);
        setToast({
          id: Date.now(),
          type: 'success',
          message: 'Statistik dan log aktivitas dokumen berhasil diperbarui.',
        });
      },
      onError: () => {
        setToast({
          id: Date.now(),
          type: 'error',
          message: 'Gagal memuat ulang data dari server. Silakan coba lagi.',
        });
      },
      onFinish: () => {
        setIsRefreshing(false);
      },
    });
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

      if (exportRecap.cats.length > 0) {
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
      } else {
        cursorRow += 1;
        summarySheet.mergeCells(`A${cursorRow}:E${cursorRow}`);
        const emptyCatCell = summarySheet.getCell(`A${cursorRow}`);
        emptyCatCell.value = 'Belum ada data kategori dokumen pada periode ini.';
        emptyCatCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF7F8C8D' } };
        emptyCatCell.alignment = { vertical: 'middle', horizontal: 'center' };
        summarySheet.getRow(cursorRow).height = 22;
      }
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

  // --- EXPORT PDF (.pdf LANGSUNG UNDUH TANPA DIALOG PRINT) ---
  const handleExportPdf = () => {
    setExportingFormat('pdf');

    try {
      const periodLabel = PERIOD_LABELS[exportPeriod] || exportPeriod;
      const printedAt = new Date().toLocaleString('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short',
      });

      const pdfBytes = generateRecapPdfBytes({
        bidang,
        periodLabel,
        printedAt,
        searchQuery,
        exportRecap,
        exportLogsList,
        pct,
      });

      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slugBidang = bidang.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const dateStamp = new Date().toISOString().slice(0, 10);

      link.href = url;
      link.download = `rekap-dokumen-${slugBidang}-${exportPeriod}-${dateStamp}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setShowExportModal(false);
      setToast({
        id: Date.now(),
        type: 'success',
        message: `Rekapitulasi PDF (.pdf) periode ${periodLabel} berhasil diunduh.`,
      });
    } catch (error) {
      setToast({
        id: Date.now(),
        type: 'error',
        message: 'Gagal membuat file PDF (.pdf). Silakan coba lagi.',
      });
    } finally {
      setExportingFormat(null);
    }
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
                  Berkas laporan resmi ukuran A4 (.pdf) siap unduh dengan kop instansi, ringkasan statistik, dan tabel terstruktur.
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
            title="Statistik Verifikasi Terbanyak"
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
            title="Komposisi Status"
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

      {/* BARIS VISUALISASI 2: DISTRIBUSI DOKUMEN PER KATEGORI (MAKSIMAL 3x4 = 12 KARTU TERLIHAT, SISANYA SCROLL) */}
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

        {d.cats.length > 0 ? (
          <>
            <div
              className={`mt-4 grid max-h-[432px] grid-cols-1 gap-3 overflow-y-auto overscroll-contain pt-0.5 sm:grid-cols-2 lg:grid-cols-3 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#D1D5DB] hover:[&::-webkit-scrollbar-thumb]:bg-[#9CA3AF] [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-[#F3F4F6] ${
                d.cats.length > 12 ? 'pr-1.5' : ''
              }`}
            >
              {d.cats.map(([label, value], idx) => {
                const catBarWidth = (value / maxCat) * 100;
                const staggerIndex = Math.min(idx, 11);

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
                        <AnimatedNumber
                          value={pctNum(value)}
                          decimals={1}
                          suffix="%"
                          triggerKey={animCycle}
                          duration={750 + staggerIndex * 50}
                        />
                      </span>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="font-montserrat text-base font-extrabold text-[#262626]">
                        <AnimatedNumber
                          value={value}
                          triggerKey={animCycle}
                          duration={700 + staggerIndex * 50}
                        />
                      </span>
                      <span className="text-[10px] text-[#7F8C8D]">dokumen</span>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
                      <div
                        className="h-full rounded-full bg-[#8B0F14] transition-[width] duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                        style={{
                          width: isChartReady ? `${catBarWidth}%` : '0%',
                          transitionDelay: `${staggerIndex * 55}ms`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {d.cats.length > 12 && (
              <p className="mt-2.5 text-right text-[10px] text-[#7F8C8D]">
                Scroll ke bawah untuk melihat seluruh {d.cats.length} kategori dokumen.
              </p>
            )}
          </>
        ) : (
          <div className="py-10 text-center text-xs text-[#7F8C8D]">
            Belum ada data dokumen per kategori pada periode ini.
          </div>
        )}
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
            <nav aria-label="Navigasi halaman aktivitas" className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-end">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#262626] transition duration-150 hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:text-[#9CA3AF] disabled:opacity-60 disabled:hover:bg-white"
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
                    className={`hidden h-8 min-w-[32px] rounded-lg px-2 text-xs font-semibold transition duration-150 sm:inline-flex sm:items-center sm:justify-center ${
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
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#262626] transition duration-150 hover:bg-[#F5F5F5] active:scale-95 disabled:cursor-not-allowed disabled:text-[#9CA3AF] disabled:opacity-60 disabled:hover:bg-white"
              >
                <span>Selanjutnya</span>
                <span aria-hidden="true">›</span>
              </button>
            </nav>
          )}
        </div>
      </section>
    </AdminLayout>
  );
}
