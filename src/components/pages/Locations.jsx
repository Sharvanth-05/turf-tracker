"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  LuCalendarDays,
  LuClock,
  LuGoal,
  LuIndianRupee,
  LuMoon,
  LuPlus,
  LuStar,
  LuSun,
} from "react-icons/lu";
import { PiArrowLeftBold, PiTrashBold } from "react-icons/pi";
import AddLocationModal from "@/components/ui/AddLocationModal";
import HoldDeleteModal, {
  downloadJsonFile,
  slugifyFilename,
  vibrate,
} from "@/components/ui/HoldDeleteModal";
import { cookie } from "@/helpers/fonts";
import { resolveAvatarBgColor } from "@/helpers/presets";
import {
  deleteLocation,
  exportLocationData,
  getDefaultLocationId,
  getLocations,
  getMatches,
  getSessionHoursMap,
  saveSessionHoursMap,
  setDefaultLocationId,
} from "@/helpers/storage";

const HOUR_PRESETS = [1, 2, 3];

function getInitialLetter(name) {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : "T";
}

function getLetterTextColor(hexColor) {
  const hex = hexColor.replace("#", "");
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : hex;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 155 ? "text-neutral-900" : "text-white";
}

function formatDateHeading(iso) {
  if (!iso) return "Unknown Date";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown Date";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatHourRange(startMinutes, durationHours) {
  const formatM = (totalMin) => {
    const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
    const h = Math.floor(wrapped / 60);
    const m = wrapped % 60;
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return m === 0
      ? `${h12} ${period}`
      : `${h12}:${String(m).padStart(2, "0")} ${period}`;
  };
  return `${formatM(startMinutes)} – ${formatM(startMinutes + durationHours * 60)}`;
}

// Split duration hours around 6:00 PM (18:00 = 1080 min)
function splitHoursAround6PM(startMinutes, durationHours) {
  const endMinutes = startMinutes + Math.round(durationHours * 60);
  const cutoff = 18 * 60;
  const beforeMinutes = Math.max(
    0,
    Math.min(endMinutes, cutoff) - startMinutes,
  );
  const afterMinutes = Math.max(0, endMinutes - Math.max(startMinutes, cutoff));
  return {
    beforeHours: Number((beforeMinutes / 60).toFixed(2)),
    afterHours: Number((afterMinutes / 60).toFixed(2)),
  };
}

