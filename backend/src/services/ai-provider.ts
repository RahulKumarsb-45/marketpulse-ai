import { z } from 'zod';
import { AppError } from '../lib/errors';

export class AIUnavailableError extends AppError {
  constructor(
    message = 'AI provider is not configured or disabled. Core MarketPulse AI features remain fully operational.',
  ) {
    super(message, 503, 'AI_UNAVAILABLE');
  }
}

export class AIRateLimitError extends AppError {
  constructor(message = 'AI usage limit reached. Please try again later.') {
    super(message, 429, 'AI_RATE_LIMITED');
  }
}

export class AITimeoutError extends AppError {
  constructor(message = 'AI provider request timed out.') {
    super(message, 504, 'AI_TIMEOUT');
  }
}

export class AIInvalidResponseError extends AppError {
  constructor(message = 'AI provider returned an invalid or unparseable response.') {
    super(message, 502, 'AI_INVALID_RESPONSE');
  }
}

export interface AIUsageMetrics {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface AIProvider {
  readonly providerName: string;
  readonly modelName: string;
  isConfigured(): boolean;
  generateStructured<T>(params: {
    systemPrompt: string;
    userPayload: string;
    schema: z.ZodType<T>;
    timeoutMs?: number;
  }): Promise<{ data: T; usage: AIUsageMetrics }>;
}

export function getAIConfig() {
  const enabled = process.env.AI_ENABLED !== 'false';
  const provider = process.env.AI_PROVIDER || 'gemini';
  const model = process.env.AI_MODEL || 'gemini-3-flash-preview';
  const apiKey = process.env.GEMINI_API_KEY || '';
  const dailyLimit = Math.max(1, Number(process.env.AI_DAILY_REQUEST_LIMIT || 50));
  const timeoutMs = Math.max(1000, Number(process.env.AI_TIMEOUT_MS || 20000));

  return { enabled, provider, model, apiKey, dailyLimit, timeoutMs };
}

export class GeminiAIProvider implements AIProvider {
  public readonly providerName = 'gemini';
  public readonly modelName: string;
  private readonly apiKey: string;
  private readonly enabled: boolean;

  constructor(opts?: { apiKey?: string; modelName?: string; enabled?: boolean }) {
    const cfg = getAIConfig();
    this.apiKey = opts?.apiKey ?? cfg.apiKey;
    this.modelName = opts?.modelName ?? cfg.model;
    this.enabled = opts?.enabled ?? cfg.enabled;
  }

  isConfigured(): boolean {
    return this.enabled && Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async generateStructured<T>(params: {
    systemPrompt: string;
    userPayload: string;
    schema: z.ZodType<T>;
    timeoutMs?: number;
  }): Promise<{ data: T; usage: AIUsageMetrics }> {
    if (!this.isConfigured()) {
      throw new AIUnavailableError();
    }

    const timeoutMs = params.timeoutMs ?? getAIConfig().timeoutMs;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        this.modelName,
      )}:generateContent`;

      const response = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemPrompt }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: params.userPayload }],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      });

      if (response.status === 429) {
        throw new AIRateLimitError('AI provider rate limit exceeded.');
      }

      if (!response.ok) {
        throw new AIUnavailableError(
          `AI provider returned status ${response.status}.`,
        );
      }

      const json = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
        usageMetadata?: {
          promptTokenCount?: number;
          candidatesTokenCount?: number;
          totalTokenCount?: number;
        };
      };

      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new AIInvalidResponseError();
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        throw new AIInvalidResponseError('AI response was not valid JSON.');
      }

      const validated = params.schema.safeParse(parsedJson);
      if (!validated.success) {
        throw new AIInvalidResponseError(
          'AI response failed structured schema validation.',
        );
      }

      return {
        data: validated.data,
        usage: {
          promptTokens: json.usageMetadata?.promptTokenCount ?? 0,
          completionTokens: json.usageMetadata?.candidatesTokenCount ?? 0,
          totalTokens: json.usageMetadata?.totalTokenCount ?? 0,
        },
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new AITimeoutError();
      }
      throw new AIUnavailableError('Unable to reach AI provider.');
    } finally {
      clearTimeout(timer);
    }
  }
}

let activeProviderOverride: AIProvider | null = null;

export function setAIProviderForTesting(provider: AIProvider | null): void {
  activeProviderOverride = provider;
}

export function getActiveAIProvider(): AIProvider {
  return activeProviderOverride ?? new GeminiAIProvider();
}
