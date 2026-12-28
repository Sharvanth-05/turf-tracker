"use client";

import Link from "next/link";
import { useState } from "react";
import { BiSolidCricketBall } from "react-icons/bi";
import {
  LuCrown,
  LuMoon,
  LuPlus,
  LuRotateCcw,
  LuShuffle,
  LuSun,
  LuX,
} from "react-icons/lu";
import { CustomPicker, PlayerAvatar } from "@/components/match/MatchPickers";
import { vibrate } from "@/components/ui/HoldDeleteModal";
import { QUICK_OVERS } from "@/helpers/matchUtils";

export default function MatchSetup({
  hydrated,
  locations,
  players,
  locationId,
  setLocationId,
  locationOptions,
  selectedLocation,
  timeSlot,
  setTimeSlot,
  captainAId,
  captainBId,
  captainA,
  captainB,
  jokerId,
  jokerPlayer,
  sideAName,
  sideBName,
  sideAIds,
  sideBIds,
  allMatchPlayerIds,
  playerPickerOptions,
  onSelectCaptain,
  onAssignPlayer,
  totalOvers,
  setTotalOvers,
  tossWinnerSide,
  setTossWinnerSide,
  tossDecision,
  setTossDecision,
  setupError,
  onStartMatch,
  previousMatch,
  onUsePreviousTeams,
  onPopulateRandomTeams,
  runRules = { wideRun: false, noBallRun: false },
  setRunRules,
}) {
  const [showCustomOvers, setShowCustomOvers] = useState(
    !QUICK_OVERS.includes(Number(totalOvers)),
  );
  const [showPopulateModal, setShowPopulateModal] = useState(false);
  const [teamACount, setTeamACount] = useState("2");
  const [teamBCount, setTeamBCount] = useState("2");
  const [includeJoker, setIncludeJoker] = useState(false);
  const [excludedIds, setExcludedIds] = useState([]);
  const [populateError, setPopulateError] = useState("");
  const [timeSlotWarning, setTimeSlotWarning] = useState(null); // "LATE_DAY" | "EARLY_NIGHT" | null

  function handleSelectDaySlot() {
    vibrate(9);
    if (new Date().getHours() >= 18) {
      setTimeSlotWarning("LATE_DAY");
      return;
    }
    setTimeSlot("BEFORE_6PM");
  }

  function handleSelectNightSlot() {
    vibrate(9);
    if (new Date().getHours() < 18) {
      setTimeSlotWarning("EARLY_NIGHT");
      return;
    }
    setTimeSlot("AFTER_6PM");
  }

  function toggleExcludedPlayer(playerId) {
    vibrate(8);
    setExcludedIds((prev) =>
      prev.includes(playerId)
        ? prev.filter((id) => id !== playerId)
        : [...prev, playerId],
    );
    if (populateError) setPopulateError("");
  }

  function openPopulateModal() {
    vibrate(9);
    setExcludedIds([]);
    const hasOdd = players.length >= 3 && players.length % 2 === 1;
    const perSide = Math.max(
      1,
      Math.floor((players.length - (hasOdd ? 1 : 0)) / 2),
    );
    setTeamACount(String(perSide));
    setTeamBCount(String(perSide));
    setIncludeJoker(hasOdd);
    setPopulateError("");
    setShowPopulateModal(true);
  }

  function handleConfirmPopulate(event) {
    event.preventDefault();
    const availableCount = players.filter(
      (p) => !excludedIds.includes(p.id),
    ).length;
    const countA = Number.parseInt(teamACount, 10);
    const countB = Number.parseInt(teamBCount, 10);
    if (!Number.isFinite(countA) || !Number.isFinite(countB)) {
      setPopulateError("Enter valid numbers for Team A and Team B.");
      return;
    }
    const jokerExtra = includeJoker ? 1 : 0;
    const totalNeeded = countA + countB + jokerExtra;
    if (countA < 1 || countB < 1) {
      setPopulateError("Each team must have at least 1 player.");
      return;
    }
    if (countA + jokerExtra < 2 || countB + jokerExtra < 2) {
      setPopulateError(
        "Each team needs at least 2 players (including the Joker).",
      );
      return;
    }
    if (totalNeeded > availableCount) {
      setPopulateError(
        `Only ${availableCount} included player${availableCount === 1 ? "" : "s"} available (need ${totalNeeded}).`,
      );
      return;
    }
    onPopulateRandomTeams?.({
      sideACount: countA,
      sideBCount: countB,
      includeJoker,
      excludedIds,
    });
    setShowPopulateModal(false);
  }

  if (!hydrated) {
    return (
      <p className="rounded-2xl border border-neutral-200 p-4 text-center text-xs text-neutral-500 backdrop-blur-xs">
        Loading setup...
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {previousMatch && (
        <button
          type="button"
          onClick={onUsePreviousTeams}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-lime-300 bg-lime-50/90 px-4 py-3 text-left transition-transform active:scale-[0.98] dark:border-lime-800 dark:bg-neutral-900"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-lime-700 dark:text-lime-400">
              Use Previous Match Teams
            </p>
            <p className="truncate text-[11px] font-medium text-lime-900 dark:text-neutral-200">
              {previousMatch.sideA?.displayName ?? "Team A"} vs{" "}
              {previousMatch.sideB?.displayName ?? "Team B"} ·{" "}
              {previousMatch.totalOvers} Ov
            </p>
          </div>
          <LuRotateCcw className="size-4 shrink-0 text-lime-800 dark:text-lime-400" />
        </button>
      )}

      {/* 1. Location & Time Slot */}
      <section className="relative z-30 rounded-3xl border dark:border-neutral-700 border-neutral-200 p-4 backdrop-blur-xs">
        <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wide dark:text-white text-neutral-600">
          1. Location & Time Slot
        </h2>

        {locations.length === 0 ? (
          <div className="rounded-xl border border-dashed dark:border-neutral-700 border-neutral-300 p-3 text-center">
            <p className="mb-2 text-xs dark:text-neutral-200 text-neutral-600">
              No turfs added yet.
            </p>
            <Link
              href="/locations"
              className="inline-block rounded-xl border border-neutral-900 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Add Location
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-3">
              <CustomPicker
                value={locationId}
                options={locationOptions}
                onChange={setLocationId}
                placeholder="Select turf location"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSelectDaySlot}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition-all active:scale-95 ${
                  timeSlot === "BEFORE_6PM"
                    ? "border-neutral-900 dark:border-neutral-300 dark:bg-white dark:text-neutral-800 bg-neutral-900 text-white"
                    : "border-neutral-200 dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-200 bg-white text-neutral-700"
                }`}
              >
                <LuSun className="size-3.5 dark:text-amber-500 text-amber-400" />
                <span>Day (₹{selectedLocation?.rateBefore6PM ?? 0})</span>
              </button>

              <button
                type="button"
                onClick={handleSelectNightSlot}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition-all active:scale-95 ${
                  timeSlot === "AFTER_6PM"
                    ? "border-neutral-900 dark:border-neutral-300 dark:bg-white dark:text-neutral-800 bg-neutral-900 text-white"
                    : "border-neutral-200 dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-200 bg-white text-neutral-700"
                }`}
              >
                <LuMoon className="size-3.5 dark:text-indigo-500 text-indigo-400" />
                <span>Night (₹{selectedLocation?.rateAfter6PM ?? 0})</span>
              </button>
            </div>
          </>
        )}
      </section>

      {/* 2. Teams */}
      <section className="relative z-20 rounded-3xl border border-neutral-200 p-4 backdrop-blur-xs dark:border-neutral-700">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-600 dark:text-white">
            2. Teams
          </h2>
          {players.length >= 2 && (
            <button
              type="button"
              onClick={openPopulateModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-900 bg-neutral-900 px-2.5 py-1.5 text-[11px] font-bold text-white transition-transform active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
            >
              <LuShuffle className="size-3.5 text-lime-400 dark:text-lime-700" />
              <span>Populate Teams</span>
            </button>
          )}
        </div>

        {players.length < 2 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 p-3 text-center dark:border-neutral-700">
            <p className="mb-2 text-xs text-neutral-600 dark:text-neutral-200">
              Add at least 2 players to start a match.
            </p>
            <Link
              href="/players"
              className="inline-block rounded-xl border border-lime-200 bg-lime-400/90 px-3 py-1.5 text-xs font-semibold text-lime-900"
            >
              Add Players
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <div>
                <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-neutral-600 dark:text-neutral-200">
                  <LuCrown className="size-3 text-amber-500" />
                  <span>Captain A</span>
                </span>
                <CustomPicker
                  value={captainAId}
                  options={playerPickerOptions}
                  disabledValues={[captainBId]}
                  onChange={(val) => onSelectCaptain("A", val)}
                  placeholder="Captain A"
                  compact
                />
              </div>

              <div>
                <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-neutral-600 dark:text-neutral-200">
                  <LuCrown className="size-3 text-indigo-500" />
                  <span>Captain B</span>
                </span>
                <CustomPicker
                  value={captainBId}
                  options={playerPickerOptions}
                  disabledValues={[captainAId]}
                  onChange={(val) => onSelectCaptain("B", val)}
                  placeholder="Captain B"
                  compact
                />
              </div>
            </div>

            <div className="mb-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3 py-2 text-center text-xs font-bold text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
              {sideAName} <span className="text-neutral-400">vs</span>{" "}
              {sideBName}
              {jokerPlayer && (
                <span className="mt-1 block text-[11px] font-semibold text-purple-700 dark:text-purple-400">
                  Joker: {jokerPlayer.name} (plays both sides)
                </span>
              )}
            </div>

            <p className="mb-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              Assign: <strong>A</strong> / <strong>B</strong> /{" "}
              <strong className="text-purple-700 dark:text-purple-400">
                J
              </strong>{" "}
              (Joker) — {sideAIds.length} vs {sideBIds.length}
              {jokerPlayer ? " + 1 Joker" : ""} ({allMatchPlayerIds.length}{" "}
              unique)
            </p>
            {sideAIds.length !== sideBIds.length && (
              <p className="mb-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                Teams must be equal — balance A &amp; B or assign a Joker.
              </p>
            )}

            <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-0.5">
              {players.map((p) => {
                const inA = sideAIds.includes(p.id);
                const inB = sideBIds.includes(p.id);
                const isJoker = p.id === jokerId;
                const isCapA = p.id === captainAId;
                const isCapB = p.id === captainBId;

                return (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 px-2.5 py-2 dark:border-neutral-700"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <PlayerAvatar player={p} />
                      <span className="truncate text-xs font-semibold text-neutral-900 dark:text-neutral-200">
                        {p.name}
                      </span>
                      {(isCapA || isCapB) && (
                        <LuCrown className="size-3 shrink-0 text-amber-500" />
                      )}
                      {isJoker && (
                        <span className="shrink-0 rounded bg-purple-100 px-1 py-0.5 text-[9px] font-bold text-purple-800">
                          J
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={isCapB}
                        onClick={() =>
                          onAssignPlayer(p.id, inA && !isCapA ? null : "A")
                        }
                        className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition-all active:scale-95 disabled:opacity-30 ${
                          inA
                            ? "border-lime-600 bg-lime-400 text-lime-950"
                            : "border-neutral-200 bg-white text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                        }`}
                      >
                        A
                      </button>
                      <button
                        type="button"
                        disabled={isCapA}
                        onClick={() =>
                          onAssignPlayer(p.id, inB && !isCapB ? null : "B")
                        }
                        className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition-all active:scale-95 disabled:opacity-30 ${
                          inB
                            ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                            : "border-neutral-200 bg-white text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                        }`}
                      >
                        B
                      </button>
                      <button
                        type="button"
                        disabled={isCapA || isCapB}
                        onClick={() => onAssignPlayer(p.id, "J")}
                        title="Joker (plays for both teams)"
                        className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition-all active:scale-95 disabled:opacity-30 ${
                          isJoker
                            ? "border-purple-600 bg-purple-600 text-white"
                            : "border-neutral-200 bg-white text-purple-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-purple-400"
                        }`}
                      >
                        J
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {/* Team Lineups Preview */}
      {(sideAIds.length > 0 || sideBIds.length > 0 || jokerPlayer) && (
        <section className="rounded-3xl border border-neutral-200 p-4 backdrop-blur-xs dark:border-neutral-700">
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                key: "A",
                label: "Team A",
                captainId: captainAId,
                ids: sideAIds,
                badgeClass: "bg-lime-400 text-lime-950",
                headerClass: "text-lime-800 dark:text-lime-400",
              },
              {
                key: "B",
                label: "Team B",
                captainId: captainBId,
                ids: sideBIds,
                badgeClass:
                  "bg-neutral-900 text-white dark:bg-white dark:text-neutral-800",
                headerClass: "text-neutral-900 dark:text-neutral-200",
              },
            ].map((team) => {
              const effectivePlayers = [
                ...team.ids
                  .map((id) => players.find((p) => p.id === id))
                  .filter(Boolean),
                ...(jokerPlayer && !team.ids.includes(jokerPlayer.id)
                  ? [jokerPlayer]
                  : []),
              ];
              return (
                <div key={team.key} className="min-w-0">
                  <div className="mb-2 flex items-center justify-between gap-1.5 border-b border-neutral-200 pb-1.5 dark:border-neutral-700">
                    <span
                      className={`truncate text-xs font-black uppercase tracking-wide ${team.headerClass}`}
                    >
                      {team.label}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black leading-none ${team.badgeClass}`}
                    >
                      {effectivePlayers.length}
                    </span>
                  </div>
                  {effectivePlayers.length === 0 ? (
                    <p className="text-[11px] text-neutral-400">No players</p>
                  ) : (
                    <ul className="flex flex-col gap-1.5">
                      {effectivePlayers.map((p) => {
                        const isJoker = jokerPlayer && p.id === jokerPlayer.id;
                        const isCap = p.id === team.captainId;
                        return (
                          <li
                            key={`${team.key}-${p.id}`}
                            className="flex min-w-0 items-center gap-1.5"
                          >
                            <PlayerAvatar player={p} size="size-6" />
                            <span className="truncate text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                              {p.name}
                            </span>
                            {isCap && (
                              <LuCrown className="size-3 shrink-0 text-amber-500" />
                            )}
                            {isJoker && (
                              <span className="shrink-0 rounded bg-purple-100 px-1 py-px text-[8px] font-bold text-purple-800">
                                J
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Overs & Toss */}
      <section className="relative z-10 rounded-3xl border border-neutral-200 p-4 backdrop-blur-xs dark:border-neutral-700">
        <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-neutral-600 dark:text-white">
          3. Overs & Toss
        </h2>

        <div className="mb-3 flex items-center gap-1.5">
          {QUICK_OVERS.map((ov) => {
            const isSelected = !showCustomOvers && Number(totalOvers) === ov;
            return (
              <button
                key={ov}
                type="button"
                onClick={() => {
                  setShowCustomOvers(false);
                  setTotalOvers(ov);
                }}
                className={`flex-1 rounded-xl border py-2 text-xs font-bold transition-all active:scale-95 ${
                  isSelected
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                {ov}
              </button>
            );
          })}

          {showCustomOvers ? (
            <input
              type="number"
              min="1"
              max="50"
              inputMode="numeric"
              value={totalOvers}
              onChange={(e) => setTotalOvers(e.target.value)}
              onBlur={() => {
                if (QUICK_OVERS.includes(Number(totalOvers))) {
                  setShowCustomOvers(false);
                }
              }}
              placeholder="Ov"
              aria-label="Custom total overs"
              className="w-14 rounded-xl border border-neutral-900 bg-white px-2 py-2 text-center text-xs font-bold text-neutral-900 outline-none focus:border-lime-500 dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowCustomOvers(true)}
              aria-label="Custom overs"
              title="Custom overs"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-neutral-300 bg-white text-neutral-700 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
            >
              <LuPlus className="size-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="mb-1 block text-[11px] font-semibold text-neutral-600 dark:text-neutral-200">
              Toss Winner
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setTossWinnerSide("SIDE_A")}
                className={`flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-semibold active:scale-95 ${
                  tossWinnerSide === "SIDE_A"
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                {captainA && <PlayerAvatar player={captainA} size="size-5" />}
                <span className="truncate">
                  {captainA ? captainA.name : "Team A"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTossWinnerSide("SIDE_B")}
                className={`flex min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-semibold active:scale-95 ${
                  tossWinnerSide === "SIDE_B"
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                {captainB && <PlayerAvatar player={captainB} size="size-5" />}
                <span className="truncate">
                  {captainB ? captainB.name : "Team B"}
                </span>
              </button>
            </div>
          </div>

          <div>
            <span className="mb-1 block text-[11px] font-semibold text-neutral-600 dark:text-neutral-200">
              Decision
            </span>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setTossDecision("BAT")}
                className={`rounded-xl border py-2 text-[11px] font-semibold active:scale-95 ${
                  tossDecision === "BAT"
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                Bat
              </button>
              <button
                type="button"
                onClick={() => setTossDecision("BOWL")}
                className={`rounded-xl border py-2 text-[11px] font-semibold active:scale-95 ${
                  tossDecision === "BOWL"
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                    : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                Bowl
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Runs Considered Card: Wide & No-Ball extra run toggles */}
      <section className="rounded-3xl border border-neutral-200 p-4 dark:border-neutral-700 dark:bg-neutral-900/60">
        <h2 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
          Runs Considered
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 dark:border-neutral-700 dark:bg-neutral-800/70">
            <div>
              <p className="text-xs font-bold text-neutral-900 dark:text-white">
                Wide
              </p>
              <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                +1 run
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(runRules?.wideRun)}
              aria-label="Count +1 run for wide"
              onClick={() => {
                vibrate(10);
                setRunRules?.((prev) => ({
                  ...prev,
                  wideRun: !prev?.wideRun,
                }));
              }}
              className={`relative flex h-6 w-11 items-center rounded-full p-0.5 transition-colors active:scale-95 ${
                runRules?.wideRun
                  ? "bg-lime-500"
                  : "bg-neutral-300 dark:bg-neutral-700"
              }`}
            >
              <span
                className={`size-5 rounded-full bg-white shadow transition-transform ${
                  runRules?.wideRun ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 dark:border-neutral-700 dark:bg-neutral-800/70">
            <div>
              <p className="text-xs font-bold text-neutral-900 dark:text-white">
                No-Ball
              </p>
              <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                +1 run
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(runRules?.noBallRun)}
              aria-label="Count +1 run for no-ball"
              onClick={() => {
                vibrate(10);
                setRunRules?.((prev) => ({
                  ...prev,
                  noBallRun: !prev?.noBallRun,
                }));
              }}
              className={`relative flex h-6 w-11 items-center rounded-full p-0.5 transition-colors active:scale-95 ${
                runRules?.noBallRun
                  ? "bg-lime-500"
                  : "bg-neutral-300 dark:bg-neutral-700"
              }`}
            >
              <span
                className={`size-5 rounded-full bg-white shadow transition-transform ${
                  runRules?.noBallRun ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {setupError && (
        <p className="text-center text-xs font-semibold text-rose-600">
          {setupError}
        </p>
      )}

      <button
        type="button"
        onClick={onStartMatch}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-neutral-100 bg-black py-3.5 text-base font-semibold text-neutral-100 inset-shadow-[0_0_10px] inset-shadow-neutral-300 transition-transform active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-900 dark:inset-shadow-[0_0_10px] dark:inset-shadow-neutral-900/50"
      >
        <BiSolidCricketBall className="size-5 text-lime-300/90 dark:text-lime-700" />
        <span>Start Match</span>
      </button>

      {/* Time Slot Warning Modal (both directions: before/after 6 PM mismatch) */}
      {timeSlotWarning && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Time slot warning"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="animate-modal-pop w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
            <h3 className="text-base font-black text-neutral-900 dark:text-white">
              {timeSlotWarning === "LATE_DAY"
                ? "It's after 6 PM right now"
                : "It's before 6 PM right now"}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              {timeSlotWarning === "LATE_DAY" ? (
                <>
                  You selected <strong>Before 6 PM</strong>, but the current
                  time is after 6:00 PM. You should select{" "}
                  <strong>After 6 PM</strong> instead for accurate pricing.
                </>
              ) : (
                <>
                  You selected <strong>After 6 PM</strong>, but the current time
                  is before 6:00 PM. You should select{" "}
                  <strong>Before 6 PM</strong> instead for accurate pricing.
                </>
              )}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  vibrate(9);
                  setTimeSlot(
                    timeSlotWarning === "LATE_DAY" ? "BEFORE_6PM" : "AFTER_6PM",
                  );
                  setTimeSlotWarning(null);
                }}
                className="rounded-xl border border-neutral-200 bg-white py-2.5 text-xs font-bold text-neutral-800 active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
              >
                {timeSlotWarning === "LATE_DAY"
                  ? "Keep Before 6 PM"
                  : "Keep After 6 PM"}
              </button>
              <button
                type="button"
                onClick={() => {
                  vibrate(15);
                  setTimeSlot(
                    timeSlotWarning === "LATE_DAY" ? "AFTER_6PM" : "BEFORE_6PM",
                  );
                  setTimeSlotWarning(null);
                }}
                className="rounded-xl border border-neutral-900 bg-neutral-900 py-2.5 text-xs font-bold text-white active:scale-95 dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
              >
                {timeSlotWarning === "LATE_DAY"
                  ? "Choose After 6 PM"
                  : "Choose Before 6 PM"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Populate Random Teams Modal */}
      {showPopulateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select players on each side"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleConfirmPopulate}
            className="animate-card-in w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-xl bg-neutral-900 text-lime-400 dark:bg-neutral-100 dark:text-lime-700">
                  <LuShuffle className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Select players on each side
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {players.length - excludedIds.length} of {players.length}{" "}
                    included
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowPopulateModal(false)}
                className="flex size-8 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
              >
                <LuX className="size-4" />
              </button>
            </div>

            <div className="mb-3.5 grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="populate-team-a"
                  className="mb-1 block text-xs font-bold text-neutral-700 dark:text-neutral-200"
                >
                  Team A
                </label>
                <input
                  id="populate-team-a"
                  type="number"
                  min={1}
                  max={players.length}
                  value={teamACount}
                  onChange={(e) => {
                    setTeamACount(e.target.value);
                    if (populateError) setPopulateError("");
                  }}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-center text-base font-black text-neutral-900 outline-none focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
                />
              </div>

              <div>
                <label
                  htmlFor="populate-team-b"
                  className="mb-1 block text-xs font-bold text-neutral-700 dark:text-neutral-200"
                >
                  Team B
                </label>
                <input
                  id="populate-team-b"
                  type="number"
                  min={1}
                  max={players.length}
                  value={teamBCount}
                  onChange={(e) => {
                    setTeamBCount(e.target.value);
                    if (populateError) setPopulateError("");
                  }}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-center text-base font-black text-neutral-900 outline-none focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
                />
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={includeJoker}
              onClick={() => {
                vibrate(9);
                setIncludeJoker((prev) => !prev);
                if (populateError) setPopulateError("");
              }}
              className={`mb-4 flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.99] ${
                includeJoker
                  ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
                  : "border-neutral-200 bg-white text-neutral-800 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold">Include a Joker</p>
                <p
                  className={`text-[11px] ${
                    includeJoker
                      ? "text-neutral-300 dark:text-neutral-600"
                      : "text-neutral-500 dark:text-neutral-400"
                  }`}
                >
                  Plays for both teams
                </p>
              </div>
              <span
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  includeJoker
                    ? "bg-lime-400 dark:bg-neutral-900"
                    : "bg-neutral-200 dark:bg-neutral-700"
                }`}
              >
                <span
                  className={`size-5 rounded-full bg-white shadow-sm transition-transform ${
                    includeJoker ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </span>
            </button>

            {/* Exclude Players List */}
            <div className="mb-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-700 dark:text-neutral-200">
                  Exclude Players
                </span>
                {excludedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExcludedIds([])}
                    className="text-[11px] font-semibold text-neutral-500 underline dark:text-neutral-400"
                  >
                    Reset ({excludedIds.length})
                  </button>
                )}
              </div>
              <ul className="flex max-h-36 flex-col gap-1.5 overflow-y-auto pr-0.5">
                {players.map((p) => {
                  const isExcluded = excludedIds.includes(p.id);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => toggleExcludedPlayer(p.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all active:scale-[0.99] ${
                          isExcluded
                            ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-400"
                            : "border-neutral-200 bg-white text-neutral-800 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <PlayerAvatar player={p} size="size-6" />
                          <span
                            className={`truncate text-xs font-semibold ${
                              isExcluded ? "line-through opacity-75" : ""
                            }`}
                          >
                            {p.name}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                            isExcluded
                              ? "bg-rose-500 text-white"
                              : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                          }`}
                        >
                          {isExcluded ? "Excluded" : "In"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {populateError && (
              <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
                {populateError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPopulateModal(false)}
                className="flex-1 rounded-xl border border-neutral-200 bg-white py-2.5 text-xs font-bold text-neutral-700 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-lime-200 bg-lime-400/90 py-2.5 text-xs font-bold text-lime-950 inset-shadow-[0_0_5px] inset-shadow-lime-700 transition-transform active:scale-95"
              >
                <LuShuffle className="size-3.5" />
                <span>Populate</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
