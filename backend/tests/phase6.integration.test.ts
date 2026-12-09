import 'dotenv/config';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { assignUserPlanAdmin } from '../src/services/subscription.service';
import {
  AIInvalidResponseError,
  type AIProvider,
  GeminiAIProvider,
  setAIProviderForTesting,
} from '../src/services/ai-provider';

const app = createApp();

describe('MarketPulse AI — Phase 6 AI Analyst API & Security Tests (Mocked Provider)', () => {
  const userA = {
    name: 'Phase6 Owner A',
    email: `p6.a.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };
  const userB = {
    name: 'Phase6 Intruder B',
    email: `p6.b.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let workspaceAId = '';
  let businessAId = '';
  let conversationId = '';
  let recommendationId = '';
  let reportId = '';

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    await prisma.$connect();

    const regA = await agentA.post('/api/auth/register').send(userA);
    await assignUserPlanAdmin(regA.body.user.id, 'MAX');
    await agentB.post('/api/auth/register').send(userB);

    const wsA = await agentA.post('/api/workspaces').send({
      name: 'P6 AI Workspace',
      type: 'INDIVIDUAL',
    });
    workspaceAId = wsA.body.workspace.id;

    const bizA = await agentA
      .post(`/api/workspaces/${workspaceAId}/businesses`)
      .send({
        name: 'P6 Retail Brand',
        industry: 'Local Retail',
        country: 'India',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
      });
    businessAId = bizA.body.business.id;
  });

  afterAll(async () => {
    setAIProviderForTesting(null);
    const users = await prisma.user.findMany({
      where: { email: { in: [userA.email.toLowerCase(), userB.email.toLowerCase()] } },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);

    if (userIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
      await prisma.business.deleteMany({ where: { id: businessAId } });
      await prisma.workspace.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
  });

  it('operates in AI-disabled mode cleanly without breaking insights or storing fake chat messages', async () => {
    setAIProviderForTesting(new GeminiAIProvider({ enabled: false, apiKey: '' }));

    const statusRes = await agentA.get(`/api/ai/status?workspaceId=${workspaceAId}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.configured).toBe(false);

    const insightsRes = await agentA.get(`/api/ai/insights?workspaceId=${workspaceAId}`);
    expect(insightsRes.status).toBe(200);
    expect(insightsRes.body.context.dataSource).toContain('Stored Workspace');

    const chatRes = await agentA.post('/api/ai/chat').send({
      workspaceId: workspaceAId,
      message: 'How is my business performing?',
    });
    expect(chatRes.status).toBe(503);
    expect(chatRes.body.error.code).toBe('AI_UNAVAILABLE');

    const convs = await agentA.get(`/api/ai/conversations?workspaceId=${workspaceAId}`);
    expect(convs.body.conversations).toHaveLength(0);
  });

  it('runs mocked chat, diagnosis, recommendations, review, reports, and usage tracking', async () => {
    const mockProvider: AIProvider = {
      providerName: 'mock-gemini',
      modelName: 'mock-model',
      isConfigured: () => true,
      async generateStructured({ userPayload }) {
        const parsed = JSON.parse(userPayload) as { task?: string };
        if (parsed.task === 'diagnose_workspace_marketing') {
          return {
            data: {
              summary: 'Observed low reporting volume in the selected period.',
              diagnoses: [
                {
                  title: 'Insufficient Reporting Data',
                  observation: 'No daily performance records found.',
                  supportingMetrics: 'Spend: 0.00, Revenue: 0.00',
                  possibleExplanation: 'Campaigns have not logged daily metrics yet.',
                  confidenceLevel: 'Insufficient Evidence',
                  suggestedInvestigation: 'Verify daily performance logging.',
                  recommendedNextAction: 'Import or log daily campaign records.',
                },
              ],
            } as never,
            usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
          };
        }
        if (parsed.task === 'generate_recommendations') {
          return {
            data: {
              recommendations: [
                {
                  category: 'Reporting Improvements',
                  title: 'Log Daily Campaign Metrics',
                  description: 'Record spend, clicks, and conversions consistently.',
                  supportingEvidence: '0 performance records in last 30 days',
                  expectedImpactDirection: 'Improves diagnostic visibility',
                  confidenceLevel: 'High',
                  requiredAction: 'Upload daily CSV or log metrics manually.',
                  potentialRisk: 'Minimal operational effort.',
                },
              ],
            } as never,
            usage: { promptTokens: 80, completionTokens: 40, totalTokens: 120 },
          };
        }
        if (parsed.task === 'generate_report') {
          return {
            data: {
              title: 'Executive Marketing Summary (Mocked)',
              executiveSummary: 'No performance records logged in this window.',
              keyPerformanceIndicators: [{ metric: 'Total Spend', value: '0.00' }],
              importantChanges: ['No prior period activity'],
              campaignInsights: ['No active campaigns with data'],
              channelInsights: ['Insufficient channel data'],
              profitabilityObservations: ['Cost data unavailable'],
              identifiedRisks: ['Missing daily tracking'],
              growthOpportunities: ['Start tracking baseline campaigns'],
              recommendedActions: ['Log campaign metrics'],
              dataLimitations: ['Zero stored performance rows'],
            } as never,
            usage: { promptTokens: 90, completionTokens: 60, totalTokens: 150 },
          };
        }
        return {
          data: {
            answer: 'No performance records exist yet in this reporting period.',
            observedFacts: ['Total spend is 0.00'],
            interpretations: ['Reporting data is needed before evaluating ROAS'],
            supportingMetrics: [{ label: 'Total Spend', value: '0.00' }],
            limitations: ['No stored campaign performance rows'],
          } as never,
          usage: { promptTokens: 70, completionTokens: 30, totalTokens: 100 },
        };
      },
    };

    setAIProviderForTesting(mockProvider);

    // Chat
    const chatRes = await agentA.post('/api/ai/chat').send({
      workspaceId: workspaceAId,
      message: 'How is my business performing?',
    });
    expect(chatRes.status).toBe(200);
    conversationId = chatRes.body.conversationId;

    // Rename & Retrieve
    const renRes = await agentA
      .patch(`/api/ai/conversations/${conversationId}`)
      .send({ title: 'Renamed Analysis' });
    expect(renRes.status).toBe(200);
    expect(renRes.body.conversation.title).toBe('Renamed Analysis');

    // Diagnosis
    const diagRes = await agentA.post('/api/ai/diagnose').send({
      workspaceId: workspaceAId,
      preset: 'last_30_days',
    });
    expect(diagRes.status).toBe(200);
    expect(diagRes.body.diagnosis.diagnoses).toHaveLength(1);

    // Recommendations + Review
    const recGen = await agentA.post('/api/ai/recommendations/generate').send({
      workspaceId: workspaceAId,
      preset: 'last_30_days',
    });
    expect(recGen.status).toBe(201);
    recommendationId = recGen.body.recommendations[0].id;

    const recRev = await agentA
      .post(`/api/ai/recommendations/${recommendationId}/review`)
      .send({ status: 'ACCEPTED', notes: 'Approved for manual execution' });
    expect(recRev.status).toBe(200);
    expect(recRev.body.recommendation.status).toBe('ACCEPTED');

    // Reports
    const repRes = await agentA.post('/api/ai/reports').send({
      workspaceId: workspaceAId,
      reportType: 'EXECUTIVE_SUMMARY',
      preset: 'last_30_days',
    });
    expect(repRes.status).toBe(201);
    reportId = repRes.body.report.id;

    // Usage
    const usageRes = await agentA.get(`/api/ai/usage?workspaceId=${workspaceAId}`);
    expect(usageRes.status).toBe(200);
    expect(usageRes.body.usedToday).toBeGreaterThanOrEqual(4);
    expect(usageRes.body.totalTokens).toBeGreaterThanOrEqual(520);
  });

  it('prevents cross-workspace access, oversized prompts, and storing malformed AI outputs', async () => {
    // Unauthorized & Cross-workspace
    expect((await request(app).get(`/api/ai/status?workspaceId=${workspaceAId}`)).status).toBe(401);
    expect((await agentB.get(`/api/ai/conversations/${conversationId}`)).status).toBe(403);
    expect((await agentB.get(`/api/ai/reports/${reportId}`)).status).toBe(403);
    expect(
      (
        await agentB
          .post(`/api/ai/recommendations/${recommendationId}/review`)
          .send({ status: 'DISMISSED' })
      ).status,
    ).toBe(403);

    // Oversized message (>2000 chars)
    const oversized = await agentA.post('/api/ai/chat').send({
      workspaceId: workspaceAId,
      message: 'a'.repeat(2005),
    });
    expect(oversized.status).toBe(400);

    // Malformed AI output does not store fabricated assistant message
    setAIProviderForTesting({
      providerName: 'mock-broken',
      modelName: 'mock',
      isConfigured: () => true,
      async generateStructured() {
        throw new AIInvalidResponseError();
      },
    });
    const beforeConv = await agentA.get(`/api/ai/conversations/${conversationId}`);
    const beforeCount = beforeConv.body.conversation.messages.length;

    const failChat = await agentA.post('/api/ai/chat').send({
      workspaceId: workspaceAId,
      conversationId,
      message: 'Will this fail safely?',
    });
    expect(failChat.status).toBe(502);

    const afterConv = await agentA.get(`/api/ai/conversations/${conversationId}`);
    expect(afterConv.body.conversation.messages).toHaveLength(beforeCount);

    // Delete conversation
    const delRes = await agentA.delete(`/api/ai/conversations/${conversationId}`);
    expect(delRes.status).toBe(200);
  });
});
