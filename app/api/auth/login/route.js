import { NextResponse } from "next/server";
import { checkPassword, adminToken, cookieOptions, COOKIE } from "@/lib/auth";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  if (!checkPassword(body?.password)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return NextResponse.json({ error: "That password isn't right." }, { status: 401 });
  }
  const res = NextResponse.json({ admin: true });
  res.cookies.set(COOKIE, adminToken(), cookieOptions);
  return res;
}
