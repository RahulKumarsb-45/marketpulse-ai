import 'dotenv/config';
import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { createApp } from '../src/app';
import { escapeCsvCell } from '../src/lib/csv';
import { prisma } from '../src/lib/prisma';
import {
  createAuthRateLimiter,
  createPublicSimulatorRateLimiter,
} from '../src/middleware/rateLimit';
import {
  type AIProvider,
  GeminiAIProvider,
  setAIProviderForTesting,
} from '../src/services/ai-provider';

const app = createApp();

describe('MarketPulse AI — Security Remediation Regression Tests (SEC-01 to SEC-07)', () => {
  const ts = Date.now();
  const userA = {
    name: 'Sec Owner A',
    email: `sec.a.${ts}@marketpulse.test`,
    password: 'StrongPassword123!',
  };
  const userB = {
    name: 'Sec Member B',
    email: `sec.b.${ts}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let workspaceAId = '';
  let workspaceBId = '';
  let businessAId = '';
  let businessBId = '';
  let campaignAId = '';

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    await prisma.$connect();

    await agentA.post('/api/auth/register').send(userA);
    await agentB.post('/api/auth/register').send(userB);

    const wsA = await agentA.post('/api/workspaces').send({
      name: `Sec Workspace A ${ts}`,
      type: 'AGENCY',
    });
    workspaceAId = wsA.body.workspace.id;

    const wsB = await agentB.post('/api/workspaces').send({
      name: `Sec Workspace B ${ts}`,
      type: 'INDIVIDUAL',
    });
    workspaceBId = wsB.body.workspace.id;

    // Add User B as MEMBER of Workspace A to test intra-workspace IDOR (SEC-03)
    const userBRecord = await prisma.user.findUnique({
      where: { email: userB.email.toLowerCase() },
      select: { id: true },
    });
    await prisma.workspaceMember.create({
      data: {
        workspaceId: workspaceAId,
        userId: userBRecord!.id,
        role: 'MEMBER',
      },
    });

    const bizA = await agentA
      .post(`/api/workspaces/${workspaceAId}/businesses`)
      .send({
        name: 'Sec Brand A',
        industry: 'SaaS',
        country: 'US',
        currency: 'USD',
        timezone: 'America/New_York',
      });
    businessAId = bizA.body.business.id;

    const bizB = await agentB
      .post(`/api/workspaces/${workspaceBId}/businesses`)
      .send({
        name: 'Sec Brand B',
        industry: 'SaaS',
        country: 'US',
        currency: 'USD',
        timezone: 'America/New_York',
      });
    businessBId = bizB.body.business.id;

    // Campaign with spreadsheet formula injection payload in name (SEC-02)
    const campRes = await agentA.post('/api/campaigns').send({
      workspaceId: workspaceAId,
      businessId: businessAId,
      name: '=HYPERLINK("http://evil.example","Click")',
      channel: 'Google Search Ads',
      campaignType: 'Paid Advertising',
      objective: 'Sales and Conversions',
      totalBudget: 1000,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
    campaignAId = campRes.body.campaign.id;
  });

  afterAll(async () => {
    setAIProviderForTesting(null);
    const users = await prisma.user.findMany({
      where: {
        email: { in: [userA.email.toLowerCase(), userB.email.toLowerCase()] },
      },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);
    if (userIds.length > 0) {
      await prisma.aIUsageRecord.deleteMany({
        where: { workspaceId: { in: [workspaceAId, workspaceBId] } },
      });
      await prisma.aIConversation.deleteMany({
        where: { workspaceId: { in: [workspaceAId, workspaceBId] } },
      });
      await prisma.campaign.deleteMany({
        where: { workspaceId: { in: [workspaceAId, workspaceBId] } },
      });
      await prisma.business.deleteMany({
        where: { id: { in: [businessAId, businessBId] } },
      });
      await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
      await prisma.workspace.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
  });

  it('SEC-01: enforces 429 RATE_LIMITED on auth and public simulator rate limiters', async () => {
    const testApp = express();
    testApp.post('/auth', createAuthRateLimiter(2), (_req, res) =>
      res.status(200).json({ ok: true }),
    );
    testApp.post('/sim', createPublicSimulatorRateLimiter(2), (_req, res) =>
      res.status(200).json({ ok: true }),
    );

    expect((await request(testApp).post('/auth')).status).toBe(200);
    expect((await request(testApp).post('/auth')).status).toBe(200);
    const authBlocked = await request(testApp).post('/auth');
    expect(authBlocked.status).toBe(429);
    expect(authBlocked.body.error.code).toBe('RATE_LIMITED');

    expect((await request(testApp).post('/sim')).status).toBe(200);
    expect((await request(testApp).post('/sim')).status).toBe(200);
    const simBlocked = await request(testApp).post('/sim');
    expect(simBlocked.status).toBe(429);
    expect(simBlocked.body.error.code).toBe('RATE_LIMITED');
  });

  it('SEC-02: neutralizes CSV formula injection in unit helper and campaign/analytics exports', async () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(escapeCsvCell('-1+1')).toBe("'-1+1");
    expect(escapeCsvCell('@SUM(1,2)')).toBe('"\'@SUM(1,2)"');
    expect(escapeCsvCell('\t=1')).toBe("'\t=1");
    expect(escapeCsvCell(-125.5)).toBe('-125.5');
    expect(escapeCsvCell('-125.50')).toBe('-125.50');

    const campExport = await agentA.get(
      `/api/campaigns/${campaignAId}/performance/export`,
    );
    expect(campExport.status).toBe(200);
    expect(campExport.text).toContain('"\'=HYPERLINK(""http://evil.example"",""Click"")"');

    const analyticsExport = await agentA.get(
      `/api/analytics/export?workspaceId=${workspaceAId}&type=campaigns`,
    );
    expect(analyticsExport.status).toBe(200);
    expect(analyticsExport.text).toContain('"\'=HYPERLINK(""http://evil.example"",""Click"")"');
  });

  it('SEC-03: blocks intra-workspace IDOR on another member private AI conversation', async () => {
    const convRes = await agentA.post('/api/ai/conversations').send({
      workspaceId: workspaceAId,
      title: 'Owner Private Strategy',
      datePreset: 'last_30_days',
    });
    expect(convRes.status).toBe(201);
    const convId = convRes.body.conversation.id;

    // User B is a workspace MEMBER of workspaceAId, but does NOT own convId
    const getRes = await agentB.get(`/api/ai/conversations/${convId}`);
    expect(getRes.status).toBe(403);

    const patchRes = await agentB
      .patch(`/api/ai/conversations/${convId}`)
      .send({ title: 'Hijacked' });
    expect(patchRes.status).toBe(403);

    const chatRes = await agentB.post('/api/ai/chat').send({
      workspaceId: workspaceAId,
      conversationId: convId,
      message: 'Read owner history',
    });
    expect(chatRes.status).toBe(403);

    const delRes = await agentB.delete(`/api/ai/conversations/${convId}`);
    expect(delRes.status).toBe(403);

    // Owner A retains full access
    expect((await agentA.get(`/api/ai/conversations/${convId}`)).status).toBe(200);
    expect((await agentA.delete(`/api/ai/conversations/${convId}`)).status).toBe(200);
  });

  it('SEC-04: enforces daily AI quota atomically under simultaneous concurrent requests', async () => {
    const prevLimit = process.env.AI_DAILY_REQUEST_LIMIT;
    process.env.AI_DAILY_REQUEST_LIMIT = '2';

    const slowMockProvider: AIProvider = {
      providerName: 'mock-gemini',
      modelName: 'mock-concurrent',
      isConfigured: () => true,
      async generateStructured() {
        await new Promise((r) => setTimeout(r, 60));
        return {
          data: {
            answer: 'Concurrent test ok',
            observedFacts: [],
            interpretations: [],
            supportingMetrics: [],
            limitations: [],
          } as never,
          usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
        };
      },
    };
    setAIProviderForTesting(slowMockProvider);

    try {
      const results = await Promise.all(
        Array.from({ length: 5 }, (_, i) =>
          agentA.post('/api/ai/chat').send({
            workspaceId: workspaceAId,
            message: `Concurrent question ${i}`,
          }),
        ),
      );
      const statuses = results.map((r) => r.status);
      const okCount = statuses.filter((s) => s === 200).length;
      const rateLimitedCount = statuses.filter((s) => s === 429).length;

      expect(okCount).toBe(2);
      expect(rateLimitedCount).toBe(3);
    } finally {
      setAIProviderForTesting(null);
      if (prevLimit === undefined) delete process.env.AI_DAILY_REQUEST_LIMIT;
      else process.env.AI_DAILY_REQUEST_LIMIT = prevLimit;
    }
  });

  it('SEC-05: validates query params with Zod and returns 400 (not 500) on bad inputs', async () => {
    const badCampWs = await agentA.get('/api/campaigns?workspaceId=not-a-uuid');
    expect(badCampWs.status).toBe(400);
    expect(badCampWs.body.error.code).toBe('VALIDATION_ERROR');

    const badCampEnum = await agentA.get(
      `/api/campaigns?workspaceId=${workspaceAId}&status=INVALID_ENUM`,
    );
    expect(badCampEnum.status).toBe(400);
    expect(badCampEnum.body.error.code).toBe('VALIDATION_ERROR');

    const badAnalyticsEnum = await agentA.get(
      `/api/analytics/overview?workspaceId=${workspaceAId}&status=BOGUS_STATUS`,
    );
    expect(badAnalyticsEnum.status).toBe(400);
    expect(badAnalyticsEnum.body.error.code).toBe('VALIDATION_ERROR');

    // Cross-workspace businessId in AI chat returns 400 BAD_REQUEST instead of 500
    setAIProviderForTesting({
      providerName: 'mock',
      modelName: 'mock',
      isConfigured: () => true,
      async generateStructured() {
        throw new Error('Should not reach provider');
      },
    });
    const wrongBizRes = await agentA.post('/api/ai/chat').send({
      workspaceId: workspaceAId,
      businessId: businessBId,
      message: 'Check wrong business',
    });
    expect(wrongBizRes.status).toBe(400);
    setAIProviderForTesting(null);
  });

  it('SEC-06: revokes session on logout and invalidates older sessions on password change', async () => {
    const session1 = request.agent(app);
    const session2 = request.agent(app);

    const login1 = await session1.post('/api/auth/login').send({
      email: userB.email,
      password: userB.password,
    });
    expect(login1.status).toBe(200);
    const capturedCookie = login1.headers['set-cookie'][0];

    // Logout revokes the token even if the raw cookie is replayed
    await session1.post('/api/auth/logout');
    const replayRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', capturedCookie);
    expect(replayRes.status).toBe(401);

    // Log in two concurrent sessions, then change password on session2
    const s1 = await session1.post('/api/auth/login').send({
      email: userB.email,
      password: userB.password,
    });
    expect(s1.status).toBe(200);
    const s2 = await session2.post('/api/auth/login').send({
      email: userB.email,
      password: userB.password,
    });
    expect(s2.status).toBe(200);

    const newPassword = 'EvenStrongerPassword456!';
    const pwChange = await session2.patch('/api/auth/me').send({
      currentPassword: userB.password,
      newPassword,
    });
    expect(pwChange.status).toBe(200);

    // Session 2 was refreshed and remains valid
    expect((await session2.get('/api/auth/me')).status).toBe(200);
    // Session 1 (old tokenVersion) is now rejected
    expect((await session1.get('/api/auth/me')).status).toBe(401);

    // Restore original password cleanly
    await session2.patch('/api/auth/me').send({
      currentPassword: newPassword,
      newPassword: userB.password,
    });
  });

  it('SEC-07: sends Gemini API key in x-goog-api-key header instead of URL query string', async () => {
    const originalFetch = global.fetch;
    let capturedUrl = '';
    let capturedHeaders: Record<string, string> = {};

    global.fetch = (async (url: string | URL, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedHeaders = (init?.headers as Record<string, string>) || {};
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ ok: true }) }] } }],
          usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokens: 2 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    try {
      const provider = new GeminiAIProvider({
        apiKey: 'test-header-key-value',
        modelName: 'gemini-3-flash-preview',
        enabled: true,
      });
      const res = await provider.generateStructured({
        systemPrompt: 'sys',
        userPayload: 'usr',
        schema: z.object({ ok: z.boolean() }),
      });
      expect(res.data.ok).toBe(true);
      expect(capturedUrl).not.toContain('key=');
      expect(capturedHeaders['x-goog-api-key']).toBe('test-header-key-value');
    } finally {
      global.fetch = originalFetch;
    }
  });
});
