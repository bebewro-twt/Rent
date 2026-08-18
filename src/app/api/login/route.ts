import { NextResponse } from "next/server";
import { comparaConstant, creeazaToken, DURATA_COOKIE_SECUNDE, NUME_COOKIE } from "@/lib/auth";

export async function POST(request: Request) {
  const parolaCorecta = process.env.ADMIN_PASSWORD;
  const secret = process.env.AUTH_SECRET;

  if (!parolaCorecta || !secret) {
    return NextResponse.json(
      { ok: false, eroare: "Serverul nu este configurat: lipseste ADMIN_PASSWORD sau AUTH_SECRET." },
      { status: 500 },
    );
  }

  const corp = (await request.json().catch(() => ({}))) as { parola?: string };
  const parola = corp.parola || "";

  if (!comparaConstant(parola, parolaCorecta)) {
    // Intarziere mica pentru a descuraja incercarile automate de ghicire.
    await new Promise((rezolva) => setTimeout(rezolva, 600));
    return NextResponse.json({ ok: false, eroare: "Parola incorecta." }, { status: 401 });
  }

  const raspuns = NextResponse.json({ ok: true });
  raspuns.cookies.set(NUME_COOKIE, await creeazaToken(secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURATA_COOKIE_SECUNDE,
  });
  return raspuns;
}
