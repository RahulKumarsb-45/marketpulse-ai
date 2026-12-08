import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from '../lib/errors';
import { prisma } from '../lib/prisma';

interface SessionPayload {
  sub: string;
  tv?: number;
  jti?: string;
  iat: number;
  exp: number;
}

// In-memory revocation list for explicitly logged-out JWT IDs until their natural expiry
const revokedTokenJtis = new Map<string, number>();

function pruneRevokedTokens(nowMs: number): void {
  if (revokedTokenJtis.size < 100) return;
  for (const [jti, expMs] of revokedTokenJtis.entries()) {
    if (expMs <= nowMs) revokedTokenJtis.delete(jti);
  }
}

export function signSessionToken(userId: string, tokenVersion = 1): string {
  return jwt.sign(
    { sub: userId, tv: tokenVersion, jti: randomUUID() },
    env.sessionSecret,
    { expiresIn: '7d', algorithm: 'HS256' },
  );
}

export function revokeSessionToken(token: unknown): void {
  if (!token || typeof token !== 'string') return;
  try {
    const payload = jwt.verify(token, env.sessionSecret, {
      algorithms: ['HS256'],
    }) as SessionPayload;
    if (payload?.jti && payload?.exp) {
      pruneRevokedTokens(Date.now());
      revokedTokenJtis.set(payload.jti, payload.exp * 1000);
    }
  } catch {
    // Token already invalid/expired; nothing to revoke
  }
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
  });
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = req.cookies?.[env.cookieName];
    if (!token || typeof token !== 'string') {
      throw new UnauthorizedError('Authentication required');
    }

    let payload: SessionPayload;
    try {
      payload = jwt.verify(token, env.sessionSecret, {
        algorithms: ['HS256'],
      }) as SessionPayload;
    } catch {
      throw new UnauthorizedError('Session is invalid or expired');
    }

    if (!payload?.sub) {
      throw new UnauthorizedError('Session is invalid');
    }

    if (payload.jti) {
      const expMs = revokedTokenJtis.get(payload.jti);
      if (expMs && expMs > Date.now()) {
        throw new UnauthorizedError('Session has been revoked');
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, tokenVersion: true },
    });

    if (!user) {
      throw new UnauthorizedError('User account no longer exists');
    }

    if ((payload.tv ?? 1) !== user.tokenVersion) {
      throw new UnauthorizedError('Session is no longer valid');
    }

    req.user = { id: user.id, email: user.email, name: user.name };
    next();
  } catch (error) {
    next(error);
  }
}
