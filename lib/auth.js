// Admin access: one shared password, remembered with a signed, httpOnly cookie.
import crypto from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "ts_admin";
const password = () => process.env.ADMIN_PASSWORD || "Pratik";
const secret = () => process.env.ADMIN_SECRET || `ts-admin:${password()}`;
// Changing the password (or secret) signs everyone out.
const token = () => crypto.createHmac("sha256", secret()).update("admin").digest("hex");

const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export const checkPassword = (p) => typeof p === "string" && same(p, password());

export async function isAdmin() {
  const c = (await cookies()).get(COOKIE)?.value;
  return !!c && same(c, token());
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};
export const adminToken = token;
