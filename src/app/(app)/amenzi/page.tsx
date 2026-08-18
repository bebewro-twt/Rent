"use client";

import { useEffect, useMemo, useState } from "react";
import { Alerta, AntetPagina, Bulina, ButonStergere, Camp, CardStatistica, CautareInput, Modal, StareGoala } from "@/components/ui";
import { useDate } from "@/lib/store";
import { STATUS_AMENDA, type Amenda } from "@/lib/types";
import { azi, diferentaZile, formatBani, formatData, numeClient, numeMasina, seSuprapun } from "@/lib/utils";

const CULORI_STATUS: Record<string, string> = {
  noua: "rosu",
  notificat: "galben",
  platita: "albastru",
  recuperata: "verde",
  contestata: "mov",
  anulata: "gri",
};

function amendaGoala(): Partial<Amenda> {
  return {
    masinaId: 0,
    rezervareId: 0,
    clientId: 0,
    dataAmenda: azi(),
    locatie: "",
    nrProcesVerbal: "",
    motiv: "",
    suma: 0,
    sumaRedusa: 0,
    termenPlata: "",
    status: "noua",
    sumaRecuperata: 0,
    observatii: "",
  };
}

export default function PaginaAmenzi() {
  const { amenzi, masini, clienti, rezervari, setari, creeaza, actualizeaza, sterge, masinaDupaId, clientDupaId } =
    useDate();
  const moneda = setari.moneda || "RON";

  const [cautare, setCautare] = useState("");
  const [filtruStatus, setFiltruStatus] = useState("toate");
  const [formular, setFormular] = useState<Partial<Amenda> | null>(null);
  const [seSalveaza, setSeSalveaza] = useState(false);
  const [eroare, setEroare] = useState("");

  /** Identifica automat cine avea masina la data amenzii. */
  const rezervarePotrivita = useMemo(() => {
    if (!formular?.masinaId || !formular.dataAmenda) return undefined;
    return rezervari.find(
      (r) =>
        r.masinaId === Number(formular.masinaId) &&
        r.status !== "anulata" &&
        seSuprapun(formular.dataAmenda!, formular.dataAmenda!, r.dataStart, r.dataEnd),
    );
  }, [formular?.masinaId, formular?.dataAmenda, rezervari]);

  useEffect(() => {
    if (!formular || !rezervarePotrivita) return;
    if (formular.rezervareId === rezervarePotrivita.id) return;

    setFormular((precedent) =>
      precedent
        ? { ...precedent, rezervareId: rezervarePotrivita.id, clientId: rezervarePotrivita.clientId }
        : precedent,
    );
  }, [rezervarePotrivita, formular]);

  const listaFiltrata = useMemo(() => {
    const termen = cautare.trim().toLowerCase();
    return [...amenzi]
      .sort((a, b) => (a.dataAmenda < b.dataAmenda ? 1 : -1))
      .filter((amenda) => {
        if (filtruStatus !== "toate" && amenda.status !== filtruStatus) return false;
        if (!termen) return true;

        const masina = masinaDupaId(amenda.masinaId);
        const client = clientDupaId(amenda.clientId);
        return `${amenda.nrProcesVerbal} ${amenda.motiv} ${amenda.locatie} ${numeMasina(masina)} ${numeClient(client)}`
          .toLowerCase()
          .includes(termen);
      });
  }, [amenzi, cautare, filtruStatus, masinaDupaId, clientDupaId]);

  const rezumat = useMemo(() => {
    const deschise = amenzi.filter((a) => !["platita", "recuperata", "anulata"].includes(a.status));
    const totalDeschise = deschise.reduce((suma, a) => suma + a.suma, 0);
    const recuperat = amenzi.reduce((suma, a) => suma + a.sumaRecuperata, 0);
    const nerecuperat = amenzi
      .filter((a) => a.status !== "anulata")
      .reduce((suma, a) => suma + Math.max(0, a.suma - a.sumaRecuperata), 0);

    return { numarDeschise: deschise.length, totalDeschise, recuperat, nerecuperat };
  }, [amenzi]);

  async function salveaza(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    if (!formular) return;

    setSeSalveaza(true);
    setEroare("");

    try {
      if (formular.id) {
        await actualizeaza("Amenzi", formular.id, formular as Record<string, unknown>);
      } else {
        await creeaza("Amenzi", formular as Record<string, unknown>);
      }
      setFormular(null);
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Salvarea a esuat.");
    } finally {
      setSeSalveaza(false);
    }
  }

  function seteaza(camp: keyof Amenda, valoare: unknown) {
    setFormular((precedent) => ({ ...precedent, [camp]: valoare }));
  }

  return (
    <>
      <AntetPagina titlu="Amenzi" descriere="Contraventii primite si recuperarea lor de la clienti">
        <CautareInput valoare={cautare} onSchimbare={setCautare} placeholder="Cauta proces verbal, motiv..." />
        <select className="input w-auto" value={filtruStatus} onChange={(e) => setFiltruStatus(e.target.value)}>
          <option value="toate">Toate statusurile</option>
          {STATUS_AMENDA.map((status) => (
            <option key={status.valoare} value={status.valoare}>
              {status.eticheta}
            </option>
          ))}
        </select>
        <button className="btn-primar" onClick={() => setFormular(amendaGoala())}>
          Adauga amenda
        </button>
      </AntetPagina>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CardStatistica eticheta="Amenzi deschise" valoare={String(rezumat.numarDeschise)} />
        <CardStatistica
          eticheta="Valoare deschise"
          valoare={formatBani(rezumat.totalDeschise, moneda)}
          accent="text-red-600"
        />
        <CardStatistica
          eticheta="Recuperat de la clienti"
          valoare={formatBani(rezumat.recuperat, moneda)}
          accent="text-emerald-600"
        />
        <CardStatistica
          eticheta="Nerecuperat"
          valoare={formatBani(rezumat.nerecuperat, moneda)}
          accent={rezumat.nerecuperat > 0 ? "text-amber-600" : "text-ink-900"}
        />
      </div>

      <div className="card overflow-hidden">
        {listaFiltrata.length === 0 ? (
          <StareGoala
            titlu={amenzi.length === 0 ? "Nicio amenda inregistrata" : "Niciun rezultat"}
            descriere="Cand adaugi o amenda, aplicatia identifica automat clientul care avea masina la acea data."
            actiune={
              amenzi.length === 0 ? (
                <button className="btn-primar" onClick={() => setFormular(amendaGoala())}>
                  Adauga amenda
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabel">
              <thead>
                <tr>
                  <th className="col-sm">Data</th>
                  <th className="col-md">Proces verbal</th>
                  <th>Masina</th>
                  <th className="col-md">Client responsabil</th>
                  <th className="col-lg">Motiv</th>
                  <th className="text-right">Suma</th>
                  <th className="col-lg text-right">Recuperat</th>
                  <th className="col-lg">Termen</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {listaFiltrata.map((amenda) => {
                  const zileTermen = amenda.termenPlata ? diferentaZile(azi(), amenda.termenPlata) : null;
                  const deschisa = !["platita", "recuperata", "anulata"].includes(amenda.status);

                  return (
                    <tr key={amenda.id}>
                      <td className="col-sm whitespace-nowrap text-ink-500">{formatData(amenda.dataAmenda)}</td>
                      <td className="col-md font-mono text-xs">{amenda.nrProcesVerbal || "-"}</td>
                      <td className="font-medium">{numeMasina(masinaDupaId(amenda.masinaId))}</td>
                      <td className="col-md">
                        {amenda.clientId ? (
                          <>
                            {numeClient(clientDupaId(amenda.clientId))}
                            {amenda.rezervareId ? (
                              <p className="text-xs text-ink-400">rezervarea #{amenda.rezervareId}</p>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-ink-300">Neatribuita</span>
                        )}
                      </td>
                      <td className="col-lg max-w-xs truncate text-ink-600">{amenda.motiv}</td>
                      <td className="whitespace-nowrap text-right font-medium tabular-nums">
                        {formatBani(amenda.suma, moneda)}
                      </td>
                      <td className="col-lg whitespace-nowrap text-right tabular-nums text-emerald-600">
                        {amenda.sumaRecuperata > 0 ? formatBani(amenda.sumaRecuperata, moneda) : "-"}
                      </td>
                      <td className="col-lg whitespace-nowrap">
                        {amenda.termenPlata ? (
                          <span
                            className={
                              deschisa && zileTermen !== null && zileTermen < 0
                                ? "font-medium text-red-600"
                                : deschisa && zileTermen !== null && zileTermen <= 7
                                  ? "font-medium text-amber-600"
                                  : "text-ink-500"
                            }
                          >
                            {formatData(amenda.termenPlata)}
                          </span>
                        ) : (
                          <span className="text-ink-300">-</span>
                        )}
                      </td>
                      <td>
                        <Bulina culoare={CULORI_STATUS[amenda.status]}>
                          {STATUS_AMENDA.find((s) => s.valoare === amenda.status)?.eticheta || amenda.status}
                        </Bulina>
                      </td>
                      <td className="text-right">
                        <button className="btn-secundar" onClick={() => setFormular({ ...amenda })}>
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
        titlu={formular?.id ? "Editeaza amenda" : "Adauga amenda"}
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
                  required
                >
                  <option value="">Selecteaza masina</option>
                  {masini.map((masina) => (
                    <option key={masina.id} value={masina.id}>
                      {numeMasina(masina)}
                    </option>
                  ))}
                </select>
              </Camp>
              <Camp eticheta="Data contraventiei">
                <input
                  type="date"
                  className="input"
                  value={formular.dataAmenda || ""}
                  onChange={(e) => seteaza("dataAmenda", e.target.value)}
                  required
                />
              </Camp>
            </div>

            {rezervarePotrivita ? (
              <Alerta tip="succes">
                La aceasta data masina era inchiriata de{" "}
                <b>{numeClient(clientDupaId(rezervarePotrivita.clientId))}</b> (rezervarea #{rezervarePotrivita.id}).
                Clientul a fost atribuit automat.
              </Alerta>
            ) : formular.masinaId && formular.dataAmenda ? (
              <Alerta tip="info">
                Nu exista nicio rezervare pentru aceasta masina la data respectiva. Poti atribui manual un client mai
                jos.
              </Alerta>
            ) : null}

            <Camp eticheta="Client responsabil">
              <select
                className="input"
                value={formular.clientId || ""}
                onChange={(e) => seteaza("clientId", Number(e.target.value))}
              >
                <option value="">Neatribuita (ramane in sarcina firmei)</option>
                {clienti.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.nume}
                  </option>
                ))}
              </select>
            </Camp>

            <div className="grid gap-3 sm:grid-cols-2">
              <Camp eticheta="Numar proces verbal">
                <input
                  className="input"
                  value={formular.nrProcesVerbal || ""}
                  onChange={(e) => seteaza("nrProcesVerbal", e.target.value)}
                />
              </Camp>
              <Camp eticheta="Locatie">
                <input
                  className="input"
                  value={formular.locatie || ""}
                  onChange={(e) => seteaza("locatie", e.target.value)}
                  placeholder="Ex: DN1 km 42"
                />
              </Camp>
            </div>

            <Camp eticheta="Motiv">
              <input
                className="input"
                value={formular.motiv || ""}
                onChange={(e) => seteaza("motiv", e.target.value)}
                placeholder="Ex: Depasire viteza legala cu 25 km/h"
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
              <Camp eticheta={`Suma redusa (${moneda})`}>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  value={formular.sumaRedusa ?? ""}
                  onChange={(e) => seteaza("sumaRedusa", Number(e.target.value))}
                />
              </Camp>
              <Camp eticheta="Termen plata">
                <input
                  type="date"
                  className="input"
                  value={formular.termenPlata || ""}
                  onChange={(e) => seteaza("termenPlata", e.target.value)}
                />
              </Camp>
              <Camp eticheta={`Recuperat (${moneda})`}>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  value={formular.sumaRecuperata ?? ""}
                  onChange={(e) => seteaza("sumaRecuperata", Number(e.target.value))}
                />
              </Camp>
            </div>

            <Camp eticheta="Status">
              <select
                className="input"
                value={formular.status || "noua"}
                onChange={(e) => seteaza("status", e.target.value)}
              >
                {STATUS_AMENDA.map((status) => (
                  <option key={status.valoare} value={status.valoare}>
                    {status.eticheta}
                  </option>
                ))}
              </select>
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
                    await sterge("Amenzi", formular.id!);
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
