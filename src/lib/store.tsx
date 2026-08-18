"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { pregatestePoza } from "./imagini";
import type { Amenda, Bootstrap, Cheltuiala, Client, Entitate, Masina, Rezervare, Setari } from "./types";

interface StareDate extends Bootstrap {
  seIncarca: boolean;
  eroare: string;
  demo: boolean;
}

interface ContextDate extends StareDate {
  reincarca: () => Promise<void>;
  creeaza: <T>(entitate: Entitate, date: Record<string, unknown>) => Promise<T>;
  actualizeaza: <T>(entitate: Entitate, id: number, date: Record<string, unknown>) => Promise<T>;
  sterge: (entitate: Entitate, id: number) => Promise<void>;
  salveazaSetari: (date: Setari) => Promise<void>;
  verificaDisponibilitate: (
    masinaId: number,
    dataStart: string,
    dataEnd: string,
    exclusRezervareId?: number,
  ) => Promise<{ disponibil: boolean; conflicte: Rezervare[] }>;
  masinaDupaId: (id: number) => Masina | undefined;
  clientDupaId: (id: number) => Client | undefined;
  incarcaPoza: (masinaId: number, fisier: File) => Promise<void>;
  stergePoza: (masinaId: number) => Promise<void>;
}

const Context = createContext<ContextDate | null>(null);

const STARE_INITIALA: StareDate = {
  masini: [],
  clienti: [],
  rezervari: [],
  cheltuieli: [],
  amenzi: [],
  setari: {},
  alerte: [],
  seIncarca: true,
  eroare: "",
  demo: false,
};

async function cerere(corp: Record<string, unknown>): Promise<unknown> {
  const raspuns = await fetch("/api/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corp),
  });

  const rezultat = await raspuns.json();
  if (!raspuns.ok || !rezultat.ok) throw new Error(rezultat.eroare || "Operatiunea a esuat.");
  return rezultat.date;
}

export function ProviderDate({ children }: { children: ReactNode }) {
  const [stare, setStare] = useState<StareDate>(STARE_INITIALA);

  const reincarca = useCallback(async () => {
    setStare((precedent) => ({ ...precedent, seIncarca: true, eroare: "" }));
    try {
      const raspuns = await fetch("/api/data", { cache: "no-store" });
      const rezultat = await raspuns.json();
      if (!raspuns.ok || !rezultat.ok) throw new Error(rezultat.eroare || "Nu s-au putut incarca datele.");

      setStare({ ...(rezultat.date as Bootstrap), seIncarca: false, eroare: "", demo: !!rezultat.demo });
    } catch (eroare) {
      setStare((precedent) => ({
        ...precedent,
        seIncarca: false,
        eroare: eroare instanceof Error ? eroare.message : "Eroare necunoscuta.",
      }));
    }
  }, []);

  useEffect(() => {
    void reincarca();
  }, [reincarca]);

  const creeaza = useCallback(
    async <T,>(entitate: Entitate, date: Record<string, unknown>): Promise<T> => {
      const rezultat = (await cerere({ action: "create", entity: entitate, data: date })) as T;
      await reincarca();
      return rezultat;
    },
    [reincarca],
  );

  const actualizeaza = useCallback(
    async <T,>(entitate: Entitate, id: number, date: Record<string, unknown>): Promise<T> => {
      const rezultat = (await cerere({ action: "update", entity: entitate, id, data: date })) as T;
      await reincarca();
      return rezultat;
    },
    [reincarca],
  );

  const sterge = useCallback(
    async (entitate: Entitate, id: number) => {
      await cerere({ action: "remove", entity: entitate, id });
      await reincarca();
    },
    [reincarca],
  );

  const salveazaSetari = useCallback(
    async (date: Setari) => {
      await cerere({ action: "salveazaSetari", data: date });
      await reincarca();
    },
    [reincarca],
  );

  const verificaDisponibilitate = useCallback(
    async (masinaId: number, dataStart: string, dataEnd: string, exclusRezervareId?: number) =>
      (await cerere({
        action: "disponibilitate",
        masinaId,
        dataStart,
        dataEnd,
        exclusRezervareId,
      })) as { disponibil: boolean; conflicte: Rezervare[] },
    [],
  );

  const incarcaPoza = useCallback(
    async (masinaId: number, fisier: File) => {
      const poza = await pregatestePoza(fisier);
      await cerere({
        action: "incarcaPoza",
        id: masinaId,
        data: { base64: poza.base64, mime: poza.mime, thumb: poza.thumb },
      });
      await reincarca();
    },
    [reincarca],
  );

  const stergePoza = useCallback(
    async (masinaId: number) => {
      await cerere({ action: "stergePoza", id: masinaId });
      await reincarca();
    },
    [reincarca],
  );

  const indexMasini = useMemo(() => new Map(stare.masini.map((m) => [m.id, m])), [stare.masini]);
  const indexClienti = useMemo(() => new Map(stare.clienti.map((c) => [c.id, c])), [stare.clienti]);

  const valoare = useMemo<ContextDate>(
    () => ({
      ...stare,
      reincarca,
      creeaza,
      actualizeaza,
      sterge,
      salveazaSetari,
      verificaDisponibilitate,
      masinaDupaId: (id: number) => indexMasini.get(Number(id)),
      clientDupaId: (id: number) => indexClienti.get(Number(id)),
      incarcaPoza,
      stergePoza,
    }),
    [
      stare,
      reincarca,
      creeaza,
      actualizeaza,
      sterge,
      salveazaSetari,
      verificaDisponibilitate,
      indexMasini,
      indexClienti,
      incarcaPoza,
      stergePoza,
    ],
  );

  return <Context.Provider value={valoare}>{children}</Context.Provider>;
}

export function useDate(): ContextDate {
  const context = useContext(Context);
  if (!context) throw new Error("useDate trebuie folosit in interiorul ProviderDate.");
  return context;
}

export type { Masina, Client, Rezervare, Cheltuiala, Amenda };
