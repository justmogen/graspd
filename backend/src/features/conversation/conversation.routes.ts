/** conversation.routes.ts — Mounted under /api/conversations. */

import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './conversation.controller.ts';

const router = Router();

router.use(requireAuth);

router.post('/', ctrl.create);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.get('/:id/messages', ctrl.getMessages);
router.delete('/:id/messages', ctrl.truncateMessages);
router.delete('/:id', ctrl.remove);

export default router;
