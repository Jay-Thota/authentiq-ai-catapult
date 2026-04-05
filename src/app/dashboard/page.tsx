import { ReviewCard } from "@/components/review-card";
import { ReviewForm } from "@/components/review-form";
import { getDashboardSnapshot } from "@/lib/analytics";

export default async function DashboardPage() {
  const snapshot = await getDashboardSnapshot();
  const verifiedReviews = snapshot.reviews.filter((review) => review.verified_human);
  const suspiciousReviews = snapshot.reviews.filter((review) => review.is_filtered);

  return (
    <div className="space-y-8">
      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[34px] border border-slate-200 bg-white p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Operations</p>
          <h1 className="mt-2 text-4xl font-semibold text-slate-950">Review trust overview</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
            Submit and verify reviews, preview ML scores, and monitor the full feed alongside verified and flagged content.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <DashboardMetric label="All reviews" value={String(snapshot.analytics.review_count)} />
            <DashboardMetric label="Verified-human reviews" value={String(verifiedReviews.length)} />
            <DashboardMetric label="Likely spam" value={`${snapshot.analytics.likely_spam_percent}%`} />
            <DashboardMetric label="Average usefulness" value={snapshot.analytics.average_usefulness.toFixed(2)} />
          </div>
        </div>

        <ReviewForm users={snapshot.users} products={snapshot.products} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <SectionIntro title="All reviews" copy="Full catalog, sorted by composite trust score." />
          {snapshot.reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>

        <div className="space-y-6">
          <div className="space-y-4">
            <SectionIntro title="Verified human reviews" copy="From reviewers who completed human verification." />
            {verifiedReviews.map((review) => (
              <ReviewCard key={review.id} review={review} compact />
            ))}
          </div>

          <div className="space-y-4">
            <SectionIntro title="Filtered suspicious reviews" copy="High-spam or near-duplicate reviews isolated for moderation." />
            {suspiciousReviews.map((review) => (
              <ReviewCard key={review.id} review={review} compact />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function DashboardMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-5 py-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function SectionIntro({ title, copy }: { title: string; copy: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{title}</p>
      <p className="mt-2 text-sm leading-7 text-slate-600">{copy}</p>
    </div>
  );
}
