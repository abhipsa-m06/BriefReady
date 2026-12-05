import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';
dns.setServers(['8.8.8.8', '1.1.1.1']);


let memoryServer = null;
let activeStorageMode = 'disconnected';

export function getStorageStatus() {
  return {
    mode: activeStorageMode,
    readyState: mongoose.connection.readyState,
  };
}

export async function connectDatabase(customUri) {
  const uri = customUri || env.mongodbUri;

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: env.useInMemoryDbFallback ? 1500 : 4000,
    });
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
      activeStorageMode = 'mongodb-memory-server';
      console.log('[DB] Connected to local in-memory MongoDB instance');
      return activeStorageMode;
    }

    throw err;
  }
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  activeStorageMode = 'disconnected';
}
