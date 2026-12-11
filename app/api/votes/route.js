import { NextResponse } from "next/server";
import { getVotes, setVote, storageKind } from "@/lib/store";
import { SLOT_RE, voterId } from "@/lib/slots";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ votes: await getVotes(), storage: storageKind() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load votes." }, { status: 500 });
  }
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Send JSON." }, { status: 400 });
  }
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 40) : "";
  const slots = Array.isArray(body?.slots) ? body.slots : null;
  if (!name) return NextResponse.json({ error: "Add your name." }, { status: 400 });
  if (!slots || slots.length > 100 || !slots.every((s) => typeof s === "string" && SLOT_RE.test(s))) {
    return NextResponse.json({ error: "Those time slots look wrong." }, { status: 400 });
  }
  const vote = { name, slots: [...new Set(slots)].sort(), at: Date.now() };
  try {
    await setVote(voterId(name), vote);
    return NextResponse.json({ ok: true, votes: await getVotes() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not save right now." }, { status: 500 });
  }
}
