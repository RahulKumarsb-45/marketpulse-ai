import { Router } from 'express';
import { createContactRateLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import {
  contactSubmissionSchema,
  createContactSubmission,
} from '../services/contact.service';

export const contactRouter = Router();

const contactRateLimit = createContactRateLimiter(5);

contactRouter.post(
  '/',
  contactRateLimit,
  validateBody(contactSubmissionSchema),
  async (req, res, next) => {
    try {
      const result = await createContactSubmission(req.body, req.ip);
      res.status(201).json({ submission: result });
    } catch (error) {
      next(error);
    }
  },
);
