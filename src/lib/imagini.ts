/**
 * Pregatirea pozelor inainte de trimiterea catre server.
 *
 * O poza facuta cu telefonul are frecvent 4-8 MB, mult peste ce merita trimis
 * si stocat. O redimensionam in browser: o varianta mare pentru vizualizare si
 * o miniatura care incape intr-o celula de Sheets.
 */

const LATIME_MAXIMA = 1400;
const LATIME_MINIATURA = 160;
const DIMENSIUNE_MAXIMA_FISIER = 25 * 1024 * 1024;

export interface PozaPregatita {
  /** Continutul imaginii mari, in base64, fara prefixul "data:". */
  base64: string;
  mime: string;
  /** Miniatura ca data URI complet, gata de folosit in atributul src. */
  thumb: string;
  /** Dimensiunea aproximativa a imaginii mari, in octeti. */
  octeti: number;
}

interface Sursa {
  imagine: CanvasImageSource;
  latime: number;
  inaltime: number;
  elibereaza: () => void;
}

/**
 * Decodeaza fisierul. Varianta cu createImageBitmap respecta orientarea EXIF,
 * altfel pozele verticale facute cu telefonul ar aparea culcate.
 */
async function deschide(fisier: File): Promise<Sursa> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(fisier, { imageOrientation: "from-image" });
      return {
        imagine: bitmap,
        latime: bitmap.width,
        inaltime: bitmap.height,
        elibereaza: () => bitmap.close(),
      };
    } catch {
      // browserele mai vechi nu accepta optiunea; folosim varianta clasica
    }
  }

  const adresa = URL.createObjectURL(fisier);
  try {
    const imagine = await new Promise<HTMLImageElement>((rezolva, respinge) => {
      const element = new Image();
      element.onload = () => rezolva(element);
      element.onerror = () => respinge(new Error("Imaginea nu a putut fi citita."));
      element.src = adresa;
    });

    return {
      imagine,
      latime: imagine.naturalWidth,
      inaltime: imagine.naturalHeight,
      elibereaza: () => URL.revokeObjectURL(adresa),
    };
  } catch (eroare) {
    URL.revokeObjectURL(adresa);
    throw eroare;
  }
}

function redimensioneaza(sursa: Sursa, latimeMaxima: number, calitate: number): string {
  const scara = Math.min(1, latimeMaxima / Math.max(sursa.latime, sursa.inaltime));
  const latime = Math.max(1, Math.round(sursa.latime * scara));
  const inaltime = Math.max(1, Math.round(sursa.inaltime * scara));

  const panza = document.createElement("canvas");
  panza.width = latime;
  panza.height = inaltime;

  const context = panza.getContext("2d");
  if (!context) throw new Error("Browserul nu permite procesarea imaginii.");

  // Fundal alb: altfel zonele transparente dintr-un PNG devin negre in JPEG.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, latime, inaltime);
  context.drawImage(sursa.imagine, 0, 0, latime, inaltime);

  return panza.toDataURL("image/jpeg", calitate);
}

export async function pregatestePoza(fisier: File): Promise<PozaPregatita> {
  if (!fisier.type.startsWith("image/")) {
    throw new Error("Fisierul selectat nu este o imagine.");
  }
  if (fisier.size > DIMENSIUNE_MAXIMA_FISIER) {
    throw new Error("Imaginea depaseste 25 MB. Alege una mai mica.");
  }

  const sursa = await deschide(fisier);
  try {
    const mare = redimensioneaza(sursa, LATIME_MAXIMA, 0.82);
    const mica = redimensioneaza(sursa, LATIME_MINIATURA, 0.6);
    const base64 = mare.slice(mare.indexOf(",") + 1);

    return {
      base64,
      mime: "image/jpeg",
      thumb: mica,
      octeti: Math.round((base64.length * 3) / 4),
    };
  } finally {
    sursa.elibereaza();
  }
}
