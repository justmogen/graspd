/**
 * quickfire.controller.ts
 *
 * HTTP request handlers for QuickFire API
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import {
  CreateQuickFireSessionSchema,
  SubmitAnswerSchema,
  ToggleFlagSchema,
  CompleteSessionSchema,
  SessionIdParamSchema,
  QuestionIdParamSchema,
} from './quickfire.schema.ts';
import * as service from './quickfire.service.ts';

/**
 * POST /api/quickfire/sessions
 * Create a new QuickFire session with generated questions
 */
export async function createSession(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateQuickFireSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid input',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    const result = await service.createQuickFireSession(userId, parsed.data);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/quickfire/sessions/:sessionId
 * Get session details with all questions
 */
export async function getSession(
  req: Request<{ sessionId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const paramsParsed = SessionIdParamSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({
        error: 'Invalid session ID',
        details: paramsParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    const result = await service.getQuickFireSession(paramsParsed.data.sessionId, userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/quickfire/questions/:questionId/submit
 * Submit an answer and get immediate evaluation
 */
export async function submitAnswer(
  req: Request<{ questionId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const paramsParsed = QuestionIdParamSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({
        error: 'Invalid question ID',
        details: paramsParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyParsed = SubmitAnswerSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({
        error: 'Invalid answer data',
        details: bodyParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    const result = await service.submitAnswer(
      paramsParsed.data.questionId,
      userId,
      bodyParsed.data,
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/quickfire/questions/:questionId/flag
 * Toggle question flag status
 */
export async function toggleFlag(
  req: Request<{ questionId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const paramsParsed = QuestionIdParamSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({
        error: 'Invalid question ID',
        details: paramsParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyParsed = ToggleFlagSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({
        error: 'Invalid flag data',
        details: bodyParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    await service.toggleQuestionFlag(paramsParsed.data.questionId, userId, bodyParsed.data);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/quickfire/sessions/:sessionId/complete
 * Mark session as completed and return results
 */
export async function completeSession(
  req: Request<{ sessionId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const paramsParsed = SessionIdParamSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({
        error: 'Invalid session ID',
        details: paramsParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyParsed = CompleteSessionSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({
        error: 'Invalid completion data',
        details: bodyParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    const result = await service.completeQuickFireSession(
      paramsParsed.data.sessionId,
      userId,
      bodyParsed.data,
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/quickfire/sessions/:sessionId/results
 * Get completed session results for review
 */
export async function getResults(
  req: Request<{ sessionId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const paramsParsed = SessionIdParamSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({
        error: 'Invalid session ID',
        details: paramsParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    const result = await service.getSessionResults(paramsParsed.data.sessionId, userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/quickfire/questions/:questionId/hints
 * Generate progressive hints for a question
 */
export async function generateHints(
  req: Request<{ questionId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const paramsParsed = QuestionIdParamSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({
        error: 'Invalid question ID',
        details: paramsParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    const result = await service.generateQuestionHints(paramsParsed.data.questionId, userId);
    res.json({ hints: result });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/quickfire/questions/:questionId/solution
 * Get complete solution for a question
 */
export async function getSolution(
  req: Request<{ questionId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const paramsParsed = QuestionIdParamSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      res.status(400).json({
        error: 'Invalid question ID',
        details: paramsParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    const result = await service.getQuestionSolution(paramsParsed.data.questionId, userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
