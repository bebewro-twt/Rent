"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AntetPagina, Alerta, Bulina, ButonStergere, Camp, CautareInput, Modal, StareGoala } from "@/components/ui";
import { useDate } from "@/lib/store";
import { STATUS_REZERVARE, type Rezervare } from "@/lib/types";
import { adaugaZile, azi, formatBani, formatData, numaraZile, numeClient, numeMasina, seSuprapun } from "@/lib/utils";

const CULORI_STATUS: Record<string, string> = {
  rezervata: "albastru",
  activa: "verde",
  finalizata: "gri",
  anulata: "rosu",
};

function rezervareGoala(): Partial<Rezervare> {
  return {
    masinaId: 0,
    clientId: 0,
    dataStart: azi(),
    dataEnd: adaugaZile(azi(), 1),
    oraStart: "09:00",
    oraEnd: "09:00",
    locPredare: "",
    locReturnare: "",
    tarifZi: 0,
    zile: 1,
    subtotal: 0,
    extra: 0,
    discount: 0,
    total: 0,
    avans: 0,
    achitat: 0,
    metodaPlata: "numerar",
    garantie: 0,
    garantieReturnata: false,
    kmPlecare: 0,
    kmSosire: 0,
    combustibilPlecare: "plin",
    combustibilSosire: "",
    soferSuplimentar: "",
    status: "rezervata",
    observatii: "",
  };
}

