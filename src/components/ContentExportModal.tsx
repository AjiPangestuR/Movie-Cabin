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
import { buildPrintableHtml, downloadPdfDocument } from '@/lib/export/pdf';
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

/**
 * Helper untuk merender inline markdown (**bold**, *italic*, `code`)
 * secara aman tanpa dangerouslySetInnerHTML.
 */
function renderInlineContent(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="text-text font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={i} className="italic text-text-subtle">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-surface border border-line text-[11px] font-mono text-primary-bright"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

/**
 * Komponen Document Preview asli (native) yang memformat sintaks Markdown
 * menjadi tampilan editorial yang bersih tanpa simbol mentah.
 */
function RenderedDocumentPreview({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => {
    return markdown
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter(Boolean);
  }, [markdown]);

  return (
    <div className="rounded-xl border border-line bg-surface-elevated/40 p-4 sm:p-6 h-full overflow-y-auto space-y-3 font-sans selection:bg-primary/30 text-xs sm:text-sm">
      {blocks.map((block, idx) => {
        // Divider
        if (block === '---') {
          return <hr key={idx} className="border-line my-4 border-dashed" />;
        }

        // H1 Heading
        if (block.startsWith('# ')) {
          return (
            <h1
              key={idx}
              className="font-serif font-bold text-lg sm:text-xl text-text border-b border-line pb-2 mb-3 tracking-tight"
            >
              {block.slice(2)}
            </h1>
          );
        }

        // H2 Heading
        if (block.startsWith('## ')) {
          const lines = block.split('\n');
          const title = lines[0].slice(3).trim();
          const rest = lines.slice(1).join('\n').trim();
          return (
            <div key={idx}>
              <h2 className="font-serif font-bold text-sm sm:text-base text-primary-bright mt-4 mb-2 tracking-tight">
                {title}
              </h2>
              {rest && (
                <p className="text-xs sm:text-sm text-text-subtle leading-relaxed mb-2">
                  {renderInlineContent(rest)}
                </p>
              )}
            </div>
          );
        }

        // H3 Heading
        if (block.startsWith('### ')) {
          const lines = block.split('\n');
          const title = lines[0].slice(4).trim();
          const rest = lines.slice(1).join('\n').trim();
          return (
            <div key={idx}>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-muted mt-3 mb-1.5">
                {title}
              </h3>
              {rest && (
                <p className="text-xs sm:text-sm text-text-subtle leading-relaxed mb-2">
                  {renderInlineContent(rest)}
                </p>
              )}
            </div>
          );
        }

        // Blockquote
        if (block.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="border-l-3 border-neon-magenta/80 bg-surface-elevated px-4 py-2.5 my-3 rounded-r-xl text-xs sm:text-sm italic text-text shadow-xs"
            >
              {renderInlineContent(block.slice(2).replace(/^"+|"+$/g, ''))}
            </blockquote>
          );
        }

        // Unordered List
        const lines = block.split('\n').map((l) => l.trim());
        if (lines.length > 0 && lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={idx} className="list-disc list-inside space-y-1.5 my-2.5 text-xs sm:text-sm text-text-subtle">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="leading-relaxed">
                  {renderInlineContent(line.slice(2))}
                </li>
              ))}
            </ul>
          );
        }

        // Regular Paragraph
        return (
          <p key={idx} className="text-xs sm:text-sm text-text-subtle leading-relaxed mb-2.5">
            {renderInlineContent(block)}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Template Icon helper
 */
function getTemplateIcon(id: ExportTemplateId) {
  switch (id) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case 'reels':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none stroke-[2]" aria-hidden="true">
          <rect x="5" y="2" width="14" height="20" rx="3" ry="3" />
          <line x1="12" y1="18" x2="12" y2="18.01" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M9 8h6M9 12h3" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none stroke-[2]" aria-hidden="true">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case 'letterboxd':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none stroke-[2]" aria-hidden="true">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      );
    case 'generic':
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none stroke-[2]" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <line x1="10" y1="9" x2="8" y2="9" />
        </svg>
      );
  }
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
  const [previewMode, setPreviewMode] = useState<'document' | 'source'>('document');
  const [topicInput, setTopicInput] = useState('');
  const [includeCrossNotes, setIncludeCrossNotes] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);

  // Body Scroll Lock saat modal terbuka
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  // Keyboard navigation: Escape key dan Focus Trap
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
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

  if (!isOpen || !isMounted || typeof document === 'undefined') {
    return null;
  }

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modal Ekspor Riset Konten Sinema"
      className="fixed inset-0 z-[100] isolate flex items-center justify-center p-3 sm:p-5 bg-black/90 backdrop-blur-md pointer-events-auto animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="w-full max-w-5xl h-[92vh] flex flex-col bg-surface border border-line-subtle rounded-2xl shadow-2xl shadow-black overflow-hidden animate-in zoom-in-95 duration-150 relative z-10 opacity-100"
      >
        {/* ─────────────────────────────────────────────────────────────
            MODAL HEADER (Editorial Cinema Dossier)
           ───────────────────────────────────────────────────────────── */}
        <div className="flex-none flex items-center justify-between px-5 sm:px-6 py-2.5 sm:py-3 border-b border-line bg-surface-elevated">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-neon-magenta animate-pulse shadow-xs shadow-neon-magenta" />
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
              <h2 className="font-serif font-bold text-base sm:text-lg text-text leading-tight">
                {isBatch ? 'Ekspor Kompilasi Riset Film' : 'Ekspor Bahan Konten Riset'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
            aria-label="Tutup jendela ekspor"
          >
            <span className="text-lg font-bold">×</span>
          </button>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            MODAL BODY (Controls & Dominant Live Preview)
           ───────────────────────────────────────────────────────────── */}
        <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-5 gap-3 bg-surface overflow-hidden">
          {/* Controls: Template Selector (Single) OR Topic Input (Batch) */}
          {!isBatch ? (
            <div className="flex-none space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-pixel uppercase tracking-wider text-muted block">
                  PILIH BLUEPRINT TEMPLATE KONTEN
                </label>
                <span className="text-[10px] font-mono text-primary-bright">
                  5 Opsi Tersedia
                </span>
              </div>

              {/* Compact Interactive Template Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {EXPORT_TEMPLATES.map((tmpl) => {
                  const isActive = selectedTemplate === tmpl.id;
                  return (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => setSelectedTemplate(tmpl.id)}
                      className={`p-2 sm:p-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[64px] sm:min-h-[68px] select-none focus-visible:ring-2 focus-visible:ring-primary-bright focus-visible:outline-hidden active:scale-[0.98] ${
                        isActive
                          ? 'bg-surface-elevated border-primary-bright ring-1 ring-primary-bright/60 shadow-md shadow-primary/20 text-text'
                          : 'bg-surface-elevated/70 border-line text-text-subtle hover:border-line-subtle hover:bg-surface-hover hover:text-text'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <div
                          className={`p-1 rounded-md ${
                            isActive
                              ? 'bg-primary/20 text-primary-bright'
                              : 'bg-surface text-muted'
                          }`}
                        >
                          {getTemplateIcon(tmpl.id)}
                        </div>
                        {isActive ? (
                          <span className="w-3.5 h-3.5 rounded-full bg-primary flex items-center justify-center text-white text-[9px] font-bold shadow-xs">
                            ✓
                          </span>
                        ) : (
                          <span className="text-[9px] font-pixel text-muted/60 uppercase">
                            {tmpl.shortLabel}
                          </span>
                        )}
                      </div>
                      <div>
                        <span
                          className={`text-xs font-serif font-bold block leading-tight truncate ${
                            isActive ? 'text-text' : 'text-text/90'
                          }`}
                        >
                          {tmpl.shortLabel}
                        </span>
                        <span className="text-[9px] font-mono text-primary-bright/80 block truncate">
                          {tmpl.targetPlatform}
                        </span>
                        <p className="text-[10px] text-muted leading-tight line-clamp-1 mt-0.5 font-sans">
                          {tmpl.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-none space-y-2 bg-surface-elevated/70 p-3 rounded-xl border border-line">
              <div>
                <label
                  htmlFor="dossier-topic-input"
                  className="text-[11px] font-pixel uppercase tracking-wider text-muted block mb-1"
                >
                  TOPIK RISET / JUDUL KOMPILASI (OPSIONAL)
                </label>
                <input
                  id="dossier-topic-input"
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="Misal: Eksplorasi Duka dan Alienasi Urban dalam Sinema 70-an"
                  className="w-full px-3 py-1.5 rounded-xl bg-surface border border-line text-xs sm:text-sm text-text placeholder:text-muted/50 focus:outline-hidden focus:border-primary-bright transition-colors"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-text-subtle pt-0.5 select-none">
                <input
                  type="checkbox"
                  checked={includeCrossNotes}
                  onChange={(e) => setIncludeCrossNotes(e.target.checked)}
                  className="rounded border-line text-primary focus:ring-primary w-3.5 h-3.5 cursor-pointer"
                />
                <span>
                  Sertakan lembar catatan sintesis lintas-karya (
                  <em className="text-primary-bright">Cross-Film Observations</em>)
                </span>
              </label>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              LIVE PREVIEW TOOLBAR & COUNTER
             ───────────────────────────────────────────────────────────── */}
          <div className="flex-none flex flex-wrap items-center justify-between gap-2 py-0.5">
            {/* Preview Mode Toggle: Document Preview vs Markdown Source */}
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-elevated border border-line">
              <button
                type="button"
                onClick={() => setPreviewMode('document')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  previewMode === 'document'
                    ? 'bg-primary text-white font-semibold shadow-xs'
                    : 'text-muted hover:text-text'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
                <span>Preview Dokumen</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewMode('source')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  previewMode === 'source'
                    ? 'bg-primary text-white font-semibold shadow-xs'
                    : 'text-muted hover:text-text'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]"
                  aria-hidden="true"
                >
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
                <span>Markdown Source</span>
              </button>
            </div>

            {/* Statistics Counter */}
            <div className="text-xs text-muted font-mono">
              {stats.words} kata • {stats.chars} karakter
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              DOMINANT PREVIEW CONTENT AREA (flex-1 min-h-0)
             ───────────────────────────────────────────────────────────── */}
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            {previewMode === 'document' ? (
              <RenderedDocumentPreview markdown={markdownOutput} />
            ) : (
              <pre className="rounded-xl border border-line bg-black/50 p-4 font-mono text-xs text-text-subtle leading-relaxed whitespace-pre-wrap h-full overflow-y-auto selection:bg-primary/30 select-all font-normal">
                <code>{markdownOutput}</code>
              </pre>
            )}
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            MODAL FOOTER (Compact Action Buttons, Primary Download PDF)
           ───────────────────────────────────────────────────────────── */}
        <div className="flex-none flex flex-wrap items-center justify-between gap-2.5 px-5 sm:px-6 py-2.5 sm:py-3 border-t border-line bg-surface-elevated text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                isCopied
                  ? 'bg-ok/20 border-ok text-ok font-semibold'
                  : 'bg-surface border-line text-text hover:bg-surface-hover'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>{isCopied ? 'Tersalin!' : 'Salin Markdown'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border border-primary/40 bg-primary/10 text-primary-bright hover:bg-primary/20 text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95"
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
              className="px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-primary to-neon-magenta text-white text-xs font-semibold shadow-md shadow-primary/20 hover:opacity-95 transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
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
