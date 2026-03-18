/**
 * upload.ts — Multer configuration for PDF file uploads.
 *
 * Shared middleware — import into any feature route that needs file upload.
 */

import multer from 'multer';

export const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB (matches Supabase bucket limit)
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      cb(new Error('Only PDF files are accepted'));
      return;
    }
    cb(null, true);
  },
});

/** Accepts any file type up to 50 MB, up to 5 files at a time — for workspace sources */
export const sourceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 5 },
});
