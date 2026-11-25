# MOCAB — PHASE 17.0: CORE METADATA & MOOD ARCHITECTURE AUDIT
## Comprehensive Architectural Audit: Movie Metadata, TMDB Synchronization, Title Transliteration, and Mood System

- **Project:** MOCAB (Movie Cabin)
- **Repository:** `Movie-Cabin`
- **Branch:** `master`
- **Latest Baseline Commit:** `24d75fc feat: implement multiple watch sources management (phase 16)`
- **Audit Date:** 2026-11-25
- **Mode:** READ-ONLY ARCHITECTURAL AUDIT
- **Verdict:** **PASS WITH CONDITIONS** (Architectural prerequisites and schema enhancements required)

---

## 1. Executive Summary

Audit arsitektur Phase 17.0 dilakukan secara menyeluruh (*strictly read-only*) terhadap fondasi pengelolaan metadata film, integrasi The Movie Database (TMDB) API, penanganan judul film beraksara non-Latin (transliterasi), serta sistem kurasi Mood pada platform MOCAB (Movie Cabin). 

Audit ini bertujuan untuk mengidentifikasi celah arsitektural (*architectural gaps*), memetakan ketergantungan lintas fitur (*cross-feature dependencies*), dan merumuskan rancangan implementasi yang aman untuk Phase 17 (Phase 17.1 hingga 17.4) tanpa merusak integritas data yang telah ada.

### Highlight Temuan Utama:
1. **Ketiadaan Mekanisme Edit Metadata Umum:**
   - Saat ini, MOCAB **tidak memiliki Server Action maupun fungsi RPC untuk mengedit metadata inti film** (`title`, `release_year`, `runtime`, `synopsis`, `poster_path`, `tmdb_id`). Sekali film disimpan ke database, metadata tersebut terkunci permanen kecuali untuk field Mood (via `update_movie_moods`), Watch Logs (via `save_watch_log`), dan Watch Sources (via Phase 16 Server Actions).
2. **Ketiadaan Sinkronisasi Ulang TMDB (One-Time Fetch):**
   - Pengambilan data TMDB saat ini hanya terjadi satu kali ketika film pertama kali dicari pada alur *Add Movie*. Tidak ada mekanisme untuk me-refresh metadata, memperbarui sinopsis resmi, atau menyinkronkan poster beresolusi tinggi yang baru dirilis di TMDB.
3. **Ketiadaan Dukungan Judul Asli & Transliterasi Non-Latin:**
   - Tabel `public.movies` hanya memiliki kolom tunggal `title`. Data `original_title` yang dikembalikan oleh TMDB saat ini **dibuang dan tidak disimpan** ke database. Akibatnya, film-film beraksara non-Latin (Jepang, Mandarin, Korea, dll.) tidak dapat menyimpan judul aslinya secara berdampingan dengan judul Latin/internasional.
4. **Masalah UX pada Sistem Mood:**
   - Di **Movie Bank** (`BankView.tsx`), seluruh daftar mood pengguna dirender secara permanen dalam bentuk baris chip (`MoodChips`), yang memakan ruang vertikal layar secara masif saat jumlah mood bertambah.
   - Di **Movie Detail** (`MovieDetailView.tsx`), seluruh daftar mood pengguna ditampilkan dan dapat di-toggle secara langsung (*inline editing*) di area display, melanggar estetika bersih *Cinema Dossier*.
5. **Kesiapan Database & Pipeline:**
   - 246 dari 246 pengujian lolos (100%), linting bersih (0 warning/error), TypeScript typecheck bersih, dan build produksi Next.js 16.3.6 (Turbopack) sukses mengompilasi 19 rute.
   - Database Supabase memerlukan migrasi penambahan kolom `original_title` dan `original_language` serta pembuatan RPC atomik `update_movie_metadata`.

---

## 2. Current Architecture Overview

Arsitektur pengelolaan film di MOCAB saat ini bertumpu pada Next.js App Router, Server Actions, dan Supabase PostgreSQL dengan Row Level Security (RLS):

