"use client";

import { Icon } from "@/components/ui/icon";

/** Opens the phone's or computer's print window, where "Save as PDF" is one of the choices. */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="pill pill-main pill-wide">
      <Icon name="print" className="size-4" />
      Print or save as PDF
    </button>
  );
}
