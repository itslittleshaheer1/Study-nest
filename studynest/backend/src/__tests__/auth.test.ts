import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearRevokedTokensForTest,
  createSessionToken,
  extractBearerToken,
  revokeSessionToken,
  verifySessionToken,
} from '../utils/token.js';
import {
  createCourseSchema,
  loginSchema,
  registerSchema,
  toCourseSlug,
  updateProgressSchema,
} from '../middleware/validateAuth.js';

const TEST_SECRET = 'test-signing-secret-minimum-32-chars-ok';

test('createSessionToken and verifySessionToken round-trip valid payload', () => {
  clearRevokedTokensForTest();
  const { token, payload } = createSessionToken('user_123', 'STUDENT', TEST_SECRET, 3600);
  const verified = verifySessionToken(token, TEST_SECRET);

  assert.ok(verified);
  assert.equal(verified.sub, 'user_123');
  assert.equal(verified.role, 'STUDENT');
  assert.equal(verified.jti, payload.jti);
});

test('verifySessionToken rejects tampered signature or wrong secret', () => {
  const { token } = createSessionToken('user_123', 'STUDENT', TEST_SECRET, 3600);
  assert.equal(verifySessionToken(token, 'another-wrong-secret-0123456789'), null);

  const [h, p, s] = token.split('.');
  const flipped = s.endsWith('A') ? `${s.slice(0, -1)}B` : `${s.slice(0, -1)}A`;
  assert.equal(verifySessionToken(`${h}.${p}.${flipped}`, TEST_SECRET), null);
});

test('verifySessionToken rejects expired tokens', () => {
  const { token, payload } = createSessionToken('user_123', 'INSTRUCTOR', TEST_SECRET, 60);
  assert.equal(verifySessionToken(token, TEST_SECRET, payload.exp + 1), null);
});

test('revokeSessionToken invalidates token immediately after logout', () => {
  clearRevokedTokensForTest();
  const { token, payload } = createSessionToken('user_456', 'STUDENT', TEST_SECRET, 3600);
  assert.ok(verifySessionToken(token, TEST_SECRET));

  revokeSessionToken(payload);
  assert.equal(verifySessionToken(token, TEST_SECRET), null);
});

test('extractBearerToken parses valid Bearer header only', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('Basic abc123'), null);
  assert.equal(extractBearerToken(undefined), null);
});

test('registerSchema accepts STUDENT/INSTRUCTOR and rejects ADMIN or weak password', () => {
  const ok = registerSchema.safeParse({
    name: 'Alex Rivera',
    email: 'Alex@Example.edu',
    password: 'Password123',
    role: 'STUDENT',
  });
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.equal(ok.data.email, 'alex@example.edu');
  }

  assert.equal(
    registerSchema.safeParse({
      name: 'Mallory',
      email: 'mallory@example.edu',
      password: 'Password123',
      role: 'ADMIN',
    }).success,
    false,
  );

  assert.equal(
    registerSchema.safeParse({
      name: 'Short Pass',
      email: 'short@example.edu',
      password: 'onlyletters',
      role: 'INSTRUCTOR',
    }).success,
    false,
  );
});

test('loginSchema, updateProgressSchema, createCourseSchema, and toCourseSlug validate bounds', () => {
  assert.equal(loginSchema.safeParse({ email: 'a@b.com', password: 'pw' }).success, true);
  assert.equal(updateProgressSchema.safeParse({ progressPercentage: 75 }).success, true);
  assert.equal(updateProgressSchema.safeParse({ progressPercentage: 105 }).success, false);
  assert.equal(updateProgressSchema.safeParse({ progressPercentage: -5 }).success, false);
  assert.equal(
    createCourseSchema.safeParse({
      title: 'Edge Computing Basics',
      description: 'Learn how to deploy fast web applications and workers to global edge locations.',
      category: 'Cloud Computing',
      level: 'BEGINNER',
      price: 49,
    }).success,
    true,
  );
  assert.equal(toCourseSlug('Edge Computing & APIs!'), 'edge-computing-apis');
});
