/**
 * session.routes.ts — Route definitions for /api/sessions.
 *
 * All routes require a valid Supabase JWT.
 * Mounted at /api/sessions in index.ts.
 *
 *   POST   /api/sessions          → create session
 *   GET    /api/sessions          → list user's sessions
 *   GET    /api/sessions/:id      → get single session
 *   DELETE /api/sessions/:id      → delete session
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './session.controller.ts';

const router = Router();

router.use(requireAuth);

router.post('/', ctrl.create);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.delete('/:id', ctrl.remove);
router.delete('/:id/messages', ctrl.truncateMessages);

export default router;
