/**
 * Mod demo: baza de date locala pe disc, folosita cand GAS_URL nu este configurat.
 * Permite rularea si testarea aplicatiei inainte de conectarea la Google Sheets.
 * NU se foloseste pe Vercel (sistemul de fisiere este efemer acolo).
 */
import { promises as fs } from "fs";
import path from "path";
import type { Alerta, Bootstrap } from "./types";

const FISIER = path.join(process.cwd(), ".data", "demo.json");
const DIRECTOR_POZE = path.join(process.cwd(), ".data", "poze");

type Inregistrare = Record<string, unknown> & { id: number };
type BazaDate = {
  Masini: Inregistrare[];
  Clienti: Inregistrare[];
  Rezervari: Inregistrare[];
  Cheltuieli: Inregistrare[];
  Amenzi: Inregistrare[];
  Setari: Record<string, string>;
};

const SETARI_INITIALE: Record<string, string> = {
  companieNume: "Firma Mea SRL",
  companieCUI: "RO12345678",
  companieRegCom: "J40/1234/2020",
  companieAdresa: "Str. Exemplu nr. 1",
  companieOras: "Bucuresti",
  companieTelefon: "0700 000 000",
  companieEmail: "contact@firma.ro",
  companieIBAN: "RO00XXXX0000000000000000",
  companieBanca: "Banca Exemplu",
  reprezentant: "Nume Prenume",
  moneda: "RON",
  emailAlerte: "",
  zileAlerta: "30",
};

function bazaGoala(): BazaDate {
  return {
    Masini: [],
    Clienti: [],
    Rezervari: [],
    Cheltuieli: [],
    Amenzi: [],
    Setari: { ...SETARI_INITIALE },
  };
}

async function citeste(): Promise<BazaDate> {
  try {
    const brut = await fs.readFile(FISIER, "utf8");
    return { ...bazaGoala(), ...JSON.parse(brut) };
  } catch {
    return bazaGoala();
  }
}

async function scrie(baza: BazaDate): Promise<void> {
  await fs.mkdir(path.dirname(FISIER), { recursive: true });
  await fs.writeFile(FISIER, JSON.stringify(baza, null, 2), "utf8");
}

function urmatorulId(inregistrari: Inregistrare[]): number {
  return inregistrari.reduce((max, i) => Math.max(max, Number(i.id) || 0), 0) + 1;
}

function azi(): string {
  return new Date().toISOString().slice(0, 10);
}

function diferentaZile(deLa: string, panaLa: string): number {
  const a = Date.parse(`${String(deLa).slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${String(panaLa).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 99999;
  return Math.round((b - a) / 86400000);
}

function severitate(zile: number): Alerta["severitate"] {
  if (zile < 0) return "expirat";
  return zile <= 7 ? "urgent" : "atentie";
}

function calculeazaAlerte(baza: BazaDate): Alerta[] {
  const prag = Number(baza.Setari.zileAlerta) || 30;
  const acum = azi();
  const alerte: Alerta[] = [];

  const documente: [string, string][] = [
    ["dataITP", "ITP"],
    ["dataRCA", "RCA"],
    ["dataCASCO", "CASCO"],
    ["dataRovinieta", "Rovinieta"],
    ["dataRevizie", "Revizie"],
  ];

  for (const masina of baza.Masini) {
    if (masina.activ === false) continue;

    for (const [camp, eticheta] of documente) {
      const data = masina[camp] as string;
      if (!data) continue;

      const zile = diferentaZile(acum, data);
      if (zile > prag) continue;

      alerte.push({
        tip: "document",
        categorie: eticheta,
        masinaId: masina.id,
        titlu: `${eticheta} - ${masina.marca} ${masina.model} (${masina.nrInmatriculare})`,
        data,
        zileRamase: zile,
        severitate: severitate(zile),
      });
    }
  }

  for (const amenda of baza.Amenzi) {
    const status = amenda.status as string;
    if (["platita", "recuperata", "anulata", "contestata"].includes(status)) continue;

    const termen = amenda.termenPlata as string;
    if (!termen) continue;

    const zile = diferentaZile(acum, termen);
    if (zile > prag) continue;

    alerte.push({
      tip: "amenda",
      categorie: "Amenda",
      masinaId: Number(amenda.masinaId),
      titlu: `Amenda ${amenda.nrProcesVerbal || `#${amenda.id}`} - termen de plata`,
      data: termen,
      zileRamase: zile,
      severitate: severitate(zile),
    });
  }

  for (const rezervare of baza.Rezervari) {
    if (rezervare.status !== "activa") continue;

    const zile = diferentaZile(acum, rezervare.dataEnd as string);
    if (zile > 1) continue;

    alerte.push({
      tip: "retur",
      categorie: "Retur",
      masinaId: Number(rezervare.masinaId),
      rezervareId: rezervare.id,
      titlu: `Retur masina - rezervarea #${rezervare.id}`,
      data: rezervare.dataEnd as string,
      zileRamase: zile,
      severitate: zile < 0 ? "expirat" : "urgent",
    });
  }

  return alerte.sort((a, b) => a.zileRamase - b.zileRamase);
}

/**
 * In modul demo pozele stau ca fisiere in .data/poze, iar in inregistrarea
 * masinii pastram doar numele fisierului - acelasi tipar ca in Google Drive.
 */
function numePozaValid(nume: string): boolean {
  return /^[A-Za-z0-9._-]+$/.test(nume) && !nume.includes("..");
}

