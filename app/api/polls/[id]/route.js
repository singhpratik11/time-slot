import { NextResponse } from "next/server";
import { getPoll, getVotes, savePoll, deletePoll, clearVotes, friendlyError } from "@/lib/store";
import { isAdmin } from "@/lib/auth";
import { validatePoll } from "@/lib/validate";

export const dynamic = "force-dynamic";
const notFound = () => NextResponse.json({ error: "This counter doesn't exist." }, { status: 404 });
const adminsOnly = () => NextResponse.json({ error: "Admins only." }, { status: 401 });

export async function GET(_req, { params }) {
  const { id } = await params;
  const poll = await getPoll(id);
  if (!poll) return notFound();
  return NextResponse.json({ poll, votes: await getVotes(id) });
}

// Edit name / dates, or { resetVotes: true } to clear every vote (admin only).
const failed = (e) => (console.error(e), NextResponse.json({ error: friendlyError(e) }, { status: 500 }));

export async function PATCH(req, { params }) {
  if (!(await isAdmin())) return adminsOnly();
  try {
    return await patch(req, params);
  } catch (e) {
    return failed(e);
  }
}
async function patch(req, params) {
  const { id } = await params;
  const poll = await getPoll(id);
  if (!poll) return notFound();
  const body = await req.json().catch(() => ({}));
  if (body.resetVotes) {
    await clearVotes(id);
    return NextResponse.json({ poll });
  }
  const { value, error } = validatePoll(body, { partial: true });
  if (error) return NextResponse.json({ error }, { status: 400 });
  const next = { ...poll, ...value, updatedAt: Date.now() };
  await savePoll(next);
  return NextResponse.json({ poll: next });
}

export async function DELETE(_req, { params }) {
  if (!(await isAdmin())) return adminsOnly();
  const { id } = await params;
  try {
    await deletePoll(id);
  } catch (e) {
    return failed(e);
  }
  return NextResponse.json({ ok: true });
}
