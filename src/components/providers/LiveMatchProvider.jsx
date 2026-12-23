"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { LuX } from "react-icons/lu";

const LIVE_MATCH_STORAGE_KEY = "turf-tracker:live-match-state";

const LiveMatchContext = createContext(null);

export function loadLiveMatchSnapshot() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(LIVE_MATCH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveLiveMatchSnapshot(snapshot) {
  if (typeof window === "undefined") return;
  try {
    if (!snapshot) {
      window.sessionStorage.removeItem(LIVE_MATCH_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(
        LIVE_MATCH_STORAGE_KEY,
        JSON.stringify(snapshot),
      );
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function LiveMatchProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isMatchLive, setIsMatchLive] = useState(false);
  const [isFooterHidden, setIsFooterHidden] = useState(false);
  const [pendingNav, setPendingNav] = useState(null); // { href, label } | null

  const toggleFooter = useCallback(() => {
    setIsFooterHidden((prev) => !prev);
  }, []);

  const requestNavigate = useCallback(
    (href, label) => {
      if (href === pathname) return;
      if (isMatchLive && pathname === "/match") {
        setPendingNav({ href, label });
        return;
      }
      router.push(href);
    },
    [isMatchLive, pathname, router],
  );

  const confirmNavigate = useCallback(() => {
    if (!pendingNav) return;
    const target = pendingNav.href;
    setPendingNav(null);
    router.push(target);
  }, [pendingNav, router]);

  const cancelNavigate = useCallback(() => {
    setPendingNav(null);
  }, []);

  const value = useMemo(
    () => ({
      isMatchLive,
      setIsMatchLive,
      isFooterHidden,
      setIsFooterHidden,
      toggleFooter,
      requestNavigate,
    }),
    [isMatchLive, isFooterHidden, toggleFooter, requestNavigate],
  );

  return (
    <LiveMatchContext.Provider value={value}>
      {children}

      {pendingNav && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-match-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
            <div className="mb-2 flex items-center justify-between">
              <h3
                id="leave-match-title"
                className="text-base font-bold text-neutral-900 dark:text-white"
              >
                Leave Live Match?
              </h3>
              <button
                type="button"
                onClick={cancelNavigate}
                aria-label="Close"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <LuX className="size-4" />
              </button>
            </div>

            <p className="mb-5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Are you sure you want to proceed to{" "}
              <span className="font-semibold text-neutral-900 dark:text-neutral-200">
                {pendingNav.label}
              </span>
              ? You can come back to this page again by clicking the back button
              beside the bottom bar.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={cancelNavigate}
                className="rounded-xl border border-neutral-200 bg-white py-2.5 text-sm font-semibold text-neutral-700 active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
              >
                Stay Here
              </button>
              <button
                type="button"
                onClick={confirmNavigate}
                className="rounded-xl border border-neutral-200 bg-neutral-800 py-2.5 text-sm font-semibold text-neutral-100 inset-shadow-[0_0_5px] inset-shadow-neutral-200 active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-900 dark:inset-shadow-[0_0_5px] dark:inset-shadow-neutral-900/50"
              >
                Proceed
              </button>
            </div>
          </div>
        </div>
      )}
    </LiveMatchContext.Provider>
  );
}

export function useLiveMatch() {
  const ctx = useContext(LiveMatchContext);
  if (!ctx) {
    throw new Error("useLiveMatch must be used inside LiveMatchProvider");
  }
  return ctx;
}
