"use client";

import { useMemo, useState } from "react";
import { AntetPagina, Camp, CardStatistica, StareGoala } from "@/components/ui";
import { useDate } from "@/lib/store";
import { azi, calculeazaRaport, formatBani, numeMasina, primaZiAAnului, primaZiALunii } from "@/lib/utils";

export default function PaginaRapoarte() {
  const { masini, rezervari, cheltuieli, amenzi, setari } = useDate();
  const moneda = setari.moneda || "RON";

  const [deLa, setDeLa] = useState(primaZiALunii());
  const [panaLa, setPanaLa] = useState(azi());

  const raport = useMemo(
    () => calculeazaRaport(masini, rezervari, cheltuieli, amenzi, deLa, panaLa).sort((a, b) => b.profit - a.profit),
    [masini, rezervari, cheltuieli, amenzi, deLa, panaLa],
  );

  const total = useMemo(
    () =>
      raport.reduce(
        (acumulat, linie) => ({
          venit: acumulat.venit + linie.venit,
          incasat: acumulat.incasat + linie.incasat,
          cheltuieli: acumulat.cheltuieli + linie.cheltuieli,
          amenzi: acumulat.amenzi + linie.amenziNerecuperate,
          profit: acumulat.profit + linie.profit,
          zile: acumulat.zile + linie.zileInchiriate,
          rezervari: acumulat.rezervari + linie.numarRezervari,
        }),
        { venit: 0, incasat: 0, cheltuieli: 0, amenzi: 0, profit: 0, zile: 0, rezervari: 0 },
      ),
    [raport],
  );

  const peCategorie = useMemo(() => {
    const grupat = new Map<string, number>();
    for (const cheltuiala of cheltuieli) {
      if (cheltuiala.data < deLa || cheltuiala.data > panaLa) continue;
      grupat.set(cheltuiala.categorie, (grupat.get(cheltuiala.categorie) || 0) + cheltuiala.suma);
    }
    return [...grupat.entries()].sort((a, b) => b[1] - a[1]);
  }, [cheltuieli, deLa, panaLa]);

  const maximCategorie = peCategorie.length ? peCategorie[0][1] : 1;
  const maximProfit = Math.max(...raport.map((linie) => Math.abs(linie.profit)), 1);

  // gradul de utilizare se raporteaza la intervalul selectat, deci "tot istoricul"
  // trebuie sa porneasca de la prima inregistrare reala, nu de la o data fixa
  const ceaMaiVecheData = useMemo(() => {
    const date = [
      ...rezervari.map((r) => r.dataStart),
      ...cheltuieli.map((c) => c.data),
      ...amenzi.map((a) => a.dataAmenda),
    ].filter(Boolean);
    return date.length ? date.reduce((minim, data) => (data < minim ? data : minim)) : primaZiAAnului();
  }, [rezervari, cheltuieli, amenzi]);

  function seteazaInterval(tip: "luna" | "an" | "tot") {
    if (tip === "luna") setDeLa(primaZiALunii());
    if (tip === "an") setDeLa(primaZiAAnului());
    if (tip === "tot") setDeLa(ceaMaiVecheData);
    setPanaLa(azi());
  }

  return (
    <>
      <AntetPagina titlu="Rapoarte" descriere="Venituri, cheltuieli si profitabilitate pe masina">
        <button className="btn-secundar" onClick={() => seteazaInterval("luna")}>
          Luna curenta
        </button>
        <button className="btn-secundar" onClick={() => seteazaInterval("an")}>
          Anul curent
        </button>
        <button className="btn-secundar" onClick={() => seteazaInterval("tot")}>
          Tot istoricul
        </button>
        <button className="btn-secundar" onClick={() => window.print()}>
          Printeaza
        </button>
      </AntetPagina>

      <div className="fara-print mb-4 flex flex-wrap gap-3">
        <Camp eticheta="De la">
          <input type="date" className="input w-auto" value={deLa} onChange={(e) => setDeLa(e.target.value)} />
        </Camp>
        <Camp eticheta="Pana la">
          <input type="date" className="input w-auto" value={panaLa} onChange={(e) => setPanaLa(e.target.value)} />
        </Camp>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <CardStatistica
          eticheta="Venit total"
          valoare={formatBani(total.venit, moneda)}
          detaliu={`Incasat: ${formatBani(total.incasat, moneda)}`}
        />
        <CardStatistica eticheta="Cheltuieli" valoare={formatBani(total.cheltuieli, moneda)} accent="text-red-600" />
        <CardStatistica
          eticheta="Amenzi nerecuperate"
          valoare={formatBani(total.amenzi, moneda)}
          accent={total.amenzi > 0 ? "text-amber-600" : "text-ink-900"}
        />
        <CardStatistica
          eticheta="Profit"
          valoare={formatBani(total.profit, moneda)}
          accent={total.profit >= 0 ? "text-emerald-600" : "text-red-600"}
          detaliu={total.venit > 0 ? `Marja ${Math.round((total.profit / total.venit) * 100)}%` : undefined}
        />
        <CardStatistica
          eticheta="Activitate"
          valoare={`${total.rezervari} inchirieri`}
          detaliu={`${total.zile} zile inchiriate`}
        />
      </div>

      <section className="card mt-6 overflow-hidden">
        <header className="border-b border-ink-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold">Profitabilitate pe masina</h2>
        </header>

        {raport.length === 0 ? (
          <StareGoala titlu="Nicio masina" descriere="Adauga masini in flota pentru a genera rapoarte." />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabel">
              <thead>
                <tr>
                  <th>Masina</th>
                  <th className="col-lg text-right">Inchirieri</th>
                  <th className="col-lg text-right">Zile</th>
                  <th className="col-md text-right">Grad utilizare</th>
                  <th className="text-right">Venit</th>
                  <th className="text-right">Cheltuieli</th>
                  <th className="col-sm text-right">Amenzi</th>
                  <th className="text-right">Profit</th>
                  <th className="col-md w-32" />
                </tr>
              </thead>
              <tbody>
                {raport.map((linie) => (
                  <tr key={linie.masina.id}>
                    <td className="font-medium">{numeMasina(linie.masina)}</td>
                    <td className="col-lg text-right tabular-nums">{linie.numarRezervari}</td>
                    <td className="col-lg text-right tabular-nums">{linie.zileInchiriate}</td>
                    <td className="col-md text-right tabular-nums text-ink-500">{linie.gradUtilizare}%</td>
                    <td className="whitespace-nowrap text-right tabular-nums">{formatBani(linie.venit, moneda)}</td>
                    <td className="whitespace-nowrap text-right tabular-nums text-red-600">
                      {formatBani(linie.cheltuieli, moneda)}
                    </td>
                    <td className="col-sm whitespace-nowrap text-right tabular-nums text-amber-600">
                      {linie.amenziNerecuperate > 0 ? formatBani(linie.amenziNerecuperate, moneda) : "-"}
                    </td>
                    <td
                      className={`whitespace-nowrap text-right font-semibold tabular-nums ${
                        linie.profit >= 0 ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {formatBani(linie.profit, moneda)}
                    </td>
                    <td className="col-md">
                      <div className="h-2 w-full rounded-full bg-ink-100">
                        <div
                          className={`h-2 rounded-full ${linie.profit >= 0 ? "bg-emerald-500" : "bg-red-500"}`}
                          style={{ width: `${Math.round((Math.abs(linie.profit) / maximProfit) * 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-ink-50 font-semibold">
                  <td>Total</td>
                  <td className="col-lg text-right tabular-nums">{total.rezervari}</td>
                  <td className="col-lg text-right tabular-nums">{total.zile}</td>
                  <td className="col-md" />
                  <td className="whitespace-nowrap text-right tabular-nums">{formatBani(total.venit, moneda)}</td>
                  <td className="whitespace-nowrap text-right tabular-nums">{formatBani(total.cheltuieli, moneda)}</td>
                  <td className="col-sm whitespace-nowrap text-right tabular-nums">
                    {formatBani(total.amenzi, moneda)}
                  </td>
                  <td
                    className={`whitespace-nowrap text-right font-semibold tabular-nums ${
                      total.profit >= 0 ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {formatBani(total.profit, moneda)}
                  </td>
                  <td className="col-md" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <section className="card mt-6">
        <header className="border-b border-ink-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold">Cheltuieli pe categorii</h2>
        </header>

        {peCategorie.length === 0 ? (
          <StareGoala titlu="Nicio cheltuiala" descriere="Nu exista cheltuieli inregistrate in intervalul selectat." />
        ) : (
          <div className="space-y-3 p-5">
            {peCategorie.map(([categorie, suma]) => (
              <div key={categorie}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{categorie}</span>
                  <span className="font-medium tabular-nums">{formatBani(suma, moneda)}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-ink-100">
                  <div
                    className="h-2 rounded-full bg-ink-700"
                    style={{ width: `${Math.round((suma / maximCategorie) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
