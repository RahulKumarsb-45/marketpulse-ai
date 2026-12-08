import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`MarketPulse API listening on http://localhost:${env.port}`);
});

let shuttingDown = false;

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}, shutting down MarketPulse API gracefully...`);

  const forceTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out after 10s, forcing exit.');
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  server.close(async () => {
    clearTimeout(forceTimer);
    try {
      await prisma.$disconnect();
      process.exit(0);
    } catch (err) {
      console.error('Error disconnecting Prisma during shutdown:', err);
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason);
});
