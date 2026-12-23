# Project Specification: Turf Tracker (Local Box Cricket Tracker)

> **Version:** `v.1.0` (ready for Vercel deployment & testing)
> **Changelog:** Maintained in `src/helpers/versionNotes.js` and rendered at `/versions`.

---

## 1. Project Overview & Architecture

* **Goal:** A mobile-first web application to score custom local box cricket matches, track deep ball-by-ball player/team/venue statistics and leaderboards, and manage backups across friends' phones.
* **Tech Stack & Constraints:**
  * **Framework:** **Next.js `16.5.3`** (App Router, `cacheComponents`, `partialPrefetching`, `reactCompiler`) + **React `19.3.1`**.
  * **Styling:** **Tailwind CSS `4.3.3`** (with class-based `@custom-variant dark (&:where(.dark, .dark *));`), **Google Sans** body font, **Cookie** display font for titles/headings.
  * **Linting / Formatting:** **Biome `2.4.2`**.
  * **Icons:** `react-icons` (`lu`, `pi`, `gi`, `bi`).
  * **Persistence (v.1.0):** Browser **`localStorage`** (`players`, `locations`, `matches`, `mePlayerId`, `theme`) + **`sessionStorage`** (live match snapshot), paired with full **JSON Export / Import** backup & restore.
  * **Planned Persistence (Next Phase):** Vercel **Neon Postgres** database migration after v.1.0 field testing.
  * **Hosting:** Vercel Hobby tier (zero environment variables required for v.1.0).
  * **LAN Testing:** `allowedDevOrigins` configured in `next.config.mjs`.

### Routes
| Route | Component | Purpose |
| --- | --- | --- |
| `/` | `Home.jsx` | Hero landing screen with turf background, logo, title, and **Start a Match** CTA |
| `/players` | `Players.jsx` | Add/list/delete players, PNG avatars, color picker, strict per-device **Me** lock |
| `/locations` | `Locations.jsx` | Add/list/delete turf venues with day/night hourly rates & letter avatars |
| `/match` | `Match.jsx` | Match setup, live scoring, animations, super overs, and match summary |
| `/stats` | `Stats.jsx` | Tabbed analytics (**Players**, **Matches**, **Teams**, **Venues**) |
| `/rankings` | `Rankings.jsx` | Full multi-metric leaderboard with role tabs, single-select filter dropdown & Asc/Desc sort |
| `/versions` | `versions/page.jsx` | **What's New** version notes / changelog |

---

## 2. Design Language & UX System

### A. Mobile-First Layout & Navigation
* **Max width:** `max-w-md` centered container with `pb-24` bottom clearance for the floating footer.
* **Floating Header (`Header.jsx`):** Shown **only on Home (`/`)**. Rounded glass rectangle with Logo + **Turf Tracker** on the left, **Add Player** (lime 3D button) and **Add Location** (dark 3D button) on the right.
* **Sticky Page Headers:** Every sub-page uses a sticky frosted header (`sticky top-0 z-40 bg-white/85 dark:bg-neutral-900/85 backdrop-blur-xs`) with Back (`Home` / `←`), `Cookie` font title, and page-specific controls/tabs.
* **Floating Bottom Bar (`Footer.jsx`):**
  * **Left:** Lime 3D cricket ball button (**New Match** / **Back to Live Match**).
  * **Center pill:** `Stats`, `Rankings` (+ `Players` and `Location` on non-Home pages). Active tab expands to show **icon + label**; inactive tabs show **icon only**.
  * **Right:** **Settings** gear button (toggles floating popover anchored directly above it).
  * **Auto-hide during live scoring:** Automatically hides **only** when `phase === "scoring"` on `/match` (with a show/hide toggle in the match top bar).
  * **Live match guard:** Trying to navigate away during a live match triggers a **"Leave Live Match?"** confirmation modal.