```mermaid
flowchart TD
    subgraph Client_Layer ["Client Layer (Views & Components)"]
        AMV["AddMovieView.tsx\n(TMDB Search & Manual Intake)"]
        MDV["MovieDetailView.tsx\n(Cinema Dossier & Inline Moods)"]
        BV["BankView.tsx\n(Tape Rack & Permanent MoodChips)"]
        AV["ArchiveView.tsx\n(Writer's Room Research Dossiers)"]
    end

    subgraph Service_Layer ["Backend / Server Actions (src/lib/)"]
        MOV["movies.ts\n(listMovies, getMovie, addMovie, updateMovieMoods, saveLog, deleteMovie)"]
        TMDB["tmdb.ts\n(searchTmdbMovies, getTmdbMovieDetail, normalizeTmdbMovie)"]
        MOOD["moods.ts\n(listMoods, createCustomMood, renameCustomMood, deleteCustomMood)"]
        WS["watchSources.ts\n(Phase 16 CRUD & Dual-Write)"]
    end

    subgraph Database_Layer ["Supabase PostgreSQL (public schema)"]
        DB_M["movies\n(id, user_id, tmdb_id, title, release_year, runtime, synopsis, poster_path, status, watch_url)"]
        DB_MM["movie_moods\n(movie_id, mood_id) [PK: movie_id, mood_id]"]
        DB_MOOD["moods\n(id, user_id, name, slug)"]
        DB_WL["watch_logs\n(id, movie_id, rating, potential, ...)"]
        DB_WS["movie_watch_sources\n(id, movie_id, user_id, platform_name, ...)"]
        DB_JE["journal_entries\n(id, movie_id, user_id, title, ...)"]
        DB_PN["personal_notes\n(id, movie_id, user_id, content, ...)"]
    end

    AMV -->|search query| TMDB
    AMV -->|addMovie payload| MOV
    MOV -->|RPC save_movie_with_moods| DB_M
    MOV -->|Insert relations| DB_MM
    MDV -->|updateMovieMoods| MOV
    MOV -->|RPC update_movie_moods| DB_MM
    BV -->|Read-only display| MOV
    AV -->|Read-only display| MOV
```

---

## 3. Metadata Management Findings

### 3.1 Tujuh Pertanyaan Kunci Audit Metadata

#### 1. Metadata apa saja yang sudah tersedia?
- **Pada Database (`public.movies`):**
  - `id` (UUID, Primary Key)
  - `user_id` (UUID, Foreign Key ke `auth.users(id)`)
  - `tmdb_id` (Integer, Nullable)
  - `title` (Text, Not Null, 1–200 karakter)
  - `release_year` (Integer, Nullable, 1870–2100)
  - `runtime` (Integer, Nullable, > 0 menit)
  - `synopsis` (Text, Nullable, maksimal 3000 karakter)
  - `source_url` (Text, Nullable, maksimal 2048 karakter, HTTP/HTTPS)
  - `watch_url` (Text, Nullable, legacy watch link)
  - `poster_path` (Text, Nullable, TMDB relative path misal `/gEU2QniE...jpg`)
  - `status` (Text, Not Null, `'unwatched'` | `'watched'`)
  - `created_at` & `updated_at` (Timestamptz)
- **Pada TypeScript Interface (`Movie` di `src/types/index.ts`):**
  - `id: string`
  - `tmdbId: number | null`
  - `title: string`
  - `year: number | string` (default `'?'` jika null)
  - `runtime: number | string` (default `'?'` jika null)
  - `moods: string[]` (array nama mood)
  - `synopsis: string`
  - `watchUrl: string`
  - `done: boolean` (`status === 'watched'`)
  - `log?: WatchLog`
  - `posterUrl?: string | null`
  - `posterPath?: string | null`
  - `watchSources?: WatchSource[]`
  - `watchSourceSync?: WatchSourceSyncStatus`

#### 2. Metadata apa yang berasal dari TMDB?
- Saat kurator mencari film di `AddMovieView.tsx`, TMDB menyuplai:
  - `tmdb_id` (ID unik film TMDB)
  - `title` (Judul film versi localized `id-ID`)
  - `release_year` (Diekstrak dari `release_date` YYYY-MM-DD)
  - `runtime` (Durasi dalam menit dari endpoint detail)
  - `synopsis` (Ringkasan cerita / `overview`)
  - `poster_path` (Path poster resolusi w500)
- **Metadata TMDB yang DIBUANG / TIDAK DISIMPAN:**
  - `original_title` (Judul asli negara asal film, misal kanji/hangul/hanzi)
  - `original_language` (Kode bahasa negara asal, misal `ja`, `ko`, `zh`, `en`)
  - `vote_average` & `vote_count` (Rating komunitas TMDB)
  - `backdrop_path` (Gambar latar landscape)
  - `genres` (Daftar genre resmi TMDB, tidak dipetakan ke mood MOCAB)

#### 3. Metadata apa yang dapat diedit pengguna saat ini?
- **Hanya 3 entitas:**
  1. `moods`: Melalui `updateMovieMoods(id, moods)` di Movie Detail.
  2. `watch_logs`: Melalui `saveLog(id, logData)` di rute `/bank/[id]/catat`.
  3. `watch_sources`: Melalui Server Actions Phase 16 (`createWatchSource`, `updateWatchSource`, `deleteWatchSource`, `setPrimaryWatchSource`).

