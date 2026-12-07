import type {
  Movie,
  ExportTemplateId,
  ExportTemplateOption,
  BatchDossierParams,
} from '@/types';

/**
 * Daftar opsi template ekspor konten riset sinema MOCAB (Phase 19).
 */
export const EXPORT_TEMPLATES: ExportTemplateOption[] = [
  {
    id: 'youtube',
    label: 'YouTube Video Essay',
    shortLabel: 'YouTube',
    description: 'Naskah riset mendalam dengan premis, tesis konten, adegan kunci, dan pertanyaan eksplorasi naratif.',
    targetPlatform: 'YouTube (Long-form)',
    icon: 'video',
  },
  {
    id: 'reels',
    label: 'TikTok / Instagram Reels',
    shortLabel: 'Short-Form',
    description: 'Brief konten vertikal dengan hook emosional 3 detik, konflik utama, b-roll adegan, dan arah CTA.',
    targetPlatform: 'TikTok / Reels / Shorts',
    icon: 'smartphone',
  },
  {
    id: 'twitter',
    label: 'Twitter / X Thread Outline',
    shortLabel: 'X Thread',
    description: 'Struktur utas ringkas bertahap dari tweet pembuka (hook), konteks, poin observasi, hingga refleksi penutup.',
    targetPlatform: 'X (Twitter)',
    icon: 'message-square',
  },
  {
    id: 'letterboxd',
    label: 'Letterboxd Review Log',
    shortLabel: 'Letterboxd',
    description: 'Catatan ulasan sinematik personal berbasis impresi estetika, tema, adegan favorit, dan rating.',
    targetPlatform: 'Letterboxd / Blog',
    icon: 'star',
  },
  {
    id: 'generic',
    label: 'Generic Research Markdown',
    shortLabel: 'Markdown',
    description: 'Dokumentasi riset arsip lengkap dalam format Markdown standar untuk Notion, Obsidian, atau arsip lokal.',
    targetPlatform: 'Universal / Notion / Obsidian',
    icon: 'file-text',
  },
];

/**
 * Helper untuk membersihkan string dan menghilangkan baris kosong tak berguna.
 */
function clean(str?: string | null): string {
  return (str || '').trim();
}

/**
 * Helper untuk format judul dan tahun film.
 */
function getFilmHeading(movie: Movie): string {
  const t = clean(movie.title);
  const y = movie.year && String(movie.year) !== '?' ? String(movie.year).trim() : '';
  return y ? `${t} (${y})` : t;
}

/**
 * A. Template: YouTube Video Essay
 */
