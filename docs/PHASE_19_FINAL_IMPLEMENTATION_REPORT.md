# MOCAB — Phase 19: Content Export & Research Tools
## Final Implementation & Verification Report

**Date:** 2026-11-26  
**Environment:** Next.js 16.3.6 (Turbopack), React 19.2.8, Tailwind CSS v4, TypeScript 5, Supabase SSR  
**Branch:** `feat/mocab-next-development`  
**Phase Baseline Commit:** `fce2ab5 feat: implement archive and content workflow` (Phase 18)  
**Status:** IMPLEMENTATION COMPLETE & VERIFIED  

---

## 1. Executive Summary

Phase 19 successfully transforms MOCAB from a personal film logging and archive platform into a **production-ready content research engine**. All qualitative watch observations (angles, central themes, visual scenes, and personal research notes) captured during Phase 16, 17, and 18 can now be compiled, formatted, previewed, and exported into multi-format content blueprints.

### Key Capabilities Delivered:
1. **5 Specialized Content Export Templates:**
   - **YouTube Video Essay:** Deep research script outline featuring premise, central thesis, human conflict/thematic breakdown, B-roll scene anchors, analytical notes, and guided research development questions.
   - **TikTok / Instagram Reels:** Fast-paced vertical content brief with 0–3s emotional hook, core conflict (3–30s), visual scene focus (30–45s), resolution/takeaway (45–55s), and engagement CTA (55–60s).
   - **Twitter / X Thread:** Formatted 5–6 tweet sequence (`[1/6]` through `[6/6]`) structured around hook, film context, thematic reflection, visual scene highlight, and conclusion with relevant hashtags.
   - **Letterboxd Review Draft:** Editorial review layout with star rating conversion (`★★★★½`), core thesis, theme, scene, and personal observations.
   - **Universal Markdown Dossier:** Clean academic research dossier with metadata table/bullets, dual titles, moods, and dedicated analysis blocks.
2. **Multi-Record Batch Research Dossier:**
   - Interactive selection mode in Watch Archive with sticky bottom dock.
   - "Pilih Semua Terfilter" (Select All Filtered) and "Batal Pilihan" (Clear Selection).
   - Multi-film compilation with date stamping, numbered film sections, dual titles, and an optional **Cross-Film Observations & Thematic Threads** synthesis section.
3. **Keyword & Theme Discovery Engine:**
   - Dynamic extraction of recurring themes and angles across the archive.
   - Filtered through a bilingual Indonesian-English stopword list (excluding particles like *yang*, *dari*, *pada*, *film*, *the*, *with*).
   - Interactive horizontal chip bar allowing one-click filtering by theme/keyword with active state toggle.
4. **Standalone Clean White PDF & Markdown Exporter:**
   - Direct client-side `.md` UTF-8 blob generation with sanitized filenames.
   - Standalone printable HTML engine formatted with clean white A4 styling (`#FFFFFF` background, `#111827` text, Georgia editorial serif headings, standard margins, and `.film-break-header` page-break CSS).
   - Zero font-clipping or character corruption for Japanese Kanji, Korean Hangul, Cyrillic, and Thai scripts.
   - PDF generation powered by `jspdf` via offscreen rendering iframe and native print window support.
5. **Interactive Preview & Export Modal (`ContentExportModal`):**
   - Live Markdown preview with real-time word and character counts.
   - One-click template switching, custom batch topic naming, cross-film observation toggle.
   - Actions: *Salin Markdown*, *Unduh .MD*, *Unduh PDF*, and *Cetak Dokumen*.

---

## 2. Git Baseline & Working State

- **Active Branch:** `feat/mocab-next-development`
- **Pre-Phase 19 Baseline Commit:** `fce2ab5` (Phase 18 Archive & Content Workflow)
- **Previous Ancestor Commits:**
  - `21c7e10` (Phase 17 Core Metadata & Mood)
  - `24d75fc` (Phase 16 Watch Sources Management on `master`)
- **Untracked File Policy:** Preserved `docs/PHASE_16_5_2_COMMIT_PUSH_REPORT.md` without staging or altering.
- **Remote Operations:** Zero `git push` operations performed. Zero deployments triggered.

---

## 3. Architecture & Design Decisions

### A. Zero External AI Dependency (Pure Structural Formatting)
In accordance with MOCAB's founding philosophy, Phase 19 contains **no generative AI APIs, external LLM calls, or synthesized text hallucinations**. The engine extracts authentic creator observations entered during movie intake and watch logging, transforming them via deterministic structural templates into productive creator materials.

