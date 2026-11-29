import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  DUMMY_OTP,
  PENDING_COOKIE,
  SESSION_COOKIE,
  pendingCookieOptions,
  sessionCookieOptions,
} from "@/lib/session";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { otp?: unknown } | null;
  const otp = typeof body?.otp === "string" ? body.otp.replace(/\D/g, "") : "";
  const jar = await cookies();
  const phone = jar.get(PENDING_COOKIE)?.value;

  if (!phone) {
    return NextResponse.json(
      { ok: false, error: "Enter your mobile number first." },
      { status: 400 },
    );
  }

  if (otp !== DUMMY_OTP) {
    return NextResponse.json(
      { ok: false, error: "That code is not correct." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ ok: true, phone });
  response.cookies.set(SESSION_COOKIE, phone, sessionCookieOptions);
  response.cookies.set(PENDING_COOKIE, "", { ...pendingCookieOptions, maxAge: 0 });
  return response;
}
