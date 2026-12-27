const STORAGE_KEYS = {
  players: "turf-tracker:players",
  locations: "turf-tracker:locations",
  matches: "turf-tracker:matches",
  mePlayerId: "turf-tracker:me-player-id",
  theme: "turf-tracker:theme",
  lastTeams: "turf-tracker:last-teams",
  defaultLocationId: "turf-tracker:default-location-id",
  sessionHours: "turf-tracker:session-hours",
};

function isBrowser() {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

function readList(key) {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key, items) {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(items));
}

function generateId() {
  try {
    if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
    ) {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback below for non-secure HTTP contexts (e.g. phone testing over LAN IP)
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// --- Players ---

export function getPlayers() {
  return readList(STORAGE_KEYS.players);
}

export function addPlayer({ name, roleTag, avatarId, backgroundId }) {
  const players = getPlayers();
  const newPlayer = {
    id: generateId(),
    name: name.trim(),
    roleTag,
    avatarId,
    backgroundId,
    createdAt: new Date().toISOString(),
  };
  const updated = [newPlayer, ...players];
  writeList(STORAGE_KEYS.players, updated);
  return updated;
}

export function getMePlayerId() {
  if (!isBrowser()) return "";
  try {
    return window.localStorage.getItem(STORAGE_KEYS.mePlayerId) ?? "";
  } catch {
    return "";
  }
}

export function setMePlayerId(playerId) {
  if (!isBrowser()) return;
  try {
    if (playerId) {
      window.localStorage.setItem(STORAGE_KEYS.mePlayerId, playerId);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.mePlayerId);
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function deletePlayer(id) {
  const updated = getPlayers().filter((player) => player.id !== id);
  writeList(STORAGE_KEYS.players, updated);
  if (getMePlayerId() === id) {
    setMePlayerId("");
  }
  return updated;
}

// --- Locations (Turfs) ---

export function getLocations() {
  return readList(STORAGE_KEYS.locations);
}

export function addLocation({
  name,
  rateBefore6PM,
  rateAfter6PM,
  backgroundId,
}) {
  const locations = getLocations();
  const newLocation = {
    id: generateId(),
    name: name.trim(),
    rateBefore6PM: Number(rateBefore6PM),
    rateAfter6PM: Number(rateAfter6PM),
    backgroundId,
  };
  const updated = [newLocation, ...locations];
  writeList(STORAGE_KEYS.locations, updated);
  return updated;
}

export function getSessionHoursMap() {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.sessionHours);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSessionHoursMap(map) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.sessionHours, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function getDefaultLocationId() {
  if (!isBrowser()) return "";
  try {
    return window.localStorage.getItem(STORAGE_KEYS.defaultLocationId) || "";
  } catch {
    return "";
  }
}

export function setDefaultLocationId(locationId) {
  if (!isBrowser()) return;
  try {
    if (locationId) {
      window.localStorage.setItem(STORAGE_KEYS.defaultLocationId, locationId);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.defaultLocationId);
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function deleteLocation(id) {
  const updated = getLocations().filter((location) => location.id !== id);
  writeList(STORAGE_KEYS.locations, updated);
  if (getDefaultLocationId() === id) {
    setDefaultLocationId("");
  }
  return updated;
}

// --- Matches ---

export function getMatches() {
  return readList(STORAGE_KEYS.matches);
}

export function addMatch(matchData) {
  const matches = getMatches();
  const newMatch = {
    id: generateId(),
    ...matchData,
  };
  const updated = [newMatch, ...matches];
  writeList(STORAGE_KEYS.matches, updated);
  return updated;
}

export function deleteMatch(id) {
  const updated = getMatches().filter((match) => match.id !== id);
  writeList(STORAGE_KEYS.matches, updated);
  return updated;
}

// --- Last Played Teams Preference (persists even if a match is not saved) ---

export function getLastTeams() {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.lastTeams);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLastTeams(data) {
  if (!isBrowser()) return;
  try {
    if (data) {
      window.localStorage.setItem(STORAGE_KEYS.lastTeams, JSON.stringify(data));
    }
  } catch {
    // Ignore storage errors
  }
}

export function exportPlayerData(playerId) {
  const player = getPlayers().find((item) => item.id === playerId) ?? null;
  const matches = getMatches().filter(
    (match) =>
      match.jokerId === playerId ||
      match.sideA?.playerIds?.includes(playerId) ||
      match.sideB?.playerIds?.includes(playerId) ||
      match.sideA?.captainId === playerId ||
      match.sideB?.captainId === playerId ||
      Boolean(match.playerPerformances?.[playerId]),
  );
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      player,
      matches,
    },
    null,
    2,
  );
}

export function exportLocationData(locationId) {
  const location =
    getLocations().find((item) => item.id === locationId) ?? null;
  const matches = getMatches().filter(
    (match) => match.locationId === locationId,
  );
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      location,
      matches,
    },
    null,
    2,
  );
}

export function exportMatchData(matchId) {
  const match = getMatches().find((item) => item.id === matchId) ?? null;
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      match,
    },
    null,
    2,
  );
}

// --- Export / Import JSON ---

export function getTheme() {
  if (!isBrowser()) return "system";
  try {
    const val = window.localStorage.getItem(STORAGE_KEYS.theme);
    if (val === "light" || val === "dark" || val === "system") return val;
    return "system";
  } catch {
    return "system";
  }
}

export function setTheme(theme) {
  if (!isBrowser()) return;
  try {
    if (theme === "light" || theme === "dark" || theme === "system") {
      window.localStorage.setItem(STORAGE_KEYS.theme, theme);
    }
  } catch {
    // Ignore storage errors
  }
}

export function exportAllData() {
  return JSON.stringify(
    {
      players: getPlayers(),
      locations: getLocations(),
      matches: getMatches(),
    },
    null,
    2,
  );
}

export function importAllData(jsonString) {
  const data = JSON.parse(jsonString);
  if (Array.isArray(data.players)) {
    writeList(STORAGE_KEYS.players, data.players);
  }
  if (Array.isArray(data.locations)) {
    writeList(STORAGE_KEYS.locations, data.locations);
  }
  if (Array.isArray(data.matches)) {
    writeList(STORAGE_KEYS.matches, data.matches);
  }
  return {
    players: getPlayers(),
    locations: getLocations(),
    matches: getMatches(),
  };
}
