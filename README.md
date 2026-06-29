# Reels Commerce Feed

A production-minded, TikTok-style vertical reels feed with integrated commerce,
built with Next.js 16 + TypeScript. The brief is small, but I structured it as
the seed of a real product: the kind of architecture I'd want if the app kept
growing. Where I made tradeoffs for the deadline, I've called them out at the end
rather than hiding them.

## Run it

```bash
pnpm install
pnpm run dev      # http://localhost:3000
pnpm run build    # production build (Turbopack + React Compiler)
```

No backend or env setup required — the mock API ships as Next route handlers.

## Stack & why

- **Next.js 16 (App Router) + TypeScript (strict)** — RSC, edge-cacheable route
  handlers, and streaming are exactly the primitives the "scale to millions"
  question needs (see _Scaling_). Strict mode because a typed data layer is most
  of the value.
- **TanStack Query** — owns all **server state** (the feed): caching, request
  dedup, retries, pagination. Components never hand-roll fetch/cache logic.
- **TanStack Virtual** — the feed is windowed so we never mount 50+ full-screen
  containers.
- **Redux Toolkit** — owns **client state** (the cart), and here it's justified
  by need, not demonstration: the cart is reducer-shaped logic read in many
  disconnected places, with clean seams for persistence and optimistic updates.
- **Tailwind CSS v4** — a deliberate design system via `@theme` tokens.
- **React Compiler (stable in Next 16)** — auto-memoization; see _Performance_.

## Architecture

### Feature-module structure

Organized **by feature, not by file type** — everything for one capability lives
together, so the app scales by adding modules rather than growing parallel
`components/`, `hooks/`, `slices/` folders.

```
src/
  app/         composition root — layout, providers, pages, mock API routes
  modules/
    reels/     feed: query hook, active-detection, media-window, components
    cart/      slice, persistence middleware, selectors, hooks, components
  components/  shared primitives (states, icons, toast)
  layouts/     AppShell — header, cart badge, drawer
  lib/         cross-cutting infra: http facade, store, formatting
```

Each module exposes a **public surface through a barrel (`index.ts`)**. Pages
compose modules; modules never depend on pages. That one-directional dependency
keeps coupling low as the app grows.

### State partitioned by its nature

State isn't one thing, so it doesn't live in one place:

- **Server state → TanStack Query.** The paginated feed. Cached, deduped, retried.
- **Client state → Redux.** The cart only. Server data never enters Redux.
- **Ephemeral UI state → local component state.** The active reel index lives in
  the feed, driven by an IntersectionObserver — it doesn't belong in a global store.

### Layered data flow

```
component → query hook → request fn → http facade → fetch
```

The messy parts are contained at the edges: `lib/http` is a thin typed facade
over `fetch`; `modules/reels/requests.ts` is the transport boundary that unwraps
the API envelope. Components only ever see clean domain models.

## The hard parts

### Robust active-video detection (`useActiveReel`)

A single `IntersectionObserver` watches every mounted item. Detection is
**threshold + ratio based, not scroll-math based**, so it's correct at the top
and bottom boundaries with no off-by-one. When several items report intersecting
during a fast flick, the one with the highest intersection ratio (closest to
filling the viewport) wins. Updates are `requestAnimationFrame`-guarded so a
scroll burst doesn't thrash React state.

### Video memory: two nested windows

This is the core insight. **List virtualization and video memory are two
different problems.**

- The **virtualization window** (TanStack Virtual, small overscan) controls which
  _containers_ are in the DOM.
- A tighter **media window** (`useVideoWindow`, `active ± 1`) controls which of
  those containers get a real `<video>` element with a `src`. Everything else
  renders a poster `<img>` — no buffering, no memory.

So mounted `<video>` elements stay at ~3 regardless of feed length, and only the
active one plays. Memory is **O(window), not O(feed)** — the answer to "50+ items"
and "millions of users".

### Data fetching

`useInfiniteQuery` with cursor-based pagination. Caching and request dedup come
from Query (same key in-flight = one request). The "load next page" trigger fires
when the active reel nears the end and is **guarded** (`hasNextPage` +
`!isFetchingNextPage`) so a fast scroll can't fire duplicate `fetchNextPage`
calls. Race handling here is last-write-wins by query key; true request
_cancellation_ would mean wiring `AbortSignal` through the `queryFn`, which an
append-only paginated feed doesn't need.

### Optimistic cart with rollback

`useAddToCart` dispatches the cart update immediately (instant UI), then confirms
with the mock API. On failure it rolls the item back and surfaces a toast. The
mock `POST /api/cart` fails ~12% of the time so this path is actually
exercisable. The reel "like" reuses the same optimistic muscle.

