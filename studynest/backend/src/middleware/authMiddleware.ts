import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import {
  extractBearerToken,
  verifySessionToken,
  type AuthRole,
  type SessionTokenPayload,
} from '../utils/token.js';
import { AppError } from './errorHandler.js';

export interface AuthenticatedUser {
  id: string;
  role: AuthRole;
  tokenPayload: SessionTokenPayload;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
    return;
  }

  const payload = verifySessionToken(token, env.authSecret);
  if (!payload) {
    next(
      new AppError('Your session has expired or is invalid. Please sign in again.', 401, 'INVALID_SESSION'),
    );
    return;
  }

  req.user = {
    id: payload.sub,
    role: payload.role,
    tokenPayload: payload,
  };
  next();
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next();
    return;
  }

  const payload = verifySessionToken(token, env.authSecret);
  if (payload) {
    req.user = {
      id: payload.sub,
      role: payload.role,
      tokenPayload: payload,
    };
  }
  next();
}

export function requireRole(...allowedRoles: AuthRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          'You do not have permission to access this resource.',
          403,
          'FORBIDDEN',
        ),
      );
      return;
    }

    next();
  };
}
