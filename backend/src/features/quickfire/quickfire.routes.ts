/**
 * quickfire.routes.ts
 *
 * Route definitions for /api/quickfire
 * All routes require authentication
 *
 * Routes:
 *   POST   /api/quickfire/sessions                       → Create session with questions
 *   GET    /api/quickfire/sessions/:sessionId            → Get session details
 *   POST   /api/quickfire/questions/:questionId/submit   → Submit answer
 *   PATCH  /api/quickfire/questions/:questionId/flag     → Toggle flag
 *   POST   /api/quickfire/questions/:questionId/hints    → Generate hints
 *   GET    /api/quickfire/questions/:questionId/solution → Get solution
 *   POST   /api/quickfire/sessions/:sessionId/complete   → Complete session
 *   GET    /api/quickfire/sessions/:sessionId/results    → Get results
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './quickfire.controller.ts';

const router = Router();

// All QuickFire routes require authentication
router.use(requireAuth);

// Session management
router.post('/sessions', ctrl.createSession);
router.get('/sessions/:sessionId', ctrl.getSession);
router.post('/sessions/:sessionId/complete', ctrl.completeSession);
router.get('/sessions/:sessionId/results', ctrl.getResults);

// Question interactions
router.post('/questions/:questionId/submit', ctrl.submitAnswer);
router.patch('/questions/:questionId/flag', ctrl.toggleFlag);
router.post('/questions/:questionId/hints', ctrl.generateHints);
router.get('/questions/:questionId/solution', ctrl.getSolution);

export default router;
