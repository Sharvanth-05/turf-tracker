"use client";

import { BiSolidCricketBall } from "react-icons/bi";

export default function BallBounceOverlay({ trigger }) {
  if (!trigger) return null;

  return (
    <div
      key={trigger.id}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      <div className="animate-ball-tick-bounce flex items-center justify-center">
        <BiSolidCricketBall
          className={`size-16 drop-shadow-lg ${trigger.ballClass}`}
        />
      </div>
      <span
        className={`animate-ball-tick-label absolute mt-28 rounded-2xl px-4 py-1.5 text-lg font-extrabold tracking-wide shadow-md ${trigger.badgeClass}`}
      >
        {trigger.label}
      </span>
    </div>
  );
}
