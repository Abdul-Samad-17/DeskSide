"use client";

import React, { useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * Self-contained hidden bypass trigger embedded within header text.
 * Requires 3-5 clicks within a 5-second window with <1.5s gap between clicks.
 * ZERO visual feedback, ZERO analytics/logging per 07-security-and-vault.md.
 */
export function HiddenBypass() {
  const router = useRouter();
  const clickTimestampsRef = useRef<number[]>([]);

  const handleClick = () => {
    const now = Date.now();
    const timestamps = clickTimestampsRef.current;

    // Reset sequence if gap between last click and current click exceeds 1.5 seconds (1500ms)
    if (timestamps.length > 0) {
      const lastClick = timestamps[timestamps.length - 1];
      if (now - lastClick > 1500) {
        clickTimestampsRef.current = [now];
        return;
      }
    }

    // Append current click timestamp
    clickTimestampsRef.current.push(now);

    // Keep only timestamps within 5-second window (5000ms)
    clickTimestampsRef.current = clickTimestampsRef.current.filter(
      (ts) => now - ts <= 5000
    );

    const validClicks = clickTimestampsRef.current.length;

    // Trigger secret bypass redirect if 3 to 5 rapid clicks detected
    if (validClicks >= 3 && validClicks <= 5) {
      clickTimestampsRef.current = [];
      router.push("/sign-in");
    }
  };

  return (
    <span
      onClick={handleClick}
      aria-hidden="true"
      className="cursor-default inline-block select-none text-[#F2B84B]/80 mx-1"
      style={{
        outline: "none",
        userSelect: "none",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      •
    </span>
  );
}
