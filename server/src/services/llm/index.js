import { llmProvider } from '../../config.js';
import { parseWithClaude } from './claudeParser.js';
import { parseWithGemini } from './geminiParser.js';

/**
 * Sends the resume to whichever AI provider is configured.
 * Every provider gets the same prompt and must return data matching ResumeSchema,
 * so the rest of the app doesn't care which one ran.
 */
const PARSERS = {
  gemini: parseWithGemini,
  claude: parseWithClaude,
};

export function parseWithLlm(pdfBuffer) {
  return PARSERS[llmProvider()](pdfBuffer);
}
