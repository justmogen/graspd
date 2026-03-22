/**
 * rag.routes.ts — Student-facing RAG tutoring routes.
 */

import { Router } from 'express';
import * as ctrl from './rag.controller.ts';
import * as ctrl_topics from './topics.controller.ts';
import { requireAuth } from '../../middleware/requireAuth.ts';

const router = Router();

// POST /api/rag/ask — requires auth so sessions and messages are always persisted
router.post('/ask', requireAuth, ctrl.ask);
// GET /api/rag/taxonomy?grade=7 — subjects + topics + derived subtopics in one response
router.get('/taxonomy', ctrl_topics.getTaxonomy);
// GET /api/rag/subjects — active taxonomy subjects for tutoring sidebar
router.get('/subjects', ctrl_topics.getSubjects);
// GET /api/rag/topics — taxonomy topics + parsed subtopics for a subject+grade
router.get('/topics', ctrl_topics.getTopics);

export default router;
