'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { Movie, WatchLog, UpdateMovieMetadataInput } from '@/types';
import { buildPosterUrl, getTmdbMovieDetail } from '@/lib/tmdb';
import {
  isValidUuid,
  validateMovieInput,
  validateUpdateMovieInput,
  validateWatchLogInput,
  extractMoodNames,
  extractWatchLog,
  mapMovieRpcError,
  mapWatchLogRpcError,
} from '@/lib/validations';
import { createWatchSource } from '@/lib/watchSources';
import { detectPlatformFromUrl, isValidSourceUrl } from '@/lib/watch-source-validations';

export { isValidUuid };

/**
 * Mendapatkan daftar seluruh film dari Supabase (RLS user_id = auth.uid())
 */
export async function listMovies(): Promise<Movie[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('movies')
    .select(`
      id,
      tmdb_id,
      title,
      original_title,
      original_language,
      release_year,
      runtime,
      synopsis,
      source_url,
      watch_url,
      poster_path,
      status,
      created_at,
      movie_moods (
        moods (
          id,
          name
        )
      ),
      watch_logs (
        movie_rating,
        content_potential,
        theme,
        scene,
        angle,
        notes,
        created_at,
        updated_at,
        watched_at
      )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Gagal mengambil daftar film:', error.message);
    throw new Error('Gagal memuat film dari database.');
  }

  return (data || []).map((row) => {
    const moods = extractMoodNames(row.movie_moods);
    const log = extractWatchLog(row.watch_logs);

    return {
      id: row.id,
      tmdbId: row.tmdb_id,
      title: row.title,
      originalTitle: (row as { original_title?: string | null }).original_title ?? null,
      originalLanguage: (row as { original_language?: string | null }).original_language ?? null,
      year: row.release_year ?? '?',
      runtime: row.runtime ?? '?',
      moods,
      synopsis: row.synopsis || '',
      watchUrl: row.watch_url || '',
      done: row.status === 'watched',
      log,
      posterUrl: row.poster_path ? buildPosterUrl(row.poster_path, 'w500') : null,
      posterPath: row.poster_path ?? null,
      createdAt: typeof row.created_at === 'string' ? row.created_at : null,
    };
  });
}

/**
 * Mendapatkan detail film berdasarkan ID
 */
export async function getMovie(id: string): Promise<Movie | undefined> {
  if (!id || !(await isValidUuid(id))) {
    return undefined;
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('movies')
    .select(`
      id,
      tmdb_id,
      title,
      original_title,
      original_language,
      release_year,
      runtime,
      synopsis,
      source_url,
      watch_url,
      poster_path,
      status,
      created_at,
      movie_moods (
        moods (
          id,
          name
        )
      ),
      watch_logs (
        movie_rating,
        content_potential,
        theme,
        scene,
        angle,
        notes,
        created_at,
        updated_at,
        watched_at
      )
    `)
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    return undefined;
  }

  const moods = extractMoodNames(data.movie_moods);
  const log = extractWatchLog(data.watch_logs);

  return {
    id: data.id,
    tmdbId: data.tmdb_id,
    title: data.title,
    originalTitle: (data as { original_title?: string | null }).original_title ?? null,
    originalLanguage: (data as { original_language?: string | null }).original_language ?? null,
    year: data.release_year ?? '?',
    runtime: data.runtime ?? '?',
    moods,
    synopsis: data.synopsis || '',
    watchUrl: data.watch_url || '',
    done: data.status === 'watched',
    log,
    posterUrl: data.poster_path ? buildPosterUrl(data.poster_path, 'w500') : null,
    posterPath: data.poster_path ?? null,
    createdAt: typeof data.created_at === 'string' ? data.created_at : null,
  };
}

export interface AddMovieInput {
  tmdbId?: number | null;
  title: string;
  originalTitle?: string | null;
  originalLanguage?: string | null;
  year: number | string;
  runtime: number | string;
  moods: string[]; // nama mood
  synopsis: string;
  watchUrl?: string;
  posterPath?: string | null;
}

/**
 * Menambahkan film baru secara atomik via RPC save_movie_with_moods
 */
export async function addMovie(input: AddMovieInput): Promise<Movie> {
  let cleanTitle: string;
  let cleanOrigTitle: string | null = null;
  let cleanOrigLang: string | null = null;
  let cleanUrl: string | null = null;
  let yearNum: number | null = null;
  let runtimeNum: number | null = null;
  let isUrlInvalid = false;

  try {
    const validated = validateMovieInput(input);
    cleanTitle = validated.cleanTitle;
    cleanOrigTitle = validated.cleanOrigTitle;
    cleanOrigLang = validated.cleanOrigLang;
    cleanUrl = validated.cleanUrl;
    yearNum = validated.yearNum;
    runtimeNum = validated.runtimeNum;
  } catch (valErr: unknown) {
    // Skenario D: URL invalid
    // Jika kegagalan hanya terjadi pada format URL (misal tidak diawali http:// atau https://),
    // film tetap disimpan tanpa watch_url, dan status invalid_url dicatat untuk user feedback.
    if (
      valErr instanceof Error &&
      valErr.message.includes('Tautan harus diawali http:// atau https://')
    ) {
      const validatedFallback = validateMovieInput({ ...input, watchUrl: undefined });
      cleanTitle = validatedFallback.cleanTitle;
      cleanOrigTitle = validatedFallback.cleanOrigTitle;
      cleanOrigLang = validatedFallback.cleanOrigLang;
      cleanUrl = null;
      yearNum = validatedFallback.yearNum;
      runtimeNum = validatedFallback.runtimeNum;
      isUrlInvalid = true;
    } else {
      throw valErr;
    }
  }

  const supabase = await createClient();

  // Dapatkan UUID mood dari nama-nama mood
  const { data: moodRows, error: moodErr } = await supabase
    .from('moods')
    .select('id, name')
    .in('name', input.moods);

  if (moodErr || !moodRows || moodRows.length === 0) {
    throw new Error('Pilih minimal satu mood yang valid.');
  }

  const moodIds = (moodRows as Array<{ id: string }>).map((m) => m.id);

  // Panggil atomic RPC save_movie_with_moods (dengan dukungan dual-title)
  let { data: newId, error: rpcErr } = await supabase.rpc('save_movie_with_moods', {
    p_title: cleanTitle,
    p_release_year: yearNum,
    p_runtime: runtimeNum,
    p_synopsis: input.synopsis || '',
    p_source_url: null,
    p_watch_url: cleanUrl || null,
    p_tmdb_id: input.tmdbId ?? null,
    p_mood_ids: moodIds,
    p_poster_path: input.posterPath || null,
    p_original_title: cleanOrigTitle,
    p_original_language: cleanOrigLang,
  });

  // Fallback jika database belum menjalankan migrasi Phase 17 (signature lama)
  if (rpcErr && (rpcErr.message.includes('p_original_title') || rpcErr.message.includes('save_movie_with_moods') || rpcErr.code === 'PGRST202')) {
    const fallbackRes = await supabase.rpc('save_movie_with_moods', {
      p_title: cleanTitle,
      p_release_year: yearNum,
      p_runtime: runtimeNum,
      p_synopsis: input.synopsis || '',
      p_source_url: null,
      p_watch_url: cleanUrl || null,
      p_tmdb_id: input.tmdbId ?? null,
      p_mood_ids: moodIds,
      p_poster_path: input.posterPath || null,
    });
    newId = fallbackRes.data;
    rpcErr = fallbackRes.error;

    if (!rpcErr && newId && (cleanOrigTitle || cleanOrigLang)) {
      await supabase
        .from('movies')
        .update({ original_title: cleanOrigTitle, original_language: cleanOrigLang })
        .eq('id', newId as string);
    }
  }

  if (rpcErr) {
    throw new Error(mapMovieRpcError(rpcErr));
  }

  const created = await getMovie(newId as string);
  if (!created) {
    throw new Error('Gagal memuat film yang baru disimpan.');
  }

  // ==============================================================================
  // SINKRONISASI WATCH SOURCES OTOMATIS (PHASE 16.3.1)
  // ==============================================================================
  if (isUrlInvalid) {
    // Skenario D: URL invalid diinput kurator
    created.watchSourceSync = 'invalid_url';
  } else if (!cleanUrl || cleanUrl.trim().length === 0) {
    // Skenario C: Tidak ada Watch URL (opsional)
    created.watchSourceSync = 'none';
  } else if (!isValidSourceUrl(cleanUrl)) {
    // Skenario D lanjutan: Gagal validasi struktur domain / URL
    created.watchSourceSync = 'invalid_url';
  } else {
    try {
      const { platformName, accessType } = detectPlatformFromUrl(cleanUrl);
      const source = await createWatchSource({
        movieId: newId as string,
        platformName,
        sourceUrl: cleanUrl,
        accessType,
        isPrimary: true,
        notes: 'Ditambahkan saat kurasi awal film',
      });

      created.watchSourceSync = 'synced';
      if (source) {
        created.watchSources = [source];
      }
    } catch (syncErr: unknown) {
      // Skenario B: Movie berhasil tersimpan, Watch Source gagal/tertunda
      console.error('Watch Source sync failed for movie:', newId, syncErr);
      created.watchSourceSync = 'failed';
    }
  }

  revalidatePath('/');
  revalidatePath('/bank');
  revalidatePath(`/bank/${newId}`);

  return created;
}

/**
 * Mengubah mood film di detail secara atomik via RPC update_movie_moods
 */
export async function updateMovieMoods(id: string, moods: string[]): Promise<Movie> {
  if (!id || !(await isValidUuid(id))) {
    throw new Error('ID film tidak valid.');
  }

  if (!moods || moods.length === 0) {
    throw new Error('Minimal satu mood.');
  }

  const supabase = await createClient();

  // Dapatkan UUID mood dari nama mood
  const { data: moodRows, error: moodErr } = await supabase
    .from('moods')
    .select('id, name')
    .in('name', moods);

  if (moodErr || !moodRows || moodRows.length === 0) {
    throw new Error('Minimal satu mood yang valid.');
  }

  const moodIds = (moodRows as Array<{ id: string }>).map((m) => m.id);

  const { error: rpcErr } = await supabase.rpc('update_movie_moods', {
    p_movie_id: id,
    p_mood_ids: moodIds,
  });

  if (rpcErr) {
    if (rpcErr.message.includes('Minimal satu mood')) {
      throw new Error('Minimal satu mood.');
    }
    throw new Error('Gagal memperbarui mood.');
  }

  const updated = await getMovie(id);
  if (!updated) {
    throw new Error('Film tidak ditemukan.');
  }

  revalidatePath('/');
  revalidatePath('/bank');
  revalidatePath('/archive');
  revalidatePath(`/bank/${id}`);

  return updated;
}

/**
 * Menyimpan catatan after-watch secara atomik via RPC save_watch_log
 */
export async function saveLog(id: string, logData: WatchLog): Promise<Movie> {
  if (!id || !(await isValidUuid(id))) {
    throw new Error('ID film tidak valid.');
  }

  const { validRating, validPotential } = validateWatchLogInput(
    logData.rating,
    logData.contentPotential
  );

  const supabase = await createClient();

  const { error: rpcErr } = await supabase.rpc('save_watch_log', {
    p_movie_id: id,
    p_rating: validRating,
    p_potential: validPotential,
    p_theme: logData.theme || '',
    p_scene: logData.scene || '',
    p_angle: logData.angle || '',
    p_notes: logData.notes || '',
  });

  if (rpcErr) {
    throw new Error(mapWatchLogRpcError(rpcErr));
  }

  const updated = await getMovie(id);
  if (!updated) {
    throw new Error('Film tidak ditemukan.');
  }

  revalidatePath('/');
  revalidatePath('/bank');
  revalidatePath('/archive');
  revalidatePath(`/bank/${id}`);

  return updated;
}

/**
 * Menghapus film dan seluruh catatannya (cascade)
 */
export async function deleteMovie(id: string): Promise<boolean> {
  if (!id || !(await isValidUuid(id))) {
    throw new Error('ID film tidak valid.');
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from('movies')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Gagal menghapus film:', error.message);
    throw new Error('Gagal menghapus film.');
  }

  revalidatePath('/');
  revalidatePath('/bank');
  revalidatePath('/archive');

  return true;
}

/**
 * Memperbarui metadata inti film secara atomik via RPC update_movie_metadata.
 * Mendukung pembaruan mood opsional, judul asli (dual-title), dan menjamin seluruh
 * relasi anak (watch_sources, watch_logs, journal, notes) tetap utuh.
 */
export async function updateMovieMetadata(input: UpdateMovieMetadataInput): Promise<Movie> {
  const validated = validateUpdateMovieInput(input);
  const supabase = await createClient();

  let moodIds: string[] | null = null;
  if (input.moods !== undefined) {
    if (!Array.isArray(input.moods) || input.moods.length === 0) {
      throw new Error('Pilih minimal satu mood.');
    }
    const { data: moodRows, error: moodErr } = await supabase
      .from('moods')
      .select('id, name')
      .in('name', input.moods);

    if (moodErr || !moodRows || moodRows.length === 0) {
      throw new Error('Pilih minimal satu mood yang valid.');
    }
    moodIds = (moodRows as Array<{ id: string }>).map((m) => m.id);
  }

  // Panggil atomic RPC update_movie_metadata
  let rpcErr: { message: string; code?: string } | null = null;
  try {
    const res = await supabase.rpc('update_movie_metadata', {
      p_movie_id: validated.cleanId,
      p_title: validated.cleanTitle,
      p_original_title: validated.cleanOrigTitle,
      p_original_language: validated.cleanOrigLang,
      p_release_year: validated.yearNum,
      p_runtime: validated.runtimeNum,
      p_synopsis: validated.cleanSynopsis,
      p_poster_path: validated.cleanPosterPath,
      p_mood_ids: moodIds,
      p_tmdb_id: input.tmdbId ?? null,
    });
    rpcErr = res.error;
  } catch (err: unknown) {
    rpcErr = { message: err instanceof Error ? err.message : String(err) };
  }

  // Fallback jika migration update_movie_metadata belum diaplikasikan di database
  if (rpcErr && (rpcErr.message.includes('update_movie_metadata') || rpcErr.code === 'PGRST202')) {
    const updatePayload: Record<string, unknown> = {
      title: validated.cleanTitle,
      release_year: validated.yearNum,
      runtime: validated.runtimeNum,
      synopsis: validated.cleanSynopsis,
      poster_path: validated.cleanPosterPath,
    };
    if (input.tmdbId !== undefined) {
      updatePayload.tmdb_id = input.tmdbId;
    }

    // Coba sertakan original_title dan original_language
    let updateRes = await supabase
      .from('movies')
      .update({
        ...updatePayload,
        original_title: validated.cleanOrigTitle,
        original_language: validated.cleanOrigLang,
      })
      .eq('id', validated.cleanId);

    if (updateRes.error && updateRes.error.message.includes('original_title')) {
      // Kolom belum ada di database, update kolom standar saja
      updateRes = await supabase
        .from('movies')
        .update(updatePayload)
        .eq('id', validated.cleanId);
    }

    if (updateRes.error) {
      throw new Error(updateRes.error.message || 'Gagal memperbarui metadata film.');
    }

    if (input.moods !== undefined) {
      await updateMovieMoods(validated.cleanId, input.moods);
    }
  } else if (rpcErr) {
    throw new Error(mapMovieRpcError(rpcErr));
  }

  const updated = await getMovie(validated.cleanId);
  if (!updated) {
    throw new Error('Gagal memuat film setelah pembaruan.');
  }

  revalidatePath('/');
  revalidatePath('/bank');
  revalidatePath('/archive');
  revalidatePath(`/bank/${validated.cleanId}`);

  return updated;
}

/**
 * Menyinkronkan kembali metadata film dari TMDB tanpa merusak mood kurator
 * maupun data relasi anak lainnya.
 */
export async function refreshMovieFromTmdb(movieId: string): Promise<Movie> {
  if (!movieId || !(await isValidUuid(movieId))) {
    throw new Error('ID film tidak valid.');
  }

  const currentMovie = await getMovie(movieId);
  if (!currentMovie) {
    throw new Error('Film tidak ditemukan.');
  }

  if (!currentMovie.tmdbId) {
    throw new Error('Film ini tidak memiliki TMDB ID untuk disinkronkan.');
  }

  const tmdbDetail = await getTmdbMovieDetail(currentMovie.tmdbId);
  if (!tmdbDetail) {
    throw new Error('Gagal mengambil data film terbaru dari TMDB.');
  }

  // Perbarui metadata dengan data TMDB yang sudah dinormalisasi oleh resolveMovieTitles
  // Perhatikan: moods TIDAK dikirim agar relasi mood yang dipilih kurator tetap utuh!
  return updateMovieMetadata({
    movieId,
    title: tmdbDetail.title,
    originalTitle: tmdbDetail.originalTitle,
    originalLanguage: tmdbDetail.originalLanguage,
    year: tmdbDetail.releaseYear,
    runtime: tmdbDetail.runtime,
    synopsis: tmdbDetail.overview,
    posterPath: tmdbDetail.posterPath,
    tmdbId: tmdbDetail.tmdbId,
  });
}