### B. Visual & Color Language
* **Light Mode:** Clean white background, subtle `neutral-200` borders, bottom-only inset shadows on breakdown cards, lime (`lime-400/90` + `inset-shadow-lime-700`) primary CTAs, black/dark (`bg-neutral-950` / `bg-neutral-800` + white inset shadow) high-contrast highlight cards & buttons.
* **Dark Mode (Native Tailwind `dark:` classes — no global CSS overrides):**
  * Base page: `dark:bg-neutral-900 dark:text-neutral-200` (no pure black backgrounds for main canvas).
  * Card containers: `dark:border-neutral-700` (transparent/frosted, subtle borders).
  * **Headings** (`<h1>`, `<h2>`, `<h3>`, modal titles): crisp **`dark:text-white`**.
  * **Selected / active buttons & toggles:** **`dark:border-neutral-300 dark:bg-white dark:text-neutral-800`** (white fill, dark text).
  * **Unselected / default buttons:** **`dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-200`**.
  * **Inverted hero elements** (Logo, Add, Settings gear, Scoreboard, Rank badge): white background with dark text and subtle dark inset shadow.
  * **Color-coded accents:** Lime for `6's` / Team A / primary CTAs / **Me** badge; emerald for `6's` stat card; fuchsia for `4's`; cyan for `1's`; neutral for `Dots`; rose/red for Outs & destructive actions; amber for Day (`< 6 PM`) / captain A; indigo for Night (`> 6 PM`) / captain B; purple for Joker.
* **Avatars Everywhere:**
  * Players & captains **always** display their PNG avatar (`av (1).png`–`av (6).png`, `object-contain object-bottom`) with user-selected solid background color inside lists, cards, dropdowns, modals, scoreboard, and match summary.
  * Turf locations **always** display their **first-letter avatar** with user-selected solid background color and auto-contrasted text.
* **Safe Deletion (`HoldDeleteModal.jsx`):**
  * Shared modal used for deleting Players, Locations, and Matches.
  * Shows warning text, **Download Data (JSON)** button, **Cancel**, and **Hold 3s to Delete** button with live progress fill and vibration feedback.
* **Haptics (`Web Vibration API`):**
  * Tuned subtle pulses only on explicit taps (footer `[7, 35, 10]`, dropdown open `6ms` / select `8ms`, filters/tabs `9ms`, scoring `22ms`, wickets/duck/transitions patterned). **No global `pointerdown` listener** so scrolling never vibrates.
* **Animations:**
  * Ball-delivery tick-mark bounce (`BallBounceOverlay.jsx`).
  * Full-screen **`Over Up!`**, **`Innings Up!`**, **`Match Up!`**, and **`Super Over!`** scaling overlays (`OverUpOverlay.jsx`).
  * 2.8s walking duck holding a bat for **Duck Out** (`DuckOutOverlay.jsx`).
  * Smooth bouncy modal pop (`animate-modal-pop`) & card transitions (`animate-card-in`), animated numeric counters (`AnimatedNumber`), SVG line drawing & dot pops (`ScoreTrendChart`), animated progress bars & radial rings.

---

## 3. Core Entities, Per-Device "Me" Lock & Settings

### A. Players (`/players`)
* Fields: **Name** (required), **Role Badge** (`Batsman`, `Bowler`, or `All-Rounder` — cosmetic only; all players track identical stats), **Preset PNG Avatar** (`av (1).png`–`av (6).png`), **Solid Avatar Background Color** (native color picker).
* Saved player cards show `<RoleIcon> <Name>` (no background clutter) + **Me** badge + delete button.

### B. Strict Per-Device **"Me"** Player Logic
* Stored per phone in `localStorage` under `turf-tracker:me-player-id`.
* **First player created on a device:** The **"Me (Required)"** toggle is **forced ON and locked** — cannot be de-toggled — so the first player created automatically becomes **Me**.
* **After importing a JSON backup:** If the device does not have a valid **Me** player matching the imported list, a **non-dismissible "Who are you on this phone?" modal** immediately opens letting the user either pick themselves from the imported players or create a new player as **Me**.
* **Once set:** The **Me** toggle and other players' **Me** buttons are hidden — you **cannot** switch **Me** to another player on that device. (Deleting the **Me** player clears the lock.)
* **Automatic defaults:** **Stats** opens directly to your **Me** player (otherwise **no player is auto-selected** until picked), and **Rankings** pins a highlighted **Me** card + separate black 3D `#Rank of N` card at the top.

