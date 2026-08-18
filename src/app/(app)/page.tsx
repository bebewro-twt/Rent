"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AntetPagina, Bulina, CardStatistica, StareGoala } from "@/components/ui";
import { useDate } from "@/lib/store";
import { azi, formatBani, formatData, numeClient, numeMasina, primaZiALunii } from "@/lib/utils";

const CULORI_SEVERITATE: Record<string, string> = {
  expirat: "rosu",
  urgent: "galben",
  atentie: "albastru",
};

export default function PaginaPanou() {
  const { masini, clienti, rezervari, cheltuieli, amenzi, alerte, setari, masinaDupaId, clientDupaId } = useDate();
  const moneda = setari.moneda || "RON";
  const ziuaCurenta = azi();
  const inceputLuna = primaZiALunii();

  const statistici = useMemo(() => {
    const masiniActive = masini.filter((m) => m.activ !== false);
    const rezervariLuna = rezervari.filter((r) => r.status !== "anulata" && r.dataStart >= inceputLuna);
    const cheltuieliLuna = cheltuieli.filter((c) => c.data >= inceputLuna);

    const venitLuna = rezervariLuna.reduce((suma, r) => suma + r.total, 0);
    const costLuna = cheltuieliLuna.reduce((suma, c) => suma + c.suma, 0);
    const restante = rezervari
      .filter((r) => r.status !== "anulata")
      .reduce((suma, r) => suma + Math.max(0, r.total - r.achitat), 0);

    const amenziDeschise = amenzi.filter((a) => !["platita", "recuperata", "anulata"].includes(a.status));

    return {
      masiniActive: masiniActive.length,
      disponibile: masiniActive.filter((m) => m.status === "disponibila").length,
      inchiriate: rezervari.filter((r) => r.status === "activa").length,
      venitLuna,
      costLuna,
      profitLuna: venitLuna - costLuna,
      restante,
      amenziDeschise: amenziDeschise.length,
      sumaAmenzi: amenziDeschise.reduce((suma, a) => suma + a.suma, 0),
    };
  }, [masini, rezervari, cheltuieli, amenzi, inceputLuna]);

  const predariAzi = rezervari.filter((r) => r.dataStart === ziuaCurenta && r.status === "rezervata");
  const returnariAzi = rezervari.filter((r) => r.dataEnd === ziuaCurenta && r.status === "activa");
  const rezervariRecente = [...rezervari].sort((a, b) => b.id - a.id).slice(0, 6);

  return (
    <>
      <AntetPagina titlu="Panou de control" descriere={`Situatia la ${formatData(ziuaCurenta)}`}>
        <Link href="/rezervari" className="btn-primar">
          Rezervare noua
        </Link>
      </AntetPagina>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CardStatistica
          eticheta="Flota"
          valoare={String(statistici.masiniActive)}
          detaliu={`${statistici.disponibile} disponibile, ${statistici.inchiriate} pe drum`}
        />
        <CardStatistica
          eticheta="Venit luna curenta"
          valoare={formatBani(statistici.venitLuna, moneda)}
          detaliu={`Cheltuieli: ${formatBani(statistici.costLuna, moneda)}`}
        />
        <CardStatistica
          eticheta="Profit luna curenta"
          valoare={formatBani(statistici.profitLuna, moneda)}
          accent={statistici.profitLuna >= 0 ? "text-emerald-600" : "text-red-600"}
        />
        <CardStatistica
          eticheta="De incasat"
          valoare={formatBani(statistici.restante, moneda)}
          detaliu={`${statistici.amenziDeschise} amenzi deschise (${formatBani(statistici.sumaAmenzi, moneda)})`}
          accent={statistici.restante > 0 ? "text-amber-600" : "text-ink-900"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <header className="border-b border-ink-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold">Alerte si scadente</h2>
          </header>

          {alerte.length === 0 ? (
            <StareGoala titlu="Nicio alerta" descriere="Toate documentele si termenele sunt in regula." />
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <table className="tabel">
                <tbody>
                  {alerte.map((alerta, index) => (
                    <tr key={`${alerta.tip}-${alerta.masinaId}-${alerta.categorie}-${index}`}>
                      <td className="sm:w-24">
                        <Bulina culoare={CULORI_SEVERITATE[alerta.severitate]}>{alerta.categorie}</Bulina>
                      </td>
                      <td>{alerta.titlu}</td>
                      {/* Pe telefon data exacta e redundanta: "in X zile" spune deja cat e de urgent. */}
                      <td className="col-sm w-28 whitespace-nowrap text-ink-500">{formatData(alerta.data)}</td>
                      <td className="whitespace-nowrap text-right font-medium sm:w-36">
                        {alerta.zileRamase < 0 ? (
                          <span className="text-red-600">Expirat de {Math.abs(alerta.zileRamase)} zile</span>
                        ) : alerta.zileRamase === 0 ? (
                          <span className="text-red-600">Expira azi</span>
                        ) : (
                          <span className={alerta.zileRamase <= 7 ? "text-amber-600" : "text-ink-500"}>
                            in {alerta.zileRamase} zile
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <header className="border-b border-ink-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold">Agenda de azi</h2>
          </header>

          <div className="divide-y divide-ink-100">
            <div className="p-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">
                Predari ({predariAzi.length})
              </p>
              {predariAzi.length === 0 ? (
                <p className="text-sm text-ink-400">Nicio predare programata.</p>
              ) : (
                predariAzi.map((rezervare) => (
                  <div key={rezervare.id} className="mb-2 text-sm">
                    <p className="font-medium">{numeMasina(masinaDupaId(rezervare.masinaId))}</p>
                    <p className="text-ink-500">
                      {numeClient(clientDupaId(rezervare.clientId))}
                      {rezervare.oraStart ? ` la ${rezervare.oraStart}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="p-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">
                Returnari ({returnariAzi.length})
              </p>
              {returnariAzi.length === 0 ? (
                <p className="text-sm text-ink-400">Nicio returnare programata.</p>
              ) : (
                returnariAzi.map((rezervare) => (
                  <div key={rezervare.id} className="mb-2 text-sm">
                    <p className="font-medium">{numeMasina(masinaDupaId(rezervare.masinaId))}</p>
                    <p className="text-ink-500">
                      {numeClient(clientDupaId(rezervare.clientId))}
                      {rezervare.oraEnd ? ` la ${rezervare.oraEnd}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>

      <section className="card mt-6">
        <header className="flex items-center justify-between border-b border-ink-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold">Rezervari recente</h2>
          <Link href="/rezervari" className="text-sm text-ink-500 hover:text-ink-900">
            Vezi toate
          </Link>
        </header>

        {rezervari.length === 0 ? (
          <StareGoala
            titlu="Nicio rezervare inregistrata"
            descriere="Adauga prima masina si primul client, apoi creeaza o rezervare."
            actiune={
              <Link href="/masini" className="btn-primar">
                Adauga o masina
              </Link>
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
                  <th className="col-sm text-right">Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rezervariRecente.map((rezervare) => (
                  <tr key={rezervare.id}>
                    <td className="col-sm text-ink-400">{rezervare.id}</td>
                    <td className="font-medium">{numeMasina(masinaDupaId(rezervare.masinaId))}</td>
                    <td className="col-md">{numeClient(clientDupaId(rezervare.clientId))}</td>
                    <td className="whitespace-nowrap text-ink-500">
                      {formatData(rezervare.dataStart)} - {formatData(rezervare.dataEnd)}
                    </td>
                    <td className="col-sm whitespace-nowrap text-right font-medium tabular-nums">
                      {formatBani(rezervare.total, moneda)}
                    </td>
                    <td>
                      <Bulina
                        culoare={
                          rezervare.status === "activa"
                            ? "verde"
                            : rezervare.status === "rezervata"
                              ? "albastru"
                              : rezervare.status === "anulata"
                                ? "rosu"
                                : "gri"
                        }
                      >
                        {rezervare.status}
                      </Bulina>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {clienti.length === 0 && masini.length === 0 ? (
        <p className="mt-6 text-center text-sm text-ink-400">
          Pentru a incepe, adauga masinile din flota in sectiunea Flota.
        </p>
      ) : null}
    </>
  );
}
