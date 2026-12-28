"use client";

import { PlayerAvatar } from "@/components/match/MatchPickers";

export default function NewBowlerModal({
  nextOverNumber,
  availableBowlers,
  previousBowlerId,
  previousOverBowlerIds = [],
  bowlerOverMap = {},
  jokerId,
  playerStats,
  onSelect,
}) {
  const blockedIds =
    previousOverBowlerIds.length > 0
      ? previousOverBowlerIds
      : previousBowlerId
        ? [previousBowlerId]
        : [];
  const hasOtherOptions = availableBowlers.some(
    (player) => !blockedIds.includes(player.id),
  );
  // Always block previous-over bowler(s) whenever another bowler is available.
  // Only unblock when ALL bowlers on the team bowled in the last over (e.g., 2-player Baby Over).
  const shouldBlockPrev = hasOtherOptions;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-bowler-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
        <h3
          id="new-bowler-title"
          className="text-base font-bold text-neutral-900 dark:text-white"
        >
          Choose Bowler for Over {nextOverNumber}
        </h3>
        <p className="mt-1 mb-4 text-xs text-neutral-500 dark:text-neutral-400">
          Select who is bowling the next over.
        </p>

        <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {availableBowlers.map((player) => {
            const stats = playerStats[player.id];
            const isPrev = blockedIds.includes(player.id);
            const isDisabled = isPrev && shouldBlockPrev;
            const oversBowledList = bowlerOverMap[player.id] ?? [];

            return (
              <li key={player.id}>
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onSelect(player.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2.5 text-left transition-all hover:border-lime-400 hover:bg-lime-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-neutral-200 disabled:hover:bg-neutral-50/70 dark:border-neutral-700 dark:bg-neutral-800/80 dark:hover:border-lime-500 dark:hover:bg-neutral-800 dark:disabled:hover:border-neutral-700 dark:disabled:hover:bg-neutral-800/80"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar player={player} size="size-10" />
                    <span className="flex min-w-0 flex-col">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-neutral-900 dark:text-neutral-200">
                          {player.name}
                        </span>
                        {player.id === jokerId && (
                          <span className="shrink-0 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800">
                            J
                          </span>
                        )}
                        {oversBowledList.length > 0 && (
                          <span className="shrink-0 rounded-full bg-neutral-200/80 px-1.5 py-0.5 text-[9px] font-bold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200">
                            Ov {oversBowledList.join(", ")}
                          </span>
                        )}
                      </span>
                      {isPrev && (
                        <span className="text-[10px] font-semibold text-rose-500 dark:text-rose-400">
                          {isDisabled
                            ? "Bowled last over"
                            : "Bowled last over (only option)"}
                        </span>
                      )}
                    </span>
                  </span>

                  <span className="shrink-0 text-sm font-black text-neutral-800 dark:text-neutral-200">
                    {stats ? stats.runsConceded : 0}/{stats ? stats.wickets : 0}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