### C. Locations / Turfs (`/locations`)
* Fields: **Location Name**, **Day Rate (Before 6 PM)**, **Night Rate (After 6 PM)**, **Solid Background Color** (first letter used as avatar).

### D. Settings Popover (`SettingsModal.jsx`)
* Floating rounded card anchored directly above the bottom-right **Settings** gear button. Closes on outside tap or tapping the gear button again.
* Top-to-bottom layout:
  1. **Import Data** (`LuDownload`) & **Export Data** (`LuUpload`) side by side (full JSON backup/restore).
  2. **Theme Toggle** (`Dark`, `Light`, `System` — active option shows **icon + text**, inactive show **icon only**) on the left + **`v.1.0 >`** link to `/versions` on the right.
  3. **Me Player Card** at the bottom showing Avatar, Role Icon, Name, and **Me** badge (or prompt to create your profile).

---

## 4. Match Flow & Custom Box Cricket Rules

### A. Pre-Match Setup (`MatchSetup.jsx`)
1. **Use Previous Match Teams:** One-tap restore of the previous match's venue, time slot, overs, teams, captains, and Joker. **Toss winner automatically defaults to the previous match's winner.**
2. **1. Location & Time Slot:** Turf picker (with letter avatar) + `Day (< 6 PM)` / `Night (> 6 PM)`.
3. **2. Teams:**
   * Captain A & Captain B pickers (auto-names teams `Team <Captain A>` vs `Team <Captain B>`).
   * Assign players to **`A`**, **`B`**, or **`J` (Joker)**.
   * **Team balance rule:** Both teams must have equal size, OR equal size + 1 **Joker** (e.g., 7 players = `3` vs `3` + `1` Joker). Minimum **2 effective players per team** to start.
   * **Populate Teams (Randomizer Modal):** Popup with **Team A** / **Team B** count inputs, **Include a Joker** toggle, and an **Exclude Players** list (toggle players `In` / `Excluded`). Fisher-Yates shuffles only included players, assigns Joker if enabled, populates both teams, and picks captains.
   * **Team Lineups Preview Card:** Right below `2. Teams`, displays side-by-side **Team A** and **Team B** rosters with player avatars, captain crowns, Joker badges, and total effective player count badges.
4. **3. Overs & Toss:** Quick overs (`3, 5, 6, 8, 10`) + **`+`** button for custom overs; **Toss Winner** (shows captain avatars) + **Bat / Bowl** decision.

### B. Opening Lineup & Mid-Innings Modals
* **`OpeningLineupModal.jsx`:** Shown before Innings 1, Innings 2, and Super Overs to pick **Striker**, **Non-Striker** (or **`Solo`**), and **Opening Bowler**.
* **`NewBatterModal.jsx`:** Immediately pops up after any wicket when remaining batters exist.
* **`NewBowlerModal.jsx`:** Pops up after each over completes. Displays each bowler's **`Ov X, Y`** pills and current figures (`runs/wkts`). Prevents consecutive overs by the same bowler (unless only one bowler exists).
* **`RunOutBatterModal.jsx`:** Lets you pick **runs completed before run-out** and whether **Striker** or **Non-Striker** is out (works on legal balls, NB, and DB).
* **`WicketTypeModal.jsx`:**
  * Primary choices: **Caught** (with **Stump Out** toggle + bowling team list) or **Bowled** (with **Bowled** by active bowler + **Self-Out / Hit Wicket** side by side).
  * **Stump Out rules:** Toggle is hidden when no non-bowler fielder exists behind the wickets. When **Stump Out** is ON, the **active bowler is excluded** from the fielder list (a bowler cannot stump off their own delivery).
  * **Joker exclusion:** When the **Joker** is batting, they are excluded from Caught/Stump Out fielder options.

