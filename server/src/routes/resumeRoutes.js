import { Router } from 'express';
import { llmProvider } from '../config.js';
import { uploadResume } from '../middleware/upload.js';
import { processResume } from '../services/resumeService.js';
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

export default router;
