"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { VIDEOS } from "@/lib/help/videos";

/** "Watch how": plays this page's short video. Nothing is downloaded until it is tapped. */
export function WatchHow({ className = "" }: { className?: string }) {
  const video = VIDEOS[usePathname()];
  const [open, setOpen] = useState(false);
  if (!video) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`watch-how ${className}`}>
        <Icon name="play" className="size-4" />
        Watch how
      </button>
      {open && (
        <Sheet label={`How to use ${video.title}`} onClose={() => setOpen(false)}>
          {/* The words are written on the video itself. */}
          <video src={`/howto/${video.file}.mp4`} controls autoPlay playsInline className="mx-auto max-h-[70svh] max-w-full rounded-2xl" />
          <button type="button" onClick={() => setOpen(false)} className="btn btn-text mt-2 min-h-12 w-full">
            Close
          </button>
        </Sheet>
      )}
    </>
  );
}
