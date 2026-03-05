/**
 * rag.routes.ts — Student-facing RAG tutoring routes.
 */

import { Router } from 'express';
import * as ctrl from './rag.controller.js';
import * as ctrl_topics from './topics.controller.js';

const router = Router();

// POST /api/rag/ask — single-turn or multi-turn Socratic tutoring
router.post('/ask', ctrl.ask);
// GET /api/rag/topics — distinct strands & sub-strands for a grade + subject
router.get('/topics', ctrl_topics.getTopics);

export default router;
