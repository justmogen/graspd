/**
 * rag.routes.ts — Student-facing RAG tutoring routes.
 */

import { Router } from 'express';
import * as ctrl from './rag.controller.ts';
import * as ctrl_topics from './topics.controller.ts';
import * as ctrl_strand from './strand-context.controller.ts';
import { requireAuth } from '../../middleware/requireAuth.ts';

const router = Router();

// POST /api/rag/ask — requires auth so sessions and messages are always persisted
router.post('/ask', requireAuth, ctrl.ask);
// GET /api/rag/topics — distinct strands & sub-strands (curriculum_design only)
router.get('/topics', ctrl_topics.getTopics);
// GET /api/rag/strand-context — strand metadata: competencies, values, PCI, rubric
router.get('/strand-context', ctrl_strand.getStrandContext);

export default router;
