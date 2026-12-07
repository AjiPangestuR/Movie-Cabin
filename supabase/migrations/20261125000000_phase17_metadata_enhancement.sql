-- ==============================================================================
-- MOCAB (Movie Cabin) - Migration: Phase 17 Core Metadata & Mood Enhancement
-- Tables:
--   1. public.movies (add original_title, original_language)
-- Functions & RPCs:
--   1. public.update_movie_metadata (atomic metadata & mood update)
--   2. public.save_movie_with_moods (extended signature with dual-title support)
-- Security:
--   - Strict ownership checks via auth.uid()
--   - SECURITY INVOKER / RLS compliance
--   - Zero deletion of relational child data (watch_sources, logs, journal, notes)
-- ==============================================================================
-- ------------------------------------------------------------------------------
-- 1. Schema Enhancement: Dual-Title Support for public.movies
-- ------------------------------------------------------------------------------
alter table public.movies
  add column if not exists original_title text null check (
    original_title is null or (
      char_length(trim(original_title)) >= 1
      and char_length(original_title) <= 200
    )
  ),
  add column if not exists original_language text null check (
    original_language is null or char_length(trim(original_language)) <= 10
  );

comment on column public.movies.original_title is
  'Judul asli film dalam bahasa/aksara asalnya (misal aksara Jepang, Mandarin, Korea, Cyrillic, dll.)';

comment on column public.movies.original_language is
  'Kode bahasa asal film dari TMDB (misal ja, zh, ko, en, fr, id)';

-- Indeks pencarian untuk judul asli (case-insensitive)
create index if not exists movies_user_original_title_idx 
  on public.movies (user_id, lower(trim(original_title))) 
  where original_title is not null;

-- ------------------------------------------------------------------------------
-- 2. Atomic RPC: update_movie_metadata
-- Memperbarui metadata inti film dan relasi mood secara atomik dalam satu transaksi.
-- Menjamin UUID film dan seluruh data anak (watch_sources, watch_logs, journal, notes)
-- tetap utuh tanpa risiko cascading deletion.
-- ------------------------------------------------------------------------------
create or replace function public.update_movie_metadata(
  p_movie_id uuid,
  p_title text,
  p_original_title text default null,
  p_original_language text default null,
  p_release_year integer default null,
  p_runtime integer default null,
  p_synopsis text default '',
  p_poster_path text default null,
  p_mood_ids uuid[] default null,
  p_tmdb_id integer default null
)
returns public.movies
language plpgsql
security invoker
set search_path = public, auth, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_clean_title text;
  v_clean_orig_title text;
  v_clean_orig_lang text;
  v_clean_poster text;
  v_deduped_moods uuid[];
  v_valid_moods_count integer;
  v_updated_movie public.movies;
begin
  -- 1. Autentikasi
  if v_user_id is null then
    raise exception 'Unauthorized: caller must be authenticated' using errcode = '42501';
  end if;

  -- 2. Validasi kepemilikan film
  if not exists (select 1 from public.movies where id = p_movie_id and user_id = v_user_id) then
    raise exception 'Film tidak ditemukan atau bukan milik akun Anda.' using errcode = 'P0002';
  end if;

  -- 3. Sanitasi & Validasi Judul
  v_clean_title := trim(p_title);
  if v_clean_title is null or char_length(v_clean_title) < 1 then
    raise exception 'Judul wajib diisi.';
  end if;

  if char_length(v_clean_title) > 200 then
    raise exception 'Judul maksimal 200 karakter.';
  end if;

  -- 4. Validasi Tahun Rilis
  if p_release_year is not null and (p_release_year < 1870 or p_release_year > 2100) then
    raise exception 'Tahun rilis harus antara 1870 sampai 2100.';
  end if;

  -- 5. Validasi Durasi Film
  if p_runtime is not null and p_runtime <= 0 then
    raise exception 'Durasi film harus lebih besar dari 0 menit.';
  end if;

  v_clean_orig_title := nullif(trim(coalesce(p_original_title, '')), '');
  v_clean_orig_lang := nullif(trim(coalesce(p_original_language, '')), '');
  v_clean_poster := nullif(trim(coalesce(p_poster_path, '')), '');

  -- 6. Update baris film pada tabel public.movies (UUID, status, dan watch_url tidak diubah)
  update public.movies
  set
    title = v_clean_title,
    original_title = v_clean_orig_title,
    original_language = v_clean_orig_lang,
    release_year = p_release_year,
    runtime = p_runtime,
    synopsis = coalesce(p_synopsis, ''),
    poster_path = v_clean_poster,
    tmdb_id = coalesce(p_tmdb_id, tmdb_id),
    updated_at = now()
  where id = p_movie_id and user_id = v_user_id
  returning * into v_updated_movie;

  -- 7. Pengelolaan Relasi Mood (Hanya jika p_mood_ids eksplisit diberikan / NOT NULL)
  if p_mood_ids is not null then
    -- Deduplikasi mood IDs
    select coalesce(array_agg(distinct m), array[]::uuid[])
    into v_deduped_moods
    from unnest(p_mood_ids) as m;

    -- Validasi minimal 1 mood jika array mood disubmit
    if v_deduped_moods is null or array_length(v_deduped_moods, 1) is null or array_length(v_deduped_moods, 1) < 1 then
      raise exception 'Pilih minimal satu mood.';
    end if;

    -- Verifikasi bahwa seluruh mood_ids milik pengguna terautentikasi
    select count(distinct id) into v_valid_moods_count
    from public.moods
    where id = any(v_deduped_moods) and user_id = v_user_id;

    if v_valid_moods_count <> array_length(v_deduped_moods, 1) then
      raise exception 'Satu atau lebih mood tidak valid atau bukan milik akun Anda.';
    end if;

    -- Hapus relasi lama dan pasang relasi mood yang baru
    delete from public.movie_moods where movie_id = p_movie_id;
    insert into public.movie_moods (movie_id, mood_id)
    select p_movie_id, unnest(v_deduped_moods);
  end if;

  return v_updated_movie;
