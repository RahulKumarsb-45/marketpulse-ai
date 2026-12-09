import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { errorHandler } from './middleware/errorHandler';
import { aiRouter } from './routes/ai.routes';
import { analyticsRouter } from './routes/analytics.routes';
import { authRouter } from './routes/auth.routes';
import { businessRouter, workspaceBusinessRouter } from './routes/business.routes';
import { campaignRouter } from './routes/campaign.routes';
import { contactRouter } from './routes/contact.routes';
import { demoExperimentRouter } from './routes/demo-experiment.routes';
import { demoRouter } from './routes/demo.routes';
import { experimentRouter } from './routes/experiment.routes';
import { businessProductRouter, productRouter } from './routes/product.routes';
import { simulatorRouter } from './routes/simulator.routes';
import { subscriptionRouter } from './routes/subscription.routes';
import { workspaceRouter } from './routes/workspace.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (env.corsOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'MarketPulse AI API is running',
      health: '/api/health',
    });
  });

  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: 'ok', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'disconnected' });
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/workspaces', workspaceRouter);
  app.use('/api/workspaces/:workspaceId/businesses', workspaceBusinessRouter);
  app.use('/api/businesses', businessRouter);
  app.use('/api/businesses/:businessId/products', businessProductRouter);
  app.use('/api/products', productRouter);
  app.use('/api/simulations', simulatorRouter);
  app.use('/api/demo-businesses', demoRouter);
  app.use('/api/campaigns', campaignRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/experiments', experimentRouter);
  app.use('/api/demo-experiments', demoExperimentRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/contact', contactRouter);
  app.use('/api/subscriptions', subscriptionRouter);

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint not found',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
