import { useLlm } from '../config.js';
import { AppError } from '../utils/AppError.js';
import { isUsable, normalizeResume } from '../utils/normalize.js';
import { parseWithHeuristics } from './heuristicParser.js';
import { parseWithLlm } from './llm/index.js';
import { cleanText, extractText, looksLikePdf } from './pdfService.js';

/** Fewer characters than this means the PDF is probably a scanned image. */
const MIN_TEXT_LENGTH = 50;

/**
 * The whole pipeline: PDF bytes in, clean portfolio data out.
 *
 *   validate PDF -> extract text -> parse (Claude, or rules) -> normalise -> check
 */
export async function processResume(buffer) {
  if (!looksLikePdf(buffer)) {
    throw new AppError(415, 'NOT_A_PDF', 'This file is not a valid PDF. Please upload a resume in PDF format.');
  }

  const { text: rawText, pages } = await extractText(buffer);
  const text = cleanText(rawText);
  const hasText = text.length >= MIN_TEXT_LENGTH;
  const warnings = [];

  let parsed;
  let parser;

  if (useLlm()) {
    try {
      parsed = await parseWithLlm(buffer);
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
    parsed = parseWithHeuristics(text);
    parser = 'heuristic';
  }

  const resume = normalizeResume(parsed);
  if (!isUsable(resume)) {
    throw new AppError(
      422,
      'NOT_A_RESUME',
      'We couldn\'t find resume details (experience, education, skills…) in this PDF. Is it a resume?',
    );
  }

  return { resume, meta: { parser, pages, warnings } };
}
