import { apeleazaDemo } from "./demo";

export type ActiuneGas =
  | "bootstrap"
  | "list"
  | "create"
  | "update"
  | "remove"
  | "salveazaSetari"
  | "disponibilitate"
  | "alerte"
  | "trimiteAlerte"
  | "incarcaPoza"
  | "citestePoza"
  | "stergePoza";

export interface CerereGas {
  action: ActiuneGas;
  entity?: string;
  id?: number;
  data?: Record<string, unknown>;
  masinaId?: number;
  dataStart?: string;
  dataEnd?: string;
  exclusRezervareId?: number;
}

export function esteModDemo(): boolean {
  return !process.env.GAS_URL;
}

/**
 * Trimite o cerere catre aplicatia web Google Apps Script.
 * Apps Script raspunde la POST cu un redirect 302 catre googleusercontent.com,
 * unde este servit rezultatul deja calculat, deci urmarirea redirectului este corecta.
 */
export async function apeleazaGas<T = unknown>(cerere: CerereGas): Promise<T> {
  if (esteModDemo()) {
    return (await apeleazaDemo(cerere)) as T;
  }

  const url = process.env.GAS_URL!;
  const secret = process.env.GAS_SECRET;
  if (!secret) throw new Error("GAS_SECRET nu este configurat pe server.");

  const raspuns = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ ...cerere, secret }),
    redirect: "follow",
    cache: "no-store",
  });

  if (!raspuns.ok) {
    throw new Error(`Google Apps Script a raspuns cu status ${raspuns.status}.`);
  }

  const text = await raspuns.text();
  let rezultat: { ok: boolean; date?: T; eroare?: string };

  try {
    rezultat = JSON.parse(text);
  } catch {
    throw new Error(
      "Raspuns invalid de la Google Apps Script. Verifica daca aplicatia web este publicata cu acces 'Anyone'.",
    );
  }

  if (!rezultat.ok) throw new Error(rezultat.eroare || "Eroare necunoscuta de la Google Apps Script.");
  return rezultat.date as T;
}
