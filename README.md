# Reels Commerce Feed

A production-minded, TikTok-style vertical reels feed with integrated commerce,
built with **Next.js 16 + TypeScript**. The brief is small, but it's structured
as the seed of a real product — the architecture is what I'd want if the app
kept growing. Where I made a deliberate trade-off, it's called out rather than
hidden, because the brief explicitly asks for _architecture, trade-offs, and
decisions_.

---

## Run it

```bash
pnpm install
pnpm run dev        # http://localhost:3000
pnpm run build      # production build (Turbopack + React Compiler)
pnpm run lint       # ESLint 9 (flat config, eslint-config-next)
```

No backend or env setup required — the mock API ships as Next route handlers.

---

## Stack

| Concern        | Choice                        | Why                                                                                                   |
| -------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------- |
| Framework      | Next.js 16 (App Router)       | RSC, edge-cacheable route handlers, streaming — the primitives the "scale to millions" question needs |
| Language       | TypeScript (strict)           | A typed data layer is most of the value                                                               |
| Server state   | TanStack Query                | Caching, request dedup, retries, pagination                                                           |
| List windowing | TanStack Virtual              | Never mount 50+ full-screen containers                                                                |
| Client state   | Redux Toolkit                 | The cart: reducer-shaped logic, read in many places                                                   |
| UI primitives  | Radix UI (Dialog, Toast)      | Accessible overlays I own and style, no runtime lock-in                                               |
| Styling        | Tailwind CSS v4               | A deliberate design-token system via `@theme`                                                         |
| Compiler       | React Compiler (stable)       | Auto-memoization; see _Performance_                                                                   |
| Linting        | ESLint 9 + eslint-config-next | Enforced consistency and Next/React best practices                                                    |

---

## Architecture

### Feature-module structure

Organized **by feature, not by file type**. Everything for one capability lives
together, so the app scales by adding modules instead of growing parallel
`components/` / `hooks/` / `slices/` trees.

```
src/
  app/                  composition root — layout, providers, pages, mock API
    api/reels/route.ts  GET /api/reels?cursor=&limit=  (cacheable feed)
    api/cart/route.ts   POST /api/cart  (~12% failure → exercises rollback)
  modules/
    reels/              the feed capability
      components/        ReelFeed, ReelItem, ReelVideo, ReelActions,
                         ProductCard, CommentDrawer
      hooks/             useReelsFeed, useActiveReel, useVideoWindow
      requests.ts        transport boundary (unwraps the API envelope)
      types.ts           Reel, Product, ReelsPage, Comment
      constants.ts       feed tuning + mock comment pool
      index.ts           public surface (barrel)
    cart/               the cart capability
      cartSlice.ts       add / remove / setQuantity / clear / hydrate
      cartMiddleware.ts  debounced localStorage persistence
      selectors.ts       memoized: items, count, total
      hooks/             useCart (facade), useAddToCart (optimistic)
      requests.ts        cart transport (kept separate from reels)
      components/         CartBadge, CartDrawer, CartItem
      types.ts           CartProduct, CartLineItem, CartState
      index.ts           public surface (barrel)
  components/
    ui/                  reusable primitives: Button, IconButton, Input,
                         Sheet (Radix), Spinner
    icons/               Heart, Comment, Share, Cart
    ErrorBoundary.tsx    catches render errors below the shell
    Toast.tsx            app-wide notifications (Radix Toast)
  layouts/AppShell.tsx   header + cart badge + drawer host
  lib/
    http/                typed fetch facade (single transport boundary)
    store/               configureStore, typed hooks
    hooks/               cross-cutting: useSwipeDown (drag-to-dismiss)
    utils/               price formatting, helpers
```

Each module exposes a **public surface through a barrel (`index.ts`)**. Pages
and the shell compose modules; modules never import from pages, and the two
feature modules never import each other's internals. That one-directional
dependency graph is what keeps coupling low as the app grows.

### Separation of concerns

The codebase is layered so each file has one reason to change:

- **Transport** (`lib/http`) — the only place that touches `fetch`. Knows about
  HTTP, knows nothing about the domain.
- **Requests** (`modules/*/requests.ts`) — knows endpoints and the response
  envelope; unwraps it so the rest of the app sees clean domain models. Knows
  nothing about React.
- **Hooks** (`modules/*/hooks`) — own data fetching, caching, and derived state.
  This is where server/client state lives.
- **Components** — presentational. They receive clean models and callbacks and
  render. The container/presentational split is explicit: `ReelFeed` wires the
  data and windowing; `ReelItem` / `ReelVideo` just render what they're given.

The data flow is one direction: `component → hook → request → http → fetch`.

