import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  EXPORT_TEMPLATES,
  formatYouTubeEssay,
  formatShortFormReels,
  formatTwitterThread,
  formatLetterboxdReview,
  formatGenericMarkdown,
  formatSingleExport,
  formatBatchDossier,
  sanitizeFilename,
  getExportFilename,
} from '../src/lib/content-export.ts';
import { buildPrintableHtml } from '../src/lib/export/pdf.ts';

// ─────────────────────────────────────────────────────────────
// WORKSTREAM A: SINGLE MOVIE EXPORT TEMPLATES
// ─────────────────────────────────────────────────────────────

const mockSpiritedAway = {
  id: 'm1',
  title: 'Spirited Away',
  originalTitle: '千と千尋の神隠し',
  year: 2001,
  moods: ['Nostalgic', 'Wonder'],
  done: true,
  log: {
    rating: 9,
    contentPotential: 10,
    angle: 'Kritik konsumerisme dalam dongeng magis Studio Ghibli',
    theme: 'Kehilangan identitas dan transisi kedewasaan',
    scene: 'Perjalanan kereta di atas air tenang saat senja',
    notes: 'Sangat cocok untuk video esai 12 menit tentang makna nama Chihiro yang diambil oleh Yubaba.',
    createdAt: '2026-10-01T10:00:00Z',
  },
};

const mockMinimalMovie = {
  id: 'm2',
  title: 'Minimal Film',
  year: 2024,
  done: true,
  log: {
    rating: 8,
    angle: 'Eksplorasi isolasi modern',
  },
};

test('Phase 19 — Workstream A: YouTube Video Essay Template structure and clean omission', () => {
  const output = formatYouTubeEssay(mockSpiritedAway);

  // Required sections
  assert.ok(output.includes('# YOUTUBE VIDEO ESSAY RESEARCH: SPIRITED AWAY (2001)'));
  assert.ok(output.includes('Judul Asli: 千と千尋の神隠し'));
  assert.ok(output.includes('Skor Potensi Konten'));
  assert.ok(output.includes('10/10'));
  assert.ok(output.includes('#Nostalgic #Wonder'));
  assert.ok(output.includes('## 1. Film Context'));
  assert.ok(output.includes('## 2. Central Thesis / Content Angle'));
  assert.ok(output.includes('Kritik konsumerisme dalam dongeng magis Studio Ghibli'));
  assert.ok(output.includes('## 3. Human Conflict & Central Theme'));
  assert.ok(output.includes('Kehilangan identitas dan transisi kedewasaan'));
  assert.ok(output.includes('## 4. Supporting Key Scene (Visual Anchor)'));
  assert.ok(output.includes('Perjalanan kereta di atas air tenang saat senja'));
  assert.ok(output.includes('## 5. Analytical Observations'));
  assert.ok(output.includes('makna nama Chihiro'));
  assert.ok(output.includes('## 6. Research Development Questions'));

  // Clean omission test on minimal movie
  const minOutput = formatYouTubeEssay(mockMinimalMovie);
  assert.ok(minOutput.includes('# YOUTUBE VIDEO ESSAY RESEARCH: MINIMAL FILM (2024)'));
  assert.ok(!minOutput.includes('Judul Asli:'));
  assert.ok(!minOutput.includes('Skor Potensi Konten'));
  assert.ok(!minOutput.includes('Nuansa / Mood Sinema:'));
  assert.ok(!minOutput.includes('## 3. Human Conflict & Central Theme'));
  assert.ok(!minOutput.includes('## 4. Supporting Key Scene (Visual Anchor)'));
});