#### 4. Metadata apa yang BELUM memiliki mekanisme edit?
- **Seluruh metadata inti film:**
  - ❌ `title` — Tidak dapat diubah jika ada saltik (*typo*) atau pergantian judul.
  - ❌ `original_title` — Belum ada kolomnya di basis data.
  - ❌ `release_year` — Tidak dapat diperbaiki jika tahun rilis salah.
  - ❌ `runtime` — Tidak dapat diperbarui jika durasi rilis bioskop berbeda dengan rilis streaming/extended cut.
  - ❌ `synopsis` — Tidak dapat disesuaikan dengan ulasan editorial kurator.
  - ❌ `poster_path` — Tidak dapat diganti jika TMDB merilis artwork poster yang lebih estetik.
  - ❌ `tmdb_id` — Film manual tidak dapat ditautkan ke TMDB di kemudian hari.

#### 5. Apakah terdapat perbedaan antara data database, server action, dan frontend?
- **Inkonsistensi `source_url`:** Kolom `movies.source_url` ada di DDL database dan di-select pada `listMovies()` dan `getMovie()`, tetapi **tidak dipetakan** ke interface `Movie` (`src/types/index.ts`) dan tidak pernah ditampilkan di UI.
- **Tipe Data `year` dan `runtime`:** Di database bertipe `integer null`, namun di frontend bertipe `number | string` karena fallback `'?'`.
- **Tipe Data `status`:** Di database berupa enum string (`'unwatched' | 'watched'`), namun di frontend diabstraksikan menjadi boolean `done: boolean`.

#### 6. Bagaimana mekanisme update metadata saat ini?
- **TIDAK ADA mekanisme update metadata film secara menyeluruh.**
- Pembaruan baris di tabel `movies` saat ini hanya terjadi melalui:
  1. RPC `save_watch_log`: Mengubah kolom `status = 'watched'`.
  2. Server Action `watchSources.ts`: Mengubah kolom `watch_url` untuk menjaga kompatibilitas *dual-write*.

#### 7. Apakah update metadata berpotensi menghapus atau menimpa data yang tidak seharusnya?
- **Analisis Risiko Integritas Relasional:**
  - Seluruh tabel anak (`movie_moods`, `watch_logs`, `movie_watch_sources`, `journal_entries`, `personal_notes`) menggunakan relasi `movie_id UUID REFERENCES public.movies(id) ON DELETE CASCADE`.
  - **Selama pembaruan metadata dieksekusi sebagai perintah `UPDATE public.movies SET ... WHERE id = p_movie_id`, seluruh data anak dijamin 100% AMAN.**
  - **Bahaya:** Jika implementasi keliru menggunakan pola *delete-and-reinsert* pada tabel `movies`, PostgreSQL akan mengeksekusi cascading delete yang memusnahkan seluruh jurnal, catatan riset, dan sumber tontonan film tersebut.
  - **Bahaya Unik Partial Index:** Tabel `movies` memiliki indeks unik:
    - `movies_user_tmdb_unique` on `(user_id, tmdb_id) WHERE tmdb_id IS NOT NULL`
    - `movies_user_title_year_unique` on `(user_id, lower(trim(title)), coalesce(release_year, 0)) WHERE tmdb_id IS NULL`
    - Jika kurator mengedit judul atau tahun film manual sehingga sama persis dengan film lain milik akun yang sama, PostgreSQL akan melempar error kode `23505` (*unique violation*). Hal ini wajib ditangani secara ramah oleh error mapper.

---

### 3.2 Rekomendasi Arsitektur Edit Metadata

Dianjurkan membangun komponen modal **`EditMovieModal.tsx`** yang menggunakan kembali struktur 4 grup form dari `AddMovieView.tsx`:

```text
EditMovieModal Component Structure:
├── Header: "Edit Metadata Film // CINEMA DOSSIER"
├── Group 1: Informasi Pokok (Judul Tampilan, Judul Asli / Transliterasi, Tahun Rilis, Durasi)
├── Group 2: Sinopsis & Catatan Editorial (Textarea synopsis)
├── Group 3: Kurasi Mood (MoodChips selector + tombol buka MoodManagerModal)
├── Group 4: Poster Artwork (Preview poster, toggle refresh TMDB poster)
└── Actions: [Batal] [Perbarui dari TMDB] [Simpan Perubahan]
```

---

## 4. TMDB Synchronization Findings

