import { Router } from 'express';
import { z } from 'zod';
import { llmProvider, useLlm } from '../config.js';
import { uploadResume } from '../middleware/upload.js';
import { enhanceItems } from '../services/enhanceService.js';
import { processResume } from '../services/resumeService.js';
import { writeSummary } from '../services/summaryService.js';
import { ResumeSchema } from '../schema/resumeSchema.js';
import { AppError } from '../utils/AppError.js';

const router = Router();

/** GET /api/health: is the server up, and which parser will it use? */
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', parser: llmProvider() ? 'llm' : 'heuristic', provider: llmProvider() });
});

/**
 * POST /api/resume/parse
 * Body: multipart/form-data with one PDF in the "resume" field.
 * 200: { resume, meta: { parser, pages, warnings } }
 */
router.post('/resume/parse', uploadResume, async (req, res) => {
  if (!req.file) {
    throw new AppError(400, 'NO_FILE', 'No file was uploaded. Please choose a PDF resume.');
  }
  if (req.file.size === 0) {
    throw new AppError(400, 'EMPTY_FILE', 'The uploaded file is empty.');
  }

  const started = Date.now();
  const result = await processResume(req.file.buffer);
  console.log(`[resume] parsed "${req.file.originalname}" with ${result.meta.parser} in ${Date.now() - started} ms`);
  res.json(result);
});

/** What the client may send to /resume/enhance. */
const EnhanceRequest = z.object({
  items: z
    .array(z.object({ id: z.string().min(1).max(100), text: z.string().trim().min(1).max(3000) }))
    .min(1)
    .max(80),
});

/**
 * POST /api/resume/enhance
 * Body: { items: [{ id, text }] }  (about text, bullet points, project descriptions)
 * 200: { suggestions: [{ id, text }], dropped }  only items whose wording changed.
 * "dropped" counts suggestions removed because they added details (see enhanceService.js).
 */
router.post('/resume/enhance', async (req, res) => {
  if (!useLlm()) {
    throw new AppError(503, 'AI_UNAVAILABLE', 'AI writing help needs an AI API key on the server.');
  }
  const body = EnhanceRequest.safeParse(req.body);
  if (!body.success) {
    throw new AppError(400, 'INVALID_REQUEST', 'Send { items: [{ id, text }] } with 1 to 80 items.');
  }

  const started = Date.now();
  const result = await enhanceItems(body.data.items);
  console.log(
    `[enhance] ${body.data.items.length} items -> ${result.suggestions.length} suggestions, ${result.dropped} dropped in ${Date.now() - started} ms`,
  );
  res.json(result);
});

/**
 * POST /api/resume/summary
 * Body: { resume }  (for a resume without an About text)
 * 200: { about, source: "ai" | "template" }  about is null if there's too little to go on.
 * Works without an AI key (template).
 */
router.post('/resume/summary', async (req, res) => {
  const body = ResumeSchema.safeParse(req.body?.resume);
  if (!body.success) {
    throw new AppError(400, 'INVALID_REQUEST', 'Send { resume } in the same shape /resume/parse returns.');
  }
  res.json(await writeSummary(body.data));
});

export default router;
