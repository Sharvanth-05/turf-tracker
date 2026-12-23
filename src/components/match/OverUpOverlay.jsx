"use client";

import { BiSolidCricketBall } from "react-icons/bi";
import { cookie } from "@/helpers/fonts";

const VARIANT_STYLES = {
  over: {
    ballClass: "text-lime-400 drop-shadow-[0_0_28px_rgba(163,230,53,0.75)]",
    badgeClass: "bg-lime-400 text-lime-950",
  },
  innings: {
    ballClass: "text-amber-400 drop-shadow-[0_0_28px_rgba(251,191,36,0.75)]",
    badgeClass: "bg-amber-400 text-amber-950",
  },
  match: {
    ballClass: "text-emerald-400 drop-shadow-[0_0_32px_rgba(52,211,153,0.8)]",
    badgeClass: "bg-emerald-400 text-emerald-950",
  },
  super: {
    ballClass: "text-purple-400 drop-shadow-[0_0_32px_rgba(192,132,252,0.85)]",
    badgeClass: "bg-purple-400 text-purple-950",
  },
};

export default function OverUpOverlay({ trigger }) {
  if (!trigger) return null;

  const style = VARIANT_STYLES[trigger.variant] ?? VARIANT_STYLES.over;

  return (
    <output
      key={trigger.id}
      aria-live="polite"
      className="animate-over-up-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-black/75 backdrop-blur-xs"
    >
      <div className="animate-over-up-ball flex items-center justify-center">
        <BiSolidCricketBall className={`size-28 ${style.ballClass}`} />
      </div>

      <div className="animate-over-up-text absolute flex flex-col items-center text-center">
        <span
          className={`${cookie.className} text-7xl tracking-wide text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]`}
        >
          {trigger.title}
        </span>
        {trigger.subtitle && (
          <span
            className={`mt-1 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-wider shadow-md ${style.badgeClass}`}
          >
            {trigger.subtitle}
          </span>
        )}
      </div>
    </output>
  );
}
