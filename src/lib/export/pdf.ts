/**
 * MOCAB — PDF Document Export Engine (Phase 19)
 * Menghasilkan dokumen PDF profesional berlatar putih bersih (clean white ivory)
 * dengan tipografi elegan, margin standar A4, pemisahan halaman (page-break),
 * dan dukungan penuh karakter Unicode (Kanji, Hangul, Cyrillic, dll.)
 */

import { jsPDF } from 'jspdf';
import type { Movie, ExportTemplateId } from '@/types';

export interface GeneratePdfOptions {
  title: string;
  subtitle?: string;
  markdownContent: string;
  filenameBase: string;
  movie?: Movie;
  movies?: Movie[];
  templateId?: ExportTemplateId;
  topic?: string;
}

/**
 * Mengubah teks Markdown riset film menjadi HTML dokumen cetak formal yang bersih
 * (khusus untuk dirender ke PDF atau browser print).
 */
export function buildPrintableHtml(options: {
  title: string;
  subtitle?: string;
  markdownContent: string;
  isBatch?: boolean;
}): string {
  const { title, subtitle, markdownContent, isBatch = false } = options;

  // Simple, resilient parser untuk heading, bold, quote, list, dan hr
  const htmlBody = markdownContent
    .split(/\n\s*\n/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';

      // Page Break / Divider
      if (trimmed === '---') {
        return '<hr class="doc-divider" />';
      }

      // H1
      if (trimmed.startsWith('# ')) {
        return `<h1 class="doc-h1">${escapeHtml(trimmed.slice(2))}</h1>`;
      }

      // H2
      if (trimmed.startsWith('## ')) {
        const text = trimmed.slice(3);
        const isFilmHeader = isBatch && /^\d{2}\./.test(text);
        return `<h2 class="doc-h2 ${isFilmHeader ? 'film-break-header' : ''}">${escapeHtml(text)}</h2>`;
      }

      // H3
      if (trimmed.startsWith('### ')) {
        return `<h3 class="doc-h3">${escapeHtml(trimmed.slice(4))}</h3>`;
      }

      // Blockquote
      if (trimmed.startsWith('> ')) {
        return `<blockquote class="doc-quote">${escapeHtml(trimmed.slice(2).replace(/^"+|"+$/g, ''))}</blockquote>`;
      }

      // Bullet list
      if (trimmed.split('\n').every((line) => line.trim().startsWith('- '))) {
        const items = trimmed
          .split('\n')
          .map((line) => line.trim().slice(2))
          .map((item) => `<li>${formatInlineMarkdown(item)}</li>`)
          .join('');
        return `<ul class="doc-list">${items}</ul>`;
      }

      // Paragraph
      return `<p class="doc-p">${formatInlineMarkdown(trimmed)}</p>`;
    })
    .filter(Boolean)
    .join('\n');

  const currentDate = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full',
  }).format(new Date());

  return `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 18mm 15mm 18mm 15mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      color: #111827;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Noto Sans CJK JP", "Meiryo", "Malgun Gothic", "Yu Gothic", sans-serif;
      font-size: 11pt;
      line-height: 1.6;
    }

    .doc-page {
      max-width: 794px;
      margin: 0 auto;
      padding: 24px;
      background: #FFFFFF;
    }

    /* Masthead Header */
    .doc-masthead {
      border-bottom: 2px solid #111827;
      padding-bottom: 12px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }

    .doc-brand {
      font-family: monospace;
      font-size: 9pt;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      font-weight: bold;
      color: #374151;
    }

    .doc-date {
      font-size: 8.5pt;
      color: #6B7280;
    }

    /* Headings */
    .doc-h1 {
      font-family: Georgia, Cambria, serif;
      font-size: 20pt;
      line-height: 1.25;
      color: #111827;
      margin: 0 0 8px 0;
      font-weight: 700;
    }

    .doc-subtitle {
      font-size: 10.5pt;
      color: #4B5563;
      font-style: italic;
      margin: 0 0 20px 0;
    }

    .doc-h2 {
      font-family: Georgia, Cambria, serif;
      font-size: 13pt;
      color: #111827;
      border-bottom: 1px solid #E5E7EB;
      padding-bottom: 4px;
      margin: 22px 0 10px 0;
      font-weight: 700;
    }

    .doc-h3 {
      font-size: 10.5pt;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #4B5563;
      margin: 16px 0 6px 0;
      font-weight: 700;
    }

    /* Paragraphs and Lists */
    .doc-p {
      margin: 0 0 12px 0;
      color: #1F2937;
    }

    .doc-quote {
      border-left: 3px solid #111827;
      background: #F9FAFB;
      padding: 10px 14px;
      margin: 12px 0;
      font-size: 10.5pt;
      font-style: italic;
      color: #111827;
    }

    .doc-list {
      margin: 0 0 14px 0;
      padding-left: 20px;
    }

    .doc-list li {
      margin-bottom: 4px;
    }

    .doc-divider {
      border: none;
      border-top: 1px dashed #D1D5DB;
      margin: 24px 0;
    }

    /* Page Breaks for Multi-Film Dossiers */
    .film-break-header {
      break-before: page;
      page-break-before: always;
      padding-top: 12px;
    }

    .doc-footer {
      margin-top: 36px;
      padding-top: 12px;
      border-top: 1px solid #E5E7EB;
      font-size: 8pt;
      color: #9CA3AF;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="doc-page">
    <header class="doc-masthead">
      <div class="doc-brand">MOCAB // RESEARCH DOSSIER ARCHIVE</div>
      <div class="doc-date">${currentDate}</div>
    </header>

    ${subtitle ? `<div class="doc-subtitle">${escapeHtml(subtitle)}</div>` : ''}

    <main>
      ${htmlBody}
    </main>

    <footer class="doc-footer">
      <span>MOVIE CABIN (MOCAB) — BERUANG SASTRA</span>
      <span>DOKUMEN RISET KONTEN SINEMA</span>
    </footer>
  </div>
</body>
</html>
  `;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatInlineMarkdown(text: string): string {
  let res = escapeHtml(text);
  // Bold: **text**
  res = res.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // Italic: *text*
  res = res.replace(/\*(.*?)\*/g, '<em>$1</em>');
  // Code / Tag: `code`
  res = res.replace(/`([^`]+)`/g, '<code>$1</code>');
  return res;
}

/**
 * Mengunduh dokumen PDF secara langsung dari elemen HTML dokumen formal.
 */
export async function downloadPdfDocument(options: {
  htmlContent: string;
  filenameBase: string;
}): Promise<boolean> {
  const { htmlContent, filenameBase } = options;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    // 1. Buat iframe terisolasi yang tidak tampak di viewport
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.top = '-9999px';
    iframe.style.left = '-9999px';
    iframe.style.width = '794px';
    iframe.style.height = '1123px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return false;
    }

    doc.open();
    doc.write(htmlContent);
    doc.close();

    // Tunggu font dan layout selesai dirender
    await new Promise((resolve) => setTimeout(resolve, 300));

    const element = doc.querySelector('.doc-page') as HTMLElement || doc.body;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
    });

    const safeFilename = filenameBase.endsWith('.pdf') ? filenameBase : `${filenameBase}.pdf`;

    await pdf.html(element, {
      callback: (outDoc) => {
        outDoc.save(safeFilename);
        document.body.removeChild(iframe);
      },
      x: 0,
      y: 0,
      width: 595.28, // A4 width in pt
      windowWidth: 794, // Standard 96 DPI viewport width
      margin: [18, 18, 18, 18],
      autoPaging: 'text',
    });

    return true;
  } catch (err) {
    console.error('Gagal mengompilasi PDF:', err);
    return false;
  }
}

/**
 * Membuka jendela cetak / Print-to-PDF native browser yang mendukung
 * resolusi vektor 100% dan font native OS.
 */
export function openPrintDialog(htmlContent: string): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const printWindow = window.open('', '_blank', 'width=880,height=800');
    if (!printWindow) return false;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();

    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 350);

    return true;
  } catch (err) {
    console.error('Gagal membuka jendela cetak:', err);
    return false;
  }
}
