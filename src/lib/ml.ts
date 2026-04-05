import type { ReviewRecord, SubmissionInput } from "@/lib/types";

type GeneratedScore = {
  authenticity_score: number;
  usefulness_score: number;
  spam_score: number;
  duplicate_cluster_id: string | null;
  model_version: string;
  explanation: string[];
};

const spamTerms = ["buy now", "life changing", "best ever", "amazing amazing", "perfect forever"];
const usefulTerms = [
  "battery",
  "shipping",
  "setup",
  "pairing",
  "sound",
  "comfort",
  "lid",
  "desk",
  "travel",
  "quality",
  "volume",
  "fit",
];

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
}

function tokenize(value: string) {
  return normalizeText(value)
    .split(/\s+/)
    .filter(Boolean);
}

function jaccardSimilarity(left: string, right: string) {
  const leftSet = new Set(tokenize(left));
  const rightSet = new Set(tokenize(right));
  const overlap = [...leftSet].filter((token) => rightSet.has(token)).length;
  const denominator = new Set([...leftSet, ...rightSet]).size || 1;
  return overlap / denominator;
}

export function calculateTrustScore(review: Pick<ReviewRecord, "authenticity_score" | "usefulness_score" | "spam_score" | "verified_human">) {
  const verifiedBoost = review.verified_human ? 0.08 : 0;
  return clamp(review.authenticity_score * 0.42 + review.usefulness_score * 0.42 + (1 - review.spam_score) * 0.16 + verifiedBoost);
}

export function isReviewFiltered(spamScore: number, authenticityScore: number) {
  return spamScore >= 0.75 || (spamScore >= 0.6 && authenticityScore < 0.4);
}

export function generateFallbackScore(input: SubmissionInput, existingReviews: ReviewRecord[]): GeneratedScore {
  const combined = `${input.title} ${input.body}`;
  const normalized = normalizeText(combined);
  const tokens = tokenize(combined);
  const wordCount = tokens.length;
  const uppercaseRatio = combined.length
    ? combined.split("").filter((char) => /[A-Z]/.test(char)).length / combined.length
    : 0;
  const spamMatches = spamTerms.filter((term) => normalized.includes(term)).length;
  const usefulMatches = usefulTerms.filter((term) => normalized.includes(term)).length;
  const repeatedPunctuation = /!{2,}|\?{2,}/.test(combined) ? 1 : 0;
  const personalContext = /\b(i|my|me|we)\b/i.test(combined) ? 1 : 0;
  const balanceSignal = /\bbut|however|although|only complaint|worth it if\b/i.test(combined) ? 1 : 0;
  const duplicateMatch = existingReviews
    .filter((review) => review.product_id === input.product_id)
    .map((review) => ({
      review,
      similarity: jaccardSimilarity(review.body, input.body),
    }))
    .sort((left, right) => right.similarity - left.similarity)[0];

  const duplicateClusterId =
    duplicateMatch && duplicateMatch.similarity >= 0.72
      ? duplicateMatch.review.duplicate_cluster_id ?? `cluster-${input.product_id}-similar`
      : null;

  const authenticity = clamp(0.22 + Math.min(wordCount, 90) / 130 + personalContext * 0.15 + balanceSignal * 0.12 - spamMatches * 0.15 - uppercaseRatio * 0.55);
  const usefulness = clamp(0.18 + Math.min(wordCount, 120) / 150 + usefulMatches * 0.06 + balanceSignal * 0.08 - repeatedPunctuation * 0.12);
  const spam = clamp(0.1 + spamMatches * 0.22 + repeatedPunctuation * 0.12 + uppercaseRatio * 0.5 + (wordCount < 18 ? 0.16 : 0) + (duplicateMatch?.similarity ?? 0) * 0.4 - balanceSignal * 0.08 - personalContext * 0.05);

  const explanation = [
    personalContext ? "Includes first-person usage detail." : "Limited first-person usage context.",
    usefulMatches > 0 ? "Mentions concrete product attributes." : "Few concrete product attributes were detected.",
    duplicateClusterId ? "Near-duplicate content was detected for this product." : "No strong duplicate cluster match detected.",
  ];

  return {
    authenticity_score: Number(authenticity.toFixed(2)),
    usefulness_score: Number(usefulness.toFixed(2)),
    spam_score: Number(spam.toFixed(2)),
    duplicate_cluster_id: duplicateClusterId,
    model_version: "fallback-heuristic-v1",
    explanation,
  };
}
