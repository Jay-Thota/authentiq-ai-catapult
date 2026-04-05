export type UserRole = "reviewer" | "admin";
export type VerificationProvider = "world_id" | "mock_pending" | "internal" | "mock_world_id";
export type VerificationState = "pending" | "verified";
export type ReviewFlagReason = "spam_pattern" | "near_duplicate" | "manual_review";
export type ReviewFlagSeverity = "medium" | "high";

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  verified_human: boolean;
  provider: VerificationProvider;
  role: UserRole;
  created_at: string;
};

export type ProductRecord = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image?: string;
};

export type VerificationStatusRecord = {
  id: string;
  user_id: string;
  verified_human: boolean;
  provider: VerificationProvider;
  status: VerificationState;
  verified_at: string | null;
};

/** World ID nullifier: canonical `0x` + 64 lowercase hex chars; paired with action for replay protection. */
export type WorldNullifierRecord = {
  nullifier: string;
  action: string;
  user_id: string;
  verified_at: string;
};

export type ReviewRecord = {
  id: string;
  user_id: string;
  product_id: string;
  title: string;
  body: string;
  rating: number;
  verified_human: boolean;
  provider: VerificationProvider;
  created_at: string;
  authenticity_score: number;
  usefulness_score: number;
  spam_score: number;
  is_filtered: boolean;
  duplicate_cluster_id: string | null;
};

export type MLScoreRecord = {
  id: string;
  review_id: string;
  authenticity_score: number;
  usefulness_score: number;
  spam_score: number;
  duplicate_cluster_id: string | null;
  model_version: string;
  explanation: string[];
};

export type ReviewFlagRecord = {
  id: string;
  review_id: string;
  reason: ReviewFlagReason;
  severity: ReviewFlagSeverity;
};

export type DemoDatabase = {
  users: UserRecord[];
  products: ProductRecord[];
  verification_status: VerificationStatusRecord[];
  /** Used for World ID proof replay protection (see /api/world/verify-proof). */
  nullifiers: WorldNullifierRecord[];
  reviews: ReviewRecord[];
  ml_scores: MLScoreRecord[];
  review_flags: ReviewFlagRecord[];
};

export type ReviewWithRelations = ReviewRecord & {
  user: UserRecord | null;
  product: ProductRecord | null;
  ml: MLScoreRecord | null;
  flags: ReviewFlagRecord[];
  trust_score: number;
};

export type SubmissionInput = {
  user_id: string;
  product_id: string;
  title: string;
  body: string;
  rating: number;
};

export type VerificationRequest = {
  user_id: string;
  provider?: VerificationProvider;
};
