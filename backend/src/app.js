const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const publicRoutes = require('./routes/public');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const ingestRoutes = require('./routes/ingest');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false }));

  const corsOrigin = process.env.CORS_ORIGIN || '*';
  app.use(cors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map(s => s.trim()),
    credentials: false
  }));

  app.use(morgan('combined'));

  app.get('/health', (req, res) => res.json({ ok: true }));

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', ingestRoutes);

  // Static frontend (Vite build) served by the backend in production.
  // Build output must be copied to: backend/public/
  const staticDir = path.join(__dirname, '../public');
  const indexHtml = path.join(staticDir, 'index.html');

  if (fs.existsSync(indexHtml)) {
    app.use(express.static(staticDir));

    // SPA fallback: any non-API GET route returns index.html
    app.get(/^\/(?!api).*/, (req, res) => {
      res.sendFile(indexHtml);
    });
  }

  // API 404
  app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta nije pronađena' }));


  // error handler
  app.use((err, req, res, next) => {
    console.error('[backend] error', err);
    res.status(err.status || 500).json({ error: err.message || 'Greška na poslužitelju' });
  });

  return app;
}

module.exports = { createApp };
