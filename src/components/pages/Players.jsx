"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BiCricketBall } from "react-icons/bi";
import { GiCricketBat } from "react-icons/gi";
import { LuSearch, LuX } from "react-icons/lu";
import {
  PiArrowLeftBold,
  PiPencilSimpleBold,
  PiTrashBold,
  PiUserPlusBold,
} from "react-icons/pi";
import HoldDeleteModal, {
  downloadJsonFile,
  slugifyFilename,
  vibrate,
} from "@/components/ui/HoldDeleteModal";
import { cookie } from "@/helpers/fonts";
import {
  DEFAULT_AVATAR_COLOR,
  getAvatarById,
  PLAYER_AVATARS,
  PLAYER_ROLES,
  resolveAvatarBgColor,
} from "@/helpers/presets";
import {
  addPlayer,
  deletePlayer,
  exportPlayerData,
  getMePlayerId,
  getPlayers,
  setMePlayerId,
} from "@/helpers/storage";

function AvatarGraphic({ avatar }) {
  return (
    <Image
      src={avatar.image}
      alt={avatar.label}
      fill
      sizes="80px"
      className="object-contain object-bottom"
    />
  );
}

function RoleIcon({ roleTag, className = "size-4 text-neutral-700" }) {
  if (roleTag === "Batsman") {
    return (
      <span
        role="img"
        aria-label="Batsman"
        title="Batsman"
        className="inline-flex items-center"
      >
        <GiCricketBat className={className} />
      </span>
    );
  }

  if (roleTag === "Bowler") {
    return (
      <span
        role="img"
        aria-label="Bowler"
        title="Bowler"
        className="inline-flex items-center"
      >
        <BiCricketBall className={className} />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label="All-Rounder"
      title="All-Rounder"
      className="inline-flex items-center gap-1"
    >
      <GiCricketBat className={className} />
      <BiCricketBall className={className} />
    </span>
  );
}

export default function Players() {
  const [players, setPlayers] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  const [name, setName] = useState("");
  const [roleTag, setRoleTag] = useState(PLAYER_ROLES[0]);
  const [avatarId, setAvatarId] = useState(PLAYER_AVATARS[0].id);
  const [backgroundId, setBackgroundId] = useState(DEFAULT_AVATAR_COLOR);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [mePlayerId, setMePlayerIdState] = useState("");
  const [sortBy, setSortBy] = useState("date"); // "date" | "name"
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState("");
  const [playerToDelete, setPlayerToDelete] = useState(null);

  useEffect(() => {
    setPlayers(getPlayers());
    setMePlayerIdState(getMePlayerId());
    setHydrated(true);
  }, []);

  const sortedPlayers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const copy = query
      ? players.filter(
          (p) =>
            p.name?.toLowerCase().includes(query) ||
            p.roleTag?.toLowerCase().includes(query),
        )
      : [...players];
    if (sortBy === "name") {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      copy.sort((a, b) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tB - tA;
      });
    }
    return copy;
  }, [players, sortBy, searchQuery]);

  const selectedAvatar = getAvatarById(avatarId);
  const avatarBgColor = resolveAvatarBgColor(backgroundId);

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter a player name.");
      return;
    }

    const updated = addPlayer({
      name: trimmed,
      roleTag,
      avatarId,
      backgroundId,
    });
    if (!mePlayerId && updated[0]?.id) {
      setMePlayerId(updated[0].id);
      setMePlayerIdState(updated[0].id);
    }
    setPlayers(updated);
    setName("");
    setError("");
    setShowAvatarPicker(false);

    vibrate(25);
  }

  function handleToggleMeForPlayer(playerId) {
    if (mePlayerId) return;
    vibrate(9);
    setMePlayerId(playerId);
    setMePlayerIdState(playerId);
  }

  function openDeleteModal(player) {
    vibrate(30);
    setPlayerToDelete(player);
  }

  function handleConfirmDelete() {
    if (!playerToDelete) return;
    const updated = deletePlayer(playerToDelete.id);
    setPlayers(updated);
    if (mePlayerId === playerToDelete.id) {
      setMePlayerIdState("");
    }
    setPlayerToDelete(null);
  }

  function handleDownloadPlayerData(player) {
    const json = exportPlayerData(player.id);
    const filename = `${slugifyFilename(player.name, "player")}-turf-tracker.json`;
    downloadJsonFile(json, filename);
  }

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-32">
      <div className="sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between bg-white px-4 pt-4 pb-2.5 dark:bg-neutral-900">
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-800 backdrop-blur-xs transition-transform active:scale-95 dark:border-neutral-700 dark:text-neutral-200"
        >
          <PiArrowLeftBold className="size-3.5" />
          <span>Home</span>
        </Link>

        <h1
          className={`${cookie.className} text-3xl text-neutral-900 dark:text-white`}
        >
          Players
        </h1>

        <div className="flex items-center gap-2 border rounded-xl border-neutral-200 pl-2.5 dark:border-neutral-700">
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Total
          </p>
          <span className="px-3 py-1 pt-1.5 text-sm font-bold text-neutral-900 border-l border-neutral-200 drop-shadow-xl dark:border-neutral-700 dark:text-neutral-200">
            {hydrated ? players.length : 0}
          </span>
        </div>
      </div>

      {/* Add Player Form */}
      <form
        onSubmit={handleSubmit}
        className="mb-4 rounded-3xl border border-neutral-200 p-4 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-800/40"
      >
        {/* Live Profile Preview Card */}
        <div className="mb-4 flex items-center gap-3.5 rounded-2xl border border-neutral-200 p-3.5 dark:border-neutral-700">
          <button
            type="button"
            onClick={() => setShowAvatarPicker((open) => !open)}
            aria-label="Choose profile avatar"
            style={{ backgroundColor: avatarBgColor }}
            className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 text-white transition-transform active:scale-95 dark:border-neutral-700"
          >
            <AvatarGraphic avatar={selectedAvatar} />
            <span className="absolute right-1 bottom-1 flex size-5 items-center justify-center rounded-full bg-neutral-900/80 text-white">
              <PiPencilSimpleBold className="size-2.5" />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <RoleIcon
                roleTag={roleTag}
                className="size-4 shrink-0 text-neutral-700 dark:text-neutral-300"
              />
              <p className="truncate text-lg font-bold leading-tight text-neutral-900 dark:text-neutral-200">
                {name.trim() || "Player Name"}
              </p>
            </div>
            <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
              Tap avatar to change PNG profile
            </p>
          </div>
        </div>

        {/* Expandable Preset Avatar Picker */}
        {showAvatarPicker && (
          <div className="mb-4 rounded-lg border border-neutral-200 bg-neutral-50/90 p-2.5 dark:border-neutral-700 dark:bg-neutral-900/70">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Choose Avatar
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PLAYER_AVATARS.map((avatar) => {
                const isSelected = avatar.id === avatarId;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => {
                      setAvatarId(avatar.id);
                      setShowAvatarPicker(false);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 transition-all active:scale-95 ${
                      isSelected
                        ? "border-lime-500 bg-lime-100 text-lime-900 dark:border-lime-400 dark:bg-lime-950/60 dark:text-lime-200"
                        : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                    }`}
                  >
                    <div
                      style={{ backgroundColor: avatarBgColor }}
                      className="relative flex size-12 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-700"
                    >
                      <AvatarGraphic avatar={avatar} />
                    </div>
                    <span className="text-[11px] font-medium">
                      {avatar.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Player Name */}
        <div className="mb-3.5">
          <label
            htmlFor="player-name"
            className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
          >
            Player Name
          </label>
          <input
            id="player-name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError("");
            }}
            placeholder="e.g., Cherry"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-200 dark:placeholder:text-neutral-500"
          />
          {error && (
            <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>
          )}
        </div>

        {/* Cosmetic Role Badge */}
        <div className="mb-3.5">
          <span className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            Role{" "}
            <span className="font-normal text-neutral-400">(cosmetic)</span>
          </span>
          <div className="grid grid-cols-3 gap-2">
            {PLAYER_ROLES.map((role) => {
              const isSelected = role === roleTag;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleTag(role)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all active:scale-95 ${
                    isSelected
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  }`}
                >
                  <RoleIcon
                    roleTag={role}
                    className={`size-4 ${isSelected ? "text-white dark:text-neutral-900" : "text-neutral-700 dark:text-neutral-300"}`}
                  />
                  <span>{role}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Avatar Background Color Picker */}
        <div className="mb-3.5">
          <label
            htmlFor="avatar-bg-color"
            className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
          >
            Avatar Background Color
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-neutral-200 px-3 py-2 dark:border-neutral-700">
            <input
              id="avatar-bg-color"
              type="color"
              value={avatarBgColor}
              onChange={(event) => setBackgroundId(event.target.value)}
              className="h-9 w-12 cursor-pointer rounded-lg border-0 bg-transparent p-0"
            />
            <span className="font-mono text-xs font-semibold uppercase text-neutral-700 dark:text-neutral-300">
              {avatarBgColor}
            </span>
          </div>
        </div>

        {/* "Me" Default Profile Toggle (strictly ON & locked until this device has a Me player) */}
        {!mePlayerId && (
          <button
            type="button"
            role="switch"
            aria-checked={true}
            disabled
            className="mb-4 flex w-full items-center justify-between gap-3 rounded-xl border border-neutral-900 bg-neutral-900 px-3.5 py-2.5 text-left text-white dark:border-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:inset-shadow-[0_0_5px] dark:inset-shadow-neutral-900/50"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold">Me (Required)</p>
              <p className="text-[11px] text-neutral-300 dark:text-neutral-600">
                First player on this phone is locked as Me
              </p>
            </div>
            <span className="flex h-6 w-11 shrink-0 items-center rounded-full bg-lime-400 p-0.5 dark:bg-lime-600">
              <span className="size-5 translate-x-5 rounded-full bg-white shadow-sm" />
            </span>
          </button>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-lime-200 bg-lime-400/90 py-3 text-sm font-semibold text-lime-900 inset-shadow-[0_0_5px] inset-shadow-lime-700 transition-transform active:scale-95"
        >
          <PiUserPlusBold className="size-4.5" />
          <span>Add Player</span>
        </button>
      </form>

      {/* Saved Players List */}
      <section>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-neutral-800 dark:text-white">
            Saved Players
          </h2>
          <div className="flex items-center gap-0.5 rounded-xl border border-neutral-200 bg-white p-0.5 dark:border-neutral-700 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => {
                vibrate(9);
                setSortBy("date");
              }}
              className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all active:scale-95 ${
                sortBy === "date"
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
            >
              Date Added
            </button>
            <button
              type="button"
              onClick={() => {
                vibrate(9);
                setSortBy("name");
              }}
              className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all active:scale-95 ${
                sortBy === "name"
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
            >
              Name
            </button>
          </div>
        </div>

        {/* Search box */}
        {players.length > 0 && (
          <div className="relative mb-3">
            <LuSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search players..."
              aria-label="Search players"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pr-8 pl-9 text-xs font-semibold text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-neutral-300"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
              >
                <LuX className="size-3.5" />
              </button>
            )}
          </div>
        )}

        {!hydrated ? (
          <p className="rounded-2xl border border-neutral-200/80 bg-white/70 p-4 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
            Loading players...
          </p>
        ) : players.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 bg-white/70 p-5 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
            No players yet. Add your squad above to start tracking matches.
          </p>
        ) : sortedPlayers.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 bg-white/70 p-5 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
            No players match &ldquo;{searchQuery.trim()}&rdquo;.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {sortedPlayers.map((player) => {
              const avatar = getAvatarById(player.avatarId);
              const playerBgColor = resolveAvatarBgColor(player.backgroundId);

              return (
                <li
                  key={player.id}
                  className="flex items-center gap-2 rounded-xl border border-neutral-200 px-2 py-1.5 dark:border-neutral-700"
                >
                  <Link
                    href={`/stats?player=${player.id}`}
                    onClick={() => vibrate(9)}
                    className="flex min-w-0 flex-1 items-center gap-2 active:scale-[0.98]"
                  >
                    <div
                      style={{ backgroundColor: playerBgColor }}
                      className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 text-white dark:border-neutral-700"
                    >
                      <AvatarGraphic avatar={avatar} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        title={player.name}
                        className="truncate text-xs font-bold leading-tight text-neutral-900 dark:text-neutral-200"
                      >
                        {player.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1">
                        <RoleIcon
                          roleTag={player.roleTag}
                          className="size-3 shrink-0 text-neutral-600 dark:text-neutral-400"
                        />
                        {mePlayerId === player.id && (
                          <span className="shrink-0 rounded-full bg-lime-400 px-1 py-px text-[8px] font-black uppercase text-lime-950">
                            Me
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  <div className="flex shrink-0 items-center gap-1">
                    {!mePlayerId && (
                      <button
                        type="button"
                        aria-pressed={false}
                        onClick={() => handleToggleMeForPlayer(player.id)}
                        className="flex h-7 items-center justify-center rounded-lg border border-neutral-200 px-1.5 text-[9px] font-bold text-neutral-600 transition-all hover:bg-neutral-100 active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        Me
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openDeleteModal(player)}
                      aria-label={`Delete ${player.name}`}
                      className="flex size-7 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition-transform hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <PiTrashBold className="size-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {playerToDelete && (
        <HoldDeleteModal
          title={`Delete ${playerToDelete.name}?`}
          description={
            <>
              Deleting{" "}
              <span className="font-semibold text-neutral-900">
                {playerToDelete.name}
              </span>{" "}
              will also delete their entire game data. Are you sure you want to
              proceed?
            </>
          }
          preview={
            <div className="flex items-center gap-3">
              <div
                style={{
                  backgroundColor: resolveAvatarBgColor(
                    playerToDelete.backgroundId,
                  ),
                }}
                className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200"
              >
                <AvatarGraphic
                  avatar={getAvatarById(playerToDelete.avatarId)}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-neutral-900">
                  {playerToDelete.name}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500">
                  <RoleIcon
                    roleTag={playerToDelete.roleTag}
                    className="size-3.5 text-neutral-600"
                  />
                  <span>{playerToDelete.roleTag}</span>
                </div>
              </div>
            </div>
          }
          downloadLabel="Download Player Data"
          onDownload={() => handleDownloadPlayerData(playerToDelete)}
          onCancel={() => setPlayerToDelete(null)}
          onConfirmDelete={handleConfirmDelete}
        />
      )}
    </main>
  );
}
