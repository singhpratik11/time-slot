import { DATE_RE, MAX_DAYS } from "./slots";

// Validates admin input for a counter. Returns { value } or { error }.
export function validatePoll(body, { partial = false } = {}) {
  const out = {};
  if (!partial || body.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
    if (!name) return { error: "Give the counter a name." };
    out.name = name;
  }
  if (!partial || body.startDate !== undefined) {
    if (typeof body.startDate !== "string" || !DATE_RE.test(body.startDate)) return { error: "Pick a start date." };
    out.startDate = body.startDate;
  }
  if (!partial || body.days !== undefined) {
    const days = Number(body.days);
    if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) return { error: `Days must be 1 to ${MAX_DAYS}.` };
    out.days = days;
  }
  return { value: out };
}
