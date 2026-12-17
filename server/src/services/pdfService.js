import { PDFParse } from 'pdf-parse';
import { AppError } from '../utils/AppError.js';
import { placeLinks } from './linkService.js';

/** Every real PDF file starts with these bytes ("%PDF-"). */
const PDF_MAGIC = Buffer.from('%PDF-');

/** True when the buffer really is a PDF, whatever its name or MIME type say. */
export function looksLikePdf(buffer) {
  return Buffer.isBuffer(buffer) && buffer.length > PDF_MAGIC.length && buffer.subarray(0, 5).equals(PDF_MAGIC);
}

/**
 * Pulls the text out of a PDF, with its clickable links.
 *   text:  plain text, as it reads on the page
 *   lines: each line of text with the links on it ([{ text, links: [{ text, url }] }])
 * Throws a user-facing AppError when the PDF is damaged or password-protected.
 */
export async function extractText(buffer) {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    const text = (result.text || '').replace(/\r\n/g, '\n').trim();
    // Clickable links (often hidden behind words like "GitHub"), in page order.
    const info = await parser.getInfo({ parsePageInfo: true }).catch(() => null);
    const annotations = (info?.pages ?? []).flatMap((page) => page?.links ?? []);
    const { lines } = placeLinks(text, annotations);
    return { text, lines, pages: result.total ?? result.pages?.length ?? null };
  } catch (err) {
    if (err?.name === 'PasswordException') {
      throw new AppError(422, 'PDF_ENCRYPTED', 'This PDF is password-protected. Please upload an unlocked copy.');
    }
    throw new AppError(422, 'PDF_UNREADABLE', 'This PDF could not be read. It may be damaged; try exporting it again.');
  } finally {
    await parser.destroy().catch(() => {});
  }
}

/** Strips the page markers pdf-parse inserts, e.g. "-- 1 of 2 --". */
export function cleanText(text) {
  return text
    .replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
