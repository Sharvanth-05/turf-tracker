---
name: turf-tracker-ui-design
description: Design system and UI guidelines for Turf Tracker. Follow these rules whenever building or editing any page, card, modal, dropdown, header, footer, chart, or icon in Turf Tracker.
---

# Turf Tracker — UI Design Skill

A mobile-first (`max-w-md mx-auto`) box cricket tracker built with **Next.js**, **React**, and **Tailwind CSS v4** using native `dark:` variants (toggled via `class="dark"` on `<html>`).

---

## 1. Typography & Fonts
- **Body / UI font**: `Google Sans` (loaded in `src/helpers/fonts.js` and applied on `<body>`).
- **Display / Page titles / Brand name**: `Cookie` script font (`cookie.className`), typically `text-3xl` in sticky page headers and `text-4xl`–`text-6xl` on hero/summary headings.
- **Numeric consistency**: Always use `tabular-nums` for live scores, rates, and counters so digits never jitter.
- **Hierarchy**:
  - Card section labels: `text-[10px]` or `text-xs font-bold uppercase tracking-wide`
  - Player/team names: `text-xs` or `text-sm font-bold truncate`
  - Hero metrics: `text-3xl` to `text-6xl font-black leading-none`

---

## 2. Color System & Dark Mode Inversion
Always use native Tailwind `dark:` classes (never put global dark-mode overrides in `globals.css`).

| Role | Light Mode | Dark Mode |
| --- | --- | --- |
| Page background | `bg-white` | `dark:bg-neutral-900` |
| Standard card border | `border-neutral-200` | `dark:border-neutral-700` |
| Headings / titles | `text-neutral-900` | `dark:text-white` |
| Secondary / muted text | `text-neutral-500` / `text-neutral-600` | `dark:text-neutral-400` / `dark:text-neutral-300` |
| Highlight / primary card (inverted) | `bg-neutral-950 text-white border-neutral-200` | `dark:bg-neutral-100 dark:text-neutral-900 dark:border-neutral-800` |
| Selected filter / toggle pill | `bg-neutral-900 text-white border-neutral-900` | `dark:bg-white dark:text-neutral-900 dark:border-neutral-300` |
| Unselected filter / toggle pill | `bg-white text-neutral-700 border-neutral-200` | `dark:bg-neutral-900 dark:text-neutral-200 dark:border-neutral-700` |
| Primary accent (Lime) | `bg-lime-400/90 text-lime-950 border-lime-200` | Same lime range (`400`–`500`) with dark text |
| Danger / Out / Delete | `bg-rose-50 text-rose-700 border-rose-200` or `bg-rose-600 text-white` | `dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/60` |

### Batting & Stat Accent Colors
- **6's**: Emerald (`emerald-500` / `emerald-700`, `dark:text-emerald-400`)
- **4's**: Fuchsia (`fuchsia-400` / `fuchsia-700`, `dark:text-fuchsia-400`)
- **Dots**: Neutral (`neutral-700`, `dark:text-white`)
- **1's**: Cyan (`cyan-500` / `cyan-900`, `dark:text-cyan-400`)
- **50's**: Amber (`amber-700`, `dark:text-amber-300`)
- **100's**: Violet (`violet-700`, `dark:text-violet-300`)
- **Out / Wickets**: Red / Rose (`red-400` / `rose-600`)
- **Team A win badge (Match Stats)**: Black (`bg-neutral-900 text-white dark:bg-white dark:text-neutral-900`)
- **Team B win badge (Match Stats)**: Lime (`bg-lime-100 text-lime-950`)

### Cap Colors (Rankings)
- **Orange Cap**: Highest runs (`orange-500`)
- **Purple Cap**: Highest wickets (`purple-500`)
- **White Cap**: Highest catches (`white` with neutral border)
- **Yellow Cap**: Highest duck outs (`yellow-400`)
- **Black Cap**: Highest runs conceded (`neutral-950`)

---

## 3. Inset Shadows (3D Card Language)
The signature Turf Tracker surface uses **bottom-only inset shadows** on content cards and **full glow inset shadows** on inverted black/white highlight cards:

- **Standard card (bottom-only inset shadow)**:
  - Light: `inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100`
  - Dark: `dark:inset-shadow-neutral-700/70`
- **Small tile / Extras / Over card**:
  - Light: `inset-shadow-[0_-20px_16px_-16px] inset-shadow-neutral-100`
  - Dark: `dark:inset-shadow-neutral-700/70`
- **Inverted highlight card (Scoreboard, Captaincy, Logo tile)**:
  - Light: `inset-shadow-[0_0_12px] inset-shadow-neutral-200`
  - Dark: `dark:inset-shadow-[0_0_12px] dark:inset-shadow-neutral-900/50`
- **Lime accent pill / button**:
  - `inset-shadow-[0_0_5px] inset-shadow-lime-700`

---

## 4. Rounded Radii & Layout
- Outer cards / sections: `rounded-3xl p-3.5` or `p-4`
- Nested tiles / table wrappers / list items: `rounded-2xl`
- Buttons / inputs / small chips: `rounded-xl`
- Status badges / pills: `rounded-full` or `rounded-lg`
- Page wrapper: `relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-32` (extra bottom padding so cards never hide behind the floating bottom bar).

---

## 5. Headers & Navigation
- **Inner page sticky headers** (Stats, Rankings, Players, Locations, Match, Scorecard, Versions):
  - Sticky top (`sticky top-0 z-40 -mx-4 mb-3 flex items-center justify-between px-4 pt-4 pb-2.5`).
  - Solid clean background (`bg-white dark:bg-neutral-900`) — **no blur** on dynamic sticky headers so they blend cleanly.
  - Left: Home/Back button (`PiArrowLeftBold`). Center: `Cookie` page title. Right: Page actions or tab icons.
- **Home page floating header**:
  - Transparent background with subtle border (`rounded-2xl border border-white/25 bg-transparent`).
  - Logo name text is **always white** over `bg.png`.
  - Logo icon uses the light tile (`bg-neutral-100 border-neutral-800 inset-shadow-[0_0_10px] inset-shadow-neutral-900/60`) in **both** light and dark modes.
- **Bottom Navigation Bar**:
  - Floating pill bar centered at `fixed inset-x-3 bottom-4 z-40`.
  - Left detached lime button: New Match / Back to Live Match (`BiSolidCricketBall`).
  - Center pill nav: `Stats`, `Rankings`, `Location` (+ `Players` on non-Home pages). Active item expands to show icon + label.
  - Right detached button: `Settings` gear (rotates 45° when open; opens popover anchored directly above it).
  - Auto-hides during live scoring (only when match is in progress), toggleable from the top bar.

---

## 6. Players, Avatars & Dropdowns (Mandatory Rule)
- **Always show `<PlayerAvatar>` alongside player names** everywhere a player appears (scorecards, rankings, partnerships, fall of wickets, ball-by-ball overs, pickers, modals, Home spotlight).
- **Never use native `<select>`** for players or locations. Always use the custom **`CustomPicker`** component with avatars, role tags, and theme-aware surfaces.
- For locations, always show **`<LocationAvatar>`** (colored letter tile based on the location's chosen background hex with auto-contrast text).

---

## 7. Modals, Portals & Motion
- Full-screen modals rendered from inside transformed containers (like `Footer`) **must use `createPortal(..., document.body)`** so `position: fixed` escapes the containing block.
- All modals must include `role="dialog" aria-modal="true"` so the global CSS scroll/touch lock engages automatically.
- Use `animate-modal-pop` on modal cards and `animate-card-in` on tab/list transitions.
- Use the radial-dial rolling `AnimatedNumber` for live scores and key numeric stats.
- Use `active:scale-95` or `active:scale-90` on tappable buttons with subtle haptic feedback via `vibrate(...)` (only on intentional actions/filters/toggles — never on scroll items).

---

## 8. Images & Assets
- Located in `public/images/`:
  - `logo.png`: App logo, favicon, PWA icon, and Home/Header emblem.
  - `bg.png`: Full-screen Home page background (`object-cover object-center`). Keep text above it **always white** for readability in both themes.
  - Player avatars: Custom transparent PNGs under `public/images/avatars/`, rendered with `object-contain object-bottom` inside their chosen solid background color container.
