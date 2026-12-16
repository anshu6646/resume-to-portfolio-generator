import 'dotenv/config';

// All settings come from environment variables (see .env.example).
// Nothing secret is ever hard-coded.
export const config = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 5,

  // "auto" uses an AI provider when its key is set and falls back to the
  // rule-based parser otherwise. "heuristic" always uses the rule-based one.
  parserMode: (process.env.PARSER_MODE || 'auto').toLowerCase(),

  // Which AI provider to use: "gemini", "claude", or empty to pick
  // whichever has a key (Gemini first).
  llmProvider: (process.env.LLM_PROVIDER || '').toLowerCase(),

  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  // Tried when the main model is overloaded. Set to empty to disable.
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-2.5-flash-lite',

  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-opus-5-5',
};

const keys = { gemini: config.geminiApiKey, claude: config.anthropicApiKey };

/** The AI provider to use ("gemini" or "claude"), or null for the rule-based parser. */
export function llmProvider() {
  if (config.parserMode === 'heuristic') return null;
  if (config.llmProvider) return keys[config.llmProvider] ? config.llmProvider : null;
  return Object.keys(keys).find((p) => keys[p]) ?? null;
}

export const useLlm = () => llmProvider() !== null;

/** Model name for the active provider, for logs and the health endpoint. */
export const activeModel = () =>
  ({ gemini: config.geminiModel, claude: config.anthropicModel })[llmProvider()] ?? null;
