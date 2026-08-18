"use client";

import { useMemo, useState } from "react";
import { AntetPagina, Bulina, ButonStergere, Camp, CautareInput, Modal, StareGoala } from "@/components/ui";
import { useDate } from "@/lib/store";
import type { Client } from "@/lib/types";
import { azi, diferentaZile, formatBani, formatData } from "@/lib/utils";

const CLIENT_GOL: Partial<Client> = {
  nume: "",
  telefon: "",
  email: "",
  cnp: "",
  serieCI: "",
  nrCI: "",
  permisNr: "",
  permisCategorii: "B",
  permisExpira: "",
  adresa: "",
  oras: "",
  judet: "",
  tara: "Romania",
  companie: "",
  cui: "",
  blacklist: false,
  observatii: "",
};

export default function PaginaClienti() {
  const { clienti, rezervari, setari, creeaza, actualizeaza, sterge } = useDate();
  const moneda = setari.moneda || "RON";

  const [cautare, setCautare] = useState("");
  const [formular, setFormular] = useState<Partial<Client> | null>(null);
  const [seSalveaza, setSeSalveaza] = useState(false);
  const [eroare, setEroare] = useState("");

  const statistici = useMemo(() => {
    const peClient = new Map<number, { numar: number; valoare: number }>();
    for (const rezervare of rezervari) {
      if (rezervare.status === "anulata") continue;
      const existent = peClient.get(rezervare.clientId) || { numar: 0, valoare: 0 };
      peClient.set(rezervare.clientId, {
        numar: existent.numar + 1,
        valoare: existent.valoare + rezervare.total,
      });
    }
    return peClient;
  }, [rezervari]);

  const listaFiltrata = useMemo(() => {
    const termen = cautare.trim().toLowerCase();
    if (!termen) return clienti;
    return clienti.filter((client) =>
      `${client.nume} ${client.telefon} ${client.email} ${client.cnp} ${client.companie}`.toLowerCase().includes(termen),
    );
  }, [clienti, cautare]);

  async function salveaza(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    if (!formular) return;

    setSeSalveaza(true);
    setEroare("");

    try {
      if (formular.id) {
        await actualizeaza("Clienti", formular.id, formular as Record<string, unknown>);
      } else {
        await creeaza("Clienti", formular as Record<string, unknown>);
      }
      setFormular(null);
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Salvarea a esuat.");
    } finally {
      setSeSalveaza(false);
    }
  }

  function seteaza(camp: keyof Client, valoare: unknown) {
    setFormular((precedent) => ({ ...precedent, [camp]: valoare }));
  }

  return (
    <>
      <AntetPagina titlu="Clienti" descriere={`${clienti.length} clienti in baza de date`}>
        <CautareInput valoare={cautare} onSchimbare={setCautare} placeholder="Cauta nume, telefon, CNP..." />
        <button className="btn-primar" onClick={() => setFormular({ ...CLIENT_GOL })}>
          Adauga client
        </button>
      </AntetPagina>

      <div className="card overflow-hidden">
        {listaFiltrata.length === 0 ? (
          <StareGoala
            titlu={clienti.length === 0 ? "Niciun client inregistrat" : "Niciun rezultat"}
            descriere={
              clienti.length === 0
                ? "Clientii adaugati aici pot fi selectati rapid la crearea unei rezervari."
                : "Incearca alt termen de cautare."
            }
            actiune={
              clienti.length === 0 ? (
                <button className="btn-primar" onClick={() => setFormular({ ...CLIENT_GOL })}>
                  Adauga client
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabel">
              <thead>
                <tr>
                  <th>Nume</th>
                  <th>Contact</th>
                  <th className="col-lg">Act identitate</th>
                  <th className="col-md">Permis</th>
                  <th className="col-lg text-right">Inchirieri</th>
                  <th className="col-sm text-right">Valoare</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {listaFiltrata.map((client) => {
                  const statistica = statistici.get(client.id);
                  const zilePermis = client.permisExpira ? diferentaZile(azi(), client.permisExpira) : null;

                  return (
                    <tr key={client.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{client.nume}</p>
                          {client.blacklist ? <Bulina culoare="rosu">Blacklist</Bulina> : null}
                        </div>
                        {client.companie ? <p className="text-xs text-ink-500">{client.companie}</p> : null}
                      </td>
                      <td className="text-ink-600">
                        <p>{client.telefon}</p>
                        <p className="text-xs text-ink-500">{client.email}</p>
                      </td>
                      <td className="col-lg whitespace-nowrap text-ink-500">
                        {client.serieCI || client.nrCI ? `${client.serieCI} ${client.nrCI}` : "-"}
                      </td>
                      <td className="col-md whitespace-nowrap">
                        {client.permisNr ? (
                          <>
                            <span className="text-ink-600">{client.permisNr}</span>
                            {zilePermis !== null ? (
                              <p className={`text-xs ${zilePermis < 0 ? "text-red-600" : "text-ink-500"}`}>
                                {zilePermis < 0 ? "Expirat " : "Expira "}
                                {formatData(client.permisExpira)}
                              </p>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-ink-300">-</span>
                        )}
                      </td>
                      <td className="col-lg text-right tabular-nums">{statistica?.numar || 0}</td>
                      <td className="col-sm whitespace-nowrap text-right font-medium tabular-nums">
                        {formatBani(statistica?.valoare || 0, moneda)}
                      </td>
                      <td className="text-right">
                        <button className="btn-secundar" onClick={() => setFormular({ ...client })}>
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
        titlu={formular?.id ? "Editeaza client" : "Adauga client"}
        deschis={formular !== null}
        onInchide={() => setFormular(null)}
      >
        {formular ? (
          <form onSubmit={salveaza} className="space-y-5">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Date personale</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Camp eticheta="Nume complet">
                  <input
                    className="input"
                    value={formular.nume || ""}
                    onChange={(e) => seteaza("nume", e.target.value)}
                    required
                  />
                </Camp>
                <Camp eticheta="Telefon">
                  <input
                    className="input"
                    value={formular.telefon || ""}
                    onChange={(e) => seteaza("telefon", e.target.value)}
                    required
                  />
                </Camp>
                <Camp eticheta="Email">
                  <input
                    type="email"
                    className="input"
                    value={formular.email || ""}
                    onChange={(e) => seteaza("email", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="CNP">
                  <input
                    className="input"
                    value={formular.cnp || ""}
                    onChange={(e) => seteaza("cnp", e.target.value)}
                  />
                </Camp>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Acte</p>
              <div className="grid gap-3 sm:grid-cols-4">
                <Camp eticheta="Serie CI">
                  <input
                    className="input uppercase"
                    value={formular.serieCI || ""}
                    onChange={(e) => seteaza("serieCI", e.target.value.toUpperCase())}
                  />
                </Camp>
                <Camp eticheta="Numar CI">
                  <input
                    className="input"
                    value={formular.nrCI || ""}
                    onChange={(e) => seteaza("nrCI", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Numar permis">
                  <input
                    className="input"
                    value={formular.permisNr || ""}
                    onChange={(e) => seteaza("permisNr", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Categorii permis">
                  <input
                    className="input uppercase"
                    value={formular.permisCategorii || ""}
                    onChange={(e) => seteaza("permisCategorii", e.target.value.toUpperCase())}
                  />
                </Camp>
                <Camp eticheta="Permis expira la">
                  <input
                    type="date"
                    className="input"
                    value={formular.permisExpira || ""}
                    onChange={(e) => seteaza("permisExpira", e.target.value)}
                  />
                </Camp>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Adresa</p>
              <div className="grid gap-3 sm:grid-cols-4">
                <Camp eticheta="Adresa" latime="sm:col-span-2">
                  <input
                    className="input"
                    value={formular.adresa || ""}
                    onChange={(e) => seteaza("adresa", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Oras">
                  <input
                    className="input"
                    value={formular.oras || ""}
                    onChange={(e) => seteaza("oras", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="Judet">
                  <input
                    className="input"
                    value={formular.judet || ""}
                    onChange={(e) => seteaza("judet", e.target.value)}
                  />
                </Camp>
              </div>
            </div>

            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">
                Firma (optional, pentru clienti persoana juridica)
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Camp eticheta="Denumire firma">
                  <input
                    className="input"
                    value={formular.companie || ""}
                    onChange={(e) => seteaza("companie", e.target.value)}
                  />
                </Camp>
                <Camp eticheta="CUI">
                  <input
                    className="input"
                    value={formular.cui || ""}
                    onChange={(e) => seteaza("cui", e.target.value)}
                  />
                </Camp>
              </div>
            </div>

            <Camp eticheta="Observatii">
              <textarea
                className="input min-h-20"
                value={formular.observatii || ""}
                onChange={(e) => seteaza("observatii", e.target.value)}
              />
            </Camp>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-ink-300"
                checked={formular.blacklist === true}
                onChange={(e) => seteaza("blacklist", e.target.checked)}
              />
              Client pe lista neagra (se va afisa un avertisment la rezervare)
            </label>

            {eroare ? <p className="text-sm text-red-600">{eroare}</p> : null}

            <div className="flex items-center justify-between border-t border-ink-200 pt-4">
              {formular.id ? (
                <ButonStergere
                  onConfirma={async () => {
                    await sterge("Clienti", formular.id!);
                    setFormular(null);
                  }}
                  eticheta="Sterge client"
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