### Coupling & cohesion — the decisions

This was a primary design focus, not an afterthought:

- **High cohesion inside modules.** A reader who opens `modules/cart` finds the
  slice, its persistence, its selectors, its hooks, and its components in one
  place — everything that changes together lives together.
- **Low coupling between modules.** `reels` and `cart` communicate only through
  typed public barrels and the Redux store; neither reaches into the other's
  files. You could delete `reels` and `cart` would still compile.
- **Stable shared kernel.** `lib/` and `components/ui` are the dependencies
  everything leans on, so they're kept small, generic, and domain-free. A
  primitive like `Button` knows nothing about reels or carts.
- **Dependency direction is enforced by structure**, not convention alone:
  feature → shared kernel → framework. Nothing points back up.

### Lumper / splitter hybrid

A deliberate middle path rather than dogma in either direction:

- **Split** where a unit has a single clear responsibility and is reused or
  tested in isolation — the three reel hooks (`useReelsFeed`, `useActiveReel`,
  `useVideoWindow`) are separate because each answers one question (what data?
  which reel is active? which videos get a real element?). Same for the UI
  primitives and the icon set.
- **Lump** where splitting would only scatter tightly-coupled logic — `ReelItem`
  keeps its gesture handling (single-tap pause, double-tap like, heart-flash) in
  one component because that state is meaningless apart from the item it drives.
  The cart slice keeps all its reducers together because they share one shape.

The rule of thumb applied throughout: _split on responsibility, lump on
cohesion._ A hook that does one thing gets its own file; state that only makes
sense together stays together.

---

## State management — the deliberate partition

State isn't one thing, so it doesn't live in one place:

| State                                      | Home                                   | Why                                                                                                                                                  |
| ------------------------------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reels feed (paginated)                     | **TanStack Query**                     | Remote data: cached, deduped, retried; identical for everyone, so it's cacheable                                                                     |
| Cart (items, qty, totals)                  | **Redux Toolkit**                      | Real client state, reducer-shaped, read in many disconnected places (product card, header badge, drawer) → answers the brief's "avoid prop drilling" |
| Active reel index                          | **Local state** (IntersectionObserver) | Ephemeral UI — doesn't belong in a global store                                                                                                      |
| Per-reel UI (paused, liked, comments open) | **Local state in `ReelItem`**          | Scoped to one item; lifting it would add coupling for nothing                                                                                        |

Redux is scoped to client state only — server data never enters the store, which
is what keeps the feed cacheable. The "global store is justified by need" here:
the cart genuinely is reducer-shaped logic consumed in several places, unlike a
store added just to demonstrate one.

---

## The hard parts

### Robust active-video detection (`useActiveReel`)

A single `IntersectionObserver` watches every mounted item. Detection is
**threshold + ratio based, not scroll-math based**, so it's correct at the top
and bottom boundaries with no off-by-one. When several items report intersecting
during a fast flick, the highest intersection ratio wins (the one closest to
filling the viewport). Updates are `requestAnimationFrame`-guarded so a scroll
burst doesn't thrash React state, and the observer's recompute has no `activeIndex`
dependency, so it isn't torn down and rebuilt on every scroll step.

### Video memory & playback strategy

This is the core of the project, and the playback rules are layered:

**Two nested windows.** List virtualization and video memory are different
problems:

- The **virtualization window** (TanStack Virtual, small overscan) controls which
  _containers_ are in the DOM.
- A tighter **media window** (`useVideoWindow`, `active ± 1`) controls which of
  those containers get a real `<video>` with a `src`. Everything else renders a
  poster image — no buffering, no memory. So mounted `<video>` elements stay at
  ~3 regardless of feed length, and memory is **O(window), not O(feed)**.

**Playback is the single source of truth in `ReelVideo`.** A video plays only
when it is `active && !paused && !interrupted`:

- **One at a time** — only the active reel plays; neighbours preload (`preload`
  role) but stay paused and reset to `currentTime = 0`.
- **Pause on tab blur** — a `visibilitychange` listener pauses the video when the
  browser tab is hidden and resumes it (if it should play) when focus returns, so
  we never burn CPU/battery playing into a hidden tab.
