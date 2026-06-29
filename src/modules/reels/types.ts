/** Domain types for the reels feed. Components only ever see these clean shapes. */

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  inStock: boolean;
}

export interface Reel {
  id: string;
  videoUrl: string;
  posterUrl: string;
  title: string;
  description: string;
  author: string;
  likeCount: number;
  commentCount: number;
  product: Product;
}

/** Envelope returned by the mock API — unwrapped at the request boundary. */
export interface ReelsPage {
  data: Reel[];
  nextCursor: number | null;
}

export interface Comment {
  id: string;
  author: string;
  avatar: string;
  body: string;
  likes: number;
  ago: string;
}
