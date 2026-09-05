"use client";

import { useMemo } from "react";
import { useRouter as useNextRouter } from "next/navigation";

function startNavigation(href?: string) {
  if (href) {
    const target = new URL(href, window.location.href);
    if (
      target.origin !== window.location.origin ||
      (target.pathname === window.location.pathname &&
        target.search === window.location.search)
    )
      return;
  }
  window.dispatchEvent(new Event("site-navigation-start"));
}

/** Preserve Next's router API while announcing imperative page transitions. */
export function useRouter() {
  const router = useNextRouter();
  return useMemo(
    () => ({
      ...router,
      push: (...args: Parameters<typeof router.push>) => {
        startNavigation(args[0]);
        return router.push(...args);
      },
      replace: (...args: Parameters<typeof router.replace>) => {
        startNavigation(args[0]);
        return router.replace(...args);
      },
      back: () => router.back(),
      forward: () => router.forward(),
    }),
    [router],
  );
}