### C. Custom Box Cricket Scoring Rules (`Match.jsx` & `matchUtils.js`)
* **Runs keypad:** Row 1: `0, 1, 2`; Row 2: `3, 4, 6`; Row 3: `WD`, `OUT`.
* **NB / DB / Run Out bar:** Separate card above keypad with black/white toggle buttons for **`NB`** and **`DB`**, plus permanent **`Run Out`** (and **`Declare`** during Super Overs).
* **Wide (`WD`), No-Ball (`NB`), Dead Ball (`DB`):**
  * **0 penalty runs** and **ball is NOT counted** toward the over.
  * Runs hit off `NB` or `DB` **are** counted.
  * Selecting `NB` + `OUT` or `DB` + `OUT` records **`NB+W`** / **`DB+W`** (batter is **NOT OUT** and ball is NOT counted).
  * **Run Out** IS a valid out on `NB` / `DB` (ball still not counted; wicket not credited to bowler).
* **All-out / Solo batting:** Max outs = effective team size (`side.length` including Joker). Explicit **`Solo`** non-striker option allows single-batter play.
* **Strike rotation:** XOR rule on odd runs (`1`, `3`) and end-of-over swap; manual **Swap Strike** button always available.
* **Baby Over rule:** Bowler is locked mid-over except at **`0/6`** (start of over) and **`3/6`** (4th ball), allowing two bowlers to bowl 3 balls each (`Baby Over`).
* **Super Over loop:** Tied matches automatically launch a 1-over **Super Over** (the team that batted 2nd bats 1st). Includes a **`Declare`** option and loops until there's a winner.
* **Overs notation:** Cricket format **`overs.balls`** (e.g., `1.5` = 1 over 5 balls, never `1.83`). Economy rate uses exact `runsConceded / (legalBalls / 6)`.

### D. Live Scoreboard & Scorecards (`LiveScoring.jsx`)
* **Highlight Scoreboard:** Top row (`Team A` / `Team B` with `BAT`/`BOWL` badge, captain crown + avatar, wickets left pill); center large score + chase target pill; bottom row (location avatar, **Undo**, `{bowler} bowling {nth} ov`, `Overs`).
* **Pickers card:** Striker (with runs/balls), Swap button, Non-Striker / `Solo`, Bowler (with `runs/wkts`), and horizontally auto-scrolling **This Over / Baby Over** ball log.
* **Live Scorecards (below keypad):**
  * **Bowling Scorecard:** `Bowler`, `Ov`, `R`, `W`, `Eco`.
  * **Out Batters ONLY:** Shows **`Caught by <avatar>`**, **`Stump by <avatar>`**, **`Bowled by <avatar>`**, **`Run out`** (icon), or **`Self out`** (icon). Tapping any avatar displays a pill message with the player's name (e.g., `Caught by Rahul`).
* **Match Summary (`MatchSummary.jsx`):** Cardless hero view featuring the winning captain's large avatar, `Team <Captain> has won the match` + margin, side-by-side **Save Match**, **Download**, and **Delete** buttons, and compact **`+ New Match`**. *(Post-match turf cost split is intentionally on hold until multi-match calculation rules are finalized.)*

---

## 5. Analytics, Stats & Rankings Modules

### A. Stats Page (`/stats` — `Stats.jsx` + `statsUtils.js` + `StatsCharts.jsx`)
Sticky header with dynamic title (**`Players Stats`**, **`Matches Stats`**, **`Teams Stats`**, **`Venues Stats`**) + 4 tab icons.