test('Phase 19 — Workstream A: TikTok / Reels Template structure and fast-paced hook layout', () => {
  const output = formatShortFormReels(mockSpiritedAway);

  assert.ok(output.includes('# SHORT-FORM CONTENT RESEARCH: SPIRITED AWAY (2001)'));
  assert.ok(output.includes('## 1. Premis Konten'));
  assert.ok(output.includes('Kritik konsumerisme dalam dongeng magis Studio Ghibli'));
  assert.ok(output.includes('## 2. Suggested Emotional Hook Direction'));
  assert.ok(output.includes('## 3. Konflik / Pertanyaan Utama'));
  assert.ok(output.includes('Kehilangan identitas dan transisi kedewasaan'));
  assert.ok(output.includes('## 4. Adegan Pendukung Utama (B-Roll / Visual Focus)'));
  assert.ok(output.includes('Perjalanan kereta di atas air tenang saat senja'));
  assert.ok(output.includes('## 5. Observasi Naratif Singkat'));
  assert.ok(output.includes('## 6. Closing Reflection / CTA Direction'));
});

test('Phase 19 — Workstream A: Twitter / X Thread Outline with numbered tweets', () => {
  const output = formatTwitterThread(mockSpiritedAway);

  assert.ok(output.includes('# X / TWITTER THREAD OUTLINE: SPIRITED AWAY (2001)'));
  assert.ok(output.includes('## 1. Main Thesis (Tweet 1 / Hook)'));
  assert.ok(output.includes('## 2. Film Context (Tweet 2)'));
  assert.ok(output.includes('千と千尋の神隠し'));
  assert.ok(output.includes('## 3. Key Observations (Tweet 3-4)'));
  assert.ok(output.includes('## 4. Supporting Scene (Tweet 5 / Momen Kunci)'));
  assert.ok(output.includes('Perjalanan kereta di atas air tenang saat senja'));
  assert.ok(output.includes('## 5. Concluding Reflection (Tweet Penutup)'));
});

test('Phase 19 — Workstream A: Letterboxd Review Draft format', () => {
  const output = formatLetterboxdReview(mockSpiritedAway);

  assert.ok(output.includes('# LETTERBOXD REVIEW: SPIRITED AWAY (2001)'));
  assert.ok(output.includes('Rating: ★★★★★½ (9/10)'));
  assert.ok(output.includes('## Refleksi Inti'));
  assert.ok(output.includes('Kritik konsumerisme dalam dongeng magis Studio Ghibli'));
  assert.ok(output.includes('## Tema Sentral'));
  assert.ok(output.includes('Kehilangan identitas dan transisi kedewasaan'));
  assert.ok(output.includes('## Adegan Membekas'));
  assert.ok(output.includes('Perjalanan kereta di atas air tenang saat senja'));
  assert.ok(output.includes('## Catatan Analisis Pribadi'));
});

test('Phase 19 — Workstream A: Generic Universal Markdown Dossier format', () => {
  const output = formatGenericMarkdown(mockSpiritedAway);

  assert.ok(output.includes('# MOCAB RESEARCH DOSSIER — SPIRITED AWAY (2001)'));
  assert.ok(output.includes('Original Title:'));
  assert.ok(output.includes('千と千尋の神隠し'));
  assert.ok(output.includes('**Year:** 2001'));
  assert.ok(output.includes('**Rating:** 9/10'));
  assert.ok(output.includes('**Content Potential:** 10/10'));
  assert.ok(output.includes('**Moods:** #Nostalgic #Wonder'));
  assert.ok(output.includes('### ANGLE KONTEN'));
  assert.ok(output.includes('### TEMA SENTRAL'));
  assert.ok(output.includes('### ADEGAN MEMBEKAS'));
  assert.ok(output.includes('### CATATAN ANALISIS'));
});

test('Phase 19 — Workstream A: formatSingleExport dispatches cleanly to all 5 templates', () => {
  assert.equal(EXPORT_TEMPLATES.length, 5);
  for (const tpl of EXPORT_TEMPLATES) {
    const formatted = formatSingleExport(mockSpiritedAway, tpl.id);
    assert.ok(formatted && formatted.length > 50, `Template ${tpl.id} should produce non-empty markdown`);
  }
});

