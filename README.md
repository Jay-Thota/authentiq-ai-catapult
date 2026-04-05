# Authentiq AI

Authentiq AI is a review trust platform: verify real humans (including optional World ID), score content with ML, and surface trustworthy reviews before shoppers see noise.

## Overview

Typical flow:

1. Open the landing page.
2. On the dashboard, verify a reviewer (**Quick verify (sandbox)** and/or **World ID** when configured).
3. Submit a review from the dashboard.
4. Run ML scoring for authenticity, usefulness, spam risk, and duplicate detection.
5. Watch the review get ranked or filtered.
6. Open the product page to compare trusted reviews against the raw feed.

## What ships today

Production-oriented pieces:

- Next.js 16 app with TypeScript and Tailwind.
- Review/product/admin APIs in Next.js route handlers.
- Seeded demo datastore with writable local persistence (`data/demo-db.json`).
- Optional **World ID (IDKit 4.x)**: RP signing, IDKit widget, and proof forwarding to the [World Developer Portal](https://developer.world.org) verify API when environment variables are set (see [`.env.example`](.env.example)).
- Real Python ML pipeline using TF-IDF text features, logistic regression for authenticity/spam, ridge regression for usefulness, and cosine-similarity duplicate detection.
- Training script and model artifact generation.

Sandbox / local-first:

- **Sandbox verification** uses `/api/verification/mock` to flip `verified_human` in the JSON store (no wallet required).
- Data lives in a local JSON store for fast setup; [`db/schema.sql`](db/schema.sql) is ready when you move to Postgres.
- A FastAPI ML service wrapper is included; by default the Next.js app calls the Python scorer in-process so you run a single web stack locally.

## Architecture

- Frontend: Next.js App Router pages for landing, dashboard, product view, and admin analytics.
- Backend: Next.js API routes for reviews, analytics, verification, World ID helpers, product snapshots, app bootstrap, and ML scoring.
- Data: local JSON demo store in `data/demo-db.json` (gitignored) seeded from [`data/seed/demo-seed.json`](data/seed/demo-seed.json); Postgres-ready schema in [`db/schema.sql`](db/schema.sql).
- ML: Python package in [`ml/`](ml/) with training, scoring CLI, and optional FastAPI service.

High-level flow:

1. The dashboard can call `/api/verification/mock` for instant demo verification, or use **World ID** (`/api/world/rp-signature` + `/api/world/verify-proof`) when configured.
2. The review form optionally calls `/api/ml/score` for a preview.
3. On submission, `/api/reviews` stores the review and attaches ML scores.
4. Product and admin pages read ranked reviews and aggregated analytics from the same datastore.

## Project Structure

- [`src/app`](src/app): pages and API routes.
- [`src/components`](src/components): review cards, review form, and World ID verify button.
- [`src/lib`](src/lib): data store, analytics, ML bridge, World ID proof helpers.
- [`data/seed/demo-seed.json`](data/seed/demo-seed.json): canonical demo dataset (copy to `demo-db.json` via seed script).
- [`ml/train.py`](ml/train.py): model training entry point.
- [`ml/app.py`](ml/app.py): optional FastAPI service.
- [`scripts/reset-demo-data.mjs`](scripts/reset-demo-data.mjs): reset `data/demo-db.json` from the seed.
- [`scripts/smoke-check.mjs`](scripts/smoke-check.mjs): smoke test.

## Setup

Prerequisites:

- Node.js 20+ or newer
- Python 3.13+ recommended

Install and run:

```bash
npm install
python3 -m venv .venv
.venv/bin/pip install -r ml/requirements.txt
npm run seed
npm run train:ml
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

- Copy [`.env.example`](.env.example) to `.env` and adjust.
- `ML_SERVICE_URL`: intended for a separately running FastAPI scorer.
- `DISABLE_PYTHON_ML=1`: forces the app to use the built-in TypeScript fallback scorer instead of Python.
- **World ID (optional):** `RP_SIGNING_KEY`, `WORLD_RP_ID`, `NEXT_PUBLIC_WORLD_RP_ID`, `NEXT_PUBLIC_WORLD_APP_ID`, and matching `WORLD_ID_ACTION` / `NEXT_PUBLIC_WORLD_ID_ACTION`. Use `NEXT_PUBLIC_WORLD_ID_ENV=staging` with the [simulator](https://simulator.worldcoin.org/) and staging credentials; production omits it or sets `production`.

### ngrok / public HTTPS

[`next.config.ts`](next.config.ts) sets `allowedDevOrigins` for common ngrok host patterns so the dev server accepts cross-origin requests when you open the app through a tunnel. Register your HTTPS tunnel URL in the World Developer Portal where required. Run `ngrok http 3000` (or your dev port) alongside `npm run dev`.

### Refreshing demo data after editing the seed

The running app reads **`data/demo-db.json`**, not the seed file directly. After changing [`data/seed/demo-seed.json`](data/seed/demo-seed.json), run:

```bash
npm run seed
```

## How ML Works

The baseline model is intentionally simple and explainable:

- Text input: TF-IDF vectors over review title and body.
- Numeric features: word count, unique token count, uppercase ratio, exclamation ratio, first-person usage, balance terms, rating, and keyword counts.
- Authenticity: logistic regression probability.
- Spam: logistic regression probability.
- Usefulness: ridge regression clipped to the `0..1` range.
- Duplicate detection: cosine similarity over the trained TF-IDF vectorizer against existing reviews for the same product.

Artifacts:

- Training data: [`ml/data/training_reviews.csv`](ml/data/training_reviews.csv)
- Artifact output: `ml/artifacts/review_model.joblib`

To swap in a stronger model later, replace the training and scoring logic in [`ml/model.py`](ml/model.py) while preserving the score response contract.

## Human verification

- Each user has `verified_human` and `provider` fields; verification state also lives in `verification_status`.
- **Sandbox path:** `POST /api/verification/mock` marks the selected user as verified in the JSON store (`provider: mock_world_id`). Use **Quick verify (sandbox)** on the dashboard.
- **World ID path (optional):** With client env vars set, **Verify with World ID** opens the IDKit widget, fetches an RP signature from `POST /api/world/rp-signature`, then sends the proof to `POST /api/world/verify-proof`, which forwards the IDKit payload to `https://developer.world.org/api/v4/verify/{rp_id}`. Configure credentials in `.env` and match the **action** string to your Developer Portal app.
- The seed lists **pending reviewers first**, then verified reviewers, so the dashboard defaults to a reviewer who still needs verification.

## API documentation

Core endpoints:

- `GET /api/health`: app health check.
- `GET /api/bootstrap`: dashboard bootstrap payload with users, products, reviews, and analytics.
- `GET /api/reviews?productId=<id>`: list reviews, optionally filtered by product.
- `POST /api/reviews`: create a review and attach ML scores.
- `GET /api/products/:productId`: product snapshot with trusted, raw, and suspicious reviews.
- `GET /api/admin/analytics`: marketplace metrics summary.
- `GET /api/verification/mock?userId=<id>`: current verification state.
- `POST /api/verification/mock`: complete **demo** verification (updates JSON store).
- `POST /api/world/rp-signature`: RP signature for IDKit (requires `RP_SIGNING_KEY` and action body or env default).
- `POST /api/world/verify-proof`: forward IDKit result to World Developer Portal verify API (`rp_id`, `idkitResponse` as returned by IDKit).
- `POST /api/ml/score`: preview ML scores without storing a review.

Example create-review payload:

```json
{
  "user_id": "user-ava",
  "product_id": "prod-echo-brew",
  "title": "Desk-friendly mug with one annoying lid issue",
  "body": "I use it during two-hour research calls and it keeps coffee warm without scorching it. The app setup was quick, but the lid still feels a little loose in my bag.",
  "rating": 4
}
```

## Walkthrough (pitch or pilot)

1. Landing `/` — problem and storefront-style outcome.
2. `/dashboard` — default reviewer is **pending**; **Quick verify (sandbox)** or **Verify with World ID**, then **Run ML score**, then **Submit review**.
3. Dashboard feed — new review ranked with trust signals.
4. `/products/echo-brew-smart-mug` — trusted vs full feed.
5. `/admin` — catalog-level metrics.

## Seed data

The demo seed includes:

- 5 users (pending reviewers first, then verified reviewers, then admin)
- 2 products
- verified and unverified reviewers
- trusted reviews
- suspicious spam reviews
- a duplicate spam cluster for the product comparison story
- a `nullifiers` array for World ID replay tracking (schema alignment; starts empty in seed)

Reset the runtime DB from the seed anytime with:

```bash
npm run seed
```

## Training and service commands

Train the model:

```bash
npm run train:ml
```

Run the optional FastAPI ML service:

```bash
.venv/bin/uvicorn ml.app:app --reload --port 8000
```

## Checks

Verified locally:

```bash
npm run seed
npm run train:ml
npm run smoke
npm run lint
npm run build
```

## Integrations

JSON APIs support product snapshots, trust labels, analytics, and score previews—the same contract a browser extension or partner tool would use.

## Future improvements

- Persist reviewers and nullifiers in PostgreSQL using the included schema.
- Add signed auth sessions and reviewer identities.
- Improve the ML pipeline with embeddings and marketplace-specific fine-tuning.
- Add richer explainability, moderation workflows, and reviewer reputation histories.
- Add a real Chrome extension overlay and export API for marketplaces.

## Roadmap notes

- Ship with PostgreSQL using [`db/schema.sql`](db/schema.sql) for multi-tenant persistence.
- Expand training data and model depth for production catalogs.
