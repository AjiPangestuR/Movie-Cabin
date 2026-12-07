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

test('Phase 19 — Workstream D: buildPrintableHtml generates clean ivory A4 document with explicit high-contrast palette', () => {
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

  // Clean white background & explicit high-contrast text palette (Phase 19.1 Refinement)
  assert.ok(html.includes('background-color: #FFFFFF !important;'));
  assert.ok(html.includes('color: #222222 !important;'));
  assert.ok(html.includes('color: #24152F !important;')); // Main heading
  assert.ok(html.includes('color: #39204B !important;')); // Section heading
  assert.ok(html.includes('color: #555555 !important;')); // Metadata

  // Standard A4 print setup
  assert.ok(html.includes('@page {'));
  assert.ok(html.includes('size: A4 portrait;'));
  assert.ok(html.includes('margin: 18mm 15mm 18mm 15mm;'));

  // Page break CSS support
  assert.ok(html.includes('.film-break-header {'));
  assert.ok(html.includes('page-break-before: always'));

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
  // Phase 19.2: Print button removed from ContentExportModal
  assert.ok(!content.includes('handleOpenPrint'), 'Must not provide duplicate handleOpenPrint');
  assert.ok(!content.includes('Cetak / Cetak PDF'), 'Must not render Cetak / Cetak PDF button in modal');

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

// ─────────────────────────────────────────────────────────────
// PHASE 19.1 REFINEMENT REGRESSION TESTS
// ─────────────────────────────────────────────────────────────

test('Phase 19.1 Regression — Modal Layering Contract, Backdrop & Stacking Isolation', () => {
  const modalPath = path.resolve(process.cwd(), 'src/components/ContentExportModal.tsx');
  const content = fs.readFileSync(modalPath, 'utf8');

  // 1. High z-index with stacking isolation
  assert.ok(content.includes('z-[100]'), 'Modal overlay must use z-[100] above all UI elements');
  assert.ok(content.includes('isolate'), 'Modal overlay must declare CSS isolation to prevent stacking bleed');

  // 2. Solid dark backdrop preventing poster bleed-through
  assert.ok(content.includes('bg-black/90'), 'Backdrop must use solid high-opacity dark background');
  assert.ok(content.includes('pointer-events-auto'), 'Backdrop overlay must capture all pointer events');

  // 3. Body scroll locking
  assert.ok(content.includes('document.body.style.overflow = \'hidden\''), 'Must lock body scroll while modal is open');
  assert.ok(content.includes('document.body.style.overflow = originalOverflow'), 'Must restore body scroll when modal unmounts');

  // 4. Solid modal card and header/footer
  assert.ok(content.includes('bg-surface'), 'Modal container must declare solid surface background');
  assert.ok(content.includes('bg-surface-elevated'), 'Modal header and footer must declare elevated solid background');

  // 5. Accessible Focus Trap & Escape key
  assert.ok(content.includes('focus-visible'), 'Modal elements must support focus-visible');
  assert.ok(content.includes('e.key === \'Tab\''), 'Modal must implement Tab focus trapping');
  assert.ok(content.includes('e.key === \'Escape\''), 'Modal must support Escape key dismissal');
});

test('Phase 19.1 & 19.2 Regression — Template Selector UX & Compact Interactive Cards', () => {
  const modalPath = path.resolve(process.cwd(), 'src/components/ContentExportModal.tsx');
  const content = fs.readFileSync(modalPath, 'utf8');

  // 1. Interactive compact card layout
  assert.ok(content.includes('grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'), 'Must render responsive compact card grid');
  assert.ok(content.includes('min-h-[64px]'), 'Must use compact card minimum height');

  // 2. Selected card styling: primary purple border, ring, glow accent, and checkmark
  assert.ok(content.includes('border-primary-bright'), 'Selected card must have primary-bright border');
  assert.ok(content.includes('ring-primary-bright'), 'Selected card must have subtle primary ring');
  assert.ok(content.includes('shadow-primary'), 'Selected card must have subtle primary glow shadow');
  assert.ok(content.includes('✓'), 'Selected card must render checkmark badge');

  // 3. Inactive card styling & feedback
  assert.ok(content.includes('hover:bg-surface-hover'), 'Cards must have hover elevation state');
  assert.ok(content.includes('active:scale-[0.98]'), 'Cards must provide active tactile click feedback');
  assert.ok(content.includes('getTemplateIcon'), 'Must render distinct icon for each template option');
});

test('Phase 19.1 & 19.2 Regression — PDF CSS Explicit Contrast, Page Dimensions & No Double Scaling', () => {
  const pdfPath = path.resolve(process.cwd(), 'src/lib/export/pdf.ts');
  const content = fs.readFileSync(pdfPath, 'utf8');

  // Explicit color palette
  assert.ok(content.includes('background-color: #FFFFFF !important;'), 'Background must be explicitly #FFFFFF !important');
  assert.ok(content.includes('color: #24152F !important;'), 'Main heading must be #24152F !important');
  assert.ok(content.includes('color: #39204B !important;'), 'Section heading must be #39204B !important');
  assert.ok(content.includes('color: #222222 !important;'), 'Body text must be #222222 !important');
  assert.ok(content.includes('color: #555555 !important;'), 'Metadata and brand tags must be #555555 !important');
  assert.ok(content.includes('#D8D0DF'), 'Dividers and borders must be #D8D0DF');

  // Exact A4 Dimensions & High-DPI Pagination
  assert.ok(content.includes('547.28'), 'jsPDF content width calculation must be 547.28 pt (A4 595.28 minus 2x24pt margin)');
  assert.ok(content.includes('contentWidth'), 'jsPDF content width must calculate contentWidth');
  assert.ok(content.includes('pageHeightPx'), 'Must calculate exact A4 pageHeightPx for clean pagination');
  assert.ok(content.includes('page-break-inside: avoid'), 'Must avoid breaks inside paragraphs, quotes, and lists');
  assert.ok(content.includes('page-break-after: avoid'), 'Must avoid breaks immediately following headings');

  // HTML2Canvas options & onclone hook for explicit theme independence
  assert.ok(content.includes('backgroundColor: \'#FFFFFF\''), 'html2canvas must set explicit white background');
  assert.ok(content.includes('onclone'), 'html2canvas must provide onclone hook to enforce explicit print colors');

  // Helper native print remains exported
  assert.ok(content.includes('export function openPrintDialog'), 'openPrintDialog must remain exported in pdf.ts');
});

test('Phase 19.1 Regression — Markdown Preview Modes (Document Preview vs Markdown Source)', () => {
  const modalPath = path.resolve(process.cwd(), 'src/components/ContentExportModal.tsx');
  const content = fs.readFileSync(modalPath, 'utf8');

  // Preview Mode state & Toggle
  assert.ok(content.includes('previewMode'), 'Must declare previewMode state');
  assert.ok(content.includes('Preview Dokumen'), 'Must render Preview Dokumen toggle tab');
  assert.ok(content.includes('Markdown Source'), 'Must render Markdown Source toggle tab');

  // Native Rendered Document component
  assert.ok(content.includes('RenderedDocumentPreview'), 'Must include RenderedDocumentPreview component');
  assert.ok(content.includes('renderInlineContent'), 'Must parse inline bold, italic, and code safely');

  // Raw source code element
  assert.ok(content.includes('<pre'), 'Must render <pre><code> block in source mode');
  assert.ok(content.includes('select-all'), 'Source mode must support select-all');

  // Copy and download raw markdown preservation
  assert.ok(content.includes('copyToClipboard(markdownOutput)'), 'Copy action must preserve raw markdown string');
  assert.ok(content.includes('downloadMarkdownFile(markdownOutput, filenameBase)'), 'Download MD action must use raw markdown string');
});

// ─────────────────────────────────────────────────────────────
// PHASE 19.2 REFINEMENT TESTS
// ─────────────────────────────────────────────────────────────

test('Phase 19.2 — Workstream B: Preview-First Modal Layout and Visual Hierarchy', () => {
  const modalPath = path.resolve(process.cwd(), 'src/components/ContentExportModal.tsx');
  const content = fs.readFileSync(modalPath, 'utf8');

  // Modal Container dimensions
  assert.ok(content.includes('max-w-5xl'), 'Modal must expand to max-w-5xl for wide document preview');
  assert.ok(content.includes('h-[92vh]'), 'Modal must use h-[92vh] fixed viewport height');
  assert.ok(content.includes('flex flex-col'), 'Modal must use flex flex-col container');
  assert.ok(content.includes('overflow-hidden'), 'Modal container must prevent outer window scrolling');

  // Dominant Preview Area
  assert.ok(content.includes('flex-1 min-h-0'), 'Document Preview must have flex-1 min-h-0 to occupy all remaining space');
  assert.ok(content.includes('h-full overflow-y-auto'), 'RenderedDocumentPreview and source pre must scroll internally');

  // Compact Header & Footer
  assert.ok(content.includes('py-2.5 sm:py-3 border-b'), 'Header must have compact vertical padding');
  assert.ok(content.includes('py-2.5 sm:py-3 border-t'), 'Footer must have compact vertical padding');

  // Unduh PDF as primary action
  assert.ok(content.includes('bg-gradient-to-r from-primary to-neon-magenta'), 'Unduh PDF must be the prominent gradient primary button');
});

test('Phase 19.2 — Workstream C: Reactive Data Synchronization via Movie IDs', () => {
  const viewPath = path.resolve(process.cwd(), 'src/components/views/ArchiveView.tsx');
  const content = fs.readFileSync(viewPath, 'utf8');

  // ID-based state binding
  assert.ok(content.includes('movieId: string | null'), 'ArchiveView exportModal state must track movieId');
  assert.ok(content.includes('movieIds: string[]'), 'ArchiveView exportModal state must track movieIds array');

  // Reactive dynamic derivation
  assert.ok(content.includes('currentExportMovie = useMemo'), 'Must dynamically derive currentExportMovie via useMemo');
  assert.ok(content.includes('currentExportMovies = useMemo'), 'Must dynamically derive currentExportMovies via useMemo');

  // Functional reactivity simulation
  const initialMovie = {
    id: 'm100',
    title: 'Old Title',
    year: 2020,
    done: true,
    log: {
      rating: 7,
      angle: 'Initial angle',
      notes: 'Initial notes',
    },
  };

  const initialExport = formatSingleExport(initialMovie, 'youtube');
  assert.ok(initialExport.includes('Old Title'));
  assert.ok(initialExport.includes('Initial angle'));

  // User edits notes/angle in parent
  const updatedMovie = {
    ...initialMovie,
    title: 'Updated Title',
    log: {
      ...initialMovie.log,
      angle: 'Updated fresh thesis angle',
      notes: 'Updated comprehensive research observations',
    },
  };

  const updatedExport = formatSingleExport(updatedMovie, 'youtube');
  assert.ok(updatedExport.includes('Updated Title'));
  assert.ok(updatedExport.includes('Updated fresh thesis angle'));
  assert.ok(updatedExport.includes('Updated comprehensive research observations'));
  assert.ok(!updatedExport.includes('Old Title'));
  assert.ok(!updatedExport.includes('Initial angle'));
});