### 4.1 Kondisi Saat Ini (One-Time Fetch Limitation)
- **Lokasi Kode:** `src/components/views/AddMovieView.tsx` (baris 152–197) dan `src/lib/tmdb.ts`.
- **Perilaku:** Data TMDB hanya ditarik saat `handlePickResult()` dipanggil.
- **Kelemahan:**
  1. Jika film dimasukkan saat masih pra-rilis (misal durasi dan poster belum final di TMDB), data di MOCAB menjadi usang (*stale data*).
  2. Tidak ada tombol atau aksi untuk mengambil ulang metadata terbaru dari TMDB.
  3. Film yang awalnya dimasukkan secara manual tidak memiliki opsi untuk dipasangkan (*linked*) ke entri TMDB resmi.

### 4.2 Kebutuhan Target: Sinkronisasi Aman (*Safe Refresh*)
Kurator membutuhkan tombol **"Perbarui dari TMDB" (*Refresh from TMDB*)** pada halaman detail film dan modal edit metadata:
1. **Penimpaan Terkontrol (*Controlled Overwrite*):**
   - Mengambil data terbaru dari TMDB via endpoint `/api/tmdb/movie/[id]` (menggunakan `movie.tmdb_id`).
   - Memperbarui kolom: `title`, `original_title`, `release_year`, `runtime`, `synopsis`, dan `poster_path`.
   - Data lama (termasuk editan manual sebelumnya) diizinkan untuk ditimpa oleh data TMDB terbaru.
2. **Perlindungan Relasi Relasional (Strict Isolation):**
   - Kolom dan relasi berikut **DILARANG KERAS disentuh atau di-reset**:
     - `status` (`'watched'` atau `'unwatched'`)
     - `watch_logs` (Rating, potensi konten, adegan, angle riset)
     - `movie_moods` (Mood film tetap dipertahankan kecuali kurator secara eksplisit mengubahnya di form)
     - `movie_watch_sources` (Sumber tontonan tetap utuh)
     - `movies.watch_url` (Tautan primary tetap utuh)
     - `journal_entries` & `personal_notes` (Catatan personal kurator tetap aman)

```mermaid
sequenceDiagram
    autonumber
    actor Curator as Kurator (Browser)
    participant UI as MovieDetailView / EditModal
    participant SA as Server Action: refreshMovieFromTmdb()
    participant TMDB as TMDB API (/movie/[tmdb_id])
    participant DB as PostgreSQL (public.movies)

    Curator->>UI: Klik "Perbarui dari TMDB"
    UI->>SA: refreshMovieFromTmdb(movieId)
    SA->>DB: SELECT tmdb_id FROM movies WHERE id = movieId
    alt tmdb_id IS NULL (Film Manual)
        SA-->>UI: Error: "Film manual belum ditautkan ke TMDB."
    else tmdb_id Valid
        SA->>TMDB: fetch(/movie/[tmdb_id]?language=id-ID)
        TMDB-->>SA: 200 OK (fresh metadata)
        SA->>DB: UPDATE movies SET title, original_title, runtime, synopsis, poster_path WHERE id = movieId
        Note over DB: Relasi moods, watch_logs, watch_sources, journals TIDAK DISENTUH
        SA-->>UI: Return Movie + revalidatePath
        UI-->>Curator: Toast "Metadata berhasil disinkronkan dari TMDB"
    end
```

---

## 5. Title Transliteration Findings

### 5.1 Masalah Judul Film Non-Latin
Banyak film kurasi Beruang Sastra berasal dari bioskop Asia Timur dan wilayah dengan aksara non-Latin:
- Jepang: `青春18×2 君へと続く道` (Romaji: *Seishun 18x2: Kimi e to Tsuzuku Michi*, Rilis Internasional: *18×2 Beyond Youthful Days*)
- Taiwan/Mandarin: `錯過你的那些年`
- Jepang: `君の名は。` (Romaji: *Kimi no Na wa.*, Rilis Internasional: *Your Name.*)
- Korea: `기생충` (Romaja: *Gisaengchung*, Rilis Internasional: *Parasite*)

Saat ini, jika kurator mencari film di TMDB dengan parameter default `language=id-ID`:
1. Jika film belum memiliki translasi bahasa Indonesia di TMDB, field `title` TMDB sering kali mengembalikan aksara aslinya (misal `青春18×2 君へと続く道`) atau judul bahasa Inggris.
2. Karena MOCAB hanya memiliki kolom tunggal `title`, kurator terpaksa memilih salah satu: menyimpan aksara aslinya (sulit dibaca/dicari dengan keyboard Latin biasa) atau mengetik judul Latin (kehilangan catatan aksara aslinya).

### 5.2 Evaluasi Pendekatan Transliterasi

