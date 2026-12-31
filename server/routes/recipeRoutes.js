const express = require('express');
const mongoose = require('mongoose');
const { rateLimit } = require('express-rate-limit');
const connectDB = require('../config/db');
const Recipe = require('../models/Recipe');
const Comment = require('../models/Comment');
const { CUISINES, RECIPE_STATUSES, slugifyTitle } = require('../models/Recipe');
const { destroyCloudinaryAssets } = require('../config/cloudinary');
const {
  createRecipeSchema,
  updateRecipeSchema,
  commentInputSchema,
  formatZodError,
} = require('../validation/schemas');
const {
  requireAuth,
  requireAdmin,
  attachOptionalUser,
} = require('../middleware/auth');

const router = express.Router();

const commentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many comments posted. Please wait a few minutes before commenting again.' },
});

async function ensureDB(_req, _res, next) {
  try {
    await connectDB();
    return next();
  } catch (err) {
    return next(err);
  }
}

async function ensureUniqueSlug(baseTitle, excludeId = null) {
  const base = slugifyTitle(baseTitle);
  let candidate = base;
  let counter = 2;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const existing = await Recipe.findOne(query).select('_id').lean();
    if (!existing) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertValidObjectId(id, label = 'ID') {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error(`Invalid ${label}.`);
    err.statusCode = 400;
    throw err;
  }
}

function ensureStringParam(value, name) {
  if (value === undefined) return '';
  if (typeof value !== 'string') {
    const err = new Error(`Invalid query parameter: ${name}.`);
    err.statusCode = 400;
    throw err;
  }
  return value;
}

