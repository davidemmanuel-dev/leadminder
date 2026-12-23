"use client";

import { useState } from "react";

/** Shows the real email. Scripts can't run in it, and it is as tall as the email is. */
export function EmailFrame({ html, title }: { html: string; title: string }) {
  const [height, setHeight] = useState(240);
  return (
    <iframe
      title={title}
      srcDoc={html}
      sandbox="allow-same-origin allow-top-navigation-by-user-activation"
      onLoad={(event) => setHeight(event.currentTarget.contentDocument?.documentElement.scrollHeight ?? 560)}
      style={{ height }}
      className="w-full rounded-xl border-[1.5px] border-line bg-[#f4f6f8]"
    />
  );
}
