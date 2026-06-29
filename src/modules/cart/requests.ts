import http from "@/lib/http";

/** Cart-related API transport. Kept separate from reels requests. */
export async function postAddToCart(productId: string): Promise<void> {
  await http.post<{ ok: boolean }>("/api/cart", {
    body: { productId },
  });
}
