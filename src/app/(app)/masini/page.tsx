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
  monedaAchizitie: "RON",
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

/** Miniatura din lista flotei. Vine odata cu datele, deci nu cere o cerere separata. */
function Miniatura({ masina }: { masina: Masina }) {
  if (masina.pozaThumb) {
    return (
      <img
        src={masina.pozaThumb}
        alt={`${masina.marca} ${masina.model}`}
        className="h-11 w-16 shrink-0 rounded-md object-cover"
      />
    );
  }

  return (
    <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-md bg-ink-100 text-ink-400">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 13.5 4.7 9a2 2 0 0 1 1.9-1.3h10.8A2 2 0 0 1 19.3 9L21 13.5m-18 0h18m-18 0v4.2h2.4m15.6-4.2v4.2h-2.4m0 0H8.4m9.6 0v1.3m-9.6-1.3v1.3M6.6 15.9h.8m9.2 0h.8"
        />
      </svg>
    </div>
  );
}

export default function PaginaFlota() {
  const { masini, rezervari, cheltuieli, setari, creeaza, actualizeaza, sterge, incarcaPoza, stergePoza } = useDate();
  const moneda = setari.moneda || "RON";

  const [cautare, setCautare] = useState("");
  const [filtruStatus, setFiltruStatus] = useState("toate");
  const [formular, setFormular] = useState<Partial<Masina> | null>(null);
  const [seSalveaza, setSeSalveaza] = useState(false);
  const [eroare, setEroare] = useState("");

  // Pentru o masina noua inca nu exista id, deci poza asteapta pana dupa salvare.
  const [pozaInAsteptare, setPozaInAsteptare] = useState<{ fisier: File; previzualizare: string } | null>(null);
  const [seLucreazaLaPoza, setSeLucreazaLaPoza] = useState(false);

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

  function inchideFormular() {
    if (pozaInAsteptare) URL.revokeObjectURL(pozaInAsteptare.previzualizare);
    setPozaInAsteptare(null);
    setFormular(null);
    setEroare("");
  }

  function deschideFormular(masina: Partial<Masina>) {
    if (pozaInAsteptare) URL.revokeObjectURL(pozaInAsteptare.previzualizare);
    setPozaInAsteptare(null);
    setEroare("");
    setFormular(masina);
  }

  async function salveaza(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    if (!formular) return;

    setSeSalveaza(true);
    setEroare("");

    try {
      if (formular.id) {
        await actualizeaza("Masini", formular.id, formular as Record<string, unknown>);
        if (pozaInAsteptare) await incarcaPoza(formular.id, pozaInAsteptare.fisier);
      } else {
        const creata = await creeaza<Masina>("Masini", formular as Record<string, unknown>);
        if (pozaInAsteptare && creata?.id) await incarcaPoza(creata.id, pozaInAsteptare.fisier);
      }
      inchideFormular();
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Salvarea a esuat.");
    } finally {
      setSeSalveaza(false);
    }
  }

  /**
   * Pentru o masina existenta incarcam imediat, ca sa vada rezultatul pe loc.
   * Pentru una noua tinem fisierul pana dupa salvare, cand exista un id.
   */
  async function alegePoza(fisier: File | undefined) {
    if (!fisier || !formular) return;
    setEroare("");

    if (!formular.id) {
      if (pozaInAsteptare) URL.revokeObjectURL(pozaInAsteptare.previzualizare);
      setPozaInAsteptare({ fisier, previzualizare: URL.createObjectURL(fisier) });
      return;
    }

    setSeLucreazaLaPoza(true);
    try {
      await incarcaPoza(formular.id, fisier);
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Poza nu a putut fi incarcata.");
    } finally {
      setSeLucreazaLaPoza(false);
    }
  }

  async function eliminaPoza() {
    if (!formular) return;

    if (pozaInAsteptare) {
      URL.revokeObjectURL(pozaInAsteptare.previzualizare);
      setPozaInAsteptare(null);
      return;
    }

    if (!formular.id) return;
    setSeLucreazaLaPoza(true);
    try {
      await stergePoza(formular.id);
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Poza nu a putut fi stearsa.");
    } finally {
      setSeLucreazaLaPoza(false);
    }
  }

  function seteaza(camp: keyof Masina, valoare: unknown) {
    setFormular((precedent) => ({ ...precedent, [camp]: valoare }));
  }

  // Poza afisata in formular se citeste din store, ca sa se actualizeze singura
  // dupa incarcare, fara sa depinda de copia locala din formular.
  const masinaSalvata = formular?.id ? masini.find((m) => m.id === formular.id) : undefined;
  const pozaAfisata =
    pozaInAsteptare?.previzualizare || (masinaSalvata?.pozaId ? `/api/poza/${masinaSalvata.pozaId}` : "");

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
        <button className="btn-primar" onClick={() => deschideFormular({ ...MASINA_GOALA })}>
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
                <button className="btn-primar" onClick={() => deschideFormular({ ...MASINA_GOALA })}>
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
                  <th className="col-sm">Numar</th>
                  <th>Status</th>
                  <th className="col-sm text-right">Tarif/zi</th>
                  <th className="col-lg text-right">KM</th>
                  <th className="col-lg">ITP</th>
                  <th className="col-lg">RCA</th>
                  <th className="col-lg">Rovinieta</th>
                  <th className="col-md text-right">Profit total</th>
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
                        <div className="flex items-center gap-3">
                          <Miniatura masina={masina} />
                          <div className="min-w-0">
                            <p className="font-medium">
                              {masina.marca} {masina.model}
                            </p>
                            {/* Pe telefon numarul apare aici, ca sa nu ocupe o coloana intreaga. */}
                            <p className="font-mono text-xs font-medium uppercase text-ink-600 sm:hidden">
                              {masina.nrInmatriculare}
                            </p>
                            <p className="hidden text-xs text-ink-500 sm:block">
                              {masina.an} &middot; {masina.combustibil} &middot; {masina.transmisie}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="col-sm whitespace-nowrap font-mono text-xs font-medium uppercase">
                        {masina.nrInmatriculare}
                      </td>
                      <td>
                        <Bulina culoare={CULORI_STATUS[masina.status]}>
                          {STATUS_MASINA.find((s) => s.valoare === masina.status)?.eticheta || masina.status}
                        </Bulina>
                      </td>
                      <td className="col-sm whitespace-nowrap text-right tabular-nums">
                        {formatBani(masina.tarifZi, moneda)}
                      </td>
                      <td className="col-lg text-right tabular-nums text-ink-500">
                        {masina.kmActual.toLocaleString("ro-RO")}
                      </td>
                      <td className="col-lg">
                        <CelulaScadenta data={masina.dataITP} />
                      </td>
                      <td className="col-lg">
                        <CelulaScadenta data={masina.dataRCA} />
                      </td>
                      <td className="col-lg">
                        <CelulaScadenta data={masina.dataRovinieta} />
                      </td>
                      <td
                        className={`col-md whitespace-nowrap text-right font-medium tabular-nums ${
                          profit >= 0 ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {formatBani(profit, moneda)}
                      </td>
                      <td className="text-right">
                        <button className="btn-secundar" onClick={() => deschideFormular({ ...masina })}>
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
        onInchide={inchideFormular}
        latime="max-w-4xl"
      >
        {formular ? (
          <form onSubmit={salveaza} className="space-y-5">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Poza masinii</p>
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex h-32 w-44 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-ink-200 bg-ink-50">
                  {pozaAfisata ? (
                    <img src={pozaAfisata} alt="Poza masinii" className="h-full w-full object-cover" />
                  ) : (
                    <span className="px-3 text-center text-xs text-ink-400">Nicio poza</span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <label
                      className={`btn-secundar cursor-pointer ${seLucreazaLaPoza ? "pointer-events-none opacity-50" : ""}`}
                    >
                      Fa poza
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          void alegePoza(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>

                    <label
                      className={`btn-secundar cursor-pointer ${seLucreazaLaPoza ? "pointer-events-none opacity-50" : ""}`}
                    >
                      Alege imagine
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          void alegePoza(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>

                    {pozaAfisata ? (
                      <button
                        type="button"
                        className="btn-pericol"
                        onClick={() => void eliminaPoza()}
                        disabled={seLucreazaLaPoza}
                      >
                        Sterge poza
                      </button>
                    ) : null}
                  </div>

                  <p className="max-w-xs text-xs text-ink-500">
                    {seLucreazaLaPoza
                      ? "Se proceseaza poza..."
                      : formular.id
                        ? "Poza se salveaza imediat ce o alegi. Este micsorata automat inainte de trimitere."
                        : "Poza se salveaza odata cu masina. Este micsorata automat inainte de trimitere."}
                  </p>
                </div>
              </div>
            </div>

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
                <Camp eticheta="Pret achizitie">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={formular.pretAchizitie ?? ""}
                      onChange={(e) => seteaza("pretAchizitie", Number(e.target.value))}
                    />
                    <select
                      className="input w-24 shrink-0"
                      value={formular.monedaAchizitie || "RON"}
                      onChange={(e) => seteaza("monedaAchizitie", e.target.value)}
                      aria-label="Moneda pretului de achizitie"
                    >
                      <option value="RON">RON</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </div>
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
                    inchideFormular();
                  }}
                  eticheta="Sterge masina"
                />
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button type="button" className="btn-secundar" onClick={inchideFormular}>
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
