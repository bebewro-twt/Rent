"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useDate } from "@/lib/store";
import { Alerta, Incarcare } from "./ui";

const MENIU = [
  { cale: "/", eticheta: "Panou", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
  { cale: "/rezervari", eticheta: "Rezervari", icon: "M8 2v4M16 2v4M3 10h18M5 4h14v16H5z" },
  { cale: "/masini", eticheta: "Flota", icon: "M5 17h14M6 17l-1.5-5 2-5h11l2 5L18 17M7 20v-3M17 20v-3" },
  { cale: "/clienti", eticheta: "Clienti", icon: "M16 21v-2a4 4 0 0 0-8 0v2M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8" },
  { cale: "/cheltuieli", eticheta: "Cheltuieli", icon: "M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" },
  { cale: "/amenzi", eticheta: "Amenzi", icon: "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" },
  { cale: "/rapoarte", eticheta: "Rapoarte", icon: "M3 3v18h18M8 17V9M13 17V5M18 17v-6" },
  { cale: "/setari", eticheta: "Setari", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4.6 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 11.5 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9 2 2 0 1 1 0 4z" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const cale = usePathname();
  const router = useRouter();
  const { seIncarca, eroare, alerte, demo, reincarca } = useDate();
  const [meniuDeschis, setMeniuDeschis] = useState(false);

  const alerteUrgente = alerte.filter((a) => a.severitate !== "atentie").length;

  async function deconecteaza() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      <aside
        className={`fara-print fixed inset-y-0 left-0 z-40 w-60 shrink-0 border-r border-ink-200 bg-white
                    transition-transform lg:static lg:translate-x-0
                    ${meniuDeschis ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-14 items-center gap-2 border-b border-ink-200 px-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-900 text-xs font-bold text-white">
            RC
          </div>
          <span className="text-sm font-semibold">Rent a Car</span>
        </div>

        <nav className="flex flex-col gap-0.5 p-3">
          {MENIU.map((element) => {
            const activ = cale === element.cale;
            return (
              <Link
                key={element.cale}
                href={element.cale}
                onClick={() => setMeniuDeschis(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  activ ? "bg-ink-900 font-medium text-white" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d={element.icon} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {element.eticheta}
                {element.cale === "/" && alerteUrgente > 0 ? (
                  <span className="ml-auto rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {alerteUrgente}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 w-full border-t border-ink-200 p-3">
          <button onClick={deconecteaza} className="btn-secundar w-full">
            Deconectare
          </button>
        </div>
      </aside>

      {meniuDeschis ? (
        <div className="fara-print fixed inset-0 z-30 bg-ink-950/40 lg:hidden" onClick={() => setMeniuDeschis(false)} />
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="fara-print flex h-14 items-center gap-3 border-b border-ink-200 bg-white px-4 lg:hidden">
          <button onClick={() => setMeniuDeschis(true)} className="rounded-lg p-2 hover:bg-ink-100">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" />
            </svg>
          </button>
          <span className="text-sm font-semibold">Rent a Car</span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {demo ? (
            <div className="fara-print mb-4">
              <Alerta tip="info">
                <b>Mod demo activ.</b> Datele se salveaza local, pe acest calculator. Configureaza variabila{" "}
                <code className="rounded bg-blue-100 px-1">GAS_URL</code> pentru a te conecta la Google Sheets.
              </Alerta>
            </div>
          ) : null}

          {eroare ? (
            <div className="fara-print mb-4">
              <Alerta>
                {eroare}{" "}
                <button onClick={() => void reincarca()} className="ml-2 underline">
                  Reincearca
                </button>
              </Alerta>
            </div>
          ) : null}

          {seIncarca ? <Incarcare /> : children}
        </main>
      </div>
    </div>
  );
}
