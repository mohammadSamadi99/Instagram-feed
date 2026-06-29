"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  videoUrl: string;
  posterUrl: string;
  role: "active" | "preload" | "none";
}

/**
 * Renders a real <video> only when role !== "none" (inside the media window).
 * Outside the window it's just a poster <img> — no buffering, no memory.
 * Only the active video plays; neighbors preload but stay paused. This is the
 * single point that enforces "one video at a time".
 *
 * If the video source fails to load (e.g. a missing local clip), we fall back to
 * the poster so the feed degrades gracefully instead of showing a black frame.
 */
export function ReelVideo({ videoUrl, posterUrl, role }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || errored) return;

    if (role === "active") {
      const play = video.play();
      if (play)
        play.catch(() => {
          /* autoplay may be blocked; muted normally avoids this */
        });
    } else {
      video.pause();
      if (role === "preload") {
        try {
          video.currentTime = 0;
        } catch {
          /* not yet seekable */
        }
      }
    }
  }, [role, errored]);

  const showPoster = role === "none" || errored;

  return (
    <>
      {showPoster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={posterUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
          loading="lazy"
        />
      )}

      {role !== "none" && !errored && (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={posterUrl}
          className="absolute inset-0 size-full object-cover"
          muted
          loop
          playsInline
          preload={role === "active" ? "auto" : "metadata"}
          onError={() => setErrored(true)}
        />
      )}
    </>
  );
}
