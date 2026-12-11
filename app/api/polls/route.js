import { NextResponse } from "next/server";
import { listPolls, getVotes, savePoll, newId, storageInfo, friendlyError } from "@/lib/store";
import { isAdmin } from "@/lib/auth";
import { validatePoll } from "@/lib/validate";

export const dynamic = "force-dynamic";

// List counters, each with its votes so the list can show the current best time.
export async function GET() {
  try {
    const polls = await listPolls();
    const withVotes = await Promise.all(polls.map(async (p) => ({ ...p, votes: await getVotes(p.id) })));
    return NextResponse.json({ polls: withVotes, storage: storageInfo() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load counters." }, { status: 500 });
  }
}

// Create a counter (admin only).
export async function POST(req) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admins only." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { value, error } = validatePoll(body);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const poll = { id: newId(value.name), ...value, createdAt: Date.now() };
  try {
    await savePoll(poll);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: friendlyError(e) }, { status: 500 });
  }
  return NextResponse.json({ poll }, { status: 201 });
}