export function formatYouTubeEssay(movie: Movie): string {
  const sections: string[] = [];
  const filmHeading = getFilmHeading(movie);
  const origTitle = clean(movie.originalTitle);
  const log = movie.log;

  sections.push(`# YOUTUBE VIDEO ESSAY RESEARCH: ${filmHeading.toUpperCase()}`);
  if (origTitle && origTitle.toLowerCase() !== movie.title.toLowerCase()) {
    sections.push(`*Judul Asli: ${origTitle}*`);
  }

  // 1. Film Context
  const contextLines: string[] = ['## 1. Film Context'];
  contextLines.push(`- **Judul Film**: ${movie.title}`);
  if (origTitle && origTitle.toLowerCase() !== movie.title.toLowerCase()) {
    contextLines.push(`- **Judul Asli / Transliterasi**: ${origTitle}`);
  }
  if (movie.year && String(movie.year) !== '?') {
    contextLines.push(`- **Tahun Rilis**: ${movie.year}`);
  }
  if (movie.runtime && String(movie.runtime) !== '?') {
    contextLines.push(`- **Durasi**: ${movie.runtime} menit`);
  }
  if (log?.rating) {
    contextLines.push(`- **Rating Riset**: ${log.rating}/10`);
  }
  if (log?.contentPotential) {
    contextLines.push(`- **Skor Potensi Konten**: ${log.contentPotential}/10`);
  }
  if (movie.moods && movie.moods.length > 0) {
    contextLines.push(`- **Nuansa / Mood Sinema**: ${movie.moods.map((m) => `#${m}`).join(' ')}`);
  }
  if (clean(movie.synopsis)) {
    contextLines.push(`- **Sinopsis Singkat**: ${clean(movie.synopsis)}`);
  }
  sections.push(contextLines.join('\n'));

  // 2. Central Thesis / Content Angle
  if (log && clean(log.angle)) {
    sections.push(`## 2. Central Thesis / Content Angle\n> "${clean(log.angle)}"`);
  }

  // 3. Human Conflict or Central Theme
  if (log && clean(log.theme)) {
    sections.push(`## 3. Human Conflict & Central Theme\n${clean(log.theme)}`);
  }

  // 4. Supporting Key Scene
  if (log && clean(log.scene)) {
    sections.push(`## 4. Supporting Key Scene (Visual Anchor)\n${clean(log.scene)}`);
  }

  // 5. Analytical Observations
  if (log && clean(log.notes)) {
    sections.push(`## 5. Analytical Observations\n${clean(log.notes)}`);
  }

  // 6. Research Development Questions (Prompting the creator's video essay scriptwriting)
  const devQuestions: string[] = ['## 6. Research Development Questions'];
  if (log?.scene && log?.theme) {
    devQuestions.push(`- Bagaimana momen adegan "${clean(log.scene)}" secara simbolik mencerminkan gagasan tentang "${clean(log.theme)}"?`);
  } else if (log?.theme) {
    devQuestions.push(`- Apa kontradiksi moral atau emosional karakter utama yang paling kuat mengangkat tema "${clean(log.theme)}"?`);
  }
  if (log?.angle) {
    devQuestions.push(`- Argumen tandingan apa yang mungkin muncul terhadap tesis "${clean(log.angle)}", dan bagaimana video ini menjawabnya?`);
  }
  devQuestions.push('- Motif visual, komposisi framing, atau transisi suara apa yang paling efektif dijadikan cuplikan pembuka video essay?');
  sections.push(devQuestions.join('\n'));

  return sections.join('\n\n');
}

/**
 * B. Template: TikTok / Instagram Reels
 */
export function formatShortFormReels(movie: Movie): string {
  const sections: string[] = [];
  const filmHeading = getFilmHeading(movie);
  const log = movie.log;

  sections.push(`# SHORT-FORM CONTENT RESEARCH: ${filmHeading.toUpperCase()}`);

  // 1. Content Premise
  if (log && clean(log.angle)) {
    sections.push(`## 1. Premis Konten (3-5 Detik Pertama)\n${clean(log.angle)}`);
  } else {
    sections.push(`## 1. Premis Konten\nFilm: ${filmHeading}`);
  }

  // 2. Suggested Emotional Hook Direction
  const hookLines: string[] = ['## 2. Suggested Emotional Hook Direction'];
  if (log && clean(log.theme)) {
    hookLines.push(`- *"Pernah nggak lu ngerasa ketika ${clean(log.theme)}..."*`);
  }
  hookLines.push(`- *"Film ${movie.title} punya cara paling brutal/menyentuh untuk nunjukin hal ini."*`);
  sections.push(hookLines.join('\n'));

  // 3. Main Conflict or Question
  if (log && clean(log.theme)) {
    sections.push(`## 3. Konflik / Pertanyaan Utama\n${clean(log.theme)}`);
  }

  // 4. Supporting Memorable Scene
  if (log && clean(log.scene)) {
    sections.push(`## 4. Adegan Pendukung Utama (B-Roll / Visual Focus)\n${clean(log.scene)}`);
  }

  // 5. Analytical Observations
  if (log && clean(log.notes)) {
    sections.push(`## 5. Observasi Naratif Singkat\n${clean(log.notes)}`);
  }

  // 6. Closing Reflection / CTA Direction
  sections.push(
    '## 6. Closing Reflection / CTA Direction\n- Ajukan pertanyaan dilema kepada audiens di kolom komentar.\n- Rekomendasikan film ini untuk penonton yang menyukai nuansa serupa.'
  );

  return sections.join('\n\n');
}

/**
 * C. Template: Twitter / X Thread
 */
export function formatTwitterThread(movie: Movie): string {
  const sections: string[] = [];
  const filmHeading = getFilmHeading(movie);
  const origTitle = clean(movie.originalTitle);
  const log = movie.log;

  sections.push(`# X / TWITTER THREAD OUTLINE: ${filmHeading.toUpperCase()}`);

  // 1. Main Thesis
  const hookText = log && clean(log.angle) ? clean(log.angle) : `Sebuah eksplorasi tentang ${filmHeading}`;
  sections.push(`## 1. Main Thesis (Tweet 1 / Hook)\n${hookText} — sebuah utas singkat tentang ${filmHeading}. 🧵👇`);

  // 2. Film Context
  const contextParts: string[] = [`Karya ${movie.title}`];
  if (origTitle && origTitle.toLowerCase() !== movie.title.toLowerCase()) {
    contextParts.push(`(${origTitle})`);
  }
  if (movie.year && String(movie.year) !== '?') {
    contextParts.push(`yang dirilis tahun ${movie.year}`);
  }
  if (log && clean(log.theme)) {
    contextParts.push(`ini menelusuri secara intim tentang ${clean(log.theme)}.`);
  } else {
    contextParts.push('menghadirkan pengalaman sinematik yang patut dibahas kembali.');
  }
  sections.push(`## 2. Film Context (Tweet 2)\n${contextParts.join(' ')}`);

  // 3. Key Observations
  if (log && clean(log.notes)) {
    sections.push(`## 3. Key Observations (Tweet 3-4)\n${clean(log.notes)}`);
  }

  // 4. Supporting Scene
  if (log && clean(log.scene)) {
    sections.push(`## 4. Supporting Scene (Tweet 5 / Momen Kunci)\nMomen yang paling membekas:\n${clean(log.scene)}`);
  }

  // 5. Concluding Reflection
  const closingTheme = log && clean(log.theme) ? clean(log.theme) : 'refleksi kehidupan';
  sections.push(
    `## 5. Concluding Reflection (Tweet Penutup)\nPada akhirnya, film ini mengingatkan kita tentang ${closingTheme}.\n\nBagaimana pandangan kalian tentang film ini? RT & reply pendapatmu! 🎬`
  );

  return sections.join('\n\n');
}

/**
 * D. Template: Letterboxd Review
 */
export function formatLetterboxdReview(movie: Movie): string {
  const sections: string[] = [];
  const filmHeading = getFilmHeading(movie);
  const log = movie.log;

  let ratingStars = '';
  if (log?.rating) {
    const starCount = Math.round(log.rating / 2);
    ratingStars = '★'.repeat(starCount) + (log.rating % 2 >= 1 ? '½' : '');
  }

  sections.push(`# LETTERBOXD REVIEW: ${filmHeading.toUpperCase()}`);
  if (ratingStars) {
    sections.push(`Rating: ${ratingStars} (${log?.rating}/10)`);
  }

  if (log && clean(log.angle)) {
    sections.push(`## Refleksi Inti\n"${clean(log.angle)}"`);
  }

  if (log && clean(log.theme)) {
    sections.push(`## Tema Sentral\n${clean(log.theme)}`);
  }

  if (log && clean(log.scene)) {
    sections.push(`## Adegan Membekas\n${clean(log.scene)}`);
  }

  if (log && clean(log.notes)) {
    sections.push(`## Catatan Analisis Pribadi\n${clean(log.notes)}`);
  }

  return sections.join('\n\n');
}

/**
 * E. Template: Generic Research Markdown
 */
export function formatGenericMarkdown(movie: Movie): string {
  const sections: string[] = [];
  const filmHeading = getFilmHeading(movie);
  const origTitle = clean(movie.originalTitle);
  const log = movie.log;

  sections.push(`# MOCAB RESEARCH DOSSIER — ${filmHeading.toUpperCase()}`);

  const metaLines: string[] = [];
  if (origTitle && origTitle.toLowerCase() !== movie.title.toLowerCase()) {
    metaLines.push(`**Original Title:** ${origTitle}`);
  }
  if (movie.year && String(movie.year) !== '?') {
    metaLines.push(`**Year:** ${movie.year}`);
  }
  if (movie.runtime && String(movie.runtime) !== '?') {
    metaLines.push(`**Runtime:** ${movie.runtime}m`);
  }
  if (log?.rating) {
    metaLines.push(`**Rating:** ${log.rating}/10`);
  }
  if (log?.contentPotential) {
    metaLines.push(`**Content Potential:** ${log.contentPotential}/10`);
  }
  if (movie.moods && movie.moods.length > 0) {
    metaLines.push(`**Moods:** ${movie.moods.map((m) => `#${m}`).join(' ')}`);
  }
  if (metaLines.length > 0) {
    sections.push(metaLines.join(' | '));
  }

  sections.push('---');

  if (log && clean(log.angle)) {
    sections.push(`### ANGLE KONTEN\n${clean(log.angle)}`);
  }

  if (log && clean(log.theme)) {
    sections.push(`### TEMA SENTRAL\n${clean(log.theme)}`);
  }

  if (log && clean(log.scene)) {
    sections.push(`### ADEGAN MEMBEKAS\n${clean(log.scene)}`);
  }

  if (log && clean(log.notes)) {
    sections.push(`### CATATAN ANALISIS\n${clean(log.notes)}`);
  }

  return sections.join('\n\n');
}

/**
 * Pemanggil format tunggal berdasarkan Template ID yang dipilih.
 */
export function formatSingleExport(movie: Movie, templateId: ExportTemplateId): string {
  switch (templateId) {
    case 'youtube':
      return formatYouTubeEssay(movie);
    case 'reels':
      return formatShortFormReels(movie);
    case 'twitter':
      return formatTwitterThread(movie);
    case 'letterboxd':
      return formatLetterboxdReview(movie);
    case 'generic':
    default:
      return formatGenericMarkdown(movie);
  }
}

/**
 * Format Batch Research Dossier untuk multi-record selection.
 */
export function formatBatchDossier(params: BatchDossierParams): string {
  const { movies, topic, includeCrossFilmNotes = true } = params;
  const sections: string[] = ['# MOCAB — MULTI-FILM RESEARCH DOSSIER'];

  const dateStr = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full',
  }).format(new Date());

  const headerLines: string[] = [];
  if (topic && clean(topic)) {
    headerLines.push(`**Topik Riset:** ${clean(topic)}`);
  }
  headerLines.push(`**Tanggal Ekspor:** ${dateStr}`);
  headerLines.push(`**Jumlah Film:** ${movies.length} Karya`);
  sections.push(headerLines.join('\n'));
  sections.push('---');

  movies.forEach((movie, index) => {
    const num = String(index + 1).padStart(2, '0');
    const filmHeading = getFilmHeading(movie);
    const origTitle = clean(movie.originalTitle);
    const log = movie.log;

    const movieBlock: string[] = [`## ${num}. ${filmHeading.toUpperCase()}`];

    if (origTitle && origTitle.toLowerCase() !== movie.title.toLowerCase()) {
      movieBlock.push(`*Judul Asli: ${origTitle}*`);
    }

    const subMeta: string[] = [];
    if (log?.rating) subMeta.push(`Rating: ${log.rating}/10`);
    if (log?.contentPotential) subMeta.push(`Potensi: ${log.contentPotential}/10`);
    if (movie.moods && movie.moods.length > 0) {
      subMeta.push(`Moods: ${movie.moods.map((m) => `#${m}`).join(' ')}`);
    }
    if (subMeta.length > 0) {
      movieBlock.push(`- ${subMeta.join(' | ')}`);
    }

    if (log && clean(log.angle)) {
      movieBlock.push(`### Angle Konten:\n${clean(log.angle)}`);
    }
    if (log && clean(log.theme)) {
      movieBlock.push(`### Tema Sentral:\n${clean(log.theme)}`);
    }
    if (log && clean(log.scene)) {
      movieBlock.push(`### Adegan Membekas:\n${clean(log.scene)}`);
    }
    if (log && clean(log.notes)) {
      movieBlock.push(`### Catatan Analisis:\n${clean(log.notes)}`);
    }

    sections.push(movieBlock.join('\n\n'));
    sections.push('---');
  });

  if (includeCrossFilmNotes) {
    sections.push(
      `## CROSS-FILM OBSERVATIONS & THEMATIC THREADS\n*(Ruang catatan terbuka untuk merajut benang merah dan sintesis antar-karya)*\n\n- **Benang Merah Naratif:**\n\n- **Perbandingan Pendekatan Sutradara / Visual:**\n\n- **Sintesis untuk Naskah / Video Essay:**\n`
    );
  }

  return sections.join('\n\n');
}

/**
 * Sanitasi string nama file untuk sistem operasi (menghapus karakter ilegal).
 */
export function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/\s+/g, '_')
    .replace(/-+/g, '-')
    .replace(/_+/g, '_')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 80);
}

/**
 * Menghasilkan nama file standar untuk ekspor (.md atau .pdf).
 */
export function getExportFilename(
  movieOrMovies: Movie | Movie[],
  templateId?: ExportTemplateId,
  topic?: string
): string {
  if (Array.isArray(movieOrMovies)) {
    const count = movieOrMovies.length;
    const cleanTopic = topic ? sanitizeFilename(topic) : '';
    if (cleanTopic) {
      return `MOCAB-Dossier_${cleanTopic}_${count}Films`;
    }
    return `MOCAB-Research-Dossier_${count}Films`;
  }

  const safeTitle = sanitizeFilename(movieOrMovies.title);
  const safeYear = movieOrMovies.year && String(movieOrMovies.year) !== '?' ? `_${movieOrMovies.year}` : '';
  const templateTag = templateId ? `_${templateId.toUpperCase()}` : '';
  return `MOCAB${templateTag}_${safeTitle}${safeYear}`;
}
