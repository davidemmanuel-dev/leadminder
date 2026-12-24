/** The special moments, each with its own scene: first client, deal won, import finished, day cleared. */
export type Moment = "first" | "won" | "imported" | "cleared";

/** The shopkeeper from the approved empty-screen design. Decorative: the heading says it all. */
export function ShopDrawing({ moment }: { moment?: Moment }) {
  return (
    <svg aria-hidden="true" width="230" height="200" viewBox="0 0 230 200" fill="none" className="max-w-full">
      {moment === "won" && (
        <>
          <path d="M34 34l7 7-7 7-7-7zM212 20l7 7-7 7-7-7zM60 74l5 5-5 5-5-5z" fill="#F4C56A" />
          <path d="M66 18l6 8-6 8M206 62l6 8-6 8M22 84l6 8-6 8" stroke="#C2511A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M176 44h.01M48 58h.01M212 100h.01M84 50h.01" stroke="#1B794D" strokeWidth="8" strokeLinecap="round" />
        </>
      )}
      <ellipse cx="115" cy="186" rx="92" ry="10" className="fill-soft" />
      <rect x="22" y="132" width="186" height="54" rx="10" fill="#E9D6B8" />
      <rect x="22" y="132" width="186" height="12" rx="6" fill="#D9BF95" />
      <path d="M80 132c0-34 14-54 36-54s36 20 36 54z" fill="#1B794D" />
      <g fill="#F4C56A">
        <circle cx="96" cy="104" r="5" />
        <circle cx="118" cy="96" r="5" />
        <circle cx="138" cy="108" r="5" />
        <circle cx="104" cy="122" r="5" />
        <circle cx="128" cy="124" r="5" />
      </g>
      <path d="M90 112l6 7-6 7M134 92l6 7-6 7M112 110l6 7-6 7" stroke="#C2511A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="107" y="62" width="18" height="18" rx="6" fill="#7A4A2A" />
      <ellipse cx="116" cy="52" rx="20" ry="22" fill="#8A5530" />
      <path d="M92 40c0-16 12-26 26-26 16 0 26 10 26 22-6-4-12-6-20-6-10 0-20 4-32 10z" fill="#C2511A" />
      <path d="M118 14c10-8 26-6 30 4-8-2-16 0-22 4z" fill="#E07A3A" />
      <g fill="#F4C56A">
        <circle cx="102" cy="30" r="3" />
        <circle cx="114" cy="24" r="3" />
        <circle cx="128" cy="26" r="3" />
      </g>
      <path d="M108 58c4 4 12 4 16 0" stroke="#3B2112" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="108" cy="48" r="2.4" fill="#3B2112" />
      <circle cx="124" cy="48" r="2.4" fill="#3B2112" />
      {!moment && <Phone />}
      <path d="M38 126c4-10 14-12 20-6-6 0-10 2-12 6z" fill="#1B794D" />
      <rect x="40" y="114" width="16" height="18" rx="3" fill="#F4C56A" />
      {moment === "first" ? <Customer /> : <Jar />}
      {moment === "cleared" && <Tea />}
      {moment === "won" && <Agreement />}
      {moment === "imported" && <Notebook />}
    </svg>
  );
}

const SKIN = "#8A5530";

/** Waiting for a message, as on the empty screens. */
function Phone() {
  return (
    <>
      <path d="M150 118c8-6 14-16 12-26" stroke={SKIN} strokeWidth="10" strokeLinecap="round" />
      <g transform="rotate(12 163 88)">
        <rect x="152" y="70" width="22" height="36" rx="5" className="fill-toast" />
        <rect x="155" y="74" width="16" height="26" rx="3" fill="#8FE0B6" />
      </g>
    </>
  );
}

function Jar() {
  return (
    <>
      <rect x="178" y="108" width="20" height="24" rx="4" fill="#C2511A" />
      <rect x="182" y="102" width="12" height="8" rx="2" fill="#E07A3A" />
    </>
  );
}

