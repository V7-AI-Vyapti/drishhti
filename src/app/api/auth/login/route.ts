import { NextResponse } from "next/server";
import { isMobileNumber, phoneKey } from "@/lib/phone";
import {
  PENDING_COOKIE,
  SESSION_COOKIE,
  pendingCookieOptions,
} from "@/lib/session";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { phone?: unknown } | null;
  const phone = typeof body?.phone === "string" ? phoneKey(body.phone) : "";
  if (!isMobileNumber(phone)) {
    return NextResponse.json(
      { ok: false, error: "Enter a 10-digit mobile number." },
      { status: 400 },
    );
  }

  const response = NextResponse.json({ ok: true, phone });
  response.cookies.set(PENDING_COOKIE, phone, pendingCookieOptions);
  response.cookies.set(SESSION_COOKIE, "", { ...pendingCookieOptions, maxAge: 0 });
  return response;
}
