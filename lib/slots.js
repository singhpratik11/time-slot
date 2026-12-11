// Shared scheduling config. Change these to adjust the window and time-of-day buckets.
export const WINDOW_DAYS = 2; // how many days ahead, starting tomorrow

export const PARTS = [
  { id: "morning", name: "Morning", from: 8, to: 12 },
  { id: "afternoon", name: "Afternoon", from: 12, to: 17 },
  { id: "evening", name: "Evening", from: 17, to: 21 },
  { id: "night", name: "Night", from: 21, to: 24 },
];

// Slot keys look like "2026-12-12T09" (local date, hour the slot starts).
export const SLOT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}$/;

const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const slotKey = (dayId, hour) => `${dayId}T${pad(hour)}`;

export function upcomingDays(now = new Date()) {
  return Array.from({ length: WINDOW_DAYS }, (_, i) => {
    const d = new Date(now);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + i + 1);
    return {
      id: ymd(d),
      weekday: d.toLocaleDateString(undefined, { weekday: "long" }),
      short: d.toLocaleDateString(undefined, { weekday: "short" }),
      date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    };
  });
}

export const hourLabel = (h) => {
  const a = h % 24;
  return `${a % 12 || 12}${a < 12 ? "am" : "pm"}`;
};
export const rangeLabel = (h) => `${hourLabel(h)}–${hourLabel(h + 1)}`;

export const voterId = (name) =>
  name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "anon";
