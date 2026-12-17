import { useState } from 'react';

function formatFileSizeMB(bytes) {
    if (!bytes || bytes <= 0) return '-';
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function forceWindowScrollTopInstant() {
    if (typeof window === 'undefined') return;

    try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    } catch {
        window.scrollTo(0, 0);
    }

    if (typeof document !== 'undefined') {
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
    }
}

export default function ValidationResultCard({ result, onReset }) {
    const [expandedUnits, setExpandedUnits] = useState({});

    if (!result) return null;

    const {
        status,
        title,
        summary,
        uploaded_file: uploadedFile,
        document: doc,
        comparison,
    } = result;

    const isValid = status === 'valid';
    const isRevoked = status === 'revoked';
    const hasComparison = !isRevoked && Boolean(comparison);

    const styleConfig = isValid
        ? {
              cardBorder: 'border-[#1E8E3E]/30',
              leftBar: 'bg-[#1E8E3E]',
              iconCircle: 'bg-[#1E8E3E]/10 text-[#1E8E3E]',
              pillBadge: 'bg-[#1E8E3E]/10 text-[#1E8E3E]',
              pillText: 'Terverifikasi',
          }
        : isRevoked
        ? {
              cardBorder: 'border-[#D97706]/35',
              leftBar: 'bg-[#D97706]',
              iconCircle: 'bg-[#D97706]/10 text-[#D97706]',
              pillBadge: 'bg-[#D97706]/10 text-[#B45309]',
              pillText: 'Dicabut',
          }
        : {
              cardBorder: 'border-[#D92020]/30',
              leftBar: 'bg-[#D92020]',
              iconCircle: 'bg-[#D92020]/10 text-[#D92020]',
              pillBadge: 'bg-[#D92020]/10 text-[#D92020]',
              pillText: status === 'modified' ? 'Dimodifikasi' : 'Tidak Eksis',
          };

    const unitStatusBadge = {
        unchanged: 'bg-[#1E8E3E]/10 text-[#1E8E3E]',
        modified: 'bg-[#D92020]/10 text-[#D92020]',
        removed: 'bg-[#D97706]/10 text-[#B45309]',
        added: 'bg-[#1D4ED8]/10 text-[#1D4ED8]',
    };

    const toggleUnit = (unitIndex) => {
        setExpandedUnits((prev) => ({
            ...prev,
            [unitIndex]: !prev[unitIndex],
        }));
    };

    const handleResetClick = (event) => {
        event?.currentTarget?.blur?.();

        const html = typeof document !== 'undefined' ? document.documentElement : null;
        const body = typeof document !== 'undefined' ? document.body : null;
        const prevHtmlBehavior = html ? html.style.scrollBehavior : '';
        const prevBodyBehavior = body ? body.style.scrollBehavior : '';

        const restoreScrollBehavior = () => {
            if (html) {
                if (prevHtmlBehavior) {
                    html.style.scrollBehavior = prevHtmlBehavior;
                } else {
                    html.style.removeProperty('scroll-behavior');
                }
            }
            if (body) {
                if (prevBodyBehavior) {
                    body.style.scrollBehavior = prevBodyBehavior;
                } else {
                    body.style.removeProperty('scroll-behavior');
                }
            }
        };

        if (html) html.style.scrollBehavior = 'auto';
        if (body) body.style.scrollBehavior = 'auto';

        forceWindowScrollTopInstant();
        onReset?.();

        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(() => {
                forceWindowScrollTopInstant();
                restoreScrollBehavior();
            });
        } else {
            restoreScrollBehavior();
        }
    };

    const statusCardElement = (
        <div className={`relative overflow-hidden rounded-xl border bg-white p-6 shadow-sm sm:p-8 transition-all ${styleConfig.cardBorder}`}>
            <div className={`absolute left-0 top-0 bottom-0 w-2.5 ${styleConfig.leftBar}`} />

            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${styleConfig.iconCircle}`}>
                        {isValid ? (
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                            </svg>
                        ) : isRevoked ? (
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 9v4m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z" />
                            </svg>
                        ) : (
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        )}
                    </div>

                    <div>
                        <h2 className="font-montserrat text-xl font-bold text-[#262626] sm:text-2xl">
                            {title}
                        </h2>
                        <p className="mt-1 text-sm text-[#7F8C8D]">
                            {summary}
                        </p>
                    </div>
                </div>

                <div className="self-start shrink-0">
                    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${styleConfig.pillBadge}`}>
                        {isValid ? (
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        ) : (
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        )}
                        {styleConfig.pillText}
                    </span>
                </div>
            </div>

            <hr className="my-6 border-[#E5E7EB]" />

            {/* METADATA DOKUMEN & PENANDATANGAN */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {doc ? (
                    <>
                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Nomor Dokumen</p>
                            <p className="mt-1 break-all font-mono text-sm font-bold text-[#8B0F14]">
                                {doc.document_number}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Judul Dokumen</p>
                            <p className="mt-1 font-montserrat text-sm font-bold text-[#262626]">
                                {doc.title}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Penandatangan</p>
                            <p className="mt-1 font-montserrat text-sm font-bold text-[#262626]">
                                Diskominfos
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Bidang</p>
                            <p className="mt-1 font-dmsans text-sm font-bold text-[#262626]">
                                {doc.bidang}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Waktu Penandatanganan</p>
                            <p className="mt-1 font-dmsans text-sm font-bold text-[#262626]">
                                {doc.signed_at}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Kategori</p>
                            <p className="mt-1 font-dmsans text-sm font-bold text-[#262626]">
                                {doc.category}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Berkas Diuji</p>
                            <p className="mt-1 break-all font-mono text-xs font-semibold text-[#262626]">
                                {uploadedFile?.name || doc.original_filename}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Ukuran File</p>
                            <p className="mt-1 break-all font-mono text-xs font-semibold text-[#262626]">
                                {formatFileSizeMB(uploadedFile?.size)}
                            </p>
                        </div>

                        {isRevoked && (
                            <div className="rounded-[8px] border border-[#D97706]/30 bg-[#FEF3C7]/50 p-4 sm:col-span-2">
                                <p className="text-xs font-bold text-[#92400E]">Keterangan Pencabutan Tanda Tangan</p>
                                <p className="mt-1 text-xs text-[#78350F]">
                                    Dicabut pada <strong>{doc.revoked_at || '-'}</strong>
                                    {doc.bidang ? ` oleh Bidang ${doc.bidang}` : ''}
                                    {doc.revoked_reason ? ` dengan alasan ${doc.revoked_reason}.` : ''}
                                </p>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Penandatangan</p>
                            <p className="mt-1 font-montserrat text-sm font-bold text-[#262626]">
                                Tidak dikenali
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Status Registri</p>
                            <p className="mt-1 font-dmsans text-sm font-bold text-[#D92020]">
                                Tidak terdaftar di Sistem
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Nama Berkas</p>
                            <p className="mt-1 break-all font-mono text-xs font-semibold text-[#262626]">
                                {uploadedFile?.name || '-'}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium text-[#7F8C8D]">Ukuran Berkas</p>
                            <p className="mt-1 font-mono text-xs font-semibold text-[#262626]">
                                {formatFileSizeMB(uploadedFile?.size)}
                            </p>
                        </div>
                    </>
                )}
            </div>
        </div>
    );

    const resetButtonElement = (
        <div className="flex justify-end gap-3">
            <button
                type="button"
                onClick={handleResetClick}
                className="rounded-[8px] border border-[#E5E7EB] bg-white px-6 py-2.5 text-sm font-semibold text-[#262626] shadow-sm transition hover:bg-[#FCEBEC] hover:text-[#8B0F14] active:scale-95"
            >
                Cek Dokumen Lain
            </button>
        </div>
    );

    if (!hasComparison) {
        return (
            <div className="space-y-6">
                {statusCardElement}
                {resetButtonElement}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
                {/* KOLOM KIRI: CARD STATUS HASIL VALIDASI (UKURAN & PROPORSI ASLI) */}
                <div>
                    {statusCardElement}
                </div>

                {/* KOLOM KANAN: CARD RINCIAN PERBANDINGAN UNIT (PANJANG & LEBAR SAMA DENGAN CARD KIRI, SCROLL DI DALAM) */}
                <div className="relative min-h-[420px] lg:min-h-0">
                    <div className="flex max-h-[75vh] flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm lg:absolute lg:inset-0 lg:max-h-none">
                        {/* HEADER CARD TETAP DI ATAS */}
                        <div className="shrink-0 border-b border-[#E5E7EB] bg-white p-6 sm:px-8 sm:pt-8 sm:pb-6">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <h3 className="font-montserrat text-base font-bold text-[#262626]">
                                        Rincian Perbandingan Bagian Dokumen
                                    </h3>
                                    <p className="mt-1 text-xs text-[#7F8C8D]">
                                        Menampilkan bagian teks yang berubah antara dokumen asli (hijau) dan berkas unggahan (merah).
                                    </p>
                                </div>

                                <div className="flex shrink-0 flex-wrap gap-2 text-xs font-semibold">
                                    <span className="whitespace-nowrap rounded-full bg-[#1E8E3E]/10 px-3 py-1 text-[#1E8E3E]">
                                        {comparison.unchanged_count} Utuh
                                    </span>
                                    <span className="whitespace-nowrap rounded-full bg-[#D92020]/10 px-3 py-1 text-[#D92020]">
                                        {comparison.modified_count} Dimodifikasi
                                    </span>
                                    {comparison.removed_count > 0 && (
                                        <span className="whitespace-nowrap rounded-full bg-[#D97706]/10 px-3 py-1 text-[#B45309]">
                                            {comparison.removed_count} Dihapus
                                        </span>
                                    )}
                                    {comparison.added_count > 0 && (
                                        <span className="whitespace-nowrap rounded-full bg-[#1D4ED8]/10 px-3 py-1 text-[#1D4ED8]">
                                            {comparison.added_count} Ditambahkan
                                        </span>
                                    )}
                                </div>
                            </div>

                            {comparison.note && (
                                <div className="mt-4 rounded-[8px] border border-[#E5E7EB] bg-[#F5F5F5] px-4 py-3 text-xs text-[#525252]">
                                    {comparison.note}
                                </div>
                            )}
                        </div>

                        {/* ISI CARD SCROLLABLE */}
                        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-6 sm:px-8 sm:py-6">
                            {Array.isArray(comparison.units) && comparison.units.length > 0 ? (
                                comparison.units.map((unit) => {
                                    const hasDetails =
                                        Boolean(unit.note) ||
                                        (Array.isArray(unit.changes) && unit.changes.length > 0);
                                    const isOpen = expandedUnits[unit.unit_index] ?? unit.status !== 'unchanged';

                                    return (
                                        <div
                                            key={`${unit.unit_index}-${unit.unit_type}`}
                                            className={`overflow-hidden rounded-[10px] border ${
                                                unit.status === 'unchanged'
                                                    ? 'border-[#E5E7EB] bg-white'
                                                    : 'border-[#D92020]/25 bg-white'
                                            }`}
                                        >
                                            {/* Header Halaman / Bagian Dokumen */}
                                            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAFAFA] px-4 py-3">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#FCEBEC] font-mono text-xs font-bold text-[#8B0F14]">
                                                        {unit.unit_index}
                                                    </span>
                                                    <span className="font-montserrat text-sm font-bold text-[#262626]">
                                                        {unit.unit_label}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <span
                                                        className={`rounded-full px-3 py-0.5 text-[11px] font-semibold ${
                                                            unitStatusBadge[unit.status] || 'bg-[#F5F5F5] text-[#525252]'
                                                        }`}
                                                    >
                                                        {unit.status_label}
                                                    </span>

                                                    {hasDetails && (
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleUnit(unit.unit_index)}
                                                            className="text-xs font-semibold text-[#8B0F14] hover:underline"
                                                        >
                                                            {isOpen ? 'Sembunyikan' : 'Lihat Perubahan'}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Isi Rincian Lokasi & Perbandingan Teks */}
                                            {hasDetails && isOpen && (
                                                <div className="space-y-4 border-t border-[#E5E7EB] p-4">
                                                    {unit.note && (
                                                        <p className="rounded-[8px] bg-[#F5F5F5] px-3.5 py-2.5 text-xs text-[#525252]">
                                                            {unit.note}
                                                        </p>
                                                    )}

                                                    {Array.isArray(unit.changes) && unit.changes.length > 0 && (
                                                        <div className="space-y-3">
                                                            {unit.changes.map((change, cIdx) => (
                                                                <div
                                                                    key={cIdx}
                                                                    className="rounded-[8px] border border-[#E5E7EB] bg-[#FCFCFC] p-3.5"
                                                                >
                                                                    {/* Baris Lokasi Spesifik */}
                                                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                                                            <span className="font-bold text-[#262626]">
                                                                                Perubahan #{cIdx + 1}
                                                                            </span>
                                                                            <span className="text-[#7F8C8D]">•</span>
                                                                            <span className="inline-flex items-center gap-1 rounded-md bg-[#FCEBEC] px-2.5 py-0.5 font-semibold text-[#8B0F14]">
                                                                                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                                </svg>
                                                                                {unit.unit_label} — {change.location}
                                                                            </span>
                                                                        </div>

                                                                        <span
                                                                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                                                change.change_type === 'removed'
                                                                                    ? 'bg-[#D97706]/10 text-[#B45309]'
                                                                                    : change.change_type === 'added'
                                                                                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                                                                                    : 'bg-[#D92020]/10 text-[#D92020]'
                                                                            }`}
                                                                        >
                                                                            {change.change_label}
                                                                        </span>
                                                                    </div>

                                                                    {/* Perbandingan Teks Asli (Hijau) vs Berkas Unggahan (Merah) */}
                                                                    <div className="grid grid-cols-1 gap-2.5">
                                                                        {/* Dokumen Asli -> HIJAU */}
                                                                        <div className="rounded-[6px] border border-[#1E8E3E]/30 bg-[#1E8E3E]/[0.04] px-3 py-2.5">
                                                                            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#137333]">
                                                                                Dokumen Asli (Resmi)
                                                                            </p>
                                                                            {Array.isArray(change.before_segments) && change.before_segments.length > 0 ? (
                                                                                <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-[#262626]">
                                                                                    {change.before_segments.map((seg, sIdx) =>
                                                                                        seg.changed ? (
                                                                                            <mark
                                                                                                key={sIdx}
                                                                                                className="mx-0.5 rounded bg-[#1E8E3E]/20 px-1.5 py-0.5 font-bold text-[#137333] underline decoration-[#1E8E3E] decoration-2"
                                                                                            >
                                                                                                {seg.text}
                                                                                            </mark>
                                                                                        ) : (
                                                                                            <span key={sIdx} className="text-[#525252]">{seg.text}</span>
                                                                                        )
                                                                                    )}
                                                                                </p>
                                                                            ) : (
                                                                                <p className="text-xs italic text-[#7F8C8D]">
                                                                                    (Tidak ada pada dokumen asli)
                                                                                </p>
                                                                            )}
                                                                        </div>

                                                                        {/* Berkas yang Diunggah -> MERAH */}
                                                                        <div className="rounded-[6px] border border-[#D92020]/30 bg-[#D92020]/[0.04] px-3 py-2.5">
                                                                            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#991B1B]">
                                                                                Berkas yang Diunggah (Dimodifikasi)
                                                                            </p>
                                                                            {Array.isArray(change.after_segments) && change.after_segments.length > 0 ? (
                                                                                <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-[#262626]">
                                                                                    {change.after_segments.map((seg, sIdx) =>
                                                                                        seg.changed ? (
                                                                                            <mark
                                                                                                key={sIdx}
                                                                                                className="mx-0.5 rounded bg-[#D92020]/20 px-1.5 py-0.5 font-bold text-[#991B1B] underline decoration-[#D92020] decoration-2"
                                                                                            >
                                                                                                {seg.text}
                                                                                            </mark>
                                                                                        ) : (
                                                                                            <span key={sIdx} className="text-[#525252]">{seg.text}</span>
                                                                                        )
                                                                                    )}
                                                                                </p>
                                                                            ) : (
                                                                                <p className="text-xs italic text-[#7F8C8D]">
                                                                                    (Dihapus pada berkas unggahan)
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            ) : (
                                <p className="py-6 text-center text-xs text-[#7F8C8D]">
                                    Tidak ada rincian bagian dokumen yang tersedia.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {resetButtonElement}
        </div>
    );
}