- **Manual pause** — a single tap toggles pause and shows a play overlay.
- **Silent interruption** — when the comment drawer opens over a reel, the video
  pauses _without_ the overlay (it's interrupted, not user-paused), and resumes
  on close.
- **Graceful failure** — if a clip fails to load, the slot falls back to its
  poster image instead of a black frame.

### Gestures (`ReelItem` + `useSwipeDown`)

- **Single vs double tap** are disambiguated with a timer: a single tap waits the
  double-tap window before committing to "pause", and a double-tap cancels that
  pending pause, toggles the like, and fires a positioned heart-flash animation.
- **Drag-to-dismiss** sheets (`useSwipeDown`) animate the panel transform
  directly via refs — no React re-renders during the drag, so it stays smooth —
  and either slide off-screen past the threshold or spring back.

### Data fetching

`useInfiniteQuery` with cursor pagination. Caching and request dedup come from
Query (same key in-flight = one request). The "load next page" trigger fires when
the active reel nears the end and is **guarded** (`hasNextPage` +
`!isFetchingNextPage`) so a fast scroll can't fire duplicate `fetchNextPage`
calls. Race handling is last-write-wins by query key; true request _cancellation_
would mean wiring `AbortSignal` through the `queryFn`, which an append-only feed
doesn't need.

### Optimistic cart with precise rollback (`useAddToCart`)

The cart updates immediately (instant UI), then confirms with the mock API. On
failure it rolls back to the _exact_ pre-call state — it snapshots the previous
quantity first, so an item that was already in the cart is restored to its prior
quantity rather than removed outright. The mock `POST /api/cart` fails ~12% of
the time so this path is actually exercisable.

### Persistence

`localStorage` is the durable source of truth; the store is hydrated from it at
boot and a debounced subscribe-middleware writes changes back. Swapping in a real
cart API later touches only the request/thunk layer — the UI and reducers don't
change.

---

## Performance

- **Virtualization** for the feed; **media window** for video memory.
- **React Compiler (stable, enabled)** handles component memoization with zero
  manual code. The intent: let the compiler memoize; reach for manual
  memoization only where it can't help (referential stability across the store
  boundary). Cart reads go through **memoized selectors**, so a cart-badge update
  doesn't ripple into the feed.
- **`next/image` posters** with `fill` + `sizes="100vw"` so off-window slots are
  cheap.
- **CDN-side video sizing** — clip URLs carry a Cloudinary transform
  (`q_auto,w_480,du_8`): content-aware quality, 480px wide, trimmed to 8s. Video
  sizing is a delivery concern, not a frontend one.
- Trade-off noted: enabling the React Compiler forces a Babel pass, so builds are
  slightly slower than pure Turbopack — a fine trade for memo-free component code.

---

## Design system

Tailwind v4 `@theme` tokens describe **the UI** (`primary`, `surface`, `ink`,
`muted`, etc.) — never business concepts. Domain meaning maps onto these tokens
**in the feature layer** (e.g. "out of stock" → `muted` in `ProductCard`), so the
design system stays domain-agnostic and reusable. (Design tokens describe the
system; business meaning maps onto them in the domain layer.)

---

## Mock data

`GET /api/reels?cursor=&limit=` returns a `{ data, nextCursor }` envelope with a
deterministic 60-item dataset (every 7th product is out of stock, so that state is
visible immediately). The response sets
`Cache-Control: public, s-maxage=60, stale-while-revalidate=300` to demonstrate
the read path being cacheable.

Videos are served from Cloudinary's public demo CDN — a varied pool of distinct
clips cycled across reels, each with the transform above so they load small and
fast. A CDN-backed host avoids the CORS/403 failures of ad-hoc test buckets and
supports Range requests. Comments are a mocked pool surfaced in the comment
drawer (no comments backend — deliberate scope).

---

## Architecture, trade-offs, and decisions

_(The section the brief asks for, gathered in one place.)_

**Decisions I'd defend:**

1. **Redux for the cart, Query for the feed.** The partition keeps server data
   cacheable and the cart logic where reducers and middleware shine. Putting feed
   data in Redux would have been the easy default and the wrong one — it would
   make every user's feed a private, uncacheable copy.
2. **Two nested windows for video.** Virtualization alone doesn't bound video
   memory; the separate media window does. This is the difference between "I added
   virtualization" and "per-user memory is bounded regardless of feed length."
3. **IntersectionObserver over scroll math** for active detection — robust at
   boundaries, no manual thresholds to babysit.
4. **Radix primitives, styled by me**, instead of hand-rolled overlays — I get
   focus-trapping, escape-to-close, and ARIA correctness for the drawer/toast for
   free, and keep ownership of the styling. Hand-built work stays on the parts
   being evaluated (feed, video, gestures).
5. **Lumper/splitter hybrid** — split on responsibility, lump on cohesion, rather
   than maximizing either file count or file size.

**Trade-offs I made consciously:**

- **Comments are mocked** (a pool + drawer, no backend) — the brief values
  engineering thinking over feature completeness, so I spent the budget on the
  feed/video/cart core.
