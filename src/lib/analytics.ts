import type { DemoDatabase, ProductRecord, ReviewWithRelations } from "@/lib/types";
import { listReviews, readDatabase } from "@/lib/store";

export async function getDashboardSnapshot() {
  const db = await readDatabase();
  const reviews = await listReviews();

  return {
    users: db.users,
    products: db.products,
    reviews,
    analytics: calculateAnalytics(db, reviews),
  };
}

export async function getProductSnapshot(productIdOrSlug: string) {
  const db = await readDatabase();
  const product =
    db.products.find((entry) => entry.id === productIdOrSlug || entry.slug === productIdOrSlug) ?? null;

  if (!product) {
    return null;
  }

  const reviews = await listReviews(product.id);

  return {
    product,
    reviews,
    trusted_reviews: reviews.filter((review) => !review.is_filtered).slice(0, 5),
    suspicious_reviews: reviews.filter((review) => review.is_filtered),
    comparison: {
      raw_count: reviews.length,
      trusted_count: reviews.filter((review) => !review.is_filtered).length,
      suspicious_count: reviews.filter((review) => review.is_filtered).length,
    },
  };
}

export function calculateAnalytics(db: DemoDatabase, reviews: ReviewWithRelations[]) {
  const totalReviews = reviews.length || 1;
  const verifiedCount = reviews.filter((review) => review.verified_human).length;
  const spamCount = reviews.filter((review) => review.spam_score >= 0.75).length;
  const filteredCount = reviews.filter((review) => review.is_filtered).length;
  const averageUsefulness =
    reviews.reduce((sum, review) => sum + review.usefulness_score, 0) / totalReviews;

  return {
    review_count: reviews.length,
    verified_human_percent: Number(((verifiedCount / totalReviews) * 100).toFixed(1)),
    likely_spam_percent: Number(((spamCount / totalReviews) * 100).toFixed(1)),
    filtered_percent: Number(((filteredCount / totalReviews) * 100).toFixed(1)),
    average_usefulness: Number(averageUsefulness.toFixed(2)),
    products: db.products.map((product) => summarizeProduct(product, reviews)),
  };
}

function summarizeProduct(product: ProductRecord, reviews: ReviewWithRelations[]) {
  const productReviews = reviews.filter((review) => review.product_id === product.id);
  const total = productReviews.length || 1;

  return {
    product_id: product.id,
    slug: product.slug,
    name: product.name,
    review_count: productReviews.length,
    verified_human_percent: Number(
      ((productReviews.filter((review) => review.verified_human).length / total) * 100).toFixed(1),
    ),
    average_usefulness: Number(
      (
        productReviews.reduce((sum, review) => sum + review.usefulness_score, 0) / total
      ).toFixed(2),
    ),
  };
}
