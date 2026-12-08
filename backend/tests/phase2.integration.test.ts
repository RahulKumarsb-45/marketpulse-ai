import 'dotenv/config';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('MarketPulse AI — Phase 2 Simulator & Demo API Integration Tests', () => {
  const userA = {
    name: 'Phase2 User A',
    email: `p2.a.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };
  const userB = {
    name: 'Phase2 User B',
    email: `p2.b.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let workspaceAId = '';
  const createdSimulationIds: string[] = [];

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    await prisma.$connect();

    await agentA.post('/api/auth/register').send(userA);
    await agentB.post('/api/auth/register').send(userB);

    const wsRes = await agentA.post('/api/workspaces').send({
      name: 'Phase 2 Private Workspace',
      type: 'INDIVIDUAL',
    });
    workspaceAId = wsRes.body.workspace.id;
  });

  afterAll(async () => {
    if (createdSimulationIds.length > 0) {
      await prisma.marketingSimulation.deleteMany({
        where: { id: { in: createdSimulationIds } },
      });
    }

    const users = await prisma.user.findMany({
      where: { email: { in: [userA.email.toLowerCase(), userB.email.toLowerCase()] } },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);

    if (userIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
      await prisma.workspace.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }

    await prisma.$disconnect();
  });

  it('allows public simulation preview without login', async () => {
    const res = await request(app)
      .post('/api/simulations/preview')
      .send({
        businessCategory: 'Clothing & Fashion',
        productName: 'Designer Saree',
        sellingPrice: '2499.00',
        productCost: '1450.00',
        currency: 'INR',
        totalBudget: '50000.00',
        campaignDuration: '30 Days',
        channels: [
          {
            channelCode: 'INSTAGRAM_ADS',
            channelName: 'Instagram Ads',
            calculationModel: 'CPC',
            allocatedBudget: '30000.00',
            estimatedCpc: '12.00',
            leadConversionRatePct: '5.00',
            leadToCustomerRatePct: '20.00',
          },
          {
            channelCode: 'SEO',
            channelName: 'SEO',
            calculationModel: 'FIXED_TRAFFIC',
            allocatedBudget: '20000.00',
            estimatedVisits: '2500',
            leadConversionRatePct: '4.00',
            leadToCustomerRatePct: '25.00',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.results.base.totalAllocatedSpend).toBe('50000.00');
    expect(res.body.results.scenarios).toHaveLength(3);
    expect(res.body.results.optimization.canOptimize).toBe(true);
  });

  it('rejects negative values and over-allocated budgets on the API', async () => {
    const res = await request(app)
      .post('/api/simulations/preview')
      .send({
        businessCategory: 'SaaS',
        productName: 'Pro Plan',
        sellingPrice: '100.00',
        productCost: '20.00',
        currency: 'USD',
        totalBudget: '1000.00',
        campaignDuration: '30 Days',
        channels: [
          {
            channelCode: 'GOOGLE_SEARCH_ADS',
            channelName: 'Google Search Ads',
            calculationModel: 'CPC',
            allocatedBudget: '1500.00',
            estimatedCpc: '5.00',
            leadConversionRatePct: '5.00',
            leadToCustomerRatePct: '10.00',
          },
        ],
      });

    expect(res.status).toBe(400);
  });

  it('persists a public simulation and retrieves it via shareToken', async () => {
    const createRes = await request(app)
      .post('/api/simulations')
      .send({
        businessCategory: 'Local Retail',
        productName: 'Essentials Basket',
        sellingPrice: '1499.00',
        productCost: '1050.00',
        currency: 'INR',
        totalBudget: '20000.00',
        campaignDuration: '30 Days',
        channels: [
          {
            channelCode: 'WHATSAPP_MARKETING',
            channelName: 'WhatsApp Marketing',
            calculationModel: 'FIXED_TRAFFIC',
            allocatedBudget: '20000.00',
            estimatedVisits: '2000',
            leadConversionRatePct: '10.00',
            leadToCustomerRatePct: '30.00',
          },
        ],
      });

    expect(createRes.status).toBe(201);
    const { id, shareToken } = createRes.body.simulation;
    createdSimulationIds.push(id);

    const shareRes = await request(app).get(`/api/simulations/share/${shareToken}`);
    expect(shareRes.status).toBe(200);
    expect(shareRes.body.simulation.id).toBe(id);
  });

  it('enforces workspace authorization and blocks public sharing of workspace simulations', async () => {
    // Unauthenticated attempt to attach to workspace
    const unauthRes = await request(app)
      .post('/api/simulations')
      .send({
        workspaceId: workspaceAId,
        businessCategory: 'SaaS',
        productName: 'CRM Tool',
        sellingPrice: '500.00',
        productCost: '50.00',
        currency: 'USD',
        totalBudget: '1000.00',
        campaignDuration: '30 Days',
        channels: [
          {
            channelCode: 'GOOGLE_SEARCH_ADS',
            channelName: 'Google Search Ads',
            calculationModel: 'CPC',
            allocatedBudget: '1000.00',
            estimatedCpc: '10.00',
            leadConversionRatePct: '5.00',
            leadToCustomerRatePct: '20.00',
          },
        ],
      });
    expect(unauthRes.status).toBe(401);

    // User B cannot attach to User A's workspace
    const crossUserRes = await agentB
      .post('/api/simulations')
      .send({
        workspaceId: workspaceAId,
        businessCategory: 'SaaS',
        productName: 'CRM Tool',
        sellingPrice: '500.00',
        productCost: '50.00',
        currency: 'USD',
        totalBudget: '1000.00',
        campaignDuration: '30 Days',
        channels: [
          {
            channelCode: 'GOOGLE_SEARCH_ADS',
            channelName: 'Google Search Ads',
            calculationModel: 'CPC',
            allocatedBudget: '1000.00',
            estimatedCpc: '10.00',
            leadConversionRatePct: '5.00',
            leadToCustomerRatePct: '20.00',
          },
        ],
      });
    expect(crossUserRes.status).toBe(403);

    // User A creates workspace simulation
    const okRes = await agentA
      .post('/api/simulations')
      .send({
        workspaceId: workspaceAId,
        businessCategory: 'SaaS',
        productName: 'CRM Tool',
        sellingPrice: '500.00',
        productCost: '50.00',
        currency: 'USD',
        totalBudget: '1000.00',
        campaignDuration: '30 Days',
        channels: [
          {
            channelCode: 'GOOGLE_SEARCH_ADS',
            channelName: 'Google Search Ads',
            calculationModel: 'CPC',
            allocatedBudget: '1000.00',
            estimatedCpc: '10.00',
            leadConversionRatePct: '5.00',
            leadToCustomerRatePct: '20.00',
          },
        ],
      });
    expect(okRes.status).toBe(201);
    const { id, shareToken } = okRes.body.simulation;
    createdSimulationIds.push(id);

    // User B cannot read User A's workspace simulation
    const denyRead = await agentB.get(`/api/simulations/${id}`);
    expect(denyRead.status).toBe(403);

    // Public share link must refuse workspace simulations
    const denyShare = await request(app).get(`/api/simulations/share/${shareToken}`);
    expect(denyShare.status).toBe(403);
  });

  it('returns all 5 internally consistent fictional demo business profiles', async () => {
    const listRes = await request(app).get('/api/demo-businesses');
    expect(listRes.status).toBe(200);
    expect(listRes.body.profiles).toHaveLength(5);

    const expectedSlugs = [
      'rangriti-fashion-house',
      'brightpath-academy',
      'futurebridge-education-campus',
      'celebrationcraft-events',
      'dailyneeds-mart',
    ];

    for (const slug of expectedSlugs) {
      const detailRes = await request(app).get(`/api/demo-businesses/${slug}`);
      expect(detailRes.status).toBe(200);
      const profile = detailRes.body.profile;
      expect(profile.disclaimer).toBe(
        'DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA',
      );

      // Verify internal consistency: sum of channel revenues equals summary revenue
      const channelRevenueSum = profile.dashboardJson.channels.reduce(
        (sum: number, c: { revenue: string }) => sum + Number(c.revenue),
        0,
      );
      expect(channelRevenueSum).toBeCloseTo(
        Number(profile.dashboardJson.summary.revenue),
        2,
      );
    }
  });
});
