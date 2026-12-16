"use client";

import { useCallback, useEffect, useState } from "react";

const PINNED_KEY = "nexpharm_pinned_routes";
const DEFAULT_ROUTE_KEY = "nexpharm_default_route";
const PREFS_EVENT = "nexpharm-nav-prefs";

export function useNavigationPreferences() {
  const [pinnedUrls, setPinnedUrls] = useState<string[]>([]);
  const [defaultUrl, setDefaultUrl] = useState<string>("/");

  const loadFromStorage = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const rawPinned = localStorage.getItem(PINNED_KEY);
      setPinnedUrls(rawPinned ? JSON.parse(rawPinned) : []);
      const savedDefault = localStorage.getItem(DEFAULT_ROUTE_KEY);
      setDefaultUrl(savedDefault || "/");
    } catch {
      setPinnedUrls([]);
      setDefaultUrl("/");
    }
  }, []);

  useEffect(() => {
    loadFromStorage();
    const handler = () => loadFromStorage();
    window.addEventListener(PREFS_EVENT, handler);
    return () => window.removeEventListener(PREFS_EVENT, handler);
  }, [loadFromStorage]);

  const togglePin = useCallback((url: string) => {
    if (typeof window === "undefined") return;
    setPinnedUrls((prev) => {
      const exists = prev.includes(url);
      const next = exists ? prev.filter((u) => u !== url) : [...prev, url];
      localStorage.setItem(PINNED_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(PREFS_EVENT));
      return next;
    });
  }, []);

  const setStartupRoute = useCallback((url: string) => {
    if (typeof window === "undefined") return;
    setDefaultUrl((prev) => {
      const next = prev === url ? "/" : url;
      localStorage.setItem(DEFAULT_ROUTE_KEY, next);
      window.dispatchEvent(new Event(PREFS_EVENT));
      return next;
    });
  }, []);

  return {
    pinnedUrls,
    defaultUrl,
    togglePin,
    setStartupRoute,
  };
}
