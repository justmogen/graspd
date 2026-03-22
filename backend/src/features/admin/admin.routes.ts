/**
 * admin.routes.ts — Thin route definitions for admin endpoints.
 *
 * Maps HTTP verbs + paths to controller functions.
 * Attaches multer middleware only to the upload route.
 */

import { Router } from 'express';
import { pdfUpload } from '../../middleware/upload.ts';
import { requireAuth } from '../../middleware/requireAuth.ts';
import { requireAdmin } from '../../middleware/requireAdmin.ts';
import * as ctrl from './admin.controller.ts';

const router = Router();

// Production baseline: all admin endpoints require authenticated access.
router.use(requireAuth);
router.use(requireAdmin);

router.post('/subjects', ctrl.createSubject);
router.get('/subjects', ctrl.listSubjects);
router.patch('/subjects/:id', ctrl.updateSubject);

router.post('/topics', ctrl.createTopic);
router.get('/topics', ctrl.listTopics);
router.patch('/topics/:id', ctrl.updateTopic);
router.get('/topics/:topicId/subtopics', ctrl.listDerivedSubtopics);

router.post('/upload', pdfUpload.single('file'), ctrl.upload);
router.get('/documents', ctrl.list);
router.get('/documents/:id', ctrl.getOne);
router.post('/documents/:id/retry', ctrl.retry);
router.delete('/documents/:id', ctrl.remove);

export default router;
