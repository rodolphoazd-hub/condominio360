"use client";

import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { AuditLogItem } from "@/lib/types";
import { History, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return dateFormatter.format(parsed);
}

export default function SistemaAuditoriaPage() {
  const { user, selectedCondominiumId, isManagement } = useAuth();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [modules, setModules] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");

  const load = useCallback(() => {
    if (!user || !isManagement) return;
    api
      .get<{ data: AuditLogItem[]; modules?: string[] }>("/system/audit-logs", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          module: moduleFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => {
        setLogs(res.data.data);
        setModules(res.data.modules ?? []);
      })
      .catch(() => setLogs([]));
  }, [user, isManagement, selectedCondominiumId, moduleFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AppShell title="Auditoria">
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <History className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
            Auditoria do sistema
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[var(--ink2)]">
          Registro cronológico de alterações administrativas, configurações e segurança.
        </p>
      </div>

      {!isManagement ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          A trilha de auditoria é restrita ao síndico e à gestão do condomínio.
        </div>
      ) : (
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-xs">
          <div className="flex flex-wrap items-center gap-3 border-b border-[var(--line)] p-5">
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por usuário, ação ou descrição..."
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2 pr-3.5 pl-10 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filtrar por módulo"
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="">Todos os módulos</option>
              {modules.map((module) => (
                <option key={module} value={module}>
                  {module}
                </option>
              ))}
            </select>
          </div>

          {logs.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--muted)]">
              Nenhum registro de auditoria encontrado para o filtro atual.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)] px-5">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-start justify-between gap-4 py-4 sm:flex-nowrap"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--track)] text-[var(--ink2)]">
                      <History className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                          {log.module}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--muted)]">
                          {log.action}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[var(--ink)]">
                        {log.description}
                      </p>
                      {log.metadata?.changed_labels && log.metadata.changed_labels.length > 0 && (
                        <p className="mt-1 text-[11px] text-[var(--muted)]">
                          Campos alterados: {log.metadata.changed_labels.join(", ")}
                        </p>
                      )}
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                        <span>Por {log.user_name}</span>
                        {log.condominium && <span>{log.condominium.name}</span>}
                        {log.ip_address && <span>IP: {log.ip_address}</span>}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-[var(--muted)]">
                    {formatDateTime(log.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </AppShell>
  );
}
