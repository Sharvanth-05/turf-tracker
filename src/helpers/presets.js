export const PLAYER_ROLES = ["Batsman", "Bowler", "All-Rounder"];

export const DEFAULT_AVATAR_COLOR = "#84cc16";

export const PLAYER_AVATARS = [
  {
    id: "av-1",
    label: "Specs",
    image: "/images/avatars/av (1).png",
  },
  {
    id: "av-2",
    label: "Curls",
    image: "/images/avatars/av (2).png",
  },
  {
    id: "av-3",
    label: "Classic",
    image: "/images/avatars/av (3).png",
  },
  {
    id: "av-4",
    label: "Spikes",
    image: "/images/avatars/av (4).png",
  },
  {
    id: "av-5",
    label: "Man Bun",
    image: "/images/avatars/av (5).png",
  },
  {
    id: "av-6",
    label: "Fringe",
    image: "/images/avatars/av (6).png",
  },
];

export function getAvatarById(id) {
  return PLAYER_AVATARS.find((avatar) => avatar.id === id) ?? PLAYER_AVATARS[0];
}

export function resolveAvatarBgColor(value) {
  if (
    typeof value === "string" &&
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
  ) {
    return value;
  }
  return DEFAULT_AVATAR_COLOR;
}
