import crypto from 'node:crypto';

export type AuthRole = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';

export interface SessionTokenPayload {
  sub: string;
  role: AuthRole;
  jti: string;
  iat: number;
  exp: number;
}

const TOKEN_HEADER_B64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
  'base64url',
);

// In-memory revocation list for logged-out token IDs (pruned automatically on write/check).
const revokedTokens = new Map<string, number>();

function pruneRevokedTokens(nowSeconds: number): void {
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= nowSeconds) {
      revokedTokens.delete(jti);
    }
  }
}

function signSegment(signingInput: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(signingInput).digest('base64url');
}

export function createSessionToken(
  userId: string,
  role: AuthRole,
  secret: string,
  ttlSeconds = 7200,
): { token: string; expiresAt: string; payload: SessionTokenPayload } {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    sub: userId,
    role,
    jti: crypto.randomUUID(),
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${TOKEN_HEADER_B64}.${payloadB64}`;
  const signature = signSegment(signingInput, secret);

  return {
    token: `${signingInput}.${signature}`,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
    payload,
  };
}

export function verifySessionToken(
  token: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): SessionTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) {
    return null;
  }

  const expectedSig = signSegment(`${headerB64}.${payloadB64}`, secret);
  const providedBuf = Buffer.from(signatureB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      typ?: string;
    };
    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as Partial<SessionTokenPayload>;

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.jti !== 'string' ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number' ||
      (payload.role !== 'STUDENT' && payload.role !== 'INSTRUCTOR' && payload.role !== 'ADMIN')
    ) {
      return null;
    }

    if (payload.exp <= nowSeconds) {
      return null;
    }

    pruneRevokedTokens(nowSeconds);
    if (revokedTokens.has(payload.jti)) {
      return null;
    }

    return payload as SessionTokenPayload;
  } catch {
    return null;
  }
}

export function revokeSessionToken(payload: SessionTokenPayload): void {
  const nowSeconds = Math.floor(Date.now() / 1000);
  pruneRevokedTokens(nowSeconds);
  revokedTokens.set(payload.jti, payload.exp);
}

export function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) {
    return null;
  }
  const match = /^Bearer\s+(\S+)$/i.exec(authorizationHeader.trim());
  return match ? match[1] : null;
}

export function clearRevokedTokensForTest(): void {
  revokedTokens.clear();
}
