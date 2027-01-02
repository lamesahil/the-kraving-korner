import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { OAuth2Client } from 'google-auth-library';
import { v2 as cloudinary } from 'cloudinary';

let app;
let User;
let Recipe;
let Comment;
let COOKIE_NAME;
let signSessionToken;
let adminCookie;
let readerCookie;
let secondReaderCookie;
let originalAdminEmails;

// Isolated in-memory stores (NEVER touches live MongoDB Atlas)
const userStore = new Map();
const recipeStore = new Map();
const commentStore = new Map();

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or') {
      if (!cond.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }

    if (key === 'ingredients.name' && cond instanceof RegExp) {
      if (!(doc.ingredients || []).some((ing) => cond.test(String(ing.name || '')))) return false;
      continue;
    }

    if (key === 'instructions' && cond instanceof RegExp) {
      if (!(doc.instructions || []).some((st) => cond.test(String(st || '')))) return false;
      continue;
    }

    if (key === 'stepStages.title' && cond instanceof RegExp) {
      if (!(doc.stepStages || []).some((st) => cond.test(String(st?.title || '')))) return false;
      continue;
    }

    if (key === 'likes') {
      const likes = Array.isArray(doc.likes) ? doc.likes : [];
      if (!likes.some((uid) => String(uid) === String(cond))) return false;
      continue;
    }

    const val = doc[key];

    if (cond instanceof RegExp) {
      if (!cond.test(String(val || ''))) return false;
    } else if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof mongoose.Types.ObjectId)) {
      if ('$ne' in cond && String(val) === String(cond.$ne)) return false;
      if ('$lte' in cond && !(Number(val) <= Number(cond.$lte))) return false;
      if ('$in' in cond && !cond.$in.map(String).includes(String(val))) return false;
    } else if (String(val) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function makeQuery(resultFn) {
  let sortField = null;
  let sortDir = 1;
  let skipCount = 0;
  let limitCount = null;
  let populatePath = null;

  const exec = async () => {
    let data = await resultFn();
    if (Array.isArray(data)) {
      if (sortField) {
        data = [...data].sort((a, b) => {
          const av = a[sortField] instanceof Date ? a[sortField].getTime() : a[sortField];
          const bv = b[sortField] instanceof Date ? b[sortField].getTime() : b[sortField];
          return av < bv ? -sortDir : av > bv ? sortDir : 0;
        });
      }
      if (skipCount > 0) data = data.slice(skipCount);
      if (limitCount !== null) data = data.slice(0, limitCount);
      if (populatePath === 'userId') {
        data = data.map((c) => ({
          ...c,
          userId: userStore.get(String(c.userId)) || { _id: c.userId, name: 'Deleted User', avatar: '' },
        }));
      }
    }
    return data;
  };

  const query = {
    select: () => query,
    sort: (spec) => {
      const [field, dir] = Object.entries(spec || {})[0] || [];
      sortField = field || null;
      sortDir = dir === -1 ? -1 : 1;
      return query;
    },
    skip: (n) => {
      skipCount = n;
      return query;
    },
    limit: (n) => {
      limitCount = n;
      return query;
    },
    populate: (opt) => {
      populatePath = typeof opt === 'string' ? opt : opt?.path;
      return query;
    },
    lean: () => exec(),
    then: (resolve, reject) => exec().then(resolve, reject),
  };

  return query;
}

function wrapRecipeDoc(plain) {
  const doc = new Recipe(plain);
  doc.isNew = false;
  doc.save = async function saveMock() {
    await this.validate();
    const obj = this.toObject();
    obj.updatedAt = new Date();
    if (!obj.createdAt) obj.createdAt = new Date();
    recipeStore.set(String(obj._id), obj);
    return this;
  };
  return doc;
}

function makeSampleRecipePayload(overrides = {}) {
  return {
    title: 'Lemon Herb Pasta',
    description: 'Bright weeknight pasta with lemon zest, butter, and herbs.',
    cuisine: 'Italian',
    status: 'published',
    prepTime: '15 mins',
    servings: '2 servings',
    withoutOnionGarlic: true,
    featured: false,
    mainImage: 'https://images.unsplash.com/photo-1498579150354-977475b7ea0b?w=800',
    mainImagePublicId: '',
    ingredients: [
      { name: 'pasta', quantity: '200g', image: '', imagePublicId: '' },
      { name: 'lemon', quantity: '1/2 whole', image: '', imagePublicId: '' },
      { name: 'butter', quantity: '2 Tbsp', image: '', imagePublicId: '' },
    ],
    instructions: ['Boil salted water and cook pasta.', 'Toss with lemon and butter.'],
    ...overrides,
  };
}

describe('The Kraving Korner API (isolated in-memory mock layer)', () => {
  beforeAll(async () => {
    // Isolated test env — never reads real credentials or contacts Atlas
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/the-kraving-korner-isolated-mock';
    process.env.JWT_SECRET = 'vitest-isolated-jwt-secret-key-32chars';
    process.env.GOOGLE_CLIENT_ID = 'vitest-client-id.apps.googleusercontent.com';
    process.env.ADMIN_EMAILS = 'admin@kravingkorner.test';
    originalAdminEmails = process.env.ADMIN_EMAILS;
    process.env.CLIENT_URL = 'http://localhost:5175';
    process.env.NODE_ENV = 'test';
    delete process.env.VERCEL;

    // Pretend mongoose is connected without opening any socket (set readyState AFTER model compile)
    vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);

    // Mock Google ID token verification
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockImplementation(async ({ idToken, audience }) => {
      if (audience !== process.env.GOOGLE_CLIENT_ID) {
        throw new Error('Audience mismatch');
      }
      if (idToken === 'token-admin') {
        return {
          getPayload: () => ({
            sub: 'google-admin-1',
            email: 'Admin@kravingkorner.test',
            email_verified: true,
            name: 'Kitchen Admin',
            picture: 'https://lh3.googleusercontent.com/admin.png',
          }),
        };
      }
      if (idToken === 'token-reader') {
        return {
          getPayload: () => ({
            sub: 'google-reader-1',
            email: 'reader@kravingkorner.test',
            email_verified: true,
            name: 'Home Cook',
            picture: 'https://lh3.googleusercontent.com/reader.png',
          }),
        };
      }
      if (idToken === 'token-reader-2') {
        return {
          getPayload: () => ({
            sub: 'google-reader-2',
            email: 'reader2@kravingkorner.test',
            email_verified: true,
            name: 'Second Cook',
            picture: '',
          }),
        };
      }
      if (idToken === 'token-unverified') {
        return {
          getPayload: () => ({
            sub: 'google-unverified',
            email: 'unv@kravingkorner.test',
            email_verified: false,
            name: 'Unverified',
          }),
        };
      }
      throw new Error('Invalid ID token');
    });

    vi.spyOn(cloudinary.uploader, 'destroy').mockResolvedValue({ result: 'ok' });

    app = require('../app');
    User = require('../models/User');
    Recipe = require('../models/Recipe');
    Comment = require('../models/Comment');
    ({ COOKIE_NAME, signSessionToken } = require('../middleware/auth'));

    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
    });

    // Wire Mongoose model methods to isolated in-memory stores
    vi.spyOn(User, 'findOneAndUpdate').mockImplementation((filter, update) =>
      makeQuery(async () => {
        let existing = Array.from(userStore.values()).find((u) => matchesFilter(u, filter));
        if (!existing) {
          existing = {
            _id: new mongoose.Types.ObjectId(),
            ...(update.$setOnInsert || {}),
            ...(update.$set || {}),
          };
        } else {
          existing = { ...existing, ...(update.$set || {}) };
        }
        userStore.set(String(existing._id), existing);
        return { ...existing };
      })
    );
    vi.spyOn(User, 'findById').mockImplementation((id) =>
      makeQuery(async () => {
        const u = userStore.get(String(id));
        return u ? { ...u } : null;
      })
    );

    let seq = 1;
    vi.spyOn(Recipe.prototype, 'save').mockImplementation(async function saveNew() {
      await this.validate();
      const obj = this.toObject();
      if (!obj.createdAt) {
        obj.createdAt = new Date(Date.now() + seq * 1000);
        seq += 1;
      }
      obj.updatedAt = obj.createdAt;
      recipeStore.set(String(obj._id), obj);
      return this;
    });
    vi.spyOn(Recipe, 'find').mockImplementation((filter = {}) =>
      makeQuery(async () =>
        Array.from(recipeStore.values())
          .filter((r) => matchesFilter(r, filter))
          .map((r) => ({ ...r, likes: [...(r.likes || [])] }))
      )
    );
    vi.spyOn(Recipe, 'countDocuments').mockImplementation(async (filter = {}) =>
      Array.from(recipeStore.values()).filter((r) => matchesFilter(r, filter)).length
    );
    vi.spyOn(Recipe, 'exists').mockImplementation(async (filter = {}) => {
      const hit = Array.from(recipeStore.values()).find((r) => matchesFilter(r, filter));
      return hit ? { _id: hit._id } : null;
    });
    vi.spyOn(Recipe, 'findOne').mockImplementation((filter = {}) =>
      makeQuery(async () => {
        const hit = Array.from(recipeStore.values()).find((r) => matchesFilter(r, filter));
        return hit ? { ...hit, likes: [...(hit.likes || [])] } : null;
      })
    );
    vi.spyOn(Recipe, 'findById').mockImplementation(async (id) => {
      const hit = recipeStore.get(String(id));
      return hit ? wrapRecipeDoc(hit) : null;
    });
    vi.spyOn(Recipe, 'findOneAndUpdate').mockImplementation((filter, update) =>
      makeQuery(async () => {
        const hit = Array.from(recipeStore.values()).find((r) => matchesFilter(r, filter));
        if (!hit) return null;
        const nextLikes = [...(hit.likes || [])];
        if (update.$pull?.likes) {
          const rm = String(update.$pull.likes);
          hit.likes = nextLikes.filter((uid) => String(uid) !== rm);
        }
        if (update.$addToSet?.likes) {
          const add = update.$addToSet.likes;
          if (!nextLikes.some((uid) => String(uid) === String(add))) {
            hit.likes = [...nextLikes, add];
          }
        }
        recipeStore.set(String(hit._id), hit);
        return { ...hit, likes: [...(hit.likes || [])] };
      })
    );
    vi.spyOn(Recipe, 'findByIdAndDelete').mockImplementation((id) =>
      makeQuery(async () => {
        const hit = recipeStore.get(String(id));
        if (!hit) return null;
        recipeStore.delete(String(id));
        return { ...hit };
      })
    );

    vi.spyOn(Comment, 'create').mockImplementation(async (data) => {
      const doc = new Comment(data);
      await doc.validate();
      const obj = doc.toObject();
      if (!obj.createdAt) obj.createdAt = new Date();
      commentStore.set(String(obj._id), obj);
      return obj;
    });
    vi.spyOn(Comment, 'find').mockImplementation((filter = {}) =>
      makeQuery(async () =>
        Array.from(commentStore.values())
          .filter((c) => matchesFilter(c, filter))
          .map((c) => ({ ...c }))
      )
    );
    vi.spyOn(Comment, 'findById').mockImplementation((id) =>
      makeQuery(async () => {
        const hit = commentStore.get(String(id));
        return hit ? { ...hit } : null;
      })
    );
    vi.spyOn(Comment, 'findByIdAndDelete').mockImplementation(async (id) => {
      const hit = commentStore.get(String(id));
      commentStore.delete(String(id));
      return hit || null;
    });
    vi.spyOn(Comment, 'deleteMany').mockImplementation(async (filter = {}) => {
      for (const [key, doc] of commentStore.entries()) {
        if (matchesFilter(doc, filter)) commentStore.delete(key);
      }
      return { acknowledged: true };
    });
  });

  beforeEach(() => {
    process.env.ADMIN_EMAILS = originalAdminEmails;
    userStore.clear();
    recipeStore.clear();
    commentStore.clear();

    const adminUser = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'google-admin-1',
      email: 'admin@kravingkorner.test',
      name: 'Kitchen Admin',
      avatar: 'https://lh3.googleusercontent.com/admin.png',
    };
    const readerUser = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'google-reader-1',
      email: 'reader@kravingkorner.test',
      name: 'Home Cook',
      avatar: 'https://lh3.googleusercontent.com/reader.png',
    };
    const secondReaderUser = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'google-reader-2',
      email: 'reader2@kravingkorner.test',
      name: 'Second Cook',
      avatar: '',
    };

    userStore.set(String(adminUser._id), adminUser);
    userStore.set(String(readerUser._id), readerUser);
    userStore.set(String(secondReaderUser._id), secondReaderUser);

    adminCookie = `${COOKIE_NAME}=${signSessionToken(adminUser)}`;
    readerCookie = `${COOKIE_NAME}=${signSessionToken(readerUser)}`;
    secondReaderCookie = `${COOKIE_NAME}=${signSessionToken(secondReaderUser)}`;
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/health returns connected status and Helmet security headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.service).toBe('the-kraving-korner-api');
    expect(res.body.database).toBe('connected');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cross-origin-opener-policy']).toBe('same-origin-allow-popups');
  });

  it('POST /api/auth/google rejects missing, invalid, and unverified tokens', async () => {
    expect((await request(app).post('/api/auth/google').send({})).status).toBe(400);
    expect((await request(app).post('/api/auth/google').send({ credential: 'bad' })).status).toBe(401);
    expect((await request(app).post('/api/auth/google').send({ credential: 'token-unverified' })).status).toBe(401);
  });

  it('issues httpOnly SameSite=Lax cookie and ignores spoofed role/email in body', async () => {
    const res = await request(app)
      .post('/api/auth/google')
      .send({
        credential: 'token-reader',
        role: 'admin',
        isAdmin: true,
        email: 'admin@kravingkorner.test',
      });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('reader@kravingkorner.test');
    expect(res.body.user.isAdmin).toBe(false);

    const setCookie = (res.headers['set-cookie'] || []).join(';');
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
  });

  it('legacy /api/auth/login route no longer exists', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a', password: 'b' });
    expect(res.status).toBe(404);
  });

  it('GET /api/auth/me reflects dynamic ADMIN_EMAILS revocation immediately', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);

    const before = await request(app).get('/api/auth/me').set('Cookie', adminCookie);
    expect(before.status).toBe(200);
    expect(before.body.user.isAdmin).toBe(true);

    process.env.ADMIN_EMAILS = 'other@kravingkorner.test';
    const after = await request(app).get('/api/auth/me').set('Cookie', adminCookie);
    expect(after.status).toBe(200);
    expect(after.body.user.isAdmin).toBe(false);
  });

  it('POST /api/auth/logout clears kh_session cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect((res.headers['set-cookie'] || []).join(';')).toContain('kh_session=;');
  });

  it('enforces 401/403 RBAC on admin recipe and upload routes', async () => {
    const payload = makeSampleRecipePayload();
    const fakeId = new mongoose.Types.ObjectId().toString();

    // Unauthenticated -> 401
    expect((await request(app).post('/api/recipes').send(payload)).status).toBe(401);
    expect((await request(app).put(`/api/recipes/${fakeId}`).send({ title: 'X' })).status).toBe(401);
    expect((await request(app).patch(`/api/recipes/${fakeId}`).send({ title: 'X' })).status).toBe(401);
    expect((await request(app).delete(`/api/recipes/${fakeId}`)).status).toBe(401);
    expect((await request(app).get('/api/upload/status')).status).toBe(401);
    expect((await request(app).post('/api/upload')).status).toBe(401);

    // Non-admin -> 403
    expect((await request(app).post('/api/recipes').set('Cookie', readerCookie).send(payload)).status).toBe(403);
    expect((await request(app).put(`/api/recipes/${fakeId}`).set('Cookie', readerCookie).send({ title: 'X' })).status).toBe(403);
    expect((await request(app).patch(`/api/recipes/${fakeId}`).set('Cookie', readerCookie).send({ title: 'X' })).status).toBe(403);
    expect((await request(app).delete(`/api/recipes/${fakeId}`).set('Cookie', readerCookie)).status).toBe(403);
    expect((await request(app).get('/api/upload/status').set('Cookie', readerCookie)).status).toBe(403);
    expect((await request(app).post('/api/upload').set('Cookie', readerCookie)).status).toBe(403);
  });

  it('supports full admin Recipe CRUD with auto ingredientCount and isFiveIngredients', async () => {
    const createRes = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(makeSampleRecipePayload());

    expect(createRes.status).toBe(201);
    const created = createRes.body.recipe;
    expect(created.isFiveIngredients).toBe(true);
    expect(created.ingredientCount).toBe(3);
    expect(created.status).toBe('published');

    const patchRes = await request(app)
      .patch(`/api/recipes/${created._id}`)
      .set('Cookie', adminCookie)
      .send({
        title: 'Updated Pasta',
        ingredients: [
          { name: 'a', quantity: '1' },
          { name: 'b', quantity: '1' },
          { name: 'c', quantity: '1' },
          { name: 'd', quantity: '1' },
          { name: 'e', quantity: '1' },
          { name: 'f', quantity: '1' },
        ],
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.recipe.title).toBe('Updated Pasta');
    expect(patchRes.body.recipe.ingredientCount).toBe(6);
    expect(patchRes.body.recipe.isFiveIngredients).toBe(false);

    const delRes = await request(app)
      .delete(`/api/recipes/${created._id}`)
      .set('Cookie', adminCookie);
    expect(delRes.status).toBe(200);

    const afterDel = await request(app).get(`/api/recipes/${created._id}`);
    expect(afterDel.status).toBe(404);
  });

  it('returns Zod 400 validation errors with field details for invalid recipe payloads', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send({
        title: '',
        description: '',
        mainImage: 'javascript:alert(1)',
        ingredients: [],
        instructions: [],
      });

    expect(res.status).toBe(400);
    expect(Array.isArray(res.body.details)).toBe(true);
    expect(res.body.details.length).toBeGreaterThanOrEqual(4);
  });

  it('isolates draft recipes from public reads, likes, and comments while exposing them to admin', async () => {
    const draftRes = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(makeSampleRecipePayload({ title: 'Secret Draft', status: 'draft' }));
    expect(draftRes.status).toBe(201);
    const draftId = draftRes.body.recipe._id;

    // Public cannot list drafts even with includeDrafts=true
    const pubList = await request(app).get('/api/recipes?includeDrafts=true');
    expect(pubList.status).toBe(200);
    expect(pubList.body.items.some((r) => r._id === draftId)).toBe(false);

    // Public/non-admin get 404 on draft detail, likes, and comments
    expect((await request(app).get(`/api/recipes/${draftId}`)).status).toBe(404);
    expect((await request(app).get(`/api/recipes/${draftId}`).set('Cookie', readerCookie)).status).toBe(404);
    expect((await request(app).post(`/api/recipes/${draftId}/like`).set('Cookie', readerCookie)).status).toBe(404);
    expect((await request(app).get(`/api/recipes/${draftId}/comments`)).status).toBe(404);
    expect((await request(app).post(`/api/recipes/${draftId}/comments`).set('Cookie', readerCookie).send({ text: 'hi' })).status).toBe(404);

    // Admin sees draft in list and detail
    const adminList = await request(app)
      .get('/api/recipes?includeDrafts=true')
      .set('Cookie', adminCookie);
    expect(adminList.body.items.some((r) => r._id === draftId)).toBe(true);
    expect((await request(app).get(`/api/recipes/${draftId}`).set('Cookie', adminCookie)).status).toBe(200);

    // Publish draft -> becomes visible publicly
    await request(app)
      .patch(`/api/recipes/${draftId}`)
      .set('Cookie', adminCookie)
      .send({ status: 'published' });
    expect((await request(app).get(`/api/recipes/${draftId}`)).status).toBe(200);
  });

  it('handles server-side pagination, filters, search, and rejects operator injection', async () => {
    await request(app).post('/api/recipes').set('Cookie', adminCookie).send(makeSampleRecipePayload({ title: 'Tacos Verde', cuisine: 'Mexican', withoutOnionGarlic: true }));
    await request(app).post('/api/recipes').set('Cookie', adminCookie).send(makeSampleRecipePayload({ title: 'Smash Burger', cuisine: 'American', withoutOnionGarlic: false, ingredients: Array.from({ length: 6 }, (_, i) => ({ name: `ing${i}`, quantity: '1' })) }));
    await request(app).post('/api/recipes').set('Cookie', adminCookie).send(makeSampleRecipePayload({ title: 'Miso Pasta', cuisine: 'Italian', withoutOnionGarlic: true }));

    const p1 = await request(app).get('/api/recipes?page=1&limit=2');
    expect(p1.status).toBe(200);
    expect(p1.body.items).toHaveLength(2);
    expect(p1.body.total).toBe(3);
    expect(p1.body.totalPages).toBe(2);
    expect(p1.body.hasMore).toBe(true);

    const p2 = await request(app).get('/api/recipes?page=2&limit=2');
    expect(p2.body.items).toHaveLength(1);
    expect(p2.body.hasMore).toBe(false);

    const mex = await request(app).get('/api/recipes?cuisine=Mexican');
    expect(mex.body.total).toBe(1);
    expect(mex.body.items[0].title).toBe('Tacos Verde');

    const nog = await request(app).get('/api/recipes?noOnionGarlic=true');
    expect(nog.body.total).toBe(2);

    const five = await request(app).get('/api/recipes?fiveIngredients=true');
    expect(five.body.total).toBe(2);

    const srch = await request(app).get('/api/recipes?search=miso');
    expect(srch.body.total).toBe(1);

    expect((await request(app).get('/api/recipes?search[$ne]=x')).status).toBe(400);
  });

  it('toggles likes atomically without exposing raw user ObjectIds', async () => {
    const createRes = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(makeSampleRecipePayload());
    const id = createRes.body.recipe._id;

    expect((await request(app).post(`/api/recipes/${id}/like`)).status).toBe(401);

    const like1 = await request(app).post(`/api/recipes/${id}/like`).set('Cookie', readerCookie);
    expect(like1.status).toBe(200);
    expect(like1.body).toEqual({ liked: true, likeCount: 1 });

    const detail = await request(app).get(`/api/recipes/${id}`).set('Cookie', readerCookie);
    expect(detail.body.recipe.likes).toBeUndefined();
    expect(detail.body.recipe.likeCount).toBe(1);
    expect(detail.body.recipe.likedByMe).toBe(true);

    const unlike = await request(app).post(`/api/recipes/${id}/like`).set('Cookie', readerCookie);
    expect(unlike.body).toEqual({ liked: false, likeCount: 0 });
  });

  it('validates comments with Zod and enforces owner/admin delete permissions', async () => {
    const createRes = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(makeSampleRecipePayload());
    const id = createRes.body.recipe._id;

    expect((await request(app).post(`/api/recipes/${id}/comments`).send({ text: 'hi' })).status).toBe(401);
    expect((await request(app).post(`/api/recipes/${id}/comments`).set('Cookie', readerCookie).send({ text: '   ' })).status).toBe(400);
    expect((await request(app).post(`/api/recipes/${id}/comments`).set('Cookie', readerCookie).send({ text: 'x'.repeat(501) })).status).toBe(400);

    const c1 = await request(app)
      .post(`/api/recipes/${id}/comments`)
      .set('Cookie', readerCookie)
      .send({ text: 'Loved this dish!' });
    expect(c1.status).toBe(201);
    expect(c1.body.comment.author.email).toBeUndefined();
    const commentId = c1.body.comment._id;

    // Another non-admin reader cannot delete it -> 403
    expect((await request(app).delete(`/api/comments/${commentId}`).set('Cookie', secondReaderCookie)).status).toBe(403);

    // Author can delete their own comment -> 200
    expect((await request(app).delete(`/api/comments/${commentId}`).set('Cookie', readerCookie)).status).toBe(200);

    // Admin can moderate another user's comment -> 200
    const c2 = await request(app)
      .post(`/api/recipes/${id}/comments`)
      .set('Cookie', readerCookie)
      .send({ text: 'Second note' });
    expect((await request(app).delete(`/api/comments/${c2.body.comment._id}`).set('Cookie', adminCookie)).status).toBe(200);
  });

  it('rejects spoofed and oversized (>4 MB) image uploads and malformed ObjectIds with 400', async () => {
    const statusRes = await request(app).get('/api/upload/status').set('Cookie', adminCookie);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.maxSizeMB).toBe(4);

    const spoof = await request(app)
      .post('/api/upload')
      .set('Cookie', adminCookie)
      .attach('image', Buffer.from('not-a-real-jpeg-file-payload'), {
        filename: 'fake.jpg',
        contentType: 'image/jpeg',
      });
    expect(spoof.status).toBe(400);

    const oversize = Buffer.alloc(4 * 1024 * 1024 + 1024, 0);
    oversize[0] = 0xff;
    oversize[1] = 0xd8;
    oversize[2] = 0xff;
    const oversizeRes = await request(app)
      .post('/api/upload')
      .set('Cookie', adminCookie)
      .attach('image', oversize, {
        filename: 'huge.jpg',
        contentType: 'image/jpeg',
      });
    expect(oversizeRes.status).toBe(400);
    expect(oversizeRes.body.error).toMatch(/4 MB/i);

    expect((await request(app).post('/api/recipes/not-an-id/like').set('Cookie', readerCookie)).status).toBe(400);
    expect((await request(app).get('/api/recipes/not-an-id/comments')).status).toBe(400);
    expect((await request(app).delete('/api/comments/not-an-id').set('Cookie', readerCookie)).status).toBe(400);
    expect((await request(app).put('/api/recipes/not-an-id').set('Cookie', adminCookie).send({ title: 'X' })).status).toBe(400);
  });

  it('supports optional stepStages (auto-flattens instructions), Zod 400 validation, flat backward compatibility, and draft isolation', async () => {
    // Zod rejects empty stage title
    const badTitle = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          instructions: undefined,
          stepStages: [{ title: '   ', steps: ['Whisk flour.'] }],
        })
      );
    expect(badTitle.status).toBe(400);

    // Zod rejects empty stage steps
    const badSteps = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          instructions: undefined,
          stepStages: [{ title: 'Cake Batter', steps: [] }],
        })
      );
    expect(badSteps.status).toBe(400);

    // Zod rejects >12 stages
    const tooMany = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          instructions: undefined,
          stepStages: Array.from({ length: 13 }, (_, i) => ({
            title: `Stage ${i + 1}`,
            steps: ['Mix well.'],
          })),
        })
      );
    expect(tooMany.status).toBe(400);

    // Create staged draft recipe -> auto-flattens instructions & hides draft publicly
    const createStaged = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          title: 'Layered Berry Cake',
          status: 'draft',
          instructions: undefined,
          stepStages: [
            { title: 'Cake Batter', steps: ['Cream butter and sugar.', 'Bake 30 mins.'] },
            { title: 'Berry Frosting', steps: ['Whip cream cheese with berries.'] },
          ],
        })
      );
    expect(createStaged.status).toBe(201);
    const stagedId = createStaged.body.recipe._id;
    expect(createStaged.body.recipe.stepStages).toHaveLength(2);
    expect(createStaged.body.recipe.instructions).toEqual([
      'Cream butter and sugar.',
      'Bake 30 mins.',
      'Whip cream cheese with berries.',
    ]);

    // Draft isolation holds for staged recipes too
    expect((await request(app).get(`/api/recipes/${stagedId}`)).status).toBe(404);
    expect((await request(app).get(`/api/recipes/${stagedId}`).set('Cookie', adminCookie)).status).toBe(200);

    // Publish and search by stage title
    const publishRes = await request(app)
      .patch(`/api/recipes/${stagedId}`)
      .set('Cookie', adminCookie)
      .send({ status: 'published' });
    expect(publishRes.status).toBe(200);

    const searchStage = await request(app).get('/api/recipes?search=Frosting');
    expect(searchStage.status).toBe(200);
    expect(searchStage.body.items.some((r) => r._id === stagedId)).toBe(true);

    // Switching back to flat instructions clears stepStages to []
    const flattenRes = await request(app)
      .patch(`/api/recipes/${stagedId}`)
      .set('Cookie', adminCookie)
      .send({ instructions: ['Simple combined step.'] });
    expect(flattenRes.status).toBe(200);
    expect(flattenRes.body.recipe.stepStages).toEqual([]);
    expect(flattenRes.body.recipe.instructions).toEqual(['Simple combined step.']);
  });

  it('supports servingLabel, text-only ingredients, and draft recipes without mainImage (required on publish)', async () => {
    // Publishing without mainImage is rejected with 400
    const pubNoImg = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          status: 'published',
          mainImage: '',
          servingLabel: 'approx 1.6 kg / 260 mini cookies',
        })
      );
    expect(pubNoImg.status).toBe(400);

    // Draft without mainImage and with text-only ingredients succeeds
    const draftRes = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          title: 'Eggless Mini Choco Chip Cookies',
          status: 'draft',
          mainImage: '',
          prepTime: '',
          servings: '260',
          servingLabel: 'approx 1.6 kg / 260 mini cookies',
          ingredients: [
            { name: 'Butter', quantity: '275 g', image: '', imagePublicId: '' },
            { name: 'Vanilla essence', quantity: '¾ tsp', image: '', imagePublicId: '' },
          ],
          instructions: ['Mix.', 'Bake.'],
        })
      );
    expect(draftRes.status).toBe(201);
    const id = draftRes.body.recipe._id;
    expect(draftRes.body.recipe.servingLabel).toBe('approx 1.6 kg / 260 mini cookies');
    expect(draftRes.body.recipe.mainImage).toBe('');
    expect(draftRes.body.recipe.ingredients[1].quantity).toBe('¾ tsp');

    // Public list does not leak the draft
    const pubList = await request(app).get('/api/recipes?includeDrafts=true');
    expect(pubList.body.items.some((r) => r._id === id)).toBe(false);

    // Attempting to publish draft while mainImage is still empty returns 400
    const badPublish = await request(app)
      .patch(`/api/recipes/${id}`)
      .set('Cookie', adminCookie)
      .send({ status: 'published' });
    expect(badPublish.status).toBe(400);
  });

  it('supports optional ingredient group headers and validates max length', async () => {
    const tooLongGroup = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          status: 'draft',
          mainImage: '',
          ingredients: [
            { name: 'Basil', quantity: '25 g', group: 'x'.repeat(61), image: '', imagePublicId: '' },
          ],
        })
      );
    expect(tooLongGroup.status).toBe(400);

    const groupedRes = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          title: 'Farfalle al Pesto',
          status: 'draft',
          mainImage: '',
          prepTime: '',
          servings: '2',
          servingLabel: 'serves 2',
          cuisine: 'Italian',
          ingredients: [
            { name: 'Farfalle pasta', quantity: '180 g', group: '', image: '', imagePublicId: '' },
            { name: 'Basil leaves', quantity: '25 g (1 packed cup)', group: 'For the pesto', image: '', imagePublicId: '' },
            { name: 'Pasta water', quantity: '¼–½ cup', group: 'For the sauce', image: '', imagePublicId: '' },
          ],
          instructions: ['Boil pasta.', 'Toss with pesto.'],
        })
      );
    expect(groupedRes.status).toBe(201);
    expect(groupedRes.body.recipe.ingredients[0].group).toBe('');
    expect(groupedRes.body.recipe.ingredients[1].group).toBe('For the pesto');
    expect(groupedRes.body.recipe.ingredients[2].group).toBe('For the sauce');
    expect(groupedRes.body.recipe.ingredients[2].quantity).toBe('¼–½ cup');
  });

  it('accepts Korean cuisine in validation and GET /api/recipes?cuisine=Korean filtering', async () => {
    const createRes = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          title: 'Korean Style Oyster Mushrooms',
          cuisine: 'Korean',
          status: 'published',
        })
      );
    expect(createRes.status).toBe(201);
    expect(createRes.body.recipe.cuisine).toBe('Korean');

    const filterRes = await request(app).get('/api/recipes?cuisine=Korean');
    expect(filterRes.status).toBe(200);
    expect(filterRes.body.total).toBe(1);
    expect(filterRes.body.items[0].cuisine).toBe('Korean');
    expect(filterRes.body.items[0].title).toBe('Korean Style Oyster Mushrooms');
  });

  it('accepts Chinese cuisine in validation and GET /api/recipes?cuisine=Chinese filtering', async () => {
    const createRes = await request(app)
      .post('/api/recipes')
      .set('Cookie', adminCookie)
      .send(
        makeSampleRecipePayload({
          title: 'Spicy Cheesy Mushroom-Paneer Stuffed Bao',
          cuisine: 'Chinese',
          status: 'published',
        })
      );
    expect(createRes.status).toBe(201);
    expect(createRes.body.recipe.cuisine).toBe('Chinese');

    const filterRes = await request(app).get('/api/recipes?cuisine=Chinese');
    expect(filterRes.status).toBe(200);
    expect(filterRes.body.total).toBe(1);
    expect(filterRes.body.items[0].cuisine).toBe('Chinese');
    expect(filterRes.body.items[0].title).toBe('Spicy Cheesy Mushroom-Paneer Stuffed Bao');
  });
});
