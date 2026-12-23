"use client";

import { useEffect } from "react";
import { showLegalFooter } from "@/app/stores/sharedStore";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    showLegalFooter();
  }, []);

  return <main>{children}</main>;
}
