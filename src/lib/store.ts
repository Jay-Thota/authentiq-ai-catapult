import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type {
  DemoDatabase,
  MLScoreRecord,
  ProductRecord,
  ReviewFlagRecord,
  ReviewRecord,
  ReviewWithRelations,
  SubmissionInput,
  UserRecord,
  VerificationProvider,
  VerificationStatusRecord,
  WorldNullifierRecord,
} from "@/lib/types";
import { calculateTrustScore, generateFallbackScore, isReviewFiltered } from "@/lib/ml";
import { scoreReviewWithMl } from "@/lib/ml-python";
import { normalizeNullifierToCanonicalHex } from "@/lib/world-id-proof";

const seedPath = resolve(process.cwd(), "data/seed/demo-seed.json");
const dbPath = resolve(process.cwd(), "data/demo-db.json");

async function ensureDemoDb() {
  await mkdir(resolve(process.cwd(), "data"), { recursive: true });

  try {
    await readFile(dbPath, "utf8");
  } catch {
    await copyFile(seedPath, dbPath);
  }
}

/** Legacy rows used `nullifier_decimal` before canonical hex storage. */
type LegacyNullifierRow = WorldNullifierRecord & { nullifier_decimal?: string };

function legacyDecimalToCanonicalHex(decimal: string): string {
  const bi = BigInt(decimal);
  const hex = bi.toString(16);
  const body = hex.length > 64 ? hex.slice(-64) : hex.padStart(64, "0");
  return `0x${body}`;
}

function migrateNullifierRow(row: LegacyNullifierRow): WorldNullifierRecord {
  const base = {
    action: row.action,
    user_id: row.user_id,
    verified_at: row.verified_at,
  };
  if (row.nullifier_decimal != null && row.nullifier == null) {
    return {
      ...base,
      nullifier: legacyDecimalToCanonicalHex(row.nullifier_decimal),
    };
  }
  if (row.nullifier != null) {
    return {
      ...base,
      nullifier: normalizeNullifierToCanonicalHex(row.nullifier),
    };
  }
  return row as WorldNullifierRecord;
}

function withNullifiers(db: DemoDatabase): DemoDatabase {
  if (!db.nullifiers) {
    return { ...db, nullifiers: [] };
  }
  return {
    ...db,
    nullifiers: db.nullifiers.map((n) => migrateNullifierRow(n as LegacyNullifierRow)),
  };
}

export async function readDatabase(): Promise<DemoDatabase> {
  await ensureDemoDb();
  const contents = await readFile(dbPath, "utf8");
  return withNullifiers(JSON.parse(contents) as DemoDatabase);
}

export async function writeDatabase(db: DemoDatabase) {
  await writeFile(dbPath, `${JSON.stringify(db, null, 2)}\n`, "utf8");
}

export async function listUsers() {
  const db = await readDatabase();
  return db.users;
}

export async function listProducts() {
  const db = await readDatabase();
  return db.products;
}

export async function getProductByIdOrSlug(idOrSlug: string): Promise<ProductRecord | null> {
  const db = await readDatabase();

  return db.products.find((product) => product.id === idOrSlug || product.slug === idOrSlug) ?? null;
}

export async function listReviews(productId?: string): Promise<ReviewWithRelations[]> {
  const db = await readDatabase();
  const reviews = productId
    ? db.reviews.filter((review) => review.product_id === productId)
    : db.reviews;

  return enrichReviews(reviews, db.users, db.products, db.ml_scores, db.review_flags);
}

export async function getVerificationStatus(userId: string): Promise<VerificationStatusRecord | null> {
  const db = await readDatabase();
  return db.verification_status.find((status) => status.user_id === userId) ?? null;
}

export async function verifyHuman(userId: string, provider: VerificationProvider = "mock_world_id") {
  const db = await readDatabase();
  const now = new Date().toISOString();
  const status =
    db.verification_status.find((entry) => entry.user_id === userId) ??
    ({
      id: `verif-${userId}`,
      user_id: userId,
      verified_human: false,
      provider,
      status: "pending",
      verified_at: null,
    } satisfies VerificationStatusRecord);

  status.verified_human = true;
  status.provider = provider;
  status.status = "verified";
  status.verified_at = now;

  const statusIndex = db.verification_status.findIndex((entry) => entry.user_id === userId);
  if (statusIndex >= 0) {
    db.verification_status[statusIndex] = status;
  } else {
    db.verification_status.push(status);
  }

  const userIndex = db.users.findIndex((user) => user.id === userId);
  if (userIndex >= 0) {
    db.users[userIndex] = {
      ...db.users[userIndex],
      verified_human: true,
      provider,
    };
  }

  await writeDatabase(db);
  return status;
}

/**
 * After Developer Portal confirms the proof, record nullifiers and mark the user verified.
 * Single read/write so replay checks and user updates stay consistent for the demo DB.
 */
