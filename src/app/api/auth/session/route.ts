import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { PENDING_COOKIE, SESSION_COOKIE } from "@/lib/session";

export async function GET() {
  const jar = await cookies();
  const phone = jar.get(SESSION_COOKIE)?.value;
  const headers = { "Cache-Control": "no-store" };
  if (phone) {
    return NextResponse.json(
      { authenticated: true, pending: false, phone },
      { headers },
    );
  }
  const pending = jar.get(PENDING_COOKIE)?.value;
  if (pending) {
    return NextResponse.json(
      { authenticated: false, pending: true, phone: pending },
      { headers },
    );
  }
  return NextResponse.json(
    { authenticated: false, pending: false, phone: null },
    { headers },
  );
}