async function stergePozaDemo(nume: string): Promise<void> {
  if (!nume || !numePozaValid(nume)) return;
  try {
    await fs.unlink(path.join(DIRECTOR_POZE, nume));
  } catch {
    // fisierul nu mai exista; nu este un motiv sa esueze operatiunea
  }
}

function gasesteMasina(baza: BazaDate, id: unknown): Inregistrare {
  const masina = baza.Masini.find((m) => Number(m.id) === Number(id));
  if (!masina) throw new Error(`Masina cu id ${id} nu a fost gasita.`);
  return masina;
}

type Cerere = {
  action: string;
  entity?: string;
  id?: number;
  data?: Record<string, unknown>;
  masinaId?: number;
  dataStart?: string;
  dataEnd?: string;
  exclusRezervareId?: number;
};

export async function apeleazaDemo(cerere: Cerere): Promise<unknown> {
  const baza = await citeste();
  const entitate = cerere.entity as keyof BazaDate | undefined;

  switch (cerere.action) {
    case "bootstrap": {
      const rezultat: Bootstrap = {
        masini: baza.Masini as never,
        clienti: baza.Clienti as never,
        rezervari: baza.Rezervari as never,
        cheltuieli: baza.Cheltuieli as never,
        amenzi: baza.Amenzi as never,
        setari: baza.Setari,
        alerte: calculeazaAlerte(baza),
      };
      return rezultat;
    }

    case "list":
      return baza[entitate!] as Inregistrare[];

    case "create": {
      const lista = baza[entitate!] as Inregistrare[];
      const acum = new Date().toISOString();
      const inregistrare = {
        ...cerere.data,
        id: urmatorulId(lista),
        createdAt: acum,
        updatedAt: acum,
      } as Inregistrare;
      lista.push(inregistrare);
      await scrie(baza);
      return inregistrare;
    }

    case "update": {
      const lista = baza[entitate!] as Inregistrare[];
      const index = lista.findIndex((i) => Number(i.id) === Number(cerere.id));
      if (index === -1) throw new Error(`Inregistrarea ${cerere.id} nu exista.`);

      lista[index] = { ...lista[index], ...cerere.data, id: lista[index].id, updatedAt: new Date().toISOString() };
      await scrie(baza);
      return lista[index];
    }

    case "remove": {
      const lista = baza[entitate!] as Inregistrare[];
      const index = lista.findIndex((i) => Number(i.id) === Number(cerere.id));
      if (index === -1) throw new Error(`Inregistrarea ${cerere.id} nu exista.`);

      if (entitate === "Masini") await stergePozaDemo(String(lista[index].pozaId || ""));

      lista.splice(index, 1);
      await scrie(baza);
      return { id: cerere.id, sters: true };
    }

    case "incarcaPoza": {
      const masina = gasesteMasina(baza, cerere.id);
      const base64 = String(cerere.data?.base64 || "");
      if (!base64) throw new Error("Lipseste continutul imaginii.");

      await stergePozaDemo(String(masina.pozaId || ""));
      await fs.mkdir(DIRECTOR_POZE, { recursive: true });

      const nume = `masina-${masina.id}-${Date.now()}.jpg`;
      await fs.writeFile(path.join(DIRECTOR_POZE, nume), Buffer.from(base64, "base64"));

      masina.pozaId = nume;
      masina.pozaThumb = String(cerere.data?.thumb || "");
      masina.updatedAt = new Date().toISOString();
      await scrie(baza);

      return { pozaId: masina.pozaId, pozaThumb: masina.pozaThumb };
    }

    case "citestePoza": {
      const nume = String(cerere.data?.pozaId || "");
      const apartine = baza.Masini.some((m) => String(m.pozaId || "") === nume);
      if (!nume || !numePozaValid(nume) || !apartine) {
        throw new Error("Poza nu apartine niciunei masini din flota.");
      }

      const continut = await fs.readFile(path.join(DIRECTOR_POZE, nume));
      return { base64: continut.toString("base64"), mime: "image/jpeg" };
    }

    case "stergePoza": {
      const masina = gasesteMasina(baza, cerere.id);
      await stergePozaDemo(String(masina.pozaId || ""));

      masina.pozaId = "";
      masina.pozaThumb = "";
      await scrie(baza);

      return { masinaId: Number(masina.id), sters: true };
    }

    case "salveazaSetari":
      baza.Setari = { ...baza.Setari, ...(cerere.data as Record<string, string>) };
      await scrie(baza);
      return baza.Setari;

    case "disponibilitate": {
      const conflicte = baza.Rezervari.filter((r) => {
        if (Number(r.masinaId) !== Number(cerere.masinaId)) return false;
        if (r.status === "anulata" || r.status === "finalizata") return false;
        if (cerere.exclusRezervareId && Number(r.id) === Number(cerere.exclusRezervareId)) return false;
        return (
          String(cerere.dataStart) <= String(r.dataEnd) && String(r.dataStart) <= String(cerere.dataEnd)
        );
      });
      return { disponibil: conflicte.length === 0, conflicte };
    }

    case "alerte":
      return calculeazaAlerte(baza);

    case "trimiteAlerte":
      return { trimis: false, mesaj: "Trimiterea de email este disponibila doar prin Google Apps Script." };

    default:
      throw new Error(`Actiune necunoscuta: ${cerere.action}`);
  }
}