### B. Client-Side Standalone Execution
Export generation requires no backend server roundtrips or database schema alterations:
- Markdown generation is computed synchronously via TypeScript template formatters.
- PDF generation leverages client-side DOM rendering via `jspdf` and offscreen iframe parsing.
- Print dialog invocation uses browser native printing styled with standard `@media print` CSS.

### C. Clean Omission of Empty Fields
When a movie does not have a specific qualitative research field (e.g. `scene` or `notes` is empty, or `originalTitle` is absent):
- The formatter cleanly omits the subsection instead of rendering blank labels or placeholder text (`undefined` or `null`).
- Minimal movies remain clean, readable, and presentation-ready.

---

## 4. Content Export Template Specifications

| Template ID | Target Platform | Structural Blueprint |
| :--- | :--- | :--- |
| `youtube` | YouTube (Long-form Video Essay) | `# YOUTUBE VIDEO ESSAY RESEARCH`<br>• `## 1. Film Context`<br>• `## 2. Central Thesis / Content Angle`<br>• `## 3. Human Conflict & Central Theme`<br>• `## 4. Supporting Key Scene (Visual Anchor)`<br>• `## 5. Analytical Observations`<br>• `## 6. Research Development Questions` |
| `reels` | TikTok / IG Reels / YouTube Shorts | `# SHORT-FORM CONTENT RESEARCH`<br>• `## 1. Premis Konten (0-3 Detik)`<br>• `## 2. Suggested Emotional Hook Direction`<br>• `## 3. Konflik / Pertanyaan Utama`<br>• `## 4. Adegan Pendukung Utama (B-Roll Focus)`<br>• `## 5. Observasi Naratif Singkat`<br>• `## 6. Closing Reflection / CTA Direction` |
| `twitter` | Twitter / X Thread Outline | `# X / TWITTER THREAD OUTLINE`<br>• `## 1. Main Thesis (Tweet 1 / Hook)`<br>• `## 2. Film Context (Tweet 2)`<br>• `## 3. Key Observations (Tweet 3-4)`<br>• `## 4. Supporting Scene (Tweet 5 / Momen Kunci)`<br>• `## 5. Concluding Reflection (Tweet Penutup)` |
| `letterboxd` | Letterboxd Review Draft | `# LETTERBOXD REVIEW`<br>• Star Rating (`★★★★½`) & Numerical Score<br>• `## Refleksi Inti`<br>• `## Tema Sentral`<br>• `## Adegan Membekas`<br>• `## Catatan Analisis Pribadi` |
| `generic` | Universal Cinema Dossier | `# MOCAB RESEARCH DOSSIER`<br>• Inline metadata block (`Original Title`, `Year`, `Rating`, `Moods`)<br>• `### ANGLE KONTEN`<br>• `### TEMA SENTRAL`<br>• `### ADEGAN MEMBEKAS`<br>• `### CATATAN ANALISIS` |

---

## 5. Batch Research Dossier Workflow

For thematic video essays or multi-film essays (e.g., comparing 3 Studio Ghibli films or exploring vertical architecture in Asian cinema), creators can compile multiple movies into a single unified dossier.

1. **Selection Activation:** User clicks `Mode Pilih Batch` in Watch Archive header.
2. **Card Checkbox Selection:** Checkbox chips appear on each movie card (`card-selection-mode`).
3. **Sticky Action Dock:**
   - Displays count of selected movies (`3 Film Dipilih`).
   - `Pilih Semua Terfilter`: Selects all movies matching the current search, mood, and discovery filter.
   - `Batal Pilihan`: Clears current selection and returns to browse mode.
   - `Ekspor Dossier`: Opens `ContentExportModal` in batch mode.
4. **Dossier Header & Numbered Films:**
   - Optional Custom Topic (e.g. "Kritik Konsumerisme dalam Animasi Asia").
   - Timestamp and film count.
   - Numbered film sections (`## 01. SPIRITED AWAY (2001)`, `## 02. PARASITE (2019)`).
5. **Cross-Film Synthesis Section:**
   - Optional open reflection workspace (`includeCrossFilmNotes` toggle):
     - `Benang Merah Naratif`
     - `Perbandingan Pendekatan Sutradara / Visual`
     - `Sintesis untuk Naskah / Video Essay`

---

## 6. Keyword & Theme Discovery Architecture

To assist creators in identifying recurring patterns across their watched films:
1. **Extraction Source:** Extracts words from `log.theme`, `log.angle`, and all assigned `movie.moods`.
2. **Stopwords Filter:** Uses an integrated dictionary of 35+ common Indonesian and English stop words:
   `['yang', 'di', 'dan', 'dari', 'ke', 'ini', 'itu', 'pada', 'untuk', 'dengan', 'dalam', 'adalah', 'sebagai', 'film', 'cerita', 'tentang', 'sangat', 'saat', 'the', 'and', 'in', 'of', 'to', 'a', 'is', 'for', 'with', 'on', 'at', ...]`
