import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { createSessionToken, type AuthRole } from '../utils/token.js';

const BCRYPT_COST = 10;
// Precomputed dummy bcrypt hash used to normalize response timing when an email doesn't exist.
const DUMMY_PASSWORD_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export interface SafeUserDTO {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  createdAt: string;
}

export interface AuthSessionDTO {
  user: SafeUserDTO;
  token: string;
  expiresAt: string;
}

function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  createdAt: Date;
}): SafeUserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role: 'STUDENT' | 'INSTRUCTOR';
}): Promise<AuthSessionDTO> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  const session = createSessionToken(user.id, user.role, env.authSecret, env.TOKEN_TTL_SECONDS);

  return {
    user: toSafeUser(user),
    token: session.token,
    expiresAt: session.expiresAt,
  };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthSessionDTO> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      passwordHash: true,
      createdAt: true,
    },
  });

  const hashToCheck = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(input.password, hashToCheck);

  if (!user || !passwordMatches) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const session = createSessionToken(user.id, user.role, env.authSecret, env.TOKEN_TTL_SECONDS);

  return {
    user: toSafeUser(user),
    token: session.token,
    expiresAt: session.expiresAt,
  };
}

export async function getUserProfileById(userId: string): Promise<SafeUserDTO | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return user ? toSafeUser(user) : null;
}
