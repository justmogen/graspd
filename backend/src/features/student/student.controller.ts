/**
 * student.controller.ts — Thin HTTP handlers for /api/me endpoints.
 *
 * Each handler validates the request body with the matching Zod schema and
 * delegates all business logic to the service layer.
 * req.auth is guaranteed to be populated by requireAuth middleware
 * before any of these handlers run.
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import { CreateProfileSchema, UpdateProfileSchema } from './student.schema.ts';
import * as service from './student.service.ts';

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

// DELETE /api/me
/**
 * Permanently deletes the authenticated user's Supabase auth account.
 * The on_auth_user_deleted DB trigger cascades and removes student_profiles.
 */
export async function deleteMe(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    await service.deleteAccount(userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
