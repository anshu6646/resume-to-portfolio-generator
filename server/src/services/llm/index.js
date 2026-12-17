import { llmProvider } from '../../config.js';
import { enhanceWithClaude, parseWithClaude, summarizeWithClaude } from './claudeParser.js';
import { enhanceWithGemini, parseWithGemini, summarizeWithGemini } from './geminiParser.js';

/**
 * Sends work to whichever AI provider is configured.
 * Every provider gets the same prompts and must return data matching the
 * same zod schemas, so the rest of the app doesn't care which one ran.
 */
const PROVIDERS = {
  gemini: { parse: parseWithGemini, enhance: enhanceWithGemini, summarize: summarizeWithGemini },
  claude: { parse: parseWithClaude, enhance: enhanceWithClaude, summarize: summarizeWithClaude },
};

/** PDF buffer (+ the lines that have clickable links) -> resume data. */
export function parseWithLlm(pdfBuffer, linkLines) {
  return PROVIDERS[llmProvider()].parse(pdfBuffer, linkLines);
}

/** Resume facts -> { about } (a 1-2 sentence summary). */
export function summarizeWithLlm(facts) {
  return PROVIDERS[llmProvider()].summarize(facts);
}

/** [{ id, text }] -> { items: [{ id, text }] } with reworded text. */
export function enhanceWithLlm(items) {
  return PROVIDERS[llmProvider()].enhance(items);
}
