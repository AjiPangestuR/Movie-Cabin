'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Movie } from '@/types';
import { PosterCover } from '@/components/PosterCover';
import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/Badge';
import { FilmStripDivider } from '@/components/FilmStripDivider';
import { CopyButton } from '@/components/CopyButton';
import { ContentExportModal } from '@/components/ContentExportModal';
import { formatContentResearchText } from '@/lib/clipboard';

interface ArchiveViewProps {
  initialMovies?: Movie[];
}

export type ArchiveSortOption =
  | 'note_newest'
  | 'note_oldest'
  | 'potential_desc'
  | 'title_asc'
  | 'title_desc';

const INDONESIAN_ENGLISH_STOPWORDS = new Set([
  'yang', 'dari', 'pada', 'dengan', 'untuk', 'dalam', 'akan', 'bisa', 'karena',
  'atau', 'adalah', 'sebagai', 'tentang', 'oleh', 'kepada', 'juga', 'saat',
  'ketika', 'lebih', 'sudah', 'antara', 'tanpa', 'film', 'cerita', 'kisah',
  'karakter', 'sangat', 'secara', 'menjadi', 'tidak', 'bukan', 'hanya', 'satu',
  'banyak', 'sebuah', 'setiap', 'mana', 'mana-mana', 'siapa', 'apa', 'kenapa',
  'this', 'that', 'with', 'from', 'about', 'into', 'over', 'after', 'before',
  'between', 'through', 'under', 'their', 'there', 'they', 'what', 'which',
]);

