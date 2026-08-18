import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rent a Car Manager",
  description: "Aplicatie de gestiune pentru firma de inchirieri auto",
  // Adaugata pe ecranul principal al telefonului, se deschide ca o aplicatie.
  appleWebApp: { capable: true, title: "Rent a Car", statusBarStyle: "default" },
  // Fara asta, iOS transforma numerele de inmatriculare in linkuri de telefon.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro">
      <body>{children}</body>
    </html>
  );
}
