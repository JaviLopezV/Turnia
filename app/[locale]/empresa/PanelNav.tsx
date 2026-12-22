"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

export default function PanelNav({
  label,
  current,
  children,
}: {
  label: string;
  current: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const nav = ref.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active) return;
    function center() {
      if (nav && active && nav.scrollWidth > nav.clientWidth) {
        nav.scrollLeft =
          active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
      }
    }
    const observer = new ResizeObserver(center);
    observer.observe(nav);
    center();
    return () => observer.disconnect();
  }, [current]);

  return (
    <nav ref={ref} className="businessTabs" aria-label={label}>
      {children}
    </nav>
  );
}
