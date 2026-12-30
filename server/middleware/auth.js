const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { isAdminEmail, isProduction } = require('../config/env');

const COOKIE_NAME = 'kh_session';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  };
}

function getClearCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    path: '/',
  };
}

function signSessionToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: String(user.email).toLowerCase(),
    },
    process.env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: '7d',
    }
  );
}

function serializeUser(user) {
  const email = String(user.email || '').toLowerCase();
  return {
    _id: String(user._id),
    email,
    name: user.name,
    avatar: user.avatar || '',
    isAdmin: isAdminEmail(email),
  };
}

async function resolveUserFromCookie(req) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token || typeof token !== 'string') {
    return null;
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ['HS256'],
  });

  if (!decoded || !decoded.sub || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
    return null;
  }

  await connectDB();
  const user = await User.findById(decoded.sub)
    .select('email name avatar')
    .lean();

  if (!user) {
    return null;
  }

  return serializeUser(user);
}

async function requireAuth(req, res, next) {
  try {
    const user = await resolveUserFromCookie(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }
    req.user = user;
    return next();
  } catch (err) {
    if (
      err.name === 'JsonWebTokenError' ||
      err.name === 'TokenExpiredError' ||
      err.name === 'NotBeforeError'
    ) {
      res.clearCookie(COOKIE_NAME, getClearCookieOptions());
      return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
    }
    return next(err);
  }
}

function requireAdmin(req, res, next) {
  return requireAuth(req, res, (err) => {
    if (err) return next(err);
    // Re-check ADMIN_EMAILS dynamically on every admin request
    if (!req.user || !isAdminEmail(req.user.email)) {
      return res.status(403).json({ error: 'Forbidden: admin access required.' });
    }
    req.user.isAdmin = true;
    return next();
  });
}

async function attachOptionalUser(req, _res, next) {
  try {
    const user = await resolveUserFromCookie(req);
    if (user) {
      req.user = user;
    }
  } catch (_err) {
    // Ignore invalid/expired cookies for public read routes
  }
  return next();
}

module.exports = {
  COOKIE_NAME,
  getSessionCookieOptions,
  getClearCookieOptions,
  signSessionToken,
  serializeUser,
  requireAuth,
  requireAdmin,
  attachOptionalUser,
};
