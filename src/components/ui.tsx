"use client";

import { useEffect, useState, type ReactNode } from "react";

export function Camp({
  eticheta,
  children,
  latime = "",
}: {
  eticheta: string;
  children: ReactNode;
  latime?: string;
}) {
  return (
    <label className={`block ${latime}`}>
      <span className="eticheta">{eticheta}</span>
      {children}
    </label>
  );
}

export function Modal({
  titlu,
  deschis,
  onInchide,
  children,
  latime = "max-w-3xl",
}: {
  titlu: string;
  deschis: boolean;
  onInchide: () => void;
  children: ReactNode;
  latime?: string;
}) {
  useEffect(() => {
    if (!deschis) return;

    const laTasta = (eveniment: KeyboardEvent) => {
      if (eveniment.key === "Escape") onInchide();
    };
    document.addEventListener("keydown", laTasta);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", laTasta);
      document.body.style.overflow = "";
    };
  }, [deschis, onInchide]);

  if (!deschis) return null;

  return (
    // Pe telefon fereastra ocupa tot ecranul, iar antetul ramane vizibil la
    // derulare, ca butonul de inchidere sa fie mereu la indemana.
    <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-ink-950/50 p-0 sm:items-start sm:p-8">
      <div className={`card w-full ${latime} min-h-full rounded-none sm:my-auto sm:min-h-0 sm:rounded-xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-none border-b border-ink-200 bg-white px-4 py-3.5 sm:rounded-t-xl sm:px-5">
          <h2 className="text-base font-semibold">{titlu}</h2>
          <button
            onClick={onInchide}
            aria-label="Inchide"
            className="-mr-1 rounded-lg p-2.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700 sm:p-1.5"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">{children}</div>
      </div>
    </div>
  );
}

const CULORI_BULINA: Record<string, string> = {
  verde: "bg-emerald-50 text-emerald-700",
  albastru: "bg-blue-50 text-blue-700",
  galben: "bg-amber-50 text-amber-700",
  rosu: "bg-red-50 text-red-700",
  gri: "bg-ink-100 text-ink-600",
  mov: "bg-violet-50 text-violet-700",
};

export function Bulina({ culoare = "gri", children }: { culoare?: string; children: ReactNode }) {
  return <span className={`bulina ${CULORI_BULINA[culoare] || CULORI_BULINA.gri}`}>{children}</span>;
}

export function Incarcare({ text = "Se incarca..." }: { text?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-ink-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-300 border-t-ink-700" />
      {text}
    </div>
  );
}

export function StareGoala({ titlu, descriere, actiune }: { titlu: string; descriere: string; actiune?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <p className="font-medium text-ink-800">{titlu}</p>
      <p className="max-w-sm text-sm text-ink-500">{descriere}</p>
      {actiune ? <div className="mt-3">{actiune}</div> : null}
    </div>
  );
}

export function Alerta({ tip = "eroare", children }: { tip?: "eroare" | "info" | "succes"; children: ReactNode }) {
  const stiluri = {
    eroare: "border-red-200 bg-red-50 text-red-800",
    info: "border-blue-200 bg-blue-50 text-blue-800",
    succes: "border-emerald-200 bg-emerald-50 text-emerald-800",
  };
  return <div className={`rounded-lg border px-4 py-3 text-sm ${stiluri[tip]}`}>{children}</div>;
}

export function CardStatistica({
  eticheta,
  valoare,
  detaliu,
  accent = "text-ink-900",
}: {
  eticheta: string;
  valoare: string;
  detaliu?: string;
  accent?: string;
}) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{eticheta}</p>
      <p className={`mt-1.5 text-2xl font-semibold tabular-nums ${accent}`}>{valoare}</p>
      {detaliu ? <p className="mt-0.5 text-xs text-ink-500">{detaliu}</p> : null}
    </div>
  );
}

export function ButonStergere({ onConfirma, eticheta = "Sterge" }: { onConfirma: () => void; eticheta?: string }) {
  const [confirma, setConfirma] = useState(false);

  useEffect(() => {
    if (!confirma) return;
    const cronometru = setTimeout(() => setConfirma(false), 4000);
    return () => clearTimeout(cronometru);
  }, [confirma]);

  if (confirma) {
    return (
      <button
        className="btn-pericol"
        onClick={() => {
          setConfirma(false);
          onConfirma();
        }}
      >
        Confirma stergerea
      </button>
    );
  }

  return (
    <button className="btn-secundar text-red-700" onClick={() => setConfirma(true)}>
      {eticheta}
    </button>
  );
}

export function CautareInput({
  valoare,
  onSchimbare,
  placeholder = "Cauta...",
}: {
  valoare: string;
  onSchimbare: (valoare: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative w-full sm:w-72">
      <svg
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        className="input pl-9"
        value={valoare}
        onChange={(e) => onSchimbare(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

export function AntetPagina({
  titlu,
  descriere,
  children,
}: {
  titlu: string;
  descriere?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold text-ink-900">{titlu}</h1>
        {descriere ? <p className="mt-0.5 text-sm text-ink-500">{descriere}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}
