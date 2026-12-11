import { NextResponse } from "next/server";
import { getPoll, getVotes, setVote, friendlyError } from "@/lib/store";
import { SLOT_RE, voterId, pollDays } from "@/lib/slots";

export async function POST(req, { params }) {
  const { id } = await params;
  const poll = await getPoll(id);
  if (!poll) return NextResponse.json({ error: "This counter doesn't exist." }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 40) : "";
  const slots = Array.isArray(body?.slots) ? body.slots : null;
  if (!name) return NextResponse.json({ error: "Add your name." }, { status: 400 });
  if (!slots || slots.length > 200 || !slots.every((s) => typeof s === "string" && SLOT_RE.test(s))) {
    return NextResponse.json({ error: "Those time slots look wrong." }, { status: 400 });
  }
  const inWindow = new Set(pollDays(poll.startDate, poll.days).map((d) => d.id));
  const vote = { name, slots: [...new Set(slots)].filter((s) => inWindow.has(s.slice(0, 10))).sort(), at: Date.now() };
  try {
    await setVote(id, voterId(name), vote);
    return NextResponse.json({ ok: true, votes: await getVotes(id) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: friendlyError(e) }, { status: 500 });
  }
}
