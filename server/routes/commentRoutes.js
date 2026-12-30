const express = require('express');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Comment = require('../models/Comment');
const { isAdminEmail } = require('../config/env');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// DELETE /api/comments/:commentId (requireAuth: comment author OR admin)
router.delete('/:commentId', requireAuth, async (req, res, next) => {
  try {
    const { commentId } = req.params;
    if (typeof commentId !== 'string' || !mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ error: 'Invalid comment ID.' });
    }

    await connectDB();
    const comment = await Comment.findById(commentId).lean();
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    const isOwner = String(comment.userId) === String(req.user._id);
    const isAdmin = isAdminEmail(req.user.email);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Forbidden: you can only delete your own comments.' });
    }

    await Comment.findByIdAndDelete(commentId);
    return res.json({ message: 'Comment deleted.', id: String(comment._id) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
