---
name: cherrymix-design-system
description: The CherryMix UI Design System — a portable, domain-agnostic design language for mobile-first web apps, native apps, dashboards, and Figma files. Apply these tokens, inversion rules, bottom-only 3D inset shadows, typography, floating pill navigation, and micro-interaction patterns to any product.
---

# CherryMix Design System

**CherryMix** is a tactile, mobile-first design language defined by crisp borders, **bottom-only 3D inset shadows**, high-contrast **black/white theme inversions**, energetic **lime accents**, expressive display headers paired with clean geometric sans body text, and floating pill navigation.

It is intentionally **app-agnostic** — use it for fitness trackers, finance apps, habit logs, analytics tools, social apps, or Figma component libraries.

---

## 1. Core Principles
1. **Tactile without heaviness**: Replace muddy outer drop shadows with subtle borders + directional **bottom-only inset shadows** so cards feel gently sculpted into the canvas.
2. **True polarity inversion**: Hero/highlight surfaces flip cleanly between near-black (`#0A0A0A` / `#171717`) in light mode and crisp off-white (`#F5F5F5` / `#FFFFFF`) in dark mode.
3. **Calm canvas, vivid data**: Keep backgrounds, borders, and body text neutral; reserve bright colors exclusively for active accents, categories, status pills, and data metrics.
4. **Thumb-first ergonomics**: Anchor navigation and primary actions in floating bottom chrome, keep headers light and clean, and leave generous bottom breathing room (`pb-32` equivalent).
5. **Identity everywhere**: Whenever a person, team, or place is referenced, show its avatar/badge right beside its name — never bare text rows.

---

## 2. Color Tokens

### Neutral Surfaces & Text
| Token | Light Mode | Dark Mode | Usage |
| --- | --- | --- | --- |
| `surface.canvas` | `#FFFFFF` | `#171717` (`neutral-900`) | App background |
| `surface.elevated` | `#FAFAFA` (`neutral-50`) | `#262626` (`neutral-800`) | Input wells, table headers, subtle rows |
| `surface.inverted` | `#0A0A0A` (`neutral-950`) | `#F5F5F5` (`neutral-100`) | Hero cards, active primary buttons, scoreboards |
| `border.default` | `#E5E5E5` (`neutral-200`) | `#404040` (`neutral-700`) | Cards, dividers, unselected pills |
| `border.subtle` | `#F5F5F5` (`neutral-100`) | `#262626` (`neutral-800`) | Inner list/table row dividers |
| `text.primary` | `#171717` (`neutral-900`) | `#FFFFFF` | Headings, key metrics, titles |
| `text.secondary` | `#525252` (`neutral-600`) | `#D4D4D4` (`neutral-300`) | Body copy, controls |
| `text.muted` | `#737373` (`neutral-500`) | `#A3A3A3` (`neutral-400`) | Labels, captions, metadata |
| `text.onInverted` | `#FFFFFF` | `#171717` (`neutral-900`) | Text inside inverted cards/buttons |

### Brand & Accent Palette
Keep accent fills in the vibrant **400–500** range with high-contrast dark text (`900–950`) for effortless legibility.

| Token | Value / Range | Usage |
| --- | --- | --- |
| `accent.primary` | Lime `#A3E635` (`lime-400`) / text `#1A2E05` (`lime-950`) | Primary floating action, active highlight, live badges, positive win states |
| `accent.danger` | Rose `#E11D48` (`rose-600`) / soft `#FFF1F2` (`rose-50`) | Destructive actions, errors, critical alerts |
| `accent.warning` | Amber `#F59E0B` (`amber-500`) | Warnings, caution states, milestone tier 1 |
| `accent.info` | Cyan `#06B6D4` (`cyan-500`) / Sky `#0EA5E9` (`sky-500`) | Informational metrics, secondary stats |
| `accent.categoryA` | Emerald `#10B981` (`emerald-500`) | High-value positive metric |
| `accent.categoryB` | Fuchsia `#D946EF` (`fuchsia-500`) | Expressive secondary metric |
| `accent.categoryC` | Violet `#8B5CF6` (`violet-500`) | Premium/rare milestone metric |
| `accent.categoryD` | Orange `#F97316` (`orange-500`) | Top leader / primary achievement |
| `accent.categoryE` | Purple `#9333EA` (`purple-600`) | Secondary leader / special mode |

---

## 3. Elevation & Inset Shadows (Signature Look)
CherryMix favors **inset shadows** over fuzzy outer shadows:

| Surface | Light Mode (CSS / Tailwind v4) | Dark Mode |
| --- | --- | --- |
| Standard Card (bottom-only) | `inset 0 -28px 18px -18px #F5F5F5` (`inset-shadow-[0_-28px_18px_-18px] inset-shadow-neutral-100`) | `inset-shadow-neutral-700/70` |
| Compact Tile / Chip | `inset 0 -20px 16px -16px #F5F5F5` (`inset-shadow-[0_-20px_16px_-16px] inset-shadow-neutral-100`) | `inset-shadow-neutral-700/70` |
| Inverted Hero / Primary Card | `inset 0 0 12px #E5E5E5` (`inset-shadow-[0_0_12px] inset-shadow-neutral-200`) | `inset-shadow-[0_0_12px] inset-shadow-neutral-900/50` |
| Lime Accent Button / Pill | `inset 0 0 5px #4D7C0F` (`inset-shadow-[0_0_5px] inset-shadow-lime-700`) | Same |
| Floating Chrome / Modals | Crisp 1px border + soft backdrop blur (or clean solid fill on sticky headers) | Same |

> **Figma tip:** Apply *Inner Shadow* with `X: 0`, `Y: -18`, `Blur: 18`, `Spread: -18`, and light tint (`#F5F5F5` light / `#404040` at 70% dark) to recreate the exact CherryMix card feel.

