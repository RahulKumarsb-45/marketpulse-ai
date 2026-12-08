import { NotFoundError } from '../lib/errors';
import { prisma } from '../lib/prisma';

function serializeDemoProfile<
  T extends {
    sellingPrice: { toFixed(dp: number): string };
    variableCost: { toFixed(dp: number): string };
    marketingBudget: { toFixed(dp: number): string };
  },
>(profile: T) {
  return {
    ...profile,
    sellingPrice: profile.sellingPrice.toFixed(2),
    variableCost: profile.variableCost.toFixed(2),
    marketingBudget: profile.marketingBudget.toFixed(2),
  };
}

export async function listDemoProfiles() {
  const profiles = await prisma.demoBusinessProfile.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      shortDescription: true,
      exampleProduct: true,
      sellingPrice: true,
      variableCost: true,
      currency: true,
      marketingBudget: true,
      disclaimer: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return profiles.map(serializeDemoProfile);
}

export async function getDemoProfileBySlug(slug: string) {
  const profile = await prisma.demoBusinessProfile.findUnique({
    where: { slug },
  });

  if (!profile) {
    throw new NotFoundError('Demo business profile not found');
  }

  return serializeDemoProfile(profile);
}
