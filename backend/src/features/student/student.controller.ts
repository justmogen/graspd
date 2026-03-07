/**
 * req.auth is guaranteed to be populated by requireAuth middleware
 * before any of these handlers run.
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.js';
import { CreateProfileSchema, UpdateProfileSchema } from './student.schema.js';
import * as service from './student.service.js';

// GET /api/me
/**
 * Returns the authenticated student's profile.
 * Returns 404 if no profile exists — frontend interprets this as the
 * onboarding gate and redirects to /onboarding.
 */
export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    const profile = await service.getProfile(userId);
    res.json(profile);
  } catch (err) {
    next(err);
  }
}

// POST /api/me
/**
 * Creates the profile at onboarding form submission.
 * userId and email are taken exclusively from the verified JWT (req.auth).
 * The request body MUST NOT include email or userId — they are ignored if present.
 */
export async function createMe(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid profile data.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId, email } = getAuth(req);
    const profile = await service.createProfile(userId, email, parsed.data);

    res.status(201).json(profile);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/me
/**
 * Partial profile update — called from the Settings page.
 * Only the fields included in the request body are updated.
 */
export async function updateMe(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = UpdateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid update data.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    const profile = await service.updateProfile(userId, parsed.data);
    res.json(profile);
  } catch (err) {
    next(err);
  }
}
