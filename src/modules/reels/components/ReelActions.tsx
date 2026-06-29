"use client";

import { useState } from "react";

import { formatCount } from "@/lib/utils";
import {
  HeartIcon,
  CommentIcon,
  ShareIcon,
  IconButton,
  useToast,
} from "@/components";

import { CommentDrawer } from "./CommentDrawer";

interface Props {
  reelId: string;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  onToggleLike: () => void;
}

export function ReelActions({
  reelId,
  likeCount,
  commentCount,
  liked,
  onToggleLike,
}: Props) {
  const { notify } = useToast();
  const [commentsOpen, setCommentsOpen] = useState(false);

  const displayLikes = likeCount + (liked ? 1 : 0);

  return (
    <>
      <div className="flex flex-col items-center gap-5 text-ink">
        <IconButton
          icon={<HeartIcon filled={liked} />}
          label={formatCount(displayLikes)}
          pressed={liked}
          onClick={onToggleLike}
          aria-label="Like"
        />

        <IconButton
          icon={<CommentIcon />}
          label={formatCount(commentCount)}
          onClick={() => setCommentsOpen(true)}
          aria-label="Comments"
        />

        <IconButton
          icon={<ShareIcon />}
          label="Share"
          onClick={() => notify("Share link copied (mock)")}
          aria-label="Share"
        />
      </div>

      <CommentDrawer
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        commentCount={commentCount}
        reelId={reelId}
      />
    </>
  );
}
