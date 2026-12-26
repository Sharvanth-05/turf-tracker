"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { LuGoal, LuMoon, LuSun, LuX } from "react-icons/lu";
import { vibrate } from "@/components/ui/HoldDeleteModal";
import { DEFAULT_AVATAR_COLOR, resolveAvatarBgColor } from "@/helpers/presets";
import { addLocation, setDefaultLocationId } from "@/helpers/storage";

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

export default function AddLocationModal({ open, onClose, onAdded }) {
  const [name, setName] = useState("");
  const [rateBefore6PM, setRateBefore6PM] = useState("");
  const [rateAfter6PM, setRateAfter6PM] = useState("");
  const [backgroundId, setBackgroundId] = useState(DEFAULT_AVATAR_COLOR);
  const [setAsDefault, setSetAsDefault] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const avatarBgColor = resolveAvatarBgColor(backgroundId);
  const previewLetter = getInitialLetter(name);
  const previewLetterColor = getLetterTextColor(avatarBgColor);

  function handleClose() {
    setError("");
    onClose?.();
  }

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
    if (setAsDefault && updated[0]?.id) {
      setDefaultLocationId(updated[0].id);
    }
    vibrate(25);
    setName("");
    setRateBefore6PM("");
    setRateAfter6PM("");
    setSetAsDefault(false);
    setError("");
    onAdded?.(updated);
    onClose?.();
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add Location"
      className="pointer-events-auto fixed inset-0 z-70 flex items-start justify-center bg-black/60 px-4 pt-10 pb-6 backdrop-blur-xs"
    >
      <form
        onSubmit={handleSubmit}
        className="animate-modal-pop flex max-h-[calc(100dvh-4rem)] w-full max-w-sm flex-col overflow-y-auto overscroll-contain rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-black text-neutral-900 dark:text-white">
            Add Location
          </h2>
          <button
            type="button"
            aria-label="Close Add Location"
            onClick={handleClose}
            className="flex size-8 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 transition-transform active:scale-95 dark:border-neutral-700 dark:text-neutral-300"
          >
            <LuX className="size-4" />
          </button>
        </div>

        {/* Live Location Preview Card */}
        <div className="mb-4 flex items-center gap-3.5 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-700">
          <div
            style={{ backgroundColor: avatarBgColor }}
            className={`flex size-14 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-2xl font-bold dark:border-neutral-700 ${previewLetterColor}`}
          >
            {previewLetter}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold leading-tight text-neutral-900 dark:text-neutral-200">
              {name.trim() || "Arena Box Turf"}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-medium text-neutral-600 dark:text-neutral-400">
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
        <div className="mb-3">
          <label
            htmlFor="modal-location-name"
            className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
          >
            Location Name
          </label>
          <input
            id="modal-location-name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError("");
            }}
            placeholder="e.g., Arena Box Turf"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:placeholder:text-neutral-500"
          />
        </div>

        {/* Hourly Prices */}
        <div className="mb-3 grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="modal-rate-before-6pm"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-neutral-700 dark:text-neutral-300"
            >
              <LuSun className="size-3.5 text-amber-500" />
              <span>Before 6 PM</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-neutral-500">
                ₹
              </span>
              <input
                id="modal-rate-before-6pm"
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
                className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pr-3 pl-7 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:placeholder:text-neutral-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-rate-after-6pm"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-neutral-700 dark:text-neutral-300"
            >
              <LuMoon className="size-3.5 text-indigo-500" />
              <span>After 6 PM</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-neutral-500">
                ₹
              </span>
              <input
                id="modal-rate-after-6pm"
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
                className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pr-3 pl-7 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-lime-500 focus:ring-2 focus:ring-lime-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:placeholder:text-neutral-500"
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="mb-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        {/* Avatar Background Color Picker */}
        <div className="mb-4">
          <label
            htmlFor="modal-location-bg-color"
            className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
          >
            Avatar Background Color
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-neutral-200 px-3 py-2 dark:border-neutral-700">
            <input
              id="modal-location-bg-color"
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

        {/* Set as Default Location toggle */}
        <label className="mb-4 flex cursor-pointer items-center justify-between rounded-xl border border-neutral-200 px-3 py-2.5 dark:border-neutral-700">
          <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            Set as default location
          </span>
          <input
            type="checkbox"
            checked={setAsDefault}
            onChange={(e) => {
              vibrate(9);
              setSetAsDefault(e.target.checked);
            }}
            className="size-4 accent-lime-500"
          />
        </label>

        {/* Submit Button */}
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-lime-200 bg-lime-400/90 py-3 text-sm font-semibold text-lime-900 inset-shadow-[0_0_5px] inset-shadow-lime-700 transition-transform active:scale-95"
        >
          <LuGoal className="size-4.5" />
          <span>Add Location</span>
        </button>
      </form>
    </div>,
    document.body,
  );
}
