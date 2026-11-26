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
        return '<hr class="doc-divider" style="border: none !important; border-top: 1.5px dashed #D8D0DF !important; margin: 24px 0;" />';
      }

      // H1
      if (trimmed.startsWith('# ')) {
        return `<h1 class="doc-h1" style="font-family: Georgia, Cambria, 'Times New Roman', serif; font-size: 20pt; line-height: 1.25; color: #24152F !important; margin: 0 0 10px 0; font-weight: 700;">${escapeHtml(trimmed.slice(2))}</h1>`;
      }

      // H2
      if (trimmed.startsWith('## ')) {
        const lines = trimmed.split('\n');
        const text = lines[0].slice(3).trim();
        const isFilmHeader = isBatch && /^\d{2}\./.test(text);
        const headingHtml = `<h2 class="doc-h2 ${isFilmHeader ? 'film-break-header' : ''}" style="font-family: Georgia, Cambria, 'Times New Roman', serif; font-size: 13pt; color: #39204B !important; border-bottom: 1.5px solid #D8D0DF !important; padding-bottom: 4px; margin: 24px 0 10px 0; font-weight: 700;">${escapeHtml(text)}</h2>`;
        if (lines.length > 1) {
          const rest = lines.slice(1).join('\n').trim();
          return `${headingHtml}\n<p class="doc-p" style="margin: 0 0 12px 0; color: #222222 !important; font-size: 11pt; line-height: 1.6;">${formatInlineMarkdown(rest)}</p>`;
        }
        return headingHtml;
      }

      // H3
      if (trimmed.startsWith('### ')) {
        const lines = trimmed.split('\n');
        const text = lines[0].slice(4).trim();
        const headingHtml = `<h3 class="doc-h3" style="font-family: Georgia, Cambria, 'Times New Roman', serif; font-size: 10.5pt; text-transform: uppercase; letter-spacing: 0.05em; color: #39204B !important; margin: 18px 0 6px 0; font-weight: 700;">${escapeHtml(text)}</h3>`;
        if (lines.length > 1) {
          const rest = lines.slice(1).join('\n').trim();
          return `${headingHtml}\n<p class="doc-p" style="margin: 0 0 12px 0; color: #222222 !important; font-size: 11pt; line-height: 1.6;">${formatInlineMarkdown(rest)}</p>`;
        }
        return headingHtml;
      }

      // Blockquote
      if (trimmed.startsWith('> ')) {
        return `<blockquote class="doc-quote" style="border-left: 3.5px solid #39204B !important; background-color: #F8F5FA !important; padding: 10px 14px; margin: 14px 0; font-size: 10.5pt; font-style: italic; color: #222222 !important; border-radius: 0 6px 6px 0;">${escapeHtml(trimmed.slice(2).replace(/^"+|"+$/g, ''))}</blockquote>`;
      }

      // Bullet list
      if (trimmed.split('\n').every((line) => line.trim().startsWith('- '))) {
        const items = trimmed
          .split('\n')
          .map((line) => line.trim().slice(2))
          .map((item) => `<li style="margin-bottom: 5px; color: #222222 !important; line-height: 1.5;">${formatInlineMarkdown(item)}</li>`)
          .join('');
        return `<ul class="doc-list" style="margin: 0 0 14px 0; padding-left: 20px; color: #222222 !important;">${items}</ul>`;
      }

      // Paragraph
      return `<p class="doc-p" style="margin: 0 0 12px 0; color: #222222 !important; font-size: 11pt; line-height: 1.6;">${formatInlineMarkdown(trimmed)}</p>`;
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
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color: #222222;
    }

    body {
      margin: 0;
      padding: 0;
      background-color: #FFFFFF !important;
      color: #222222 !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Noto Sans CJK JP", "Meiryo", "Malgun Gothic", "Yu Gothic", sans-serif;
      font-size: 11pt;
      line-height: 1.6;
    }

    .doc-page {
      width: 794px;
      max-width: 794px;
      box-sizing: border-box;
      margin: 0 auto;
      padding: 24px 28px;
      background-color: #FFFFFF !important;
      color: #222222 !important;
    }

    /* Masthead Header */
    .doc-masthead {
      border-bottom: 2px solid #39204B !important;
      padding-bottom: 12px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }

    .doc-brand {
      font-family: "Courier New", Courier, monospace;
      font-size: 9pt;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      font-weight: 700;
      color: #555555 !important;
    }

    .doc-date {
      font-size: 8.5pt;
      color: #555555 !important;
    }

    /* Headings */
    .doc-h1 {
      font-family: Georgia, Cambria, "Times New Roman", serif;
      font-size: 20pt;
      line-height: 1.25;
      color: #24152F !important;
      margin: 0 0 10px 0;
      font-weight: 700;
      page-break-after: avoid;
      break-after: avoid;
    }

    .doc-subtitle {
      font-size: 10.5pt;
      color: #555555 !important;
      font-style: italic;
      margin: 0 0 20px 0;
      page-break-after: avoid;
      break-after: avoid;
    }

    .doc-h2 {
      font-family: Georgia, Cambria, "Times New Roman", serif;
      font-size: 13pt;
      color: #39204B !important;
      border-bottom: 1.5px solid #D8D0DF !important;
      padding-bottom: 4px;
      margin: 24px 0 10px 0;
      font-weight: 700;
      page-break-after: avoid;
      break-after: avoid;
    }

    .doc-h3 {
      font-family: Georgia, Cambria, "Times New Roman", serif;
      font-size: 10.5pt;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #39204B !important;
      margin: 18px 0 6px 0;
      font-weight: 700;
      page-break-after: avoid;
      break-after: avoid;
    }

    /* Paragraphs and Lists */
    .doc-p {
      margin: 0 0 12px 0;
      color: #222222 !important;
      font-size: 11pt;
      line-height: 1.6;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .doc-p strong, .doc-list strong, strong {
      color: #24152F !important;
      font-weight: 700;
    }

    em {
      color: #39204B !important;
      font-style: italic;
    }

    code {
      background-color: #F8F5FA !important;
      border: 1px solid #D8D0DF !important;
      color: #39204B !important;
      padding: 2px 5px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 9.5pt;
    }

    .doc-quote {
      border-left: 3.5px solid #39204B !important;
      background-color: #F8F5FA !important;
      padding: 10px 14px;
      margin: 14px 0;
      font-size: 10.5pt;
      font-style: italic;
      color: #222222 !important;
      page-break-inside: avoid;
      break-inside: avoid;
      border-radius: 0 6px 6px 0;
    }

    .doc-list {
      margin: 0 0 14px 0;
      padding-left: 22px;
      color: #222222 !important;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .doc-list li {
      margin-bottom: 5px;
      color: #222222 !important;
      line-height: 1.5;
    }

    .doc-divider {
      border: none !important;
      border-top: 1.5px dashed #D8D0DF !important;
      margin: 24px 0;
      page-break-after: avoid;
      break-after: avoid;
    }

    /* Page Breaks for Multi-Film Dossiers */
    .film-break-header {
      break-before: page !important;
      page-break-before: always !important;
      padding-top: 14px;
    }

    .doc-footer {
      margin-top: 36px;
      padding-top: 12px;
      border-top: 1px solid #D8D0DF !important;
      font-size: 8.5pt;
      color: #555555 !important;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body style="background-color: #FFFFFF !important; color: #222222 !important; margin: 0; padding: 0;">
  <div class="doc-page" style="background-color: #FFFFFF !important; color: #222222 !important; width: 794px; max-width: 794px; box-sizing: border-box; margin: 0 auto; padding: 24px 28px;">
    <!-- Embedded isolated stylesheet to survive jsPDF element cloning into host document.body -->
    <style>
      .doc-page, .doc-page * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .doc-h1 { color: #24152F !important; }
      .doc-h2 { color: #39204B !important; }
      .doc-h3 { color: #39204B !important; }
      .doc-p { color: #222222 !important; }
      .doc-p strong, .doc-list strong, strong { color: #24152F !important; }
      em { color: #39204B !important; }
      .doc-quote { color: #222222 !important; border-left: 3.5px solid #39204B !important; background-color: #F8F5FA !important; }
      .doc-brand, .doc-date, .doc-subtitle, .doc-footer { color: #555555 !important; }
      .doc-list li { color: #222222 !important; }
      code { color: #39204B !important; background-color: #F8F5FA !important; border: 1px solid #D8D0DF !important; }
    </style>

    <header class="doc-masthead" style="border-bottom: 2px solid #39204B !important; padding-bottom: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end;">
      <div class="doc-brand" style="font-family: 'Courier New', Courier, monospace; font-size: 9pt; letter-spacing: 0.12em; text-transform: uppercase; font-weight: 700; color: #555555 !important;">MOCAB // RESEARCH DOSSIER ARCHIVE</div>
      <div class="doc-date" style="font-size: 8.5pt; color: #555555 !important;">${currentDate}</div>
    </header>

    ${subtitle ? `<div class="doc-subtitle" style="font-size: 10.5pt; color: #555555 !important; font-style: italic; margin: 0 0 20px 0;">${escapeHtml(subtitle)}</div>` : ''}

    <main>
      ${htmlBody}
    </main>

    <footer class="doc-footer" style="margin-top: 36px; padding-top: 12px; border-top: 1px solid #D8D0DF !important; font-size: 8.5pt; color: #555555 !important; display: flex; justify-content: space-between;">
      <span style="color: #555555 !important;">MOVIE CABIN (MOCAB) — BERUANG SASTRA</span>
      <span style="color: #555555 !important;">DOKUMEN RISET KONTEN SINEMA</span>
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
  res = res.replace(/\*\*(.*?)\*\*/g, '<strong style="color: #24152F !important; font-weight: 700;">$1</strong>');
  // Italic: *text*
  res = res.replace(/\*(.*?)\*/g, '<em style="color: #39204B !important; font-style: italic;">$1</em>');
  // Code / Tag: `code`
  res = res.replace(/`([^`]+)`/g, '<code style="background-color: #F8F5FA !important; border: 1px solid #D8D0DF !important; color: #39204B !important; padding: 2px 5px; border-radius: 4px; font-family: monospace; font-size: 9.5pt;">$1</code>');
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

    // Hard-lock base styles on element before html2canvas rendering
    element.style.setProperty('background-color', '#FFFFFF', 'important');
    element.style.setProperty('color', '#222222', 'important');

    const html2canvasModule = await import('html2canvas');
    const html2canvas = html2canvasModule.default || html2canvasModule;

    const canvas = await html2canvas(element, {
      backgroundColor: '#FFFFFF',
      scale: 2,
      logging: false,
      useCORS: true,
      onclone: (clonedDoc: Document) => {
        // Hard enforce explicit theme-independent print colors on cloned document
        const clonedPage = clonedDoc.querySelector('.doc-page') as HTMLElement | null;
        if (clonedPage) {
          clonedPage.style.setProperty('background-color', '#FFFFFF', 'important');
          clonedPage.style.setProperty('color', '#222222', 'important');
        }
        clonedDoc.querySelectorAll<HTMLElement>('.doc-p, .doc-list, .doc-list li, p, li').forEach((el) => {
          el.style.setProperty('color', '#222222', 'important');
        });
        clonedDoc.querySelectorAll<HTMLElement>('.doc-h1, h1').forEach((el) => {
          el.style.setProperty('color', '#24152F', 'important');
        });
        clonedDoc.querySelectorAll<HTMLElement>('.doc-h2, .doc-h3, h2, h3').forEach((el) => {
          el.style.setProperty('color', '#39204B', 'important');
        });
        clonedDoc.querySelectorAll<HTMLElement>('.doc-brand, .doc-date, .doc-subtitle, .doc-footer, .doc-footer span').forEach((el) => {
          el.style.setProperty('color', '#555555', 'important');
        });
        clonedDoc.querySelectorAll<HTMLElement>('strong, .doc-p strong, .doc-list strong').forEach((el) => {
          el.style.setProperty('color', '#24152F', 'important');
        });
        clonedDoc.querySelectorAll<HTMLElement>('em').forEach((el) => {
          el.style.setProperty('color', '#39204B', 'important');
        });
        clonedDoc.querySelectorAll<HTMLElement>('.doc-quote').forEach((el) => {
          el.style.setProperty('color', '#222222', 'important');
          el.style.setProperty('border-left', '3.5px solid #39204B', 'important');
          el.style.setProperty('background-color', '#F8F5FA', 'important');
        });
        clonedDoc.querySelectorAll<HTMLElement>('code').forEach((el) => {
          el.style.setProperty('color', '#39204B', 'important');
          el.style.setProperty('background-color', '#F8F5FA', 'important');
          el.style.setProperty('border', '1px solid #D8D0DF', 'important');
        });
      },
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
    });

    const safeFilename = filenameBase.endsWith('.pdf') ? filenameBase : `${filenameBase}.pdf`;

    // A4 dimensions in pt = 595.28 x 841.89, margins = 24pt
    // Content dimensions in pt: width = 547.28 pt, height = 793.89 pt
    const pageWidth = 595.28;
    const pageHeight = 841.89;
    const margin: [number, number, number, number] = [24, 24, 24, 24];
    const contentWidth = pageWidth - margin[1] - margin[3]; // 547.28 pt
    const contentHeight = pageHeight - margin[0] - margin[2]; // 793.89 pt

    // 1 content page height in canvas pixels (maintaining exact A4 aspect ratio)
    const pageHeightPx = canvas.width * (contentHeight / contentWidth);

    let renderedHeightPx = 0;
    let pageIndex = 0;

    while (renderedHeightPx < canvas.height) {
      if (pageIndex > 0) {
        pdf.addPage('a4', 'portrait');
      }

      const currentSliceHeightPx = Math.min(pageHeightPx, canvas.height - renderedHeightPx);

      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = currentSliceHeightPx;
      const pageCtx = pageCanvas.getContext('2d');

      if (pageCtx) {
        pageCtx.fillStyle = '#FFFFFF';
        pageCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        pageCtx.drawImage(
          canvas,
          0,
          renderedHeightPx,
          canvas.width,
          currentSliceHeightPx,
          0,
          0,
          canvas.width,
          currentSliceHeightPx
        );

        const sliceHeightPt = (currentSliceHeightPx / canvas.width) * contentWidth;

        pdf.addImage(
          pageCanvas.toDataURL('image/jpeg', 0.98),
          'JPEG',
          margin[3],
          margin[0],
          contentWidth,
          sliceHeightPt,
          undefined,
          'FAST'
        );
      }

      renderedHeightPx += currentSliceHeightPx;
      pageIndex++;
    }

    pdf.save(safeFilename);
    document.body.removeChild(iframe);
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