* **Players Stats:**
  * Compact player dropdown (defaults to **Me**, otherwise blank) + expanded **`Overall` / `Hitting` (1st inn) / `Chasing` (2nd inn)** toggle.
  * Identity strip (`RoleIcon`, name, matches played, `N/O` & `Best` badges) + large player-scoped 3-column summary (`Matches`, `Total Runs`, `Wickets`).
  * **Batting card:** `Runs`, `Avg`, `SR` + animated SVG **`ScoreTrendChart`** line graph (`*` for not-out; automatically switches duplicate same-day dates to **`M1`, `M2`, `M3`, `M4`**).
  * **Bowling card:** `Wickets`, `Overs` (`formatOvers`), `Econ`.
  * **Overall layout:** `Catches` + `Role Ranking` (`#Rank` of `N` peers) → `Captaincy` (with `RadialRing`) + `Balls Faced` → `Won With Team` + scrollable **`History`** (tapping jumps to that match scorecard).
  * **Hitting / Chasing layout:** `Catches` + `Balls Faced` side by side (hides Ranking, Captaincy, Won With Team, History).
  * **Out breakdown card:** Summed total outs + animated **`DismissalBarChart`** (Caught, Stumped, Bowled, Run Out, Self-Out).
  * **4-column shot breakdown row** (all 3 filters): `6's` (emerald), `4's` (fuchsia), `Dots` (neutral), `1's` (cyan).
  * **3-column extras row** (all 3 filters): **`No Balls`**, **`Wides`**, **`Dead Balls`**.
* **Matches Stats:**
  * Expandable match cards with matchup summary, venue avatar, toss winner, **Download**, and **Hold-to-Delete**.
  * Scorecard table **grouped by team** (`Team A`, `Team B`, `Joker (Both Teams)`) with columns: **`Player`** | **`R(B)`** | **`Spell` (`runs/wkts (overs)`)** | **`4's`** | **`6's`**.
* **Teams Stats:**
  * `Side A vs Side B` win bar + `RadialRing` + historical captain-vs-captain match log.
* **Venues Stats:**
  * Location dropdown (`CustomPicker` with letter avatar) → dark hero card with **`Matches Played`** & **`Money Spent (₹)`** → 4-column row: **`Day`**, **`Night`**, **`Wins (Team A)`**, **`Wins (Team B)`** (+ ties note if any).

### B. Rankings Page (`/rankings` — `Rankings.jsx`)
* Sticky header with **`Rankings`** + 4 role tabs: **Overall** (trophy), **Batsman** (bat), **Bowler** (ball), **All-Rounder** (bat + ball).
* Controls row: **Single-select Filter dropdown** (default: **Total Score**) + **`Desc` / `Asc` sort toggle**.
* Metrics covered:
  * **Batting:** Total Score, Strike Rate, Balls Faced, `6's`, `4's`, `3's`, `2's`, `1's`, Dots.
  * **Bowling:** Wickets Taken, Economy Rate, All Illegal Deliveries, No Balls, Wides, Dead Balls.
  * **Outs (All):** Total Outs, Caught Out, Stumped Out, Bowled Out, Run Out, Self Out.
  * **Fielding:** Catches, Stumpings.
  * **Captain & Team:** Matches Captained, Matches Won (Player), Matches Won (Captain).
* Highlighted **Me** card at the top with a separate black 3D **`#Rank of N`** card beside it.

### C. Future-Proof Ball-by-Ball Backfill
* `computePlayerStats()` in `src/helpers/statsUtils.js` **recomputes player stats directly from raw `innings1Balls` / `innings2Balls`** via `computeInnings()` + `mergePlayerPerformances()` whenever those arrays exist (falling back to stored `playerPerformances` only for legacy matches). Any new stat added later automatically backfills every saved match with ball logs.

---

## 6. Data Schema (v.1.0 Implemented)

