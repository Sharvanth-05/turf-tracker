"use client";

import { PlayerAvatar } from "@/components/match/MatchPickers";

export default function NewBatterModal({
  dismissedName,
  availableBatters,
  jokerId,
  onSelect,
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-batter-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
        <h3
          id="new-batter-title"
          className="text-base font-bold text-neutral-900 dark:text-white"
        >
          Wicket! Choose New Batter
        </h3>
        <p className="mt-1 mb-4 text-xs text-neutral-500 dark:text-neutral-400">
          {dismissedName ? (
            <>
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                {dismissedName}
              </span>{" "}
              is out. Select the next batter to take strike.
            </>
          ) : (
            "Select the next batter to take strike."
          )}
        </p>

        <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {availableBatters.map((player) => (
            <li key={player.id}>
              <button
                type="button"
                onClick={() => onSelect(player.id)}
                className="flex w-full items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2.5 text-left transition-all hover:border-lime-400 hover:bg-lime-50 active:scale-[0.98] dark:border-neutral-700 dark:bg-neutral-800/80 dark:hover:border-lime-500 dark:hover:bg-neutral-800"
              >
                <PlayerAvatar player={player} size="size-10" />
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
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
