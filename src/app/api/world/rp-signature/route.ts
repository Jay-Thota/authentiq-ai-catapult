import { NextResponse } from "next/server";
import { signRequest } from "@worldcoin/idkit-core/signing";

export async function POST(request: Request): Promise<Response> {
  const signingKeyHex = process.env.RP_SIGNING_KEY;
  if (!signingKeyHex) {
    return NextResponse.json(
      { error: "RP signing is not configured (RP_SIGNING_KEY)." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { action?: string };
  const action =
    body.action ??
    process.env.WORLD_ID_ACTION ??
    process.env.NEXT_PUBLIC_WORLD_ID_ACTION;

  if (!action || typeof action !== "string") {
    return NextResponse.json({ error: "action is required." }, { status: 400 });
  }

  const { sig, nonce, createdAt, expiresAt } = signRequest({
    signingKeyHex,
    action,
  });

  return NextResponse.json({
    sig,
    nonce,
    created_at: createdAt,
    expires_at: expiresAt,
  });
}