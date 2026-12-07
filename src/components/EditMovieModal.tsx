'use client';

import React, { useState, useEffect } from 'react';
import { Movie } from '@/types';
import { updateMovieMetadata, refreshMovieFromTmdb } from '@/lib/movies';
import { MoodChips } from '@/components/MoodChips';
import { useToast } from '@/components/Toast';

interface EditMovieModalProps {
  isOpen: boolean;
  onClose: () => void;
  movie: Movie;
  availableMoods: string[];
  onSuccess: (updatedMovie: Movie) => void;
}

interface EditMovieContentProps {
  onClose: () => void;
  movie: Movie;
  availableMoods: string[];
  onSuccess: (updatedMovie: Movie) => void;
}

function EditMovieContent({
  onClose,
  movie,
  availableMoods,
  onSuccess,
}: EditMovieContentProps) {
  const { showToast } = useToast();

  const [title, setTitle] = useState(movie.title);
  const [originalTitle, setOriginalTitle] = useState(movie.originalTitle || '');
  const [year, setYear] = useState<string>(String(movie.year === '?' ? '' : movie.year));
  const [runtime, setRuntime] = useState<string>(
    String(movie.runtime === '?' ? '' : movie.runtime)
  );
  const [synopsis, setSynopsis] = useState(movie.synopsis || '');
  const [posterPath, setPosterPath] = useState(movie.posterPath || '');
  const [selectedMoods, setSelectedMoods] = useState<string[]>(movie.moods);

  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showRefreshConfirm, setShowRefreshConfirm] = useState(false);

  // Tutup dengan tombol Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSaving && !isRefreshing) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSaving, isRefreshing, onClose]);

  const handleToggleMood = (mood: string) => {
    setSelectedMoods((prev) => {
      if (prev.includes(mood)) {
        if (prev.length === 1) {
          showToast('Pilih minimal satu mood.', true);
          return prev;
        }
        return prev.filter((m) => m !== mood);
      }
      return [...prev, mood];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      showToast('Judul wajib diisi.', true);
      return;
    }

    if (selectedMoods.length === 0) {
      showToast('Pilih minimal satu mood.', true);
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateMovieMetadata({
        movieId: movie.id,
        title: cleanTitle,
        originalTitle: originalTitle.trim() || null,
        year: year.trim() || null,
        runtime: runtime.trim() || null,
        synopsis: synopsis.trim(),
        posterPath: posterPath.trim() || null,
        moods: selectedMoods,
        tmdbId: movie.tmdbId,
      });

      showToast('Metadata film berhasil diperbarui.');
      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui metadata film.';
      showToast(msg, true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExecuteTmdbRefresh = async () => {
    setShowRefreshConfirm(false);
    setIsRefreshing(true);
    try {
      const refreshed = await refreshMovieFromTmdb(movie.id);
      showToast('Metadata berhasil diperbarui dari TMDB.');
      onSuccess(refreshed);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan data TMDB.';
      showToast(msg, true);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-movie-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-bg/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="card w-full max-w-2xl max-h-[90vh] flex flex-col bg-surface border border-line shadow-2xl rounded-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-line bg-surface-elevated/50 flex-none">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary-bright" />
            <h2 id="edit-movie-title" className="text-sm font-pixel uppercase tracking-wider text-text">
              Edit Metadata Film
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving || isRefreshing}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-text hover:bg-surface-elevated cursor-pointer transition-colors"
            aria-label="Tutup jendela"
          >
            <svg viewBox="0 0 16 16" className="w-4 h-4 fill-current" aria-hidden="true">
              <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
            </svg>
          </button>
        </div>

        {/* Modal Body / Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* TMDB Quick Refresh Banner */}
          {movie.tmdbId && (
            <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-pixel uppercase text-primary-bright tracking-wider">
                    TMDB #{movie.tmdbId}
                  </span>
                </div>
                <p className="text-xs text-text-subtle">
                  Sinkronkan ulang judul Latin, judul asli, tahun, durasi, dan sinopsis dari TMDB.
                </p>
              </div>

              {!showRefreshConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowRefreshConfirm(true)}
                  disabled={isSaving || isRefreshing}
                  className="btn secondary text-xs py-1.5 px-3 rounded-lg font-pixel tracking-wide flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className={`w-3.5 h-3.5 stroke-current fill-none stroke-[2] ${
                      isRefreshing ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  >
                    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                  </svg>
                  <span>{isRefreshing ? 'Menyinkronkan...' : 'Perbarui dari TMDB'}</span>
                </button>
              ) : (
                <div className="p-2.5 bg-surface border border-primary/40 rounded-lg space-y-2 animate-in fade-in">
                  <p className="text-[11px] text-lavender">
                    Metadata TMDB akan menimpa field judul, sinopsis & tahun. Mood & catatan tetap aman. Lanjutkan?
                  </p>
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowRefreshConfirm(false)}
                      className="text-[11px] text-muted hover:text-text cursor-pointer px-2 py-1"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleExecuteTmdbRefresh}
                      disabled={isRefreshing}
                      className="btn primary text-xs py-1 px-2.5 rounded font-pixel tracking-wide cursor-pointer"
                    >
                      {isRefreshing ? 'Proses...' : 'Ya, Perbarui'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Form Editing */}
          <form id="edit-movie-form" onSubmit={handleSubmit} className="space-y-4">
            {/* Display Title */}
            <div className="space-y-1">
              <label htmlFor="edit-title" className="!mt-0 text-xs font-medium text-text-subtle">
                Judul Tampilan <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={200}
                placeholder="Judul film (misal: Spirited Away / Sen to Chihiro)"
                className="w-full bg-surface-elevated border-line rounded-lg text-sm text-text py-2 px-3 focus:border-primary-bright"
              />
            </div>

            {/* Original Title (Dual-Title Architecture) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="edit-orig-title" className="!mt-0 text-xs font-medium text-text-subtle">
                  Judul Asli (Original Script / Native)
                </label>
                <span className="text-[10px] text-muted font-mono">Opsional</span>
              </div>
              <input
                type="text"
                id="edit-orig-title"
                value={originalTitle}
                onChange={(e) => setOriginalTitle(e.target.value)}
                maxLength={200}
                placeholder="misal: 千と千尋の神隠し / 기생충 / Parasite"
                className="w-full bg-surface-elevated border-line rounded-lg text-sm text-text py-2 px-3 focus:border-primary-bright"
              />
              <p className="text-[11px] text-muted">
                Judul asli dalam bahasa atau aksara asalnya. Ditampilkan sebagai subjudul dan dapat dicari di Movie Bank.
              </p>
            </div>

            {/* Year & Runtime */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="edit-year" className="!mt-0 text-xs font-medium text-text-subtle">
                  Tahun Rilis
                </label>
                <input
                  type="text"
                  id="edit-year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="2024"
                  maxLength={4}
                  className="w-full bg-surface-elevated border-line rounded-lg text-sm text-text py-2 px-3 focus:border-primary-bright"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-runtime" className="!mt-0 text-xs font-medium text-text-subtle">
                  Durasi (menit)
                </label>
                <input
                  type="text"
                  id="edit-runtime"
                  value={runtime}
                  onChange={(e) => setRuntime(e.target.value)}
                  placeholder="120"
                  className="w-full bg-surface-elevated border-line rounded-lg text-sm text-text py-2 px-3 focus:border-primary-bright"
                />
              </div>
            </div>

            {/* Synopsis */}
            <div className="space-y-1">
              <label htmlFor="edit-synopsis" className="!mt-0 text-xs font-medium text-text-subtle">
                Sinopsis Film
              </label>
              <textarea
                id="edit-synopsis"
                rows={4}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Tuliskan sinopsis singkat film..."
                className="w-full bg-surface-elevated border-line rounded-lg text-sm text-text p-3 focus:border-primary-bright leading-relaxed"
              />
            </div>

            {/* Poster Path */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="edit-poster" className="!mt-0 text-xs font-medium text-text-subtle">
                  Poster Path (TMDB)
                </label>
                <span className="text-[10px] text-muted font-mono">Opsional</span>
              </div>
              <input
                type="text"
                id="edit-poster"
                value={posterPath}
                onChange={(e) => setPosterPath(e.target.value)}
                placeholder="/path_poster.jpg"
                className="w-full bg-surface-elevated border-line rounded-lg text-xs text-text font-mono py-2 px-3 focus:border-primary-bright"
              />
            </div>

            {/* Mood Management Hub */}
            <div className="space-y-2 pt-2 border-t border-line">
              <div className="flex items-center justify-between">
                <label className="!mt-0 text-xs font-pixel uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-bright" />
                  <span>Kurasi Mood Film</span>
                </label>
                <span className="text-[11px] text-lavender font-mono">
                  {selectedMoods.length} dipilih
                </span>
              </div>
              <MoodChips
                moods={availableMoods.length > 0 ? availableMoods : movie.moods}
                selectedMoods={selectedMoods}
                onToggle={handleToggleMood}
                wrap
              />
            </div>
          </form>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-line bg-surface-elevated/40 flex items-center justify-between gap-3 flex-none">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving || isRefreshing}
            className="btn secondary text-xs sm:text-sm py-2 px-4 rounded-xl font-medium cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="edit-movie-form"
            disabled={isSaving || isRefreshing}
            className="btn primary text-xs sm:text-sm py-2 px-5 rounded-xl font-semibold cursor-pointer shadow-md shadow-primary/20 flex items-center gap-2"
          >
            {isSaving && (
              <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none stroke-[2] animate-spin" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 2a10 10 0 0 1 10 10" />
              </svg>
            )}
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditMovieModal({
  isOpen,
  onClose,
  movie,
  availableMoods,
  onSuccess,
}: EditMovieModalProps) {
  if (!isOpen) return null;

  return (
    <EditMovieContent
      key={`${movie.id}-${isOpen}`}
      onClose={onClose}
      movie={movie}
      availableMoods={availableMoods}
      onSuccess={onSuccess}
    />
  );
}
