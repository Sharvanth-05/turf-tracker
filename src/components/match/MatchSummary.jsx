"use client";

import Image from "next/image";
import { LuCheck, LuPlus, LuSave } from "react-icons/lu";
import { PiDownloadSimpleBold, PiTrashBold } from "react-icons/pi";
import { cookie } from "@/helpers/fonts";
import { getAvatarById, resolveAvatarBgColor } from "@/helpers/presets";

export default function MatchSummary({
  winnerInfo,
  winningCaptain,
  superOverCount,
  savedMatchId,
  onUnsaveMatch,
  onDownloadMatch,
  onRequestDelete,
  onNewMatch,
}) {
  const avatar = winningCaptain ? getAvatarById(winningCaptain.avatarId) : null;
  const bgColor = winningCaptain
    ? resolveAvatarBgColor(winningCaptain.backgroundId)
    : null;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
      {winningCaptain && avatar && (
        <div
          style={{ backgroundColor: bgColor }}
          className="relative mb-5 size-36 overflow-hidden rounded-3xl shadow-xl"
        >
          <Image
            src={avatar.image}
            alt={winningCaptain.name}
            fill
            sizes="160px"
            preload
            className="object-contain object-bottom"
          />
        </div>
      )}

      <h2
        className={`${cookie.className} text-5xl leading-tight tracking-wide text-neutral-900 dark:text-white`}
      >
        {winnerInfo.name}
      </h2>
      <p className="text-lg -mt-5 font-bold text-neutral-800 dark:text-neutral-300">
        {winnerInfo.side === "TIE" ? "ended in a draw" : "has won the match"}
      </p>
      <p className="mt-1 text-sm font-medium text-neutral-600 dark:text-neutral-400">
        {winnerInfo.margin}
        {superOverCount > 0 ? ` · Super Over #${superOverCount}` : ""}
      </p>
      <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-lime-100 px-2.5 py-0.5 text-[10px] font-bold text-lime-900 dark:bg-lime-950/60 dark:text-lime-300">
        <LuCheck className="size-3" />
        <span>
          {savedMatchId ? "Saved automatically" : "Not saved (discarded)"}
        </span>
      </p>

      {/* 3 buttons side by side: Don't Save (when auto-saved), Download, Delete */}
      <div className="mt-6 flex items-center justify-center gap-2.5">
        {savedMatchId ? (
          <button
            type="button"
            onClick={onUnsaveMatch}
            className="flex h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <LuSave className="size-4.5" />
            <span>Don&apos;t Save</span>
          </button>
        ) : (
          <span className="flex h-11 items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 px-4 text-sm font-semibold text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400">
            Not Saved
          </span>
        )}

        <button
          type="button"
          onClick={onDownloadMatch}
          aria-label="Download match data"
          title="Download match data"
          className="flex size-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-800 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
        >
          <PiDownloadSimpleBold className="size-5" />
        </button>

        <button
          type="button"
          onClick={onRequestDelete}
          aria-label="Delete match"
          title="Delete match"
          className="flex size-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 transition-transform active:scale-95 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-400"
        >
          <PiTrashBold className="size-5" />
        </button>
      </div>

      {/* Compact + New Match button (not full width) */}
      <button
        type="button"
        onClick={onNewMatch}
        className="mt-4 inline-flex items-center gap-1.5 rounded-2xl border-2 border-neutral-100 bg-black px-5 py-2.5 text-sm font-semibold text-neutral-100 inset-shadow-[0_0_10px] inset-shadow-neutral-300 transition-transform active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-900 dark:inset-shadow-[0_0_10px] dark:inset-shadow-neutral-900/50"
      >
        <LuPlus className="size-4 text-lime-300 dark:text-lime-700" />
        <span>New Match</span>
      </button>
    </div>
  );
}
