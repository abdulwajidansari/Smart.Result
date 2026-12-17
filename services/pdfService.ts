import * as htmlToImage from 'html-to-image';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { EMBEDDED_FONTS_CSS } from './urduFontEmbed';

export interface PDFExportOptions {
  elementId: string;
  filename: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'legal' | 'a4';
  onProgress?: (current: number, total: number) => void;
}

/**
 * Captures an HTML element into a high-resolution JPEG Data URL.
 * Uses native SVG foreignObject rasterization (via html-to-image) with embedded
 * Noto Nastaliq Urdu font for 100% accurate Urdu Nastaliq calligraphy, HarfBuzz ligatures,
 * and zero word overlapping ("gudmud").
 */
export async function captureElementToJpeg(
  element: HTMLElement,
  pixelRatio: number = 2.0
): Promise<string> {
  const filter = (node: Node) => {
    if (node instanceof HTMLElement && (node.classList.contains('no-print') || node.classList.contains('hidden-print'))) {
      return false;
    }
    return true;
  };

  const width = element.offsetWidth || element.clientWidth || element.scrollWidth;
  const height = element.offsetHeight || element.clientHeight || element.scrollHeight;

  // Reset computed auto-margins on the cloned root node so html-to-image
  // does not shift the page rightward inside the SVG foreignObject.
  const resetMarginStyle: Partial<CSSStyleDeclaration> = {
    margin: '0',
    marginLeft: '0',
    marginRight: '0',
    marginTop: '0',
    marginBottom: '0',
  };

  // Attempt 1: High-fidelity native rasterization with embedded fonts
  try {
    return await htmlToImage.toJpeg(element, {
      quality: 0.98,
      pixelRatio: pixelRatio,
      width,
      height,
      backgroundColor: '#ffffff',
      fontEmbedCSS: EMBEDDED_FONTS_CSS,
      filter: filter,
      cacheBust: false,
      style: resetMarginStyle,
    });
  } catch (err1) {
    console.warn('htmlToImage toJpeg attempt 1 failed:', err1);
  }

  // Attempt 2: High-fidelity toPng (better supported on some mobile browser canvas implementations)
  try {
    return await htmlToImage.toPng(element, {
      pixelRatio: Math.min(pixelRatio, 1.8),
      width,
      height,
      backgroundColor: '#ffffff',
      fontEmbedCSS: EMBEDDED_FONTS_CSS,
      filter: filter,
      cacheBust: false,
      style: resetMarginStyle,
    });
  } catch (err2) {
    console.warn('htmlToImage toPng attempt 2 failed:', err2);
  }

  // Attempt 3: htmlToImage without font embeddings (avoids external fetch, uses system/browser cache)
  try {
    return await htmlToImage.toJpeg(element, {
      quality: 0.95,
      pixelRatio: 1.6,
      width,
      height,
      backgroundColor: '#ffffff',
      skipFonts: true,
      filter: filter,
      style: resetMarginStyle,
    });
  } catch (err3) {
    console.warn('htmlToImage skipFonts attempt 3 failed:', err3);
  }

  // Absolute last resort: html2canvas
  console.warn('Falling back to html2canvas as last resort');
  const canvas = await html2canvas(element, {
    scale: 1.8,
    useCORS: true,
    allowTaint: true,
    logging: false,
    backgroundColor: '#ffffff',
    width,
    height,
    x: 0,
    y: 0,
    scrollX: 0,
    scrollY: 0
  });
  return canvas.toDataURL('image/jpeg', 0.95);
}

/**
 * High-definition, multi-page PDF generation engine
 * Correctly identifies page boundaries and uses native browser text rendering
 * so that Urdu Nastaliq script and Marathi text appear crisp without overlapping.
 */
