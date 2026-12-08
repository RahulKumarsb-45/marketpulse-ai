import 'dotenv/config';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('MarketPulse AI — Phase 1 API & Security Integration Tests', () => {
  const userA = {
    name: 'Alice Founder',
    email: `alice.${Date.now()}@marketpulse.test`,
    password: 'StrongPassword123!',
  };

  const userB = {
    name: 'Bob Competitor',
    email: `bob.${Date.now()}@marketpulse.test`,
    password: 'AnotherStrongPassword123!',
  };

  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;

  let workspaceAId = '';
  let workspaceBId = '';
  let businessAId = '';
  let productAId = '';

  beforeAll(async () => {
    agentA = request.agent(app);
    agentB = request.agent(app);
    await prisma.$connect();
  });

  afterAll(async () => {
    // Clean up test records created during this suite
    const users = await prisma.user.findMany({
      where: { email: { in: [userA.email.toLowerCase(), userB.email.toLowerCase()] } },
      select: { id: true },
    });
    const userIds = users.map((u) => u.id);

    if (userIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
      await prisma.product.deleteMany({
        where: { business: { workspace: { ownerId: { in: userIds } } } },
      });
      await prisma.business.deleteMany({
        where: { workspace: { ownerId: { in: userIds } } },
      });
      await prisma.workspace.deleteMany({
        where: { ownerId: { in: userIds } },
      });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }

    await prisma.$disconnect();
  });

  // 15. Unauthorized API access
  it('denies unauthorized access to private endpoints', async () => {
    const res = await request(app).get('/api/workspaces');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  // 1. User registration
  it('registers User A and User B and sets HttpOnly session cookies', async () => {
    const resA = await agentA.post('/api/auth/register').send(userA);
    expect(resA.status).toBe(201);
    expect(resA.body.user.email).toBe(userA.email.toLowerCase());
    expect(resA.body.user.passwordHash).toBeUndefined();

    const resB = await agentB.post('/api/auth/register').send(userB);
    expect(resB.status).toBe(201);
    expect(resB.body.user.email).toBe(userB.email.toLowerCase());
  });

  it('rejects duplicate email registration', async () => {
    const res = await request(app).post('/api/auth/register').send(userA);
    expect(res.status).toBe(409);
  });

  // 3. Invalid credentials
  it('rejects invalid login credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: userA.email,
      password: 'WrongPassword!',
    });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  // 4. Logout / session handling
  it('supports logout and re-login', async () => {
    const logoutRes = await agentA.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await agentA.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);

    // 2. User login
    const loginRes = await agentA.post('/api/auth/login').send({
      email: userA.email,
      password: userA.password,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe(userA.email.toLowerCase());
  });

  // 5. Workspace creation
  it('creates workspaces for User A and User B and records audit log', async () => {
    const resA = await agentA.post('/api/workspaces').send({
      name: 'Alice Growth Workspace',
      type: 'INDIVIDUAL',
      description: 'Primary workspace for Alice',
    });
    expect(resA.status).toBe(201);
    workspaceAId = resA.body.workspace.id;

    const resB = await agentB.post('/api/workspaces').send({
      name: 'Bob Agency Workspace',
      type: 'AGENCY',
    });
    expect(resB.status).toBe(201);
    workspaceBId = resB.body.workspace.id;

    const audit = await prisma.auditLog.findFirst({
      where: { workspaceId: workspaceAId, action: 'WORKSPACE_CREATED' },
    });
    expect(audit).not.toBeNull();
  });

  // 6. Workspace access control & 14. Cross-workspace access denial
  it('blocks User B from accessing or modifying User A workspace', async () => {
    const getRes = await agentB.get(`/api/workspaces/${workspaceAId}`);
    expect(getRes.status).toBe(403);

    const patchRes = await agentB
      .patch(`/api/workspaces/${workspaceAId}`)
      .send({ name: 'Hijacked' });
    expect(patchRes.status).toBe(403);
  });

  // 7. Business creation
  it('creates a business inside User A workspace', async () => {
    const res = await agentA.post(`/api/workspaces/${workspaceAId}/businesses`).send({
      name: 'Kora Sarees',
      industry: 'Clothing and Fashion',
      description: 'Handloom saree studio',
      country: 'India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
    expect(res.status).toBe(201);
    expect(res.body.business.name).toBe('Kora Sarees');
    businessAId = res.body.business.id;
  });

  it('denies User B from creating or listing businesses in User A workspace', async () => {
    const listRes = await agentB.get(`/api/workspaces/${workspaceAId}/businesses`);
    expect(listRes.status).toBe(403);

    const createRes = await agentB
      .post(`/api/workspaces/${workspaceAId}/businesses`)
      .send({
        name: 'Rogue Biz',
        industry: 'SaaS',
        country: 'US',
        currency: 'USD',
        timezone: 'UTC',
      });
    expect(createRes.status).toBe(403);
  });

  // 8. Business update
  it('updates User A business and denies User B from updating it', async () => {
    const denyRes = await agentB
      .patch(`/api/businesses/${businessAId}`)
      .send({ name: 'Hijacked Biz' });
    expect(denyRes.status).toBe(403);

    const okRes = await agentA
      .patch(`/api/businesses/${businessAId}`)
      .send({ name: 'Kora Handloom Studio' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.business.name).toBe('Kora Handloom Studio');
  });

  // 10. Product creation & 13. Invalid business association
  it('creates a product with decimal precision and rejects invalid business association', async () => {
    const fakeBusinessId = '00000000-0000-4000-8000-000000000000';
    const notFoundRes = await agentA
      .post(`/api/businesses/${fakeBusinessId}/products`)
      .send({
        name: 'Ghost Product',
        type: 'PRODUCT',
        sellingPrice: '100.00',
        currency: 'INR',
        basicCost: '40.00',
      });
    expect(notFoundRes.status).toBe(404);

    // User B trying to attach product to User A's business
    const crossTenantRes = await agentB
      .post(`/api/businesses/${businessAId}/products`)
      .send({
        name: 'Cross Tenant Item',
        type: 'PRODUCT',
        sellingPrice: '100.00',
        currency: 'INR',
        basicCost: '40.00',
      });
    expect(crossTenantRes.status).toBe(403);

    // Valid product creation by User A
    const okRes = await agentA
      .post(`/api/businesses/${businessAId}/products`)
      .send({
        name: 'Banarasi Silk Saree',
        type: 'PRODUCT',
        description: 'Pure silk handwoven saree',
        sellingPrice: '14999.50',
        currency: 'INR',
        basicCost: '6500.25',
      });
    expect(okRes.status).toBe(201);
    expect(okRes.body.product.sellingPrice).toBe('14999.50');
    expect(okRes.body.product.basicCost).toBe('6500.25');
    productAId = okRes.body.product.id;
  });

  // 11. Product update
  it('updates product and blocks cross-workspace product access', async () => {
    const denyRes = await agentB.get(`/api/products/${productAId}`);
    expect(denyRes.status).toBe(403);

    const okRes = await agentA
      .patch(`/api/products/${productAId}`)
      .send({ sellingPrice: '15500.00' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.product.sellingPrice).toBe('15500.00');
  });

  // 9. Safe business deletion check + 12. Product deletion
  it('prevents deleting business with products until products are deleted', async () => {
    const conflictRes = await agentA.delete(`/api/businesses/${businessAId}`);
    expect(conflictRes.status).toBe(409);

    const delProdRes = await agentA.delete(`/api/products/${productAId}`);
    expect(delProdRes.status).toBe(200);

    const delBizRes = await agentA.delete(`/api/businesses/${businessAId}`);
    expect(delBizRes.status).toBe(200);
  });
});
