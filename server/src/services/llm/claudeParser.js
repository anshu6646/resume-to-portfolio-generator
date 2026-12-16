import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { config } from '../../config.js';
import { ResumeSchema } from '../../schema/resumeSchema.js';
import { AppError } from '../../utils/AppError.js';
import { SYSTEM_PROMPT, USER_PROMPT } from './prompt.js';

let client;
const getClient = () => (client ??= new Anthropic({ apiKey: config.anthropicApiKey }));

/**
 * Sends the PDF itself to Claude and gets back JSON that matches ResumeSchema.
 * Claude reads the PDF's layout (columns, headings), which is more reliable
 * than plain extracted text, and it can also read scanned resumes.
 */
export async function parseWithClaude(pdfBuffer) {
  try {
    const response = await getClient().beta.messages.parse({
      model: config.anthropicModel,
      max_tokens: 16000,
      // Resume extraction is a simple task, so low effort keeps it fast.
      output_config: { effort: 'low', format: betaZodOutputFormat(ResumeSchema) },
      // If the model declines for any reason, the API retries on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: pdfBuffer.toString('base64') },
            },
            { type: 'text', text: USER_PROMPT },
          ],
        },
      ],
    });

    if (response.stop_reason === 'refusal') {
      throw new AppError(422, 'LLM_REFUSED', 'This document could not be processed. Please upload a standard resume.');
    }
    if (response.stop_reason === 'max_tokens' || !response.parsed_output) {
      throw new AppError(502, 'LLM_BAD_OUTPUT', 'The resume could not be organised. Please try again.');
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
      throw new AppError(502, 'LLM_ERROR', 'The AI service failed to process the resume. Please try again.');
    }
    throw err;
  }
}