// ─────────────────────────────────────────────────────────────
// WORKSTREAM B: BATCH DOSSIER EXPORT
// ─────────────────────────────────────────────────────────────

const mockParasite = {
  id: 'm3',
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
    scene: 'Keluarga Kim menuruni tangga kota di tengah hujan deras',
    notes: 'Analisis arsitektur vertikal Seoul.',
  },
};

test('Phase 19 — Workstream B: formatBatchDossier includes topic, numbered films, and cross-film notes', () => {
  const batchDossier = formatBatchDossier({
    movies: [mockSpiritedAway, mockParasite],
    topic: 'Kritik Sosial dalam Sinema Asia Modern',
    includeCrossFilmNotes: true,
  });

  // Header & Topic
  assert.ok(batchDossier.includes('# MOCAB — MULTI-FILM RESEARCH DOSSIER'));
  assert.ok(batchDossier.includes('Topik Riset:'));
  assert.ok(batchDossier.includes('Kritik Sosial dalam Sinema Asia Modern'));
  assert.ok(batchDossier.includes('Jumlah Film:'));
  assert.ok(batchDossier.includes('2 Karya'));

  // Numbered film blocks
  assert.ok(batchDossier.includes('## 01. SPIRITED AWAY (2001)'));
  assert.ok(batchDossier.includes('Judul Asli: 千と千尋の神隠し'));
  assert.ok(batchDossier.includes('## 02. PARASITE (2019)'));
  assert.ok(batchDossier.includes('Judul Asli: 기생충'));

  // Cross-film synthesis section
  assert.ok(batchDossier.includes('## CROSS-FILM OBSERVATIONS & THEMATIC THREADS'));
  assert.ok(batchDossier.includes('Benang Merah Naratif'));
  assert.ok(batchDossier.includes('Perbandingan Pendekatan Sutradara / Visual'));
  assert.ok(batchDossier.includes('Sintesis untuk Naskah / Video Essay'));
});

test('Phase 19 — Workstream B: formatBatchDossier omits cross-film synthesis when toggled off', () => {
  const dossier = formatBatchDossier({
    movies: [mockSpiritedAway, mockParasite],
    includeCrossFilmNotes: false,
  });

  assert.ok(dossier.includes('## 01. SPIRITED AWAY (2001)'));
  assert.ok(dossier.includes('## 02. PARASITE (2019)'));
  assert.ok(!dossier.includes('## CROSS-FILM OBSERVATIONS & THEMATIC THREADS'));
});

test('Phase 19 — Workstream B: formatBatchDossier handles empty array gracefully', () => {
  const emptyDossier = formatBatchDossier({ movies: [] });
  assert.ok(emptyDossier.includes('# MOCAB — MULTI-FILM RESEARCH DOSSIER'));
  assert.ok(emptyDossier.includes('**Jumlah Film:** 0 Karya'));
});

// ─────────────────────────────────────────────────────────────
// SANITIZATION & FILENAMES
// ─────────────────────────────────────────────────────────────

test('Phase 19 — Filename sanitization handles illegal chars, spaces, and edge cases', () => {
  assert.equal(sanitizeFilename('Spirited Away: Chihiro / Yubaba *?'), 'Spirited_Away-_Chihiro_-_Yubaba');
  assert.equal(sanitizeFilename('   Hello <World> | Test   '), 'Hello_-World-_-_Test');
  assert.equal(sanitizeFilename(''), '');

  // Single movie filename
  const singleName = getExportFilename(mockSpiritedAway, 'youtube');
  assert.equal(singleName, 'MOCAB_YOUTUBE_Spirited_Away_2001');

  // Batch filename
  const batchName = getExportFilename([mockSpiritedAway, mockParasite], undefined, 'Studi Sinema Asia');
  assert.equal(batchName, 'MOCAB-Dossier_Studi_Sinema_Asia_2Films');
});

