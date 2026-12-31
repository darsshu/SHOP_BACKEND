import { Router } from 'express';
import { Product } from '../models/Product';
import { SiteSettings } from '../models/SiteSettings';
import { getDatabaseStatus } from '../config/db';
import { defaultProductData, defaultSettingsData } from '../data/defaultContent';

const router = Router();

async function loadPublicPayload() {
  if (getDatabaseStatus() !== 'connected') {
    return {
      product: { _id: null, ...defaultProductData },
      settings: defaultSettingsData,
      source: 'fallback-unconnected',
    };
  }

  const [product, settings] = await Promise.all([
    Product.findOne({ isPublished: true }).lean(),
    SiteSettings.findOne({ key: 'default' }).lean(),
  ]);

  return {
    product: product || null,
    settings: settings || defaultSettingsData,
    source: 'mongodb',
  };
}

router.get('/site', async (_req, res, next) => {
  try {
    const data = await loadPublicPayload();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.get('/product', async (_req, res, next) => {
  try {
    if (getDatabaseStatus() !== 'connected') {
      res.json({
        success: true,
        data: { _id: null, ...defaultProductData },
        source: 'fallback-unconnected',
      });
      return;
    }
    const product = await Product.findOne({ isPublished: true }).lean();
    res.json({ success: true, data: product || null, source: 'mongodb' });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    if (getDatabaseStatus() !== 'connected') {
      res.json({ success: true, data: defaultSettingsData, source: 'fallback-unconnected' });
      return;
    }
    const settings = await SiteSettings.findOne({ key: 'default' }).lean();
    res.json({ success: true, data: settings || defaultSettingsData, source: 'mongodb' });
  } catch (err) {
    next(err);
  }
});

export default router;