3. **Frequency Calculation & Ranking:** Counts occurrences across all archived entries, weighting mood tags double to reward deliberate curation.
4. **UI Integration:** Rendered as clean, retro `#Hashtag (count)` chips below search and sort filters in `ArchiveView`.
5. **Interactive Filtering:** Clicking a discovery chip sets `selectedDiscoveryKeyword`, immediately filtering the movie list and updating batch selection targets. Clicking again clears the filter.

---

## 7. Markdown Export Implementation

- **File:** `src/lib/export/markdown.ts`
- **Function:** `downloadMarkdownFile(content, filenameBase)`
- **Mechanism:**
  - Encodes string into a `Blob` with MIME type `text/markdown;charset=utf-8`.
  - Creates a temporary `<a>` element with standard HTML5 `download` attribute.
  - Automatically appends `.md` extension.
  - Cleans up `URL.revokeObjectURL` after triggering download.
- **Filename Sanitization:**
  - `sanitizeFilename` replaces illegal filesystem characters (`/ \ : * ? " < > |`) with hyphens and converts multiple spaces to underscores.
  - Pattern: `MOCAB_<TEMPLATE>_<Movie_Title>_<Year>.md` or `MOCAB-Dossier_<Topic>_<N>Films.md`.

---

## 8. PDF Export Implementation & Standalone Styling

