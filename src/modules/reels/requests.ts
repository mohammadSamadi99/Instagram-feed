import http from "@/lib/http";

import type { ReelsPage } from "./types";

/** Transport boundary: knows endpoints + envelope, knows nothing about React. */
export async function getReels(cursor: number, limit = 8): Promise<ReelsPage> {
  return http.get<ReelsPage>("/api/reels", {
    params: { cursor, limit },
  });
}