- **No request cancellation** on the feed query — unnecessary for append-only
  pagination; I'd add `AbortSignal` only if requests were cancellable/expensive.
- **React Compiler's Babel pass** trades a little build speed for cleaner,
  memo-free components.
- **No automated tests** in this pass — a deliberate scope decision; the
  highest-value targets if added would be the cart reducer (clamping, dedupe,
  totals) and the media-window/active-index logic, since they're pure.

**What I'd do next:** a `/reel/[id]` route for shareable deep links (kept the
active reel out of the URL because a feed that rewrites the URL on every scroll is
the wrong UX), richer error differentiation, and a fuller a11y pass on the action
rail.

---

## Scaling to millions of users — strategy & how this codebase grows into it

The framing: **reads dominate and reads are cacheable.** Push them to the edge;
keep origin compute for the small dynamic surface (cart, personalization). The
architecture is shaped so that scaling is mostly a delivery/backend problem, not
a frontend rewrite — and the parts the frontend _can't_ solve are named precisely.

**1. The feed barely hits origin.**
The shell renders as a React Server Component; feed-data route handlers are
cacheable (the `Cache-Control` header here demonstrates the idea; the modern
Next 16 path is Cache Components / `use cache` with `cacheLife` profiles). Page 1
is identical bytes for ~everyone, so at scale it's a CDN cache hit, not a query.
_This codebase is already shaped for it:_ feed state lives in Query, never in
Redux, so it stays cacheable; the transport facade means swapping the mock route
for an edge-cached API is a one-boundary change.

**1b. The first reels are prerendered and cached for instant first paint.**
The single biggest perceived-performance lever at consumer scale is the _cold
start_ — what the user sees in the first few hundred milliseconds. The first
page of reels (the only content above the fold on load) should not be fetched
client-side after hydration; it should be **prerendered into the initial document
and served from the edge**, so the first reel's poster and product are painted
before any JS runs. Concretely:

- Render the first page on the server (RSC / `use cache`) and **hydrate
  TanStack Query with that data** (`HydrationBoundary` + a dehydrated state), so
  the client `useInfiniteQuery` starts with page 1 already in cache — no initial
  fetch, no loading spinner on the very first screen.
- Because page 1 is identical for ~everyone, that prerendered payload is itself
  **cached at the edge with ISR/`revalidate`** (or `stale-while-revalidate`), so
  it's regenerated on an interval, not per request. A million cold starts share
  one cached document.
- **Preconnect / preload the first video and posters** — emit `<link rel="preconnect">`
  to the video CDN and preload the active clip's first bytes and the first poster
  in the initial HTML, so playback can begin the instant the reel is active
  instead of after a round-trip discovers the URL.

The result: the first reel is visible essentially immediately and plays without a
visible buffer, while subsequent pages stream in via the existing infinite query.
_This codebase is shaped for it:_ the feed already flows through one query hook
and a transport facade, so moving page 1 to a prerendered, edge-cached,
Query-hydrated source is a change at that single seam — `ReelFeed` and the
components don't change at all.

**2. Video is the real cost, and it's the CDN's job.**
Clips would be served via CDN with adaptive bitrate (HLS/DASH) from edge PoPs.
_The client is already designed for it:_ the media window bounds per-user
buffering to ~3 clips regardless of feed length, and `MEDIA_WINDOW_RADIUS` is the
single knob that trades smoothness for bandwidth. `q_auto` optimizes content but
does not measure bandwidth — true network-adaptive delivery is the next increment
(Cloudinary `sp_auto` + an `.m3u8` URL + an hls.js player).

**3. Engagement writes scale independently.**
Likes/views become fire-and-forget into a queue, batched and eventually
consistent — the synchronous DB write is what melts under load, not the client.
_The client side already fits:_ the optimistic-update-with-rollback pattern
(used for the cart, and for the like toggle) is exactly the right client model;
only the server changes.

**4. Pagination stays cheap.**
Cursor pagination already avoids deep-`OFFSET` cost; at scale this becomes keyset
pagination against an index, or a precomputed feed served from Redis. _No client
change_ — the cursor contract is unchanged.

**5. Where it stops being a frontend problem (named honestly).**
Personalized ranking is the one thing that breaks naive caching — a per-user
ordering can't be a global cache hit. The answer is a hybrid: cache the candidate
pool and ranking model at the edge, personalize only the _ordering_, so you
re-sort cached items rather than regenerate content per user. That's a
recommendation-service + Redis concern behind the API, out of scope for the
frontend but where the module boundaries pay off: only the `reels` request layer
would change, because `reels` and `cart` are decoupled and the feed's data source
is isolated behind the facade.

