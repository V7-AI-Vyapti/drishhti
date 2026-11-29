"use client";

import { useEffect, useState } from "react";

export type SessionState =
  | { status: "loading"; phone: null }
  | { status: "in"; phone: string }
  | { status: "pending"; phone: string }
  | { status: "out"; phone: null };

export function useSession(refreshKey: string): SessionState {
  const [state, setState] = useState<SessionState>({
    status: "loading",
    phone: null,
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { authenticated?: boolean; pending?: boolean; phone?: string | null }) => {
        if (cancelled) return;
        if (data.authenticated && data.phone) {
          setState({ status: "in", phone: data.phone });
          return;
        }
        if (data.pending && data.phone) {
          setState({ status: "pending", phone: data.phone });
          return;
        }
        setState({ status: "out", phone: null });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "out", phone: null });
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return state;
}
