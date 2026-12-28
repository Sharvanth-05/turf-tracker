"use client";

import { useEffect, useState } from "react";
import { GiCricketBat, GiGloves } from "react-icons/gi";
import { LuZap } from "react-icons/lu";

const DIAL_DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function DialDigit({ digit, duration }) {
  const numericDigit = Number(digit);
  const [activeDigit, setActiveDigit] = useState(0);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setActiveDigit(numericDigit);
    });
    return () => cancelAnimationFrame(rafId);
  }, [numericDigit]);

  return (
    <span
      className="relative inline-block h-[1.12em] w-[0.62em] overflow-hidden align-baseline"
      style={{
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
        maskImage:
          "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
      }}
    >
      <span
        className="flex flex-col will-change-transform"
        style={{
          transform: `translate3d(0, -${activeDigit * 10}%, 0)`,
          transition: `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        {DIAL_DIGITS.map((d) => (
          <span
            key={d}
            className="flex h-[1.12em] w-full items-center justify-center leading-none"
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

export function AnimatedNumber({ value, decimals = 0, duration = 1200 }) {
  const target = Number(value) || 0;
  const formatted =
    decimals > 0 ? target.toFixed(decimals) : String(Math.round(target));
  const chars = formatted.split("");

  return (
    <span className="inline-flex items-baseline tabular-nums leading-none">
      <span className="sr-only">{formatted}</span>
      <span className="inline-flex items-baseline" aria-hidden="true">
        {chars.map((char, idx) => {
          const positionKey = chars.length - idx;
          if (char >= "0" && char <= "9") {
            return (
              <DialDigit key={positionKey} digit={char} duration={duration} />
            );
          }
          return (
            <span
              key={`sep-${positionKey}`}
              className="inline-block leading-none"
            >
              {char}
            </span>
          );
        })}
      </span>
    </span>
  );
}

export function WicketsIcon({ className = "size-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 21V6" />
      <path d="M12 21V6" />
      <path d="M17 21V6" />
      <path d="M6.5 4.5h4.5" />
      <path d="M13 4.5h4.5" />
    </svg>
  );
}

export function RadialRing({
  percentage = 0,
  size = 92,
  strokeWidth = 9,
  color = "#84cc16",
  trackColor = "#e5e5e5",
  label,
  sublabel,
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      style={{ width: size, height: size }}
      className="relative inline-flex shrink-0 items-center justify-center"
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition:
              "stroke-dashoffset 700ms cubic-bezier(0.34, 1.35, 0.64, 1)",
          }}
        />
      </svg>
      <div className="absolute flex flex-col items-center text-center leading-none">
        <span className="text-base font-black text-neutral-900 dark:text-white">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wide text-neutral-400">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function ScoreTrendChart({ scoreLog, animKey, lightText = false }) {
  if (!scoreLog || scoreLog.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-neutral-400">
        No innings played yet.
      </p>
    );
  }

  const recent = scoreLog;
  const maxRuns = Math.max(1, ...recent.map((s) => s.runs));

  // When playing 3-4 matches on the same day, label them M1, M2, M3...
  // so x-axis labels don't repeat the same date multiple times.
  const dateCounts = {};
  for (const entry of recent) {
    const d = entry.date || "—";
    dateCounts[d] = (dateCounts[d] ?? 0) + 1;
  }
  const dateSeen = {};
  const labeledRecent = recent.map((entry) => {
    const d = entry.date || "—";
    if (dateCounts[d] > 1) {
      dateSeen[d] = (dateSeen[d] ?? 0) + 1;
      return { ...entry, axisLabel: `M${dateSeen[d]}`, subDate: d };
    }
    return { ...entry, axisLabel: d, subDate: null };
  });

  const hasSubDates = labeledRecent.some((entry) => Boolean(entry.subDate));
  const minStep = 46;
  const padX = 24;
  const width = Math.max(
    320,
    padX * 2 + Math.max(0, labeledRecent.length - 1) * minStep,
  );
  const height = hasSubDates ? 144 : 132;
  const padTop = 26;
  const padBottom = hasSubDates ? 36 : 26;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const points = labeledRecent.map((entry, idx) => {
    const x =
      labeledRecent.length === 1
        ? width / 2
        : padX + (idx / (labeledRecent.length - 1)) * innerW;
    const y = padTop + innerH - (entry.runs / maxRuns) * innerH;
    return { ...entry, x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x} ${pt.y}`)
    .join(" ");

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + innerH} L ${points[0].x} ${padTop + innerH} Z`
      : "";

  return (
    <div className="w-full overflow-x-auto pb-1">
      <svg
        key={animKey}
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: labeledRecent.length > 7 ? `${width}px` : "100%" }}
        className="h-auto min-w-full overflow-visible"
        role="img"
        aria-label="Player batting score line graph"
      >
        <line
          x1={padX}
          y1={padTop + innerH}
          x2={width - padX}
          y2={padTop + innerH}
          className="stroke-neutral-200 dark:stroke-neutral-700"
          strokeWidth="1.5"
        />

        {areaPath && (
          <path
            d={areaPath}
            fill="rgba(132, 204, 22, 0.18)"
            className="animate-area-in"
          />
        )}

        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={
              lightText
                ? "animate-line-draw stroke-white"
                : "animate-line-draw stroke-neutral-900 dark:stroke-white"
            }
          />
        )}

        {points.map((pt, idx) => {
          const isBest =
            pt.didBat !== false && pt.runs === maxRuns && maxRuns > 0;
          const scoreLabel =
            pt.didBat === false ? "(-)" : `${pt.runs}${pt.notOut ? "*" : ""}`;
          return (
            <g
              key={pt.matchId}
              className="animate-dot-pop"
              style={{ animationDelay: `${idx * 55}ms` }}
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isBest ? 5.5 : 4}
                strokeWidth="2"
                className={
                  isBest
                    ? "fill-lime-500 stroke-white dark:fill-lime-400 dark:stroke-neutral-900"
                    : lightText
                      ? "fill-white stroke-neutral-900"
                      : "fill-neutral-900 stroke-white dark:fill-white dark:stroke-neutral-900"
                }
              />
              <text
                x={pt.x}
                y={pt.y - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                className={
                  isBest
                    ? lightText
                      ? "fill-lime-400"
                      : "fill-lime-700 dark:fill-lime-400"
                    : lightText
                      ? "fill-white"
                      : "fill-neutral-900 dark:fill-white"
                }
              >
                {scoreLabel}
              </text>
              <text
                x={pt.x}
                y={hasSubDates ? height - 17 : height - 6}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                className={
                  lightText
                    ? "fill-white"
                    : "fill-neutral-400 dark:fill-neutral-400"
                }
              >
                {pt.axisLabel}
              </text>
              {pt.subDate && (
                <text
                  x={pt.x}
                  y={height - 5}
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="500"
                  className={
                    lightText
                      ? "fill-white/80"
                      : "fill-neutral-400/80 dark:fill-neutral-500"
                  }
                >
                  {pt.subDate}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DismissalBarChart({ dismissalCounts }) {
  const items = [
    {
      label: "Caught",
      value: dismissalCounts?.CAUGHT ?? 0,
      icon: <GiGloves className="size-3.5 shrink-0" />,
    },
    {
      label: "Stumped",
      value: dismissalCounts?.STUMPED ?? 0,
      icon: (
        <span className="inline-flex shrink-0 items-center gap-0.5">
          <GiGloves className="size-3" />
          <WicketsIcon className="size-3" />
        </span>
      ),
    },
    {
      label: "Bowled",
      value: dismissalCounts?.BOWLED ?? 0,
      icon: <WicketsIcon className="size-3.5 shrink-0" />,
    },
    {
      label: "Run Out",
      value: dismissalCounts?.RUN_OUT ?? 0,
      icon: <LuZap className="size-3.5 shrink-0" />,
    },
    {
      label: "Self-Out",
      value: dismissalCounts?.SELF_OUT ?? 0,
      icon: (
        <span className="inline-flex shrink-0 items-center gap-0.5">
          <GiCricketBat className="size-3" />
          <WicketsIcon className="size-3" />
        </span>
      ),
    },
  ];
  const maxVal = Math.max(1, ...items.map((item) => item.value));

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item) => {
        const pct =
          item.value > 0 ? Math.max(10, (item.value / maxVal) * 100) : 0;
        return (
          <div key={item.label} className="flex items-center gap-2">
            <span className="flex w-20 shrink-0 items-center gap-1.5 text-[11px] font-semibold text-neutral-900 dark:text-neutral-100">
              {item.icon}
              <span className="truncate">{item.label}</span>
            </span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-red-500/10 dark:bg-red-500/20">
              <div
                style={{
                  width: `${pct}%`,
                  transition: "width 650ms cubic-bezier(0.34, 1.45, 0.64, 1)",
                }}
                className="h-full rounded-full bg-rose-500"
              />
            </div>
            <span className="w-5 shrink-0 text-right text-xs font-black text-neutral-900 dark:text-white">
              <AnimatedNumber value={item.value} duration={450} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function HorizontalBar({ value, max, colorClass = "bg-neutral-900" }) {
  const pct = max > 0 ? Math.max(value > 0 ? 6 : 0, (value / max) * 100) : 0;
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
      <div
        style={{
          width: `${pct}%`,
          transition: "width 650ms cubic-bezier(0.34, 1.45, 0.64, 1)",
        }}
        className={`h-full rounded-full ${colorClass}`}
      />
    </div>
  );
}
