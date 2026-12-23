"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { LuCheck, LuChevronDown } from "react-icons/lu";
import { vibrate } from "@/components/ui/HoldDeleteModal";
import { getInitialLetter, getLetterTextColor } from "@/helpers/matchUtils";
import { getAvatarById, resolveAvatarBgColor } from "@/helpers/presets";

export function PlayerAvatar({ player, size = "size-7" }) {
  const avatar = getAvatarById(player.avatarId);
  const bgColor = resolveAvatarBgColor(player.backgroundId);
  return (
    <span
      style={{ backgroundColor: bgColor }}
      className={`relative inline-flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-200`}
    >
      <Image
        src={avatar.image}
        alt={player.name}
        fill
        sizes="40px"
        className="object-contain object-bottom"
      />
    </span>
  );
}

export function LocationAvatar({ location, size = "size-7" }) {
  const bgColor = resolveAvatarBgColor(location.backgroundId);
  const textColor = getLetterTextColor(bgColor);
  return (
    <span
      style={{ backgroundColor: bgColor }}
      className={`inline-flex ${size} shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-xs font-bold ${textColor}`}
    >
      {getInitialLetter(location.name)}
    </span>
  );
}

export function CustomPicker({
  value,
  options,
  onChange,
  placeholder = "Select",
  disabledValues = [],
  disabled = false,
  compact = false,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  const selected = options.find((opt) => opt.value === value) ?? null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          // Soft micro-tick for opening dropdown
          vibrate(6);
          setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border dark:border-neutral-700 border-neutral-300 dark:bg-neutral-900 bg-white text-left transition-colors dark:focus:border-lime-900 focus:border-lime-500 disabled:cursor-not-allowed disabled:opacity-60 ${
          compact ? "px-2 py-1.5" : "px-2.5 py-2"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected ? (
            <>
              {selected.avatar}
              <span className="flex min-w-0 flex-col">
                <span className="flex items-center gap-1 truncate text-xs font-semibold dark:text-neutral-200 text-neutral-900">
                  <span className="truncate">{selected.label}</span>
                  {selected.badge && (
                    <span className="shrink-0 rounded bg-purple-100 px-1 py-0.5 text-[9px] font-bold text-purple-800">
                      {selected.badge}
                    </span>
                  )}
                </span>
                {selected.sublabel && (
                  <span className="truncate text-[10px] text-neutral-500">
                    {selected.sublabel}
                  </span>
                )}
              </span>
            </>
          ) : (
            <span className="text-xs font-medium text-neutral-400">
              {placeholder}
            </span>
          )}
        </span>
        <LuChevronDown
          className={`size-4 shrink-0 text-neutral-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul className="absolute right-0 left-0 z-40 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
          {options.length === 0 ? (
            <li className="px-2.5 py-2 text-center text-xs text-neutral-400">
              No options available
            </li>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value;
              const isDisabled = disabledValues.includes(opt.value);
              return (
                <li key={opt.value}>
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      // Slightly crisper micro-tick for selecting an option
                      vibrate(8);
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      isSelected
                        ? "bg-lime-100 text-lime-950 dark:border dark:border-neutral-300 dark:bg-white dark:text-neutral-800"
                        : "hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {opt.avatar}
                      <span className="flex min-w-0 flex-col">
                        <span
                          className={`flex items-center gap-1 truncate text-xs font-semibold ${
                            isSelected
                              ? "text-neutral-900"
                              : "text-neutral-900 dark:text-neutral-200"
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          {opt.badge && (
                            <span className="shrink-0 rounded bg-purple-100 px-1 py-0.5 text-[9px] font-bold text-purple-800">
                              {opt.badge}
                            </span>
                          )}
                        </span>
                        {opt.sublabel && (
                          <span className="truncate text-[10px] text-neutral-500">
                            {opt.sublabel}
                          </span>
                        )}
                      </span>
                    </span>
                    {isSelected && (
                      <LuCheck className="size-3.5 shrink-0 text-lime-800 dark:text-neutral-800" />
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