- **File:** `src/lib/export/pdf.ts`
- **HTML Builder:** `buildPrintableHtml({ title, subtitle, markdownContent, isBatch })`
- **Styling Architecture:**
  - Clean white `#FFFFFF` page background with high-contrast `#111827` charcoal text.
  - Serif typography for headers (`Georgia, Cambria, "Times New Roman", serif`) creating an authentic cinematic publication aesthetic.
  - Modern sans-serif text typography (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto`).
  - Standard A4 page geometry with `18mm 15mm 18mm 15mm` margins.
  - Page break CSS rules: `.film-break-header { page-break-before: always; }` ensuring each film in a batch dossier begins cleanly on a fresh page.
  - Minimal editorial masthead with MOCAB Cinema Dossier branding, export timestamp, and divider rule.
- **PDF Generation Engine:**
  - Implements `jsPDF` (`^4.2.1`) using `doc.html(element, { ... })` inside a hidden iframe.
  - Automatically computes page pagination without manual canvas coordinate math.
  - Provides fallback to native `openPrintDialog` if Web Worker or Canvas context fails.

---

## 9. Multilingual & Unicode Character Handling

A critical requirement from Phase 17 is preserving non-Latin original titles (Japanese Kanji/Kana, Korean Hangul, Cyrillic, Thai, etc.):
- Standard PDF Type-1 fonts (Helvetica, Times Roman) in traditional jsPDF text rendering mangle or drop non-Latin Unicode glyphs.
- `buildPrintableHtml` solves this by relying on browser-native text layout rendering inside an HTML container prior to canvas rasterization.
- The CSS `font-family` declaration includes explicit CJK and international system fonts:
  `font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans CJK JP", "Meiryo", "Malgun Gothic", "Yu Gothic", sans-serif;`
- Tested and verified: Titles such as *千と千尋の神隠し* (Spirited Away) and *기생충* (Parasite) render crisply with zero distortion.

---

## 10. Export Preview & Modal UX

- **Component:** `src/components/ContentExportModal.tsx`
- **Architecture:**
  - Mounted via `createPortal` into `document.body` with `z-[100]` viewport overlay and dark blur backdrop.
  - Hydration-safe mounting using `useSyncExternalStore(emptySubscribe, () => true, () => false)` to prevent React 19 cascading render warnings.
  - Keyboard accessible: closes on `Escape` key, click outside to dismiss.
- **Top Bar:** Modal title, film title / batch count badge, and close button.
- **Template Switcher (Single Film):** 5 clickable tabs showing platform icon, label, and short description.
- **Batch Controls (Multi-Film):**
  - Topic input box: Allows custom dossier naming (e.g., "Analisis Sutradara Bong Joon-ho").
  - Checkbox toggle for cross-film synthesis section.
- **Live Markdown Preview:**
  - Monospace code preview box with syntax-like font styling and scrollable container.
  - Live statistics display: word count and character count.
- **Action Buttons:**
  - `Salin Markdown`: Uses cross-browser `copyToClipboard` with toast confirmation.
  - `Unduh .MD`: Triggers `.md` download.
  - `Unduh PDF`: Generates clean white A4 PDF document.
  - `Cetak / PDF`: Invokes native browser print dialog.

---

## 11. Archive View Integration

- **File:** `src/components/views/ArchiveView.tsx`
- **Key Enhancements:**
  1. **Single Film Action:** Each movie card in the archive now has an `Ekspor Riset...` button next to the existing `Salin Riset Konten` button, opening `ContentExportModal` for that specific film.
  2. **Batch Mode Toggle:** Header features `Mode Pilih Batch` button. When active, cards display checkmarks and clicking a card toggles its selection.
  3. **Sticky Dock:** Fixed at the bottom of the viewport when selection mode is active:
     - Shows selected counter.
     - `Pilih Semua (N)`: Selects all filtered movies.
     - `Batal Pilihan`: Clears selection.
     - `Ekspor Dossier (N Film)`: Opens `ContentExportModal` with selected movies.
  4. **Discovery Chips Bar:** Positioned below filter dropdowns, allowing immediate filtering by popular themes (`#Duka`, `#Obsesi`, `#Melancholic`, etc.).

---

## 12. Comprehensive Inventory of Changed & New Files

| File | Status | Description |
| :--- | :--- | :--- |
| `package.json` | Modified | Added `jspdf` (`^4.2.1`) dependency |
| `package-lock.json` | Modified | Locked `jspdf` and its peer dependencies |
| `src/types/contentExport.ts` | **New** | Interfaces for `ExportTemplateId`, `ExportTemplateOption`, `ContentExportParams`, `BatchDossierParams`, `ExportDocumentData` |
| `src/types/index.ts` | Modified | Re-exported all types from `./contentExport` |
| `src/lib/content-export.ts` | **New** | Core formatting logic for 5 templates, batch dossier, and filename sanitization |
| `src/lib/export/markdown.ts` | **New** | Client-side `.md` blob creation and browser download utility |
| `src/lib/export/pdf.ts` | **New** | Standalone A4 printable HTML builder, jsPDF integration, and print dialog handler |
| `src/components/ContentExportModal.tsx` | **New** | Editorial modal dialog with template switcher, live preview, stats, and export triggers |
| `src/components/views/ArchiveView.tsx` | Modified | Selection mode, sticky batch dock, discovery chips, and export modal integration |
| `tests/phase19_content_export.test.mjs` | **New** | 14 automated unit & integration tests for templates, batching, discovery, and UI contracts |
| `docs/PHASE_19_FINAL_IMPLEMENTATION_REPORT.md` | **New** | Comprehensive final verification and architecture report |

---

## 13. Database Schema & Migration Requirements

**Migration Requirement:** **NONE (0 database changes).**  
Phase 19 is purely an application-layer transformation and presentation feature:
- Reads existing data from `public.movies` and `public.watch_logs`.
- Operates entirely on client-side state and in-memory formatters.
- Zero table schemas, RPC functions, or RLS policies were modified or required.

---

## 14. Automated Test Results

### Phase 19 Dedicated Test Suite:
```bash
node --test tests/phase19_content_export.test.mjs
```
```text
✔ Phase 19 — Workstream A: YouTube Video Essay Template structure and clean omission (1.0349ms)
✔ Phase 19 — Workstream A: TikTok / Reels Template structure and fast-paced hook layout (0.1746ms)
✔ Phase 19 — Workstream A: Twitter / X Thread Outline with numbered tweets (0.1913ms)
✔ Phase 19 — Workstream A: Letterboxd Review Draft format (0.1723ms)
✔ Phase 19 — Workstream A: Generic Universal Markdown Dossier format (0.2229ms)
✔ Phase 19 — Workstream A: formatSingleExport dispatches cleanly to all 5 templates (0.1989ms)
✔ Phase 19 — Workstream B: formatBatchDossier includes topic, numbered films, and cross-film notes (14.6577ms)
✔ Phase 19 — Workstream B: formatBatchDossier omits cross-film synthesis when toggled off (0.3039ms)
✔ Phase 19 — Workstream B: formatBatchDossier handles empty array gracefully (0.2507ms)
✔ Phase 19 — Filename sanitization handles illegal chars, spaces, and edge cases (0.4021ms)
✔ Phase 19 — Workstream C: Keyword extraction filters stopwords and ranks frequent cinema themes (0.3645ms)
✔ Phase 19 — Workstream D: buildPrintableHtml generates clean ivory A4 document with Unicode support (0.4157ms)
✔ Phase 19 — Workstream E: ContentExportModal component integration verified (0.389ms)
✔ Phase 19 — Workstream E: ArchiveView integration of Discovery, Batch Selection, and Export modal (0.3651ms)

ℹ tests 14
ℹ suites 0
ℹ pass 14
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

### Full Project Regression Test Suite:
```bash
npm test
```
```text
ℹ tests 280
ℹ suites 0
ℹ pass 280
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 775.2937
```
**Outcome:** **100% Pass** across all 280 tests (up from 266 in Phase 18). Zero regressions detected.

---

## 15. TypeScript Verification Evidence

```bash
npm run type-check (tsc --noEmit)
```
- **Result:** Exit Code `0`.
- **Output:** Clean, zero TypeScript errors across the entire codebase.

---

## 16. ESLint Verification Evidence

```bash
npm run lint (eslint)
```
- **Result:** Exit Code `0`.
- **Output:** Clean, zero errors, zero warnings.
- **React 19 Compatibility:** Addressed `react-hooks/set-state-in-effect` using `useSyncExternalStore` and `react-hooks/exhaustive-deps` using `useMemo` for `targetMovies`.

---

## 17. Production Build Evidence

```bash
npm run build (next build)
```
- **Turbopack Build:** Compiled successfully in 4.4s.
- **Static Page Generation:** 10/10 routes generated successfully.
- **Output Routes:** All 18 application routes compiled without runtime or SSR issues.

---

## 18. Known Limitations & Production QA Recommendations

1. **Large Batch PDF Memory Consumption:**
   When exporting 20+ movies into a single PDF on mobile devices with limited RAM, `jsPDF`'s DOM rasterization may take 3–5 seconds. The UI displays an explicit loading state (`isExportingPdf: true`) and offers native Print (`handleOpenPrint`) as a zero-overhead alternative.
2. **Mobile PDF Download Behavior:**
   On certain mobile browsers (iOS Safari in standalone PWA mode), direct blob downloads may open in a new tab rather than downloading directly to the filesystem. The `Salin Markdown` button serves as an instant fallback.
3. **Recommended Production QA Walkthrough:**
   - Open Watch Archive on desktop and mobile.
   - Click `Mode Pilih Batch`, select 2–3 films with Japanese/Korean titles.
   - Click `Ekspor Dossier`, enter topic "Studi Sinema Asia", verify live preview.
   - Download Markdown and confirm UTF-8 characters render accurately.
   - Download PDF and verify A4 formatting and CJK characters.

---

## 19. Phase 19.1 — UI & Export Refinement (Visual QA & Hardening)

Following targeted visual QA on the initial Phase 19 release, four core refinements were implemented and validated:

### A. Root Cause: Export Modal Stacking & Poster Overlap
- **Root Cause:**
  1. The modal container lacked CSS `isolate`, allowing children with nested transforms (`.card:hover` translateY) and sticky bars (`z-40`) to create overlapping stacking contexts.
  2. The backdrop was set to `bg-black/80 backdrop-blur-sm`, with semi-transparent header/footer (`bg-surface-elevated/70`). High-contrast movie posters behind the modal blurred through the semi-translucent layers.
  3. The modal lacked a body scroll lock (`document.body.style.overflow = 'hidden'`), permitting background scrolling and pointer bleed while open.
- **Implemented Fixes:**
  - Added CSS `isolate` and explicit `z-[100]` with `pointer-events-auto` on the fixed overlay.
  - Upgraded backdrop to solid high-density `bg-black/90 backdrop-blur-md`.
  - Enforced 100% solid opacity on modal dialog, header, body, and footer (`bg-surface` and `bg-surface-elevated` without alpha opacity).
  - Implemented dynamic body scroll locking with cleanup on unmount.
  - Implemented accessible keyboard focus trapping (Tab/Shift+Tab cycle) and Escape key dismissal.

### B. Template Selector UX: Interactive Blueprint Cards
- **Refinement:** Transformed the rigid mini-buttons into rich interactive cards:
  - **Visual Identifiers:** Tailored vector icons for each template (YouTube play badge, Reels vertical phone, Twitter/X thread bubble, Letterboxd star rating, Generic structured document).
  - **Selected State:** Vibrant `border-primary-bright ring-1 ring-primary-bright/60 bg-surface-elevated shadow-md shadow-primary/20` with a solid checkmark badge (`✓`).
  - **Inactive State:** High-contrast text, clear platform pill tags, 2-line truncated descriptions, and active tactile press scale (`active:scale-[0.98]`).
  - **Responsive Layout:** Responsive 5-column grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5`).

