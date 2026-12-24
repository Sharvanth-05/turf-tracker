"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BiCricketBall } from "react-icons/bi";
import { GiCricketBat } from "react-icons/gi";
import {
  LuChevronRight,
  LuDownload,
  LuMonitor,
  LuMoon,
  LuSearch,
  LuSun,
  LuUpload,
  LuUserPlus,
  LuX,
} from "react-icons/lu";
import { PlayerAvatar } from "@/components/match/MatchPickers";
import { useTheme } from "@/components/providers/ThemeProvider";
import { downloadJsonFile, vibrate } from "@/components/ui/HoldDeleteModal";
import {
  exportAllData,
  getMePlayerId,
  getPlayers,
  importAllData,
  setMePlayerId,
} from "@/helpers/storage";
import { CURRENT_VERSION } from "@/helpers/versionNotes";

const THEME_OPTIONS = [
  { id: "dark", label: "Dark", Icon: LuMoon },
  { id: "light", label: "Light", Icon: LuSun },
  { id: "system", label: "System", Icon: LuMonitor },
];

function RoleIcon({ roleTag, className = "size-3.5 text-neutral-700" }) {
  if (roleTag === "Batsman") return <GiCricketBat className={className} />;
  if (roleTag === "Bowler") return <BiCricketBall className={className} />;
  return (
    <span className="inline-flex items-center gap-0.5">
      <GiCricketBat className={className} />
      <BiCricketBall className={className} />
    </span>
  );
}

