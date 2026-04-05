import { NextRequest, NextResponse } from "next/server";
import { getVerificationStatus, verifyHuman } from "@/lib/store";

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("userId");

  if (!userId) {
    return NextResponse.json({ error: "userId is required." }, { status: 400 });
  }

  const status = await getVerificationStatus(userId);
  return NextResponse.json({ status });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { user_id?: string };

  if (!body.user_id) {
    return NextResponse.json({ error: "user_id is required." }, { status: 400 });
  }

  const status = await verifyHuman(body.user_id);
  return NextResponse.json({
    status,
    message: "Mock verification completed. Replace this route with World ID production verification later.",
  });
}
