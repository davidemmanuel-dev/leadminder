import Image from "next/image";
import { PHOTOS } from "@/components/landing/photos";

/** The special moments, each with its own picture: first client, deal won, import finished, day cleared. */
export type Moment = "first" | "won" | "imported" | "cleared";

/**
 * A real photo of a small business at work (the front page's photos, public/landing/), for empty
 * screens and happy moments. Decorative: the heading beside it says it all.
 */
const PICK: Record<Moment | "empty", { photo: keyof typeof PHOTOS; focus: string }> = {
  empty: { photo: "shop", focus: "50% 32%" },
  first: { photo: "phone", focus: "50% 45%" },
  imported: { photo: "phone", focus: "50% 45%" },
  won: { photo: "hero", focus: "48% 58%" },
  cleared: { photo: "hero", focus: "48% 58%" },
};

export function MomentPhoto({ moment }: { moment?: Moment }) {
  const { photo, focus } = PICK[moment ?? "empty"];
  return (
    <span aria-hidden="true" className="moment-photo">
      <Image src={PHOTOS[photo].src} alt="" fill sizes="240px" style={{ objectPosition: focus }} className="object-cover" />
    </span>
  );
}
