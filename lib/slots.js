// Shared scheduling helpers, used by both the browser and the server.

export const PARTS = [
  { id: "morning", name: "Morning", from: 8, to: 12 },
  { id: "afternoon", name: "Afternoon", from: 12, to: 17 },
  { id: "evening", name: "Evening", from: 17, to: 21 },
  { id: "night", name: "Night", from: 21, to: 24 },
];

export const MAX_DAYS = 7;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Slot keys look like "2026-12-12T09" (date, hour the slot starts).
export const SLOT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}$/;

const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const slotKey = (dayId, hour) => `${dayId}T${pad(hour)}`;

export const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return ymd(d);
};

// "2026-12-12" -> local Date at noon (avoids UTC parsing shifting the day)
const parseDay = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};

export function pollDays(startDate, count) {
  const start = parseDay(startDate);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return {
      id: ymd(d),
      weekday: d.toLocaleDateString(undefined, { weekday: "long" }),
      short: d.toLocaleDateString(undefined, { weekday: "short" }),
      date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    };
  });
}

export const dateRangeLabel = (startDate, count) => {
  const ds = pollDays(startDate, count);
  if (!ds.length) return "";
  const a = `${ds[0].short} ${ds[0].date}`;
  if (ds.length === 1) return a;
  const z = ds[ds.length - 1];
  return `${a} – ${z.short} ${z.date}`;
};

export const hourLabel = (h) => {
  const a = h % 24;
  return `${a % 12 || 12}${a < 12 ? "am" : "pm"}`;
};
export const rangeLabel = (h) => `${hourLabel(h)}–${hourLabel(h + 1)}`;

export const voterId = (name) =>
  name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "anon";

// Tally votes for the poll's window: { counts, who, ranked, people }
export function tally(votes, dayIds) {
  const counts = {}, who = {};
  let people = 0;
  for (const v of Object.values(votes || {})) {
    let any = false;
    for (const k of v.slots || []) {
      if (!dayIds.has(k.slice(0, 10))) continue;
      any = true;
      counts[k] = (counts[k] || 0) + 1;
      (who[k] ||= []).push(v.name);
    }
    if (any) people++;
  }
  const ranked = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  return { counts, who, ranked, people };
}
