import multer from 'multer';
import { config } from '../config.js';
import { AppError } from '../utils/AppError.js';

/**
 * Accepts one PDF in the "resume" form field, kept in memory (never written to disk).
 * This is the first, cheap check; the PDF's real content is checked again
 * in pdfService.looksLikePdf, because a name and MIME type can be faked.
 */
export const uploadResume = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxFileSizeMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const isPdf = file.mimetype === 'application/pdf' || /\.pdf$/i.test(file.originalname);
    if (!isPdf) return cb(new AppError(415, 'NOT_A_PDF', 'Only PDF files are accepted. Please upload your resume as a PDF.'));
    cb(null, true);
  },
}).single('resume');
