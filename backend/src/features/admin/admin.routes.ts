/**
 * admin.routes.ts — Thin route definitions for admin endpoints.
 *
 * Maps HTTP verbs + paths to controller functions.
 * Attaches multer middleware only to the upload route.
 */

import { Router } from 'express';
import { pdfUpload } from '../../middleware/upload.js';
import * as ctrl from './admin.controller.js';

const router = Router();

router.post('/upload',               pdfUpload.single('file'), ctrl.upload);
router.get('/documents',             ctrl.list);
router.get('/documents/:id',         ctrl.getOne);
router.post('/documents/:id/retry',  ctrl.retry);
router.delete('/documents/:id',      ctrl.remove);

export default router;
