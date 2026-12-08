import { Router } from 'express';
import { prisma } from '../lib/prisma';

export const demoExperimentRouter = Router();

demoExperimentRouter.get('/', async (_req, res, next) => {
  try {
    const experiments = await prisma.demoExperiment.findMany({
      orderBy: { createdAt: 'asc' },
    });
    res.status(200).json({
      disclaimer: 'DEMO DATA — FICTIONAL EXPERIMENT — NOT REAL CUSTOMER RESULTS',
      experiments,
    });
  } catch (error) {
    next(error);
  }
});
