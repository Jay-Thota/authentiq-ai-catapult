import Link from "next/link";
import { getDashboardSnapshot, getProductSnapshot } from "@/lib/analytics";
import { ReviewCard } from "@/components/review-card";

export default async function Home() {
  const snapshot = await getDashboardSnapshot();
  const product = await getProductSnapshot("echo-brew-smart-mug");
  const trustedReviews = product?.trusted_reviews.slice(0, 2) ?? [];
  const suspiciousReviews = product?.suspicious_reviews.slice(0, 2) ?? [];

  return (
    <div className="space-y-10">
      <section className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="rounded-[40px] border border-white/70 bg-slate-950 px-8 py-10 text-white shadow-[0_30px_100px_-50px_rgba(15,23,42,0.8)]">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-amber-300">Review trust platform</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-semibold leading-[1.05] sm:text-6xl">
            Trusted reviews first. Spam and duplicates deprioritized.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            Verify real humans, score authenticity and usefulness with ML, and give shoppers a clear signal—without rebuilding your catalog.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="rounded-full bg-amber-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-200">
              Open operations
            </Link>
            <Link href="/products/echo-brew-smart-mug" className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:border-white/50">
              See storefront view
            </Link>
          </div>
        </div>

        <div className="grid gap-4">
          <StatCard label="Reviews analyzed" value={String(snapshot.analytics.review_count)} hint="Live metrics from your connected catalog sample" />
          <StatCard label="Verified-human share" value={`${snapshot.analytics.verified_human_percent}%`} hint="World ID or your own verification provider" />
          <StatCard label="Risk flagged" value={`${snapshot.analytics.likely_spam_percent}%`} hint="ML + near-duplicate clustering" />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          "Verify reviewers with World ID or instant sandbox verification.",
          "Submit reviews and preview authenticity, usefulness, and spam scores.",
          "Trusted content surfaces first; suspicious clusters stay visible for moderation.",
        ].map((item) => (
          <div key={item} className="rounded-[28px] border border-slate-200 bg-white p-6">
            <p className="text-lg font-medium leading-8 text-slate-800">{item}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[32px] border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Before</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">Raw review stream</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            Shoppers see everything mixed together: real feedback, low-value hype, and near-duplicate spam.
          </p>
          <div className="mt-5 space-y-4">
            {[...trustedReviews, ...suspiciousReviews].slice(0, 3).map((review) => (
              <ReviewCard key={review.id} review={review} compact />
            ))}
          </div>
        </div>

        <div className="rounded-[32px] border border-emerald-200 bg-emerald-50/60 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">After</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">Trusted human reviews first</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            Verified-human reviews with strong authenticity and usefulness scores rise to the top, while suspicious clusters are isolated.
          </p>
          <div className="mt-5 space-y-4">
            {trustedReviews.map((review) => (
              <ReviewCard key={review.id} review={review} compact />
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-[32px] border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Platform</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950">Everything operators need in one place</h2>
          </div>
          <Link href="/admin" className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:border-slate-950">
            Analytics
          </Link>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <FeatureCard title="Human verification" copy="World ID when configured, plus a one-click path for sandbox and sales demos." />
          <FeatureCard title="ML scoring" copy="Authenticity, usefulness, and spam signals with transparent explanations per review." />
          <FeatureCard title="Duplicate intelligence" copy="Near-duplicates cluster together so moderators can act without hiding real dissent." />
          <FeatureCard title="API-first" copy="JSON endpoints for products, reviews, trust labels, and score previews—ready for web or internal tools." />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {snapshot.products.map((product) => (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="rounded-[28px] border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-[0_20px_60px_-40px_rgba(15,23,42,0.5)]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{product.category}</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-950">{product.name}</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">{product.description}</p>
            <p className="mt-5 text-sm font-semibold text-slate-900">
              ${product.price}
            </p>
          </Link>
        ))}
      </section>
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className="mt-3 text-4xl font-semibold text-slate-950">{value}</p>
      <p className="mt-3 text-sm leading-7 text-slate-600">{hint}</p>
    </div>
  );
}

function FeatureCard({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="rounded-[26px] border border-slate-200 bg-slate-50 px-5 py-6">
      <h3 className="text-lg font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-7 text-slate-600">{copy}</p>
    </div>
  );
}
