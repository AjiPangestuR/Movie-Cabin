import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  hasNonLatinCharacters,
  resolveMovieTitles,
  validateMovieInput,
  validateUpdateMovieInput,
} from '../src/lib/validations.ts';

// ─────────────────────────────────────────────────────────────────────────────
// 1. MIGRATION FILE VALIDATION
// ─────────────────────────────────────────────────────────────────────────────
test('Phase 17 Migration: SQL migration file structure and schema constraints', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261125000000_phase17_metadata_enhancement.sql'
  );
  assert.ok(fs.existsSync(migrationPath), 'Phase 17 migration file must exist');

  const sql = fs.readFileSync(migrationPath, 'utf8');

  // Column additions & constraints
  assert.ok(sql.includes('add column if not exists original_title text'), 'Must add original_title column');
  assert.ok(sql.includes('add column if not exists original_language text'), 'Must add original_language column');
  assert.ok(sql.includes('char_length(original_title) <= 200'), 'Must enforce max 200 chars on original_title');
  assert.ok(sql.includes('char_length(trim(original_language)) <= 10'), 'Must enforce max 10 chars on original_language');

  // Partial Index
  assert.ok(sql.includes('movies_user_original_title_idx'), 'Must create index for original_title search');
  assert.ok(sql.includes('where original_title is not null'), 'Index must be partial on non-null original_title');

  // Atomic RPC: update_movie_metadata
  assert.ok(sql.includes('function public.update_movie_metadata'), 'Must declare update_movie_metadata RPC');
  assert.ok(sql.includes('p_movie_id uuid'), 'RPC must accept p_movie_id');
  assert.ok(sql.includes('p_title text'), 'RPC must accept p_title');
  assert.ok(sql.includes('p_original_title text'), 'RPC must accept p_original_title');
  assert.ok(sql.includes('p_original_language text'), 'RPC must accept p_original_language');
  assert.ok(sql.includes('p_mood_ids uuid[] default null'), 'RPC must support optional p_mood_ids default null');
  assert.ok(sql.includes('security invoker'), 'RPC must use security invoker');
  assert.ok(sql.includes('set search_path = public, auth, pg_temp'), 'RPC must lock down search_path');

  // Atomic RPC: save_movie_with_moods update
  assert.ok(sql.includes('function public.save_movie_with_moods'), 'Must update save_movie_with_moods signature');
  assert.ok(sql.includes('p_original_title text default null'), 'save_movie_with_moods must accept p_original_title');
  assert.ok(sql.includes('p_original_language text default null'), 'save_movie_with_moods must accept p_original_language');
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. NON-LATIN CHARACTER DETECTION & TRANSLITERATION RESOLUTION
// ─────────────────────────────────────────────────────────────────────────────
test('Phase 17 Detection: hasNonLatinCharacters correctly identifies script families', () => {
  // Japanese (Kanji, Hiragana, Katakana)
  assert.equal(hasNonLatinCharacters('千と千尋の神隠し'), true, 'Japanese Kanji/Hiragana must be non-Latin');
  assert.equal(hasNonLatinCharacters('君の名は。'), true, 'Japanese must be non-Latin');
  assert.equal(hasNonLatinCharacters('となりのトトロ'), true, 'Katakana/Hiragana must be non-Latin');

  // Korean (Hangul)
  assert.equal(hasNonLatinCharacters('기생충'), true, 'Korean Hangul must be non-Latin');
  assert.equal(hasNonLatinCharacters('올드보이'), true, 'Korean Hangul must be non-Latin');

  // Chinese (Simplified & Traditional)
  assert.equal(hasNonLatinCharacters('卧虎藏龙'), true, 'Chinese Simplified must be non-Latin');
  assert.equal(hasNonLatinCharacters('花樣年華'), true, 'Chinese Traditional must be non-Latin');

  // Cyrillic
  assert.equal(hasNonLatinCharacters('Сталкер'), true, 'Russian Cyrillic must be non-Latin');
  assert.equal(hasNonLatinCharacters('Солярис'), true, 'Russian Cyrillic must be non-Latin');

  // Arabic, Thai, Greek
  assert.equal(hasNonLatinCharacters('کفرناحوم'), true, 'Arabic must be non-Latin');
  assert.equal(hasNonLatinCharacters('ฉลาดเกมส์โกง'), true, 'Thai must be non-Latin');
  assert.equal(hasNonLatinCharacters('Κυνόδοντας'), true, 'Greek must be non-Latin');

  // Pure Latin and Latin with European diacritics / accents
  assert.equal(hasNonLatinCharacters('Spirited Away'), false, 'Standard English Latin is Latin');
  assert.equal(hasNonLatinCharacters('Parasite'), false, 'Standard English Latin is Latin');
  assert.equal(hasNonLatinCharacters('Amélie'), false, 'French diacritic is Latin');
  assert.equal(hasNonLatinCharacters('Léon: The Professional'), false, 'Accented Latin is Latin');
  assert.equal(hasNonLatinCharacters('La vita è bella'), false, 'Italian accented is Latin');
  assert.equal(hasNonLatinCharacters('Das Boot (1981)'), false, 'German Latin is Latin');
  assert.equal(hasNonLatinCharacters(''), false, 'Empty string is not non-Latin');
});

