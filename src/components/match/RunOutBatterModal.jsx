"use client";

import { useState } from "react";
import { PlayerAvatar } from "@/components/match/MatchPickers";
import { RUN_OPTIONS } from "@/helpers/matchUtils";

export default function RunOutBatterModal({
  extraType,
  striker,
  nonStriker,
  strikerStats,
  nonStrikerStats,
  jokerId,
  initialRuns = 0,
  onSelect,
  onCancel,
}) {
  const [runs, setRuns] = useState(initialRuns);

  const options = [
    striker
      ? {
          role: "STRIKER",
          label: "Striker *",
          player: striker,
          stats: strikerStats,
        }
      : null,
    nonStriker
      ? {
          role: "NON_STRIKER",
          label: "Non-Striker",
          player: nonStriker,
          stats: nonStrikerStats,
        }
      : null,
  ].filter(Boolean);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="run-out-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
        <h3
          id="run-out-title"
          className="text-base font-bold text-neutral-900 dark:text-white"
        >
          Who is Run Out?
          {extraType
            ? ` (${extraType === "NB" ? "No-Ball" : "Dead Ball"})`
            : ""}
        </h3>
        <p className="mt-1 mb-3 text-xs text-neutral-500 dark:text-neutral-400">
          {extraType
            ? "Ball is not counted and wicket is not credited to the bowler."
            : "Ball counts toward the over. Wicket is not credited to the bowler."}
        </p>

        <div className="mb-3.5">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            Runs completed before Run Out
          </span>
          <div className="grid grid-cols-6 gap-1.5">
            {RUN_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRuns(r)}
                className={`rounded-xl border py-2 text-xs font-bold transition-all active:scale-95 ${
                  runs === r
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <ul className="flex flex-col gap-2">
          {options.map(({ role, label, player, stats }) => (
            <li key={role}>
              <button
                type="button"
                onClick={() => onSelect({ dismissedRole: role, runs })}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2.5 text-left transition-all hover:border-rose-400 hover:bg-rose-50 active:scale-[0.98] dark:border-neutral-700 dark:bg-neutral-800/80 dark:hover:border-rose-500 dark:hover:bg-rose-950/30"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <PlayerAvatar player={player} size="size-10" />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                      {label}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-neutral-900 dark:text-neutral-200">
                        {player.name}
                      </span>
                      {player.id === jokerId && (
                        <span className="shrink-0 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800">
                          J
                        </span>
                      )}
                    </span>
                  </span>
                </span>

                <span className="shrink-0 text-sm font-black text-neutral-900 dark:text-neutral-200">
                  {stats ? stats.runs : 0}
                  <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                    ({stats ? stats.ballsFaced : 0})
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onCancel}
          className="mt-3 w-full rounded-xl border border-neutral-200 py-2.5 text-xs font-semibold text-neutral-700 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
