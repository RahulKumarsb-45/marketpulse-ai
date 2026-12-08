import { Router } from 'express';
import { env } from '../config/env';
import {
  clearSessionCookie,
  requireAuth,
  revokeSessionToken,
  setSessionCookie,
  signSessionToken,
} from '../middleware/auth';
import { createAuthRateLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import {
  getUserProfile,
  loginUser,
  registerUser,
  updateUserAccount,
} from '../services/auth.service';
import {
  loginSchema,
  registerSchema,
  updateAccountSchema,
} from '../validators/auth.validator';

export const authRouter = Router();
const authRateLimiter = createAuthRateLimiter();

authRouter.post('/register', authRateLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { tokenVersion, ...user } = await registerUser(req.body);
    const token = signSessionToken(user.id, tokenVersion);
    setSessionCookie(res, token);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { tokenVersion, ...user } = await loginUser(req.body);
    const token = signSessionToken(user.id, tokenVersion);
    setSessionCookie(res, token);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', (req, res) => {
  revokeSessionToken(req.cookies?.[env.cookieName]);
  clearSessionCookie(res);
  res.status(200).json({ message: 'Logged out successfully' });
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getUserProfile(req.user!.id);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
});

authRouter.patch(
  '/me',
  requireAuth,
  validateBody(updateAccountSchema),
  async (req, res, next) => {
    try {
      const { tokenVersion, ...user } = await updateUserAccount(req.user!.id, req.body);
      if (req.body.newPassword) {
        revokeSessionToken(req.cookies?.[env.cookieName]);
        setSessionCookie(res, signSessionToken(user.id, tokenVersion));
      }
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  },
);
