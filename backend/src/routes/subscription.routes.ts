import { Router } from 'express';
import { PAYMENT_GATEWAY_STATUS } from '../config/plans';
import { AppError, ForbiddenError } from '../lib/errors';
import { requireAuth } from '../middleware/auth';
import {
  getPublicPlans,
  getUserSubscriptionSummary,
} from '../services/subscription.service';

export const subscriptionRouter = Router();

// Public pricing & plan matrix
subscriptionRouter.get('/plans', async (_req, res, next) => {
  try {
    const data = await getPublicPlans();
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

// Authenticated user's subscription summary and usage
subscriptionRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const summary = await getUserSubscriptionSummary(req.user!.id);
    res.status(200).json(summary);
  } catch (error) {
    next(error);
  }
});

// Prevent self-service plan changes or fake checkouts
subscriptionRouter.post('/checkout', requireAuth, (_req, _res, next) => {
  next(
    new AppError(
      'Payment gateway is not configured yet. Plan upgrades require an active billing provider.',
      503,
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
      { paymentGateway: PAYMENT_GATEWAY_STATUS },
    ),
  );
});

subscriptionRouter.patch('/me', requireAuth, (_req, _res, next) => {
  next(
    new ForbiddenError(
      'Direct subscription plan modification is not permitted from client requests.',
    ),
  );
});
