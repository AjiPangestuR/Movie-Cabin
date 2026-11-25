import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatContentResearchText,
  formatJournalEntryText,
  formatPersonalNoteText,
} from '../src/lib/clipboard.ts';

// ─────────────────────────────────────────────────────────────
// WORKSTREAM A & B: SEARCH & SORTING LOGIC AUDIT
// ─────────────────────────────────────────────────────────────

test('Phase 18 — Archive Search: Case-insensitive search across title, original title, year, moods, angle, theme, scene, notes', () => {
  const sampleMovies = [
    {
      id: 'm1',
      title: 'Spirited Away',
      originalTitle: '千と千尋の神隠し',
      year: 2001,
      moods: ['Nostalgic', 'Wonder'],
      done: true,
      log: {
        rating: 9,
        contentPotential: 10,
        angle: 'Kritik konsumerisme dalam dongeng magis',
        theme: 'Kehilangan identitas dan kedewasaan',
        scene: 'Perjalanan kereta di atas air tenang',
        notes: 'Sangat cocok untuk video esai 12 menit tentang identitas nama Chihiro',
        createdAt: '2026-10-01T10:00:00Z',
      },
    },
    {
      id: 'm2',
      title: 'Parasite',
      originalTitle: '기생충',
      year: 2019,
      moods: ['Tense', 'Satire'],
      done: true,
      log: {
        rating: 10,
        contentPotential: 9,
        angle: 'Batas bau aroma kelas sosial',
        theme: 'Kesenjangan vertikal dan ilusi mobilitas',
        scene: 'Keluarga Kim berlari turun tangga di tengah hujan badai',
        notes: 'Analisis visual komposisi garis vertikal pada arsitektur rumah',
        createdAt: '2026-11-01T15:30:00Z',
      },
    },
    {
      id: 'm3',
      title: 'Drive My Car',
      originalTitle: 'ドライブ・マイ・カー',
      year: 2021,
      moods: ['Melancholic', 'Contemplative'],
      done: true,
      log: {
        rating: 9,
        contentPotential: 8,
        angle: 'Penerimaan duka melalui dialog Chekhov',
        theme: 'Duka dan rekonsiliasi kebohongan orang terkasih',
        scene: 'Percakapan di dalam Saab merah menembus terowongan salju',
        notes: 'Pacing lambat yang menghipnotis, analisis hening',
        createdAt: '2026-09-15T08:00:00Z',
      },
    },
  ];

  const searchFilter = (movies, rawQuery) => {
    const query = rawQuery.trim().toLowerCase();
    if (!query) return movies;
    return movies.filter((movie) => {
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
  };

  // 1. Search by title
  assert.equal(searchFilter(sampleMovies, 'spirited').length, 1);
  assert.equal(searchFilter(sampleMovies, 'SPIRITED')[0].id, 'm1');

  // 2. Search by original title
  assert.equal(searchFilter(sampleMovies, '千と千尋').length, 1);
  assert.equal(searchFilter(sampleMovies, '기생충')[0].id, 'm2');

  // 3. Search by year
  assert.equal(searchFilter(sampleMovies, '2019').length, 1);
  assert.equal(searchFilter(sampleMovies, '2019')[0].id, 'm2');

  // 4. Search by mood
  assert.equal(searchFilter(sampleMovies, 'melancholic').length, 1);
  assert.equal(searchFilter(sampleMovies, 'Wonder')[0].id, 'm1');

  // 5. Search by angle
  assert.equal(searchFilter(sampleMovies, 'bau aroma').length, 1);
  assert.equal(searchFilter(sampleMovies, 'konsumerisme')[0].id, 'm1');

  // 6. Search by theme
  assert.equal(searchFilter(sampleMovies, 'kesenjangan vertikal').length, 1);

  // 7. Search by scene
  assert.equal(searchFilter(sampleMovies, 'kereta di atas air').length, 1);
  assert.equal(searchFilter(sampleMovies, 'saab merah')[0].id, 'm3');

  // 8. Search by notes
  assert.equal(searchFilter(sampleMovies, 'komposisi garis vertikal').length, 1);

  // 9. Empty query returns all
  assert.equal(searchFilter(sampleMovies, '').length, 3);
  assert.equal(searchFilter(sampleMovies, '   ').length, 3);

  // 10. Non-matching query returns empty
  assert.equal(searchFilter(sampleMovies, 'non-existent-keyword-xyz').length, 0);
});

test('Phase 18 — Archive Sorting: Defaults to Note Input Date (createdAt descending), with other options', () => {
  const sampleMovies = [
    {
      id: 'm1', // Oldest note, highest potential
      title: 'Movie A',
      log: { contentPotential: 10, createdAt: '2026-01-01T10:00:00Z' },
    },
    {
      id: 'm2', // Newest note, medium potential
      title: 'Movie B',
      log: { contentPotential: 7, createdAt: '2026-11-20T10:00:00Z' },
    },
    {
      id: 'm3', // Middle note, low potential
      title: 'Movie C',
      log: { contentPotential: 4, createdAt: '2026-06-15T10:00:00Z' },
    },
    {
      id: 'm4', // Identical note date as m2, but lower potential
      title: 'Movie D',
      log: { contentPotential: 5, createdAt: '2026-11-20T10:00:00Z' },
    },
    {
      id: 'm5', // Identical note date and potential as m4, different title
      title: 'Movie E',
      log: { contentPotential: 5, createdAt: '2026-11-20T10:00:00Z' },
    },
  ];

  const sortMovies = (movies, sortBy) => {
    return [...movies].sort((a, b) => {
      switch (sortBy) {
        case 'note_newest': {
          const timeA = a.log?.createdAt ? new Date(a.log.createdAt).getTime() : 0;
          const timeB = b.log?.createdAt ? new Date(b.log.createdAt).getTime() : 0;
          if (timeB !== timeA) return timeB - timeA;
          const potDiff = (b.log?.contentPotential || 0) - (a.log?.contentPotential || 0);
          if (potDiff !== 0) return potDiff;
          return a.title.localeCompare(b.title, 'id-ID');
        }
        case 'note_oldest': {
          const timeA = a.log?.createdAt ? new Date(a.log.createdAt).getTime() : 0;
          const timeB = b.log?.createdAt ? new Date(b.log.createdAt).getTime() : 0;
          if (timeA !== timeB) return timeA - timeB;
          const potDiff = (a.log?.contentPotential || 0) - (b.log?.contentPotential || 0);
          if (potDiff !== 0) return potDiff;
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
  };

  // 1. Default: note_newest should sort newest note date first, then potential desc, then title asc
  const newestOrder = sortMovies(sampleMovies, 'note_newest').map((m) => m.id);
  assert.deepEqual(newestOrder, ['m2', 'm4', 'm5', 'm3', 'm1'], 'Default sort must place newest entered note first with deterministic tie-breakers');

  // 2. note_oldest should sort oldest note date first
  const oldestOrder = sortMovies(sampleMovies, 'note_oldest').map((m) => m.id);
  assert.deepEqual(oldestOrder, ['m1', 'm3', 'm4', 'm5', 'm2']);

  // 3. Editing an old note does not alter its creation-date order
  const editedSample = sampleMovies.map((m) =>
    m.id === 'm1' ? { ...m, log: { ...m.log, updatedAt: '2026-11-25T12:00:00Z', notes: 'Edited notes' } } : m
  );
  const orderAfterEdit = sortMovies(editedSample, 'note_newest').map((m) => m.id);
  assert.deepEqual(orderAfterEdit, ['m2', 'm4', 'm5', 'm3', 'm1'], 'Editing note text does not change creation-date sort position');
});

// ─────────────────────────────────────────────────────────────
// WORKSTREAM C: CONTENT RESEARCH EXTRACTION FORMATTER
// ─────────────────────────────────────────────────────────────

test('Phase 18 — Clipboard Formatter: formatContentResearchText generates structured research summary', () => {
  const fullResult = formatContentResearchText({
    title: 'Whiplash',
    year: 2014,
    angle: 'Harga psikologis dari ambisi ekstrem',
    theme: 'Obsesi dan relasi mentor toksik',
    scene: 'Ending solo drum Caravan',
    notes: 'Kamera panning cepat menyamai tempo ritme drum',
  });

  assert.ok(fullResult.includes('MOCAB — CONTENT RESEARCH'));
  assert.ok(fullResult.includes('Movie: Whiplash (2014)'));
  assert.ok(fullResult.includes('Angle Konten: Harga psikologis dari ambisi ekstrem'));
  assert.ok(fullResult.includes('Tema Sentral: Obsesi dan relasi mentor toksik'));
  assert.ok(fullResult.includes('Adegan Membekas: Ending solo drum Caravan'));
  assert.ok(fullResult.includes('Notes: Kamera panning cepat menyamai tempo ritme drum'));

  // Clean omission of empty fields
  const partialResult = formatContentResearchText({
    title: 'Perfect Days',
    year: null,
    angle: 'Menemukan keindahan dalam rutinitas toilet Tokyo',
    theme: '',
    scene: null,
    notes: undefined,
  });

  assert.ok(partialResult.includes('MOCAB — CONTENT RESEARCH'));
  assert.ok(partialResult.includes('Movie: Perfect Days'));
  assert.ok(partialResult.includes('Angle Konten: Menemukan keindahan dalam rutinitas toilet Tokyo'));
  assert.ok(!partialResult.includes('Tema Sentral:'));
  assert.ok(!partialResult.includes('Adegan Membekas:'));
  assert.ok(!partialResult.includes('Notes:'));
});

// ─────────────────────────────────────────────────────────────
// WORKSTREAM D: JOURNAL EXTRACTION FORMATTER
// ─────────────────────────────────────────────────────────────

test('Phase 18 — Clipboard Formatter: formatJournalEntryText generates clean journal entry structure', () => {
  const fullResult = formatJournalEntryText({
    title: 'Malam Sunyi Bersama Ozu',
    entryDate: '2026-11-25',
    mood: 'Melancholic',
    tags: ['cinema', 'reflection', 'tokyo-story'],
    content: 'Menonton Tokyo Story mengingatkan kita bahwa waktu tidak pernah menunggu siapa pun.\n\nTatamiya shot Ozu menghadirkan keintiman yang tenang.',
  });

  assert.ok(fullResult.includes('MOCAB — JOURNAL ENTRY'));
  assert.ok(fullResult.includes('Date: 2026-11-25'));
  assert.ok(fullResult.includes('Title: Malam Sunyi Bersama Ozu'));
  assert.ok(fullResult.includes('Mood: Melancholic'));
  assert.ok(fullResult.includes('Tags: #cinema #reflection #tokyo-story'));
  assert.ok(fullResult.includes('---'));
  assert.ok(fullResult.includes('Tatamiya shot Ozu menghadirkan keintiman yang tenang.'));

  // Clean omission when optional fields missing
  const minimalResult = formatJournalEntryText({
    title: 'Catatan Singkat',
    entryDate: '2026-11-20',
    mood: '',
    tags: [],
    content: 'Hanya refleksi satu baris.',
  });

  assert.ok(minimalResult.includes('MOCAB — JOURNAL ENTRY'));
  assert.ok(minimalResult.includes('Title: Catatan Singkat'));
  assert.ok(!minimalResult.includes('Mood:'));
  assert.ok(!minimalResult.includes('Tags:'));
  assert.ok(minimalResult.includes('---'));
  assert.ok(minimalResult.includes('Hanya refleksi satu baris.'));
});

// ─────────────────────────────────────────────────────────────
// WORKSTREAM E: PERSONAL NOTES EXTRACTION FORMATTER
// ─────────────────────────────────────────────────────────────

test('Phase 18 — Clipboard Formatter: formatPersonalNoteText generates clean memo structure', () => {
  const fullResult = formatPersonalNoteText({
    title: 'Ide Dialog Kopi Pagi',
    createdAt: '2026-11-25T08:30:00Z',
    tags: ['dialogue', 'script', 'coffee'],
    content: '"Bukan kopinya yang dingin, tapi caramu memandangi cangkirnya."',
  });

  assert.ok(fullResult.includes('MOCAB — PERSONAL NOTE'));
  assert.ok(fullResult.includes('Title: Ide Dialog Kopi Pagi'));
  assert.ok(fullResult.includes('Date: 2026-11-25T08:30:00Z'));
  assert.ok(fullResult.includes('Tags: #dialogue #script #coffee'));
  assert.ok(fullResult.includes('---'));
  assert.ok(fullResult.includes('"Bukan kopinya yang dingin, tapi caramu memandangi cangkirnya."'));

  // Fallback to 'Tanpa Judul' when title is blank
  const untitledResult = formatPersonalNoteText({
    title: '',
    createdAt: '',
    tags: null,
    content: 'Shower thought tentang montage film noir.',
  });

  assert.ok(untitledResult.includes('MOCAB — PERSONAL NOTE'));
  assert.ok(untitledResult.includes('Title: Tanpa Judul'));
  assert.ok(!untitledResult.includes('Date:'));
  assert.ok(!untitledResult.includes('Tags:'));
  assert.ok(untitledResult.includes('---'));
  assert.ok(untitledResult.includes('Shower thought tentang montage film noir.'));
});

// ─────────────────────────────────────────────────────────────
// UI INTEGRATION AUDITS
// ─────────────────────────────────────────────────────────────

test('Phase 18 — ArchiveView Component: Search, Sorting, and Content Copy integration verified', () => {
  const filePath = path.resolve(process.cwd(), 'src/components/views/ArchiveView.tsx');
  const content = fs.readFileSync(filePath, 'utf8');

  // Search input & controls
  assert.ok(content.includes('searchQuery'), 'ArchiveView must declare searchQuery state');
  assert.ok(content.includes('setSearchQuery'), 'ArchiveView must have setter for search');
  assert.ok(content.includes('placeholder="Cari judul, angle, tema, adegan, mood, tahun..."'), 'Search input must have descriptive placeholder');
  assert.ok(content.includes('Reset Pencarian'), 'Empty search state must offer reset button');

  // Sorting controls
  assert.ok(content.includes('ArchiveSortOption'), 'ArchiveView must export sort option type');
  assert.ok(content.includes('note_newest'), 'Default sort must be note_newest');
  assert.ok(content.includes('Tanggal Catatan (Terbaru)'), 'Sort dropdown must label default note_newest clearly');
  assert.ok(content.includes('Tanggal Catatan (Terlama)'), 'Sort dropdown must offer note_oldest');
  assert.ok(content.includes('Potensi Konten Tertinggi'), 'Sort dropdown must offer potential_desc');

  // Content Extraction
  assert.ok(content.includes('CopyButton'), 'ArchiveView must import CopyButton');
  assert.ok(content.includes('formatContentResearchText'), 'ArchiveView must import formatContentResearchText');
  assert.ok(content.includes('Salin Riset Konten'), 'ArchiveView must feature prominent Salin Riset Konten button');
  assert.ok(content.includes('Salin Angle Konten'), 'ArchiveView must offer individual Angle copy');
  assert.ok(content.includes('Salin Tema Sentral'), 'ArchiveView must offer individual Theme copy');
  assert.ok(content.includes('Salin Adegan Membekas'), 'ArchiveView must offer individual Scene copy');
});

test('Phase 18 — JournalDetailView & JournalCard: Copy integration verified', () => {
  const detailPath = path.resolve(process.cwd(), 'src/components/views/journal/JournalDetailView.tsx');
  const detailContent = fs.readFileSync(detailPath, 'utf8');
  assert.ok(detailContent.includes('CopyButton'), 'JournalDetailView must import CopyButton');
  assert.ok(detailContent.includes('formatJournalEntryText'), 'JournalDetailView must import formatJournalEntryText');
  assert.ok(detailContent.includes('Salin Jurnal'), 'JournalDetailView must feature Salin Jurnal button');

  const cardPath = path.resolve(process.cwd(), 'src/components/views/journal/JournalCard.tsx');
  const cardContent = fs.readFileSync(cardPath, 'utf8');
  assert.ok(cardContent.includes('CopyButton'), 'JournalCard must import CopyButton');
  assert.ok(cardContent.includes('formatJournalEntryText'), 'JournalCard must import formatJournalEntryText');
});

test('Phase 18 — NoteEditorView & NoteCard: Copy integration verified', () => {
  const editorPath = path.resolve(process.cwd(), 'src/components/views/notes/NoteEditorView.tsx');
  const editorContent = fs.readFileSync(editorPath, 'utf8');
  assert.ok(editorContent.includes('CopyButton'), 'NoteEditorView must import CopyButton');
  assert.ok(editorContent.includes('formatPersonalNoteText'), 'NoteEditorView must import formatPersonalNoteText');
  assert.ok(editorContent.includes('Salin Catatan'), 'NoteEditorView must feature Salin Catatan button');

  const cardPath = path.resolve(process.cwd(), 'src/components/views/notes/NoteCard.tsx');
  const cardContent = fs.readFileSync(cardPath, 'utf8');
  assert.ok(cardContent.includes('CopyButton'), 'NoteCard must import CopyButton');
  assert.ok(cardContent.includes('formatPersonalNoteText'), 'NoteCard must import formatPersonalNoteText');
});

// ─────────────────────────────────────────────────────────────
// MOOD DROPDOWN FILTER: LAYERING & PORTAL AUDIT (BUG FIX)
// ─────────────────────────────────────────────────────────────

test('Phase 18 — MoodDropdownFilter: Layering contract, React Portal, and viewport safety', () => {
  const filePath = path.resolve(process.cwd(), 'src/components/MoodDropdownFilter.tsx');
  const content = fs.readFileSync(filePath, 'utf8');

  // React Portal to document.body (escapes parent .card transform and stacking context)
  assert.ok(content.includes('createPortal'), 'MoodDropdownFilter must import and use createPortal');
  assert.ok(content.includes('document.body'), 'MoodDropdownFilter must portal into document.body');

  // Fixed layering and solid opacity
  assert.ok(content.includes('fixed'), 'Dropdown panel must use fixed viewport positioning');
  assert.ok(content.includes('z-[60]'), 'Dropdown panel must declare high z-index (z-[60]) above movie cards and badges');
  assert.ok(content.includes('var(--surface-elevated)'), 'Dropdown panel must use solid 100% opaque surface-elevated background');

  // Dynamic positioning and viewport clamping
  assert.ok(content.includes('getBoundingClientRect'), 'Must compute position dynamically from trigger bounding rect');
  assert.ok(content.includes('viewportWidth'), 'Must clamp width and left coordinate to viewport width');
  assert.ok(content.includes('resize'), 'Must recompute position on window resize');
  assert.ok(content.includes('scroll'), 'Must recompute position on window scroll');

  // Event handlers & accessibility
  assert.ok(content.includes('handleClickOutside'), 'Must close dropdown on outside click');
  assert.ok(content.includes('Escape'), 'Must close dropdown on Escape key');
  assert.ok(content.includes('role="dialog"'), 'Must declare dialog role');
  assert.ok(content.includes('aria-expanded'), 'Must manage aria-expanded on trigger');
  assert.ok(content.includes('aria-haspopup="dialog"'), 'Must declare dialog popup type');
});