export default function Locations() {
  const [locations, setLocations] = useState([]);
  const [matches, setMatches] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [locationToDelete, setLocationToDelete] = useState(null);
  const [defaultHours, setDefaultHours] = useState(2);
  const [customHoursInput, setCustomHoursInput] = useState("");
  const [sessionHoursMap, setSessionHoursMap] = useState({});
  const [draftHoursMap, setDraftHoursMap] = useState({});
  const [savedSessionKey, setSavedSessionKey] = useState("");
  const [defaultLocationId, setDefaultLocationIdState] = useState("");

  useEffect(() => {
    setLocations(getLocations());
    setMatches(getMatches());
    setDefaultLocationIdState(getDefaultLocationId());
    const storedHours = getSessionHoursMap();
    setSessionHoursMap(storedHours);
    setDraftHoursMap(storedHours);
    setHydrated(true);
  }, []);

  const locationsById = useMemo(
    () => Object.fromEntries(locations.map((loc) => [loc.id, loc])),
    [locations],
  );

  // Group played matches by Date + Location for Money Spent calculation
  const sessions = useMemo(() => {
    const groups = new Map();
    for (const match of matches) {
      const refIso = match.startedAt || match.date;
      if (!refIso) continue;
      const d = new Date(refIso);
      if (Number.isNaN(d.getTime())) continue;
      const dateKey = d.toISOString().slice(0, 10);
      const key = `${dateKey}__${match.locationId ?? "unknown"}`;

      const startMinutes = d.getHours() * 60 + d.getMinutes();
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          dateKey,
          dateIso: refIso,
          locationId: match.locationId,
          startMinutes,
          matchCount: 0,
        });
      }
      const g = groups.get(key);
      g.matchCount += 1;
      if (startMinutes < g.startMinutes) {
        g.startMinutes = startMinutes;
      }
    }

    return Array.from(groups.values())
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
      .map((s) => {
        const loc = locationsById[s.locationId] ?? null;
        const hours = Number(sessionHoursMap[s.key] ?? defaultHours) || 2;
        const { beforeHours, afterHours } = splitHoursAround6PM(
          s.startMinutes,
          hours,
        );
        const dayRate = Number(loc?.rateBefore6PM ?? 0);
        const nightRate = Number(loc?.rateAfter6PM ?? 0);
        const beforeCost = Math.round(beforeHours * dayRate);
        const afterCost = Math.round(afterHours * nightRate);
        const totalCost = beforeCost + afterCost;
        return {
          ...s,
          loc,
          hours,
          beforeHours,
          afterHours,
          beforeCost,
          afterCost,
          totalCost,
        };
      });
  }, [matches, locationsById, sessionHoursMap, defaultHours]);

  const summary = useMemo(() => {
    let totalSpent = 0;
    let totalBeforeHours = 0;
    let totalAfterHours = 0;
    for (const s of sessions) {
      totalSpent += s.totalCost;
      totalBeforeHours += s.beforeHours;
      totalAfterHours += s.afterHours;
    }
    return {
      totalSpent,
      totalBeforeHours: Number(totalBeforeHours.toFixed(1)),
      totalAfterHours: Number(totalAfterHours.toFixed(1)),
      totalSessions: sessions.length,
    };
  }, [sessions]);

  function openDeleteModal(location) {
    vibrate(30);
    setLocationToDelete(location);
  }

  function handleConfirmDelete() {
    if (!locationToDelete) return;
    const updated = deleteLocation(locationToDelete.id);
    setLocations(updated);
    setLocationToDelete(null);
  }

  function handleDownloadLocationData(location) {
    const json = exportLocationData(location.id);
    const filename = `${slugifyFilename(location.name, "location")}-turf-tracker.json`;
    downloadJsonFile(json, filename);
  }

  function handleApplyCustomHours() {
    const val = Number.parseFloat(customHoursInput);
    if (!Number.isNaN(val) && val > 0 && val <= 24) {
      vibrate(10);
      setDefaultHours(val);
    }
  }

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-32">
      <div className="sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between bg-white px-4 pt-4 pb-2.5 dark:bg-neutral-900">
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-800 transition-transform active:scale-95 dark:border-neutral-700 dark:text-neutral-200"
        >
          <PiArrowLeftBold className="size-3.5" />
          <span>Home</span>
        </Link>

        <h1
          className={`${cookie.className} text-3xl text-neutral-900 dark:text-white`}
        >
          Locations
        </h1>

        <button
          type="button"
          onClick={() => {
            vibrate(10);
            setShowAddModal(true);
          }}
          className="flex items-center gap-1 rounded-xl border border-lime-200 bg-lime-400/90 px-3 py-2 text-xs font-bold text-lime-950 inset-shadow-[0_0_5px] inset-shadow-lime-700 transition-transform active:scale-95"
        >
          <LuPlus className="size-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* Money Spent Calculator Summary */}
      <section className="mb-4 rounded-3xl border border-neutral-200 p-4 dark:border-neutral-700 dark:bg-neutral-800/40">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-xl bg-neutral-900 text-lime-400 dark:bg-white dark:text-lime-700">
              <LuIndianRupee className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-black text-neutral-900 dark:text-white">
                Money Spent Calculator
              </h2>
              <p className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                Auto-splits hours before &amp; after 6 PM
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-neutral-100 px-2 py-1 text-[10px] font-bold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            {summary.totalSessions}{" "}
            {summary.totalSessions === 1 ? "day" : "days"}
          </span>
        </div>

        {/* Totals Grid */}
        <div className="mb-3 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-neutral-900 bg-neutral-950 p-2.5 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-900">
            <span className="text-[9px] font-bold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
              Total Spent
            </span>
            <p className="mt-0.5 text-lg font-black tabular-nums">
              ₹{summary.totalSpent}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-2.5 dark:border-neutral-700 dark:bg-neutral-900">
            <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
              <LuSun className="size-3" /> &lt; 6 PM
            </span>
            <p className="mt-0.5 text-lg font-black tabular-nums text-neutral-900 dark:text-white">
              {summary.totalBeforeHours}h
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-2.5 dark:border-neutral-700 dark:bg-neutral-900">
            <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
              <LuMoon className="size-3" /> &ge; 6 PM
            </span>
            <p className="mt-0.5 text-lg font-black tabular-nums text-neutral-900 dark:text-white">
              {summary.totalAfterHours}h
            </p>
          </div>
        </div>

        {/* Default Hours Played Selector (default: 2 hrs) */}
        <div className="flex flex-col gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
            <LuClock className="size-3.5" />
            Default Hours Played ({defaultHours} hr
            {defaultHours === 1 ? "" : "s"})
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {HOUR_PRESETS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => {
                  vibrate(9);
                  setDefaultHours(h);
                  setCustomHoursInput("");
                }}
                className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                  defaultHours === h && !customHoursInput
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-300 dark:bg-white dark:text-neutral-900"
                    : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                {h}h
              </button>
            ))}
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={customHoursInput}
                onChange={(e) => setCustomHoursInput(e.target.value)}
                placeholder="Custom"
                aria-label="Custom hours"
                className="w-20 rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-lime-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
              />
              {customHoursInput && (
                <button
                  type="button"
                  onClick={handleApplyCustomHours}
                  className="rounded-xl bg-lime-400 px-2.5 py-1.5 text-xs font-bold text-lime-950 active:scale-95"
                >
                  Set
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Per-Date Cost Breakdown */}
      <section className="mb-5">
        <h2 className="mb-2.5 text-sm font-bold text-neutral-800 dark:text-white">
          Session Breakdown
        </h2>
        {!hydrated ? (
          <p className="rounded-2xl border border-neutral-200 p-4 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            Calculating...
          </p>
        ) : sessions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 p-5 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            Play a match to see automatic turf cost calculations here.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {sessions.map((s) => (
              <li
                key={s.key}
                className="rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700 dark:bg-neutral-800/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <LuCalendarDays className="size-3.5 shrink-0 text-neutral-400" />
                      <span className="text-xs font-bold text-neutral-900 dark:text-white">
                        {formatDateHeading(s.dateIso)}
                      </span>
                      <span className="rounded bg-neutral-100 px-1.5 py-px text-[9px] font-bold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                        {s.matchCount}M
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                      {s.loc?.name ?? "Unknown Turf"} ·{" "}
                      {formatHourRange(s.startMinutes, s.hours)}
                    </p>
                  </div>
                  <p className="shrink-0 text-base font-black tabular-nums text-neutral-900 dark:text-white">
                    ₹{s.totalCost}
                  </p>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-2 text-[10px] font-semibold dark:border-neutral-700">
                  <div className="flex flex-wrap items-center gap-2">
                    {s.beforeHours > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <LuSun className="size-3" />
                        {s.beforeHours}h × ₹{s.loc?.rateBefore6PM ?? 0} = ₹
                        {s.beforeCost}
                      </span>
                    )}
                    {s.afterHours > 0 && (
                      <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400">
                        <LuMoon className="size-3" />
                        {s.afterHours}h × ₹{s.loc?.rateAfter6PM ?? 0} = ₹
                        {s.afterCost}
                      </span>
                    )}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400">
                    <span>Hrs:</span>
                    <input
                      type="number"
                      min="0.5"
                      max="24"
                      step="0.5"
                      value={draftHoursMap[s.key] ?? s.hours}
                      onChange={(e) => {
                        setDraftHoursMap((prev) => ({
                          ...prev,
                          [s.key]: e.target.value,
                        }));
                      }}
                      className="w-12 rounded-lg border border-neutral-200 bg-white px-1.5 py-0.5 text-center text-[11px] font-bold text-neutral-900 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const raw = draftHoursMap[s.key] ?? s.hours;
                        const v = Number.parseFloat(raw);
                        if (!Number.isNaN(v) && v > 0 && v <= 24) {
                          vibrate(12);
                          const next = { ...sessionHoursMap, [s.key]: v };
                          setSessionHoursMap(next);
                          saveSessionHoursMap(next);
                          setSavedSessionKey(s.key);
                          setTimeout(() => {
                            setSavedSessionKey((cur) =>
                              cur === s.key ? "" : cur,
                            );
                          }, 1800);
                        }
                      }}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition-all active:scale-95 ${
                        savedSessionKey === s.key
                          ? "bg-lime-500 text-lime-950"
                          : "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      }`}
                    >
                      {savedSessionKey === s.key ? "Saved" : "Save"}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Saved Locations List */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-sm font-bold text-neutral-800 dark:text-white">
            Saved Locations
          </h2>
          <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            {hydrated ? locations.length : 0} total
          </span>
        </div>

        {!hydrated ? (
          <p className="rounded-2xl border border-neutral-200/80 bg-white/70 p-4 text-center text-xs text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
            Loading locations...
          </p>
        ) : locations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white/70 p-5 text-center dark:border-neutral-700 dark:bg-neutral-900">
            <LuGoal className="mx-auto mb-2 size-6 text-neutral-400" />
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              No locations yet. Tap Add above to create a turf location.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {locations.map((loc) => {
              const bgColor = resolveAvatarBgColor(loc.backgroundId);
              const letter = getInitialLetter(loc.name);
              const letterColor = getLetterTextColor(bgColor);

              return (
                <li
                  key={loc.id}
                  className="flex items-center gap-3 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700"
                >
                  <div
                    style={{ backgroundColor: bgColor }}
                    className={`flex size-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-lg font-bold dark:border-neutral-700 ${letterColor}`}
                  >
                    {letter}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold leading-tight text-neutral-900 dark:text-neutral-200">
                      {loc.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                      <span className="inline-flex items-center gap-1">
                        <LuSun className="size-3 text-amber-500" />₹
                        {loc.rateBefore6PM}/hr
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <LuMoon className="size-3 text-indigo-500" />₹
                        {loc.rateAfter6PM}/hr
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-pressed={defaultLocationId === loc.id}
                    onClick={() => {
                      vibrate(10);
                      const nextId = defaultLocationId === loc.id ? "" : loc.id;
                      setDefaultLocationId(nextId);
                      setDefaultLocationIdState(nextId);
                    }}
                    className={`flex h-11 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-[10px] font-bold transition-all active:scale-95 ${
                      defaultLocationId === loc.id
                        ? "border-lime-300 bg-lime-400/90 text-lime-950 inset-shadow-[0_0_5px] inset-shadow-lime-700"
                        : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                    }`}
                  >
                    <LuStar
                      className={`size-3.5 ${defaultLocationId === loc.id ? "fill-lime-950" : ""}`}
                    />
                    <span>
                      {defaultLocationId === loc.id ? "Default" : "Set Default"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDeleteModal(loc)}
                    aria-label={`Delete ${loc.name}`}
                    className="flex h-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 px-2.5 text-neutral-700 transition-transform hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <PiTrashBold className="size-4.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AddLocationModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdded={(updated) => {
          setLocations(updated);
          setDefaultLocationIdState(getDefaultLocationId());
        }}
      />

      {locationToDelete && (
        <HoldDeleteModal
          title={`Delete ${locationToDelete.name}?`}
          description={
            <>
              Deleting{" "}
              <span className="font-semibold text-neutral-900">
                {locationToDelete.name}
              </span>{" "}
              will also remove all matches linked to this location. Are you sure
              you want to proceed?
            </>
          }
          preview={
            <div className="flex items-center gap-3">
              <div
                style={{
                  backgroundColor: resolveAvatarBgColor(
                    locationToDelete.backgroundId,
                  ),
                }}
                className={`flex size-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-lg font-bold ${getLetterTextColor(
                  resolveAvatarBgColor(locationToDelete.backgroundId),
                )}`}
              >
                {getInitialLetter(locationToDelete.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-neutral-900">
                  {locationToDelete.name}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  ₹{locationToDelete.rateBefore6PM}/hr day · ₹
                  {locationToDelete.rateAfter6PM}/hr night
                </p>
              </div>
            </div>
          }
          downloadLabel="Download Location Data"
          onDownload={() => handleDownloadLocationData(locationToDelete)}
          onCancel={() => setLocationToDelete(null)}
          onConfirmDelete={handleConfirmDelete}
        />
      )}
    </main>
  );
}