| Pendekatan | Mekanisme | Kelebihan | Kekurangan | Rekomendasi |
|---|---|---|---|:---:|
| **A. TMDB Alternative Titles API** | Memanggil `GET /movie/{id}/alternative_titles` | Mengambil judul rilis internasional resmi (US, UK, ID, Romanized) langsung dari TMDB. | Memerlukan HTTP request tambahan; tidak semua film indie memiliki data judul alternatif lengkap. | **Disarankan sebagai sumber data sekunder** |
| **B. Client/Server Transliteration Library** | Menambahkan library npm seperti `any-ascii` atau `kuroshiro` | Bekerja 100% offline, deterministik mengonversi CJK/Hangul ke Latin. | Menambah ukuran bundle dependency; transliterasi fonetik kaku sering kali berbeda dengan judul rilis resmi. | **Kurang disarankan untuk judul komersial** |
| **C. Hybrid Dual-Title Architecture (Direkomendasikan)** | Menambah kolom `original_title` & `original_language` pada tabel `movies`. Menggunakan TMDB auto-detection + fleksibilitas edit manual kurator. | 1. Tidak menghilangkan `original_title`.<br>2. Kurator dapat menentukan judul Latin yang paling nyaman dibaca.<br>3. Nol dependency runtime tambahan.<br>4. Menampilkan judul ganda bergaya Cinema Dossier. | Memerlukan migrasi database penambahan 2 kolom nullable. | **SANGAT DIREKOMENDASIKAN (PRIMARY CHOICE)** |

### 5.3 Rekomendasi Skema Penyimpanan & Tampilan Judul
1. **Skema Database:**
   - `title TEXT NOT NULL`: Judul tampilan utama (Display Title) dalam alfabet Latin (misal `18×2 Beyond Youthful Days`).
   - `original_title TEXT NULL`: Judul asli dalam aksara asal (misal `青春18×2 君へと続く道`).
   - `original_language TEXT NULL`: Kode bahasa asal (misal `ja`, `zh`, `ko`).
2. **Pola Tampilan Editorial VHS Dossier:**
   - Pada `MovieCard`, `MovieDetailView`, dan `ArchiveView`:
     - Baris 1 (Utama): `{movie.title}` (Font Serif Bold)
     - Baris 2 (Subjudul): `{movie.originalTitle}` (Font Serif Italic, warna `text-muted`, ukuran teks lebih kompak) jika `originalTitle` tersedia dan berbeda dari `title`.
3. **Pencarian Cerdas di Movie Bank:**
   - Query pencarian di `BankView.tsx` dan `SearchModal.tsx` mencocokkan `m.title` **ATAU** `m.originalTitle`. Kurator dapat menemukan film dengan mengetikkan kanji Jepang maupun abjad Latin!

---

## 6. Mood System Findings

### 6.1 Analisis Struktur & Relasi Mood
- **Tabel `public.moods`:** Menyimpan katalog mood per pengguna (`id`, `user_id`, `name`, `slug`).
- **Tabel `public.movie_moods`:** Tabel relasi *many-to-many* antara film dan mood (`movie_id`, `mood_id`).
- **Integritas Relasi:** Dilindungi oleh foreign key `ON DELETE CASCADE`.

### 6.2 Masalah UX Saat Ini & Solusi Target

#### A. Movie Bank (`BankView.tsx`):
- **Kondisi Saat Ini:** Baris 174–198 me-render komponen `<MoodChips moods={availableMoods} ... wrap />` secara permanen tepat di bawah search bar.
- **Masalah:** Jika kurator memiliki 15 mood, terdapat 15 tombol chip yang membungkus beberapa baris dan mendorong katalog film jauh ke bawah layar.
- **Rekomendasi Solusi:**
  - Ubah filter mood menjadi **Dropdown / Popover Selector** ringkas.
  - Tampilkan tombol dropdown: `Filter Mood [Semua] ▾` atau `Filter Mood [3 Terpilih] ▾`.
  - Di dalam dropdown, kurator dapat mencentang/men-toggle mood yang diinginkan dengan checkbox retro VHS.

#### B. Movie Detail (`MovieDetailView.tsx`):
- **Kondisi Saat Ini:** Baris 471–486 me-render section *Kurasi Suasana / Mood* dengan label "Ketuk untuk ubah" dan me-render seluruh `availableMoods` milik pengguna.
- **Masalah:**
  1. Halaman detail film adalah halaman membaca dossier, bukan form editing. Menampilkan mood yang tidak dimiliki film mengacaukan konteks visual film tersebut.
  2. Klik yang tidak sengaja pada chip langsung mengubah relasi database di latar belakang (`handleToggleMood`).
- **Rekomendasi Solusi:**
  - Hapus interaksi toggle langsung dari halaman detail.
  - Tampilkan **hanya mood aktif milik film tersebut** dalam bentuk badge elegan:
    ```tsx
    <div className="flex flex-wrap gap-2">
      {movie.moods.map((mood) => (
        <Badge key={mood} variant="analysis" size="sm">
          {mood}
        </Badge>
      ))}
    </div>
    ```

