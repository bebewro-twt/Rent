export type Entitate = "Masini" | "Clienti" | "Rezervari" | "Cheltuieli" | "Amenzi";

export type StatusMasina = "disponibila" | "inchiriata" | "service" | "indisponibila";
export type StatusRezervare = "rezervata" | "activa" | "finalizata" | "anulata";
export type StatusAmenda = "noua" | "notificat" | "platita" | "recuperata" | "contestata" | "anulata";

export interface Masina {
  id: number;
  marca: string;
  model: string;
  an: number;
  nrInmatriculare: string;
  vin: string;
  culoare: string;
  transmisie: string;
  combustibil: string;
  nrLocuri: number;
  kmActual: number;
  tarifZi: number;
  tarifSaptamana: number;
  tarifLuna: number;
  garantie: number;
  status: StatusMasina;
  dataITP: string;
  dataRCA: string;
  dataCASCO: string;
  dataRovinieta: string;
  dataRevizie: string;
  kmRevizie: number;
  dataAchizitie: string;
  pretAchizitie: number;
  observatii: string;
  activ: boolean;
  createdAt: string;
  updatedAt: string;
  /** Identificatorul fisierului din Google Drive. Gol daca masina nu are poza. */
  pozaId: string;
  /** Miniatura inclusa direct in date, ca lista flotei sa nu ceara o imagine per masina. */
  pozaThumb: string;
  /** Moneda pretului de achizitie ("RON" sau "EUR"), independenta de moneda de inchiriere. */
  monedaAchizitie: string;
}

export interface Client {
  id: number;
  nume: string;
  telefon: string;
  email: string;
  cnp: string;
  serieCI: string;
  nrCI: string;
  permisNr: string;
  permisCategorii: string;
  permisExpira: string;
  adresa: string;
  oras: string;
  judet: string;
  tara: string;
  companie: string;
  cui: string;
  blacklist: boolean;
  observatii: string;
  createdAt: string;
  updatedAt: string;
}

export interface Rezervare {
  id: number;
  masinaId: number;
  clientId: number;
  dataStart: string;
  dataEnd: string;
  oraStart: string;
  oraEnd: string;
  locPredare: string;
  locReturnare: string;
  tarifZi: number;
  zile: number;
  subtotal: number;
  extra: number;
  discount: number;
  total: number;
  avans: number;
  achitat: number;
  metodaPlata: string;
  garantie: number;
  garantieReturnata: boolean;
  kmPlecare: number;
  kmSosire: number;
  combustibilPlecare: string;
  combustibilSosire: string;
  soferSuplimentar: string;
  status: StatusRezervare;
  observatii: string;
  createdAt: string;
  updatedAt: string;
}

export interface Cheltuiala {
  id: number;
  masinaId: number;
  categorie: string;
  descriere: string;
  suma: number;
  data: string;
  furnizor: string;
  kmLaData: number;
  nrDocument: string;
  observatii: string;
  createdAt: string;
  updatedAt: string;
}

export interface Amenda {
  id: number;
  masinaId: number;
  rezervareId: number;
  clientId: number;
  dataAmenda: string;
  locatie: string;
  nrProcesVerbal: string;
  motiv: string;
  suma: number;
  sumaRedusa: number;
  termenPlata: string;
  status: StatusAmenda;
  sumaRecuperata: number;
  observatii: string;
  createdAt: string;
  updatedAt: string;
}

export interface Alerta {
  tip: "document" | "amenda" | "retur";
  categorie: string;
  masinaId: number;
  rezervareId?: number;
  titlu: string;
  data: string;
  zileRamase: number;
  severitate: "expirat" | "urgent" | "atentie";
}

export type Setari = Record<string, string>;

export interface Bootstrap {
  masini: Masina[];
  clienti: Client[];
  rezervari: Rezervare[];
  cheltuieli: Cheltuiala[];
  amenzi: Amenda[];
  setari: Setari;
  alerte: Alerta[];
}

export const CATEGORII_CHELTUIELI = [
  "Service",
  "Piese",
  "Anvelope",
  "ITP",
  "RCA",
  "CASCO",
  "Rovinieta",
  "Combustibil",
  "Spalatorie",
  "Parcare",
  "Rata leasing",
  "Impozit",
  "Altele",
] as const;

export const STATUS_MASINA: { valoare: StatusMasina; eticheta: string }[] = [
  { valoare: "disponibila", eticheta: "Disponibila" },
  { valoare: "inchiriata", eticheta: "Inchiriata" },
  { valoare: "service", eticheta: "In service" },
  { valoare: "indisponibila", eticheta: "Indisponibila" },
];

export const STATUS_REZERVARE: { valoare: StatusRezervare; eticheta: string }[] = [
  { valoare: "rezervata", eticheta: "Rezervata" },
  { valoare: "activa", eticheta: "In desfasurare" },
  { valoare: "finalizata", eticheta: "Finalizata" },
  { valoare: "anulata", eticheta: "Anulata" },
];

export const STATUS_AMENDA: { valoare: StatusAmenda; eticheta: string }[] = [
  { valoare: "noua", eticheta: "Noua" },
  { valoare: "notificat", eticheta: "Client notificat" },
  { valoare: "platita", eticheta: "Platita de firma" },
  { valoare: "recuperata", eticheta: "Recuperata de la client" },
  { valoare: "contestata", eticheta: "Contestata" },
  { valoare: "anulata", eticheta: "Anulata" },
];
