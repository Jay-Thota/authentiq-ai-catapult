import { notFound } from "next/navigation";
import { ReviewCard } from "@/components/review-card";
import { getProductSnapshot } from "@/lib/analytics";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const snapshot = await getProductSnapshot(slug);

  if (!snapshot) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-[34px] border border-slate-200 bg-white p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{snapshot.product.category}</p>
          <h1 className="mt-2 text-4xl font-semibold text-slate-950">{snapshot.product.name}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">{snapshot.product.description}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Pill label="Raw reviews" value={String(snapshot.comparison.raw_count)} />
            <Pill label="Trusted reviews" value={String(snapshot.comparison.trusted_count)} />
            <Pill label="Suspicious" value={String(snapshot.comparison.suspicious_count)} tone="rose" />
          </div>
        </div>

        <div className="rounded-[34px] border border-emerald-200 bg-emerald-50/80 p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">Shopper view</p>
          <h2 className="mt-2 text-3xl font-semibold text-slate-950">Trusted reviews surface first</h2>
          <p className="mt-4 text-sm leading-7 text-slate-700">
            Shoppers see verified, high-signal reviews first. Everything else remains available for moderation and audit.
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <SectionTitle title="Trusted reviews" copy="Ranked by verification status, authenticity, and usefulness." />
          {snapshot.trusted_reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
        <div className="space-y-4">
          <SectionTitle title="Full feed" copy="Unfiltered chronological reviews for comparison." />
          {snapshot.reviews.map((review) => (
            <ReviewCard key={review.id} review={review} compact />
          ))}
        </div>
      </section>

      <section className="rounded-[34px] border border-rose-200 bg-rose-50/80 p-7">
        <SectionTitle title="Suspicious cluster view" copy="Duplicate and spam-heavy reviews isolated for moderators." />
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {snapshot.suspicious_reviews.map((review) => (
            <ReviewCard key={review.id} review={review} compact />
          ))}
        </div>
      </section>
    </div>
  );
}

function Pill({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: string;
  tone?: "slate" | "rose";
}) {
  const toneClasses =
    tone === "rose"
      ? "border-rose-300 bg-rose-100 text-rose-900"
      : "border-slate-200 bg-slate-50 text-slate-900";

  return (
    <div className={`rounded-full border px-4 py-2 ${toneClasses}`}>
      <span className="text-xs font-semibold uppercase tracking-[0.2em]">{label}</span>
      <span className="ml-3 text-sm font-semibold">{value}</span>
    </div>
  );
}

function SectionTitle({ title, copy }: { title: string; copy: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{title}</p>
      <p className="mt-2 text-sm leading-7 text-slate-600">{copy}</p>
    </div>
  );
}
