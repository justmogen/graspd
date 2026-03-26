import { Router } from 'express';

import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './analytics.controller.ts';

const router = Router();

router.use(requireAuth);
router.post('/events', ctrl.ingest);

export default router;
