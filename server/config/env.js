const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const REQUIRED_ENV_VARS = ['JWT_SECRET', 'GOOGLE_CLIENT_ID', 'ADMIN_EMAILS'];

function getAdminEmails() {
  return String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function isAdminEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getAdminEmails().includes(normalized);
}

function validateRequiredEnv() {
  const missing = REQUIRED_ENV_VARS.filter((name) => {
    const val = process.env[name];
    return typeof val !== 'string' || val.trim().length === 0;
  });

  if (missing.length === 0 && getAdminEmails().length === 0) {
    missing.push('ADMIN_EMAILS');
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Configure them in server/.env or your deployment environment.`
    );
  }
}

function isProduction() {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
}

function getAllowedOrigins() {
  const configured = String(process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (isProduction()) {
    return Array.from(new Set(configured));
  }

  return Array.from(
    new Set(['http://localhost:5175', 'http://localhost:5173', ...configured])
  );
}

module.exports = {
  REQUIRED_ENV_VARS,
  getAdminEmails,
  isAdminEmail,
  validateRequiredEnv,
  isProduction,
  getAllowedOrigins,
};
