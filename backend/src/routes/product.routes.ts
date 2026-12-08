import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct,
} from '../services/product.service';
import { businessIdParamSchema, uuidParamSchema } from '../validators/common';
import {
  createProductSchema,
  updateProductSchema,
} from '../validators/product.validator';

export const businessProductRouter = Router({ mergeParams: true });
export const productRouter = Router();

businessProductRouter.use(requireAuth);
productRouter.use(requireAuth);

businessProductRouter.get(
  '/',
  validateParams(businessIdParamSchema),
  async (req, res, next) => {
    try {
      const products = await listProducts(req.user!.id, String(req.params.businessId));
      res.status(200).json({ products });
    } catch (error) {
      next(error);
    }
  },
);

businessProductRouter.post(
  '/',
  validateParams(businessIdParamSchema),
  validateBody(createProductSchema),
  async (req, res, next) => {
    try {
      const product = await createProduct(req.user!.id, String(req.params.businessId), req.body);
      res.status(201).json({ product });
    } catch (error) {
      next(error);
    }
  },
);

productRouter.get('/:id', validateParams(uuidParamSchema), async (req, res, next) => {
  try {
    const product = await getProductById(req.user!.id, String(req.params.id));
    res.status(200).json({ product });
  } catch (error) {
    next(error);
  }
});

productRouter.patch(
  '/:id',
  validateParams(uuidParamSchema),
  validateBody(updateProductSchema),
  async (req, res, next) => {
    try {
      const product = await updateProduct(req.user!.id, String(req.params.id), req.body);
      res.status(200).json({ product });
    } catch (error) {
      next(error);
    }
  },
);

productRouter.delete('/:id', validateParams(uuidParamSchema), async (req, res, next) => {
  try {
    await deleteProduct(req.user!.id, String(req.params.id));
    res.status(200).json({ message: 'Product or service deleted successfully' });
  } catch (error) {
    next(error);
  }
});
