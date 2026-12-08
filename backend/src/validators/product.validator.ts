import { ProductType } from '@prisma/client';
import { z } from 'zod';
import { currencySchema, monetaryAmountSchema } from './common';

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product/service name must be at least 2 characters').max(140),
  type: z.nativeEnum(ProductType).default(ProductType.PRODUCT),
  description: z.string().trim().max(1000).optional().nullable(),
  sellingPrice: monetaryAmountSchema,
  currency: currencySchema,
  basicCost: monetaryAmountSchema,
});

export const updateProductSchema = createProductSchema.partial();
