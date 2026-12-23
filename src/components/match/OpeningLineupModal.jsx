"use client";

import { useEffect, useState } from "react";
import { BiSolidCricketBall } from "react-icons/bi";
import { CustomPicker } from "@/components/match/MatchPickers";

export default function OpeningLineupModal({
  inningsNumber,
  battingSideName,
  bowlingSideName,
  batterOptions,
  bowlerOptions,
  initialStrikerId,
  initialNonStrikerId,
  initialBowlerId,
  onConfirm,
}) {
  const [strikerId, setStrikerId] = useState(initialStrikerId || "");
  const [nonStrikerId, setNonStrikerId] = useState(initialNonStrikerId || "");
  const [bowlerId, setBowlerId] = useState(initialBowlerId || "");
  const [error, setError] = useState("");

  useEffect(() => {
    setStrikerId(initialStrikerId || "");
    setNonStrikerId(initialNonStrikerId || "");
    setBowlerId(initialBowlerId || "");
    setError("");
  }, [initialStrikerId, initialNonStrikerId, initialBowlerId]);

  function handleConfirm() {
    if (!strikerId) {
      setError("Please select a striker.");
      return;
    }
    if (nonStrikerId && nonStrikerId === strikerId) {
      setError("Striker and non-striker must be different players.");
      return;
    }
    if (!bowlerId) {
      setError("Please select a bowler.");
      return;
    }
    onConfirm({ strikerId, nonStrikerId, bowlerId });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="opening-lineup-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
        <h3
          id="opening-lineup-title"
          className="text-base font-bold text-neutral-900 dark:text-white"
        >
          Innings {inningsNumber} Lineup
        </h3>
        <p className="mt-0.5 mb-4 text-xs text-neutral-500 dark:text-neutral-400">
          Choose openers for{" "}
          <span className="font-semibold text-neutral-800 dark:text-neutral-200">
            {battingSideName}
          </span>{" "}
          and opening bowler for{" "}
          <span className="font-semibold text-neutral-800 dark:text-neutral-200">
            {bowlingSideName}
          </span>
          .
        </p>

        <div className="flex flex-col gap-3">
          <div className="relative z-30">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-lime-700 dark:text-lime-400">
              Striker *
            </span>
            <CustomPicker
              value={strikerId}
              options={batterOptions}
              disabledValues={nonStrikerId ? [nonStrikerId] : []}
              onChange={(val) => {
                setStrikerId(val);
                setError("");
              }}
              placeholder="Select striker"
            />
          </div>

          <div className="relative z-20">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-600 dark:text-neutral-200">
              Non-Striker
            </span>
            <CustomPicker
              value={nonStrikerId}
              options={[
                {
                  value: "",
                  label: "Solo",
                  sublabel: "No non-striker",
                },
                ...batterOptions,
              ]}
              disabledValues={strikerId ? [strikerId] : []}
              onChange={(val) => {
                setNonStrikerId(val);
                setError("");
              }}
              placeholder="Solo"
            />
          </div>

          <div className="relative z-10">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-600 dark:text-neutral-200">
              Opening Bowler
            </span>
            <CustomPicker
              value={bowlerId}
              options={bowlerOptions}
              disabledValues={
                bowlerOptions.length > 1
                  ? [strikerId, nonStrikerId].filter(Boolean)
                  : []
              }
              onChange={(val) => {
                setBowlerId(val);
                setError("");
              }}
              placeholder="Select bowler"
            />
          </div>
        </div>

        {error && (
          <p className="mt-3 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleConfirm}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-neutral-100 bg-black py-3 text-sm font-semibold text-neutral-100 inset-shadow-[0_0_10px] inset-shadow-neutral-300 transition-transform active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-900 dark:inset-shadow-[0_0_10px] dark:inset-shadow-neutral-900/50"
        >
          <BiSolidCricketBall className="size-4.5 text-lime-300/90 dark:text-lime-700" />
          <span>Start Innings {inningsNumber}</span>
        </button>
      </div>
    </div>
  );
}
