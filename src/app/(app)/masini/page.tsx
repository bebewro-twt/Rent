"use client";

import { useMemo, useState } from "react";
import { AntetPagina, Bulina, ButonStergere, Camp, CautareInput, Modal, StareGoala } from "@/components/ui";
import { useDate } from "@/lib/store";
import { STATUS_MASINA, type Masina } from "@/lib/types";
import { azi, diferentaZile, formatBani, formatData } from "@/lib/utils";

const MASINA_GOALA: Partial<Masina> = {
  marca: "",
  model: "",
  an: new Date().getFullYear(),
  nrInmatriculare: "",
  vin: "",
  culoare: "",
  transmisie: "manuala",
  combustibil: "benzina",
  nrLocuri: 5,
  kmActual: 0,
  tarifZi: 0,
  tarifSaptamana: 0,
  tarifLuna: 0,
  garantie: 0,
  status: "disponibila",
  dataITP: "",
  dataRCA: "",
  dataCASCO: "",
  dataRovinieta: "",
  dataRevizie: "",
  kmRevizie: 0,
  dataAchizitie: "",
  pretAchizitie: 0,
  observatii: "",
  activ: true,
};

const CULORI_STATUS: Record<string, string> = {
  disponibila: "verde",
  inchiriata: "albastru",
  service: "galben",
  indisponibila: "gri",
};

function CelulaScadenta({ data }: { data: string }) {
  if (!data) return <span className="text-ink-300">-</span>;

  const zile = diferentaZile(azi(), data);
  const culoare = zile < 0 ? "text-red-600 font-medium" : zile <= 30 ? "text-amber-600 font-medium" : "text-ink-500";
  return <span className={`whitespace-nowrap ${culoare}`}>{formatData(data)}</span>;
}

