"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Incarcare } from "@/components/ui";
import { useDate } from "@/lib/store";
import { formatBani, formatData, numaraZile } from "@/lib/utils";

function Rand({ eticheta, valoare }: { eticheta: string; valoare: string }) {
  return (
    <div className="flex gap-2 py-0.5">
      <span className="w-44 shrink-0 text-ink-500">{eticheta}</span>
      <span className="font-medium">{valoare || "-"}</span>
    </div>
  );
}

function Semnaturi({ stanga, dreapta }: { stanga: string; dreapta: string }) {
  return (
    <div className="mt-10 grid grid-cols-2 gap-10 text-sm">
      <div>
        <p className="font-semibold">{stanga}</p>
        <div className="mt-12 border-t border-ink-400 pt-1 text-xs text-ink-500">Semnatura</div>
      </div>
      <div>
        <p className="font-semibold">{dreapta}</p>
        <div className="mt-12 border-t border-ink-400 pt-1 text-xs text-ink-500">Semnatura</div>
      </div>
    </div>
  );
}

export default function PaginaDocumente() {
  const parametri = useParams<{ id: string }>();
  const { rezervari, setari, seIncarca, masinaDupaId, clientDupaId } = useDate();

  if (seIncarca) return <Incarcare text="Se pregateste documentul..." />;

  const rezervare = rezervari.find((r) => r.id === Number(parametri.id));
  if (!rezervare) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <p className="text-ink-600">Rezervarea #{parametri.id} nu a fost gasita.</p>
        <Link href="/rezervari" className="btn-primar">
          Inapoi la rezervari
        </Link>
      </div>
    );
  }

  const masina = masinaDupaId(rezervare.masinaId);
  const client = clientDupaId(rezervare.clientId);
  const moneda = setari.moneda || "RON";
  const zile = numaraZile(rezervare.dataStart, rezervare.dataEnd);
  const restDePlata = rezervare.total - rezervare.achitat;

  return (
    <div className="min-h-screen bg-ink-100 py-8 print:bg-white print:py-0">
      <div className="fara-print mx-auto mb-4 flex max-w-4xl items-center justify-between px-4">
        <Link href="/rezervari" className="btn-secundar">
          Inapoi la rezervari
        </Link>
        <button className="btn-primar" onClick={() => window.print()}>
          Printeaza sau salveaza ca PDF
        </button>
      </div>

      <div className="mx-auto max-w-4xl space-y-6 px-4 print:max-w-none print:space-y-0 print:px-0">
        {/* ---------------------- CONTRACT DE INCHIRIERE ---------------------- */}
        <article className="bg-white p-10 text-sm shadow-sm print:p-0 print:shadow-none">
          <header className="mb-6 flex items-start justify-between border-b border-ink-300 pb-4">
            <div>
              <h1 className="text-lg font-bold uppercase">{setari.companieNume || "Firma"}</h1>
              <p className="text-xs text-ink-500">
                CUI {setari.companieCUI} &middot; {setari.companieRegCom}
              </p>
              <p className="text-xs text-ink-500">
                {setari.companieAdresa}
                {setari.companieOras ? `, ${setari.companieOras}` : ""}
              </p>
              <p className="text-xs text-ink-500">
                {setari.companieTelefon} &middot; {setari.companieEmail}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-ink-500">Contract nr.</p>
              <p className="text-xl font-bold">{rezervare.id}</p>
              <p className="text-xs text-ink-500">din {formatData(rezervare.createdAt.slice(0, 10))}</p>
            </div>
          </header>

          <h2 className="mb-5 text-center text-base font-bold uppercase tracking-wide">
            Contract de inchiriere autovehicul
          </h2>

          <section className="mb-5 grid grid-cols-2 gap-8">
            <div>
              <h3 className="mb-2 border-b border-ink-200 pb-1 text-xs font-bold uppercase tracking-wide text-ink-500">
                Locator (proprietar)
              </h3>
              <Rand eticheta="Denumire" valoare={setari.companieNume} />
              <Rand eticheta="CUI" valoare={setari.companieCUI} />
              <Rand eticheta="Reg. Com." valoare={setari.companieRegCom} />
              <Rand eticheta="Sediu" valoare={setari.companieAdresa} />
              <Rand eticheta="Reprezentant" valoare={setari.reprezentant} />
              <Rand eticheta="IBAN" valoare={setari.companieIBAN} />
            </div>

            <div>
              <h3 className="mb-2 border-b border-ink-200 pb-1 text-xs font-bold uppercase tracking-wide text-ink-500">
                Locatar (client)
              </h3>
              <Rand eticheta="Nume" valoare={client ? client.nume : "-"} />
              <Rand eticheta="CNP" valoare={client ? client.cnp : "-"} />
              <Rand eticheta="Act identitate" valoare={client ? `${client.serieCI} ${client.nrCI}` : "-"} />
              <Rand
                eticheta="Permis conducere"
                valoare={client ? `${client.permisNr} (cat. ${client.permisCategorii})` : "-"}
              />
              <Rand
                eticheta="Adresa"
                valoare={client ? `${client.adresa}${client.oras ? `, ${client.oras}` : ""}` : "-"}
              />
              <Rand eticheta="Telefon" valoare={client ? client.telefon : "-"} />
            </div>
          </section>

          <section className="mb-5">
            <h3 className="mb-2 border-b border-ink-200 pb-1 text-xs font-bold uppercase tracking-wide text-ink-500">
              Obiectul contractului
            </h3>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <Rand eticheta="Autovehicul" valoare={masina ? `${masina.marca} ${masina.model} (${masina.an})` : "-"} />
                <Rand eticheta="Nr. inmatriculare" valoare={masina ? masina.nrInmatriculare : "-"} />
                <Rand eticheta="Serie sasiu" valoare={masina ? masina.vin : "-"} />
                <Rand eticheta="Culoare" valoare={masina ? masina.culoare : "-"} />
              </div>
              <div>
                <Rand
                  eticheta="Perioada"
                  valoare={`${formatData(rezervare.dataStart)} ${rezervare.oraStart} - ${formatData(rezervare.dataEnd)} ${rezervare.oraEnd}`}
                />
                <Rand eticheta="Durata" valoare={`${zile} zile`} />
                <Rand eticheta="Loc predare" valoare={rezervare.locPredare} />
                <Rand eticheta="Loc returnare" valoare={rezervare.locReturnare} />
                {rezervare.soferSuplimentar ? (
                  <Rand eticheta="Sofer suplimentar" valoare={rezervare.soferSuplimentar} />
                ) : null}
              </div>
            </div>
          </section>

          <section className="mb-5">
            <h3 className="mb-2 border-b border-ink-200 pb-1 text-xs font-bold uppercase tracking-wide text-ink-500">
              Conditii financiare
            </h3>
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b border-ink-100">
                  <td className="py-1.5">
                    Tarif inchiriere ({zile} zile x {formatBani(rezervare.tarifZi, moneda)})
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{formatBani(rezervare.subtotal, moneda)}</td>
                </tr>
                {rezervare.extra > 0 ? (
                  <tr className="border-b border-ink-100">
                    <td className="py-1.5">Servicii suplimentare</td>
                    <td className="py-1.5 text-right tabular-nums">{formatBani(rezervare.extra, moneda)}</td>
                  </tr>
                ) : null}
                {rezervare.discount > 0 ? (
                  <tr className="border-b border-ink-100">
                    <td className="py-1.5">Discount</td>
                    <td className="py-1.5 text-right tabular-nums">- {formatBani(rezervare.discount, moneda)}</td>
                  </tr>
                ) : null}
                <tr className="border-b-2 border-ink-400 font-bold">
                  <td className="py-1.5">Total de plata</td>
                  <td className="py-1.5 text-right tabular-nums">{formatBani(rezervare.total, moneda)}</td>
                </tr>
                <tr className="border-b border-ink-100">
                  <td className="py-1.5">Achitat ({rezervare.metodaPlata})</td>
                  <td className="py-1.5 text-right tabular-nums">{formatBani(rezervare.achitat, moneda)}</td>
                </tr>
                <tr className="border-b border-ink-100">
                  <td className="py-1.5">Rest de plata</td>
                  <td className="py-1.5 text-right font-semibold tabular-nums">{formatBani(restDePlata, moneda)}</td>
                </tr>
                <tr>
                  <td className="py-1.5">Garantie (returnabila la predarea autovehiculului)</td>
                  <td className="py-1.5 text-right tabular-nums">{formatBani(rezervare.garantie, moneda)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="mb-5">
            <h3 className="mb-2 border-b border-ink-200 pb-1 text-xs font-bold uppercase tracking-wide text-ink-500">
              Obligatiile partilor
            </h3>
            <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-ink-700">
              <li>
                Locatarul preia autovehiculul in stare de functionare, cu dotarile si documentele consemnate in procesul
                verbal de predare-primire, si se obliga sa il restituie in aceeasi stare.
              </li>
              <li>
                Autovehiculul va fi condus exclusiv de persoanele nominalizate in prezentul contract, care detin permis
                de conducere valabil.
              </li>
              <li>
                Locatarul raspunde pentru orice amenda, taxa de drum, taxa de parcare sau sanctiune contraventionala
                aplicata pentru fapte savarsite in perioada de inchiriere, inclusiv daca acestea sunt comunicate
                ulterior returnarii autovehiculului.
              </li>
              <li>
                Sunt interzise: subinchirierea, transportul de marfa contra cost, participarea la competitii, remorcarea
                altor vehicule, conducerea sub influenta alcoolului sau a substantelor interzise si iesirea din tara
                fara acordul scris al locatorului.
              </li>
              <li>
                In caz de accident, furt sau avarie, locatarul anunta imediat locatorul si organele de politie si obtine
                documentele constatatoare necesare. Lipsa acestor documente atrage raspunderea integrala a locatarului.
              </li>
              <li>
                Combustibilul este in sarcina locatarului. Autovehiculul se restituie cu acelasi nivel de combustibil ca
                la preluare; diferenta se factureaza separat.
              </li>
              <li>
                Intarzierea la restituire se taxeaza cu tariful pentru o zi intreaga de inchiriere pentru fiecare zi
                inceputa de intarziere.
              </li>
              <li>
                Garantia se restituie in termen de maximum 30 de zile de la returnarea autovehiculului, dupa verificarea
                starii acestuia si a eventualelor amenzi inregistrate.
              </li>
            </ol>
          </section>

          {rezervare.observatii ? (
            <section className="mb-5">
              <h3 className="mb-2 border-b border-ink-200 pb-1 text-xs font-bold uppercase tracking-wide text-ink-500">
                Mentiuni speciale
              </h3>
              <p className="whitespace-pre-wrap text-xs text-ink-700">{rezervare.observatii}</p>
            </section>
          ) : null}

          <p className="text-xs text-ink-500">
            Prezentul contract a fost incheiat in doua exemplare, cate unul pentru fiecare parte, si intra in vigoare la
            data semnarii.
          </p>

          <Semnaturi stanga={setari.companieNume || "Locator"} dreapta={client ? client.nume : "Locatar"} />
        </article>

        {/* ------------------ PROCES VERBAL DE PREDARE-PRIMIRE ------------------ */}
        <article className="bg-white p-10 text-sm shadow-sm print:break-before-page print:p-0 print:shadow-none">
          <header className="mb-6 border-b border-ink-300 pb-4">
            <h2 className="text-center text-base font-bold uppercase tracking-wide">
              Proces verbal de predare-primire
            </h2>
            <p className="mt-1 text-center text-xs text-ink-500">
              Anexa la contractul de inchiriere nr. {rezervare.id}
            </p>
          </header>

          <section className="mb-5 grid grid-cols-2 gap-8">
            <div>
              <Rand eticheta="Autovehicul" valoare={masina ? `${masina.marca} ${masina.model}` : "-"} />
              <Rand eticheta="Nr. inmatriculare" valoare={masina ? masina.nrInmatriculare : "-"} />
            </div>
            <div>
              <Rand eticheta="Client" valoare={client ? client.nume : "-"} />
              <Rand eticheta="Telefon" valoare={client ? client.telefon : "-"} />
            </div>
          </section>

          <table className="mb-6 w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="border border-ink-300 bg-ink-50 px-3 py-2 text-left">Element verificat</th>
                <th className="border border-ink-300 bg-ink-50 px-3 py-2 text-left">La predare</th>
                <th className="border border-ink-300 bg-ink-50 px-3 py-2 text-left">La primire</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-ink-300 px-3 py-2">Data si ora</td>
                <td className="border border-ink-300 px-3 py-2">
                  {formatData(rezervare.dataStart)} {rezervare.oraStart}
                </td>
                <td className="border border-ink-300 px-3 py-2">
                  {formatData(rezervare.dataEnd)} {rezervare.oraEnd}
                </td>
              </tr>
              <tr>
                <td className="border border-ink-300 px-3 py-2">Kilometraj</td>
                <td className="border border-ink-300 px-3 py-2">
                  {rezervare.kmPlecare ? rezervare.kmPlecare.toLocaleString("ro-RO") : ""}
                </td>
                <td className="border border-ink-300 px-3 py-2">
                  {rezervare.kmSosire ? rezervare.kmSosire.toLocaleString("ro-RO") : ""}
                </td>
              </tr>
              <tr>
                <td className="border border-ink-300 px-3 py-2">Nivel combustibil</td>
                <td className="border border-ink-300 px-3 py-2">{rezervare.combustibilPlecare}</td>
                <td className="border border-ink-300 px-3 py-2">{rezervare.combustibilSosire}</td>
              </tr>
              {[
                "Stare caroserie (zgarieturi, lovituri)",
                "Stare interior si tapiterie",
                "Anvelope si roata de rezerva",
                "Trusa medicala, triunghiuri, stingator",
                "Documente auto (talon, RCA, ITP)",
                "Chei si telecomanda",
                "Curatenie",
              ].map((element) => (
                <tr key={element}>
                  <td className="border border-ink-300 px-3 py-2">{element}</td>
                  <td className="h-9 border border-ink-300 px-3 py-2" />
                  <td className="h-9 border border-ink-300 px-3 py-2" />
                </tr>
              ))}
              <tr>
                <td className="border border-ink-300 px-3 py-2 align-top">Observatii</td>
                <td className="h-16 border border-ink-300 px-3 py-2" />
                <td className="h-16 border border-ink-300 px-3 py-2" />
              </tr>
            </tbody>
          </table>

          <p className="text-xs text-ink-500">
            Partile confirma prin semnatura ca autovehiculul a fost predat si, respectiv, primit in starea consemnata
            mai sus.
          </p>

          <Semnaturi stanga="Predator" dreapta="Primitor" />
        </article>
      </div>
    </div>
  );
}
