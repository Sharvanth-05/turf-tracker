"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LuGoal, LuMoon, LuSun } from "react-icons/lu";
import { PiArrowLeftBold, PiTrashBold } from "react-icons/pi";
import HoldDeleteModal, {
  downloadJsonFile,
  slugifyFilename,
  vibrate,
} from "@/components/ui/HoldDeleteModal";
import { cookie } from "@/helpers/fonts";
import { DEFAULT_AVATAR_COLOR, resolveAvatarBgColor } from "@/helpers/presets";
import {
  addLocation,
  deleteLocation,
  exportLocationData,
  getLocations,
} from "@/helpers/storage";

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

export default function Locations() {
  const [locations, setLocations] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  const [name, setName] = useState("");
  const [rateBefore6PM, setRateBefore6PM] = useState("");
  const [rateAfter6PM, setRateAfter6PM] = useState("");
  const [backgroundId, setBackgroundId] = useState(DEFAULT_AVATAR_COLOR);
  const [error, setError] = useState("");
  const [locationToDelete, setLocationToDelete] = useState(null);

  useEffect(() => {
    setLocations(getLocations());
    setHydrated(true);
  }, []);

  const avatarBgColor = resolveAvatarBgColor(backgroundId);
  const previewLetter = getInitialLetter(name);
  const previewLetterColor = getLetterTextColor(avatarBgColor);

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter a location name.");
      return;
    }

    const dayRate = Number(rateBefore6PM);
    const nightRate = Number(rateAfter6PM);
    if (
      rateBefore6PM === "" ||
      Number.isNaN(dayRate) ||
      dayRate < 0 ||
      rateAfter6PM === "" ||
      Number.isNaN(nightRate) ||
      nightRate < 0
    ) {
      setError("Please enter valid hourly prices for both time slots.");
      return;
    }

    const updated = addLocation({
      name: trimmed,
      rateBefore6PM: dayRate,
      rateAfter6PM: nightRate,
      backgroundId,
    });
    setLocations(updated);
    setName("");
    setRateBefore6PM("");
    setRateAfter6PM("");
    setError("");
    vibrate(25);
  }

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

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-24">
      <div className="sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between bg-white/85 px-4 pt-4 pb-2.5 backdrop-blur-xs dark:bg-neutral-900/85">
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
          Locations
        </h1>

        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 pl-2.5 dark:border-neutral-700">
          <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
            Total
          </p>
          <span className="border-l border-neutral-200 px-3 py-1 pt-1.5 text-sm font-bold text-neutral-900 drop-shadow-xl dark:border-neutral-700 dark:text-neutral-200">
            {hydrated ? locations.length : 0}
          </span>
        </div>
      </div>

      {/* Add Location Form */}
      <form
        onSubmit={handleSubmit}
        className="mb-4 rounded-3xl border border-neutral-200 p-4 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-800/40"
      >
        {/* Live Location Preview Card (no background fill) */}
        <div className="mb-4 flex items-center gap-3.5 rounded-2xl border border-neutral-200 p-3.5 dark:border-neutral-700">
          <div
            style={{ backgroundColor: avatarBgColor }}
            className={`flex size-16 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-2xl font-bold dark:border-neutral-700 ${previewLetterColor}`}
          >
            {previewLetter}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold leading-tight text-neutral-900 dark:text-neutral-200">
              {name.trim() || "Arena Box Turf"}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-medium text-neutral-600 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1">
                <LuSun className="size-3.5 text-amber-500" />
                <span>₹{rateBefore6PM || 0}/hr</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <LuMoon className="size-3.5 text-indigo-500" />
                <span>₹{rateAfter6PM || 0}/hr</span>
              </span>
            </div>
          </div>
        </div>

        {/* Location Name */}
        <div className="mb-3.5">
          <label
            htmlFor="location-name"
            className="mb-1.5 block text-xs font-semibold text-neutral-700"
          >
            Location Name
          </label>
          <input
            id="location-name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError("");
            }}
            placeholder="e.g., Arena Box Turf"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-200 dark:placeholder:text-neutral-500"
          />
        </div>

        {/* Hourly Prices */}
        <div className="mb-3.5 grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="rate-before-6pm"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-neutral-700"
            >
              <LuSun className="size-3.5 text-amber-500" />
              <span>Before 6 PM</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-neutral-500">
                ₹
              </span>
              <input
                id="rate-before-6pm"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={rateBefore6PM}
                onChange={(event) => {
                  setRateBefore6PM(event.target.value);
                  if (error) setError("");
                }}
                placeholder="300"
                className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pr-3 pl-7 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-200 dark:placeholder:text-neutral-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="rate-after-6pm"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-neutral-700"
            >
              <LuMoon className="size-3.5 text-indigo-500" />
              <span>After 6 PM</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-neutral-500">
                ₹
              </span>
              <input
                id="rate-after-6pm"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={rateAfter6PM}
                onChange={(event) => {
                  setRateAfter6PM(event.target.value);
                  if (error) setError("");
                }}
                placeholder="600"
                className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pr-3 pl-7 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-200 dark:placeholder:text-neutral-500"
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="mb-3 text-xs font-medium text-rose-600">{error}</p>
        )}

        {/* Avatar Background Color Picker */}
        <div className="mb-4">
          <label
            htmlFor="location-bg-color"
            className="mb-1.5 block text-xs font-semibold text-neutral-700"
          >
            Avatar Background Color
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-neutral-200 px-3 py-2">
            <input
              id="location-bg-color"
              type="color"
              value={avatarBgColor}
              onChange={(event) => setBackgroundId(event.target.value)}
              className="h-9 w-12 cursor-pointer rounded-lg border-0 bg-transparent p-0"
            />
            <span className="font-mono text-xs font-semibold uppercase text-neutral-700">
              {avatarBgColor}
            </span>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-lime-200 bg-lime-400/90 py-3 text-sm font-semibold text-lime-900 inset-shadow-[0_0_5px] inset-shadow-lime-700 transition-transform active:scale-95"
        >
          <LuGoal className="size-4.5" />
          <span>Add Location</span>
        </button>
      </form>

      {/* Saved Locations List */}
      <section>
        <h2 className="mb-2.5 text-sm font-bold text-neutral-800 dark:text-white">
          Saved Locations
        </h2>

        {!hydrated ? (
          <p className="rounded-2xl border border-neutral-200/80 bg-white/70 p-4 text-center text-xs text-neutral-500 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
            Loading locations...
          </p>
        ) : locations.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-neutral-300 bg-white/70 p-5 text-center text-xs text-neutral-500 backdrop-blur-xs dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
            No locations yet. Add your turf above to track rates and splits.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {locations.map((location) => {
              const locBgColor = resolveAvatarBgColor(location.backgroundId);
              const letter = getInitialLetter(location.name);
              const letterColor = getLetterTextColor(locBgColor);

              return (
                <li
                  key={location.id}
                  className="flex items-center gap-3 rounded-2xl border border-neutral-200 p-3 backdrop-blur-xs dark:border-neutral-700"
                >
                  <div
                    style={{ backgroundColor: locBgColor }}
                    className={`flex size-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-lg font-bold dark:border-neutral-700 ${letterColor}`}
                  >
                    {letter}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold leading-tight text-neutral-900 dark:text-neutral-200">
                      {location.name}
                    </p>
                    <div className="mt-1 flex items-center gap-3 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      <span className="inline-flex items-center gap-1">
                        <LuSun className="size-3.5 text-amber-500" />
                        <span>₹{location.rateBefore6PM}/hr</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <LuMoon className="size-3.5 text-indigo-500" />
                        <span>₹{location.rateAfter6PM}/hr</span>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDeleteModal(location)}
                    aria-label={`Delete ${location.name}`}
                    className="flex h-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 px-2.5 text-neutral-700 transition-transform hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <PiTrashBold className="size-4.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {locationToDelete && (
        <HoldDeleteModal
          title={`Delete ${locationToDelete.name}?`}
          description={
            <>
              Deleting{" "}
              <span className="font-semibold text-neutral-900 dark:text-neutral-200">
                {locationToDelete.name}
              </span>{" "}
              will also delete its entire game data. Are you sure you want to
              proceed?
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
                <p className="text-xs text-neutral-500">
                  ₹{locationToDelete.rateBefore6PM}/hr · ₹
                  {locationToDelete.rateAfter6PM}/hr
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