function parsePositiveInt(raw, fallback, min, max) {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function collectRecipePublicIds(recipeDoc) {
  const ids = [];
  if (recipeDoc.mainImagePublicId) {
    ids.push(recipeDoc.mainImagePublicId);
  }
  if (Array.isArray(recipeDoc.ingredients)) {
    recipeDoc.ingredients.forEach((ing) => {
      if (ing && ing.imagePublicId) {
        ids.push(ing.imagePublicId);
      }
    });
  }
  return ids;
}

function serializeRecipe(recipeDoc, currentUser = null) {
  const likesArr = Array.isArray(recipeDoc.likes) ? recipeDoc.likes : [];
  const likeCount = likesArr.length;
  const likedByMe = currentUser
    ? likesArr.some((uid) => String(uid) === String(currentUser._id))
    : false;
  const ingredientCount =
    typeof recipeDoc.ingredientCount === 'number'
      ? recipeDoc.ingredientCount
      : Array.isArray(recipeDoc.ingredients)
        ? recipeDoc.ingredients.length
        : 0;

  // Never expose raw list of user ObjectIds publicly
  const { likes: _omitLikes, ...safeRecipe } = recipeDoc;
  return {
    ...safeRecipe,
    status: recipeDoc.status || 'published',
    ingredientCount,
    likeCount,
    likedByMe,
  };
}

function serializeComment(commentDoc, currentUser = null) {
  const author =
    commentDoc.userId && typeof commentDoc.userId === 'object'
      ? commentDoc.userId
      : null;
  const authorId = author ? String(author._id) : String(commentDoc.userId);
  const canDelete = Boolean(
    currentUser && (String(currentUser._id) === authorId || currentUser.isAdmin === true)
  );

  return {
    _id: String(commentDoc._id),
    recipeId: String(commentDoc.recipeId),
    text: commentDoc.text,
    createdAt: commentDoc.createdAt,
    author: {
      _id: authorId,
      name: author ? author.name : 'Deleted User',
      avatar: author ? author.avatar || '' : '',
    },
    canDelete,
  };
}

// GET /api/recipes (public; returns published-only unless admin sets includeDrafts=true)
router.get('/', ensureDB, attachOptionalUser, async (req, res, next) => {
  try {
    const cuisine = ensureStringParam(req.query.cuisine, 'cuisine');
    const fiveIngredients = ensureStringParam(req.query.fiveIngredients, 'fiveIngredients');
    const noOnionGarlic = ensureStringParam(req.query.noOnionGarlic, 'noOnionGarlic');
    const featured = ensureStringParam(req.query.featured, 'featured');
    const search = ensureStringParam(req.query.search, 'search');
    const includeDrafts = ensureStringParam(req.query.includeDrafts, 'includeDrafts');
    const statusParam = ensureStringParam(req.query.status, 'status');
    const pageParam = ensureStringParam(req.query.page, 'page');
    const limitParam = ensureStringParam(req.query.limit, 'limit');

    const page = parsePositiveInt(pageParam, 1, 1, 10000);
    const limit = parsePositiveInt(limitParam, 9, 1, 50);
    const skip = (page - 1) * limit;

    const filter = {};
    const isAdmin = Boolean(req.user && req.user.isAdmin === true);

    if (isAdmin && includeDrafts === 'true') {
      if (statusParam && RECIPE_STATUSES.includes(statusParam)) {
        filter.status = statusParam;
      }
    } else if (isAdmin && statusParam && RECIPE_STATUSES.includes(statusParam)) {
      filter.status = statusParam;
    } else {
      // Strictly published-only for public & non-admin requests
      filter.status = 'published';
    }

    if (cuisine && cuisine !== 'All') {
      if (!CUISINES.includes(cuisine)) {
        return res.status(400).json({ error: `Invalid cuisine filter: ${cuisine}` });
      }
      filter.cuisine = cuisine;
    }

    if (noOnionGarlic === 'true') {
      filter.withoutOnionGarlic = true;
    }

    if (fiveIngredients === 'true') {
      filter.ingredientCount = { $lte: 5 };
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (search.trim()) {
      const sanitized = search.trim().slice(0, 100);
      const regex = new RegExp(escapeRegex(sanitized), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { cuisine: regex },
        { 'ingredients.name': regex },
        { instructions: regex },
        { 'stepStages.title': regex },
      ];
    }

    const [docs, total] = await Promise.all([
      Recipe.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Recipe.countDocuments(filter),
    ]);

    const items = docs.map((doc) => serializeRecipe(doc, req.user));
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const hasMore = page * limit < total;

    return res.json({
      items,
      total,
      page,
      limit,
      totalPages,
      hasMore,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/recipes/:id/like (requireAuth — atomic toggle with $addToSet / $pull)
router.post('/:id/like', requireAuth, ensureDB, async (req, res, next) => {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'recipe ID');

    const userId = new mongoose.Types.ObjectId(req.user._id);
    const visibilityFilter = req.user.isAdmin
      ? { _id: id }
      : { _id: id, status: 'published' };

    // Attempt atomic unlike first
    let updated = await Recipe.findOneAndUpdate(
      { ...visibilityFilter, likes: userId },
      { $pull: { likes: userId } },
      { new: true, select: 'likes' }
    ).lean();

    let liked = false;

    if (!updated) {
      // Attempt atomic like (idempotent via $addToSet)
      updated = await Recipe.findOneAndUpdate(
        visibilityFilter,
        { $addToSet: { likes: userId } },
        { new: true, select: 'likes' }
      ).lean();

      if (!updated) {
        return res.status(404).json({ error: 'Recipe not found.' });
      }
      liked = true;
    }

    return res.json({
      liked,
      likeCount: Array.isArray(updated.likes) ? updated.likes.length : 0,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/recipes/:id/comments (public for published recipes; admin can read draft comments)
router.get('/:id/comments', ensureDB, attachOptionalUser, async (req, res, next) => {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'recipe ID');

    const isAdmin = Boolean(req.user && req.user.isAdmin === true);
    const exists = await Recipe.exists(isAdmin ? { _id: id } : { _id: id, status: 'published' });
    if (!exists) {
      return res.status(404).json({ error: 'Recipe not found.' });
    }

    const docs = await Comment.find({ recipeId: id })
      .sort({ createdAt: -1 })
      .limit(200)
      .populate({ path: 'userId', select: 'name avatar' })
      .lean();

    const comments = docs.map((doc) => serializeComment(doc, req.user));
    return res.json({ comments, total: comments.length });
  } catch (err) {
    return next(err);
  }
});

// POST /api/recipes/:id/comments (requireAuth, rate-limited, Zod validated)
router.post('/:id/comments', requireAuth, commentLimiter, ensureDB, async (req, res, next) => {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'recipe ID');

    const parsed = commentInputSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const exists = await Recipe.exists(
      req.user.isAdmin ? { _id: id } : { _id: id, status: 'published' }
    );
    if (!exists) {
      return res.status(404).json({ error: 'Recipe not found.' });
    }

    const comment = await Comment.create({
      recipeId: id,
      userId: req.user._id,
      text: parsed.data.text,
    });

    const responseComment = serializeComment(
      {
        _id: comment._id,
        recipeId: comment.recipeId,
        text: comment.text,
        createdAt: comment.createdAt,
        userId: {
          _id: req.user._id,
          name: req.user.name,
          avatar: req.user.avatar,
        },
      },
      req.user
    );

    return res.status(201).json({ comment: responseComment });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

// GET /api/recipes/:idOrSlug (public for published recipes; admin can inspect drafts)
router.get('/:idOrSlug', ensureDB, attachOptionalUser, async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    if (typeof idOrSlug !== 'string' || !idOrSlug.trim()) {
      return res.status(400).json({ error: 'Invalid recipe identifier.' });
    }

    const isAdmin = Boolean(req.user && req.user.isAdmin === true);
    const statusClause = isAdmin ? {} : { status: 'published' };

    let recipeDoc = null;
    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
      recipeDoc = await Recipe.findOne({ _id: idOrSlug, ...statusClause }).lean();
    }

    if (!recipeDoc) {
      recipeDoc = await Recipe.findOne({
        slug: idOrSlug.trim().toLowerCase(),
        ...statusClause,
      }).lean();
    }

    if (!recipeDoc) {
      return res.status(404).json({ error: 'Recipe not found.' });
    }

    return res.json({ recipe: serializeRecipe(recipeDoc, req.user) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/recipes (requireAdmin, Zod validated)
router.post('/', requireAdmin, ensureDB, async (req, res, next) => {
  try {
    const parsed = createRecipeSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const data = parsed.data;
    const slug = await ensureUniqueSlug(data.slug || data.title);

    const hasStages = Array.isArray(data.stepStages) && data.stepStages.length > 0;
    const normalizedStepStages = hasStages ? data.stepStages : [];
    const normalizedInstructions = hasStages
      ? normalizedStepStages.flatMap((stage) => stage.steps)
      : data.instructions;

    const recipe = new Recipe({
      title: data.title,
      slug,
      description: data.description,
      cuisine: data.cuisine,
      status: data.status,
      prepTime: data.prepTime || '',
      servings: data.servings || '2 servings',
      servingLabel: data.servingLabel || '',
      withoutOnionGarlic: data.withoutOnionGarlic,
      featured: data.featured,
      mainImage: data.mainImage || '',
      mainImagePublicId: data.mainImagePublicId || '',
      ingredients: data.ingredients,
      instructions: normalizedInstructions,
      stepStages: normalizedStepStages,
    });

    await recipe.save();
    return res.status(201).json({ recipe: serializeRecipe(recipe.toObject(), req.user) });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

// Shared handler for PUT and PATCH /api/recipes/:id (requireAdmin, Zod validated + Cloudinary orphan cleanup)
async function updateRecipeHandler(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'recipe ID');

    const parsed = updateRecipeSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const recipe = await Recipe.findById(id);
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found.' });
    }

    const oldPublicIds = collectRecipePublicIds(recipe);
    const data = parsed.data;

    if (data.title !== undefined) {
      recipe.title = data.title;
      recipe.slug = await ensureUniqueSlug(data.slug || data.title, recipe._id);
    }
    if (data.description !== undefined) recipe.description = data.description;
    if (data.cuisine !== undefined) recipe.cuisine = data.cuisine;
    if (data.status !== undefined) recipe.status = data.status;
    if (data.prepTime !== undefined) recipe.prepTime = data.prepTime;
    if (data.servings !== undefined) recipe.servings = data.servings || '2 servings';
    if (data.servingLabel !== undefined) recipe.servingLabel = data.servingLabel || '';
    if (data.withoutOnionGarlic !== undefined) {
      recipe.withoutOnionGarlic = data.withoutOnionGarlic;
    }
    if (data.featured !== undefined) recipe.featured = data.featured;

    if (data.mainImage !== undefined) {
      const mainImageChanged = data.mainImage !== recipe.mainImage;
      recipe.mainImage = data.mainImage;
      if (data.mainImagePublicId !== undefined) {
        recipe.mainImagePublicId = data.mainImagePublicId;
      } else if (mainImageChanged) {
        // External URL pasted without a new Cloudinary publicId -> clear stale publicId
        recipe.mainImagePublicId = '';
      }
    } else if (data.mainImagePublicId !== undefined) {
      recipe.mainImagePublicId = data.mainImagePublicId;
    }

    if (data.ingredients !== undefined) {
      recipe.ingredients = data.ingredients;
    }
    if (data.stepStages !== undefined) {
      if (data.stepStages.length > 0) {
        recipe.stepStages = data.stepStages;
        recipe.instructions = data.stepStages.flatMap((stage) => stage.steps);
      } else {
        recipe.stepStages = [];
        if (data.instructions !== undefined) {
          recipe.instructions = data.instructions;
        }
      }
    } else if (data.instructions !== undefined) {
      // Passing flat instructions without stepStages switches recipe back to simple list mode
      recipe.instructions = data.instructions;
      recipe.stepStages = [];
    }

    await recipe.save();

    // Destroy any old Cloudinary public_ids no longer referenced by this recipe
    const newPublicIdSet = new Set(collectRecipePublicIds(recipe));
    const orphanedIds = oldPublicIds.filter((pid) => !newPublicIdSet.has(pid));
    if (orphanedIds.length > 0) {
      await destroyCloudinaryAssets(orphanedIds);
    }

    return res.json({ recipe: serializeRecipe(recipe.toObject(), req.user) });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
}

router.put('/:id', requireAdmin, ensureDB, updateRecipeHandler);
router.patch('/:id', requireAdmin, ensureDB, updateRecipeHandler);

// DELETE /api/recipes/:id (requireAdmin + Cloudinary orphan cleanup)
router.delete('/:id', requireAdmin, ensureDB, async (req, res, next) => {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'recipe ID');

    const deleted = await Recipe.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({ error: 'Recipe not found.' });
    }

    await Promise.all([
      Comment.deleteMany({ recipeId: id }),
      destroyCloudinaryAssets(collectRecipePublicIds(deleted)),
    ]);

    return res.json({ message: 'Recipe deleted.', id: String(deleted._id) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
