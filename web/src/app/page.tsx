import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  FileText,
  MessageSquare,
  Wrench,
} from "lucide-react";
import Link from "next/link";

const modules = [
  {
    name: "Comunicação",
    description: "Avisos segmentados por condomínio e perfil.",
    icon: MessageSquare,
    href: "/comunicacao",
  },
  {
    name: "Chamados",
    description: "Abertura rápida com protocolo, status e gestão.",
    icon: Bell,
    href: "/chamados",
  },
  {
    name: "Reservas",
    description: "Agendamento de áreas comuns sem conflitos.",
    icon: CalendarDays,
    href: "/reservas",
  },
  {
    name: "Documentos",
    description: "Catálogo autorizado com visibilidade por perfil.",
    icon: FileText,
    href: "/documentos",
  },
  {
    name: "Manutenção",
    description: "Ordens de serviço organizadas por status.",
    icon: Wrench,
    href: "/manutencao",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-8 px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--nav)] text-white">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
              Condo360
            </h1>
            <p className="text-sm text-[var(--ink2)]">
              Plataforma de gestão operacional e comunicação condominial
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            Acessar portal
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section
        aria-label="Módulos principais"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {modules.map(({ name, description, icon: Icon, href }) => (
          <Link
            key={name}
            href={href}
            className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs transition hover:border-[var(--accent)]"
          >
            <div className="mb-3 inline-flex rounded-lg bg-[var(--accent-soft)] p-2 text-[var(--accent)]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-[var(--ink)]">{name}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{description}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}