export function ArchiveView({ initialMovies = [] }: ArchiveViewProps) {
  const [movies] = useState<Movie[]>(initialMovies);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ArchiveSortOption>('note_newest');

  // Discovery Filter State (Workstream C)
  const [selectedDiscoveryKeyword, setSelectedDiscoveryKeyword] = useState<string | null>(null);

  // Batch Selection State (Workstream B)
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedMovieIds, setSelectedMovieIds] = useState<Set<string>>(new Set());

  // Export Modal State (Phase 19 & 19.2: ID-based reactive data binding)
  const [exportModal, setExportModal] = useState<{
    isOpen: boolean;
    movieId: string | null;
    movieIds: string[];
  }>({
    isOpen: false,
    movieId: null,
    movieIds: [],
  });

  // Filter movies that are watched AND have creative research logs
  const archivedMovies = useMemo(() => {
    return movies.filter((m) => m.done && m.log);
  }, [movies]);

  // Dynamically resolve active export target movie(s) from current movies collection
  const currentExportMovie = useMemo(() => {
    if (!exportModal.movieId) return null;
    return movies.find((m) => m.id === exportModal.movieId) || null;
  }, [movies, exportModal.movieId]);

  const currentExportMovies = useMemo(() => {
    if (!exportModal.movieIds || exportModal.movieIds.length === 0) return [];
    const idSet = new Set(exportModal.movieIds);
    return movies.filter((m) => idSet.has(m.id));
  }, [movies, exportModal.movieIds]);

  // Extract frequently occurring theme & mood discovery keywords (Workstream C)
  const discoveryKeywords = useMemo(() => {
    if (archivedMovies.length === 0) return [];

    const frequencyMap = new Map<string, number>();

    // 1. Count mood tags directly
    archivedMovies.forEach((m) => {
      if (m.moods && Array.isArray(m.moods)) {
        m.moods.forEach((mood) => {
          const cleanMood = mood.trim();
          if (cleanMood) {
            frequencyMap.set(cleanMood, (frequencyMap.get(cleanMood) || 0) + 1);
          }
        });
      }

      // 2. Extract meaningful keywords from central theme and angle
      const themeText = `${m.log?.theme || ''} ${m.log?.angle || ''}`;
      const words = themeText
        .toLowerCase()
        .replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF\s-]/gi, ' ')
        .split(/\s+/);

      const uniqueWordsInMovie = new Set<string>();
      words.forEach((w) => {
        const cleanWord = w.trim();
        if (
          cleanWord.length >= 4 &&
          !INDONESIAN_ENGLISH_STOPWORDS.has(cleanWord) &&
          !/^\d+$/.test(cleanWord)
        ) {
          uniqueWordsInMovie.add(cleanWord.charAt(0).toUpperCase() + cleanWord.slice(1));
        }
      });

      uniqueWordsInMovie.forEach((word) => {
        frequencyMap.set(word, (frequencyMap.get(word) || 0) + 1);
      });
    });

    // Sort by frequency descending and return top keywords
    return Array.from(frequencyMap.entries())
      .filter(([, count]) => count >= 1)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([keyword, count]) => ({ keyword, count }));
  }, [archivedMovies]);

  // Search, Discovery, and Sorting applied
  const processedMovies = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const activeKeyword = selectedDiscoveryKeyword ? selectedDiscoveryKeyword.toLowerCase() : null;

    // 1. Search & Discovery Filtering
    const filtered = archivedMovies.filter((movie) => {
      // Discovery Keyword Match (if active)
      if (activeKeyword) {
        const hasMood = movie.moods?.some((m) => m.toLowerCase().includes(activeKeyword));
        const hasTheme = movie.log?.theme?.toLowerCase().includes(activeKeyword);
        const hasAngle = movie.log?.angle?.toLowerCase().includes(activeKeyword);
        const hasNotes = movie.log?.notes?.toLowerCase().includes(activeKeyword);
        if (!hasMood && !hasTheme && !hasAngle && !hasNotes) {
          return false;
        }
      }

      // Text Query Match
      if (!query) return true;

      if (movie.title.toLowerCase().includes(query)) return true;
      if (movie.originalTitle && movie.originalTitle.toLowerCase().includes(query)) return true;
      if (movie.year && String(movie.year).includes(query)) return true;
      if (movie.moods && movie.moods.some((m) => m.toLowerCase().includes(query))) return true;

      const log = movie.log;
      if (!log) return false;

      if (log.angle && log.angle.toLowerCase().includes(query)) return true;
      if (log.theme && log.theme.toLowerCase().includes(query)) return true;
      if (log.scene && log.scene.toLowerCase().includes(query)) return true;
      if (log.notes && log.notes.toLowerCase().includes(query)) return true;

      return false;
    });

    // 2. Sorting
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'note_newest': {
          const timeA = a.log?.createdAt ? new Date(a.log.createdAt).getTime() : 0;
          const timeB = b.log?.createdAt ? new Date(b.log.createdAt).getTime() : 0;
          if (timeB !== timeA) {
            return timeB - timeA;
          }
          const potDiff = (b.log?.contentPotential || 0) - (a.log?.contentPotential || 0);
          if (potDiff !== 0) {
            return potDiff;
          }
          return a.title.localeCompare(b.title, 'id-ID');
        }

        case 'note_oldest': {
          const timeA = a.log?.createdAt ? new Date(a.log.createdAt).getTime() : 0;
          const timeB = b.log?.createdAt ? new Date(b.log.createdAt).getTime() : 0;
          if (timeA !== timeB) {
            return timeA - timeB;
          }
          const potDiff = (a.log?.contentPotential || 0) - (b.log?.contentPotential || 0);
          if (potDiff !== 0) {
            return potDiff;
          }
          return a.title.localeCompare(b.title, 'id-ID');
        }

        case 'potential_desc':
          return (b.log?.contentPotential || 0) - (a.log?.contentPotential || 0);

        case 'title_asc':
          return a.title.localeCompare(b.title, 'id-ID');

        case 'title_desc':
          return b.title.localeCompare(a.title, 'id-ID');

        default:
          return 0;
      }
    });
  }, [archivedMovies, searchQuery, selectedDiscoveryKeyword, sortBy]);

  // Selected movies for batch export
  const selectedMoviesList = useMemo(() => {
    return archivedMovies.filter((m) => selectedMovieIds.has(m.id));
  }, [archivedMovies, selectedMovieIds]);

  // Selection handlers
  const handleToggleSelect = (movieId: string) => {
    setSelectedMovieIds((prev) => {
      const next = new Set(prev);
      if (next.has(movieId)) {
        next.delete(movieId);
      } else {
        next.add(movieId);
      }
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    setSelectedMovieIds(new Set(processedMovies.map((m) => m.id)));
  };

  const handleClearSelection = () => {
    setSelectedMovieIds(new Set());
  };

  const handleOpenSingleExport = (movie: Movie) => {
    setExportModal({
      isOpen: true,
      movieId: movie.id,
      movieIds: [],
    });
  };

  const handleOpenBatchExport = () => {
    if (selectedMoviesList.length === 0) return;
    setExportModal({
      isOpen: true,
      movieId: null,
      movieIds: selectedMoviesList.map((m) => m.id),
    });
  };

  return (
    <div className="space-y-8 sm:space-y-10 pb-16">
      {/* ─────────────────────────────────────────────────────────────
          EDITORIAL ARCHIVE HEADER (Writer's Room Dossier)
         ───────────────────────────────────────────────────────────── */}
      <section className="border-b border-line/60 pb-6 sm:pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            {/* OSD Status Bar */}
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <Badge variant="analysis" size="xs">
                DOSSIER ARCHIVE
              </Badge>
              <span className="text-[10px] font-pixel text-muted tracking-wider uppercase">
                THE WRITER&apos;S ROOM
              </span>
              <span className="text-[10px] font-pixel text-muted/60 tracking-wider ml-auto hidden sm:inline" aria-hidden="true">
                BERUANG SASTRA // RESEARCH LOG
              </span>
            </div>

            <h1 className="font-serif font-bold text-3xl sm:text-4xl text-text tracking-tight">
              Arsip Creator
            </h1>
            <p className="text-muted text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
              Koleksi film yang telah selesai ditonton, diprioritaskan berdasarkan potensi konten tertinggi
              untuk bahan video essay, ulasan mendalam, dan riset naratif Beruang Sastra.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            {archivedMovies.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIsSelectionMode((prev) => !prev);
                  if (isSelectionMode) {
                    handleClearSelection();
                  }
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer flex items-center gap-2 select-none active:scale-95 ${
                  isSelectionMode
                    ? 'bg-primary/20 border-primary text-primary-bright font-semibold shadow-xs'
                    : 'bg-surface/80 border-line text-muted hover:border-line-subtle hover:text-text'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" aria-hidden="true">
                  <polyline points="9 11 12 14 22 4" />
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
                <span>{isSelectionMode ? 'Batal Pilih' : 'Mode Pilih Batch'}</span>
              </button>
            )}

            {archivedMovies.length > 0 && (
              <div className="bg-surface/80 px-3.5 py-2 rounded-xl border border-line shadow-xs flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-neon-magenta animate-pulse" />
                <span className="font-pixel text-[11px] text-text font-bold">
                  {archivedMovies.length} ARSIP TERSIMPAN
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Film Strip Divider */}
      <FilmStripDivider label="RESEARCH LOGS // HIGH POTENTIAL" />

      {/* ─────────────────────────────────────────────────────────────
          SEARCH & SORT CONTROLS BAR (Workstream A & B)
         ───────────────────────────────────────────────────────────── */}
      {archivedMovies.length > 0 && (
        <section aria-label="Pencarian dan Pengurutan Arsip" className="space-y-3">
          <div className="bg-surface/60 border border-line p-3 sm:p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-xs">
            {/* Search Input Bar */}
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted">
                <svg viewBox="0 0 20 20" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul, angle, tema, adegan, mood, tahun..."
                className="w-full pl-10 pr-9 py-2 rounded-xl bg-surface-elevated border border-line text-text placeholder:text-muted/60 text-xs sm:text-sm focus:outline-hidden focus:border-primary/60 transition-colors"
                aria-label="Cari arsip riset"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted hover:text-text cursor-pointer"
                  aria-label="Hapus kata kunci pencarian"
                  title="Hapus pencarian"
                >
                  <span className="text-sm font-bold">×</span>
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 flex-none">
              <label htmlFor="archive-sort-select" className="text-xs font-mono text-muted flex-none">
                Urutkan:
              </label>
              <select
                id="archive-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ArchiveSortOption)}
                className="px-3 py-2 rounded-xl bg-surface-elevated border border-line text-text text-xs sm:text-sm font-medium focus:outline-hidden focus:border-primary/60 transition-colors cursor-pointer"
                aria-label="Urutkan arsip riset"
              >
                <option value="note_newest">Tanggal Catatan (Terbaru)</option>
                <option value="note_oldest">Tanggal Catatan (Terlama)</option>
                <option value="potential_desc">Potensi Konten Tertinggi</option>
                <option value="title_asc">Judul Film (A - Z)</option>
                <option value="title_desc">Judul Film (Z - A)</option>
              </select>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              KEYWORD & THEME DISCOVERY CHIPS (Workstream C)
             ───────────────────────────────────────────────────────────── */}
          {discoveryKeywords.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto py-1 px-1 [scrollbar-width:none] text-xs">
              <span className="font-pixel text-[9px] uppercase tracking-wider text-muted flex-none">
                EKSPLORASI TOPIK:
              </span>
              {discoveryKeywords.map(({ keyword, count }) => {
                const isSelected = selectedDiscoveryKeyword === keyword;
                return (
                  <button
                    key={keyword}
                    type="button"
                    onClick={() =>
                      setSelectedDiscoveryKeyword((prev) => (prev === keyword ? null : keyword))
                    }
                    className={`flex-none px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-all duration-150 cursor-pointer select-none active:scale-95 ${
                      isSelected
                        ? 'bg-neon-magenta/20 border-neon-magenta/50 text-neon-magenta font-semibold shadow-xs'
                        : 'bg-surface border-line text-muted hover:border-line-subtle hover:text-text'
                    }`}
                  >
                    <span>#{keyword}</span>
                    <span className="text-[9px] opacity-70 ml-1">({count})</span>
                  </button>
                );
              })}

              {selectedDiscoveryKeyword && (
                <button
                  type="button"
                  onClick={() => setSelectedDiscoveryKeyword(null)}
                  className="flex-none text-[11px] font-mono text-neon-magenta hover:underline ml-1 cursor-pointer"
                >
                  Reset Topik ×
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STICKY BATCH SELECTION DOCK (Workstream B)
         ───────────────────────────────────────────────────────────── */}
      {isSelectionMode && (
        <aside
          aria-label="Bilah Aksi Pemilihan Batch Dossier"
          className="sticky top-4 z-40 bg-surface-elevated/95 border border-primary/50 p-3 sm:p-4 rounded-2xl shadow-xl shadow-black/40 backdrop-blur-md animate-in slide-in-from-top-2 duration-150"
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-primary-bright animate-pulse" />
              <span className="font-pixel text-xs text-text font-bold">
                {selectedMovieIds.size} DARI {processedMovies.length} FILM TERPILIH
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="px-3 py-1.5 rounded-xl border border-line bg-surface text-xs text-text hover:bg-surface-elevated transition-colors cursor-pointer"
              >
                Pilih Semua ({processedMovies.length})
              </button>

              {selectedMovieIds.size > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="px-3 py-1.5 rounded-xl border border-line bg-surface text-xs text-muted hover:text-text hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  Batal Pilihan
                </button>
              )}

              <button
                type="button"
                disabled={selectedMovieIds.size === 0}
                onClick={handleOpenBatchExport}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-primary to-neon-magenta text-white text-xs font-semibold shadow-md shadow-primary/25 hover:opacity-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Ekspor Dossier ({selectedMovieIds.size})
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* ─────────────────────────────────────────────────────────────
          ARCHIVE DOSSIERS LIST (Editorial Research Catalog)
         ───────────────────────────────────────────────────────────── */}
      <section aria-label="Daftar Arsip Riset Film">
        {archivedMovies.length === 0 ? (
          <EmptyState
            title="Belum ada catatan di Writer's Room."
            description="Setelah menonton film, catat rating, angle konten, dan adegan yang membekas untuk membangun arsip riset lu."
            actionText="Jelajahi Movie Bank"
            actionHref="/bank"
            primaryAction
          />
        ) : processedMovies.length === 0 ? (
          <div className="card p-8 sm:p-10 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-surface-elevated flex items-center justify-center text-muted">
              <svg viewBox="0 0 20 20" className="w-6 h-6 fill-current" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-lg sm:text-xl text-text">
                Tidak ada arsip yang cocok
              </h3>
              <p className="text-muted text-xs sm:text-sm max-w-md mx-auto">
                Tidak ditemukan catatan riset dengan kata kunci &ldquo;{searchQuery}&rdquo;.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDiscoveryKeyword(null);
                }}
                className="px-4 py-2 rounded-xl bg-surface-elevated border border-line text-xs font-medium text-text hover:bg-surface hover:border-primary/40 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Reset Pencarian</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {processedMovies.map((movie, index) => {
              const archiveCode = `DOSSIER #0${index + 1}`;
              const isSelected = selectedMovieIds.has(movie.id);

              return (
                <article
                  key={movie.id}
                  onClick={isSelectionMode ? () => handleToggleSelect(movie.id) : undefined}
                  className={`card p-5 sm:p-7 flex flex-col md:flex-row gap-6 items-start transition-all duration-200 ${
                    isSelectionMode ? 'cursor-pointer' : ''
                  } ${
                    isSelected
                      ? 'border-primary/80 bg-surface-elevated/90 ring-1 ring-primary/40 shadow-lg shadow-primary/10'
                      : 'hover:border-primary/40'
                  }`}
                >
                  {/* Poster Thumbnail Showcase */}
                  <div className="w-28 sm:w-36 flex-none self-start relative">
                    <Link
                      href={`/bank/${movie.id}`}
                      onClick={(e) => {
                        if (isSelectionMode) {
                          e.preventDefault();
                          handleToggleSelect(movie.id);
                        }
                      }}
                      className="block rounded-xl overflow-hidden shadow-lg group/cover focus-visible:outline-2 focus-visible:outline-primary"
                      aria-label={`Buka detail film ${movie.title}`}
                    >
                      <PosterCover
                        title={movie.title}
                        identifier={movie.tmdbId || movie.id}
                        done={movie.done}
                        year={movie.year}
                        posterUrl={movie.posterUrl}
                        className="w-full transition-transform duration-300 group-hover/cover:scale-[1.02]"
                      />
                    </Link>
                  </div>

                  {/* Research Dossier Content */}
                  <div className="flex-1 min-w-0 space-y-4 w-full">
                    {/* Header Row: Dossier Code, Title & Ratings & Checkbox */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-[10px] font-pixel text-primary-bright mb-1">
                          {isSelectionMode && (
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                isSelected
                                  ? 'bg-primary border-primary text-white'
                                  : 'border-line bg-surface text-transparent'
                              }`}
                            >
                              ✓
                            </span>
                          )}
                          <span>{archiveCode}</span>
                          <span>•</span>
                          <span>{movie.year || 'N/A'}</span>
                          {movie.runtime && (
                            <>
                              <span>•</span>
                              <span>{movie.runtime}m</span>
                            </>
                          )}
                        </div>

                        <Link
                          href={`/bank/${movie.id}`}
                          onClick={(e) => {
                            if (isSelectionMode) {
                              e.preventDefault();
                              handleToggleSelect(movie.id);
                            }
                          }}
                          className="font-serif font-bold text-xl sm:text-2xl text-text hover:text-primary-bright transition-colors leading-tight inline-block"
                        >
                          {movie.title}
                        </Link>

                        {/* Mood Tags */}
                        {movie.moods && movie.moods.length > 0 && (
                          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                            {movie.moods.map((mood) => (
                              <span
                                key={mood}
                                className="text-[10px] font-pixel px-2 py-0.5 rounded-md bg-surface-elevated text-lavender border border-line/60"
                              >
                                #{mood}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Score Badges */}
                      <div className="flex items-center gap-2 self-start flex-none">
                        <div className="bg-surface-elevated border border-line px-3 py-1.5 rounded-xl text-xs font-mono text-muted">
                          Rating <strong className="text-text font-bold">{movie.log?.rating}</strong>/10
                        </div>
                        <div className="bg-neon-magenta/15 border border-neon-magenta/35 px-3 py-1.5 rounded-xl text-xs font-mono text-neon-magenta font-semibold shadow-xs">
                          Potensi <strong className="text-neon-magenta font-bold">{movie.log?.contentPotential}</strong>/10
                        </div>
                      </div>
                    </div>

                    {/* Editorial Creative Research Fields (Workstream C) */}
                    <div className="space-y-3 pt-1">
                      {/* Angle Konten Highlight */}
                      {movie.log?.angle && (
                        <div className="bg-surface-elevated/70 p-4 rounded-xl border border-line-subtle shadow-xs space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-pixel uppercase tracking-wider text-neon-magenta">
                              ANGLE KONTEN
                            </span>
                            <CopyButton
                              text={movie.log.angle}
                              label="Salin"
                              copiedLabel="Tersalin"
                              variant="ghost"
                              size="xs"
                              title="Salin Angle Konten"
                              toastMessage="Angle konten berhasil disalin!"
                            />
                          </div>
                          <p className="text-text text-sm sm:text-[15px] font-medium leading-snug">
                            &ldquo;{movie.log.angle}&rdquo;
                          </p>
                        </div>
                      )}

                      {/* Theme and Scene Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {movie.log?.theme && (
                          <div className="p-3 rounded-lg bg-surface/50 border border-line/50 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-pixel text-[9px] uppercase tracking-wider text-muted">
                                TEMA SENTRAL:
                              </span>
                              <CopyButton
                                text={movie.log.theme}
                                label="Salin"
                                copiedLabel="Tersalin"
                                variant="ghost"
                                size="xs"
                                title="Salin Tema Sentral"
                                toastMessage="Tema sentral berhasil disalin!"
                              />
                            </div>
                            <span className="text-text-subtle font-medium text-xs sm:text-[13px] block">
                              {movie.log.theme}
                            </span>
                          </div>
                        )}

                        {movie.log?.scene && (
                          <div className="p-3 rounded-lg bg-surface/50 border border-line/50 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-pixel text-[9px] uppercase tracking-wider text-muted">
                                ADEGAN MEMBEKAS:
                              </span>
                              <CopyButton
                                text={movie.log.scene}
                                label="Salin"
                                copiedLabel="Tersalin"
                                variant="ghost"
                                size="xs"
                                title="Salin Adegan Membekas"
                                toastMessage="Adegan membekas berhasil disalin!"
                              />
                            </div>
                            <span className="text-text-subtle font-medium text-xs sm:text-[13px] block">
                              {movie.log.scene}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Analytical Notes */}
                      {movie.log?.notes && (
                        <div className="pt-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-pixel text-[9px] uppercase tracking-wider text-muted">
                              CATATAN ANALISIS:
                            </span>
                            <CopyButton
                              text={movie.log.notes}
                              label="Salin"
                              copiedLabel="Tersalin"
                              variant="ghost"
                              size="xs"
                              title="Salin Catatan Analisis"
                              toastMessage="Catatan analisis berhasil disalin!"
                            />
                          </div>
                          <p className="text-xs sm:text-sm text-muted line-clamp-3 leading-relaxed">
                            {movie.log.notes}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Footer Action Links, Export Modal Trigger & Copy Action (Phase 18 & 19) */}
                    <div className="pt-3 border-t border-line/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/bank/${movie.id}/catat`}
                          className="text-muted hover:text-text font-medium transition-colors flex items-center gap-1.5"
                        >
                          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" aria-hidden="true">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                          <span>Edit Catatan Riset</span>
                        </Link>
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap">
                        {/* Prominent Export Modal Trigger (Phase 19) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenSingleExport(movie);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-surface-elevated text-text text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                          title="Ekspor ke template YouTube, Reels, X, Letterboxd, atau PDF"
                        >
                          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none stroke-[2]" aria-hidden="true">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                          <span>Ekspor Riset...</span>
                        </button>

                        {/* Prominent Combined Content Extraction Action */}
                        <CopyButton
                          getText={() =>
                            formatContentResearchText({
                              title: movie.title,
                              year: movie.year,
                              angle: movie.log?.angle,
                              theme: movie.log?.theme,
                              scene: movie.log?.scene,
                              notes: movie.log?.notes,
                            })
                          }
                          label="Salin Riset Konten"
                          copiedLabel="Riset Tersalin!"
                          variant="secondary"
                          size="sm"
                          toastMessage={`Riset konten ${movie.title} berhasil disalin!`}
                          className="font-semibold text-primary-bright hover:border-primary/50"
                        />

                        <Link
                          href={`/bank/${movie.id}`}
                          className="text-primary-bright font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          <span>Buka Dossier Lengkap</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ─────────────────────────────────────────────────────────────
          CONTENT EXPORT MODAL (Phase 19 & 19.2)
         ───────────────────────────────────────────────────────────── */}
      <ContentExportModal
        isOpen={exportModal.isOpen}
        onClose={() => setExportModal({ isOpen: false, movieId: null, movieIds: [] })}
        movie={currentExportMovie}
        movies={currentExportMovies}
      />
    </div>
  );
}
