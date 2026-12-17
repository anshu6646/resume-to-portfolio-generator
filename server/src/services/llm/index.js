import { llmProvider } from '../../config.js';
import { enhanceWithClaude, parseWithClaude } from './claudeParser.js';
import { enhanceWithGemini, parseWithGemini } from './geminiParser.js';

/**
 * Sends work to whichever AI provider is configured.
 * Every provider gets the same prompts and must return data matching the
 * same zod schemas, so the rest of the app doesn't care which one ran.
 */
const PROVIDERS = {
  gemini: { parse: parseWithGemini, enhance: enhanceWithGemini },
  claude: { parse: parseWithClaude, enhance: enhanceWithClaude },
};

/** PDF buffer -> resume data. */
export function parseWithLlm(pdfBuffer) {
  return PROVIDERS[llmProvider()].parse(pdfBuffer);
}

/** [{ id, text }] -> { items: [{ id, text }] } with reworded text. */
export function enhanceWithLlm(items) {
  return PROVIDERS[llmProvider()].enhance(items);
}
