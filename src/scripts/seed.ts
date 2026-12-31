import dns from 'dns';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env, isMongoPlaceholder } from '../config/env';
import { AdminUser } from '../models/AdminUser';
import { Product } from '../models/Product';
import { SiteSettings } from '../models/SiteSettings';
import { defaultProductData, defaultSettingsData } from '../data/defaultContent';

async function seed(): Promise<void> {
  if (isMongoPlaceholder) {
    console.error(
      'Cannot seed: MONGODB_URI is missing or still contains <DB_PASSWORD>. Update BACKEND/.env first.'
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      dbName: 'product_website',
      serverSelectionTimeoutMS: 10000,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (
      env.MONGODB_URI.startsWith('mongodb+srv://') &&
      /querySrv\s+(ECONNREFUSED|ETIMEOUT|ESERVFAIL)/i.test(msg)
    ) {
      console.warn('[SEED] Local DNS refused SRV lookup; retrying via 8.8.8.8 / 1.1.1.1...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(env.MONGODB_URI, {
        dbName: 'product_website',
        serverSelectionTimeoutMS: 10000,
      });
    } else {
      throw err;
    }
  }
  console.log('[SEED] Connected to MongoDB Atlas (product_website)');

  const existingProduct = await Product.findOne();
  if (!existingProduct) {
    await Product.create(defaultProductData);
    console.log('[SEED] Created initial placeholder Product document');
  } else {
    console.log('[SEED] Product document already exists — skipped');
  }

  const existingSettings = await SiteSettings.findOne({ key: 'default' });
  if (!existingSettings) {
    await SiteSettings.create(defaultSettingsData);
    console.log('[SEED] Created initial SiteSettings document');
  } else {
    console.log('[SEED] SiteSettings document already exists — skipped');
  }

  const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = env.ADMIN_PASSWORD?.trim();

  if (
    !adminEmail ||
    !adminPassword ||
    adminPassword.includes('<SECURE_PASSWORD>') ||
    adminPassword.length < 8
  ) {
    console.warn(
      '[SEED] Skipping admin user creation: set a real ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in BACKEND/.env and re-run `npm run seed`.'
    );
  } else {
    const existingAdmin = await AdminUser.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await AdminUser.create({
        email: adminEmail,
        passwordHash,
        name: 'Administrator',
        role: 'admin',
      });
      console.log(`[SEED] Created admin account for ${adminEmail}`);
    } else {
      console.log(`[SEED] Admin account (${adminEmail}) already exists — skipped`);
    }
  }

  await mongoose.disconnect();
  console.log('[SEED] Done.');
}

seed().catch(async (err) => {
  console.error('[SEED] Failed:', err instanceof Error ? err.message : err);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
