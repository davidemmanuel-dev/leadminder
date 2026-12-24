import { ImageResponse } from "next/og";

export const alt = "LeadMinder: remember who to follow up with, and when";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Pictures can't read the app's CSS, so these are the light tokens from theme.css.
const INK = "#0a0a0a";
const INK_2 = "#525252";
const PAGE = "#f6f6f4";
const SOFT = "#e9e9e7";

/** The picture shown when someone shares a link to LeadMinder. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: PAGE, padding: 80 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: INK, color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38 }}>L</div>
          <div style={{ fontSize: 40, color: INK }}>LeadMinder</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 76, lineHeight: 1.1, letterSpacing: -2, color: INK, maxWidth: 940 }}>Remember who to follow up with, and when.</div>
          <div style={{ fontSize: 34, color: INK_2 }}>Clients, WhatsApp, deals and quotations in one simple place.</div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {["Late", "Today", "Coming up"].map((label, i) => (
            <div key={label} style={{ background: [INK, SOFT, SOFT][i], color: ["#FFFFFF", INK, INK_2][i], fontSize: 28, padding: "12px 28px", borderRadius: 999 }}>{label}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
