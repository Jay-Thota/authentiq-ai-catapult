import { formatDate, formatPercent, formatScore, getTrustTone } from "@/lib/format";
import type { ReviewWithRelations } from "@/lib/types";

type ReviewCardProps = {
  review: ReviewWithRelations;
  compact?: boolean;
};

export function ReviewCard({ review, compact = false }: ReviewCardProps) {
  const tone = getTrustTone(review);

  return (
    <article className="rounded-[28px] border border-black/10 bg-white p-5 shadow-[0_20px_80px_-40px_rgba(15,23,42,0.35)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${tone.className}`}>
              {tone.label}
            </span>
            {review.verified_human ? (
              <span className="rounded-full border border-sky-300 bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900">
                Verified human
              </span>
            ) : null}
          </div>
          <h3 className="mt-3 text-xl font-semibold text-slate-950">{review.title}</h3>
          <p className="mt-1 text-sm text-slate-500">
            {review.user?.name ?? "Unknown reviewer"} · {formatDate(review.created_at)} · {review.product?.name}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-950 px-4 py-3 text-right text-white">
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Trust score</p>
          <p className="text-2xl font-semibold">{formatPercent(review.trust_score)}</p>
        </div>
      </div>

      <p className={`mt-4 text-sm leading-7 text-slate-700 ${compact ? "line-clamp-4" : ""}`}>{review.body}</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <Metric label="Authenticity" value={formatScore(review.authenticity_score)} />
        <Metric label="Usefulness" value={formatScore(review.usefulness_score)} />
        <Metric label="Spam" value={formatScore(review.spam_score)} />
        <Metric label="Rating" value={`${review.rating}/5`} />
      </div>

      {review.ml?.explanation?.length ? (
        <div className="mt-4 rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">ML explanation</p>
          <ul className="mt-2 space-y-2 text-sm text-slate-600">
            {review.ml.explanation.map((item) => (
              <li key={item}>- {item}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
      <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}
