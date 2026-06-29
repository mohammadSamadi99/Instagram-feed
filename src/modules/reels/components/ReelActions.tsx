"use client";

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
  commentsOpen: boolean;
  onCommentsOpenChange: (open: boolean) => void;
}

export function ReelActions({
  reelId,
  likeCount,
  commentCount,
  liked,
  onToggleLike,
  commentsOpen,
  onCommentsOpenChange,
}: Props) {
  const { notify } = useToast();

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
          onClick={() => onCommentsOpenChange(true)}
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
        onClose={() => onCommentsOpenChange(false)}
        commentCount={commentCount}
        reelId={reelId}
      />
    </>
  );
}
