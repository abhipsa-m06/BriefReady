import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDatabase, getStorageStatus } from './config/db.js';
import { getActiveAiProvider } from './services/aiService.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const VERCEL_PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

function isOriginAllowed(origin, allowedOrigins) {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, '');
  return allowedOrigins.has(normalized) || VERCEL_PREVIEW_ORIGIN.test(normalized);
}

async function ensureDatabase(_req, _res, next) {
  try {
    await connectDatabase();
    next();
  } catch (err) {
    next(err);
  }
}

export function createApp() {
  const app = express();

  const allowedOrigins = new Set([
    ...env.clientUrls,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  const corsOptions = {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin, allowedOrigins)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'BriefReady API',
      health: '/api/health',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health', async (_req, res) => {
    let storageError = null;
    if (env.isVercel && getStorageStatus().readyState !== 1) {
      try {
        await connectDatabase();
      } catch (err) {
        storageError = err.message?.includes('MONGODB_URI')
          ? 'MissingMONGODBURI'
          : err.name || 'DatabaseConnectionError';
      }
    }

    res.set('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      service: 'BriefReady API',
      storage: {
        ...getStorageStatus(),
        ...(storageError ? { error: storageError } : {}),
      },
      ai: getActiveAiProvider(),
      modelConfigSource: process.env.GEMINI_MODEL?.trim() ? 'env' : 'default',
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || null,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', ensureDatabase, authRoutes);
  app.use('/api/projects', ensureDatabase, projectRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
