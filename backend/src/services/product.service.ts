import { ProductType } from '@prisma/client';
import { NotFoundError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { recordAuditLog } from './audit.service';
import { assertWorkspaceMembership } from './workspace.service';

function serializeProduct<
  T extends { sellingPrice: { toFixed(dp: number): string }; basicCost: { toFixed(dp: number): string } },
>(product: T) {
  return {
    ...product,
    sellingPrice: product.sellingPrice.toFixed(2),
    basicCost: product.basicCost.toFixed(2),
  };
}

export async function listProducts(userId: string, businessId: string) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { id: true, workspaceId: true },
  });

  if (!business) {
    throw new NotFoundError('Business not found');
  }

  await assertWorkspaceMembership(userId, business.workspaceId);

  const products = await prisma.product.findMany({
    where: { businessId },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return products.map(serializeProduct);
}

export async function createProduct(
  userId: string,
  businessId: string,
  input: {
    name: string;
    type: ProductType;
    description?: string | null;
    sellingPrice: string;
    currency: string;
    basicCost: string;
  },
) {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { id: true, workspaceId: true },
  });

  if (!business) {
    throw new NotFoundError('Business not found');
  }

  await assertWorkspaceMembership(userId, business.workspaceId);

  const product = await prisma.product.create({
    data: {
      businessId,
      name: input.name,
      type: input.type,
      description: input.description ?? null,
      sellingPrice: input.sellingPrice,
      currency: input.currency,
      basicCost: input.basicCost,
    },
  });

  await recordAuditLog({
    actorId: userId,
    workspaceId: business.workspaceId,
    action: 'PRODUCT_CREATED',
    targetType: 'Product',
    targetId: product.id,
    metadata: { name: product.name, type: product.type, businessId },
  });

  return serializeProduct(product);
}

export async function getProductById(userId: string, productId: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      business: { select: { id: true, name: true, workspaceId: true } },
    },
  });

  if (!product) {
    throw new NotFoundError('Product or service not found');
  }

  await assertWorkspaceMembership(userId, product.business.workspaceId);

  return serializeProduct(product);
}

export async function updateProduct(
  userId: string,
  productId: string,
  input: {
    name?: string;
    type?: ProductType;
    description?: string | null;
    sellingPrice?: string;
    currency?: string;
    basicCost?: string;
  },
) {
  const existing = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      business: { select: { workspaceId: true } },
    },
  });

  if (!existing) {
    throw new NotFoundError('Product or service not found');
  }

  await assertWorkspaceMembership(userId, existing.business.workspaceId);

  const updated = await prisma.product.update({
    where: { id: productId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.sellingPrice !== undefined ? { sellingPrice: input.sellingPrice } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.basicCost !== undefined ? { basicCost: input.basicCost } : {}),
    },
  });

  await recordAuditLog({
    actorId: userId,
    workspaceId: existing.business.workspaceId,
    action: 'PRODUCT_UPDATED',
    targetType: 'Product',
    targetId: updated.id,
    metadata: { name: updated.name },
  });

  return serializeProduct(updated);
}

export async function deleteProduct(userId: string, productId: string) {
  const existing = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      business: { select: { workspaceId: true } },
    },
  });

  if (!existing) {
    throw new NotFoundError('Product or service not found');
  }

  await assertWorkspaceMembership(userId, existing.business.workspaceId);

  await prisma.product.delete({
    where: { id: productId },
  });

  await recordAuditLog({
    actorId: userId,
    workspaceId: existing.business.workspaceId,
    action: 'PRODUCT_DELETED',
    targetType: 'Product',
    targetId: existing.id,
    metadata: { name: existing.name },
  });
}
