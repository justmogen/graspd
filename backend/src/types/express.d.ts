// Augments the Express Request interface with Graspd auth context.
//
// The top-level import is required: @types/express-serve-static-core is not
// hoisted by pnpm, so without this import TypeScript cannot load the module
// and all Express types (req.body, res.status, next, etc.) break project-wide.
import type {} from 'express-serve-static-core';

declare module 'express-serve-static-core' {
  interface Request {
    /** Correlation ID attached at API edge for logs and error responses. */
    requestId?: string;

    /** Request-scoped cancellation signal set by timeout middleware. */
    abortSignal?: AbortSignal;

    /** Populated by requireAuth middleware after JWT verification. */
    auth?: {
      userId: string;
      email: string;
      role: 'admin' | 'student';
    };
  }
}
