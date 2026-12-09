import rateLimit from 'express-rate-limit';

function createJsonRateLimiter(windowMs: number, max: number, message: string) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message,
        },
      });
    },
  });
}

export function createAuthRateLimiter(max = 25) {
  return createJsonRateLimiter(
    15 * 60 * 1000,
    max,
    'Too many authentication attempts. Please try again later.',
  );
}

export function createPublicSimulatorRateLimiter(max = 60) {
  return createJsonRateLimiter(
    15 * 60 * 1000,
    max,
    'Too many simulation requests. Please try again later.',
  );
}

export function createContactRateLimiter(max = 5) {
  return createJsonRateLimiter(
    15 * 60 * 1000,
    max,
    'Too many contact submissions from this IP. Please try again later.',
  );
}