export default function SettingsModal({ open, onClose }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef(null);

  const [players, setPlayers] = useState([]);
  const [mePlayerId, setMePlayerIdState] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [statusType, setStatusType] = useState("success");
  const [mustPickMePlayers, setMustPickMePlayers] = useState(null);
  const [meSearchQuery, setMeSearchQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    setPlayers(getPlayers());
    setMePlayerIdState(getMePlayerId());
    setStatusMsg("");
  }, [open]);

  const mePlayer = players.find((p) => p.id === mePlayerId) ?? null;

  function handleExport() {
    vibrate(12);
    const json = exportAllData();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(json, `turf-tracker-backup-${dateStamp}.json`);
    setStatusType("success");
    setStatusMsg("All data exported successfully.");
  }

  function handleTriggerImport() {
    vibrate(9);
    fileInputRef.current?.click();
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const result = importAllData(text);
      const importedPlayers = result.players ?? [];
      setPlayers(importedPlayers);

      const currentMeId = getMePlayerId();
      const meExists =
        currentMeId && importedPlayers.some((p) => p.id === currentMeId);

      if (!meExists && importedPlayers.length > 0) {
        setMePlayerId("");
        setMePlayerIdState("");
        setStatusMsg("");
        setMeSearchQuery("");
        setMustPickMePlayers(importedPlayers);
        vibrate([15, 30, 20]);
        return;
      }

      setStatusType("success");
      setStatusMsg(
        `Imported ${importedPlayers.length} players, ${result.locations?.length ?? 0} venues, ${result.matches?.length ?? 0} matches.`,
      );
      vibrate([15, 25, 18]);
      setTimeout(() => {
        window.location.reload();
      }, 650);
    } catch {
      setStatusType("error");
      setStatusMsg("Invalid backup JSON file. Please try again.");
      vibrate(30);
    }
  }

  function handlePickMeAfterImport(playerId) {
    vibrate([15, 25, 18]);
    setMePlayerId(playerId);
    setMePlayerIdState(playerId);
    setMustPickMePlayers(null);
    setMeSearchQuery("");
    onClose();
    window.location.reload();
  }

  function handleCreateMePlayer() {
    vibrate(10);
    setMustPickMePlayers(null);
    setMeSearchQuery("");
    onClose();
    router.push("/players");
  }

  if (!open && !mustPickMePlayers) return null;

  // Non-dismissible post-import "Who are you on this phone?" picker
  if (mustPickMePlayers) {
    const query = meSearchQuery.trim().toLowerCase();
    const filteredMePlayers = query
      ? mustPickMePlayers.filter(
          (p) =>
            p.name?.toLowerCase().includes(query) ||
            p.roleTag?.toLowerCase().includes(query),
        )
      : mustPickMePlayers;

    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Who are you on this phone?"
        className="pointer-events-auto fixed inset-0 z-70 flex items-start justify-center bg-black/60 px-4 pt-10 pb-6 backdrop-blur-xs"
      >
        <div className="animate-modal-pop flex max-h-[calc(100dvh-4rem)] w-full max-w-sm flex-col rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
          <div className="shrink-0">
            <h2 className="text-base font-black text-neutral-900 dark:text-white">
              Who are you on this phone?
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Every device needs its own{" "}
              <strong className="text-neutral-800 dark:text-neutral-200">
                Me
              </strong>{" "}
              player. Select yourself from the imported players or create a new
              player.
            </p>

            {/* Search players */}
            <div className="relative mt-3">
              <LuSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={meSearchQuery}
                onChange={(e) => setMeSearchQuery(e.target.value)}
                placeholder="Search player name..."
                aria-label="Search imported players"
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pr-8 pl-9 text-xs font-semibold text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-neutral-300"
              />
              {meSearchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setMeSearchQuery("")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                >
                  <LuX className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <ul className="mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain pr-0.5 pb-1">
            {filteredMePlayers.length === 0 ? (
              <li className="rounded-2xl border border-dashed border-neutral-200 py-6 text-center text-xs font-semibold text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                No players match &ldquo;{meSearchQuery.trim()}&rdquo;
              </li>
            ) : (
              filteredMePlayers.map((player) => (
                <li key={player.id}>
                  <button
                    type="button"
                    onClick={() => handlePickMeAfterImport(player.id)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-2.5 text-left transition-all hover:bg-neutral-100 active:scale-[0.98] dark:border-neutral-700 dark:bg-neutral-800/80 dark:hover:bg-neutral-700"
                  >
                    <PlayerAvatar player={player} size="size-10" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <RoleIcon
                          roleTag={player.roleTag}
                          className="size-3.5 text-neutral-700 dark:text-neutral-300"
                        />
                        <p className="truncate text-sm font-bold text-neutral-900 dark:text-neutral-200">
                          {player.name}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-lime-400 px-2.5 py-1 text-[10px] font-black uppercase text-lime-950">
                      This is Me
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>

          <button
            type="button"
            onClick={handleCreateMePlayer}
            className="mt-3 shrink-0 flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-900 bg-neutral-900 py-2.5 text-xs font-bold text-white transition-transform active:scale-95 dark:border-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:inset-shadow-[0_0_6px] dark:inset-shadow-neutral-900/50"
          >
            <LuUserPlus className="size-4 text-lime-400 dark:text-lime-700" />
            <span>Create New Player as Me</span>
          </button>
        </div>
      </div>,
      document.body,
    );
  }

  return (
    <>
      {/* Transparent outside-tap backdrop (below footer buttons so Settings button still toggles closed) */}
      <button
        type="button"
        aria-label="Close Settings"
        onClick={onClose}
        className="pointer-events-auto fixed inset-0 z-30 cursor-default bg-transparent"
      />

      {/* Floating rounded popover anchored directly above the Settings gear button */}
      <div
        role="dialog"
        aria-modal="false"
        aria-label="Settings"
        className="pointer-events-auto animate-modal-pop fixed right-10 bottom-[calc(3.25rem+env(safe-area-inset-bottom))] z-50 w-[min(calc(100vw-3.5rem),18.5rem)] rounded-3xl border border-neutral-200 bg-white p-2 shadow-2xl shadow-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:shadow-neutral-950/60"
      >
        {/* Hidden file input for Import */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Row 1 (Top): Import & Export Data side by side (swapped icons) */}
        <div className="mb-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleTriggerImport}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-neutral-200 bg-neutral-50 py-2.5 text-xs font-bold text-neutral-900 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-200"
          >
            <LuDownload className="size-4" />
            <span>Import Data</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-lime-200 bg-lime-400/90 py-2.5 text-xs font-bold text-lime-950 inset-shadow-[0_0_5px] inset-shadow-lime-700 transition-transform active:scale-95"
          >
            <LuUpload className="size-4" />
            <span>Export Data</span>
          </button>
        </div>

        {statusMsg && (
          <p
            className={`mb-3 rounded-xl px-3 py-2 text-[11px] font-semibold ${
              statusType === "error"
                ? "bg-rose-50 text-rose-700"
                : "bg-lime-50/60 text-lime-800"
            }`}
          >
            {statusMsg}
          </p>
        )}

        {/* Row 2: Theme toggle (icon + text for active only, icons for rest) | Version link > */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1 dark:border-neutral-700 dark:bg-neutral-900">
            {THEME_OPTIONS.map(({ id, label, Icon }) => {
              const isActive = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-label={label}
                  title={label}
                  aria-pressed={isActive}
                  onClick={() => {
                    vibrate(9);
                    setTheme(id);
                  }}
                  className={`flex h-8 items-center justify-center rounded-lg border px-2.5 text-[11px] font-bold transition-all duration-200 active:scale-95 ${
                    isActive
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                      : "border-transparent bg-transparent text-neutral-600 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  }`}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span
                    className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
                      isActive
                        ? "ml-1.5 max-w-16 opacity-100"
                        : "ml-0 max-w-0 opacity-0"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          <Link
            href="/versions"
            onClick={() => {
              vibrate(6);
              onClose();
            }}
            className="flex h-8.5 items-center rounded-xl border border-neutral-200 bg-neutral-50 text-xs font-bold text-neutral-800 pl-3 pr-0.5 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-200"
          >
            <span>{CURRENT_VERSION}</span>
            <LuChevronRight className="size-3.5 ml-2 text-neutral-400" />
          </Link>
        </div>

        {/* Row 3 (Bottom): Full-width "Me" Avatar card with role icon beside name */}
        {mePlayer ? (
          <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-800/80">
            <PlayerAvatar player={mePlayer} size="size-12" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <RoleIcon
                  roleTag={mePlayer.roleTag}
                  className="size-4 shrink-0 text-neutral-700 dark:text-neutral-300"
                />
                <p className="truncate text-sm font-black text-neutral-900 dark:text-neutral-200">
                  {mePlayer.name}
                </p>
                <span className="shrink-0 rounded-full bg-lime-400 px-2 py-0.5 text-[9px] font-black uppercase text-lime-950">
                  Me
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {mePlayer.roleTag}
              </p>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleCreateMePlayer}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-3 text-left transition-transform active:scale-[0.99] dark:border-neutral-600 dark:bg-neutral-800/80"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-900 dark:text-neutral-200">
                No &ldquo;Me&rdquo; player set
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Tap to create your profile on this phone
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400 text-lime-950">
              <LuUserPlus className="size-4" />
            </span>
          </button>
        )}
      </div>
    </>
  );
}
