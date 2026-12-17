import { useLlm } from '../config.js';
import { AppError } from '../utils/AppError.js';
import { isUsable, normalizeResume } from '../utils/normalize.js';
import { parseWithHeuristics } from './heuristicParser.js';
import { attachLinks, linkLinesForPrompt, textWithoutLinkWords } from './linkService.js';
import { parseWithLlm } from './llm/index.js';
import { cleanText, extractText, looksLikePdf } from './pdfService.js';
import { buildReviewFlags } from './reviewService.js';

/** Fewer characters than this means the PDF is probably a scanned image. */
const MIN_TEXT_LENGTH = 50;

/**
 * The whole pipeline: PDF bytes in, clean portfolio data out.
 *
 *   validate PDF -> extract text -> parse (AI, or rules) -> normalise -> check
 *   -> flag fields the user should review
 */
export async function processResume(buffer) {
  if (!looksLikePdf(buffer)) {
    throw new AppError(415, 'NOT_A_PDF', 'This file is not a valid PDF. Please upload a resume in PDF format.');
  }

  const { text: rawText, lines, pages } = await extractText(buffer);
  const text = cleanText(rawText);
  const hasText = text.length >= MIN_TEXT_LENGTH;
  const warnings = [];

  let parsed;
  let parser;

  if (useLlm()) {
    try {
      parsed = await parseWithLlm(buffer, linkLinesForPrompt(lines));
      parser = 'llm';
    } catch (err) {
      // If Claude is unavailable, fall back to the rule-based parser rather than fail.
      if (!hasText || err.code === 'LLM_REFUSED') throw err;
      console.warn(`[resume] LLM parsing failed (${err.code ?? err.message}); using rule-based parser`);
      warnings.push('The AI parser was unavailable, so a basic parser was used. Some details may be missing.');
    }
  }

  if (!parsed) {
    if (!hasText) {
      throw new AppError(
        422,
        'NO_TEXT',
        'No text could be found in this PDF. It may be a scanned image. Please upload a text-based PDF.',
      );
    }
    parsed = parseWithHeuristics(cleanText(textWithoutLinkWords(lines)));
    parser = 'heuristic';
  }

  // Links hidden behind words like "GitHub" or "Live": fill any link field still empty.
  const resume = normalizeResume(attachLinks(normalizeResume(parsed), lines));
  if (!isUsable(resume)) {
    throw new AppError(
      422,
      'NOT_A_RESUME',
      'We couldn\'t find resume details (experience, education, skills…) in this PDF. Is it a resume?',
    );
  }

  // Fields that don't appear in the PDF text (or are missing) are flagged for review.
  // The link URLs count as part of the resume text.
  const urls = lines.flatMap((l) => l.links.map((link) => link.url)).join('\n');
  const review = buildReviewFlags(resume, hasText ? `${text}\n${urls}` : null);

  return { resume, meta: { parser, pages, warnings, review } };
}
