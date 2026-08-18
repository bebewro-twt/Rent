"use client";

import { useMemo, useState } from "react";
import { AntetPagina, ButonStergere, Camp, CardStatistica, CautareInput, Modal, StareGoala } from "@/components/ui";
import { useDate } from "@/lib/store";
import { CATEGORII_CHELTUIELI, type Cheltuiala } from "@/lib/types";
import { azi, formatBani, formatData, numeMasina, primaZiAAnului } from "@/lib/utils";

function cheltuialaGoala(): Partial<Cheltuiala> {
  return {
    masinaId: 0,
    categorie: "Service",
    descriere: "",
    suma: 0,
    data: azi(),
    furnizor: "",
    kmLaData: 0,
    nrDocument: "",
    observatii: "",
  };
}

export default function PaginaCheltuieli() {
  const { cheltuieli, masini, setari, creeaza, actualizeaza, sterge, masinaDupaId } = useDate();
  const moneda = setari.moneda || "RON";

  const [cautare, setCautare] = useState("");
  const [filtruMasina, setFiltruMasina] = useState("toate");
  const [filtruCategorie, setFiltruCategorie] = useState("toate");
  const [deLa, setDeLa] = useState(primaZiAAnului());
  const [panaLa, setPanaLa] = useState(azi());
  const [formular, setFormular] = useState<Partial<Cheltuiala> | null>(null);
  const [seSalveaza, setSeSalveaza] = useState(false);
  const [eroare, setEroare] = useState("");

  const listaFiltrata = useMemo(() => {
    const termen = cautare.trim().toLowerCase();
    return [...cheltuieli]
      .sort((a, b) => (a.data < b.data ? 1 : -1))
      .filter((cheltuiala) => {
        if (cheltuiala.data < deLa || cheltuiala.data > panaLa) return false;
        if (filtruMasina !== "toate" && cheltuiala.masinaId !== Number(filtruMasina)) return false;
        if (filtruCategorie !== "toate" && cheltuiala.categorie !== filtruCategorie) return false;
        if (!termen) return true;
        return `${cheltuiala.descriere} ${cheltuiala.furnizor} ${cheltuiala.nrDocument}`.toLowerCase().includes(termen);
      });
  }, [cheltuieli, cautare, filtruMasina, filtruCategorie, deLa, panaLa]);

  const rezumat = useMemo(() => {
    const total = listaFiltrata.reduce((suma, c) => suma + c.suma, 0);
    const peCategorie = new Map<string, number>();
    for (const cheltuiala of listaFiltrata) {
      peCategorie.set(cheltuiala.categorie, (peCategorie.get(cheltuiala.categorie) || 0) + cheltuiala.suma);
    }
    const topCategorie = [...peCategorie.entries()].sort((a, b) => b[1] - a[1])[0];
    return { total, numar: listaFiltrata.length, topCategorie };
  }, [listaFiltrata]);

  async function salveaza(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    if (!formular) return;

    setSeSalveaza(true);
    setEroare("");

    try {
      if (formular.id) {
        await actualizeaza("Cheltuieli", formular.id, formular as Record<string, unknown>);
      } else {
        await creeaza("Cheltuieli", formular as Record<string, unknown>);
      }
      setFormular(null);
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Salvarea a esuat.");
    } finally {
      setSeSalveaza(false);
    }
  }

  function seteaza(camp: keyof Cheltuiala, valoare: unknown) {
    setFormular((precedent) => ({ ...precedent, [camp]: valoare }));
  }

  return (
    <>
      <AntetPagina titlu="Cheltuieli" descriere="Toate costurile de intretinere si operare ale flotei">
        <button className="btn-primar" onClick={() => setFormular(cheltuialaGoala())}>
          Adauga cheltuiala
        </button>
      </AntetPagina>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <CardStatistica eticheta="Total in interval" valoare={formatBani(rezumat.total, moneda)} accent="text-red-600" />
        <CardStatistica eticheta="Numar inregistrari" valoare={String(rezumat.numar)} />
        <CardStatistica
          eticheta="Cea mai mare categorie"
          valoare={rezumat.topCategorie ? rezumat.topCategorie[0] : "-"}
          detaliu={rezumat.topCategorie ? formatBani(rezumat.topCategorie[1], moneda) : undefined}
        />
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <CautareInput valoare={cautare} onSchimbare={setCautare} placeholder="Cauta descriere, furnizor..." />
        <Camp eticheta="De la">
          <input type="date" className="input w-auto" value={deLa} onChange={(e) => setDeLa(e.target.value)} />
        </Camp>
        <Camp eticheta="Pana la">
          <input type="date" className="input w-auto" value={panaLa} onChange={(e) => setPanaLa(e.target.value)} />
        </Camp>
        <select className="input w-auto" value={filtruMasina} onChange={(e) => setFiltruMasina(e.target.value)}>
          <option value="toate">Toate masinile</option>
          {masini.map((masina) => (
            <option key={masina.id} value={masina.id}>
              {numeMasina(masina)}
            </option>
          ))}
        </select>
        <select className="input w-auto" value={filtruCategorie} onChange={(e) => setFiltruCategorie(e.target.value)}>
          <option value="toate">Toate categoriile</option>
          {CATEGORII_CHELTUIELI.map((categorie) => (
            <option key={categorie} value={categorie}>
              {categorie}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        {listaFiltrata.length === 0 ? (
          <StareGoala
            titlu="Nicio cheltuiala"
            descriere="Adauga o cheltuiala sau modifica intervalul de timp selectat."
            actiune={
              <button className="btn-primar" onClick={() => setFormular(cheltuialaGoala())}>
                Adauga cheltuiala
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabel">
              <thead>
                <tr>
                  <th className="col-sm">Data</th>
                  <th>Masina</th>
                  <th>Categorie</th>
                  <th className="col-md">Descriere</th>
                  <th className="col-lg">Furnizor</th>
                  <th className="col-lg">Document</th>
                  <th className="text-right">Suma</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {listaFiltrata.map((cheltuiala) => (
                  <tr key={cheltuiala.id}>
                    <td className="col-sm whitespace-nowrap text-ink-500">{formatData(cheltuiala.data)}</td>
                    <td className="font-medium">
                      {cheltuiala.masinaId ? numeMasina(masinaDupaId(cheltuiala.masinaId)) : "General"}
                    </td>
                    <td>{cheltuiala.categorie}</td>
                    <td className="col-md max-w-xs truncate">{cheltuiala.descriere}</td>
                    <td className="col-lg text-ink-500">{cheltuiala.furnizor || "-"}</td>
                    <td className="col-lg text-ink-500">{cheltuiala.nrDocument || "-"}</td>
                    <td className="whitespace-nowrap text-right font-medium tabular-nums text-red-600">
                      {formatBani(cheltuiala.suma, moneda)}
                    </td>
                    <td className="text-right">
                      <button className="btn-secundar" onClick={() => setFormular({ ...cheltuiala })}>
                        Editeaza
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/*
          Totalul sta in afara tabelului: o celula cu colSpan ar impune tabelului
          o latime minima si l-ar face sa depaseasca ecranul telefonului.
        */}
        {listaFiltrata.length > 0 ? (
          <div className="flex items-center justify-between border-t border-ink-200 bg-ink-50 px-3 py-3 text-sm font-semibold sm:px-4">
            <span>Total</span>
            <span className="tabular-nums">{formatBani(rezumat.total, moneda)}</span>
          </div>
        ) : null}
      </div>

      <Modal
        titlu={formular?.id ? "Editeaza cheltuiala" : "Adauga cheltuiala"}
        deschis={formular !== null}
        onInchide={() => setFormular(null)}
        latime="max-w-2xl"
      >
        {formular ? (
          <form onSubmit={salveaza} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Camp eticheta="Masina">
                <select
                  className="input"
                  value={formular.masinaId || ""}
                  onChange={(e) => seteaza("masinaId", Number(e.target.value))}
                >
                  <option value="">Cheltuiala generala (fara masina)</option>
                  {masini.map((masina) => (
                    <option key={masina.id} value={masina.id}>
                      {numeMasina(masina)}
                    </option>
                  ))}
                </select>
              </Camp>
              <Camp eticheta="Categorie">
                <select
                  className="input"
                  value={formular.categorie || ""}
                  onChange={(e) => seteaza("categorie", e.target.value)}
                  required
                >
                  {CATEGORII_CHELTUIELI.map((categorie) => (
                    <option key={categorie} value={categorie}>
                      {categorie}
                    </option>
                  ))}
                </select>
              </Camp>
            </div>

            <Camp eticheta="Descriere">
              <input
                className="input"
                value={formular.descriere || ""}
                onChange={(e) => seteaza("descriere", e.target.value)}
                placeholder="Ex: Schimb ulei si filtre"
                required
              />
            </Camp>

            <div className="grid gap-3 sm:grid-cols-4">
              <Camp eticheta={`Suma (${moneda})`}>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  value={formular.suma ?? ""}
                  onChange={(e) => seteaza("suma", Number(e.target.value))}
                  required
                />
              </Camp>
              <Camp eticheta="Data">
                <input
                  type="date"
                  className="input"
                  value={formular.data || ""}
                  onChange={(e) => seteaza("data", e.target.value)}
                  required
                />
              </Camp>
              <Camp eticheta="KM la data">
                <input
                  type="number"
                  className="input"
                  value={formular.kmLaData ?? ""}
                  onChange={(e) => seteaza("kmLaData", Number(e.target.value))}
                />
              </Camp>
              <Camp eticheta="Numar document">
                <input
                  className="input"
                  value={formular.nrDocument || ""}
                  onChange={(e) => seteaza("nrDocument", e.target.value)}
                />
              </Camp>
            </div>

            <Camp eticheta="Furnizor">
              <input
                className="input"
                value={formular.furnizor || ""}
                onChange={(e) => seteaza("furnizor", e.target.value)}
              />
            </Camp>

            <Camp eticheta="Observatii">
              <textarea
                className="input min-h-16"
                value={formular.observatii || ""}
                onChange={(e) => seteaza("observatii", e.target.value)}
              />
            </Camp>

            {eroare ? <p className="text-sm text-red-600">{eroare}</p> : null}

            <div className="flex items-center justify-between border-t border-ink-200 pt-4">
              {formular.id ? (
                <ButonStergere
                  onConfirma={async () => {
                    await sterge("Cheltuieli", formular.id!);
                    setFormular(null);
                  }}
                />
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button type="button" className="btn-secundar" onClick={() => setFormular(null)}>
                  Renunta
                </button>
                <button type="submit" className="btn-primar" disabled={seSalveaza}>
                  {seSalveaza ? "Se salveaza..." : "Salveaza"}
                </button>
              </div>
            </div>
          </form>
        ) : null}
      </Modal>
    </>
  );
}
