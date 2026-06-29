/** Feed tuning constants, in one place so they're not scattered as magic numbers. */

import { Comment } from "./types";

export const PAGE_SIZE = 8;

/** TanStack Virtual overscan: how many off-screen containers stay in the DOM. */
export const VIRTUAL_OVERSCAN = 2;

/**
 * Media window radius: how many reels on each side of the active one get a real
 * <video> with a src. 1 = active + next + prev. Everything else is a poster.
 * This is what keeps memory O(window), not O(feed).
 */
export const MEDIA_WINDOW_RADIUS = 1;

/** IntersectionObserver threshold for "this reel is now active". */
export const ACTIVE_THRESHOLD = 0.6;

/** Max ms between two taps to count as a double-tap. */
export const DOUBLE_TAP_MS = 300;

export const COMMENT_POOL: Comment[] = [
  {
    id: "c1",
    author: "maya.styles",
    avatar: "M",
    body: "omg I need this in my life 😍",
    likes: 142,
    ago: "2h",
  },
  {
    id: "c2",
    author: "techbro_dan",
    avatar: "T",
    body: "does it come in black?",
    likes: 88,
    ago: "3h",
  },
  {
    id: "c3",
    author: "ur.local.chaos",
    avatar: "U",
    body: "literally just bought it lmaooo",
    likes: 310,
    ago: "1h",
  },
  {
    id: "c4",
    author: "sarah.buys",
    avatar: "S",
    body: "the quality looks SO good",
    likes: 55,
    ago: "4h",
  },
  {
    id: "c5",
    author: "j.wilkins",
    avatar: "J",
    body: "been eyeing this for weeks, finally 😭",
    likes: 200,
    ago: "30m",
  },
  {
    id: "c6",
    author: "not.a.bot.exe",
    avatar: "N",
    body: "shipping took 3 days, 10/10 would recommend",
    likes: 77,
    ago: "5h",
  },
  {
    id: "c7",
    author: "cleo.vibes",
    avatar: "C",
    body: "the way this just appeared on my feed 👀",
    likes: 421,
    ago: "20m",
  },
  {
    id: "c8",
    author: "product.nerd",
    avatar: "P",
    body: "great find, already ordered two",
    likes: 34,
    ago: "6h",
  },
  {
    id: "c9",
    author: "rx.deals",
    avatar: "R",
    body: "link in bio? asking for a friend",
    likes: 19,
    ago: "7h",
  },
  {
    id: "c10",
    author: "livelaughloot",
    avatar: "L",
    body: "my wallet said no but my heart said yes 💳",
    likes: 509,
    ago: "15m",
  },
  {
    id: "c11",
    author: "gg.shopper",
    avatar: "G",
    body: "arrived yesterday and I'm obsessed",
    likes: 93,
    ago: "1d",
  },
  {
    id: "c12",
    author: "minimalist.kai",
    avatar: "K",
    body: "clean design, worth every penny",
    likes: 61,
    ago: "8h",
  },
];
