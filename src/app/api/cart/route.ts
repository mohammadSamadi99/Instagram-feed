import { NextResponse } from "next/server";

/**
 * Mock "add to cart" endpoint. Fails ~12% of the time so the client's optimistic
 * update + rollback path is exercisable. A real endpoint would persist server-side.
 */
export async function POST() {
  await new Promise((resolve) => setTimeout(resolve, 400));

  if (Math.random() < 0.12) {
    return NextResponse.json(
      { ok: false, error: "Could not add to cart. Please try again." },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true });
}
