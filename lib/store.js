// Storage for counters (polls) and their votes.
// - With Upstash Redis env vars set (Vercel): Redis hashes.
// - Locally with none: .data/db.json next to the project.
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
// Every Redis key this app uses starts with this prefix, so the database can be shared
// safely with other projects. The app never touches keys outside it.
const PREFIX = process.env.REDIS_PREFIX || "timeslot:";
const POLLS = `${PREFIX}polls`;
const votesKey = (id) => `${PREFIX}votes:${id}`;

let redis = null;
async function getRedis() {
  if (!url || !token) return null;
  if (!redis) {
    const { Redis } = await import("@upstash/redis");
    redis = new Redis({ url, token });
  }
  return redis;
}
// On Vercel (or any read-only host) the local file can't be written: a database is required.
export const storageInfo = () => {
  const redis = !!(url && token);
  return { kind: redis ? "redis" : "file", ok: redis || !process.env.VERCEL };
};
export const NO_DB =
  "No database is connected, so nothing can be saved. In Vercel, open the project's Storage tab, add Upstash Redis, connect it to this project, then redeploy.";
export function friendlyError(e) {
  if (!storageInfo().ok || ["EROFS", "EACCES", "ENOENT"].includes(e?.code)) return NO_DB;
  return "Could not save right now. Try again in a moment.";
}

const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);

const FILE = path.join(process.cwd(), ".data", "db.json");
async function readDb() {
  try {
    const d = JSON.parse(await fs.readFile(FILE, "utf8"));
    return { polls: d.polls || {}, votes: d.votes || {} };
  } catch {
    return { polls: {}, votes: {} };
  }
}
async function writeDb(d) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(d, null, 2));
}

export const newId = (name) => {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "counter";
  return `${base}-${crypto.randomBytes(3).toString("hex")}`;
};

export async function listPolls() {
  const r = await getRedis();
  const polls = r
    ? Object.values((await r.hgetall(POLLS)) || {}).map(parse)
    : Object.values((await readDb()).polls);
  return polls.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getPoll(id) {
  const r = await getRedis();
  if (r) {
    const p = await r.hget(POLLS, id);
    return p ? parse(p) : null;
  }
  return (await readDb()).polls[id] || null;
}

export async function savePoll(poll) {
  const r = await getRedis();
  if (r) return void (await r.hset(POLLS, { [poll.id]: JSON.stringify(poll) }));
  const d = await readDb();
  d.polls[poll.id] = poll;
  await writeDb(d);
}

export async function deletePoll(id) {
  const r = await getRedis();
  if (r) {
    await r.hdel(POLLS, id);
    await r.del(votesKey(id));
    return;
  }
  const d = await readDb();
  delete d.polls[id];
  delete d.votes[id];
  await writeDb(d);
}

// Returns { [voterId]: { name, slots: string[], at } }
export async function getVotes(id) {
  const r = await getRedis();
  if (r) {
    const raw = (await r.hgetall(votesKey(id))) || {};
    return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, parse(v)]));
  }
  return (await readDb()).votes[id] || {};
}

export async function setVote(id, voter, vote) {
  const r = await getRedis();
  if (r) {
    if (vote.slots.length) await r.hset(votesKey(id), { [voter]: JSON.stringify(vote) });
    else await r.hdel(votesKey(id), voter);
    return;
  }
  const d = await readDb();
  d.votes[id] ||= {};
  if (vote.slots.length) d.votes[id][voter] = vote;
  else delete d.votes[id][voter];
  await writeDb(d);
}

export async function clearVotes(id) {
  const r = await getRedis();
  if (r) return void (await r.del(votesKey(id)));
  const d = await readDb();
  delete d.votes[id];
  await writeDb(d);
}
