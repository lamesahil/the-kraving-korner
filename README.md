# The Kraving Korner

Full-stack MERN recipe blogging and editorial cookbook application with Google Sign-In, role-based access control, Cloudinary image management, draft/publish CMS workflows, serving scaling, print-ready recipe sheets, and JSON-LD SEO.

**Live URL:** https://the-kraving-korner.vercel.app
**GitHub Repo:** https://github.com/lamesahil/the-kraving-korner

## Architecture

```mermaid
flowchart LR
  Browser["React + Vite Client\n(Tailwind CSS, @react-oauth/google)"]
  Vercel["Vercel Static + Rewrites\n(vercel.json)"]
  API["Express Serverless API\n(api/index.js → server/app.js)"]
  Auth["Google OAuth2\n(verifyIdToken → httpOnly JWT Cookie)"]
  Mongo["MongoDB Atlas\n(Mongoose + Compound/Text Indexes)"]
  Cloud["Cloudinary\n(upload_stream + Orphan Cleanup)"]

  Browser -->|"HTTPS / credentials: include"| Vercel
  Vercel -->|"/* SPA"| Browser
  Vercel -->|"/api/*"| API
  API --> Auth
  API --> Mongo
  API --> Cloud
```

## Key Features

- **Editorial Retro-Minimalist UI:** Illustrated kitchen hero banner with interactive `"Our Secret Recipe"` filter cards (`5 Ingredients or Less` and `Without Onion & Garlic`), hairline-bordered recipe grid, and 2-column visual recipe detail sheets.
- **Google OAuth + Dynamic RBAC:** Verifies Google ID tokens server-side (`email_verified === true`), stores sessions in `httpOnly`, `SameSite=Lax`, `Secure` (production) JWT cookies, and dynamically checks `ADMIN_EMAILS` on every admin request.
- **Community Likes & Comments:** Atomic MongoDB `$addToSet`/`$pull` recipe likes and rate-limited plain-text comments (owner or admin delete via custom `ConfirmModal` + `EditorialToast`).
- **Draft / Publish CMS & Cloudinary Orphan Cleanup:** Stores `public_id` alongside image URLs, automatically destroys replaced/deleted assets, supports `draft` / `published` recipes hidden from public routes.
- **Server-Side Pagination, Indexes & Search:** Paginated `GET /api/recipes` (`{ items, total, page, totalPages, hasMore }`), ESR compound index + text index, debounced search with `AbortController`.
- **Hardened Backend:** `helmet` security headers (COOP `same-origin-allow-popups` for Google OAuth), `zod` request validation, `express-rate-limit`, strict CORS allowlist, and magic-byte upload verification (`JPEG`/`PNG`/`WebP`, `5 MB` cap).
- **Cooking UX & Technical SEO:** `1x / 2x / 4x` serving scaler (integers, decimals, fractions, mixed numbers, ranges), click-to-check cooking steps, `@media print` single-sheet recipe view, dynamic meta/Open Graph tags, and schema.org `Recipe` JSON-LD.

## Monorepo Structure

```text
.
├── .github/workflows/ci.yml   # GitHub Actions: API tests + frontend build
├── api/index.js               # Vercel serverless entrypoint
├── client/                    # React 19 + Vite + Tailwind CSS
├── server/                    # Express + Mongoose + Zod + Cloudinary + Vitest
│   ├── config/                # env validation, cached DB, Cloudinary helpers
│   ├── middleware/            # httpOnly cookie JWT auth & RBAC
│   ├── models/                # User, Recipe, Comment schemas & indexes
│   ├── routes/                # auth, recipes, comments, upload
│   ├── tests/                 # Isolated Vitest + Supertest API & utility tests
│   └── validation/            # Zod v4 schemas
├── package.json               # npm workspaces
└── vercel.json                # Full-stack Vercel routing & build config
```

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables** *(copy examples—never commit `.env` files)*:
   - `server/.env` from [server/.env.example](server/.env.example): `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLIENT_URL`
   - `client/.env` from [client/.env.example](client/.env.example): `VITE_API_BASE_URL`, `VITE_GOOGLE_CLIENT_ID`
3. **Seed sample recipes:**
   ```bash
   npm run seed
   ```
4. **Run backend & frontend:**
   ```bash
   npm run dev:server
   npm run dev:client
   ```
5. **Run automated tests (uses isolated in-memory mock DB layer — never touches Atlas):**
   ```bash
   npm test
   ```
6. **Production build:**
   ```bash
   npm run build
   ```

## Launch Checklist

- Live URL deployed at https://the-kraving-korner.vercel.app.
- Add all `server/.env` and `client/.env` keys in **Vercel Project Settings → Environment Variables**.
- Add https://the-kraving-korner.vercel.app to **Authorized JavaScript origins** in Google Cloud Console and to `CLIENT_URL` on Vercel.
- **Cookie / Domain Note:** `vercel.json` serves the frontend and rewrites `/api/*` to `api/index.js` on the **same domain**, so `httpOnly`, `SameSite=Lax`, `Secure` cookies work cleanly with no cross-site cookie workaround. If you ever split the API onto a separate domain, switch cookies to `SameSite=None; Secure` and set `VITE_API_BASE_URL` accordingly.
