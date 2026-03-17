/**
 * lesson-plan.routes.ts — Route definitions for /api/lesson-plans.
 *
 * All routes require a valid Supabase JWT.
 * Mounted at /api/lesson-plans in index.ts.
 *
 *   POST   /api/lesson-plans          → create lesson plan
 *   GET    /api/lesson-plans          → list user's lesson plans
 *   GET    /api/lesson-plans/:id      → get single lesson plan
 *   PATCH  /api/lesson-plans/:id      → partial update
 *   DELETE /api/lesson-plans/:id      → delete lesson plan
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './lesson-plan.controller.ts';

const router = Router();

router.use(requireAuth);

router.post('/', ctrl.create);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.patch('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

export default router;
