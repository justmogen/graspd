/**
 * conversation.routes.ts — Mounted as a nested router under /api/sessions.
 *
 *   GET /api/sessions/:id/messages
 *
 * Mounted in index.ts alongside sessionRoutes.
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './conversation.controller.ts';

const router = Router({ mergeParams: true }); // mergeParams: true to access :id from parent

router.use(requireAuth);

router.get('/:id/messages', ctrl.getMessages);

export default router;
