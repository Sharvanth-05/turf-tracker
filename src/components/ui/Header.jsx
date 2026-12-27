"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LuGoal } from "react-icons/lu";
import { PiUserPlusBold } from "react-icons/pi";
import { useLiveMatch } from "@/components/providers/LiveMatchProvider";
import AddLocationModal from "@/components/ui/AddLocationModal";
import { cookie } from "@/helpers/fonts";

export default function Header() {
  const pathname = usePathname();
  const { requestNavigate } = useLiveMatch();
  const [showAddLocation, setShowAddLocation] = useState(false);
  const isHome = pathname === "/";

  return (
    <>
      <header
        aria-hidden={!isHome}
        className={`fixed inset-x-3 top-3 z-50 transition-all duration-300 ease-out ${
          isHome
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-4 scale-95 opacity-0"
        }`}
      >
        <div className="flex items-center justify-between rounded-2xl border border-white/25 bg-transparent px-3 py-2.5">
          <button
            type="button"
            onClick={() => requestNavigate("/", "Home")}
            className="flex flex-row items-center gap-1.5 text-left"
          >
            <Image
              src="/images/logo.png"
              alt="Logo"
              width={36}
              height={36}
              className="md:size-9 shrink-0 rounded-xl border border-neutral-800 bg-neutral-100 object-contain p-1 inset-shadow-[0_0_10px] inset-shadow-neutral-900/60"
            />
            <span
              className={`${cookie.className} tracking-wide mt-1 text-2xl font-bold text-white`}
            >
              Turf Tracker
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => requestNavigate("/players", "Players")}
              aria-label="Add Player"
              className="flex items-center active:scale-90 transition-transform duration-200 md:gap-1.5 text-sm bg-lime-400/90 text-lime-900 inset-shadow-[0_0_5px] inset-shadow-lime-700 font-medium border dark:border-lime-700 border-lime-200 p-2 px-3 rounded-xl"
            >
              <PiUserPlusBold className="size-4.5 mt-[-1.5px] shrink-0" />
              <span className="md:text-sm hidden">Add Player</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddLocation(true)}
              aria-label="Add Location"
              className="flex items-center active:scale-90 transition-transform duration-200 gap-1 md:gap-1.5 text-xs bg-neutral-100 text-neutral-900 inset-shadow-[0_0_5px] inset-shadow-neutral-900/60 font-medium border border-neutral-800 p-2 px-2.5 rounded-xl"
            >
              <LuGoal className="md:size-4.5 size-3.5 mt-[-1.5px] shrink-0" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </header>

      <AddLocationModal
        open={showAddLocation}
        onClose={() => setShowAddLocation(false)}
      />
    </>
  );
}
