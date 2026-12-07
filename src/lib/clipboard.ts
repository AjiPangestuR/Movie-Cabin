/**
 * MOCAB — Shared Clipboard Utilities (Phase 18)
 * Menyediakan fungsi penyalinan clipboard yang aman (dengan fallback execCommand),
 * penanganan error yang anggun, serta generator format teks terstruktur untuk
 * Riset Konten Film, Jurnal Sinema, dan Catatan Pribadi.
 */

/**
 * Menyalin teks ke clipboard secara cross-browser & mobile friendly.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text || typeof text !== 'string') {
    return false;
  }

  // 1. Coba standard Clipboard API jika didukung browser & secure context
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Jika diblokir oleh permission atau konteks iframe, lanjut ke fallback
    }
  }

  // 2. Fallback untuk browser mobile lama atau non-secure context
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.top = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();

      const success = document.execCommand('copy');
      document.body.removeChild(textarea);
      return success;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Memformat 3 pilar riset konten film (Angle Konten, Tema Sentral, Adegan Membekas)
 * ke format plain text siap pakai untuk ChatGPT, Notion, atau naskah konten.
 *
 * Format:
 * MOCAB — CONTENT RESEARCH
 * Movie: {title} ({year})
 * Angle Konten: {angle}
 * Tema Sentral: {theme}
 * Adegan Membekas: {scene}
 * Notes: {notes}
 */
export function formatContentResearchText(params: {
  title: string;
  year?: number | string | null;
  angle?: string | null;
  theme?: string | null;
  scene?: string | null;
  notes?: string | null;
}): string {
  const lines: string[] = ['MOCAB — CONTENT RESEARCH'];

  // Judul Film & Tahun
  const cleanTitle = (params.title || '').trim();
  const cleanYear = params.year && String(params.year) !== '?' ? String(params.year).trim() : '';
  const movieLine = cleanYear ? `${cleanTitle} (${cleanYear})` : cleanTitle;
  if (movieLine) {
    lines.push(`Movie: ${movieLine}`);
  }

  // Angle Konten
  const cleanAngle = (params.angle || '').trim();
  if (cleanAngle) {
    lines.push(`Angle Konten: ${cleanAngle}`);
  }

  // Tema Sentral
  const cleanTheme = (params.theme || '').trim();
  if (cleanTheme) {
    lines.push(`Tema Sentral: ${cleanTheme}`);
  }

  // Adegan Membekas
  const cleanScene = (params.scene || '').trim();
  if (cleanScene) {
    lines.push(`Adegan Membekas: ${cleanScene}`);
  }

  // Catatan Tambahan (jika ada)
  const cleanNotes = (params.notes || '').trim();
  if (cleanNotes) {
    lines.push(`Notes: ${cleanNotes}`);
  }

  return lines.join('\n');
}

/**
 * Memformat entri Jurnal Sinema ke format plain text bersih dan terstruktur.
 *
 * Format:
 * MOCAB — JOURNAL ENTRY
 * Date: {entry date}
 * Title: {title}
 * Mood: {mood or 'N/A'}
 * Tags: #{tag1} #{tag2} ... (if any)
 * ---
 * {content}
 */
export function formatJournalEntryText(params: {
  title?: string | null;
  entryDate?: string | null;
  mood?: string | null;
  tags?: string[] | null;
  content?: string | null;
}): string {
  const lines: string[] = ['MOCAB — JOURNAL ENTRY'];

  const cleanDate = (params.entryDate || '').trim();
  if (cleanDate) {
    lines.push(`Date: ${cleanDate}`);
  }

  const cleanTitle = (params.title || '').trim();
  if (cleanTitle) {
    lines.push(`Title: ${cleanTitle}`);
  }

  const cleanMood = (params.mood || '').trim();
  if (cleanMood) {
    lines.push(`Mood: ${cleanMood}`);
  }

  if (params.tags && Array.isArray(params.tags) && params.tags.length > 0) {
    const formattedTags = params.tags
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .join(' ');
    if (formattedTags) {
      lines.push(`Tags: ${formattedTags}`);
    }
  }

  const cleanContent = (params.content || '').trim();
  if (cleanContent) {
    lines.push('---');
    lines.push(cleanContent);
  }

  return lines.join('\n');
}

/**
 * Memformat Catatan Pribadi ke format plain text bersih dan terstruktur.
 *
 * Format:
 * MOCAB — PERSONAL NOTE
 * Title: {title or 'Tanpa Judul'}
 * Date: {formatted date or timestamp}
 * Tags: #{tag1} #{tag2} ... (if any)
 * ---
 * {content}
 */
export function formatPersonalNoteText(params: {
  title?: string | null;
  createdAt?: string | null;
  tags?: string[] | null;
  content?: string | null;
}): string {
  const lines: string[] = ['MOCAB — PERSONAL NOTE'];

  const cleanTitle = (params.title || '').trim();
  lines.push(`Title: ${cleanTitle || 'Tanpa Judul'}`);

  const cleanDate = (params.createdAt || '').trim();
  if (cleanDate) {
    lines.push(`Date: ${cleanDate}`);
  }

  if (params.tags && Array.isArray(params.tags) && params.tags.length > 0) {
    const formattedTags = params.tags
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .join(' ');
    if (formattedTags) {
      lines.push(`Tags: ${formattedTags}`);
    }
  }

  const cleanContent = (params.content || '').trim();
  if (cleanContent) {
    lines.push('---');
    lines.push(cleanContent);
  }

  return lines.join('\n');
}
