import type { ReviewWithRelations } from "@/lib/types";

export function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function formatScore(value: number) {
  return value.toFixed(2);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function getTrustTone(review: ReviewWithRelations) {
  if (review.is_filtered || review.spam_score >= 0.75) {
    return {
      label: "Suspicious",
      className: "border-rose-300 bg-rose-100 text-rose-900",
    };
  }

  if (review.verified_human && review.trust_score >= 0.75) {
    return {
      label: "Trusted human review",
      className: "border-emerald-300 bg-emerald-100 text-emerald-900",
    };
  }

  return {
    label: "Needs review",
    className: "border-amber-300 bg-amber-100 text-amber-900",
  };
}
