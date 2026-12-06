import dotenv from 'dotenv';

dotenv.config();

const isVercel = Boolean(process.env.VERCEL);

function normalizeOrigin(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function parseClientUrls() {
  const candidates = [
    process.env.CLIENT_URL,
    process.env.CORS_ORIGINS,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
  ];

  const urls = candidates
    .flatMap((value) => String(value || '').split(','))
    .map(normalizeOrigin)
    .filter(Boolean);

  if (urls.length === 0) {
    urls.push('http://localhost:5173');
  }

  return [...new Set(urls)];
}

const clientUrls = parseClientUrls();

export const env = {
  isVercel,
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: clientUrls[0],
  clientUrls,
  mongodbUri:
    process.env.MONGODB_URI?.trim() ||
    (isVercel ? '' : 'mongodb://127.0.0.1:27017/briefready'),
  useInMemoryDbFallback: !isVercel && process.env.USE_IN_MEMORY_DB_FALLBACK === 'true',
  jwtSecret: process.env.JWT_SECRET || 'briefready-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  aiMode: (process.env.AI_MODE || 'auto').toLowerCase(),
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  groqApiKey: process.env.GROQ_API_KEY?.trim() || '',
  groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
};