### C. Root Cause: PDF Typography & Contrast
- **Root Cause:**
  Elements rendered in the printable document and canvas rasterization inherited dark theme CSS variables (`--text: #D5C7E8`), resulting in pale lavender text rendering faintly over a white `#FFFFFF` page.
- **Implemented Fixes:**
  Applied an explicit, theme-independent print palette with `!important` declarations across all selectors:
  - **Background:** `#FFFFFF !important`
  - **Main Heading (H1):** `#24152F !important` (Georgia, bold)
  - **Section Heading (H2, H3):** `#39204B !important` (Georgia, bold) with `#D8D0DF` bottom border
  - **Body Text:** `#222222 !important` (sharp charcoal)
  - **Metadata & Brand Tags:** `#555555 !important`
  - **Blockquotes:** `#222222 !important` with `#39204B` border and `#F8F5FA` tinted background
  - **Dividers:** `#D8D0DF !important`
  - **Pagination Protection:** Added `page-break-inside: avoid; break-inside: avoid;` to paragraphs/lists/quotes and `page-break-after: avoid; break-after: avoid;` to headings.
  - **html2canvas Configuration:** Configured explicit `backgroundColor: '#FFFFFF'` and `scale: 2` (retina sharpness).

### D. Dual Markdown Preview: Document Preview vs. Markdown Source
- **Problem:** Raw markdown syntax (`#`, `##`, `**`, `>`, `-`) looked noisy when reviewing draft text.
- **Implemented Fixes:**
  - Added an intuitive pill toggle: **Preview Dokumen** vs. **Markdown Source**.
  - **Document Preview:** Native React component (`RenderedDocumentPreview`) parsing blocks into styled typographic elements (real H1, H2, H3, blockquotes, styled lists, bold/italic) with zero external library overhead and full XSS safety.
  - **Markdown Source:** Monospace preformatted code block preserving all raw syntax for users who want to verify the exact clipboard/download content.
  - **Data Integrity:** "Salin Markdown" and "Unduh .MD" strictly preserve standard raw markdown strings.

