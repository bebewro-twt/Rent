"use client";

import { useEffect, useState } from "react";
import { Alerta, AntetPagina, Camp } from "@/components/ui";
import { useDate } from "@/lib/store";

const CAMPURI_FIRMA: { cheie: string; eticheta: string }[] = [
  { cheie: "companieNume", eticheta: "Denumire firma" },
  { cheie: "companieCUI", eticheta: "CUI" },
  { cheie: "companieRegCom", eticheta: "Nr. Registrul Comertului" },
  { cheie: "reprezentant", eticheta: "Reprezentant legal" },
  { cheie: "companieAdresa", eticheta: "Adresa" },
  { cheie: "companieOras", eticheta: "Oras" },
  { cheie: "companieTelefon", eticheta: "Telefon" },
  { cheie: "companieEmail", eticheta: "Email" },
  { cheie: "companieIBAN", eticheta: "IBAN" },
  { cheie: "companieBanca", eticheta: "Banca" },
];

export default function PaginaSetari() {
  const { setari, salveazaSetari, demo } = useDate();
  const [formular, setFormular] = useState<Record<string, string>>({});
  const [seSalveaza, setSeSalveaza] = useState(false);
  const [mesaj, setMesaj] = useState("");
  const [eroare, setEroare] = useState("");

  useEffect(() => {
    setFormular(setari);
  }, [setari]);

  function seteaza(cheie: string, valoare: string) {
    setFormular((precedent) => ({ ...precedent, [cheie]: valoare }));
  }

  async function salveaza(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    setSeSalveaza(true);
    setMesaj("");
    setEroare("");

    try {
      await salveazaSetari(formular);
      setMesaj("Setarile au fost salvate.");
    } catch (problema) {
      setEroare(problema instanceof Error ? problema.message : "Salvarea a esuat.");
    } finally {
      setSeSalveaza(false);
    }
  }

  return (
    <>
      <AntetPagina titlu="Setari" descriere="Datele firmei apar automat pe contracte si procese verbale" />

      <form onSubmit={salveaza} className="max-w-3xl space-y-6">
        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold">Date firma</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {CAMPURI_FIRMA.map((camp) => (
              <Camp key={camp.cheie} eticheta={camp.eticheta}>
                <input
                  className="input"
                  value={formular[camp.cheie] || ""}
                  onChange={(e) => seteaza(camp.cheie, e.target.value)}
                />
              </Camp>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold">Preferinte</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Camp eticheta="Moneda">
              <input
                className="input"
                value={formular.moneda || ""}
                onChange={(e) => seteaza("moneda", e.target.value)}
                placeholder="RON"
              />
            </Camp>
            <Camp eticheta="Zile inainte de alerta">
              <input
                type="number"
                className="input"
                value={formular.zileAlerta || ""}
                onChange={(e) => seteaza("zileAlerta", e.target.value)}
                placeholder="30"
              />
            </Camp>
            <Camp eticheta="Email pentru alerte">
              <input
                type="email"
                className="input"
                value={formular.emailAlerte || ""}
                onChange={(e) => seteaza("emailAlerte", e.target.value)}
                placeholder="alerte@firma.ro"
              />
            </Camp>
          </div>
          <p className="mt-3 text-xs text-ink-500">
            Alertele pe email sunt trimise zilnic de Google Apps Script. Daca lasi campul gol, emailul ajunge la contul
            Google pe care ai instalat scriptul.
          </p>
        </section>

        {demo ? (
          <Alerta tip="info">
            Aplicatia ruleaza in mod demo, cu date salvate local. Alertele pe email functioneaza doar dupa conectarea la
            Google Apps Script.
          </Alerta>
        ) : null}

        {mesaj ? <Alerta tip="succes">{mesaj}</Alerta> : null}
        {eroare ? <Alerta>{eroare}</Alerta> : null}

        <button type="submit" className="btn-primar" disabled={seSalveaza}>
          {seSalveaza ? "Se salveaza..." : "Salveaza setarile"}
        </button>
      </form>
    </>
  );
}
