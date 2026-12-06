import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';

async function start() {
  await connectDatabase();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[Server] BriefReady API running on http://localhost:${env.port}`);
  });
}

if (!env.isVercel) {
  start().catch((err) => {
    console.error('[Server] Fatal startup error:', err);
    process.exit(1);
  });
}

export default app;
