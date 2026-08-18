import { apeleazaGas } from "@/lib/gas";

/**
 * Serveste poza unei masini. Fisierul sta in Google Drive si nu este public:
 * ruta trece prin middleware, deci raspunde doar unei sesiuni autentificate.
 *
 * Identificatorul se schimba la fiecare inlocuire a pozei, deci continutul unui
 * anumit id nu se modifica niciodata si poate fi tinut in cache pe termen lung.
 */
export async function GET(_cerere: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const poza = await apeleazaGas<{ base64: string; mime: string }>({
      action: "citestePoza",
      data: { pozaId: id },
    });

    if (!poza || !poza.base64) {
      return new Response("Poza nu a fost gasita.", { status: 404 });
    }

    return new Response(new Uint8Array(Buffer.from(poza.base64, "base64")), {
      headers: {
        "Content-Type": poza.mime || "image/jpeg",
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (eroare) {
    return new Response(eroare instanceof Error ? eroare.message : "Poza nu a putut fi incarcata.", {
      status: 404,
    });
  }
}