**How the structure supports all of this:** the state partition keeps reads
cacheable, the two nested windows bound per-user cost, the transport facade
isolates the data source, and the one-directional module graph means the
dynamic parts can be made dynamic without touching the rest.

---

## What I'd add with more time (and the reasoning behind each)

These were scoped out for the deadline, not overlooked. Each is a deliberate
investment I'd make as the app and team grow, with a clear trigger for _when_
it's worth the cost.

### A first-class theming system

Today the design tokens live in a Tailwind v4 `@theme` block — the right
foundation, but single-themed. The next step is a **runtime-switchable theme
layer**: tokens defined as CSS custom properties on a `data-theme` (or
`prefers-color-scheme`) scope, with semantic tokens (`--color-surface`,
`--color-ink`) resolving to different primitive ramps per theme. That gives
smooth light/dark and brand-theming **without re-rendering React** — the switch
is a single attribute on the root, the browser repaints, and `transition` on the
color properties makes it animate. The discipline that makes this cheap is
already in place: components consume _semantic_ tokens, never raw colors, so
adding a theme means adding a token map, not touching components. I'd also gate
it behind `prefers-reduced-motion` and persist the choice the same way the cart
is persisted (localStorage, hydrated at boot).

_Trigger:_ the moment a second theme (dark mode, or a brand variant) is needed —
the architecture is ready, it's purely additive.

### Storybook for the UI layer

The `components/ui` primitives (Button, IconButton, Input, Sheet, Spinner) and
the icon set are already isolated and domain-free, which is exactly what makes
them **Storybook-ready**. I'd add stories per primitive covering each variant and
state (loading, disabled, error), which buys three things at once: a living visual
catalog the whole team designs against, isolated development without booting the
full app, and a natural home for **interaction and accessibility testing**
(`@storybook/test`, axe checks) on the components most likely to regress. It also
becomes the contract surface for the extraction below.

_Trigger:_ more than one or two people touching shared UI, or the primitive count
growing past what one person holds in their head.

### Extracting the design system into its own package

In a large or multi-app organization I prefer the UI layer to live **outside the
product app — a versioned package consumed like any other dependency**. The
pattern I'd follow is the one Radix itself models: small, composable, unstyled-by
default primitives with styling applied at the consumer, shipped as a workspace
package (pnpm/turborepo monorepo) or a published private package. The icon set
moves the same way — a separate `@org/icons` package, tree-shakeable, versioned
independently — so an icon change doesn't require a product release and vice
versa.

Why this matters at scale: it forces a **real public API** on the components
(props, not internal reach-ins), gives independent versioning and changelogs,
lets multiple apps share one source of truth, and turns "did this UI change break
something" into a CI question answered by the package's own Storybook + tests
before it ever reaches a product. This codebase is already shaped for the
extraction — `components/ui` and `components/icons` depend on nothing in
`modules/`, so lifting them out is a move, not a rewrite.

_Trigger:_ a second app (or a design-system team) appears. Before that, a single
in-repo `components/ui` folder is the correct, lower-overhead choice — extracting
early is premature abstraction, and naming that trade-off is part of the decision.

### Stronger linting and automated quality gates

The current setup is ESLint 9 (flat config) + eslint-config-next — a solid
baseline. I'd grow it into an **enforced quality gate**:

- **Import boundaries** — an `import/no-restricted-paths` (or
  `eslint-plugin-boundaries`) rule that makes the architecture self-enforcing:
  `modules/*` may not import from `app/*`, feature modules may not import each
  other's internals, and only barrels are importable across module lines. The
  dependency direction stops being a convention I have to remember and becomes a
  build error.
- **Accessibility** — `eslint-plugin-jsx-a11y` so a11y regressions are caught at
  author time, not review time.
- **Consistency & safety** — stricter TypeScript rules (`no-floating-promises`,
  exhaustive-deps as an error), import ordering, and Prettier wired in so style
  is never a review topic.
- **Pre-commit + CI** — lint-staged + Husky to run lint/typecheck/test on changed
  files locally, and the same gates in CI so nothing merges red.

_Trigger:_ the import-boundary rules I'd add on day one of team growth — they're
the cheapest way to keep the coupling/cohesion guarantees from eroding as more
hands touch the code. The rest scales with team size.

### Smaller things

A `/reel/[id]` route for shareable deep links; richer error differentiation
(network vs 4xx vs empty); a fuller a11y pass on the action rail (roving focus);
unit tests on the pure logic (cart reducer, media-window/active-index math); and
HLS adaptive-bitrate video via Cloudinary `sp_auto` + hls.js for true
network-adaptive delivery.