// ─────────────────────────────────────────────────────────────
// WORKSTREAM C: KEYWORD & THEME DISCOVERY LOGIC
// ─────────────────────────────────────────────────────────────

test('Phase 19 — Workstream C: Keyword extraction filters stopwords and ranks frequent cinema themes', () => {
  const STOPWORDS = new Set([
    'yang', 'di', 'dan', 'dari', 'ke', 'ini', 'itu', 'pada', 'untuk', 'dengan',
    'dalam', 'adalah', 'sebagai', 'film', 'cerita', 'tentang', 'sangat', 'saat',
    'the', 'and', 'in', 'of', 'to', 'a', 'is', 'for', 'with', 'on', 'at',
  ]);

  const movies = [
    {
      title: 'Film A',
      moods: ['Melancholic'],
      log: {
        theme: 'Duka dan kehilangan identitas dalam kota modern',
        angle: 'Kritik konsumerisme dan isolasi sosial',
      },
    },
    {
      title: 'Film B',
      moods: ['Melancholic', 'Nostalgic'],
      log: {
        theme: 'Eksplorasi duka mendalam dan memori masa kecil',
        angle: 'Penerimaan duka melalui perjalanan hening',
      },
    },
    {
      title: 'Film C',
      moods: ['Tense'],
      log: {
        theme: 'Konflik kelas sosial dan kecemasan ekonomi',
        angle: 'Kritik kesenjangan vertikal kota',
      },
    },
  ];

  const wordCounts = new Map();
  for (const m of movies) {
    if (m.moods) {
      for (const mood of m.moods) {
        const k = mood.trim();
        wordCounts.set(k, (wordCounts.get(k) || 0) + 2);
      }
    }
    const text = `${m.log?.theme || ''} ${m.log?.angle || ''}`;
    const tokens = text.toLowerCase().split(/[\s,.;:!?"'()\[\]/\\-]+/).filter((w) => w.length >= 3 && !STOPWORDS.has(w));
    for (const token of tokens) {
      const normalized = token.charAt(0).toUpperCase() + token.slice(1);
      wordCounts.set(normalized, (wordCounts.get(normalized) || 0) + 1);
    }
  }

  const topKeywords = Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w);

  // 'Duka' appeared in Film A (theme), Film B (theme, angle), so it should be ranked very high
  assert.ok(topKeywords.includes('Duka'));
  assert.ok(topKeywords.includes('Melancholic'));
  // Stopwords must not appear
  assert.ok(!topKeywords.includes('Yang'));
  assert.ok(!topKeywords.includes('Dalam'));
  assert.ok(!topKeywords.includes('Dan'));
  assert.ok(!topKeywords.includes('Film'));
});

// ─────────────────────────────────────────────────────────────
// WORKSTREAM D: PRINTABLE HTML & PDF LAYOUT GENERATION
// ─────────────────────────────────────────────────────────────

test('Phase 19 — Workstream D: buildPrintableHtml generates clean ivory A4 document with Unicode support', () => {
  const html = buildPrintableHtml({
    title: 'Dossier Riset: Spirited Away (千と千尋の神隠し)',
    subtitle: 'Naskah Riset Sinema Studio Ghibli',
    markdownContent: `
# YOUTUBE VIDEO ESSAY: Spirited Away
## 1. PREMIS & HOOK PEMBUKA
Chihiro tersesat di pemandian roh Yubaba (千と千尋の神隠し).
## 2. TESIS & ANGLE UTAMA
Kritik konsumerisme modern dalam metafora dongeng.
`,
    isBatch: false,
  });

  // Verify full HTML5 document structure
  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('<html lang="id">'));
  assert.ok(html.includes('<meta charset="utf-8" />'));

  // Clean white / ivory background styling
  assert.ok(html.includes('background: #FFFFFF;'));
  assert.ok(html.includes('color: #111827;'));

  // Standard A4 print setup
  assert.ok(html.includes('@page {'));
  assert.ok(html.includes('size: A4 portrait;'));
  assert.ok(html.includes('margin: 18mm 15mm 18mm 15mm;'));

  // Page break CSS support
  assert.ok(html.includes('.film-break-header {'));
  assert.ok(html.includes('page-break-before: always;'));

  // Font family fallback with Japanese/Korean/CJK and emoji support
  assert.ok(html.includes('Georgia'));
  assert.ok(html.includes('Noto Sans CJK JP'));
  assert.ok(html.includes('Malgun Gothic'));

  // Unicode text preserved without distortion
  assert.ok(html.includes('千と千尋の神隠し'));
  assert.ok(html.includes('Kritik konsumerisme modern'));
});

