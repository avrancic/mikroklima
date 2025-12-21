require('dotenv').config();
const { createApp } = require('./app');
const { connectDb, ensureAppConfig } = require('./config/db');

async function start() {
  const app = createApp();

  await connectDb(process.env.MONGODB_URI);
  await ensureAppConfig();

  const port = process.env.PORT || 4000;
  app.listen(port, () => {
    console.log(`[backend] listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('[backend] failed to start', err);
  process.exit(1);
});
