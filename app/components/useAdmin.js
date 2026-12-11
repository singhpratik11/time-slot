"use client";

import { useCallback, useEffect, useState } from "react";

// Shared admin state across components, kept in sync with a window event.
const EVT = "ts-auth";
export const openLogin = () => window.dispatchEvent(new Event("ts-open-login"));

export function useAdmin() {
  const [admin, setAdmin] = useState(null); // null = unknown yet

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/auth/me", { cache: "no-store" });
      setAdmin(!!(await r.json()).admin);
    } catch {
      setAdmin(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const on = (e) => setAdmin(e.detail);
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, [refresh]);

  const login = useCallback(async (password) => {
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Could not sign in.");
    window.dispatchEvent(new CustomEvent(EVT, { detail: true }));
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.dispatchEvent(new CustomEvent(EVT, { detail: false }));
  }, []);

  return { admin, login, logout };
}
