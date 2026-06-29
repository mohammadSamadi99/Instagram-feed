"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

interface Props {
  videoUrl: string;
  posterUrl: string;
  role: "active" | "preload" | "none";
  /** User tapped to pause — shows a play indicator overlay. */
  paused?: boolean;
  /** A drawer is open over this reel — pause silently, no overlay. */
  interrupted?: boolean;
}

export function ReelVideo({
  videoUrl,
  posterUrl,
  role,
  paused = false,
  interrupted = false,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [errored, setErrored] = useState(false);

  const shouldPlay = role === "active" && !paused && !interrupted;

  // Option 1 — pause when the browser tab loses focus.
  useEffect(() => {
    function onVisibilityChange() {
      const video = videoRef.current;
      if (!video) return;
      if (document.hidden) {
        video.pause();
      } else if (shouldPlay) {
        video.play().catch(() => {});
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [shouldPlay]);

  // Options 2 + 3 — play/pause based on role, manual pause, and interruption.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || errored) return;

    if (shouldPlay && !document.hidden) {
      const play = video.play();
      if (play) play.catch(() => {});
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
  }, [role, shouldPlay, errored]);

  const showPoster = role === "none" || errored;

  return (
    <>
      {showPoster && (
        <Image
          src={posterUrl}
          alt=""
          fill
          className="object-cover"
          sizes="100vw"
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

      {/* Play indicator — only when the user manually paused, not when interrupted */}
      {paused && role === "active" && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="rounded-full bg-black/40 p-5 backdrop-blur-sm">
            <svg
              viewBox="0 0 24 24"
              className="size-10 fill-white"
              aria-hidden="true"
            >
              <polygon points="6,3 20,12 6,21" />
            </svg>
          </div>
        </div>
      )}
    </>
  );
}
