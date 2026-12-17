import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { config } from '../../config.js';
import { ResumeSchema } from '../../schema/resumeSchema.js';
import { AppError } from '../../utils/AppError.js';
import { ENHANCE_PROMPT, EnhanceSchema, enhanceInput } from './enhancePrompt.js';
import { SYSTEM_PROMPT, userPrompt } from './prompt.js';
import { SUMMARY_PROMPT, SummarySchema, summaryInput } from './summaryPrompt.js';

let client;
const getClient = () => (client ??= new GoogleGenAI({ apiKey: config.geminiApiKey }));

/** A zod schema as JSON Schema, which tells Gemini the exact output shape. */
const jsonSchema = (schema) => {
  const { $schema, ...rest } = z.toJSONSchema(schema);
  return rest;
};
const RESUME_JSON_SCHEMA = jsonSchema(ResumeSchema);
const ENHANCE_JSON_SCHEMA = jsonSchema(EnhanceSchema);
const SUMMARY_JSON_SCHEMA = jsonSchema(SummarySchema);

/**
 * Sends the PDF itself to Gemini and asks for JSON matching ResumeSchema.
 * Gemini reads the PDF directly (layout and scanned pages too).
 */
export function parseWithGemini(pdfBuffer, linkLines) {
  return generateJson({
    system: SYSTEM_PROMPT,
    input: [
      { type: 'document', data: pdfBuffer.toString('base64'), mime_type: 'application/pdf' },
      { type: 'text', text: userPrompt(linkLines) },
    ],
    schema: ResumeSchema,
    jsonSchema: RESUME_JSON_SCHEMA,
    badOutput: 'The resume could not be organised. Please try again.',
  });
}

/** Asks Gemini to reword resume text items. Returns { items: [{ id, text }] }. */
export function enhanceWithGemini(items) {
  return generateJson({
    system: ENHANCE_PROMPT,
    input: [{ type: 'text', text: enhanceInput(items) }],
    schema: EnhanceSchema,
    jsonSchema: ENHANCE_JSON_SCHEMA,
    badOutput: 'The AI returned an unexpected result. Please try again.',
  });
}

/** Asks Gemini for a short About text from resume facts. Returns { about }. */
export function summarizeWithGemini(facts) {
  return generateJson({
    system: SUMMARY_PROMPT,
    input: [{ type: 'text', text: summaryInput(facts) }],
    schema: SummarySchema,
    jsonSchema: SUMMARY_JSON_SCHEMA,
    badOutput: 'The AI returned an unexpected result. Please try again.',
  });
}

/**
 * One Gemini request that must return JSON matching `schema`.
 * Retries temporary failures, then tries the backup model, and turns
 * every failure into an AppError with a message safe to show users.
 */
async function generateJson({ system, input, schema, jsonSchema: format, badOutput }) {
  const request = (model) =>
    getClient().interactions.create(
      {
        model,
        system_instruction: system,
        input,
        generation_config: { thinking_level: 'low', max_output_tokens: 16000 },
        response_format: { type: 'text', mime_type: 'application/json', schema: format },
      },
      // The SDK's own retry re-sends a request body that was already used, which fails.
      // We retry ourselves instead, with a fresh request each time (see withRetry).
      { maxRetries: 0, timeout: 60_000 },
    );

  let interaction;
  try {
    try {
      interaction = await withRetry(() => request(config.geminiModel), 2);
    } catch (err) {
      // Main model busy or down: try the lighter backup model before giving up.
      const fallback = config.geminiFallbackModel;
      if (!isTemporary(err) || !fallback || fallback === config.geminiModel) throw err;
      console.warn(`[gemini] ${config.geminiModel} unavailable; trying ${fallback}`);
      try {
        interaction = await withRetry(() => request(fallback), 2);
      } catch (fallbackErr) {
        // A broken backup (e.g. a retired model name) shouldn't hide the real problem.
        console.warn(`[gemini] backup model failed: ${fallbackErr.status ?? ''} ${fallbackErr.message?.slice(0, 200)}`);
        throw isTemporary(fallbackErr) ? fallbackErr : err;
      }
    }
  } catch (err) {
    console.warn(`[gemini] request failed: ${err.status ?? ''} ${err.message?.slice(0, 200)}`);
    if (err.status === 400 && /api key/i.test(err.message ?? '')) throw authError();
    if (err.status === 401 || err.status === 403) throw authError();
    if (err.status === 429) {
      throw new AppError(429, 'LLM_RATE_LIMIT', 'Too many requests right now. Please wait a minute and try again.');
    }
    if (err.status === 503) {
      throw new AppError(503, 'LLM_BUSY', 'The AI service is very busy right now. Please try again in a minute.');
    }
    throw new AppError(502, 'LLM_ERROR', 'The AI service failed to respond. Please try again.');
  }

  // Never trust model output blindly: parse it, then check it against the schema.
  let data;
  try {
    data = JSON.parse(interaction.output_text ?? '');
  } catch {
    throw new AppError(502, 'LLM_BAD_OUTPUT', badOutput);
  }
  const result = schema.safeParse(data);
  if (!result.success) {
    console.warn('[gemini] output did not match schema:', result.error.issues.slice(0, 3));
    throw new AppError(502, 'LLM_BAD_OUTPUT', badOutput);
  }
  return result.data;
}

/** Rate limits, server overload and network blips are worth retrying; bad requests are not. */
const isTemporary = (err) => !err.status || err.status === 429 || err.status >= 500;

/**
 * Retries temporary failures, waiting 1s, then 2s, ... between attempts.
 * Other errors are thrown at once.
 */
async function withRetry(request, attempts) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await request();
    } catch (err) {
      if (!isTemporary(err) || attempt >= attempts) throw err;
      console.warn(`[gemini] attempt ${attempt} failed (${err.status ?? err.message?.slice(0, 80)}); retrying`);
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

const authError = () =>
  new AppError(500, 'LLM_AUTH', 'The server\'s AI API key is invalid. Check GEMINI_API_KEY.');
