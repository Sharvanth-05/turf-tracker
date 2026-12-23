"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { BiSolidCricketBall } from "react-icons/bi";
import { LuGoal, LuSettings } from "react-icons/lu";
import { PiChartBarBold, PiTrophyBold, PiUserPlusBold } from "react-icons/pi";
import { useLiveMatch } from "@/components/providers/LiveMatchProvider";
import { vibrate } from "@/components/ui/HoldDeleteModal";
import SettingsModal from "@/components/ui/SettingsModal";

const CORE_ITEMS = [
  {
    href: "/stats",
    label: "Stats",
    Icon: PiChartBarBold,
    activeClass:
      "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800",
  },
  {
    href: "/rankings",
    label: "Rankings",
    Icon: PiTrophyBold,
    activeClass:
      "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800",
  },
];

const HEADER_ITEMS = [
  {
    href: "/players",
    label: "Players",
    Icon: PiUserPlusBold,
    activeClass:
      "border-lime-200 bg-lime-400/90 text-lime-900 inset-shadow-[0_0_5px] inset-shadow-lime-700",
  },
  {
    href: "/locations",
    label: "Location",
    Icon: LuGoal,
    activeClass:
      "border-neutral-200 bg-neutral-800 text-neutral-100 inset-shadow-[0_0_5px] inset-shadow-neutral-200 dark:border-neutral-300 dark:bg-white dark:text-neutral-800 dark:inset-shadow-[0_0_5px] dark:inset-shadow-neutral-900/50",
  },
];

export default function Footer() {
  const pathname = usePathname();
  const { isMatchLive, isFooterHidden, requestNavigate } = useLiveMatch();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isHome = pathname === "/";
  const hidden = pathname === "/match" && isMatchLive && isFooterHidden;

  function handleNav(href, label) {
    // Distinct gentle double-tap pulse for bottom navigation bar
    vibrate([7, 35, 10]);
    requestNavigate(href, label);
  }

  const items = isHome ? CORE_ITEMS : [...CORE_ITEMS, ...HEADER_ITEMS];

  return (
    <footer
      aria-hidden={hidden}
      className={`fixed inset-x-3 bottom-6 z-40 flex items-center justify-center gap-2 pb-[env(safe-area-inset-bottom)] transition-all duration-300 ease-out ${
        hidden
          ? "pointer-events-none translate-y-24 opacity-0"
          : "pointer-events-none translate-y-0 opacity-100"
      }`}
    >
      {/* Left separate button: New Match / Back to Live Match (Add Player lime format) */}
      <button
        type="button"
        onClick={() =>
          handleNav("/match", isMatchLive ? "Live Match" : "New Match")
        }
        aria-label={isMatchLive ? "Back to Live Match" : "New Match"}
        title={isMatchLive ? "Live Match" : "New Match"}
        className="pointer-events-auto flex size-10 shrink-0 items-center justify-center rounded-xl border border-lime-200 bg-lime-400/90 text-lime-900 inset-shadow-[0_0_5px] inset-shadow-lime-700 transition-transform duration-200 active:scale-90"
      >
        <BiSolidCricketBall className="size-4 shrink-0" />
      </button>

      {/* Center floating pill bar with Stats, Rankings (+ Players & Location on non-Home pages) */}
      <nav
        aria-label="Bottom navigation"
        className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-neutral-200/80 bg-white/60 p-1 backdrop-blur-xs dark:border-neutral-700/80 dark:bg-neutral-900/70"
      >
        {items.map(({ href, label, Icon, activeClass }) => {
          const isActive = pathname === href;
          return (
            <button
              key={href}
              type="button"
              onClick={() => handleNav(href, label)}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              className={`flex h-8 items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition-all duration-300 ease-out active:scale-95 ${
                isActive
                  ? activeClass
                  : "border-neutral-300 bg-transparent text-neutral-700 hover:bg-white/60 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              <span
                className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-out ${
                  isActive
                    ? "ml-1.5 max-w-20 opacity-100"
                    : "ml-0 max-w-0 opacity-0"
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Right separate button: Settings (toggles popover open/closed) */}
      <button
        type="button"
        aria-expanded={settingsOpen}
        onClick={() => {
          vibrate([7, 35, 10]);
          setSettingsOpen((prev) => !prev);
        }}
        aria-label="Settings"
        title="Settings"
        className={`pointer-events-auto relative z-50 flex size-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-800 text-neutral-100 inset-shadow-[0_0_5px] inset-shadow-neutral-200 transition-transform duration-200 active:scale-90 dark:border-neutral-300 dark:bg-white dark:text-neutral-800 dark:inset-shadow-[0_0_5px] dark:inset-shadow-neutral-900/50 ${
          settingsOpen ? "rotate-45" : "rotate-0"
        }`}
      >
        <LuSettings className="size-4 shrink-0" />
      </button>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </footer>
  );
}
