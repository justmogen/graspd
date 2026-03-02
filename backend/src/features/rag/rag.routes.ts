/**
 * rag.routes.ts — Student-facing RAG tutoring routes.
 */

import { Router } from 'express';
import * as ctrl from './rag.controller.js';

const router = Router();

// POST /api/rag/ask — single-turn or multi-turn Socratic tutoring
router.post('/ask', ctrl.ask);

export default router;
