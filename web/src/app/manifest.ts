import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Condo360 — Gestão Operacional e Comunicação Condominial",
    short_name: "Condo360",
    description:
      "Plataforma SaaS de gestão operacional, comunicação, chamados, reservas, documentos e manutenção condominial.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4F7FB",
    theme_color: "#102D45",
    lang: "pt-BR",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
      },
    ],
  };
}
