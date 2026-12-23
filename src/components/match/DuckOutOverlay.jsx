"use client";

import { PlayerAvatar } from "@/components/match/MatchPickers";
import { cookie } from "@/helpers/fonts";

function WalkingDuckWithBat() {
  return (
    <svg
      viewBox="0 0 140 100"
      className="h-32 w-44 drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      {/* Cricket Bat tucked under wing */}
      <g transform="rotate(-28 84 44)">
        {/* Handle */}
        <rect x="74" y="8" width="6" height="22" rx="3" fill="#262626" />
        <rect x="74" y="14" width="6" height="3" fill="#a3e635" />
        {/* Blade */}
        <rect
          x="67"
          y="28"
          width="20"
          height="42"
          rx="4"
          fill="#d9a066"
          stroke="#7c4a1d"
          strokeWidth="2.5"
        />
        <line
          x1="77"
          y1="30"
          x2="77"
          y2="68"
          stroke="#b07a42"
          strokeWidth="1.5"
        />
      </g>

      {/* Legs */}
      <g className="animate-duck-leg-l">
        <line
          x1="48"
          y1="72"
          x2="46"
          y2="90"
          stroke="#f59e0b"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M40 90 L55 90 L51 94 L42 94 Z" fill="#f59e0b" />
      </g>
      <g className="animate-duck-leg-r">
        <line
          x1="64"
          y1="72"
          x2="66"
          y2="90"
          stroke="#d97706"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M60 90 L75 90 L71 94 L62 94 Z" fill="#d97706" />
      </g>

      {/* Body */}
      <ellipse
        cx="56"
        cy="60"
        rx="30"
        ry="20"
        fill="#fef08a"
        stroke="#ca8a04"
        strokeWidth="2.5"
      />
      {/* Tail */}
      <path
        d="M27 54 L14 45 L24 62 Z"
        fill="#fef08a"
        stroke="#ca8a04"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Wing holding bat */}
      <path
        d="M48 56 C56 44, 72 46, 78 58 C70 67, 52 68, 48 56 Z"
        fill="#fde047"
        stroke="#ca8a04"
        strokeWidth="2.2"
      />

      {/* Head */}
      <circle
        cx="80"
        cy="34"
        r="16"
        fill="#fef08a"
        stroke="#ca8a04"
        strokeWidth="2.5"
      />
      {/* Beak */}
      <path
        d="M94 31 L110 34 L94 40 Z"
        fill="#f97316"
        stroke="#c2410c"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Eye */}
      <circle cx="84" cy="30" r="2.6" fill="#171717" />
      <circle cx="84.8" cy="29.2" r="0.9" fill="#ffffff" />
      {/* Sad brow */}
      <path
        d="M80 25 L88 27"
        stroke="#713f12"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function DuckOutOverlay({ trigger }) {
  if (!trigger) return null;

  return (
    <output
      key={trigger.id}
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-black/80 backdrop-blur-xs"
    >
      <div className="mb-4 flex flex-col items-center text-center">
        <span
          className={`${cookie.className} text-7xl tracking-wide text-amber-300 drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]`}
        >
          Duck Out!
        </span>

        {trigger.player && (
          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 backdrop-blur-xs">
            <PlayerAvatar player={trigger.player} size="size-7" />
            <span className="text-sm font-bold text-white">
              {trigger.player.name}
            </span>
            <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[11px] font-black text-amber-950">
              0({trigger.ballsFaced})
            </span>
          </div>
        )}
      </div>

      <div className="animate-duck-walk">
        <div className="animate-duck-waddle">
          <WalkingDuckWithBat />
        </div>
      </div>
    </output>
  );
}