---

## 4. Typography
Pair **one expressive display/script font** with **one crisp geometric sans-serif**:

- **Display / Brand / Page Titles**: Friendly rounded script or display face (e.g., *Cookie*, *Pacifico*, or *Fraunces*), sized `28–36px` in headers and `40–56px` in heroes.
- **UI / Body / Data**: Clean geometric sans (e.g., *Google Sans*, *Plus Jakarta Sans*, *Inter*, or *SF Pro*).
- **Tabular Numbers**: Always enable `font-variant-numeric: tabular-nums` on live counters, tables, charts, and rankings.

### Type Scale
| Role | Size | Weight | Tracking / Case |
| --- | --- | --- | --- |
| Hero Metric | `36–60px` | `900` (Black) | Tight, `leading-none` |
| Page Title | `30–36px` | Display | Slight positive tracking |
| Card Title / Section Label | `10–12px` | `700` (Bold) | `uppercase`, `tracking-wide` |
| Item Name | `12–14px` | `700` (Bold) | Single-line `truncate` |
| Body / Helper | `12px` | `400–500` | Relaxed leading |
| Micro Badge / Pill | `9–10px` | `800` (ExtraBold) | `uppercase` |

---

## 5. Radii, Spacing & Grid
- **Spacing unit**: `4px` base (`8px` tight gap, `12–16px` card padding, `16px` screen horizontal padding).
- **Corner radii**:
  - Outer cards & modals: `24px` (`rounded-3xl`)
  - Nested cards, tables, list items: `16px` (`rounded-2xl`)
  - Buttons, inputs, toggles: `12px` (`rounded-xl`)
  - Status badges, chips, avatars: `8px–full` (`rounded-lg` / `rounded-full`)
- **Responsive frame**: Mobile-first single column (`max-w: 448px` centered on desktop). Use `2-col` or `3-col` grids for compact stat tiles, `4-col` for small numeric strips.
- **Bottom safe area**: Always reserve `~128px` (`pb-32`) of bottom scroll padding so content clears the floating navigation bar.

---

## 6. Navigation & Headers

### Inner Page Sticky Header
- **Solid blended background** (no muddy blur over dynamic content): `#FFFFFF` light / `#171717` dark.
- **3-part layout**: Back button (left, rounded-xl bordered square) · Display page title (center or left-aligned beside back) · Compact icon tabs or primary action pill (right).

### Hero / Full-Bleed Header
- Floating translucent bar with a subtle `1px` light border (`border-white/25 bg-transparent`).
- Over dark photographic/gradient hero art, **lock foreground text to crisp white** in both light and dark themes.

### Floating Bottom Pill Bar
- Detached 3-cluster floating layout anchored above the gesture bar:
  1. **Left detached action button**: Primary accent fill (Lime) with icon only — launches the core creation flow.
  2. **Center pill container**: Frosted container holding icon buttons; the **active tab expands** horizontally to reveal icon + label on an inverted fill.
  3. **Right detached utility button**: Inverted neutral square (e.g., Settings/Profile) that rotates slightly (`45°`) when its anchored popover is open.
- **Auto-hide option**: During focused full-screen workflows (timers, live scoring, editors), allow auto-hiding the bar with a quick header toggle.

---

## 7. Core Components
- **Stat Card**: Label + icon top-left, huge tabular number below, micro caption underneath, bottom-only inset shadow.
- **Split Horizontal Comparison Bar**: Left entity (`avatar + name + value`) · Center bar growing outward from a midpoint divider (accent vs inverted fill) · Right entity (`value + name + avatar`).
- **Custom Picker / Dropdown**: Never use bare native OS `<select>` menus for entities. Always render a custom trigger and floating menu showing rounded avatars, primary label, subtle sublabel, and active checkmark/highlight.
- **Avatar + Name Rule**: Every row referencing a person, team, or location pairs a rounded avatar tile (solid pastel/vibrant background with auto-contrast initials or transparent cutout image) with a truncated name.
- **Segmented Filter Bar**: Pill wrapper holding single-select options; active option flips to inverted high-contrast fill (`black` light / `white` dark).
- **Modal / Dialog**: Centered rounded-3xl card on a blurred dark scrim (`black/55`), **locks background scroll & touch**, renders via top-level portal when invoked from fixed/transformed chrome, and keeps inner lists independently scrollable.
- **Hold-to-Confirm Destructive Modal**: For irreversible deletes, require a brief press-and-hold fill bar alongside an optional export/backup action.

---

## 8. Motion & Haptics
- **Press feedback**: Every interactive button/card scales slightly inward (`scale(0.95)` or `scale(0.90)`).
- **Modals & cards**: Snappy spring pop-in for modals; gentle fade-up for tab/list switches.
- **Live numbers**: Vertical rolling odometer/dial digit scroll with soft top/bottom fade mask (`cubic-bezier(0.22, 1, 0.36, 1)`).
- **Haptics**: Subtle vibration only on intentional actions (tab switches, filters, toggles, primary commits, destructive prompts) — never on passive scrolling.

---

## 9. Imagery & Media Blending
- **Full-bleed hero artwork**: Place important brand text inside high-contrast regions of the image and lock text color independently of light/dark mode.
- **Cutout illustrations / avatars**: Use transparent PNGs inside solid rounded color tiles with `object-contain object-bottom` so portraits sit naturally grounded.
- **Charts & graphs**: Clean minimal strokes (2.5px), soft translucent area fills, dot highlights for peaks/maxima, and horizontal scroll containers when history exceeds 7–8 points.
- **PWA / Installed Chrome**: Match `theme_color` and `background_color` to the canvas, enable `viewport-fit=cover`, and blend safe-area gesture edges smoothly with the canvas surface.
