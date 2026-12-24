"use client";

import { useEffect, useRef, useState } from "react";

/** Shows the real email. Scripts can't run in it, and it is as tall as the email is. */
export function EmailFrame({ html, title }: { html: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(560);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    // Also measures again when the text wraps differently, such as on a turned phone.
    const observer = new ResizeObserver(() => {
      const email = element.contentDocument?.body;
      const borders = element.offsetHeight - element.clientHeight;
      if (email?.offsetHeight) setHeight(Math.ceil(email.offsetHeight + borders));
    });
    function watch() {
      observer.disconnect();
      if (element?.contentDocument?.body) observer.observe(element.contentDocument.body);
    }
    // The email may have loaded before this page was ready to listen, or may still be loading.
    watch();
    element.addEventListener("load", watch);
    return () => {
      element.removeEventListener("load", watch);
      observer.disconnect();
    };
  }, [html]);

  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={html}
      sandbox="allow-same-origin allow-top-navigation-by-user-activation"
      style={{ height }}
      className="w-full rounded-xl border-[1.5px] border-line bg-[#f2efe7]"
    />
  );
}