### Cart persistence

`localStorage` is the durable source of truth; the store is hydrated from it at
boot and a debounced subscribe-middleware writes changes back. Swapping in a real
cart API later touches only the thunk — the UI and reducers don't change.

## Performance

- **Virtualization** for the feed; **media window** for video memory.
- **React Compiler (stable, enabled)** handles component memoization with zero
  manual code. The story is "the compiler memoizes; I reach for manual
  memoization only where it can't" — e.g. referential stability across the store
  boundary. Cart reads go through **memoized selectors**, so a cart-badge update
  doesn't ripple into the feed.
- Tradeoff worth noting: enabling the React Compiler forces a Babel pass, so
  builds are slightly slower than pure Turbopack. For this app that's a fine
  trade for the cleaner, memo-free component code.

## Design system

Tailwind v4 `@theme` tokens describe **the UI** (`primary`, `surface`,
`success`, `danger`, `muted`, …) — never business concepts. Domain meaning maps
onto these system tokens **in the feature layer** (e.g. "out of stock" → `muted`
in `ProductCard`), so the design system stays domain-agnostic and reusable.

## Mock data

Reels come from `GET /api/reels?cursor=&limit=`, returning a `{ data, nextCursor }`
envelope with a deterministic 60-item dataset (every 7th product is out of stock,
so that state is visible immediately). The response sets
`Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.

Videos are served from Cloudinary's public demo CDN — a varied pool of distinct
clips cycled across all reels. A CDN-backed host avoids the CORS/403 failures of
ad-hoc test buckets and supports Range requests for seeking/preloading. Each URL
carries a CDN transform (`q_auto,w_480,du_8`) so clips are delivered small and
fast — content-aware quality, 480px wide, trimmed to 8s (reels loop anyway).
Video sizing is a CDN concern, not a frontend one: the same source serves a light
480p loop here and full quality elsewhere. If a clip fails to load, that slot
gracefully falls back to its poster image.

Note: `q_auto` optimizes the _content_, it does not measure bandwidth. True
network-adaptive delivery is adaptive bitrate streaming (HLS via Cloudinary's
`sp_auto` streaming profile + an `.m3u8` URL and an hls.js player) — that's the
"adaptive bitrate" mechanism referenced in _Scaling_, and the natural next
increment if the feed needed to adapt to connection speed in real time.

## Scaling to millions of users

Framing: **reads dominate and reads are cacheable.** Push them to the edge; keep
origin compute for the small dynamic surface (cart, personalization).

- **The feed barely hits origin.** The shell renders as an RSC; feed data is
  served from cacheable route handlers. Page 1 is identical bytes for ~everyone,
  so at scale it's a CDN cache hit, not a query. (The modern Next 16 path is
  Cache Components / `use cache` with `cacheLife` profiles; the `Cache-Control`
  header here demonstrates the same idea with the simplest mechanism.)
- **Video is the real cost, and it's the CDN's job.** Clips served via CDN with
  adaptive bitrate (HLS/DASH). The client media window bounds per-user buffering
  to ~3 clips regardless of feed length.
- **Next levers:** RSC (less JS shipped ×1M devices), streaming SSR + Suspense,
  edge runtime for read APIs, ISR/`revalidate`.
- **Where it stops being a frontend problem:** personalized ranking →
  recommendation service + Redis behind the API; cart/checkout → the genuinely
  dynamic per-user write path, a small fraction of traffic that scales
  independently; likes/views → fire-and-forget to a queue, eventually consistent.

## Decisions under the deadline (what I'd do with more time)

Built to be good, not just complete — but scoped honestly:

- **shadcn/ui for commodity chrome.** I hand-built the cart drawer and toasts.
  In a longer pass I'd swap them for shadcn's Radix-based `Sheet`/`Toast` for
  battle-tested focus-trapping and a11y, keeping the hand-built work on the parts
  being evaluated (feed, video, active-detection).
- **Comments & share are mocked** (toasts, not a backend) — deliberate scope per
  the brief's "engineering thinking over feature completeness".
- **Deep links.** A `/reel/[id]` route would make individual reels shareable;
  I left the active reel out of the URL because a feed that rewrites the URL on
  every scroll is the wrong UX.
- **Richer error differentiation** and a fuller accessibility pass (the drawer is
  modal + Escape-closable; a complete pass would add focus-trapping and roving
  focus on the action rail).

None of these are missing by accident — they're the next increments, traded
against time, on top of a structure that's ready for them.