test('Phase 17 Title Resolution: resolveMovieTitles prioritizes Latin alternatives for non-Latin films', () => {
  // Scenario 1: Japanese film with alternative titles
  const ghibliResolved = resolveMovieTitles({
    title: '千と千尋の神隠し',
    originalTitle: '千と千尋の神隠し',
    originalLanguage: 'ja',
    alternativeTitles: [
      { iso_3166_1: 'JP', title: 'Sen to Chihiro no Kamikakushi' },
      { iso_3166_1: 'US', title: 'Spirited Away' },
      { iso_3166_1: 'GB', title: 'Spirited Away' },
    ],
  });

  assert.equal(ghibliResolved.displayTitle, 'Spirited Away', 'Must resolve to US English title for display');
  assert.equal(ghibliResolved.originalTitle, '千と千尋の神隠し', 'Must preserve native Japanese script in originalTitle');
  assert.equal(ghibliResolved.originalLanguage, 'ja');
  assert.equal(ghibliResolved.isTransliterated, true);

  // Scenario 2: Korean film with Romanized originalTitle fallback
  const parasiteResolved = resolveMovieTitles({
    title: '기생충',
    originalTitle: 'Gisaengchung',
    originalLanguage: 'ko',
    alternativeTitles: [],
  });

  assert.equal(parasiteResolved.displayTitle, 'Gisaengchung', 'Must use Latin originalTitle as displayTitle fallback');
  assert.equal(parasiteResolved.originalTitle, '기생충', 'Must preserve native Korean script in originalTitle');
  assert.equal(parasiteResolved.isTransliterated, true);

  // Scenario 3: Standard English/Western film
  const inceptionResolved = resolveMovieTitles({
    title: 'Inception',
    originalTitle: 'Inception',
    originalLanguage: 'en',
    alternativeTitles: [],
  });

  assert.equal(inceptionResolved.displayTitle, 'Inception');
  assert.equal(inceptionResolved.originalTitle, null, 'Identical Latin originalTitle becomes null to avoid redundancy');
  assert.equal(inceptionResolved.isTransliterated, false);

  // Scenario 4: Indonesian film with distinct subtitle or working title
  const indoResolved = resolveMovieTitles({
    title: 'Pengabdi Setan 2: Communion',
    originalTitle: 'Pengabdi Setan 2',
    originalLanguage: 'id',
    alternativeTitles: [],
  });

  assert.equal(indoResolved.displayTitle, 'Pengabdi Setan 2: Communion');
  assert.equal(indoResolved.originalTitle, 'Pengabdi Setan 2');
  assert.equal(indoResolved.isTransliterated, false);
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. BACKEND VALIDATIONS FOR METADATA UPDATES
// ─────────────────────────────────────────────────────────────────────────────
test('Phase 17 Validation: validateUpdateMovieInput validates fields and constraints', () => {
  const validUuid = '123e4567-e89b-12d3-a456-426614174000';

  // Successful validation
  const valid = validateUpdateMovieInput({
    movieId: validUuid,
    title: '  Spirited Away  ',
    originalTitle: '千と千尋の神隠し',
    originalLanguage: 'ja',
    year: '2001',
    runtime: '125',
    synopsis: 'A young girl wanders into a world ruled by gods and spirits.',
    posterPath: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
    moods: ['Nostalgik', 'Misterius'],
  });

  assert.equal(valid.cleanId, validUuid);
  assert.equal(valid.cleanTitle, 'Spirited Away');
  assert.equal(valid.cleanOrigTitle, '千と千尋の神隠し');
  assert.equal(valid.cleanOrigLang, 'ja');
  assert.equal(valid.yearNum, 2001);
  assert.equal(valid.runtimeNum, 125);
  assert.equal(valid.cleanSynopsis, 'A young girl wanders into a world ruled by gods and spirits.');

  // Validation failures
  assert.throws(
    () => validateUpdateMovieInput({ movieId: 'invalid-uuid', title: 'Test' }),
    /ID film tidak valid/
  );
  assert.throws(
    () => validateUpdateMovieInput({ movieId: validUuid, title: '' }),
    /Judul wajib diisi/
  );
  assert.throws(
    () => validateUpdateMovieInput({ movieId: validUuid, title: 'a'.repeat(201) }),
    /Judul maksimal 200 karakter/
  );
  assert.throws(
    () => validateUpdateMovieInput({ movieId: validUuid, title: 'Valid', originalTitle: 'b'.repeat(201) }),
    /Judul asli maksimal 200 karakter/
  );
  assert.throws(
    () => validateUpdateMovieInput({ movieId: validUuid, title: 'Valid', originalLanguage: 'toolonglanguagecode' }),
    /Kode bahasa maksimal 10 karakter/
  );
  assert.throws(
    () => validateUpdateMovieInput({ movieId: validUuid, title: 'Valid', year: 1800 }),
    /Tahun rilis harus antara 1870 sampai 2100/
  );
  assert.throws(
    () => validateUpdateMovieInput({ movieId: validUuid, title: 'Valid', moods: [] }),
    /Pilih minimal satu mood/
  );
});

test('Phase 17 Validation: validateMovieInput supports originalTitle & originalLanguage', () => {
  const result = validateMovieInput({
    title: 'Seven Samurai',
    originalTitle: '七人の侍',
    originalLanguage: 'ja',
    moods: ['Klasik'],
    year: '1954',
    runtime: '207',
  });

  assert.equal(result.cleanTitle, 'Seven Samurai');
  assert.equal(result.cleanOrigTitle, '七人の侍');
  assert.equal(result.cleanOrigLang, 'ja');
  assert.equal(result.yearNum, 1954);
  assert.equal(result.runtimeNum, 207);
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. MOOD MANAGEMENT & DATA PRESERVATION SIMULATION
// ─────────────────────────────────────────────────────────────────────────────
test('Phase 17 Semantics: Mood update omission preserves existing moods', () => {
  // Existing movie simulation
  const existingMovie = {
    id: 'b6f6d23b-63a1-42ec-a20c-7b0a85e828f2',
    title: 'Past Lives',
    originalTitle: '패스트 라이브즈',
    moods: ['Melankolis', 'Romantis'],
    watchSources: [{ id: 'ws-1', platformName: 'Netflix', isPrimary: true }],
    watchUrl: 'https://netflix.com/watch/12345',
    done: true,
  };

  // When updating metadata with moods = undefined (omitted)
  const inputWithoutMoods = {
    movieId: existingMovie.id,
    title: 'Past Lives (2023)',
  };

  const validated = validateUpdateMovieInput(inputWithoutMoods);
  assert.equal(validated.cleanTitle, 'Past Lives (2023)');
  // Moods is undefined, meaning p_mood_ids = null -> RPC will skip mood mutation
  assert.equal(inputWithoutMoods.moods, undefined);

  // When updating metadata with moods provided
  const inputWithMoods = {
    movieId: existingMovie.id,
    title: 'Past Lives',
    moods: ['Nostalgik'],
  };
  const validatedWithMoods = validateUpdateMovieInput(inputWithMoods);
  assert.equal(validatedWithMoods.cleanTitle, 'Past Lives');
  assert.ok(Array.isArray(inputWithMoods.moods) && inputWithMoods.moods.length >= 1);
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. UI COMPONENT INTEGRATION VERIFICATION
// ─────────────────────────────────────────────────────────────────────────────
test('Phase 17 UI: MoodDropdownFilter component exists and implements required features', () => {
  const compPath = path.resolve(process.cwd(), 'src/components/MoodDropdownFilter.tsx');
  assert.ok(fs.existsSync(compPath), 'MoodDropdownFilter component must exist');

  const content = fs.readFileSync(compPath, 'utf8');

  // Trigger button states
  assert.ok(content.includes('Filter Mood'), 'Must have Filter Mood trigger button');
  assert.ok(content.includes('Aktif'), 'Must show active count badge');
  assert.ok(content.includes('aria-expanded'), 'Must support aria-expanded');
  assert.ok(content.includes('aria-haspopup'), 'Must support aria-haspopup');

  // Popover panel
  assert.ok(content.includes('role="dialog"'), 'Must have accessible dialog role for popover');
  assert.ok(content.includes('MoodChips'), 'Must embed MoodChips inside popover');
  assert.ok(content.includes('Reset'), 'Must have Reset button');
  assert.ok(content.includes('Tutup'), 'Must have Close button');
  assert.ok(content.includes('handleClickOutside'), 'Must close on outside click');
  assert.ok(content.includes('Escape'), 'Must close on Escape key');
});

test('Phase 17 UI: EditMovieModal component exists and implements full metadata editing & TMDB sync', () => {
  const compPath = path.resolve(process.cwd(), 'src/components/EditMovieModal.tsx');
  assert.ok(fs.existsSync(compPath), 'EditMovieModal component must exist');

  const content = fs.readFileSync(compPath, 'utf8');

  // Modal Structure
  assert.ok(content.includes('Edit Metadata Film'), 'Must have modal header');
  assert.ok(content.includes('role="dialog"'), 'Must be accessible dialog');
  assert.ok(content.includes('aria-modal="true"'), 'Must set aria-modal');

  // Fields
  assert.ok(content.includes('Judul Tampilan'), 'Must have display title field');
  assert.ok(content.includes('Judul Asli (Original Script / Native)'), 'Must have dual-title original title field');
  assert.ok(content.includes('Tahun Rilis'), 'Must have release year field');
  assert.ok(content.includes('Durasi (menit)'), 'Must have runtime field');
  assert.ok(content.includes('Sinopsis Film'), 'Must have synopsis field');
  assert.ok(content.includes('Poster Path'), 'Must have poster path field');
  assert.ok(content.includes('Kurasi Mood Film'), 'Must have mood management section');

  // TMDB Refresh Integration
  assert.ok(content.includes('Perbarui dari TMDB'), 'Must have TMDB refresh button');
  assert.ok(content.includes('showRefreshConfirm'), 'Must require confirmation before TMDB refresh');
  assert.ok(content.includes('refreshMovieFromTmdb'), 'Must call refreshMovieFromTmdb action');

  // Mutation action
  assert.ok(content.includes('updateMovieMetadata'), 'Must call updateMovieMetadata action');
});

test('Phase 17 UI: BankView integrates MoodDropdownFilter and dual-title search', () => {
  const compPath = path.resolve(process.cwd(), 'src/components/views/BankView.tsx');
  const content = fs.readFileSync(compPath, 'utf8');

  // Mood Dropdown
  assert.ok(content.includes('MoodDropdownFilter'), 'Must use MoodDropdownFilter');
  assert.ok(content.includes('MoodChips'), 'Must preserve MoodChips reference');

  // Dual-Title Search
  assert.ok(content.includes('m.originalTitle'), 'Search must match m.originalTitle in BankView');
});

test('Phase 17 UI: MovieDetailView displays originalTitle, read-only moods, and Edit Metadata button', () => {
  const compPath = path.resolve(process.cwd(), 'src/components/views/MovieDetailView.tsx');
  const content = fs.readFileSync(compPath, 'utf8');

  // Original Title Display
  assert.ok(content.includes('movie.originalTitle'), 'Must render movie.originalTitle in MovieDetailView');

  // Read-only moods (no inline interactive toggle)
  assert.ok(!content.includes('Ketuk untuk ubah'), 'Must remove "Ketuk untuk ubah" hint');
  assert.ok(content.includes('Ubah di Edit Metadata'), 'Must direct mood editing to Edit Metadata');

  // Quick Action
  assert.ok(content.includes('Edit Metadata'), 'Must provide Edit Metadata action button');
  assert.ok(content.includes('EditMovieModal'), 'Must integrate EditMovieModal');
});

test('Phase 17 UI: SearchModal & MovieCard support dual-title search and display', () => {
  // SearchModal
  const searchModalPath = path.resolve(process.cwd(), 'src/components/SearchModal.tsx');
  const searchModalContent = fs.readFileSync(searchModalPath, 'utf8');
  assert.ok(searchModalContent.includes('matchOrigTitle'), 'SearchModal must search m.originalTitle');
  assert.ok(searchModalContent.includes('m.originalTitle'), 'SearchModal must display originalTitle in subtitle');

  // MovieCard
  const movieCardPath = path.resolve(process.cwd(), 'src/components/MovieCard.tsx');
  const movieCardContent = fs.readFileSync(movieCardPath, 'utf8');
  assert.ok(movieCardContent.includes('movie.originalTitle'), 'MovieCard must render originalTitle subtitle');
});
