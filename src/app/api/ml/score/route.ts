import { NextRequest, NextResponse } from "next/server";
import { generateFallbackScore } from "@/lib/ml";
import { scoreReviewWithMl } from "@/lib/ml-python";
import { readDatabase } from "@/lib/store";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    product_id?: string;
    title?: string;
    body?: string;
    rating?: number;
    user_id?: string;
  };

  if (!body.product_id || !body.title || !body.body || typeof body.rating !== "number" || !body.user_id) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const db = await readDatabase();
  const submission = {
    user_id: body.user_id,
    product_id: body.product_id,
    title: body.title,
    body: body.body,
    rating: body.rating,
  };

  const score =
    process.env.DISABLE_PYTHON_ML === "1"
      ? generateFallbackScore(submission, db.reviews)
      : await scoreReviewWithMl(submission, db.reviews);

  return NextResponse.json({ score });
}
