"use client";

import { useEffect, useRef, useState } from "react";
import { PiDownloadSimpleBold, PiTrashBold, PiXBold } from "react-icons/pi";

const HOLD_DELETE_MS = 3000;

export function vibrate(pattern) {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function"
  ) {
    navigator.vibrate(pattern);
  }
}

export function downloadJsonFile(jsonString, filename) {
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  vibrate(20);
}

export function slugifyFilename(value, fallback = "data") {
  const slug = String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || fallback;
}

export default function HoldDeleteModal({
  title,
  description,
  preview,
  downloadLabel = "Download Data",
  onDownload,
  onCancel,
  onConfirmDelete,
}) {
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);

  const frameRef = useRef(null);
  const startRef = useRef(0);

  useEffect(() => {
    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  function stopHold() {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    setIsHolding(false);
    setHoldProgress(0);
  }

  function handleCancel() {
    stopHold();
    onCancel?.();
  }

  function handleStartHold(event) {
    if (event.button !== undefined && event.button !== 0) return;

    stopHold();
    setIsHolding(true);
    vibrate(20);
    startRef.current = performance.now();

    const tick = (now) => {
      const elapsed = now - startRef.current;
      const progress = Math.min((elapsed / HOLD_DELETE_MS) * 100, 100);
      setHoldProgress(progress);

      if (elapsed >= HOLD_DELETE_MS) {
        stopHold();
        vibrate([40, 40, 80]);
        onConfirmDelete?.();
        return;
      }

      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
  }

  const secondsLeft = Math.max(
    0,
    ((100 - holdProgress) / 100) * (HOLD_DELETE_MS / 1000),
  ).toFixed(1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hold-delete-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-5 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
        {preview && <div className="mb-3">{preview}</div>}

        <h3
          id="hold-delete-title"
          className="text-base font-bold text-neutral-900 dark:text-white"
        >
          {title}
        </h3>

        <p className="mt-1.5 mb-5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {description}
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onDownload}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 py-3 text-sm font-semibold text-neutral-800 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
          >
            <PiDownloadSimpleBold className="size-4.5" />
            <span>{downloadLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleCancel}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white py-3 text-sm font-semibold text-neutral-700 transition-transform active:scale-95 dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-300"
          >
            <PiXBold className="size-4.5" />
            <span>Cancel</span>
          </button>

          <button
            type="button"
            onPointerDown={handleStartHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            onContextMenu={(event) => event.preventDefault()}
            className="relative flex w-full touch-none select-none items-center justify-center gap-2 overflow-hidden rounded-xl border border-rose-200 bg-rose-50 py-3 text-sm font-semibold text-rose-700 active:scale-[0.98]"
          >
            <span
              aria-hidden="true"
              style={{ width: `${holdProgress}%` }}
              className="pointer-events-none absolute inset-y-0 left-0 bg-rose-600 transition-none"
            />
            <PiTrashBold
              className={`relative z-10 size-4.5 ${
                holdProgress > 45 ? "text-white" : "text-rose-700"
              }`}
            />
            <span
              className={`relative z-10 ${
                holdProgress > 45 ? "text-white" : "text-rose-700"
              }`}
            >
              {isHolding
                ? `Keep holding (${secondsLeft}s)`
                : "Hold 3s to Delete"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