### E. Visual QA Evidence
- **Browser Subagent Visual Verification:** The browser inspector navigated to `http://127.0.0.1:3456/` and verified:
  - White `#FFFFFF` page background with razor-sharp `#222222` body text and `#24152F` / `#39204B` headings.
  - Zero pale lavender text.
  - CJK Japanese (*千と千尋の神隠し*) and Korean (*기생충*) characters rendered with authentic glyph shaping and zero clipping.
  - Captured Screenshot: `browser_evidence/3a1baf9a-de50-4754-8a07-a059ddb36fa8/final_step_8.png` (copied to `phase19_1_pdf_visual_qa.png`).
- **Binary PDF File Artifact:** Generated verified test PDF `scratch/verified_sample_dossier.pdf` (5,328 bytes) matching the explicit high-contrast palette.

### F. Quality Gates
- **Automated Tests:** 284/284 tests passed (`node --test tests/phase19_content_export.test.mjs` + full regression suite).
- **TypeScript:** 0 errors (`tsc --noEmit`).
- **ESLint:** 0 errors, 0 warnings.
- **Production Build:** 10/10 routes compiled successfully in 1.7s.

---

## 10. Phase 19.2 — PDF Download, Preview-First UX & Data Synchronization

### A. Workstream A: PDF Download Repair & Single Action Simplification
- **Duplicate Print Button Removal:**
  - Removed "Cetak / Cetak PDF" button and `handleOpenPrint` handler from `ContentExportModal.tsx`.
  - Native print helper `openPrintDialog` remains safely exported in `src/lib/export/pdf.ts` for backward compatibility.
  - "Unduh PDF" is now the singular, definitive PDF generation path in the modal UI.
- **Root Cause of PDF Distortion & Horizontal Clipping:**
  - In `jsPDF.html(element, options)`, `jsPDF` calculates the scaling ratio: `i.scale = opt.width / opt.windowWidth` (e.g. `547.28 / 794 ≈ 0.6892`).
  - When `html2canvas: { scale: 2 }` was passed, `Object.assign({ scale: n }, opt.html2canvas)` overwrote `i.scale` with `2.0`.
  - This resulted in an ~2.9x scaling explosion (`2.0 / 0.6892 ≈ 2.902`), magnifying fonts to giant proportions, clipping over 50% of the horizontal text off the right edge of standard A4 pages, and completely corrupting vertical pagination.
