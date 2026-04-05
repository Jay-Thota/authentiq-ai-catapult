"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ProductRecord, UserRecord } from "@/lib/types";
import { isWorldIdClientConfigured, WorldIdVerifyButton } from "@/components/world-id-verify-button";

type ScorePreview = {
  authenticity_score: number;
  usefulness_score: number;
  spam_score: number;
  duplicate_cluster_id: string | null;
  explanation: string[];
  model_version: string;
};

type ReviewFormProps = {
  users: UserRecord[];
  products: ProductRecord[];
};

export function ReviewForm({ users, products }: ReviewFormProps) {
  const router = useRouter();
  const [selectedUserId, setSelectedUserId] = useState(users[0]?.id ?? "");
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const [title, setTitle] = useState("Desk-friendly mug with one annoying lid issue");
  const [body, setBody] = useState(
    "I use it during two-hour research calls and it keeps coffee warm without scorching it. The app setup was quick, but the lid still feels a little loose in my bag.",
  );
  const [rating, setRating] = useState(4);
  const [preview, setPreview] = useState<ScorePreview | null>(null);
  const [status, setStatus] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedUser = useMemo(
    () => users.find((user) => user.id === selectedUserId) ?? null,
    [selectedUserId, users],
  );

  async function handleVerify() {
    if (!selectedUserId) return;

    setStatus("Verifying reviewer (sandbox)…");
    const response = await fetch("/api/verification/mock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: selectedUserId }),
    });

    if (!response.ok) {
      setStatus("Verification failed.");
      return;
    }

    setStatus("Human verification completed.");
    router.refresh();
  }

  async function handlePreview() {
    setIsSubmitting(true);
    setStatus("Scoring review…");

    const response = await fetch("/api/ml/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: selectedUserId,
        product_id: selectedProductId,
        title,
        body,
        rating,
      }),
    });

    const payload = (await response.json()) as { score?: ScorePreview; error?: string };
    if (!response.ok || !payload.score) {
      setStatus(payload.error ?? "Score preview failed.");
      setIsSubmitting(false);
      return;
    }

    setPreview(payload.score);
    setStatus(`Scored with ${payload.score.model_version}.`);
    setIsSubmitting(false);
  }

  async function handleSubmit() {
    setIsSubmitting(true);
    setStatus("Publishing review…");

    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: selectedUserId,
        product_id: selectedProductId,
        title,
        body,
        rating,
      }),
    });

    const payload = (await response.json()) as { error?: string };
    if (!response.ok) {
      setStatus(payload.error ?? "Review submission failed.");
      setIsSubmitting(false);
      return;
    }

    setStatus("Review submitted and ranked.");
    setPreview(null);
    setIsSubmitting(false);
    router.refresh();
  }

  return (
    <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_24px_90px_-50px_rgba(15,23,42,0.45)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Review intake</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">Verify, score, and publish</h2>
        </div>
        <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
          {selectedUser?.verified_human ? "Verified human ready" : "Verification pending"}
        </span>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Field label="Reviewer">
          <select
            value={selectedUserId}
            onChange={(event) => setSelectedUserId(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none"
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} · {user.verified_human ? "verified" : "pending"}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Product">
          <select
            value={selectedProductId}
            onChange={(event) => setSelectedProductId(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none"
          >
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-4 grid gap-4">
        <Field label="Review title">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none"
          />
        </Field>
        <Field label="Review body">
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={5}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none"
          />
        </Field>
        <Field label="Rating">
          <input
            type="range"
            min={1}
            max={5}
            value={rating}
            onChange={(event) => setRating(Number(event.target.value))}
            className="w-full accent-slate-950"
          />
          <p className="mt-2 text-sm text-slate-600">{rating}/5</p>
        </Field>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <WorldIdVerifyButton
          userId={selectedUserId}
          disabled={isSubmitting}
          onVerified={() => router.refresh()}
          onStatus={setStatus}
        />
        <button
          type="button"
          onClick={handleVerify}
          className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-900 transition hover:border-slate-950"
        >
          {isWorldIdClientConfigured() ? "Quick verify (sandbox)" : "Verify reviewer"}
        </button>
        <button
          type="button"
          onClick={handlePreview}
          disabled={isSubmitting}
          className="rounded-full bg-amber-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:opacity-70"
        >
          Run ML score
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-70"
        >
          Submit review
        </button>
      </div>

      <p className="mt-4 text-sm text-slate-600">{status}</p>

      {preview ? (
        <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Previewed ML output</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <PreviewMetric label="Authenticity" value={preview.authenticity_score.toFixed(2)} />
            <PreviewMetric label="Usefulness" value={preview.usefulness_score.toFixed(2)} />
            <PreviewMetric label="Spam" value={preview.spam_score.toFixed(2)} />
            <PreviewMetric label="Duplicate cluster" value={preview.duplicate_cluster_id ?? "None"} />
          </div>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            {preview.explanation.map((item) => (
              <li key={item}>- {item}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function PreviewMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white bg-white px-4 py-3">
      <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-2 text-base font-semibold text-slate-950">{value}</p>
    </div>
  );
}