export async function generateHighQualityPDF({
  elementId,
  filename,
  orientation = 'portrait',
  format = 'legal',
  onProgress
}: PDFExportOptions): Promise<void> {
  const container = document.getElementById(elementId);
  if (!container) {
    throw new Error(`Element with id "${elementId}" not found.`);
  }

  // Save initial scroll state
  const originalScrollX = window.scrollX;
  const originalScrollY = window.scrollY;
  window.scrollTo(0, 0);

  try {
    // 1. Wait for web fonts (Urdu Nastaliq, Inter, Marathi) to load completely
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await new Promise(resolve => setTimeout(resolve, 300));

    // 2. Identify individual printable pages inside container
    let pageElements: HTMLElement[] = [];

    // Case A: The container itself is a single page document
    if (
      container.classList.contains('a4-portrait-page') ||
      container.classList.contains('a4-landscape-page') ||
      container.classList.contains('sheet-page') ||
      container.id.startsWith('report-card-') ||
      container.id.startsWith('nond-wahi-') ||
      container.id.startsWith('result-')
    ) {
      pageElements = [container];
    } else {
      // Case B: Multi-page container (e.g., bulk-container or antim-nikal-container)
      const directPages = Array.from(
        container.querySelectorAll<HTMLElement>('.a4-portrait-page, .a4-landscape-page, .sheet-page, [id^="report-card-"], [id^="nond-wahi-"]')
      );

      if (directPages.length > 0) {
        // Keep only top-level page cards, filtering out any nested sub-elements
        pageElements = directPages.filter(p => !directPages.some(parent => parent !== p && parent.contains(p)));
      } else {
        const printablePages = Array.from(container.querySelectorAll<HTMLElement>('.printable-page'));
        pageElements = printablePages.length > 0 ? printablePages : [container];
      }
    }

    const totalPages = pageElements.length;
    if (totalPages === 0) {
      throw new Error("No printable content found to export.");
    }

    if (onProgress) {
      onProgress(0, totalPages);
    }

    // Determine dimensions in mm
    let pageWidthMm = 215.9; // Legal width (8.5 in)
    let pageHeightMm = 355.6; // Legal height (14 in)

    if (format === 'a4') {
      pageWidthMm = orientation === 'portrait' ? 210 : 297;
      pageHeightMm = orientation === 'portrait' ? 297 : 210;
    } else {
      // Legal default
      pageWidthMm = orientation === 'portrait' ? 215.9 : 355.6;
      pageHeightMm = orientation === 'portrait' ? 355.6 : 215.9;
    }

    // 3. Initialize jsPDF
    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: [pageWidthMm, pageHeightMm],
      compress: true
    });

    // 4. Capture each page individually with high clarity
    for (let i = 0; i < totalPages; i++) {
      const page = pageElements[i];
      if (onProgress) {
        onProgress(i + 1, totalPages);
      }

      // Small pause to yield UI event loop
      await new Promise(resolve => setTimeout(resolve, 80));

      // Capture page with native browser text rendering
      const imgData = await captureElementToJpeg(page, 2.2);
      const imgType = imgData.startsWith('data:image/png') ? 'PNG' : 'JPEG';

      if (i > 0) {
        pdf.addPage([pageWidthMm, pageHeightMm], orientation);
      }

      // Preserve aspect ratio and center the captured page cleanly inside the target paper size
      const elWidth = page.offsetWidth || page.clientWidth || pageWidthMm;
      const elHeight = page.offsetHeight || page.clientHeight || pageHeightMm;
      const scale = Math.min(pageWidthMm / elWidth, pageHeightMm / elHeight);
      const drawWidth = elWidth * scale;
      const drawHeight = elHeight * scale;
      const offsetX = (pageWidthMm - drawWidth) / 2;
      const offsetY = (pageHeightMm - drawHeight) / 2;

      pdf.addImage(imgData, imgType, offsetX, offsetY, drawWidth, drawHeight, undefined, 'FAST');
    }

    // 5. Save the PDF file
    const cleanFilename = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
    pdf.save(cleanFilename);

  } finally {
    // Restore scroll position
    window.scrollTo(originalScrollX, originalScrollY);
  }
}