```typescript
interface Location {
  id: string;
  name: string;
  rateBefore6PM: number; // e.g., 300
  rateAfter6PM: number;  // e.g., 600
  backgroundId: string;  // Hex color (first letter rendered as avatar)
}

interface Player {
  id: string;
  name: string;
  roleTag: "Batsman" | "Bowler" | "All-Rounder"; // Cosmetic badge only
  avatarId: string;      // Key referencing public/images/avatars/av (1..6).png
  backgroundId: string;  // Hex color behind PNG avatar
}

interface Delivery {
  type: "RUN" | "WICKET" | "WD" | "NB" | "DB" | "NB_W" | "DB_W" | "RUN_OUT";
  runs: number;
  isLegal: boolean;
  isWicket: boolean;
  isRunOut: boolean;
  dismissalType?: "CAUGHT" | "STUMPED" | "BOWLED" | "RUN_OUT" | "SELF_OUT";
  dismissedBatterId?: string | null;
  fielderId?: string | null;
  label: string;
  batterId: string;
  bowlerId: string;
}

interface PlayerMatchPerformance {
  // Batting
  runs: number;
  ballsFaced: number;       // Legal balls faced
  totalBallsFaced: number;  // All deliveries faced (legal + illegal)
  sixes: number;
  fours: number;
  threes: number;
  twos: number;
  singles: number;
  dots: number;
  noBallsFaced: number;
  widesFaced: number;
  deadBallsFaced: number;
  nbWFaced: number;
  dbWFaced: number;
  // Bowling
  wickets: number;
  ballsBowled: number;        // Legal balls bowled
  totalBallsBowled: number;   // All deliveries bowled
  illegalBallsBowled: number;
  oversBowled: number;        // Cricket notation (e.g., 1.5 = 1 ov 5 balls)
  runsConceded: number;
  noBalls: number;            // NB + NB_W
  wides: number;              // WD
  deadBalls: number;          // DB + DB_W
  nbW: number;
  dbW: number;
  dotsBowled: number;
  singlesConceded: number;
  twosConceded: number;
  threesConceded: number;
  foursConceded: number;
  sixesConceded: number;
  bowledWickets: number;
  caughtWickets: number;
  stumpedWickets: number;
  runsFromNoBalls: number;
  runsFromDeadBalls: number;
  // Dismissal & Fielding
  notOut: boolean;
  dismissalType: string | null;
  catches: number;
  stumpings: number;
}

interface MatchTeamSide {
  captainId: string;
  displayName: string; // Auto-generated: `Team ${captainName}`
  playerIds: string[]; // Includes jokerId when assigned
  score: number;
  wickets: number;
}

interface Match {
  id: string;
  date: string; // ISO string
  locationId: string;
  timeSlot: "BEFORE_6PM" | "AFTER_6PM";
  durationHours: number; // Currently 0 (post-match cost split on hold)
  totalCost: number;     // Currently 0 (post-match cost split on hold)
  totalOvers: number;
  tossWinnerSide: "SIDE_A" | "SIDE_B";
  firstInningsSide: "SIDE_A" | "SIDE_B";
  winnerSide: "SIDE_A" | "SIDE_B" | "TIE";
  jokerId: string | null;
  sideA: MatchTeamSide;
  sideB: MatchTeamSide;
  playerPerformances: Record<string, PlayerMatchPerformance>;
  innings1Performances: Record<string, PlayerMatchPerformance>;
  innings2Performances: Record<string, PlayerMatchPerformance>;
  innings1Balls: Delivery[];
  innings2Balls: Delivery[];
}
```

### `localStorage` Keys
| Key | Purpose |
| --- | --- |
| `turf-tracker:players` | Saved players list |
| `turf-tracker:locations` | Saved turf venues list |
| `turf-tracker:matches` | Saved match records with full ball-by-ball logs |
| `turf-tracker:me-player-id` | Per-device locked **Me** player ID |
| `turf-tracker:theme` | `"light"` \| `"dark"` \| `"system"` |

---

## 7. Deferred / Next Phase Backlog
* **Post-Match Cost Split Calculator:** Currently on hold (`durationHours: 0`, `totalCost: 0`) until multi-match session calculation logic is finalized.
* **Backend Database (Vercel + Neon Postgres):** Migrate `src/helpers/storage.js` to API routes + Postgres tables after v.1.0 live testing.
