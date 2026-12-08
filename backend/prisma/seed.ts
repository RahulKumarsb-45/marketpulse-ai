import 'dotenv/config';
import { PrismaClient, ProductType, WorkspaceRole, WorkspaceType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { buildDemoExperimentsData } from '../src/services/demo-experiments.data';
import { buildDemoProfilesData } from '../src/services/demo-profiles.data';

const prisma = new PrismaClient();

async function main() {
  const devEmail = 'dev@marketpulse.local';
  const existingUser = await prisma.user.findUnique({ where: { email: devEmail } });

  if (!existingUser) {
    const passwordHash = await bcrypt.hash('DevPassword123!', 12);

    const user = await prisma.user.create({
      data: {
        email: devEmail,
        name: 'Alex Morgan',
        passwordHash,
      },
    });

    const workspace = await prisma.workspace.create({
      data: {
        name: 'Morgan Growth Lab',
        type: WorkspaceType.INDIVIDUAL,
        description: 'Primary development workspace for MarketPulse AI',
        ownerId: user.id,
        members: {
          create: {
            userId: user.id,
            role: WorkspaceRole.OWNER,
          },
        },
      },
    });

    const business = await prisma.business.create({
      data: {
        workspaceId: workspace.id,
        name: 'Kora Apparel',
        industry: 'Clothing and Fashion',
        description: 'Direct-to-consumer sustainable apparel store',
        country: 'United States',
        currency: 'USD',
        timezone: 'America/New_York',
      },
    });

    await prisma.product.createMany({
      data: [
        {
          businessId: business.id,
          name: 'Organic Linen Kurta',
          type: ProductType.PRODUCT,
          description: 'Handwoven breathable linen kurta',
          sellingPrice: '89.00',
          currency: 'USD',
          basicCost: '32.50',
        },
        {
          businessId: business.id,
          name: 'Personal Styling Consultation',
          type: ProductType.SERVICE,
          description: '60-minute wardrobe and fit consultation',
          sellingPrice: '120.00',
          currency: 'USD',
          basicCost: '25.00',
        },
      ],
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        workspaceId: workspace.id,
        action: 'WORKSPACE_CREATED',
        targetType: 'Workspace',
        targetId: workspace.id,
        metadata: { source: 'seed' },
      },
    });
  } else {
    console.log('Dev user already exists; skipping dev user seed.');
  }

  // Upsert the 5 fictional demo business profiles non-destructively
  const demoProfiles = buildDemoProfilesData();
  for (const profile of demoProfiles) {
    await prisma.demoBusinessProfile.upsert({
      where: { slug: profile.slug },
      update: {
        name: profile.name,
        category: profile.category,
        shortDescription: profile.shortDescription,
        exampleProduct: profile.exampleProduct,
        sellingPrice: profile.sellingPrice,
        variableCost: profile.variableCost,
        currency: profile.currency,
        marketingBudget: profile.marketingBudget,
        disclaimer: profile.disclaimer,
        dashboardJson: profile.dashboardJson,
      },
      create: profile,
    });
  }

  console.log('Development seed completed successfully (including 5 demo profiles).');

  // Upsert the 5 fictional demo experiments non-destructively
  const demoExperiments = buildDemoExperimentsData();
  for (const exp of demoExperiments) {
    await prisma.demoExperiment.upsert({
      where: { slug: exp.slug },
      update: {
        demoBusinessSlug: exp.demoBusinessSlug,
        name: exp.name,
        objective: exp.objective,
        hypothesis: exp.hypothesis,
        primaryMetric: exp.primaryMetric,
        channel: exp.channel,
        experimentType: exp.experimentType,
        disclaimer: exp.disclaimer,
        dashboardJson: exp.dashboardJson,
      },
      create: exp,
    });
  }

  console.log('Seeded 5 fictional demo experiments.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
