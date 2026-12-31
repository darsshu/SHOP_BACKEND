import dns from 'dns';
import mongoose from 'mongoose';
import { env, isMongoPlaceholder } from './env';

let connectionState: 'disconnected' | 'connecting' | 'connected' = 'disconnected';

async function attemptMongooseConnect(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    dbName: 'product_website',
    serverSelectionTimeoutMS: 10000,
  });
}

export async function connectDatabase(): Promise<boolean> {
  if (isMongoPlaceholder) {
    console.warn(
      '[DB] MONGODB_URI is missing or still contains <DB_PASSWORD>. Set your real MongoDB Atlas password in BACKEND/.env to enable database persistence.'
    );
    connectionState = 'disconnected';
    return false;
  }

  try {
    connectionState = 'connecting';
    await attemptMongooseConnect(env.MONGODB_URI);
  } catch (firstErr) {
    const firstMsg = firstErr instanceof Error ? firstErr.message : '';
    const isSrvRefused =
      env.MONGODB_URI.startsWith('mongodb+srv://') &&
      /querySrv\s+(ECONNREFUSED|ETIMEOUT|ESERVFAIL)/i.test(firstMsg);

    if (!isSrvRefused) {
      connectionState = 'disconnected';
      console.error(`[DB] Failed to connect to MongoDB Atlas: ${firstMsg}`);
      return false;
    }

    // Some local ISP/router DNS servers block SRV lookups required by mongodb+srv://
    console.warn('[DB] Local DNS refused SRV lookup; retrying via 8.8.8.8 / 1.1.1.1...');
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await attemptMongooseConnect(env.MONGODB_URI);
    } catch (retryErr) {
      connectionState = 'disconnected';
      const retryMsg = retryErr instanceof Error ? retryErr.message : 'Unknown connection error';
      console.error(`[DB] Failed to connect to MongoDB Atlas: ${retryMsg}`);
      return false;
    }
  }

  connectionState = 'connected';
  console.log('[DB] Connected to MongoDB Atlas (database: product_website)');

  mongoose.connection.on('disconnected', () => {
    connectionState = 'disconnected';
    console.warn('[DB] MongoDB disconnected');
  });

  mongoose.connection.on('reconnected', () => {
    connectionState = 'connected';
    console.log('[DB] MongoDB reconnected');
  });

  return true;
}

export function getDatabaseStatus(): 'connected' | 'connecting' | 'disconnected' {
  if (mongoose.connection.readyState === 1) return 'connected';
  if (mongoose.connection.readyState === 2) return 'connecting';
  return connectionState === 'connected' ? 'disconnected' : connectionState;
}
