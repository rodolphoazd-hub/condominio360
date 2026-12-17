import { AuthProvider } from "@/lib/auth-context";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Condo360 — Gestão Condominial",
  description:
    "Centralize comunicação, chamados, reservas, documentos e manutenção do seu condomínio.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#102D45",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
