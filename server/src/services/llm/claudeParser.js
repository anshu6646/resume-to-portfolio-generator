import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { config } from '../../config.js';
import { ResumeSchema } from '../../schema/resumeSchema.js';
import { AppError } from '../../utils/AppError.js';
import { ENHANCE_PROMPT, EnhanceSchema, enhanceInput } from './enhancePrompt.js';
import { SYSTEM_PROMPT, userPrompt } from './prompt.js';
import { SUMMARY_PROMPT, SummarySchema, summaryInput } from './summaryPrompt.js';

let client;
const getClient = () => (client ??= new Anthropic({ apiKey: config.anthropicApiKey }));

/**
 * Sends the PDF itself to Claude and gets back JSON that matches ResumeSchema.
 * Claude reads the PDF's layout (columns, headings), which is more reliable
 * than plain extracted text, and it can also read scanned resumes.
 */
export function parseWithClaude(pdfBuffer, linkLines) {
  return generateJson({
    system: SYSTEM_PROMPT,
    content: [
      {
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: pdfBuffer.toString('base64') },
      },
      { type: 'text', text: userPrompt(linkLines) },
    ],
    schema: ResumeSchema,
    refused: 'This document could not be processed. Please upload a standard resume.',
    badOutput: 'The resume could not be organised. Please try again.',
  });
}

/** Asks Claude to reword resume text items. Returns { items: [{ id, text }] }. */
export function enhanceWithClaude(items) {
  return generateJson({
    system: ENHANCE_PROMPT,
    content: enhanceInput(items),
    schema: EnhanceSchema,
    refused: 'This text could not be processed by the AI.',
    badOutput: 'The AI returned an unexpected result. Please try again.',
  });
}

/** Asks Claude for a short About text from resume facts. Returns { about }. */
export function summarizeWithClaude(facts) {
  return generateJson({
    system: SUMMARY_PROMPT,
    content: summaryInput(facts),
    schema: SummarySchema,
    refused: 'This text could not be processed by the AI.',
    badOutput: 'The AI returned an unexpected result. Please try again.',
  });
}

/** One Claude request that must return JSON matching `schema`. */
async function generateJson({ system, content, schema, refused, badOutput }) {
  try {
    const response = await getClient().beta.messages.parse({
      model: config.anthropicModel,
      max_tokens: 16000,
      // Both tasks are simple, so low effort keeps them fast.
      output_config: { effort: 'low', format: betaZodOutputFormat(schema) },
      // If the model declines for any reason, the API retries on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system,
      messages: [{ role: 'user', content }],
    });

    if (response.stop_reason === 'refusal') {
      throw new AppError(422, 'LLM_REFUSED', refused);
    }
    if (response.stop_reason === 'max_tokens' || !response.parsed_output) {
      throw new AppError(502, 'LLM_BAD_OUTPUT', badOutput);
    }
    return response.parsed_output;
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof Anthropic.AuthenticationError) {
      throw new AppError(500, 'LLM_AUTH', 'The server\'s AI API key is invalid. Check ANTHROPIC_API_KEY.');
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new AppError(429, 'LLM_RATE_LIMIT', 'Too many requests right now. Please wait a minute and try again.');
    }
    if (err instanceof Anthropic.APIError) {
      throw new AppError(502, 'LLM_ERROR', 'The AI service failed to respond. Please try again.');
    }
    throw err;
  }
}