#### C. Edit Metadata sebagai Sentral Manajemen Mood:
- Form modal `EditMovieModal.tsx` menjadi satu-satunya tempat resmi untuk menambah dan melepas mood pada film yang sudah tersimpan.
- Di dalam modal edit, kurator dapat memilih chip mood, menambah custom mood via `MoodManagerModal`, dan menyimpannya secara atomik bersama metadata lainnya.

---

## 7. Cross-Feature Dependencies

Tabel matriks dampak pembaruan Phase 17 terhadap fitur-fitur yang sudah ada:

| Fitur Terkait | Entitas Basis Data | Potensi Dampak / Risiko | Tindakan Pencegahan yang Wajib Diterapkan |
|---|---|---|---|
| **Watch Sources (Phase 16)** | `public.movie_watch_sources` | Terhapus jika film di-reinsert via delete-insert. | Update metadata WAJIB menggunakan perintah `UPDATE` murni pada `public.movies` berdasarkan `id`. |
| **Legacy `watch_url`** | `public.movies.watch_url` | Tertimpa atau ter-reset menjadi NULL saat metadata diedit. | Server Action `updateMovieMetadata` tidak boleh menyentuh atau mengubah kolom `watch_url`. Kolom ini tetap diatur secara eksklusif oleh Server Actions Phase 16. |
| **Creator Archive & Watch Logs** | `public.watch_logs`, `movies.status` | Status `'watched'` ter-reset menjadi `'unwatched'`. | Operasi update metadata dilarang memodifikasi kolom `status`. Status film harus tetap dipertahankan. |
| **Personal Journal & Notes (Phase 14)** | `journal_entries`, `personal_notes` | Terhapus cascading jika ID film berganti. | ID film (`id UUID`) bersifat immutable; update hanya memodifikasi kolom atribut teks. |
| **Movie Bank Filter & Sort** | Client-side filter di `BankView.tsx` | Kegagalan pencarian jika judul diubah. | Filter memoized di `BankView` tetap membaca properti `title` dan ditambahkan pengecekan `originalTitle`. |
| **TMDB Integration** | `src/lib/tmdb.ts` | Rate limit atau token tidak terpasang. | Penanganan error graceful jika token TMDB tidak terpasang; fungsi fallback ke editing manual. |

---

## 8. Database & Migration Impact

### 8.1 Skema SQL yang Diperlukan (Phase 17.1)
Untuk mendukung metadata yang dapat diedit dan transliterasi judul, migrasi SQL baru (`20261125000000_phase17_metadata_enhancement.sql`) akan menambahkan:

```sql
-- 1. Tambah kolom original_title dan original_language
ALTER TABLE public.movies
  ADD COLUMN IF NOT EXISTS original_title TEXT NULL CHECK (original_title IS NULL OR (char_length(trim(original_title)) >= 1 AND char_length(original_title) <= 200)),
  ADD COLUMN IF NOT EXISTS original_language TEXT NULL CHECK (original_language IS NULL OR char_length(original_language) <= 10);

-- 2. Index untuk pencarian judul asli
CREATE INDEX IF NOT EXISTS movies_user_original_title_idx 
  ON public.movies (user_id, lower(trim(original_title))) 
  WHERE original_title IS NOT NULL;

-- 3. Atomic RPC: update_movie_metadata
CREATE OR REPLACE FUNCTION public.update_movie_metadata(
  p_movie_id UUID,
  p_title TEXT,
  p_original_title TEXT DEFAULT NULL,
  p_release_year INTEGER DEFAULT NULL,
  p_runtime INTEGER DEFAULT NULL,
  p_synopsis TEXT DEFAULT '',
  p_poster_path TEXT DEFAULT NULL,
  p_mood_ids UUID[] DEFAULT ARRAY[]::UUID[]
)
RETURNS public.movies
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, auth, pg_temp
AS $$
...
```

### 8.2 Analisis Kompatibilitas Mundur (*Backward Compatibility*)
- Penambahan kolom bersifat `NULLABLE`, sehingga seluruh record film yang ada di database saat ini tetap valid tanpa memerlukan migrasi data destruktif.
- Indeks unik lama (`movies_user_tmdb_unique` dan `movies_user_title_year_unique`) tetap aktif dan melindungi integritas data.

---

## 9. Testing & Quality Coverage

### 9.1 Status Pengujian Terkini
- **Total Tests:** 246 tests (100% passing dalam ~647 ms).
- **TypeScript:** 0 compilation errors (`npx tsc --noEmit`).
- **ESLint:** 0 errors, 0 warnings.
- **Production Build:** Next.js 16.3.6 (Turbopack) sukses mengompilasi 19 rute.

