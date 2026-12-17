"use client";

import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { CondominiumDetails } from "@/lib/types";
import { Building2, Save } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

export default function SistemaCondominioPage() {
  const { user, selectedCondominiumId, isManagement, isOffline, notify } = useAuth();

  const [details, setDetails] = useState<CondominiumDetails | null>(null);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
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
          setName(d.name);
          setCity(d.city);
          setCnpj(d.cnpj ?? "");
          setAddress(d.address ?? "");
          setPhone(d.phone ?? "");
          setEmail(d.email ?? "");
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
      await api.patch("/system/condominium", {
        condominium_id: details.id,
        name: name.trim(),
        city: city.trim(),
        cnpj: cnpj.trim() || null,
        address: address.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
      });
      notify("success", "Dados do condomínio atualizados com sucesso.");
      load();
    } catch {
      notify("error", "Não foi possível salvar os dados do condomínio.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="Condomínio">
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
            Dados do condomínio
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[var(--ink2)]">
          Informações institucionais, endereço, CNPJ e canais oficiais do condomínio.
        </p>
      </div>

      {!details ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Nenhum condomínio vinculado para exibição.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary KPIs */}
          <div className="grid gap-4 sm:grid-cols-3">
            <article className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xs">
              <p className="text-xs font-medium text-[var(--muted)]">Código</p>
              <p className="mt-1.5 font-mono text-lg font-bold text-[var(--ink)]">{details.code}</p>
            </article>
            <article className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xs">
              <p className="text-xs font-medium text-[var(--muted)]">Unidades cadastradas</p>
              <p className="mt-1.5 text-lg font-bold text-[var(--ink)]">{details.units_count}</p>
            </article>
            <article className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xs">
              <p className="text-xs font-medium text-[var(--muted)]">Áreas comuns</p>
              <p className="mt-1.5 text-lg font-bold text-[var(--ink)]">
                {details.common_areas_count}
              </p>
            </article>
          </div>

          <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-xs">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                    Nome do condomínio
                  </label>
                  <input
                    required
                    disabled={!isManagement}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Cidade</label>
                  <input
                    required
                    disabled={!isManagement}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] disabled:opacity-70"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">CNPJ</label>
                  <input
                    disabled={!isManagement}
                    value={cnpj}
                    onChange={(e) => setCnpj(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                    Telefone oficial
                  </label>
                  <input
                    disabled={!isManagement}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 3333-4444"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] disabled:opacity-70"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                    Endereço completo
                  </label>
                  <input
                    disabled={!isManagement}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Rua, número, bairro e CEP"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] disabled:opacity-70"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                    E-mail institucional
                  </label>
                  <input
                    type="email"
                    disabled={!isManagement}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contato@condominio.com.br"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] disabled:opacity-70"
                  />
                </div>
              </div>

              {isManagement && (
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isOffline || saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {saving ? "Salvando..." : "Salvar dados"}
                  </button>
                </div>
              )}
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
