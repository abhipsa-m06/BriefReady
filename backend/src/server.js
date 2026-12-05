import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  await connectDatabase();
  const app = createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[Server] BriefReady API running on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
