import { getDashboardSnapshot } from "@/lib/analytics";

export default async function AdminPage() {
  const snapshot = await getDashboardSnapshot();
  const duplicateClusters = snapshot.reviews
    .filter((review) => review.duplicate_cluster_id)
    .reduce<Record<string, number>>((accumulator, review) => {
      accumulator[review.duplicate_cluster_id ?? "unknown"] =
        (accumulator[review.duplicate_cluster_id ?? "unknown"] ?? 0) + 1;
      return accumulator;
    }, {});

  return (
    <div className="space-y-8">
      <section className="rounded-[34px] border border-slate-200 bg-white p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Admin analytics</p>
        <h1 className="mt-2 text-4xl font-semibold text-slate-950">Marketplace trust telemetry</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
          Verified-human share, spam risk, usefulness quality, and duplicate clustering—at a glance across your catalog.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <MetricCard label="Review count" value={String(snapshot.analytics.review_count)} />
          <MetricCard label="Verified-human reviews" value={`${snapshot.analytics.verified_human_percent}%`} />
          <MetricCard label="Likely spam" value={`${snapshot.analytics.likely_spam_percent}%`} />
          <MetricCard label="Average usefulness" value={snapshot.analytics.average_usefulness.toFixed(2)} />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[34px] border border-slate-200 bg-white p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">By product</p>
          <div className="mt-4 overflow-hidden rounded-[28px] border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Reviews</th>
                  <th className="px-4 py-3 font-semibold">Verified-human %</th>
                  <th className="px-4 py-3 font-semibold">Avg usefulness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {snapshot.analytics.products.map((product) => (
                  <tr key={product.product_id}>
                    <td className="px-4 py-4 font-medium text-slate-950">{product.name}</td>
                    <td className="px-4 py-4 text-slate-600">{product.review_count}</td>
                    <td className="px-4 py-4 text-slate-600">{product.verified_human_percent}%</td>
                    <td className="px-4 py-4 text-slate-600">{product.average_usefulness.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[34px] border border-slate-200 bg-white p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Comparison toggle</p>
            <div className="mt-4 inline-flex rounded-full border border-slate-200 bg-slate-50 p-1">
              <span className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white">All reviews</span>
              <span className="px-4 py-2 text-sm font-semibold text-slate-500">Verified-human only</span>
            </div>
            <p className="mt-4 text-sm leading-7 text-slate-600">
              The UI is structured so a moderator can compare all reviews against verified-human-only views without changing the backend contract.
            </p>
          </div>

          <div className="rounded-[34px] border border-rose-200 bg-rose-50/70 p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-rose-700">Duplicate clusters</p>
            <div className="mt-4 space-y-3">
              {Object.entries(duplicateClusters).map(([cluster, count]) => (
                <div key={cluster} className="rounded-2xl border border-rose-200 bg-white/80 px-4 py-4">
                  <p className="text-sm font-semibold text-slate-950">{cluster}</p>
                  <p className="mt-1 text-sm text-slate-600">{count} suspicious reviews grouped together</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-5 py-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}
