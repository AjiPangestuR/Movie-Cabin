'use client';

import React, { useState, useMemo, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Movie, ExportTemplateId } from '@/types';
import {
  EXPORT_TEMPLATES,
  formatSingleExport,
  formatBatchDossier,
  getExportFilename,
} from '@/lib/content-export';
import { downloadMarkdownFile } from '@/lib/export/markdown';
import { buildPrintableHtml, downloadPdfDocument, openPrintDialog } from '@/lib/export/pdf';
import { copyToClipboard } from '@/lib/clipboard';
import { useToast } from '@/components/Toast';

const emptySubscribe = () => () => {};

export interface ContentExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Jika single film
  movie?: Movie | null;
  // Jika batch multi-film
  movies?: Movie[];
}

export function ContentExportModal({
  isOpen,
  onClose,
  movie,
  movies = [],
}: ContentExportModalProps) {
  const { showToast } = useToast();
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [selectedTemplate, setSelectedTemplate] = useState<ExportTemplateId>('youtube');
  const [topicInput, setTopicInput] = useState('');
  const [includeCrossNotes, setIncludeCrossNotes] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const isBatch = Boolean(movies && movies.length > 0 && !movie);
  const targetMovies = useMemo(
    () => (isBatch && movies ? movies : movie ? [movie] : []),
    [isBatch, movies, movie]
  );

  // Generate output Markdown content dynamically based on selected template / batch parameters
  const markdownOutput = useMemo(() => {
    if (isBatch) {
      return formatBatchDossier({
        movies: targetMovies,
        topic: topicInput,
        includeCrossFilmNotes: includeCrossNotes,
      });
    }

    if (movie) {
      return formatSingleExport(movie, selectedTemplate);
    }

    return '';
  }, [isBatch, targetMovies, movie, selectedTemplate, topicInput, includeCrossNotes]);

  // Generate filename base
  const filenameBase = useMemo(() => {
    if (isBatch) {
      return getExportFilename(targetMovies, undefined, topicInput);
    }
    if (movie) {
      return getExportFilename(movie, selectedTemplate);
    }
    return 'MOCAB-Content-Export';
  }, [isBatch, targetMovies, movie, selectedTemplate, topicInput]);

  // Statistics
  const stats = useMemo(() => {
    const chars = markdownOutput.length;
    const words = markdownOutput.trim() ? markdownOutput.trim().split(/\s+/).length : 0;
    return { chars, words };
  }, [markdownOutput]);

  // Handlers
  const handleCopyMarkdown = async () => {
    const success = await copyToClipboard(markdownOutput);
    if (success) {
      setIsCopied(true);
      showToast('Naskah riset berhasil disalin ke clipboard.');
      setTimeout(() => setIsCopied(false), 2000);
    } else {
      showToast('Gagal menyalin teks.', true);
    }
  };

  const handleDownloadMarkdown = () => {
    const success = downloadMarkdownFile(markdownOutput, filenameBase);
    if (success) {
      showToast(`File ${filenameBase}.md berhasil diunduh.`);
    } else {
      showToast('Gagal mengunduh file Markdown.', true);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setIsExportingPdf(true);
      showToast('Menyiapkan dokumen PDF A4...');

      const printableHtml = buildPrintableHtml({
        title: isBatch
          ? (topicInput ? `Dossier: ${topicInput}` : 'Kompilasi Riset Sinema MOCAB')
          : (movie ? `Riset Konten: ${movie.title}` : 'MOCAB Export'),
        subtitle: isBatch
          ? `${targetMovies.length} Film Terpilih — Kompilasi Riset Sinema Beruang Sastra`
          : undefined,
        markdownContent: markdownOutput,
        isBatch,
      });

      const success = await downloadPdfDocument({
        htmlContent: printableHtml,
        filenameBase,
      });

      if (success) {
        showToast(`Dokumen PDF ${filenameBase}.pdf berhasil dibuat.`);
      } else {
        showToast('Gagal membuat dokumen PDF. Coba gunakan tombol Cetak.', true);
      }
    } catch (err) {
      console.error(err);
      showToast('Terjadi kesalahan saat memproses PDF.', true);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleOpenPrint = () => {
    const printableHtml = buildPrintableHtml({
      title: isBatch
        ? (topicInput ? `Dossier: ${topicInput}` : 'Kompilasi Riset Sinema MOCAB')
        : (movie ? `Riset Konten: ${movie.title}` : 'MOCAB Export'),
      subtitle: isBatch
        ? `${targetMovies.length} Film Terpilih — Kompilasi Riset Sinema Beruang Sastra`
        : undefined,
      markdownContent: markdownOutput,
      isBatch,
    });

    openPrintDialog(printableHtml);
  };

  if (!isOpen || !isMounted || typeof document === 'undefined') {
    return null;
  }

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modal Ekspor Riset Konten Sinema"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-surface border border-line rounded-2xl shadow-2xl shadow-black overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* ─────────────────────────────────────────────────────────────
            MODAL HEADER (Editorial Cinema Dossier)
           ───────────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-line/60 bg-surface-elevated/70">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-neon-magenta animate-pulse" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-pixel text-primary-bright uppercase tracking-wider">
                  {isBatch ? 'BATCH RESEARCH DOSSIER' : 'CONTENT EXPORT ENGINE'}
                </span>
                <span className="text-muted/40">•</span>
                <span className="text-[10px] font-pixel text-muted uppercase">
                  {isBatch ? `${targetMovies.length} FILM TERPILIH` : movie?.title}
                </span>
              </div>
              <h2 className="font-serif font-bold text-lg sm:text-xl text-text leading-tight">
                {isBatch ? 'Ekspor Kompilasi Riset Film' : 'Ekspor Bahan Konten Riset'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-text hover:bg-surface-elevated transition-colors cursor-pointer"
            aria-label="Tutup jendela ekspor"
          >
            <span className="text-lg font-bold">×</span>
          </button>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            MODAL BODY (Controls & Live Preview)
           ───────────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Controls: Template Selector (Single) OR Topic Input (Batch) */}
          {!isBatch ? (
            <div className="space-y-2">
              <label className="text-xs font-pixel uppercase tracking-wider text-muted block">
                PILIH TEMPLATE FORMAT KONTEN
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {EXPORT_TEMPLATES.map((tmpl) => {
                  const isActive = selectedTemplate === tmpl.id;
                  return (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => setSelectedTemplate(tmpl.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[72px] select-none ${
                        isActive
                          ? 'bg-neon-magenta/15 border-neon-magenta/60 text-neon-magenta shadow-xs shadow-neon-magenta/10 font-semibold'
                          : 'bg-surface-elevated/60 border-line text-muted hover:border-line-subtle hover:text-text'
                      }`}
                    >
                      <span className="text-xs font-serif font-bold block line-clamp-1">
                        {tmpl.shortLabel}
                      </span>
                      <span className="text-[10px] font-mono text-muted/80 block line-clamp-1 mt-1">
                        {tmpl.targetPlatform}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3 bg-surface-elevated/40 p-3.5 sm:p-4 rounded-xl border border-line/60">
              <div>
                <label htmlFor="dossier-topic-input" className="text-xs font-pixel uppercase tracking-wider text-muted block mb-1">
                  TOPIK RISET / JUDUL KOMPILASI (OPSIONAL)
                </label>
                <input
                  id="dossier-topic-input"
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="Misal: Eksplorasi Duka dan Alienasi Urban dalam Sinema 70-an"
                  className="w-full px-3.5 py-2 rounded-xl bg-surface border border-line text-xs sm:text-sm text-text placeholder:text-muted/50 focus:outline-hidden focus:border-primary/60 transition-colors"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-text-subtle pt-1 select-none">
                <input
                  type="checkbox"
                  checked={includeCrossNotes}
                  onChange={(e) => setIncludeCrossNotes(e.target.checked)}
                  className="rounded border-line text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                />
                <span>Sertakan lembar catatan terbuka sintesis lintas-karya (*Cross-Film Observations*)</span>
              </label>
            </div>
          )}

          {/* Live Preview Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted font-mono">
              <span className="font-pixel uppercase text-[10px] text-primary-bright">
                PRATINJAU DOKUMEN HASIL
              </span>
              <span>
                {stats.words} kata • {stats.chars} karakter
              </span>
            </div>

            <div className="relative rounded-xl border border-line bg-black/40 p-4 font-mono text-xs text-text-subtle leading-relaxed whitespace-pre-wrap max-h-72 sm:max-h-96 overflow-y-auto selection:bg-primary/30">
              {markdownOutput}
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            MODAL FOOTER (Action Buttons)
           ───────────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-t border-line/60 bg-surface-elevated/50 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                isCopied
                  ? 'bg-ok/20 border-ok text-ok font-semibold'
                  : 'bg-surface border-line text-text hover:bg-surface-elevated'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>{isCopied ? 'Tersalin!' : 'Salin Markdown'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenPrint}
              className="px-3.5 py-2 rounded-xl border border-line bg-surface text-text hover:bg-surface-elevated text-xs font-medium transition-all cursor-pointer hidden sm:inline-flex items-center gap-1.5 active:scale-95"
              title="Cetak atau simpan via print dialog browser"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" aria-hidden="true">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>Cetak / Cetak PDF</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="px-3.5 py-2 rounded-xl border border-primary/40 bg-primary/10 text-primary-bright hover:bg-primary/20 text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Unduh .MD</span>
            </button>

            <button
              type="button"
              disabled={isExportingPdf}
              onClick={handleDownloadPdf}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-neon-magenta text-white text-xs font-semibold shadow-md shadow-primary/20 hover:opacity-95 transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
            >
              {isExportingPdf ? (
                <>
                  <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                  <span>Unduh PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
