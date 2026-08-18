import { NextResponse } from "next/server";
import { NUME_COOKIE } from "@/lib/auth";

export async function POST() {
  const raspuns = NextResponse.json({ ok: true });
  raspuns.cookies.set(NUME_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return raspuns;
}
