const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const { validateRequiredEnv, getAllowedOrigins } = require('./config/env');
const { isDbUnavailableError } = require('./config/db');

// Fail fast if JWT_SECRET, GOOGLE_CLIENT_ID, or ADMIN_EMAILS are missing
validateRequiredEnv();

const authRoutes = require('./routes/authRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const commentRoutes = require('./routes/commentRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

const app = express();

// Trust first proxy (Vercel / reverse proxies) so rate limiting uses real client IP
app.set('trust proxy', 1);

// Security headers (COOP & CSP allow Google Sign-In script, iframe, and popup communication)
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'script-src': ["'self'", 'https://accounts.google.com'],
        'frame-src': ["'self'", 'https://accounts.google.com'],
        'connect-src': ["'self'", 'https://accounts.google.com', 'https://oauth2.googleapis.com'],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com'],
        'img-src': ["'self'", 'https:', 'data:', 'blob:'],
      },
    },
  })
);

const allowedOrigins = getAllowedOrigins();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / non-browser requests with no Origin header
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// GET /api/health (public)
app.get('/api/health', (_req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    ok: true,
    service: 'the-kraving-korner-api',
    database: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/comments', commentRoutes);

app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// Centralized error handler
app.use((err, req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON request body.' });
  }
  if (err && err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path || 'ID'}.` });
  }
  if (err && err.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image exceeds the maximum allowed size of 4 MB. Please compress or resize the image and try again.'
        : err.message;
    return res.status(400).json({ error: msg });
  }
  if (isDbUnavailableError(err)) {
    console.error(
      `[The Kraving Korner API Error] ${req.method} ${req.originalUrl} -> 503 ${err.name}: ${err.message}`
    );
    return res.status(503).json({
      error:
        'Database not connected. Verify your MongoDB Atlas Network Access / IP whitelist.',
    });
  }

  const status = err.statusCode || err.status || 500;
  const exposeMessage = status < 500 || status === 503 || err.expose === true;
  const message = exposeMessage
    ? err.message || 'Request failed.'
    : 'Internal server error.';

  if (status >= 500) {
    console.error(
      `[The Kraving Korner API Error] ${req.method} ${req.originalUrl} -> ${status} ${err.name || 'Error'}: ${err.message}`
    );
    if (process.env.NODE_ENV !== 'production' && err.stack) {
      console.error(err.stack);
    }
  }
  return res.status(status).json({ error: message });
});

module.exports = app;
