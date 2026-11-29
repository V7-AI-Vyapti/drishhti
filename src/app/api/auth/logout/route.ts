import { NextResponse } from "next/server";
import {
  PENDING_COOKIE,
  SESSION_COOKIE,
  pendingCookieOptions,
} from "@/lib/session";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { ...pendingCookieOptions, maxAge: 0 });
  response.cookies.set(PENDING_COOKIE, "", { ...pendingCookieOptions, maxAge: 0 });
  return response;
}