function Calendar() {
  const { masini, rezervari, clientDupaId } = useDate();
  const [luna, setLuna] = useState(() => azi().slice(0, 7));

  const [an, lunaNumar] = luna.split("-").map(Number);
  const zileInLuna = new Date(an, lunaNumar, 0).getDate();
  const zile = Array.from({ length: zileInLuna }, (_, index) => `${luna}-${String(index + 1).padStart(2, "0")}`);
  const masiniActive = masini.filter((m) => m.activ !== false);

  function schimbaLuna(pas: number) {
    const data = new Date(an, lunaNumar - 1 + pas, 1);
    setLuna(`${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`);
  }

  const numeLuna = new Date(an, lunaNumar - 1, 1).toLocaleDateString("ro-RO", { month: "long", year: "numeric" });

  return (
    <div className="card overflow-hidden">
      <header className="flex items-center justify-between border-b border-ink-200 px-5 py-3">
        <button className="btn-secundar" onClick={() => schimbaLuna(-1)}>
          Luna anterioara
        </button>
        <h2 className="text-sm font-semibold capitalize">{numeLuna}</h2>
        <button className="btn-secundar" onClick={() => schimbaLuna(1)}>
          Luna urmatoare
        </button>
      </header>

      {masiniActive.length === 0 ? (
        <StareGoala titlu="Nicio masina activa" descriere="Adauga masini in flota pentru a vedea calendarul." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 border-b border-ink-200 bg-ink-50 px-3 py-2 text-left font-semibold text-ink-500">
                  Masina
                </th>
                {zile.map((zi) => {
                  const ziSaptamana = new Date(`${zi}T00:00:00`).getDay();
                  const weekend = ziSaptamana === 0 || ziSaptamana === 6;
                  return (
                    <th
                      key={zi}
                      className={`w-7 border-b border-ink-200 py-2 text-center font-medium ${
                        weekend ? "bg-ink-100 text-ink-500" : "bg-ink-50 text-ink-400"
                      }`}
                    >
                      {Number(zi.slice(8))}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {masiniActive.map((masina) => (
                <tr key={masina.id}>
                  <td className="sticky left-0 z-10 whitespace-nowrap border-b border-ink-100 bg-white px-3 py-2 font-medium">
                    {masina.marca} {masina.model}
                    <span className="ml-2 font-mono text-[10px] uppercase text-ink-400">{masina.nrInmatriculare}</span>
                  </td>
                  {zile.map((zi) => {
                    const rezervare = rezervari.find(
                      (r) =>
                        r.masinaId === masina.id &&
                        r.status !== "anulata" &&
                        seSuprapun(zi, zi, r.dataStart, r.dataEnd),
                    );

                    const culoare = !rezervare
                      ? "bg-white"
                      : rezervare.status === "activa"
                        ? "bg-emerald-400"
                        : rezervare.status === "finalizata"
                          ? "bg-ink-300"
                          : "bg-blue-400";

                    return (
                      <td
                        key={zi}
                        title={
                          rezervare
                            ? `#${rezervare.id} ${numeClient(clientDupaId(rezervare.clientId))} (${formatData(rezervare.dataStart)} - ${formatData(rezervare.dataEnd)})`
                            : `Liber ${formatData(zi)}`
                        }
                        className={`h-8 border-b border-l border-ink-100 ${culoare}`}
                      />
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <footer className="flex flex-wrap gap-4 border-t border-ink-200 px-5 py-3 text-xs text-ink-500">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-blue-400" /> Rezervata
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-emerald-400" /> In desfasurare
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-ink-300" /> Finalizata
        </span>
      </footer>
    </div>
  );
}

export default function PaginaRezervari() {
  const {
    masini,
    clienti,
    rezervari,
    setari,
    creeaza,
    actualizeaza,
    sterge,
    verificaDisponibilitate,
    masinaDupaId,
    clientDupaId,
  } = useDate();
  const moneda = setari.moneda || "RON";

  const [vizualizare, setVizualizare] = useState<"lista" | "calendar">("lista");
  const [cautare, setCautare] = useState("");
  const [filtruStatus, setFiltruStatus] = useState("toate");
  const [formular, setFormular] = useState<Partial<Rezervare> | null>(null);
  const [seSalveaza, setSeSalveaza] = useState(false);
  const [eroare, setEroare] = useState("");
  const [conflict, setConflict] = useState("");

  const listaFiltrata = useMemo(() => {
    const termen = cautare.trim().toLowerCase();
    return [...rezervari]
      .sort((a, b) => b.id - a.id)
      .filter((rezervare) => {
        if (filtruStatus !== "toate" && rezervare.status !== filtruStatus) return false;
        if (!termen) return true;

        const masina = masinaDupaId(rezervare.masinaId);
        const client = clientDupaId(rezervare.clientId);
        return `#${rezervare.id} ${numeMasina(masina)} ${numeClient(client)}`.toLowerCase().includes(termen);
      });
  }, [rezervari, cautare, filtruStatus, masinaDupaId, clientDupaId]);

  // Recalculeaza automat zilele si totalul cand se schimba datele sau tarifele.
  useEffect(() => {
    if (!formular) return;

    const zile = numaraZile(formular.dataStart || azi(), formular.dataEnd || azi());
    const subtotal = zile * (Number(formular.tarifZi) || 0);
    const total = subtotal + (Number(formular.extra) || 0) - (Number(formular.discount) || 0);

    if (formular.zile !== zile || formular.subtotal !== subtotal || formular.total !== total) {
      setFormular((precedent) => (precedent ? { ...precedent, zile, subtotal, total } : precedent));
    }
  }, [formular]);

  // Verifica suprapunerile de rezervari pentru masina selectata.
  useEffect(() => {
    if (!formular?.masinaId || !formular.dataStart || !formular.dataEnd) {
      setConflict("");
      return;
    }

    let anulat = false;
    void (async () => {
      try {
        const rezultat = await verificaDisponibilitate(
          formular.masinaId!,
          formular.dataStart!,
          formular.dataEnd!,
          formular.id,
        );
        if (anulat) return;

        setConflict(
          rezultat.disponibil
            ? ""
            : `Masina este deja rezervata in aceasta perioada: ${rezultat.conflicte
                .map((c) => `#${c.id} (${formatData(c.dataStart)} - ${formatData(c.dataEnd)})`)
                .join(", ")}`,
        );
      } catch {
        if (!anulat) setConflict("");
      }
    })();

    return () => {
      anulat = true;
    };
  }, [formular?.masinaId, formular?.dataStart, formular?.dataEnd, formular?.id, verificaDisponibilitate]);

  function seteaza(camp: keyof Rezervare, valoare: unknown) {
    setFormular((precedent) => ({ ...precedent, [camp]: valoare }));
  }

  function alegeMasina(id: number) {
    const masina = masinaDupaId(id);
    setFormular((precedent) => ({
      ...precedent,
      masinaId: id,
      tarifZi: masina ? masina.tarifZi : precedent?.tarifZi || 0,
      garantie: masina ? masina.garantie : precedent?.garantie || 0,
      kmPlecare: masina ? masina.kmActual : precedent?.kmPlecare || 0,
    }));
  }

  async function salveaza(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    if (!formular) return;

    if (!formular.masinaId || !formular.clientId) {
      setEroare("Selecteaza o masina si un client.");
      return;
    }

    setSeSalveaza(true);
    setEroare("");

    try {
      if (formular.id) {
        await actualizeaza("Rezervari", formular.id, formular as Record<string, unknown>);
      } else {
        await creeaza("Rezervari", formular as Record<string, unknown>);
      }
      setFormular(null);
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Salvarea a esuat.");
    } finally {
      setSeSalveaza(false);
    }
  }

  /** Preia masina: marcheaza rezervarea activa si masina ca inchiriata. */
  async function preiaMasina(rezervare: Rezervare) {
    await actualizeaza("Rezervari", rezervare.id, { status: "activa" });
    await actualizeaza("Masini", rezervare.masinaId, { status: "inchiriata" });
  }

  /** Finalizeaza: elibereaza masina si ii actualizeaza kilometrajul. */
  async function finalizeaza(rezervare: Rezervare) {
    await actualizeaza("Rezervari", rezervare.id, { status: "finalizata" });
    const actualizareMasina: Record<string, unknown> = { status: "disponibila" };
    if (rezervare.kmSosire > 0) actualizareMasina.kmActual = rezervare.kmSosire;
    await actualizeaza("Masini", rezervare.masinaId, actualizareMasina);
  }

  const clientSelectat = formular?.clientId ? clientDupaId(formular.clientId) : undefined;
  const restDePlata = formular ? (Number(formular.total) || 0) - (Number(formular.achitat) || 0) : 0;

  return (
    <>
      <AntetPagina titlu="Rezervari" descriere={`${rezervari.length} rezervari inregistrate`}>
        <div className="flex rounded-lg border border-ink-200 bg-white p-0.5">
          {(["lista", "calendar"] as const).map((mod) => (
            <button
              key={mod}
              onClick={() => setVizualizare(mod)}
              className={`rounded-md px-3 py-1.5 text-sm capitalize transition-colors ${
                vizualizare === mod ? "bg-ink-900 font-medium text-white" : "text-ink-600 hover:bg-ink-50"
              }`}
            >
              {mod}
            </button>
          ))}
        </div>
        <button
          className="btn-primar"
          onClick={() => {
            setEroare("");
            setFormular(rezervareGoala());
          }}
        >
          Rezervare noua
        </button>
      </AntetPagina>

      {vizualizare === "calendar" ? (
        <Calendar />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <CautareInput valoare={cautare} onSchimbare={setCautare} placeholder="Cauta masina sau client..." />
            <select className="input w-auto" value={filtruStatus} onChange={(e) => setFiltruStatus(e.target.value)}>
              <option value="toate">Toate statusurile</option>
              {STATUS_REZERVARE.map((status) => (
                <option key={status.valoare} value={status.valoare}>
                  {status.eticheta}
                </option>
              ))}
            </select>
          </div>

          <div className="card overflow-hidden">
            {listaFiltrata.length === 0 ? (
              <StareGoala
                titlu={rezervari.length === 0 ? "Nicio rezervare" : "Niciun rezultat"}
                descriere={
                  masini.length === 0 || clienti.length === 0
                    ? "Adauga cel putin o masina si un client inainte de a crea o rezervare."
                    : "Creeaza o rezervare noua sau schimba filtrele."
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="tabel">
                  <thead>
                    <tr>
                      <th className="col-sm">#</th>
                      <th>Masina</th>
                      <th className="col-md">Client</th>
                      <th>Perioada</th>
                      <th className="col-lg text-right">Zile</th>
                      <th className="col-sm text-right">Total</th>
                      <th className="col-lg text-right">Rest</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {listaFiltrata.map((rezervare) => {
                      const rest = rezervare.total - rezervare.achitat;
                      return (
                        <tr key={rezervare.id}>
                          <td className="col-sm text-ink-400">{rezervare.id}</td>
                          <td className="font-medium">{numeMasina(masinaDupaId(rezervare.masinaId))}</td>
                          <td className="col-md">{numeClient(clientDupaId(rezervare.clientId))}</td>
                          <td className="whitespace-normal text-ink-500 sm:whitespace-nowrap">
                            {formatData(rezervare.dataStart)} - {formatData(rezervare.dataEnd)}
                          </td>
                          <td className="col-lg text-right tabular-nums">{rezervare.zile}</td>
                          <td className="col-sm whitespace-nowrap text-right font-medium tabular-nums">
                            {formatBani(rezervare.total, moneda)}
                          </td>
                          <td
                            className={`col-lg whitespace-nowrap text-right tabular-nums ${
                              rest > 0 ? "font-medium text-amber-600" : "text-ink-400"
                            }`}
                          >
                            {formatBani(rest, moneda)}
                          </td>
                          <td>
                            <Bulina culoare={CULORI_STATUS[rezervare.status]}>
                              {STATUS_REZERVARE.find((s) => s.valoare === rezervare.status)?.eticheta ||
                                rezervare.status}
                            </Bulina>
                          </td>
                          <td>
                            {/* Pe telefon butoanele stau unul sub altul, ca randul sa nu se lateasca. */}
                            <div className="flex flex-col items-stretch gap-1.5 sm:flex-row sm:justify-end">
                              {rezervare.status === "rezervata" ? (
                                <button className="btn-secundar" onClick={() => void preiaMasina(rezervare)}>
                                  Preda
                                </button>
                              ) : null}
                              {rezervare.status === "activa" ? (
                                <button className="btn-secundar" onClick={() => void finalizeaza(rezervare)}>
                                  Finalizeaza
                                </button>
                              ) : null}
                              <Link href={`/documente/${rezervare.id}`} className="btn-secundar">
                                Contract
                              </Link>
                              <button
                                className="btn-secundar"
                                onClick={() => {
                                  setEroare("");
                                  setFormular({ ...rezervare });
                                }}
                              >
                                Editeaza
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <Modal
        titlu={formular?.id ? `Editeaza rezervarea #${formular.id}` : "Rezervare noua"}
        deschis={formular !== null}
        onInchide={() => setFormular(null)}
        latime="max-w-4xl"
      >
        {formular ? (
          <form onSubmit={salveaza} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Camp eticheta="Masina">
                <select
                  className="input"
                  value={formular.masinaId || ""}
                  onChange={(e) => alegeMasina(Number(e.target.value))}
                  required
                >
                  <option value="">Selecteaza masina</option>
                  {masini
                    .filter((m) => m.activ !== false)
                    .map((masina) => (
                      <option key={masina.id} value={masina.id}>
                        {numeMasina(masina)} - {formatBani(masina.tarifZi, moneda)}/zi
                      </option>
                    ))}
                </select>
              </Camp>
              <Camp eticheta="Client">
                <select
                  className="input"
                  value={formular.clientId || ""}
                  onChange={(e) => seteaza("clientId", Number(e.target.value))}
                  required
                >
                  <option value="">Selecteaza clientul</option>
                  {clienti.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.nume} - {client.telefon}
                    </option>
                  ))}
                </select>
              </Camp>
            </div>

            {clientSelectat?.blacklist ? (
              <Alerta>Atentie: acest client este marcat pe lista neagra.</Alerta>
            ) : null}
            {conflict ? <Alerta>{conflict}</Alerta> : null}

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Perioada</p>
              <div className="grid gap-3 sm:grid-cols-4">
                <Camp eticheta="Data preluare">
                  <input
                    type="date"
                    className="input"
                    value={formular.dataStart || ""}
                    onChange={(e) => seteaza("dataStart", e.target.value)}
                    required
                  />
                </Camp>
                <Camp eticheta="Ora preluare">
                  <input
                    type="time"
                    className="input"
                    value={formular.oraStart || ""}
                    onChange={(e) => seteaza("oraStart", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Data returnare">
                  <input
                    type="date"
                    className="input"
                    value={formular.dataEnd || ""}
                    onChange={(e) => seteaza("dataEnd", e.target.value)}
                    required
                  />
                </Camp>
                <Camp eticheta="Ora returnare">
                  <input
                    type="time"
                    className="input"
                    value={formular.oraEnd || ""}
                    onChange={(e) => seteaza("oraEnd", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Loc predare" latime="sm:col-span-2">
                  <input
                    className="input"
                    value={formular.locPredare || ""}
                    onChange={(e) => seteaza("locPredare", e.target.value)}
                    placeholder="Ex: Aeroport Otopeni"
                  />
                </Camp>
                <Camp eticheta="Loc returnare" latime="sm:col-span-2">
                  <input
                    className="input"
                    value={formular.locReturnare || ""}
                    onChange={(e) => seteaza("locReturnare", e.target.value)}
                  />
                </Camp>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Calcul pret</p>
              <div className="grid gap-3 sm:grid-cols-4">
                <Camp eticheta={`Tarif zi (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.tarifZi ?? ""}
                    onChange={(e) => seteaza("tarifZi", Number(e.target.value))}
                  />
                </Camp>
                <Camp eticheta="Zile (calculat)">
                  <input className="input bg-ink-50" value={formular.zile ?? 0} readOnly />
                </Camp>
                <Camp eticheta={`Costuri extra (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.extra ?? ""}
                    onChange={(e) => seteaza("extra", Number(e.target.value))}
                  />
                </Camp>
                <Camp eticheta={`Discount (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.discount ?? ""}
                    onChange={(e) => seteaza("discount", Number(e.target.value))}
                  />
                </Camp>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <Camp eticheta={`Total (${moneda})`}>
                  <input className="input bg-ink-50 font-semibold" value={formular.total ?? 0} readOnly />
                </Camp>
                <Camp eticheta={`Achitat (${moneda})`}>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={formular.achitat ?? ""}
                    onChange={(e) => seteaza("achitat", Number(e.target.value))}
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
                <Camp eticheta="Metoda plata">
                  <select
                    className="input"
                    value={formular.metodaPlata || "numerar"}
                    onChange={(e) => seteaza("metodaPlata", e.target.value)}
                  >
                    <option value="numerar">Numerar</option>
                    <option value="card">Card</option>
                    <option value="transfer">Transfer bancar</option>
                    <option value="online">Online</option>
                  </select>
                </Camp>
              </div>

              <p className="mt-2 text-sm text-ink-500">
                Rest de plata:{" "}
                <span className={restDePlata > 0 ? "font-semibold text-amber-600" : "font-semibold text-emerald-600"}>
                  {formatBani(restDePlata, moneda)}
                </span>
              </p>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Predare si primire</p>
              <div className="grid gap-3 sm:grid-cols-4">
                <Camp eticheta="KM la plecare">
                  <input
                    type="number"
                    className="input"
                    value={formular.kmPlecare ?? ""}
                    onChange={(e) => seteaza("kmPlecare", Number(e.target.value))}
                  />
                </Camp>
                <Camp eticheta="KM la sosire">
                  <input
                    type="number"
                    className="input"
                    value={formular.kmSosire ?? ""}
                    onChange={(e) => seteaza("kmSosire", Number(e.target.value))}
                  />
                </Camp>
                <Camp eticheta="Combustibil plecare">
                  <select
                    className="input"
                    value={formular.combustibilPlecare || ""}
                    onChange={(e) => seteaza("combustibilPlecare", e.target.value)}
                  >
                    <option value="">-</option>
                    <option value="plin">Plin</option>
                    <option value="3/4">3/4</option>
                    <option value="1/2">1/2</option>
                    <option value="1/4">1/4</option>
                    <option value="rezerva">Rezerva</option>
                  </select>
                </Camp>
                <Camp eticheta="Combustibil sosire">
                  <select
                    className="input"
                    value={formular.combustibilSosire || ""}
                    onChange={(e) => seteaza("combustibilSosire", e.target.value)}
                  >
                    <option value="">-</option>
                    <option value="plin">Plin</option>
                    <option value="3/4">3/4</option>
                    <option value="1/2">1/2</option>
                    <option value="1/4">1/4</option>
                    <option value="rezerva">Rezerva</option>
                  </select>
                </Camp>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Camp eticheta="Sofer suplimentar">
                  <input
                    className="input"
                    value={formular.soferSuplimentar || ""}
                    onChange={(e) => seteaza("soferSuplimentar", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Status">
                  <select
                    className="input"
                    value={formular.status || "rezervata"}
                    onChange={(e) => seteaza("status", e.target.value)}
                  >
                    {STATUS_REZERVARE.map((status) => (
                      <option key={status.valoare} value={status.valoare}>
                        {status.eticheta}
                      </option>
                    ))}
                  </select>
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
                  checked={formular.garantieReturnata === true}
                  onChange={(e) => seteaza("garantieReturnata", e.target.checked)}
                />
                Garantia a fost returnata clientului
              </label>
            </div>

            {eroare ? <p className="text-sm text-red-600">{eroare}</p> : null}

            <div className="flex items-center justify-between border-t border-ink-200 pt-4">
              {formular.id ? (
                <ButonStergere
                  onConfirma={async () => {
                    await sterge("Rezervari", formular.id!);
                    setFormular(null);
                  }}
                  eticheta="Sterge rezervarea"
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
