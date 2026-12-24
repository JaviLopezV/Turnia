"use client";

import { cancellationError } from "@/app/lib/booking-rules";
import { useNowTickEveryMinute } from "./useNowTickEveryMinute";
import * as React from "react";
import type { ClassSessionDto } from "../types/classes";
import {
  addDays,
  dateKeyLocal,
  isoLocalEndOfDay,
  isoLocalStartOfDay,
} from "../utils/date";

type State = {
  balances: { common: number; private: number } | null;
  isAdmin: boolean;
  loading: boolean;
  err: string | null;
  items: ClassSessionDto[];
  busyId: string | null;
};

export function useClassesWeek(weekStart: Date) {
  const now = useNowTickEveryMinute(1000);
  const operationInProgress = React.useRef(false);
  const activeRequest = React.useRef<AbortController | null>(null);
  const [state, setState] = React.useState<State>({
    balances: null,
    isAdmin: false,
    loading: true,
    err: null,
    items: [],
    busyId: null,
  });

  const loadForWeek = React.useCallback(
    async (start: Date, background = false) => {
      if (background && activeRequest.current) return;
      activeRequest.current?.abort();
      const request = new AbortController();
      activeRequest.current = request;
      if (!background) setState((s) => ({ ...s, err: null, loading: true }));
      try {
        const from = isoLocalStartOfDay(start);
        const to = isoLocalEndOfDay(addDays(start, 6));

        const res = await fetch(
          `/api/classes?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
          { cache: "no-store", signal: request.signal },
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "LOAD_FAILED");

        if (request.signal.aborted) return;
        setState((s) => ({
          ...s,
          err: null,
          items: data.sessions || [],
          balances: data.balances,
          isAdmin: data.isAdmin,
        }));
      } catch (error) {
        if (!request.signal.aborted && !background)
          setState((s) => ({
            ...s,
            err: error instanceof Error ? error.message : "LOAD_FAILED",
          }));
      } finally {
        if (activeRequest.current === request) {
          activeRequest.current = null;
          setState((s) => ({ ...s, loading: false }));
        }
      }
    },
    [],
  );

  React.useEffect(() => {
    void loadForWeek(weekStart);
    return () => {
      activeRequest.current?.abort();
      activeRequest.current = null;
    };
  }, [loadForWeek, weekStart]);

  const book = React.useCallback(
    async (sessionId: string) => {
      if (operationInProgress.current) return;
      operationInProgress.current = true;
      setState((s) => ({ ...s, busyId: sessionId, err: null }));
      try {
        const res = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "BOOK_FAILED");
        await loadForWeek(weekStart);
      } catch (error) {
        await loadForWeek(weekStart);
        setState((s) => ({
          ...s,
          err: error instanceof Error ? error.message : "BOOK_FAILED",
        }));
      } finally {
        operationInProgress.current = false;
        setState((s) => ({ ...s, busyId: null }));
      }
    },
    [loadForWeek, weekStart],
  );

  const cancel = React.useCallback(
    async (bookingId: string) => {
      if (operationInProgress.current) return;
      operationInProgress.current = true;
      setState((s) => ({ ...s, busyId: bookingId, err: null }));
      try {
        const res = await fetch(`/api/bookings/${bookingId}`, {
          method: "DELETE",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "CANCEL_FAILED");
        await loadForWeek(weekStart);
      } catch (error) {
        await loadForWeek(weekStart);
        setState((s) => ({
          ...s,
          err: error instanceof Error ? error.message : "CANCEL_FAILED",
        }));
      } finally {
        operationInProgress.current = false;
        setState((s) => ({ ...s, busyId: null }));
      }
    },
    [loadForWeek, weekStart],
  );

  React.useEffect(() => {
    const refresh = () => {
      if (!operationInProgress.current) void loadForWeek(weekStart, true);
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [loadForWeek, weekStart]);

  const items = state.items.map((it) => ({
    ...it,
    bookingBlockedReason:
      new Date(it.startsAt) <= now ? "PAST_CLASS" : it.bookingBlockedReason,
    cancellationBlockedReason: cancellationError(
      new Date(it.startsAt),
      now,
      state.isAdmin,
    ),
  }));
  const byDay = React.useMemo(() => {
    return items.reduce<Record<string, ClassSessionDto[]>>((acc, it) => {
      const key = dateKeyLocal(new Date(it.startsAt));
      (acc[key] ||= []).push(it);
      return acc;
    }, {});
  }, [items]);

  return {
    ...state,
    items,
    byDay,
    reload: () => loadForWeek(weekStart),
    book,
    cancel,
  };
}