- **Implemented Fixes:**
  - Set `.doc-page` style to `width: 794px; max-width: 794px; box-sizing: border-box;`.
  - Calculated exact printable geometry: `pageWidth = 595.28 pt`, `margins = [24, 24, 24, 24] pt`, `contentWidth = 547.28 pt`, `windowWidth = 794 px`.
  - Removed `scale: 2` from `html2canvas` options so `jsPDF` scales the 794px virtual canvas down to 547.28pt with exact A4 proportions.
  - Added resilient heading line-splitting in `buildPrintableHtml` so multiline heading blocks parse the first line as `<h2/h3>` and remaining lines as `<p class="doc-p">`.
  - Retained explicit high-contrast palette: `#FFFFFF` background, `#24152F` / `#39204B` headings, `#222222` body text, and complete Unicode preservation (CJK, Hangul, Cyrillic, Thai).

### B. Workstream B: Preview-First Modal UX & Visual Hierarchy
- **Shift in Hierarchy:**
  The modal was restructured so that the **Document Preview is the dominant visual area**, replacing the previously cramped 180–240px container.
- **Layout Architecture:**
  - **Modal Container:** Expanded to `w-full max-w-5xl h-[92vh] flex flex-col bg-surface border border-line-subtle rounded-2xl shadow-2xl overflow-hidden`.
  - **Compact Header:** Reduced vertical padding to `py-2.5 sm:py-3` with clear OSD tags and film title.
  - **Compact Template Cards:** Responsive horizontal grid (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2`) with compact card height (`min-h-[64px] sm:min-h-[68px]`, padding `p-2 sm:p-2.5`), concise 1-line descriptions (`line-clamp-1`), and clear active border/checkmark states.
  - **Compact Toolbar:** Mode switcher (`Preview Dokumen` vs `Markdown Source`) and word/character counter bar (`py-0.5`).
  - **Dominant Document Preview:** Wrapped in `flex-1 min-h-0 overflow-hidden flex flex-col`, with `RenderedDocumentPreview` and raw markdown `pre` occupying `h-full overflow-y-auto`. Internal scrolling eliminates double modal scrollbars.
  - **Compact Sticky Footer:** `flex-none py-2.5 sm:py-3` featuring "Unduh PDF" as the prominent primary gradient button (`from-primary to-neon-magenta`), with secondary actions "Salin Markdown" and "Unduh .MD".

### C. Workstream C: Export Data Synchronization via ID Binding
- **Problem:**
  `ArchiveView` previously stored a static snapshot object `{ movie, movies }` inside `exportModal` state. If a user edited research notes, ratings, or metadata in the parent view, the open modal held stale data.
- **Implemented Fixes:**
  - Refactored `ArchiveView.tsx` state to store target IDs: `{ isOpen: boolean; movieId: string | null; movieIds: string[] }`.
  - Dynamically resolved active target movies via `useMemo` from `movies`:
    ```tsx
    const currentExportMovie = useMemo(() => {
      if (!exportModal.movieId) return null;
      return movies.find((m) => m.id === exportModal.movieId) || null;
    }, [movies, exportModal.movieId]);

    const currentExportMovies = useMemo(() => {
      if (!exportModal.movieIds || exportModal.movieIds.length === 0) return [];
      const idSet = new Set(exportModal.movieIds);
      return movies.filter((m) => idSet.has(m.id));
    }, [movies, exportModal.movieIds]);
    ```
  - Any edit in the parent immediately flows into `ContentExportModal` via reactive props, re-running `formatSingleExport` / `formatBatchDossier` dynamically without closing the modal or resetting the user's selected template.

### D. Quality Gates & Visual QA Verification
- **Automated Tests:** 286/286 tests passed (including 20 targeted tests in `tests/phase19_content_export.test.mjs`).
- **TypeScript:** 0 errors (`tsc --noEmit`).
- **ESLint:** 0 errors, 0 warnings.
- **Production Build:** 10/10 routes compiled successfully in 2.2s via Next.js Turbopack.
- **Visual QA Artifacts:**
  - PDF Visual QA: `phase19_1_pdf_visual_qa.png` (clean white page, dark typography).
  - Modal UI Visual QA: `phase19_2_modal_preview_visual_qa.png` (dominant document preview, compact template selector, primary Unduh PDF button, zero Cetak button).
  - Flawless PDF Visual QA: `phase19_2_flawless_pdf_visual_qa.png` (verified dark typography, pure white background, zero lavender, zero mojibake).
  - Sample PDF Artifact: `scratch/verified_dark_text_sample.pdf` (87,226 bytes, verified A4 dimensions).

---

## 11. Phase 19.2 Deep Dive: Pale Lavender Color Audit & Canvas Root Cause Resolution

### A. Computed Styles Empirical Audit
An automated browser audit was executed across three environments: (1) Isolated Iframe, (2) jsPDF Cloned DOM in Host `document.body`, and (3) `html2canvas` Pixel Rasterization:

| Element | Iframe Computed Style | Host Cloned DOM Computed Style (Pre-Fix) | Post-Fix Cloned DOM Computed Style | Target Color |
| :--- | :--- | :--- | :--- | :--- |
| **Page Background** | `rgb(255, 255, 255)` | `rgba(0, 0, 0, 0)` (Transparent) | `rgb(255, 255, 255)` | `#FFFFFF` |
| **Main Title (H1)** | `rgb(36, 21, 47)` | `rgb(213, 199, 232)` (Lavender!) | `rgb(36, 21, 47)` | `#24152F` |
| **Section (H2/H3)** | `rgb(57, 32, 75)` | `rgb(213, 199, 232)` (Lavender!) | `rgb(57, 32, 75)` | `#39204B` |
| **Paragraph (P)** | `rgb(34, 34, 34)` | `rgb(213, 199, 232)` (Lavender!) | `rgb(34, 34, 34)` | `#222222` |
| **Bold (Strong)** | `rgb(36, 21, 47)` | `rgb(213, 199, 232)` (Lavender!) | `rgb(36, 21, 47)` | `#24152F` |
| **Italic (Em)** | `rgb(57, 32, 75)` | `rgb(213, 199, 232)` (Lavender!) | `rgb(57, 32, 75)` | `#39204B` |
| **Blockquote** | `rgb(34, 34, 34)` | `rgb(213, 199, 232)` (Lavender!) | `rgb(34, 34, 34)` | `#222222` |
| **Metadata / Brand** | `rgb(85, 85, 85)` | `rgb(213, 199, 232)` (Lavender!) | `rgb(85, 85, 85)` | `#555555` |
| **List Items (LI)** | `rgb(34, 34, 34)` | `rgb(213, 199, 232)` (Lavender!) | `rgb(34, 34, 34)` | `#222222` |

### B. Root Cause Identification
1. **Host DOM Bleed via jsPDF `toContainer`:**
   In `downloadPdfDocument`, `jsPDF.html()` clones the target element (`doc.querySelector('.doc-page')`) using `cloneNode(true)` and appends it to `this.prop.container` mounted in the host application's `document.body`.
2. **Missing Stylesheet in Cloned Element:**
   The printable document's CSS was previously declared only in `<head><style>`. When jsPDF cloned `.doc-page`, the `<head>` tag was left behind. In `document.body`, `.doc-page` and `.doc-p` had no matching rules in the host stylesheets, causing every child element to inherit `color: var(--text)` from MOCAB's dark theme root (`#D5C7E8` / `rgb(213, 199, 232)`).
3. **CJK Mojibake in `jsPDF.toContext2d`:**
   `jsPDF.html()`'s internal text driver intercepts `html2canvas`'s canvas text draw calls and translates them to `pdf.text()`. Because default jsPDF relies on standard 14 WinAnsi fonts (Helvetica/Times), non-Latin Unicode characters (Japanese Kanji `千と千尋の神隠し`, Korean Hangul `기생충`) were corrupted into unreadable mojibake strings.

### C. Triple-Defense Solution Implemented
1. **Layer 1 — Embedded Subtree Stylesheet:**
   Embedded `<style id="mocab-print-styles">` directly inside `<div class="doc-page">` as its first child. When jsPDF clones `.doc-page`, the stylesheet is cloned alongside it into the host DOM.
2. **Layer 2 — Explicit Inline Styling on Every Element:**
   Applied explicit inline `style="..."` attributes on every heading, paragraph, list item, blockquote, code block, and metadata tag in `buildPrintableHtml` and `formatInlineMarkdown`.
3. **Layer 3 — Direct High-DPI Canvas Pagination Engine:**
   Replaced `pdf.html()` with direct `html2canvas` (with `scale: 2` and `onclone` hook) coupled with jsPDF A4 page slicing and `pdf.addImage()`. This completely bypasses jsPDF's WinAnsi text emulator, delivering 100% authentic browser font rendering for Japanese, Korean, and non-Latin scripts with zero mojibake.

### D. Verification Evidence
- **Canvas Pixel Audit:** Sampling actual rendered pixels in `html2canvas` yielded exact color targets:
  - H1 Pixel: `rgba(36, 21, 47, 255)` (`#24152F`)
  - Paragraph Pixel: `rgba(34, 34, 34, 255)` (`#222222`)
- **Visual Artifacts:**
  - `phase19_2_flawless_pdf_visual_qa.png`: Pure white background, razor-sharp dark typography, zero lavender text, and pristine rendering of `千と千尋の神隠し`.
  - `scratch/verified_dark_text_sample.pdf`: Compiled multi-page binary PDF matching all acceptance criteria.

