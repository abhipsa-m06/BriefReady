import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

// Preserve local Windows DNS override for Atlas SRV resolution without altering Vercel's resolver
if (!env.isVercel) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const globalCache = globalThis.__briefreadyMongooseCache || {
  conn: null,
  promise: null,
};
globalThis.__briefreadyMongooseCache = globalCache;

let memoryServer = null;
let activeStorageMode = 'disconnected';

export function getStorageStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    mode:
      readyState === 1 && activeStorageMode === 'disconnected'
        ? 'mongodb'
        : readyState === 1
          ? activeStorageMode
          : 'disconnected',
    readyState,
  };
}

export async function connectDatabase(customUri) {
  if (!customUri && mongoose.connection.readyState === 1) {
    if (activeStorageMode === 'disconnected') {
      activeStorageMode = 'mongodb';
    }
    return activeStorageMode;
  }

  if (!customUri && globalCache.promise) {
    return globalCache.promise;
  }

  const uri = customUri || env.mongodbUri;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  const connectPromise = (async () => {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: env.useInMemoryDbFallback ? 1500 : 10000,
        maxPoolSize: 10,
      });
      globalCache.conn = mongoose.connection;
      activeStorageMode = 'mongodb';
      console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
      return activeStorageMode;
    } catch (err) {
      if (!env.useInMemoryDbFallback && !customUri) {
        console.error('[DB] Failed to connect to MongoDB:', err.message);
        throw err;
      }

      if (env.useInMemoryDbFallback) {
        console.warn(
          `[DB] Primary MongoDB unavailable (${err.message}). Starting mongodb-memory-server fallback for local dev...`
        );
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const memUri = memoryServer.getUri();
        await mongoose.connect(memUri);
        globalCache.conn = mongoose.connection;
        activeStorageMode = 'mongodb-memory-server';
        console.log('[DB] Connected to local in-memory MongoDB instance');
        return activeStorageMode;
      }

      throw err;
    }
  })();

  if (!customUri) {
    globalCache.promise = connectPromise;
  }

  try {
    return await connectPromise;
  } catch (err) {
    if (!customUri) {
      globalCache.promise = null;
      globalCache.conn = null;
    }
    throw err;
  }
}

export async function disconnectDatabase() {
  globalCache.conn = null;
  globalCache.promise = null;
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  activeStorageMode = 'disconnected';
}
