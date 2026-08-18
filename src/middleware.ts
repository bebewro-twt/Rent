import { NextRequest, NextResponse } from "next/server";
import { NUME_COOKIE, verificaToken } from "@/lib/auth";

const RUTE_PUBLICE = ["/login", "/api/login"];

export async function middleware(request: NextRequest) {
  const cale = request.nextUrl.pathname;

  if (RUTE_PUBLICE.some((ruta) => cale === ruta || cale.startsWith(`${ruta}/`))) {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, eroare: "AUTH_SECRET nu este configurat pe server." },
      { status: 500 },
    );
  }

  const valid = await verificaToken(request.cookies.get(NUME_COOKIE)?.value, secret);
  if (valid) return NextResponse.next();

  if (cale.startsWith("/api/")) {
    return NextResponse.json({ ok: false, eroare: "Sesiune expirata." }, { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = cale === "/" ? "" : `?redirect=${encodeURIComponent(cale)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