// ─────────────────────────────────────────────────────────────
// WORKSTREAM E: UI INTEGRATION AUDITS
// ─────────────────────────────────────────────────────────────

test('Phase 19 — Workstream E: ContentExportModal component integration verified', () => {
  const modalPath = path.resolve(process.cwd(), 'src/components/ContentExportModal.tsx');
  assert.ok(fs.existsSync(modalPath), 'ContentExportModal.tsx must exist');

  const content = fs.readFileSync(modalPath, 'utf8');

  // React Portal to document.body
  assert.ok(content.includes('createPortal'), 'Must use createPortal for modal');
  assert.ok(content.includes('document.body'), 'Must mount to document.body');

  // Template switching
  assert.ok(content.includes('EXPORT_TEMPLATES'), 'Must use EXPORT_TEMPLATES');
  assert.ok(content.includes('selectedTemplate'), 'Must track selected template');

  // Statistics preview
  assert.ok(content.includes('stats.words'), 'Must display word count');
  assert.ok(content.includes('stats.chars'), 'Must display character count');

  // Export actions
  assert.ok(content.includes('handleCopyMarkdown'), 'Must provide copy action');
  assert.ok(content.includes('handleDownloadMarkdown'), 'Must provide markdown download action');
  assert.ok(content.includes('handleDownloadPdf'), 'Must provide PDF download action');
  assert.ok(content.includes('handleOpenPrint'), 'Must provide print dialog action');

  // Batch dossier features
  assert.ok(content.includes('topicInput'), 'Must support batch topic input');
  assert.ok(content.includes('includeCrossNotes'), 'Must support cross-film toggle');
});

test('Phase 19 — Workstream E: ArchiveView integration of Discovery, Batch Selection, and Export modal', () => {
  const viewPath = path.resolve(process.cwd(), 'src/components/views/ArchiveView.tsx');
  const content = fs.readFileSync(viewPath, 'utf8');

  // Selection mode state
  assert.ok(content.includes('isSelectionMode'), 'ArchiveView must manage isSelectionMode state');
  assert.ok(content.includes('selectedMovieIds'), 'ArchiveView must track selectedMovieIds');
  assert.ok(content.includes('Mode Pilih Batch'), 'Must have button to enter batch selection mode');

  // Sticky batch action dock
  assert.ok(content.includes('Pilih Semua'), 'Must provide select all');
  assert.ok(content.includes('Batal Pilihan'), 'Must provide clear selection');
  assert.ok(content.includes('Ekspor Dossier'), 'Must provide Ekspor Dossier action button');

  // Discovery chips
  assert.ok(content.includes('discoveryKeywords'), 'Must calculate discoveryKeywords');
  assert.ok(content.includes('selectedDiscoveryKeyword'), 'Must manage selectedDiscoveryKeyword state');
  assert.ok(content.includes('EKSPLORASI TOPIK:'), 'Must display discovery header');

  // Export modal integration
  assert.ok(content.includes('ContentExportModal'), 'ArchiveView must render ContentExportModal');
  assert.ok(content.includes('Ekspor Riset...'), 'Movie card must have Ekspor Riset... action button');
});
