import { NextResponse } from "next/server";
import { apeleazaGas, esteModDemo, type ActiuneGas, type CerereGas } from "@/lib/gas";

const ENTITATI_PERMISE = ["Masini", "Clienti", "Rezervari", "Cheltuieli", "Amenzi"];
const ACTIUNI_PERMISE: ActiuneGas[] = [
  "bootstrap",
  "list",
  "create",
  "update",
  "remove",
  "salveazaSetari",
  "disponibilitate",
  "alerte",
  "trimiteAlerte",
  "incarcaPoza",
  "stergePoza",
];

const ACTIUNI_CU_ENTITATE: ActiuneGas[] = ["list", "create", "update", "remove"];

export async function GET() {
  try {
    const date = await apeleazaGas({ action: "bootstrap" });
    return NextResponse.json({ ok: true, date, demo: esteModDemo() });
  } catch (eroare) {
    return NextResponse.json(
      { ok: false, eroare: eroare instanceof Error ? eroare.message : "Eroare necunoscuta." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const corp = (await request.json()) as CerereGas;

    if (!ACTIUNI_PERMISE.includes(corp.action)) {
      return NextResponse.json({ ok: false, eroare: "Actiune nepermisa." }, { status: 400 });
    }

    if (ACTIUNI_CU_ENTITATE.includes(corp.action) && !ENTITATI_PERMISE.includes(corp.entity || "")) {
      return NextResponse.json({ ok: false, eroare: "Entitate nepermisa." }, { status: 400 });
    }

    const date = await apeleazaGas({
      action: corp.action,
      entity: corp.entity,
      id: corp.id,
      data: corp.data,
      masinaId: corp.masinaId,
      dataStart: corp.dataStart,
      dataEnd: corp.dataEnd,
      exclusRezervareId: corp.exclusRezervareId,
    });

    return NextResponse.json({ ok: true, date });
  } catch (eroare) {
    return NextResponse.json(
      { ok: false, eroare: eroare instanceof Error ? eroare.message : "Eroare necunoscuta." },
      { status: 500 },
    );
  }
}