/** Everybody has heard from you: time for a hot drink. */
function Tea() {
  return (
    <>
      <path d="M160 58c-5-6 5-9 0-16M171 60c-5-6 5-9 0-16" stroke="#D9BF95" strokeWidth="3" strokeLinecap="round" />
      <path d="M175 74h5a7 7 0 0 1 0 15h-5" stroke="#F4C56A" strokeWidth="5" />
      <path d="M153 68h24v18a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10z" fill="#F4C56A" />
      <path d="M148 120c10-4 17-13 16-24" stroke={SKIN} strokeWidth="10" strokeLinecap="round" />
    </>
  );
}

/** The signed agreement, held up high, with the money on the counter. */
function Agreement() {
  return (
    <>
      <path d="M146 108c12-8 20-22 22-40" stroke={SKIN} strokeWidth="10" strokeLinecap="round" />
      <g transform="rotate(8 172 44)">
        <rect x="153" y="20" width="38" height="48" rx="4" fill="#FFFDF7" stroke="#D9BF95" strokeWidth="2" />
        <path d="M160 30h24M160 37h16" stroke="#D9BF95" strokeWidth="3" strokeLinecap="round" />
        <path d="M163 53l6 6 12-13" stroke="#1B794D" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g fill="#F4C56A" stroke="#C98A1B" strokeWidth="1.5">
        <rect x="146" y="125" width="24" height="7" rx="3.5" />
        <rect x="148" y="118" width="24" height="7" rx="3.5" />
        <rect x="146" y="111" width="24" height="7" rx="3.5" />
      </g>
    </>
  );
}

/** Every name from the old list, now in the book. */
function Notebook() {
  return (
    <>
      <path d="M142 108c5 4 9 8 10 14" stroke={SKIN} strokeWidth="10" strokeLinecap="round" />
      <path d="M90 104c-12 1-20 8-22 20" stroke={SKIN} strokeWidth="10" strokeLinecap="round" />
      <path d="M62 122c18-7 38-6 50 2 12-8 32-9 50-2v36c-18-7-38-6-50 2-12-8-32-9-50-2z" fill="#FFFDF7" stroke="#C2511A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M112 124v36" stroke="#D9BF95" strokeWidth="2" />
      <g fill="#1B794D">
        <circle cx="74" cy="131" r="4" />
        <circle cx="124" cy="131" r="4" />
      </g>
      <g fill="#F4C56A">
        <circle cx="74" cy="144" r="4" />
        <circle cx="124" cy="144" r="4" />
      </g>
      <path d="M84 131h18M84 144h13M134 131h18M134 144h13" stroke="#D9BF95" strokeWidth="3.5" strokeLinecap="round" />
    </>
  );
}

/** Somebody walked in. */
function Customer() {
  return (
    <>
      <path d="M144 104c8 2 14 6 20 12" stroke={SKIN} strokeWidth="10" strokeLinecap="round" />
      <path d="M160 186c0-46 6-70 28-70s28 24 28 70z" fill="#C2511A" />
      <path d="M172 132c-6 0-10-4-14-12" stroke="#6B3F22" strokeWidth="10" strokeLinecap="round" />
      <rect x="180" y="102" width="16" height="18" rx="6" fill="#5A341B" />
      <ellipse cx="187" cy="92" rx="17" ry="19" fill="#6B3F22" />
      <path d="M169 90c-2-18 8-26 20-26s20 10 17 28c-3-10-9-15-17-16-8 1-15 5-20 14z" fill="#2B1A10" />
      <path d="M177 98c3 3 8 4 12 1" stroke="#2B1A10" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="177" cy="90" r="2.1" fill="#2B1A10" />
      <circle cx="189" cy="90" r="2.1" fill="#2B1A10" />
      <path d="M172 150h32M170 166h36" stroke="#E07A3A" strokeWidth="3" strokeLinecap="round" />
    </>
  );
}
