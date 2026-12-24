"use client";

import { useRouter } from "next/navigation";
import { TOUR_AGAIN_KEY } from "@/components/tour/tour";

/** "Show me around": goes to Today and starts the tour there. */
export function TourAgain({ className, children }: { className?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        sessionStorage.setItem(TOUR_AGAIN_KEY, "1");
        router.push("/today");
      }}
    >
      {children}
    </button>
  );
}
