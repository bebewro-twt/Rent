import type { Amenda, Cheltuiala, Client, Masina, Rezervare } from "./types";

export function formatBani(valoare: number, moneda = "RON"): string {
  const numar = Number(valoare) || 0;
  return `${numar.toLocaleString("ro-RO", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${moneda}`;
}

export function formatData(data: string): string {
  if (!data) return "-";
  const parti = String(data).slice(0, 10).split("-");
  if (parti.length !== 3) return data;
  return `${parti[2]}.${parti[1]}.${parti[0]}`;
}

export function azi(): string {
  const acum = new Date();
  const luna = String(acum.getMonth() + 1).padStart(2, "0");
  const zi = String(acum.getDate()).padStart(2, "0");
  return `${acum.getFullYear()}-${luna}-${zi}`;
}

export function adaugaZile(data: string, zile: number): string {
  const timp = Date.parse(`${data}T00:00:00Z`);
  if (Number.isNaN(timp)) return data;
  return new Date(timp + zile * 86400000).toISOString().slice(0, 10);
}

export function diferentaZile(deLa: string, panaLa: string): number {
  const a = Date.parse(`${String(deLa).slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${String(panaLa).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

/** O inchiriere de pe 1 pana pe 3 inseamna 2 zile, dar minimul facturabil este 1 zi. */
export function numaraZile(dataStart: string, dataEnd: string): number {
  return Math.max(1, diferentaZile(dataStart, dataEnd));
}

export function numeMasina(masina: Masina | undefined): string {
  if (!masina) return "Masina stearsa";
  return `${masina.marca} ${masina.model} - ${masina.nrInmatriculare}`;
}

export function numeClient(client: Client | undefined): string {
  return client ? client.nume : "Client sters";
}

export function seSuprapun(start1: string, end1: string, start2: string, end2: string): boolean {
  return start1 <= end2 && start2 <= end1;
}

export interface RaportMasina {
  masina: Masina;
  venit: number;
  incasat: number;
  cheltuieli: number;
  amenziNerecuperate: number;
  profit: number;
  zileInchiriate: number;
  numarRezervari: number;
  gradUtilizare: number;
}

export function calculeazaRaport(
  masini: Masina[],
  rezervari: Rezervare[],
  cheltuieli: Cheltuiala[],
  amenzi: Amenda[],
  dataStart: string,
  dataEnd: string,
): RaportMasina[] {
  const zileInterval = Math.max(1, diferentaZile(dataStart, dataEnd) + 1);

  return masini.map((masina) => {
    const rezervariMasina = rezervari.filter(
      (r) =>
        r.masinaId === masina.id &&
        r.status !== "anulata" &&
        r.dataStart >= dataStart &&
        r.dataStart <= dataEnd,
    );

    const cheltuieliMasina = cheltuieli.filter(
      (c) => c.masinaId === masina.id && c.data >= dataStart && c.data <= dataEnd,
    );

    const amenziMasina = amenzi.filter(
      (a) =>
        a.masinaId === masina.id &&
        a.dataAmenda >= dataStart &&
        a.dataAmenda <= dataEnd &&
        a.status !== "anulata" &&
        a.status !== "recuperata",
    );

    const venit = rezervariMasina.reduce((suma, r) => suma + (Number(r.total) || 0), 0);
    const incasat = rezervariMasina.reduce((suma, r) => suma + (Number(r.achitat) || 0), 0);
    const totalCheltuieli = cheltuieliMasina.reduce((suma, c) => suma + (Number(c.suma) || 0), 0);
    const amenziNerecuperate = amenziMasina.reduce(
      (suma, a) => suma + Math.max(0, (Number(a.suma) || 0) - (Number(a.sumaRecuperata) || 0)),
      0,
    );
    const zileInchiriate = rezervariMasina.reduce((suma, r) => suma + (Number(r.zile) || 0), 0);

    return {
      masina,
      venit,
      incasat,
      cheltuieli: totalCheltuieli,
      amenziNerecuperate,
      profit: venit - totalCheltuieli - amenziNerecuperate,
      zileInchiriate,
      numarRezervari: rezervariMasina.length,
      gradUtilizare: Math.min(100, Math.round((zileInchiriate / zileInterval) * 100)),
    };
  });
}

export function primaZiALunii(): string {
  const acum = new Date();
  return `${acum.getFullYear()}-${String(acum.getMonth() + 1).padStart(2, "0")}-01`;
}

export function primaZiAAnului(): string {
  return `${new Date().getFullYear()}-01-01`;
}
