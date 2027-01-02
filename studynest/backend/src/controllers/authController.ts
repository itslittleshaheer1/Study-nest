import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { loginSchema, registerSchema } from '../middleware/validateAuth.js';
import { getUserProfileById, loginUser, registerUser } from '../services/authService.js';
import { revokeSessionToken } from '../utils/token.js';

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const session = await registerUser(input);
    res.status(201).json({ data: session });
  } catch (error) {
    next(error);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    const session = await loginUser(input);
    res.status(200).json({ data: session });
  } catch (error) {
    next(error);
  }
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  if (req.user?.tokenPayload) {
    revokeSessionToken(req.user.tokenPayload);
  }
  res.status(200).json({ data: { loggedOut: true } });
}

export async function meHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const user = await getUserProfileById(req.user.id);
    if (!user) {
      throw new AppError('Account no longer exists.', 401, 'INVALID_SESSION');
    }

    res.status(200).json({ data: { user } });
  } catch (error) {
    next(error);
  }
}
