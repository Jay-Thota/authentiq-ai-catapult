"use client";

import {
  IDKitRequestWidget,
  type RpContext,
  orbLegacy,
} from "@worldcoin/idkit";
import { useCallback, useState } from "react";

const APP_ID_RAW = process.env.NEXT_PUBLIC_WORLD_APP_ID;
const RP_ID_RAW = process.env.NEXT_PUBLIC_WORLD_RP_ID;
const ACTION = process.env.NEXT_PUBLIC_WORLD_ID_ACTION ?? "authentiq-review-verify";
const ENV =
  process.env.NEXT_PUBLIC_WORLD_ID_ENV === "staging" ? ("staging" as const) : ("production" as const);

const APP_ID = APP_ID_RAW as `app_${string}` | undefined;
const RP_ID = RP_ID_RAW;

export function isWorldIdClientConfigured(): boolean {
  return Boolean(
    typeof APP_ID_RAW === "string" &&
      APP_ID_RAW.startsWith("app_") &&
      typeof RP_ID_RAW === "string" &&
      RP_ID_RAW.startsWith("rp_"),
  );
}

type WorldIdVerifyButtonProps = {
  userId: string;
  disabled?: boolean;
  onVerified: () => void;
  onStatus: (message: string) => void;
};

export function WorldIdVerifyButton({
  userId,
  disabled,
  onVerified,
  onStatus,
}: WorldIdVerifyButtonProps) {
  const [open, setOpen] = useState(false);
  const [rpContext, setRpContext] = useState<RpContext | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);

  const startWorldVerify = useCallback(async () => {
    if (!APP_ID || !RP_ID) return;

    onStatus("Fetching World ID request signature…");
    const res = await fetch("/api/world/rp-signature", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: ACTION }),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      onStatus(data.error ?? "Could not start World ID (is RP_SIGNING_KEY set?).");
      return;
    }

    const rpSig = (await res.json()) as {
      sig: string;
      nonce: string;
      created_at: number;
      expires_at: number;
    };

    setRpContext({
      rp_id: RP_ID,
      nonce: rpSig.nonce,
      created_at: rpSig.created_at,
      expires_at: rpSig.expires_at,
      signature: rpSig.sig,
    });
    setWidgetKey((k) => k + 1);
    setOpen(true);
    onStatus("Complete verification in the World App…");
  }, [onStatus]);

  if (!isWorldIdClientConfigured()) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void startWorldVerify()}
        disabled={disabled || !userId}
        className="rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-70"
      >
        Verify with World ID
      </button>
      {rpContext && APP_ID ? (
        <IDKitRequestWidget
          key={`${widgetKey}-${rpContext.nonce}`}
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) {
              setRpContext(null);
            }
          }}
          app_id={APP_ID}
          action={ACTION}
          rp_context={rpContext}
          allow_legacy_proofs
          environment={ENV}
          action_description="Verify as a human reviewer"
          preset={orbLegacy({ signal: userId })}
          handleVerify={async (result) => {
            const response = await fetch("/api/world/verify-proof", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                user_id: userId,
                rp_id: RP_ID,
                idkitResponse: result,
              }),
            });
            if (!response.ok) {
              const data = (await response.json().catch(() => ({}))) as {
                error?: string;
                detail?: string;
              };
              const msg =
                [data.error, data.detail].filter(Boolean).join(" — ") || "Backend verification failed";
              throw new Error(msg);
            }
          }}
          onSuccess={() => {
            onStatus("World ID verification completed.");
            onVerified();
            setOpen(false);
            setRpContext(null);
          }}
          onError={(code) => {
            onStatus(`World ID: ${code}`);
          }}
        />
      ) : null}
    </>
  );
}