### 9.2 Klasifikasi Kategori Pengujian
1. **Teruji Secara Unit / Statis:**
   - Validasi input film baru (`validateMovieInput`).
   - Normalisasi respons TMDB (`normalizeTmdbMovie`, `normalizeTmdbDetail`, `parseReleaseYear`, `buildPosterUrl`).
   - Validasi nama dan slug mood (`validateMoodName`, `generateMoodSlug`).
2. **Teruji Melalui Simulasi In-Memory:**
   - Multi-source lifecycle, dual-write consistency, dan suksesi primary.
   - Filter mood dan sorting di Movie Bank (`tests/bank_archive_phase6.test.mjs`).
3. **Belum Memiliki Test (Gap Area Phase 17):**
   - ⚠️ Server Action `updateMovieMetadata` (belum dibuat).
   - ⚠️ Server Action `refreshMovieFromTmdb` (belum dibuat).
   - ⚠️ Penanganan judul non-Latin (CJK / Hangul) dan penyimpanan `original_title`.
   - ⚠️ Komponen baru `EditMovieModal` dan `MoodDropdownFilter`.
   - ⚠️ Asersi test lama: `tests/phase15_batch2_cinema.test.mjs:55` menguji `content.includes('MoodChips')` pada `BankView.tsx`. Refactor dropdown harus memastikan nama komponen atau fungsionalitas `MoodChips` tetap harmonis agar test tidak gagal.

---

## 10. Identified Risks & Mitigations

| Kode | Kategori | Deskripsi Risiko | Tingkat Keparahan | Solusi Mitigasi |
|:---:|---|---|:---:|---|
| **R-01** | Database Integrity | Pelanggaran indeks unik `movies_user_title_year_unique` saat kurator mengedit judul film manual menjadi sama dengan film lain. | **MEDIUM** | Tangani kode error `23505` pada `mapMovieRpcError()` dengan pesan ramah: *"Film dengan judul dan tahun tersebut sudah ada di Kabin Anda."* |
| **R-02** | User Experience | Fitur "Refresh from TMDB" menimpa sinopsis kustom atau poster yang sengaja diedit kurator. | **MEDIUM** | Berikan dialog konfirmasi sebelum refresh TMDB: *"Data judul, sinopsis, dan poster akan diperbarui mengikuti basis data TMDB. Lanjutkan?"* |
| **R-03** | Data Loss | Relasi mood, watch logs, atau watch sources terhapus saat metadata diperbarui. | **HIGH (CRITICAL)** | Gunakan atomic RPC `update_movie_metadata` dengan operasi `UPDATE` berbasis UUID film yang ada. Jangan pernah melakukan delete-insert pada baris `movies`. |
| **R-04** | TMDB Rate Limit | Panggilan refresh TMDB berulang kali memicu HTTP 429 atau token timeout. | **LOW** | Terapkan client-side loading state, cooldown tombol 3 detik, dan `AbortSignal.timeout(8000)` yang sudah terstandarisasi di `src/lib/tmdb.ts`. |
| **R-05** | Regression Testing | Pengubahan baris MoodChips di `BankView.tsx` menyebabkan kegagalan asersi regex pada `tests/phase15_batch2_cinema.test.mjs`. | **LOW** | Bungkus selector mood dropdown baru dengan tetap mempertahankan elemen semantik MoodChips di dalamnya atau sesuaikan asersi pengujian secara proporsional. |

---

## 11. Recommended Implementation Architecture

Berikut adalah arsitektur teknis lengkap yang direkomendasikan untuk implementasi Phase 17:

### 11.1 Tipe Data Baru (`src/types/index.ts` & `src/types/movie.ts`)
```typescript
export interface Movie {
  id: string;
  tmdbId: number | null;
  title: string;
  originalTitle?: string | null;      // <-- Kolom baru Phase 17
  originalLanguage?: string | null;   // <-- Kolom baru Phase 17
  year: number | string;
  runtime: number | string;
  moods: string[];
  synopsis: string;
  watchUrl: string;
  done: boolean;
  log?: WatchLog;
  posterUrl?: string | null;
  posterPath?: string | null;
  watchSources?: WatchSource[];
  watchSourceSync?: WatchSourceSyncStatus;
}

export interface UpdateMovieInput {
  id: string;
  title: string;
  originalTitle?: string | null;
  year?: number | string;
  runtime?: number | string;
  synopsis?: string;
  posterPath?: string | null;
  moods: string[];
}
```

### 11.2 Server Actions Baru di `src/lib/movies.ts`
1. `updateMovieMetadata(input: UpdateMovieInput): Promise<Movie>`:
   - Validasi input (judul wajib, sanitasi tahun/runtime, minimal 1 mood).
   - Memanggil atomic RPC `update_movie_metadata`.
   - Revalidate path `/`, `/bank`, `/archive`, dan `/bank/${id}`.
