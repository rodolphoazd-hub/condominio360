"use client";

import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { CondominiumDetails } from "@/lib/types";
import { BookOpen, Save } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatUpdatedAt(iso: string | null): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return dateFormatter.format(parsed);
}

export default function SistemaConvencaoPage() {
  const { user, selectedCondominiumId, isManagement, isOffline, notify } = useAuth();

  const [details, setDetails] = useState<CondominiumDetails | null>(null);
  const [conventionText, setConventionText] = useState("");
  const [internalRulesText, setInternalRulesText] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: CondominiumDetails | null }>("/system/condominium", {
        params: selectedCondominiumId ? { condominium_id: selectedCondominiumId } : undefined,
      })
      .then((res) => {
        const d = res.data.data;
        setDetails(d);
        if (d) {
          setConventionText(d.convention_text ?? "");
          setInternalRulesText(d.internal_rules_text ?? "");
        }
      })
      .catch(() => setDetails(null));
  }, [user, selectedCondominiumId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!details) return;
    setSaving(true);
    try {
      await api.patch("/system/convention", {
        condominium_id: details.id,
        convention_text: conventionText.trim() || null,
        internal_rules_text: internalRulesText.trim() || null,
      });
      notify("success", "Convenção e regimento interno atualizados.");
      load();
    } catch {
      notify("error", "Não foi possível salvar a convenção.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="Convenção">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Convenção e regimento interno
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Normas oficiais de convivência, assembleias e direitos e deveres do condomínio.
          </p>
        </div>

        {details?.convention_updated_at && (
          <span className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs text-[var(--muted)]">
            Atualizado em {formatUpdatedAt(details.convention_updated_at)}
          </span>
        )}
      </div>

      {!details ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Nenhum condomínio vinculado para exibição.
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-5">
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-xs">
            <h2 className="text-base font-semibold text-[var(--ink)]">Convenção do condomínio</h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Cláusulas principais da convenção registrada em cartório.
            </p>
            {isManagement ? (
              <textarea
                rows={8}
                value={conventionText}
                onChange={(e) => setConventionText(e.target.value)}
                placeholder="Insira ou cole aqui o texto da convenção do condomínio..."
                className="mt-4 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm leading-relaxed text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            ) : (
              <div className="mt-4 whitespace-pre-wrap rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-4 text-sm leading-relaxed text-[var(--ink2)]">
                {conventionText || "A convenção ainda não foi publicada pela gestão."}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-xs">
            <h2 className="text-base font-semibold text-[var(--ink)]">Regimento interno</h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Horários de silêncio, uso das áreas comuns, mudanças, obras e convivência.
            </p>
            {isManagement ? (
              <textarea
                rows={8}
                value={internalRulesText}
                onChange={(e) => setInternalRulesText(e.target.value)}
                placeholder="Insira aqui as regras do regimento interno..."
                className="mt-4 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm leading-relaxed text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            ) : (
              <div className="mt-4 whitespace-pre-wrap rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-4 text-sm leading-relaxed text-[var(--ink2)]">
                {internalRulesText || "O regimento interno ainda não foi publicado pela gestão."}
              </div>
            )}
          </section>

          {isManagement && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isOffline || saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saving ? "Salvando..." : "Publicar atualização"}
              </button>
            </div>
          )}
        </form>
      )}
    </AppShell>
  );
}
