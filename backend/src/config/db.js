const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const AppConfig = require('../models/AppConfig');

async function connectDb(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[backend] MongoDB connected');
}

/**
 * Creates the single app config doc on first boot.
 * Password-only auth: a single admin password stored as bcrypt hash.
 */
async function ensureAppConfig() {
  const existing = await AppConfig.findOne({ key: 'auth' }).lean();
  if (existing) return;

  const initial = process.env.INITIAL_ADMIN_PASSWORD;
  if (!initial) {
    console.warn('[backend] WARNING: INITIAL_ADMIN_PASSWORD not set. Using an insecure default.');
  }
  const password = initial || 'admin123';
  const passwordHash = await bcrypt.hash(password, 12);

  await AppConfig.create({
    key: 'auth',
    value: {
      passwordHash,
      passwordChangedAt: new Date()
    }
  });

  console.log('[backend] App config created. Initial admin password comes from INITIAL_ADMIN_PASSWORD.');
}

module.exports = { connectDb, ensureAppConfig };
