import { Router } from 'express';
import { getDemoProfileBySlug, listDemoProfiles } from '../services/demo.service';

export const demoRouter = Router();

demoRouter.get('/', async (_req, res, next) => {
  try {
    const profiles = await listDemoProfiles();
    res.status(200).json({ profiles });
  } catch (error) {
    next(error);
  }
});

demoRouter.get('/:slug', async (req, res, next) => {
  try {
    const profile = await getDemoProfileBySlug(String(req.params.slug));
    res.status(200).json({ profile });
  } catch (error) {
    next(error);
  }
});