end;
$$;

revoke execute on function public.update_movie_metadata(uuid, text, text, text, integer, integer, text, text, uuid[], integer) from public, anon;
grant execute on function public.update_movie_metadata(uuid, text, text, text, integer, integer, text, text, uuid[], integer) to authenticated;

-- ------------------------------------------------------------------------------
-- 3. Atomic RPC: save_movie_with_moods (Pembaruan signature dengan dual-title)
-- ------------------------------------------------------------------------------
create or replace function public.save_movie_with_moods(
  p_title text,
  p_release_year integer default null,
  p_runtime integer default null,
  p_synopsis text default '',
  p_source_url text default null,
  p_watch_url text default null,
  p_tmdb_id integer default null,
  p_mood_ids uuid[] default array[]::uuid[],
  p_poster_path text default null,
  p_original_title text default null,
  p_original_language text default null
)
returns uuid
language plpgsql
security invoker
set search_path = public, auth, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_movie_id uuid;
  v_clean_title text;
  v_clean_orig_title text;
  v_clean_orig_lang text;
  v_clean_source text;
  v_clean_watch text;
  v_clean_poster text;
  v_deduped_moods uuid[];
  v_valid_moods_count integer;
begin
  if v_user_id is null then
    raise exception 'Unauthorized: caller must be authenticated';
  end if;

  v_clean_title := trim(p_title);
  if v_clean_title is null or char_length(v_clean_title) < 1 then
    raise exception 'Judul wajib diisi.';
  end if;

  if char_length(v_clean_title) > 200 then
    raise exception 'Judul maksimal 200 karakter.';
  end if;

  -- Deduplikasi mood IDs
  select coalesce(array_agg(distinct m), array[]::uuid[])
  into v_deduped_moods
  from unnest(p_mood_ids) as m;

  if v_deduped_moods is null or array_length(v_deduped_moods, 1) is null or array_length(v_deduped_moods, 1) < 1 then
    raise exception 'Pilih minimal satu mood.';
  end if;

  -- Verifikasi bahwa seluruh mood_ids yang sudah dideduplikasi milik user yang sedang aktif
  select count(distinct id) into v_valid_moods_count
  from public.moods
  where id = any(v_deduped_moods) and user_id = v_user_id;

  if v_valid_moods_count <> array_length(v_deduped_moods, 1) then
    raise exception 'Satu atau lebih mood tidak valid atau bukan milik akun Anda.';
  end if;

  v_clean_source := nullif(trim(coalesce(p_source_url, '')), '');
  v_clean_watch := nullif(trim(coalesce(p_watch_url, '')), '');
  v_clean_poster := nullif(trim(coalesce(p_poster_path, '')), '');
  v_clean_orig_title := nullif(trim(coalesce(p_original_title, '')), '');
  v_clean_orig_lang := nullif(trim(coalesce(p_original_language, '')), '');

  -- Insert film
  insert into public.movies (
    user_id,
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
    status
  ) values (
    v_user_id,
    p_tmdb_id,
    v_clean_title,
    v_clean_orig_title,
    v_clean_orig_lang,
    p_release_year,
    p_runtime,
    coalesce(p_synopsis, ''),
    v_clean_source,
    v_clean_watch,
    v_clean_poster,
    'unwatched'
  ) returning id into v_movie_id;

  -- Insert relasi mood (atomik dalam transaksi yang sama)
  insert into public.movie_moods (movie_id, mood_id)
  select v_movie_id, unnest(v_deduped_moods);

  return v_movie_id;
end;
$$;

revoke execute on function public.save_movie_with_moods(text, integer, integer, text, text, text, integer, uuid[], text, text, text) from public, anon;
grant execute on function public.save_movie_with_moods(text, integer, integer, text, text, text, integer, uuid[], text, text, text) to authenticated;
