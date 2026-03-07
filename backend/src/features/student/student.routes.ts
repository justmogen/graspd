/**
 * student.routes.ts — Route definitions for the student's own profile.
 *
 * All three routes require a valid Supabase JWT via requireAuth middleware.
 * Mounted at /api/me in index.ts.
 *
 *   GET    /api/me   → fetch profile (onboarding gate)
 *   POST   /api/me   → create profile (onboarding completion)
 *   PATCH  /api/me   → update profile (settings page)
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import * as ctrl from './student.controller.js';

const router = Router();

// All /api/me routes require a valid Supabase JWT
router.use(requireAuth);

router.get('/', ctrl.getMe);
router.post('/', ctrl.createMe);
router.patch('/', ctrl.updateMe);

export default router;
