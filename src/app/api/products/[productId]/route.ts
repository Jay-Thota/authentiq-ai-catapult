import { NextResponse } from "next/server";
import { getProductSnapshot } from "@/lib/analytics";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  const { productId } = await params;
  const snapshot = await getProductSnapshot(productId);

  if (!snapshot) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  return NextResponse.json(snapshot);
}
