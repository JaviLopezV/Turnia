"use client";

import { platform } from "@/app/lib/platform";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function loadingLabel(pathname: string) {
  const language = pathname.split("/")[1];
  return language === "en"
    ? "Loading…"
    : language === "ca"
      ? "Carregant…"
      : "Cargando…";
}

export function LoaderVisual() {
  const pathname = usePathname();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="site-loader"
      aria-busy="true"
    >
      <div className="site-loader__content" role="status">
        <div className="site-loader__brand">
          <span className="site-loader__mark" aria-hidden="true" />
          {platform.name}
        </div>
        <span className="site-loader__track" aria-hidden="true" />
        <span className="site-loader__label">{loadingLabel(pathname)}</span>
      </div>
    </main>
  );
}

function NavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const currentRoute = useRef("");
  const showTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const safetyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    const begin = () => {
      clearTimeout(showTimer.current);
      clearTimeout(safetyTimer.current);
      showTimer.current = setTimeout(() => setVisible(true), 250);
      safetyTimer.current = setTimeout(() => setVisible(false), 10000);
    };
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      )
        return;
      const target = new URL(anchor.href, window.location.href);
      if (
        target.origin !== window.location.origin ||
        (target.pathname === window.location.pathname &&
          target.search === window.location.search)
      )
        return;
      begin();
    };
    currentRoute.current = window.location.pathname + window.location.search;
    const onPopState = () => {
      const nextRoute = window.location.pathname + window.location.search;
      if (nextRoute !== currentRoute.current) begin();
      currentRoute.current = nextRoute;
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        clearTimeout(showTimer.current);
        clearTimeout(safetyTimer.current);
        setVisible(false);
      }
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    window.addEventListener("site-navigation-start", begin);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("site-navigation-start", begin);
      window.removeEventListener("pageshow", onPageShow);
      clearTimeout(showTimer.current);
      clearTimeout(safetyTimer.current);
    };
  }, []);

  useEffect(() => {
    currentRoute.current = window.location.pathname + window.location.search;
    clearTimeout(showTimer.current);
    clearTimeout(safetyTimer.current);
    const frame = requestAnimationFrame(() => setVisible(false));
    return () => cancelAnimationFrame(frame);
  }, [pathname, searchParams]);

  return (
    <div className="navigation-progress" role="status" data-visible={visible}>
      {visible && (
        <span className="visually-hidden">{loadingLabel(pathname)}</span>
      )}
    </div>
  );
}

export default function SiteLoader() {
  return (
    <Suspense fallback={null}>
      <NavigationLoader />
    </Suspense>
  );
}
