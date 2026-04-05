import { NextResponse } from "next/server";

const VERIFY_URL = "https://developer.world.org/api/v4/verify";

export async function POST(request: Request): Promise<Response> {
  const payload = (await request.json().catch(() => null)) as null | {
    user_id?: string;
    rp_id?: string;
    idkitResponse?: unknown;
  };

  const expectedRpId = process.env.WORLD_RP_ID;

  if (!payload?.rp_id || !payload?.idkitResponse) {
    return NextResponse.json(
      { error: "rp_id and idkitResponse are required." },
      { status: 400 }
    );
  }

  if (expectedRpId && payload.rp_id !== expectedRpId) {
    return NextResponse.json({ error: "Invalid rp_id." }, { status: 400 });
  }

  const portalResponse = await fetch(
    `${VERIFY_URL}/${encodeURIComponent(payload.rp_id)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload.idkitResponse),
    }
  );

  const text = await portalResponse.text();

  if (!portalResponse.ok) {
    return NextResponse.json(
      { error: "Developer Portal verification failed.", detail: text },
      { status: 400 }
    );
  }

  return NextResponse.json({ success: true, detail: text });
}