export default function PaginaFlota() {
  const { masini, rezervari, cheltuieli, setari, creeaza, actualizeaza, sterge } = useDate();
  const moneda = setari.moneda || "RON";

  const [cautare, setCautare] = useState("");
  const [filtruStatus, setFiltruStatus] = useState("toate");
  const [formular, setFormular] = useState<Partial<Masina> | null>(null);
  const [seSalveaza, setSeSalveaza] = useState(false);
  const [eroare, setEroare] = useState("");

  const listaFiltrata = useMemo(() => {
    const termen = cautare.trim().toLowerCase();
    return masini.filter((masina) => {
      if (filtruStatus !== "toate" && masina.status !== filtruStatus) return false;
      if (!termen) return true;
      return `${masina.marca} ${masina.model} ${masina.nrInmatriculare} ${masina.vin}`.toLowerCase().includes(termen);
    });
  }, [masini, cautare, filtruStatus]);

  const statistici = useMemo(() => {
    const venitPeMasina = new Map<number, number>();
    for (const rezervare of rezervari) {
      if (rezervare.status === "anulata") continue;
      venitPeMasina.set(rezervare.masinaId, (venitPeMasina.get(rezervare.masinaId) || 0) + rezervare.total);
    }

    const costPeMasina = new Map<number, number>();
    for (const cheltuiala of cheltuieli) {
      costPeMasina.set(cheltuiala.masinaId, (costPeMasina.get(cheltuiala.masinaId) || 0) + cheltuiala.suma);
    }
    return { venitPeMasina, costPeMasina };
  }, [rezervari, cheltuieli]);

  async function salveaza(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    if (!formular) return;

    setSeSalveaza(true);
    setEroare("");

    try {
      if (formular.id) {
        await actualizeaza("Masini", formular.id, formular as Record<string, unknown>);
      } else {
        await creeaza("Masini", formular as Record<string, unknown>);
      }
      setFormular(null);
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Salvarea a esuat.");
    } finally {
      setSeSalveaza(false);
    }
  }

  function seteaza(camp: keyof Masina, valoare: unknown) {
    setFormular((precedent) => ({ ...precedent, [camp]: valoare }));
  }

  return (
    <>
      <AntetPagina titlu="Flota" descriere={`${masini.length} masini inregistrate`}>
        <CautareInput valoare={cautare} onSchimbare={setCautare} placeholder="Cauta marca, model, numar..." />
        <select className="input w-auto" value={filtruStatus} onChange={(e) => setFiltruStatus(e.target.value)}>
          <option value="toate">Toate statusurile</option>
          {STATUS_MASINA.map((status) => (
            <option key={status.valoare} value={status.valoare}>
              {status.eticheta}
            </option>
          ))}
        </select>
        <button className="btn-primar" onClick={() => setFormular({ ...MASINA_GOALA })}>
          Adauga masina
        </button>
      </AntetPagina>

      <div className="card overflow-hidden">
        {listaFiltrata.length === 0 ? (
          <StareGoala
            titlu={masini.length === 0 ? "Nicio masina in flota" : "Niciun rezultat"}
            descriere={
              masini.length === 0
                ? "Adauga prima masina pentru a putea crea rezervari si a urmari costurile."
                : "Incearca alt termen de cautare sau alt filtru."
            }
            actiune={
              masini.length === 0 ? (
                <button className="btn-primar" onClick={() => setFormular({ ...MASINA_GOALA })}>
                  Adauga masina
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabel">
              <thead>
                <tr>
                  <th>Masina</th>
                  <th>Numar</th>
                  <th>Status</th>
                  <th className="text-right">Tarif/zi</th>
                  <th className="text-right">KM</th>
                  <th>ITP</th>
                  <th>RCA</th>
                  <th>Rovinieta</th>
                  <th className="text-right">Profit total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {listaFiltrata.map((masina) => {
                  const venit = statistici.venitPeMasina.get(masina.id) || 0;
                  const cost = statistici.costPeMasina.get(masina.id) || 0;
                  const profit = venit - cost;

                  return (
                    <tr key={masina.id}>
                      <td>
                        <p className="font-medium">
                          {masina.marca} {masina.model}
                        </p>
                        <p className="text-xs text-ink-500">
                          {masina.an} &middot; {masina.combustibil} &middot; {masina.transmisie}
                        </p>
                      </td>
                      <td className="whitespace-nowrap font-mono text-xs font-medium uppercase">
                        {masina.nrInmatriculare}
                      </td>
                      <td>
                        <Bulina culoare={CULORI_STATUS[masina.status]}>
                          {STATUS_MASINA.find((s) => s.valoare === masina.status)?.eticheta || masina.status}
                        </Bulina>
                      </td>
                      <td className="whitespace-nowrap text-right tabular-nums">{formatBani(masina.tarifZi, moneda)}</td>
                      <td className="text-right tabular-nums text-ink-500">{masina.kmActual.toLocaleString("ro-RO")}</td>
                      <td>
                        <CelulaScadenta data={masina.dataITP} />
                      </td>
                      <td>
                        <CelulaScadenta data={masina.dataRCA} />
                      </td>
                      <td>
                        <CelulaScadenta data={masina.dataRovinieta} />
                      </td>
                      <td
                        className={`whitespace-nowrap text-right font-medium tabular-nums ${
                          profit >= 0 ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {formatBani(profit, moneda)}
                      </td>
                      <td className="text-right">
                        <button className="btn-secundar" onClick={() => setFormular({ ...masina })}>
                          Editeaza
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        titlu={formular?.id ? "Editeaza masina" : "Adauga masina"}
        deschis={formular !== null}
        onInchide={() => setFormular(null)}
        latime="max-w-4xl"
      >
        {formular ? (
          <form onSubmit={salveaza} className="space-y-5">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Identificare</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Camp eticheta="Marca">
                  <input
                    className="input"
                    value={formular.marca || ""}
                    onChange={(e) => seteaza("marca", e.target.value)}
                    required
                  />
                </Camp>
                <Camp eticheta="Model">
                  <input
                    className="input"
                    value={formular.model || ""}
                    onChange={(e) => seteaza("model", e.target.value)}
                    required
                  />
                </Camp>
                <Camp eticheta="An fabricatie">
                  <input
                    type="number"
                    className="input"
                    value={formular.an || ""}
                    onChange={(e) => seteaza("an", Number(e.target.value))}
                  />
                </Camp>
                <Camp eticheta="Numar inmatriculare">
                  <input
                    className="input uppercase"
                    value={formular.nrInmatriculare || ""}
                    onChange={(e) => seteaza("nrInmatriculare", e.target.value.toUpperCase())}
                    required
                  />
                </Camp>
                <Camp eticheta="Serie sasiu (VIN)">
                  <input
                    className="input uppercase"
                    value={formular.vin || ""}
                    onChange={(e) => seteaza("vin", e.target.value.toUpperCase())}
                  />
                </Camp>
                <Camp eticheta="Culoare">
                  <input
                    className="input"
                    value={formular.culoare || ""}
                    onChange={(e) => seteaza("culoare", e.target.value)}
                  />
                </Camp>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Specificatii</p>
              <div className="grid gap-3 sm:grid-cols-4">
                <Camp eticheta="Combustibil">
                  <select
                    className="input"
                    value={formular.combustibil || "benzina"}
                    onChange={(e) => seteaza("combustibil", e.target.value)}
                  >
                    <option value="benzina">Benzina</option>
                    <option value="motorina">Motorina</option>
                    <option value="hibrid">Hibrid</option>
                    <option value="electric">Electric</option>
                    <option value="gpl">GPL</option>
                  </select>
                </Camp>
                <Camp eticheta="Transmisie">
                  <select
                    className="input"
                    value={formular.transmisie || "manuala"}
                    onChange={(e) => seteaza("transmisie", e.target.value)}
                  >
                    <option value="manuala">Manuala</option>
                    <option value="automata">Automata</option>
                  </select>
                </Camp>
                <Camp eticheta="Numar locuri">
                  <input
                    type="number"
                    className="input"
                    value={formular.nrLocuri || ""}
                    onChange={(e) => seteaza("nrLocuri", Number(e.target.value))}
                  />
                </Camp>
                <Camp eticheta="KM actuali">
                  <input
                    type="number"
                    className="input"
                    value={formular.kmActual ?? ""}
                    onChange={(e) => seteaza("kmActual", Number(e.target.value))}
                  />
                </Camp>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Tarife</p>
              <div className="grid gap-3 sm:grid-cols-4">
                <Camp eticheta={`Tarif zi (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.tarifZi ?? ""}
                    onChange={(e) => seteaza("tarifZi", Number(e.target.value))}
                    required
                  />
                </Camp>
                <Camp eticheta={`Tarif saptamana (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.tarifSaptamana ?? ""}
                    onChange={(e) => seteaza("tarifSaptamana", Number(e.target.value))}
                  />
                </Camp>
                <Camp eticheta={`Tarif luna (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.tarifLuna ?? ""}
                    onChange={(e) => seteaza("tarifLuna", Number(e.target.value))}
                  />
                </Camp>
                <Camp eticheta={`Garantie (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.garantie ?? ""}
                    onChange={(e) => seteaza("garantie", Number(e.target.value))}
                  />
                </Camp>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">
                Scadente (genereaza alerte automat)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Camp eticheta="Expirare ITP">
                  <input
                    type="date"
                    className="input"
                    value={formular.dataITP || ""}
                    onChange={(e) => seteaza("dataITP", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Expirare RCA">
                  <input
                    type="date"
                    className="input"
                    value={formular.dataRCA || ""}
                    onChange={(e) => seteaza("dataRCA", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Expirare CASCO">
                  <input
                    type="date"
                    className="input"
                    value={formular.dataCASCO || ""}
                    onChange={(e) => seteaza("dataCASCO", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Expirare rovinieta">
                  <input
                    type="date"
                    className="input"
                    value={formular.dataRovinieta || ""}
                    onChange={(e) => seteaza("dataRovinieta", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Urmatoarea revizie">
                  <input
                    type="date"
                    className="input"
                    value={formular.dataRevizie || ""}
                    onChange={(e) => seteaza("dataRevizie", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="KM la urmatoarea revizie">
                  <input
                    type="number"
                    className="input"
                    value={formular.kmRevizie ?? ""}
                    onChange={(e) => seteaza("kmRevizie", Number(e.target.value))}
                  />
                </Camp>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Administrativ</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Camp eticheta="Status">
                  <select
                    className="input"
                    value={formular.status || "disponibila"}
                    onChange={(e) => seteaza("status", e.target.value)}
                  >
                    {STATUS_MASINA.map((status) => (
                      <option key={status.valoare} value={status.valoare}>
                        {status.eticheta}
                      </option>
                    ))}
                  </select>
                </Camp>
                <Camp eticheta="Data achizitie">
                  <input
                    type="date"
                    className="input"
                    value={formular.dataAchizitie || ""}
                    onChange={(e) => seteaza("dataAchizitie", e.target.value)}
                  />
                </Camp>
                <Camp eticheta={`Pret achizitie (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.pretAchizitie ?? ""}
                    onChange={(e) => seteaza("pretAchizitie", Number(e.target.value))}
                  />
                </Camp>
              </div>

              <div className="mt-3">
                <Camp eticheta="Observatii">
                  <textarea
                    className="input min-h-20"
                    value={formular.observatii || ""}
                    onChange={(e) => seteaza("observatii", e.target.value)}
                  />
                </Camp>
              </div>

              <label className="mt-3 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-ink-300"
                  checked={formular.activ !== false}
                  onChange={(e) => seteaza("activ", e.target.checked)}
                />
                Masina activa in flota
              </label>
            </div>

            {eroare ? <p className="text-sm text-red-600">{eroare}</p> : null}

            <div className="flex items-center justify-between border-t border-ink-200 pt-4">
              {formular.id ? (
                <ButonStergere
                  onConfirma={async () => {
                    await sterge("Masini", formular.id!);
                    setFormular(null);
                  }}
                  eticheta="Sterge masina"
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
