"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function FormularLogin() {
  const router = useRouter();
  const parametri = useSearchParams();
  const [parola, setParola] = useState("");
  const [eroare, setEroare] = useState("");
  const [seTrimite, setSeTrimite] = useState(false);

  async function trimite(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    setSeTrimite(true);
    setEroare("");

    try {
      const raspuns = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parola }),
      });
      const rezultat = await raspuns.json();

      if (!raspuns.ok || !rezultat.ok) {
        setEroare(rezultat.eroare || "Autentificare esuata.");
        return;
      }

      router.push(parametri.get("redirect") || "/");
      router.refresh();
    } catch {
      setEroare("Nu s-a putut contacta serverul.");
    } finally {
      setSeTrimite(false);
    }
  }

  return (
    <form onSubmit={trimite} className="card w-full max-w-sm p-6">
      <div className="mb-6 flex flex-col items-center gap-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-sm font-bold text-white">
          RC
        </div>
        <h1 className="text-lg font-semibold">Rent a Car Manager</h1>
        <p className="text-sm text-ink-500">Introdu parola pentru a continua</p>
      </div>

      <label className="block">
        <span className="eticheta">Parola</span>
        <input
          type="password"
          className="input"
          value={parola}
          onChange={(e) => setParola(e.target.value)}
          autoFocus
          required
        />
      </label>

      {eroare ? <p className="mt-3 text-sm text-red-600">{eroare}</p> : null}

      <button type="submit" className="btn-primar mt-5 w-full" disabled={seTrimite}>
        {seTrimite ? "Se verifica..." : "Intra in cont"}
      </button>
    </form>
  );
}

export default function PaginaLogin() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-100 p-4">
      <Suspense fallback={null}>
        <FormularLogin />
      </Suspense>
    </div>
  );
}
