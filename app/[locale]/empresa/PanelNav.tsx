"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";

export default function PanelNav({
  className = "businessTabs",
  label,
  current,
  account,
  children,
}: {
  className?: string;
  label: string;
  current: string;
  account?: { label: string; active: boolean; links: ReactNode };
  children: ReactNode;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!expanded) return;
    function closeOutside(event: Event) {
      if (event.target instanceof Node && !ref.current?.contains(event.target))
        setExpanded(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setExpanded(false);
        ref.current
          ?.querySelector<HTMLButtonElement>(".accountToggle")
          ?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  useLayoutEffect(() => {
    const nav = ref.current;
    const active = nav?.querySelector<HTMLElement>("[aria-current]");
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
    <nav ref={ref} className={className} aria-label={label}>
      {children}
      {account && (
        <>
          <button
            type="button"
            className="accountToggle"
            aria-expanded={expanded}
            aria-controls={id}
            data-active={account.active}
            onClick={() => setExpanded(!expanded)}
          >
            <PersonOutlineRounded fontSize="small" />
            {account.label}
          </button>
          <div className="accountLinks" id={id}>
            {account.links}
          </div>
        </>
      )}
    </nav>
  );
}
