"use client";

import { useState } from "react";
import { GiCricketBat, GiGloves } from "react-icons/gi";
import { PlayerAvatar } from "@/components/match/MatchPickers";
import { vibrate } from "@/components/ui/HoldDeleteModal";

function WicketsIcon({ className = "size-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 21V6" />
      <path d="M12 21V6" />
      <path d="M17 21V6" />
      <path d="M6.5 4.5h4.5" />
      <path d="M13 4.5h4.5" />
    </svg>
  );
}

export default function WicketTypeModal({
  striker,
  bowler,
  bowlingPlayers,
  jokerId,
  onConfirm,
  onCancel,
}) {
  // Primary mode: "CAUGHT" | "BOWLED"
  const [mode, setMode] = useState("CAUGHT");
  // Toggle inside Caught section: false = Caught, true = Stump Out
  const [isStumpOut, setIsStumpOut] = useState(false);
  // Only allow Stump Out when at least one non-bowler fielder is available behind the wickets
  const canStumpOut = bowlingPlayers.some((player) => player.id !== bowler?.id);
  const effectiveIsStumpOut = canStumpOut && isStumpOut;
  // A bowler cannot stump off their own delivery
  const fielderOptions = effectiveIsStumpOut
    ? bowlingPlayers.filter((player) => player.id !== bowler?.id)
    : bowlingPlayers;

  function handleSwitchMode(nextMode) {
    vibrate(20);
    setMode(nextMode);
  }

  function handleToggleStump() {
    if (!canStumpOut) return;
    vibrate(25);
    setIsStumpOut((prev) => !prev);
  }

  function handlePickFielder(fielderId) {
    vibrate(25);
    onConfirm({
      dismissalType: effectiveIsStumpOut ? "STUMPED" : "CAUGHT",
      fielderId,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wicket-type-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
        <div className="mb-3 flex items-center gap-3">
          {striker && <PlayerAvatar player={striker} size="size-11" />}
          <div className="min-w-0 flex-1">
            <h3
              id="wicket-type-title"
              className="truncate text-base font-bold text-neutral-900 dark:text-white"
            >
              {striker ? `${striker.name} is Out!` : "Wicket!"}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Choose how it happened
            </p>
          </div>
        </div>

        {/* 2 Primary Options: Caught vs Bowled */}
        <div className="mb-3.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleSwitchMode("CAUGHT")}
            className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-bold transition-all active:scale-95 ${
              mode === "CAUGHT"
                ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
            }`}
          >
            <GiGloves className="size-5 shrink-0" />
            <span>Caught</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchMode("BOWLED")}
            className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-bold transition-all active:scale-95 ${
              mode === "BOWLED"
                ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
            }`}
          >
            <WicketsIcon className="size-5 shrink-0" />
            <span>Bowled</span>
          </button>
        </div>

        {/* Caught Section: Toggle (Caught / Stump Out) + Bowling Team List */}
        {mode === "CAUGHT" && (
          <div>
            {canStumpOut && (
              <div className="mb-3 flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800/80">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                  {effectiveIsStumpOut ? "Stump Out" : "Caught Out"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={effectiveIsStumpOut}
                  aria-label="Toggle stump out"
                  onClick={handleToggleStump}
                  className={`relative flex h-7 w-12 items-center rounded-full p-1 transition-colors active:scale-95 ${
                    effectiveIsStumpOut
                      ? "bg-neutral-900 dark:bg-lime-500"
                      : "bg-neutral-300 dark:bg-neutral-700"
                  }`}
                >
                  <span
                    className={`size-5 rounded-full bg-white shadow transition-transform ${
                      effectiveIsStumpOut ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            )}

            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              {effectiveIsStumpOut
                ? "Select who stumped"
                : "Select who took the catch"}
            </p>
            <ul className="flex max-h-52 flex-col gap-1.5 overflow-y-auto pr-0.5">
              {fielderOptions.map((player) => (
                <li key={player.id}>
                  <button
                    type="button"
                    onClick={() => handlePickFielder(player.id)}
                    className="flex w-full items-center gap-2.5 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2 text-left transition-all hover:border-lime-400 hover:bg-lime-50 active:scale-[0.98] dark:border-neutral-700 dark:bg-neutral-800/80 dark:hover:border-lime-500 dark:hover:bg-neutral-800"
                  >
                    <PlayerAvatar player={player} size="size-9" />
                    <span className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-neutral-900 dark:text-neutral-200">
                        {player.name}
                      </span>
                      {player.id === jokerId && (
                        <span className="shrink-0 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800">
                          J
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-[10px] font-bold uppercase text-neutral-400">
                      {effectiveIsStumpOut ? "Stump" : "Catch"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Bowled Section: Bowled (by default bowler) + Self-Out side-by-side */}
        {mode === "BOWLED" && (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                vibrate(25);
                onConfirm({
                  dismissalType: "BOWLED",
                  fielderId: bowler?.id ?? null,
                });
              }}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-center transition-all hover:border-rose-400 hover:bg-rose-50 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800/80 dark:hover:border-rose-500 dark:hover:bg-rose-950/30"
            >
              <WicketsIcon className="size-7 text-rose-600 dark:text-rose-400" />
              <span className="text-sm font-bold text-neutral-900 dark:text-neutral-200">
                Bowled
              </span>
              {bowler && (
                <span className="flex max-w-full items-center gap-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  <PlayerAvatar player={bowler} size="size-4" />
                  <span className="truncate">{bowler.name}</span>
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                vibrate(25);
                onConfirm({
                  dismissalType: "SELF_OUT",
                  fielderId: null,
                });
              }}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-center transition-all hover:border-rose-400 hover:bg-rose-50 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800/80 dark:hover:border-rose-500 dark:hover:bg-rose-950/30"
            >
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <GiCricketBat className="size-6" />
                <WicketsIcon className="size-6" />
              </span>
              <span className="text-sm font-bold text-neutral-900 dark:text-neutral-200">
                Self-Out
              </span>
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                Hit wicket
              </span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onCancel}
          className="mt-4 w-full rounded-xl border border-neutral-200 py-2.5 text-xs font-semibold text-neutral-700 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
