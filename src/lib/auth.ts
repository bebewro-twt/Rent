export const NUME_COOKIE = "rac_sesiune";
const DURATA_SESIUNE_MS = 1000 * 60 * 60 * 24 * 14;

function codeaza(buffer: ArrayBuffer): string {
  const octeti = new Uint8Array(buffer);
  let binar = "";
  for (const octet of octeti) binar += String.fromCharCode(octet);
  return btoa(binar).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function semneaza(mesaj: string, secret: string): Promise<string> {
  const cheie = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const semnatura = await crypto.subtle.sign("HMAC", cheie, new TextEncoder().encode(mesaj));
  return codeaza(semnatura);
}

export async function creeazaToken(secret: string): Promise<string> {
  const expira = String(Date.now() + DURATA_SESIUNE_MS);
  return `${expira}.${await semneaza(expira, secret)}`;
}

export async function verificaToken(token: string | undefined, secret: string): Promise<boolean> {
  if (!token) return false;

  const separator = token.indexOf(".");
  if (separator === -1) return false;

  const expira = token.slice(0, separator);
  const semnatura = token.slice(separator + 1);

  if (!/^\d+$/.test(expira) || Number(expira) < Date.now()) return false;

  const asteptat = await semneaza(expira, secret);
  if (asteptat.length !== semnatura.length) return false;

  let diferenta = 0;
  for (let i = 0; i < asteptat.length; i++) {
    diferenta |= asteptat.charCodeAt(i) ^ semnatura.charCodeAt(i);
  }
  return diferenta === 0;
}

export function comparaConstant(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diferenta = 0;
  for (let i = 0; i < a.length; i++) diferenta |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferenta === 0;
}

export const DURATA_COOKIE_SECUNDE = DURATA_SESIUNE_MS / 1000;