2. `refreshMovieFromTmdb(movieId: string): Promise<Movie>`:
   - Cek `movie.tmdb_id`. Jika tidak ada, tolak dengan pesan edukatif.
   - Panggil `getTmdbMovieDetail(tmdbId)`.
   - Update metadata film di database.
   - Pertahankan mood, watch sources, dan logs yang ada.

### 11.3 Komponen Antarmuka Baru
1. `src/components/EditMovieModal.tsx`:
   - Modal responsif (desktop dialog & mobile drawer) dengan form 4 grup.
   - Menyediakan tombol "Sinkronkan dari TMDB" untuk film yang memiliki `tmdb_id`.
2. `src/components/MoodDropdownFilter.tsx`:
   - Pengganti baris chip permanen di `BankView.tsx`.
   - Menampilkan tombol dropdown kompak dengan counter filter aktif dan popover pilihan mood.

---

## 12. Proposed Workstreams (Phase 17.1 – 17.4)

Pengerjaan Phase 17 direkomendasikan dibagi ke dalam 4 workstream terstruktur:

```mermaid
flowchart LR
    W1["Phase 17.1\nDatabase & Backend Services\n- SQL Migration (original_title)\n- RPC update_movie_metadata\n- Server Actions updateMovie"]
    W2["Phase 17.2\nTMDB Refresh & Transliteration\n- Service refreshMovieFromTmdb\n- Title mapping logic\n- Non-latin fallback"]
    W3["Phase 17.3\nUI/UX Integration\n- EditMovieModal\n- MovieDetailView refactor\n- BankView Mood Dropdown"]
    W4["Phase 17.4\nTesting & Verification\n- Regression test suites\n- Integration audit\n- Release preparation"]

    W1 --> W2 --> W3 --> W4
```

- **Phase 17.1 — Database Migration & Backend Core:**
  - Buat migration `20261125000000_phase17_metadata_enhancement.sql`.
  - Tambah kolom `original_title` dan `original_language` pada `public.movies`.
  - Buat RPC `update_movie_metadata`.
  - Buat Server Action `updateMovieMetadata` dan perbarui `addMovie`.
- **Phase 17.2 — TMDB Refresh & Transliteration Helper:**
  - Buat Server Action `refreshMovieFromTmdb`.
  - Implementasikan logika deteksi judul non-Latin dan auto-fill `original_title` dari respons TMDB.
- **Phase 17.3 — UI/UX Integration (Edit Modal & Mood Dropdown):**
  - Implementasikan komponen `EditMovieModal.tsx`.
  - Tambahkan tombol "Edit Metadata" di `MovieDetailView.tsx`.
  - Ubah tampilan mood di `MovieDetailView.tsx` menjadi read-only badges (hapus inline toggle).
  - Ubah filter mood di `BankView.tsx` menjadi compact dropdown filter.
  - Tampilkan `original_title` sebagai subjudul di `PosterCover` dan kartu film.
- **Phase 17.4 — Integration Testing, Regression & Final Verification:**
  - Tambahkan test suite regresi untuk edit metadata, TMDB refresh, judul non-Latin, dan dropdown filter mood.
  - Verifikasi seluruh pipeline (`npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`).

---

## 13. Final Verdict

### **VERDICT: PASS WITH CONDITIONS**

Arsitektur sistem MOCAB saat ini berada dalam kondisi prima (246/246 tests passing, build bersih, linting bersih), dan siap untuk menerima penambahan fitur Phase 17. 

Persetujuan diberikan dengan **3 Prasyarat Arsitektural (Conditions)**:
1. **Prasyarat Skema Database:** Wajib membuat migration baru untuk menambahkan kolom `original_title` dan `original_language` pada tabel `public.movies` sebelum mengimplementasikan transliterasi dan form edit.
2. **Prasyarat Atomisitas Update:** Operasi pengeditan metadata dan pembaruan relasi mood film wajib dibungkus dalam satu RPC PostgreSQL atomik (`update_movie_metadata`) untuk mencegah *race condition* atau data anak yang terputus.
3. **Prasyarat Preservasi Relasi:** Operasi refresh metadata dari TMDB tidak boleh melakukan *cascading delete* atau menimpa tabel anak (`movie_moods`, `watch_logs`, `movie_watch_sources`, `journal_entries`, `personal_notes`).

---
*Laporan audit ini disusun secara independen dan objektif dalam mode READ-ONLY tanpa melakukan modifikasi kode aplikasi, perubahan skema database, staging, commit, push, atau deployment.*
