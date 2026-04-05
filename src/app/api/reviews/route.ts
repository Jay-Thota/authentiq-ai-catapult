import { NextRequest, NextResponse } from "next/server";
import { createReview, listReviews } from "@/lib/store";

export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("productId") ?? undefined;
  const reviews = await listReviews(productId);
  return NextResponse.json({ reviews });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    user_id?: string;
    product_id?: string;
    title?: string;
    body?: string;
    rating?: number;
  };

  if (!body.user_id || !body.product_id || !body.title || !body.body || typeof body.rating !== "number") {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  try {
    const review = await createReview({
      user_id: body.user_id,
      product_id: body.product_id,
      title: body.title,
      body: body.body,
      rating: body.rating,
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create review." },
      { status: 400 },
    );
  }
}
