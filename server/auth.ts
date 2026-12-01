import crypto from 'node:crypto';
import type express from 'express';
import {
  type PublicUserRow,
  type UserRole,
  createUserAccount,
  getAdminUser,
  getAppSetting,
  getUserByEmail,
  getUserById,
  sanitizeUser,
  setAppSetting,
} from './db.ts';

const RUNTIME_SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AuthenticatedRequest extends express.Request {
  authUser?: PublicUserRow | null;
}

export function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(secret: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const expectedBuf = Buffer.from(hexHash, 'hex');
    const actualBuf = crypto.scryptSync(secret, salt, 64);
    if (expectedBuf.length !== actualBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  } catch {
    return false;
  }
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function createAuthToken(user: { id: string; role: UserRole }): string {
  const payload = {
    sub: user.id,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyAuthToken(token: string): { userId: string; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  if (!timingSafeStringMatch(signature, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as { sub?: string; role?: UserRole; exp?: number };
    if (!parsed.sub || !parsed.role || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return { userId: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

export function hasEnvAdminPasscode(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function isAdminSetupRequired(): boolean {
  if (hasEnvAdminPasscode()) return false;
  const claimedHash = getAppSetting('admin_passcode_hash');
  if (claimedHash) return false;
  const existingAdmin = getAdminUser();
  return !existingAdmin;
}

export function claimFirstAdminAccount(input: {
  name: string;
  email: string;
  passcode: string;
}): PublicUserRow {
  if (!isAdminSetupRequired()) {
    throw new Error('Admin account has already been configured.');
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  if (getUserByEmail(normalizedEmail)) {
    throw new Error('An account with this email already exists.');
  }

  const passcodeHash = hashSecret(input.passcode);
  setAppSetting('admin_passcode_hash', passcodeHash);

  const adminUser = createUserAccount({
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: normalizedEmail,
    password_hash: passcodeHash,
    role: 'admin',
    bio: 'Platform Administrator',
  });

  return sanitizeUser(adminUser);
}

export function authenticateAdminPasscode(input: {
  email?: string;
  passcode: string;
}): PublicUserRow | null {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    if (!timingSafeStringMatch(input.passcode, envPasscode)) {
      return null;
    }
    let admin = getAdminUser();
    if (!admin) {
      admin = createUserAccount({
        id: crypto.randomUUID(),
        name: 'Platform Admin',
        email: (input.email?.trim().toLowerCase() || 'admin@openfolio.local'),
        password_hash: hashSecret(envPasscode),
        role: 'admin',
        bio: 'Platform Administrator',
      });
    }
    return sanitizeUser(admin);
  }

  const claimedHash = getAppSetting('admin_passcode_hash');
  if (claimedHash && verifySecret(input.passcode, claimedHash)) {
    const admin =
      (input.email ? getUserByEmail(input.email) : undefined) ?? getAdminUser();
    if (admin && admin.role === 'admin') {
      return sanitizeUser(admin);
    }
  }

  if (input.email) {
    const candidate = getUserByEmail(input.email);
    if (candidate && candidate.role === 'admin' && verifySecret(input.passcode, candidate.password_hash)) {
      return sanitizeUser(candidate);
    }
  }

  return null;
}

export function attachOptionalUser(
  req: express.Request,
  _res: express.Response,
  next: express.NextFunction
): void {
  const authReq = req as AuthenticatedRequest;
  authReq.authUser = null;

  const header = req.header('authorization') ?? '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const verified = verifyAuthToken(token);
    if (verified) {
      const user = getUserById(verified.userId);
      if (user) {
        authReq.authUser = sanitizeUser(user);
      }
    }
  }

  next();
}

export function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const authReq = req as AuthenticatedRequest;
  if (!authReq.authUser) {
    res.status(401).json({ error: 'Authentication required. Please sign in first.' });
    return;
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction): void => {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(authReq.authUser.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}
