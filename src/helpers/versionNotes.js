export const VERSION_NOTES = [
  {
    version: "v.1.1",
    date: "24 December 2026",
    title: "Scoring & Stats Upgrade",
    features: [
      "Added Keeper Catch checkbox toggle in Caught Out modal and tracked keeper catches separately.",
      "Added Favicon and PWA manifest.js so Chrome prompts mobile users to install Turf Tracker.",
      "Added Innings 1 & Innings 2 Scorecard modal accessible directly from Match Stats.",
      "Added Player Stats pills showing Batted vs Matches and Bowled vs Matches.",
      "Added Players sorting by Name and Date Added.",
      'Added search bar in post-import "Who are you on this phone?" picker so all players are easy to find.',
    ],
    improvements: [
      "Added counter animations for live scoreboard runs, wickets, and overs.",
      "Expanded live Out Batters scorecard with SR, 4's, and 6's.",
      "Auto-save completed matches (with Don't Save option) while always remembering previous match teams.",
      "Added match start/end time & duration tracking, date-grouped Match Stats with Newest/Oldest sort, and 1st/2nd innings tags below team names.",
      "Displayed hyphen (-) for did-not-bat players and asterisk (*) for not-out scores across Match Stats and scorecards.",
      'Shifted post-import "Who are you on this phone?" card upward with full scroll access so last players are never hidden.',
    ],
    fixes: [
      "Fixed Baby Over bug (neither bowler from a baby over can bowl the next over).",
      "Fixed NB/DB ball counting (counted for batter balls faced, not for match legal balls).",
      "Fixed last-ball score and wicket attribution persistence before innings transitions.",
      "Fixed dark-mode batter name visibility in the live batting scorecard.",
      "Fixed background scrolling and touch interaction behind open popups and modal cards.",
      "Removed the non-working Done pill from the Match Summary top bar.",
    ],
  },
  {
    version: "v.1.0",
    date: "23 December 2026",
    title: "Initial Release",
    features: [
      "Player & Turf management with custom PNG avatars, color picker, and 3-second hold-to-delete with JSON download.",
      "Live box cricket scoring with Joker support, Baby Over rule, NB/DB/WD/Run-Out, Caught/Stumped/Bowled/Self-Out attribution with tappable avatars, and Super Over loops.",
      "Ball-by-ball stats across Overall, Hitting (1st innings), and Chasing (2nd innings) including 6's, 4's, dots, singles, No Balls, Wides, and Dead Balls.",
      "Comprehensive Rankings page with role tabs, single-select metric filter dropdown, Asc/Desc sort, and highlighted Me rank card.",
      "Per-device Me player lock, full JSON Import & Export backup, and Dark / Light / System themes.",
    ],
  },
];

export const CURRENT_VERSION = VERSION_NOTES[0].version;
