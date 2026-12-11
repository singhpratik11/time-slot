// Vote storage.
// - On Vercel (or anywhere with Upstash Redis env vars set): stored in a Redis hash.
// - Locally with no env vars: stored in .data/votes.json next to the project.
import { promises as fs } from "fs";
import path from "path";

const KEY = "meeting:votes";
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

let redis = null;
async function getRedis() {
  if (!url || !token) return null;
  if (!redis) {
    const { Redis } = await import("@upstash/redis");
    redis = new Redis({ url, token });
  }
  return redis;
}

const FILE = path.join(process.cwd(), ".data", "votes.json");
async function readFile() {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}
async function writeFile(all) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(all, null, 2));
}

export const storageKind = () => (url && token ? "redis" : "file");

// Returns { [voterId]: { name, slots: string[], at: number } }
export async function getVotes() {
  const r = await getRedis();
  if (r) {
    const raw = (await r.hgetall(KEY)) || {};
    const out = {};
    for (const [id, v] of Object.entries(raw)) {
      out[id] = typeof v === "string" ? JSON.parse(v) : v;
    }
    return out;
  }
  return readFile();
}

export async function setVote(id, vote) {
  const r = await getRedis();
  if (r) {
    if (vote.slots.length) await r.hset(KEY, { [id]: JSON.stringify(vote) });
    else await r.hdel(KEY, id);
    return;
  }
  const all = await readFile();
  if (vote.slots.length) all[id] = vote;
  else delete all[id];
  await writeFile(all);
}
