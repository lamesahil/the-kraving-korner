const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { OAuth2Client } = require('google-auth-library');
const connectDB = require('../config/db');
const User = require('../models/User');
const {
  COOKIE_NAME,
  getSessionCookieOptions,
  getClearCookieOptions,
  signSessionToken,
  serializeUser,
  requireAuth,
} = require('../middleware/auth');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' },
});

function sanitizeHttpUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch (_err) {
    // Invalid URL
  }
  return '';
}

function getOAuthClient() {
  return new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
}

// POST /api/auth/google (public, rate-limited)
router.post('/google', authLimiter, async (req, res, next) => {
  try {
    const credential = req.body && req.body.credential;
    if (typeof credential !== 'string' || !credential.trim()) {
      return res.status(400).json({ error: 'Google ID token credential is required.' });
    }

    let ticket;
    try {
      const client = getOAuthClient();
      ticket = await client.verifyIdToken({
        idToken: credential.trim(),
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[The Kitchen Korner Auth] Google ID token verification failed:', err.message);
      }
      return res.status(401).json({ error: 'Invalid or expired Google credential.' });
    }

    const payload = ticket && ticket.getPayload();
    if (!payload || payload.email_verified !== true) {
      return res.status(401).json({ error: 'Google account email must be verified.' });
    }

    if (!payload.sub || !payload.email) {
      return res.status(401).json({ error: 'Google token is missing required identity claims.' });
    }

    const googleId = String(payload.sub).trim();
    const email = String(payload.email).trim().toLowerCase();
    const rawName =
      typeof payload.name === 'string' && payload.name.trim()
        ? payload.name.trim()
        : email.split('@')[0];
    const name = rawName.slice(0, 120);
    const avatar = sanitizeHttpUrl(payload.picture || '');

    await connectDB();

    let user;
    try {
      user = await User.findOneAndUpdate(
        { googleId },
        {
          $set: { email, name, avatar },
          $setOnInsert: { googleId },
        },
        { upsert: true, new: true, runValidators: true }
      ).lean();
    } catch (dbErr) {
      if (dbErr && dbErr.code === 11000) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      throw dbErr;
    }

    const token = signSessionToken(user);
    res.cookie(COOKIE_NAME, token, getSessionCookieOptions());

    // isAdmin is computed strictly on the server from ADMIN_EMAILS
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me (requireAuth)
router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

// POST /api/auth/logout (public)
router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, getClearCookieOptions());
  return res.json({ ok: true, message: 'Signed out.' });
});

module.exports = router;
