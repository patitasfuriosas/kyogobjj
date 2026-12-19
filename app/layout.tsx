import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Kyogo BJJ Mallorca · Jiu-jitsu brasileño en Palma",
  description: "Club de jiu-jitsu brasileño en Palma (Es Dojo). Filial de AOC. Reserva tu clase de prueba por WhatsApp.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="es"><body>{children}</body></html>);
}
