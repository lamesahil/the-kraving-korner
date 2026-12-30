const express = require('express');
const multer = require('multer');
const { rateLimit } = require('express-rate-limit');
const { requireAdmin } = require('../middleware/auth');
const { uploadBufferToCloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const router = express.Router();

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4MB cap (stays under Vercel Hobby 4.5MB body limit)

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many uploads. Please wait a few minutes and try again.' },
});

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Magic-byte signature inspection (does not trust client Content-Type header alone)
function detectImageTypeByMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: bytes 0..3 = "RIFF" and bytes 8..11 = "WEBP"
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'image/webp';
  }

  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, or WebP images are allowed.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

// GET /api/upload/status (requireAdmin)
router.get('/status', requireAdmin, (_req, res) => {
  return res.json({ configured: isCloudinaryConfigured(), maxSizeMB: 4 });
});

// POST /api/upload (requireAdmin + dedicated rate limiter + magic-byte validation)
router.post('/', requireAdmin, uploadLimiter, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'No image file provided.' });
    }

    const detectedType = detectImageTypeByMagicBytes(req.file.buffer);
    if (!detectedType) {
      return res.status(400).json({
        error: 'Invalid image file signature. Only authentic JPEG, PNG, or WebP files are accepted.',
      });
    }

    const folder =
      req.body && req.body.folder === 'ingredients'
        ? 'kitchen-hub/ingredients'
        : 'kitchen-hub/dishes';

    const result = await uploadBufferToCloudinary(req.file.buffer, folder);
    return res.status(201).json({
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      detectedType,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[The Kraving Korner Upload Error]', err.statusCode || 502, err.message);
    }
    return next(err);
  }
});

module.exports = router;
module.exports.detectImageTypeByMagicBytes = detectImageTypeByMagicBytes;
