import { NextFunction, Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { validateBody, validateParams } from '../middleware/validate';
import { runMarketingSimulation } from '../services/simulation-engine';
import {
  createAndSaveSimulation,
  getPublicSimulationByShareToken,
  getSimulationById,
} from '../services/simulation.service';
import { uuidParamSchema } from '../validators/common';
import {
  shareTokenParamSchema,
  simulationRequestSchema,
} from '../validators/simulator.validator';

import { createPublicSimulatorRateLimiter } from '../middleware/rateLimit';

export const simulatorRouter = Router();
const publicSimulatorRateLimiter = createPublicSimulatorRateLimiter();

async function resolveOptionalUserId(req: Request): Promise<string | undefined> {
  const token = req.cookies?.[env.cookieName];
  if (!token || typeof token !== 'string') return undefined;
  try {
    const payload = jwt.verify(token, env.sessionSecret) as { sub?: string };
    if (!payload?.sub) return undefined;
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true },
    });
    return user?.id;
  } catch {
    return undefined;
  }
}

// Stateless preview calculation (no DB write, public)
simulatorRouter.post(
  '/preview',
  publicSimulatorRateLimiter,
  validateBody(simulationRequestSchema),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const results = runMarketingSimulation({
        sellingPrice: req.body.sellingPrice,
        productCost: req.body.productCost,
        totalBudget: req.body.totalBudget,
        channels: req.body.channels,
        scenarios: req.body.scenarios,
      });
      res.status(200).json({ results });
    } catch (error) {
      next(error);
    }
  },
);

// Create, run, and persist a simulation (public unless workspaceId is supplied)
simulatorRouter.post(
  '/',
  publicSimulatorRateLimiter,
  validateBody(simulationRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = await resolveOptionalUserId(req);
      const simulation = await createAndSaveSimulation(req.body, userId);
      res.status(201).json({ simulation });
    } catch (error) {
      next(error);
    }
  },
);

// Public share link retrieval (only non-workspace simulations)
simulatorRouter.get(
  '/share/:shareToken',
  validateParams(shareTokenParamSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const simulation = await getPublicSimulationByShareToken(
        String(req.params.shareToken),
      );
      res.status(200).json({ simulation });
    } catch (error) {
      next(error);
    }
  },
);

// Retrieve simulation by ID (enforces workspace auth if workspaceId is set)
simulatorRouter.get(
  '/:id',
  validateParams(uuidParamSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = await resolveOptionalUserId(req);
      const simulation = await getSimulationById(String(req.params.id), userId);
      res.status(200).json({ simulation });
    } catch (error) {
      next(error);
    }
  },
);