export async function completeWorldIdVerification(
  userId: string,
  action: string,
  canonicalNullifiers: string[],
): Promise<{ ok: true; status: VerificationStatusRecord } | { ok: false; error: string }> {
  const db = await readDatabase();
  const unique = [...new Set(canonicalNullifiers)];
  if (unique.length === 0) {
    return { ok: false, error: "No nullifiers in proof." };
  }

  for (const nf of unique) {
    const used = db.nullifiers.some((n) => n.nullifier === nf && n.action === action);
    if (used) {
      return { ok: false, error: "This proof has already been used for this action." };
    }
  }

  const now = new Date().toISOString();
  const provider: VerificationProvider = "world_id";
  const rows: WorldNullifierRecord[] = unique.map((nullifier) => ({
    nullifier,
    action,
    user_id: userId,
    verified_at: now,
  }));
  db.nullifiers.push(...rows);

  const status: VerificationStatusRecord =
    db.verification_status.find((entry) => entry.user_id === userId) ??
    ({
      id: `verif-${userId}`,
      user_id: userId,
      verified_human: false,
      provider,
      status: "pending",
      verified_at: null,
    } satisfies VerificationStatusRecord);

  status.verified_human = true;
  status.provider = provider;
  status.status = "verified";
  status.verified_at = now;

  const statusIndex = db.verification_status.findIndex((entry) => entry.user_id === userId);
  if (statusIndex >= 0) {
    db.verification_status[statusIndex] = status;
  } else {
    db.verification_status.push(status);
  }

  const userIndex = db.users.findIndex((user) => user.id === userId);
  if (userIndex >= 0) {
    db.users[userIndex] = {
      ...db.users[userIndex],
      verified_human: true,
      provider,
    };
  }

  await writeDatabase(db);
  return { ok: true, status };
}

export async function createReview(input: SubmissionInput): Promise<ReviewWithRelations> {
  const db = await readDatabase();
  const user = db.users.find((entry) => entry.id === input.user_id);
  const product = db.products.find((entry) => entry.id === input.product_id);

  if (!user) {
    throw new Error("User not found");
  }

  if (!product) {
    throw new Error("Product not found");
  }

  const generated =
    process.env.DISABLE_PYTHON_ML === "1"
      ? generateFallbackScore(input, db.reviews)
      : await scoreReviewWithMl(input, db.reviews);
  const reviewId = `rev-${crypto.randomUUID()}`;
  const mlId = `ml-${crypto.randomUUID()}`;
  const review: ReviewRecord = {
    id: reviewId,
    user_id: input.user_id,
    product_id: input.product_id,
    title: input.title.trim(),
    body: input.body.trim(),
    rating: input.rating,
    verified_human: user.verified_human,
    provider: user.provider,
    created_at: new Date().toISOString(),
    authenticity_score: generated.authenticity_score,
    usefulness_score: generated.usefulness_score,
    spam_score: generated.spam_score,
    is_filtered: isReviewFiltered(generated.spam_score, generated.authenticity_score),
    duplicate_cluster_id: generated.duplicate_cluster_id,
  };

  const mlScore: MLScoreRecord = {
    id: mlId,
    review_id: reviewId,
    authenticity_score: generated.authenticity_score,
    usefulness_score: generated.usefulness_score,
    spam_score: generated.spam_score,
    duplicate_cluster_id: generated.duplicate_cluster_id,
    model_version: generated.model_version,
    explanation: generated.explanation,
  };

  const flags: ReviewFlagRecord[] = [];
  if (review.spam_score >= 0.8) {
    flags.push({
      id: `flag-${crypto.randomUUID()}`,
      review_id: reviewId,
      reason: "spam_pattern",
      severity: "high",
    });
  }
  if (review.duplicate_cluster_id) {
    flags.push({
      id: `flag-${crypto.randomUUID()}`,
      review_id: reviewId,
      reason: "near_duplicate",
      severity: "high",
    });
  }

  db.reviews.unshift(review);
  db.ml_scores.unshift(mlScore);
  db.review_flags.unshift(...flags);
  await writeDatabase(db);

  return {
    ...review,
    user,
    product,
    ml: mlScore,
    flags,
    trust_score: calculateTrustScore(review),
  };
}

function enrichReviews(
  reviews: ReviewRecord[],
  users: UserRecord[],
  products: ProductRecord[],
  mlScores: MLScoreRecord[],
  flags: ReviewFlagRecord[],
): ReviewWithRelations[] {
  return reviews
    .map((review) => ({
      ...review,
      user: users.find((user) => user.id === review.user_id) ?? null,
      product: products.find((product) => product.id === review.product_id) ?? null,
      ml: mlScores.find((score) => score.review_id === review.id) ?? null,
      flags: flags.filter((flag) => flag.review_id === review.id),
      trust_score: calculateTrustScore(review),
    }))
    .sort((left, right) => right.trust_score - left.trust_score);
}
