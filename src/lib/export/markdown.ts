/**
 * MOCAB — Markdown Export Utility (Phase 19)
 * Mengunduh dokumen riset sinema dalam format file .md murni dengan encoding UTF-8.
 */

export function downloadMarkdownFile(content: string, filenameBase: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    const filename = filenameBase.endsWith('.md') ? filenameBase : `${filenameBase}.md`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);

    return true;
  } catch (err) {
    console.error('Gagal mengunduh file Markdown:', err);
    return false;
  }
}
