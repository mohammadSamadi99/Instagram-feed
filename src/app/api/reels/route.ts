import { NextResponse } from "next/server";
import type { Reel, ReelsPage } from "@/modules/reels";

/**
 * Mock reels API. In production these video URLs would be CDN/adaptive-bitrate
 * (HLS/DASH) endpoints; the client code (media window, preload) is identical
 * regardless of source. We cycle a small pool of stable, CORS-friendly CC0
 * clips — reuse means the browser caches them, which mirrors what a real CDN
 * does for unique content.
 */

// Cloudinary's public demo CDN — proper CDN with CORS + Range support, so these
// never 403/CORS-fail like the old Google test bucket did. A varied pool of
// distinct clips (no repeats) cycled across all reels.
//
// The transform `q_auto,w_480,du_8` is delivered by the CDN, not the client:
//   q_auto — content-aware quality compression (large size reduction)
//   w_480  — scale to 480px wide (plenty for a phone-frame feed)
//   du_8   — trim to 8s (reels loop, so the full clip isn't needed)
// This keeps clips small/fast. Video sizing is a CDN concern, not a frontend
// one — the same source serves a light 480p loop here and full quality
// elsewhere. (Network-adaptive delivery would be HLS via sp_auto + hls.js; see
// README. q_auto optimizes the content, it does not measure bandwidth.)
const CLOUDINARY = "https://res.cloudinary.com/demo/video/upload";
const TRANSFORM = "q_auto,w_480,du_8";
const VIDEO_POOL = [
  `${CLOUDINARY}/${TRANSFORM}/dog.mp4`,
  `${CLOUDINARY}/${TRANSFORM}/sea_turtle.mp4`,
  `${CLOUDINARY}/${TRANSFORM}/elephants.mp4`,
  `${CLOUDINARY}/${TRANSFORM}/snow_horses.mp4`,
  `${CLOUDINARY}/${TRANSFORM}/race_road_car.mp4`,
  `${CLOUDINARY}/${TRANSFORM}/glide-over-coastal-beach.mp4`,
  `${CLOUDINARY}/${TRANSFORM}/bumblebee.mp4`,
];

const PRODUCTS = [
  { name: "Aurora Wireless Headphones", price: 129.99 },
  { name: "Nimbus Running Shoes", price: 89.5 },
  { name: "Solace Ceramic Mug", price: 24.0 },
  { name: "Vanta Mechanical Keyboard", price: 159.0 },
  { name: "Lumen Desk Lamp", price: 49.99 },
  { name: "Drift Canvas Backpack", price: 74.25 },
  { name: "Pulse Smartwatch", price: 199.0 },
  { name: "Ember Scented Candle", price: 18.5 },
];

const AUTHORS = [
  "@maya.makes",
  "@studio.north",
  "@thedailycarry",
  "@brewbar",
  "@runclub",
  "@desktopia",
];

const TOTAL = 60;
const DEFAULT_LIMIT = 8;

function buildReel(index: number): Reel {
  const product = PRODUCTS[index % PRODUCTS.length];
  const video = VIDEO_POOL[index % VIDEO_POOL.length];
  // Deterministic "out of stock" sprinkle: every 7th item.
  const inStock = index % 7 !== 0;

  return {
    id: `reel-${index}`,
    videoUrl: video,
    posterUrl: `https://picsum.photos/seed/reel-${index}/450/800`,
    title: `${product.name} in action`,
    description:
      "Real-world demo — swipe up for the next clip. Tap the product to add it to your cart.",
    author: AUTHORS[index % AUTHORS.length],
    likeCount: 1200 + ((index * 37) % 9000),
    commentCount: 40 + ((index * 13) % 800),
    product: {
      id: `product-${index}`,
      name: product.name,
      price: product.price,
      image: `https://picsum.photos/seed/product-${index}/200/200`,
      inStock,
    },
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cursor = Number(searchParams.get("cursor") ?? "0");
  const limit = Number(searchParams.get("limit") ?? String(DEFAULT_LIMIT));

  const start = Number.isFinite(cursor) && cursor > 0 ? cursor : 0;
  const end = Math.min(start + limit, TOTAL);

  const data: Reel[] = [];
  for (let i = start; i < end; i++) data.push(buildReel(i));

  const nextCursor = end < TOTAL ? end : null;
  const payload: ReelsPage = { data, nextCursor };

  // Simulate network latency so loading states are visible.
  await new Promise((resolve) => setTimeout(resolve, 350));

  return NextResponse.json(payload, {
    headers: {
      // The feed is read-heavy and cacheable: identical pages for ~everyone.
      // At scale this is a CDN cache hit, not an origin query. In Next 16 the
      // modern path is Cache Components / `use cache` with cacheLife profiles.
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
