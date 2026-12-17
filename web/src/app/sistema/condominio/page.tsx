"use client";

import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { CondominiumDetails } from "@/lib/types";
import axios from "axios";
import { Building2, Check, RotateCcw, Save } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

const BRAZILIAN_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

const UTILITY_OPTIONS = [
  { key: "agua", label: "Água" },
  { key: "gas", label: "Gás" },
  { key: "energia", label: "Energia" },
] as const;

interface CondoFormState {
  name: string;
  short_name: string;
  cnpj: string;
  building_type: CondominiumDetails["building_type"];
  municipal_registration: string;
  land_area_m2: string;
  address: string;
  zip_code: string;
  city: string;
  state: string;
  ibge_code: string;
  contact_name: string;
  email: string;
  phone: string;
  billing_due_day: string;
  reserve_fund_percent: string;
  individual_utilities: string[];
}

function toFormState(d: CondominiumDetails): CondoFormState {
  return {
    name: d.name ?? "",
    short_name: d.short_name ?? "",
    cnpj: d.cnpj ?? "",
    building_type: d.building_type ?? "vertical",
    municipal_registration: d.municipal_registration ?? "",
    land_area_m2: d.land_area_m2 !== null ? String(d.land_area_m2) : "",
    address: d.address ?? "",
    zip_code: d.zip_code ?? "",
    city: d.city ?? "",
    state: d.state ?? "",
    ibge_code: d.ibge_code ?? "",
    contact_name: d.contact_name ?? "",
    email: d.email ?? "",
    phone: d.phone ?? "",
    billing_due_day: d.billing_due_day !== null ? String(d.billing_due_day) : "",
    reserve_fund_percent: d.reserve_fund_percent !== null ? String(d.reserve_fund_percent) : "",
    individual_utilities: Array.isArray(d.individual_utilities) ? [...d.individual_utilities] : [],
  };
}

function getPorteInfo(unitsCount: number): { short: string; full: string } {
  if (unitsCount <= 60) return { short: "Pequeno", full: "Pequeno (até 60)" };
  if (unitsCount <= 150) return { short: "Médio", full: "Médio (61 a 150)" };
  return { short: "Grande", full: "Grande (acima de 150)" };
}

function formatClientSince(iso: string | null): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsed);
}

export default function SistemaCondominioPage() {
  const { user, selectedCondominiumId, isManagement, canManageMatrix, isOffline, notify } =
    useAuth();

  const cnpjInputRef = useRef<HTMLInputElement | null>(null);

  const [details, setDetails] = useState<CondominiumDetails | null>(null);
  const [initialForm, setInitialForm] = useState<CondoFormState | null>(null);
  const [form, setForm] = useState<CondoFormState>({
    name: "",
    short_name: "",
    cnpj: "",
    building_type: "vertical",
    municipal_registration: "",
    land_area_m2: "",
    address: "",
    zip_code: "",
    city: "",
    state: "",
    ibge_code: "",
    contact_name: "",
    email: "",
    phone: "",
    billing_due_day: "",
    reserve_fund_percent: "",
    individual_utilities: [],
  });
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
          const mapped = toFormState(d);
          setInitialForm(mapped);
          setForm(mapped);
        }
      })
      .catch(() => setDetails(null));
  }, [user, selectedCondominiumId]);

  useEffect(() => {
    load();
  }, [load]);

  const isDirty = initialForm !== null && JSON.stringify(form) !== JSON.stringify(initialForm);

  function updateField<K extends keyof CondoFormState>(key: K, value: CondoFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleUtility(key: string) {
    if (!isManagement) return;
    setForm((prev) => ({
      ...prev,
      individual_utilities: prev.individual_utilities.includes(key)
        ? prev.individual_utilities.filter((item) => item !== key)
        : [...prev.individual_utilities, key],
    }));
  }

  function handleDiscard() {
    if (initialForm) {
      setForm(initialForm);
    }
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!details || !isManagement) return;
    setSaving(true);
    try {
      const res = await api.patch<{ data: CondominiumDetails }>("/system/condominium", {
        condominium_id: details.id,
        name: form.name.trim(),
        short_name: form.short_name.trim() || null,
        cnpj: form.cnpj.trim() || null,
        building_type: form.building_type,
        municipal_registration: form.municipal_registration.trim() || null,
        land_area_m2: form.land_area_m2 !== "" ? Number(form.land_area_m2) : null,
        address: form.address.trim() || null,
        zip_code: form.zip_code.trim() || null,
        city: form.city.trim(),
        state: form.state || null,
        ibge_code: form.ibge_code.trim() || null,
        contact_name: form.contact_name.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        billing_due_day: form.billing_due_day !== "" ? Number(form.billing_due_day) : null,
        reserve_fund_percent:
          form.reserve_fund_percent !== "" ? Number(form.reserve_fund_percent) : null,
        individual_utilities: form.individual_utilities,
      });

      const updated = res.data.data;
      setDetails(updated);
      const mapped = toFormState(updated);
      setInitialForm(mapped);
      setForm(mapped);
      notify("success", "Dados cadastrais do condomínio salvos com sucesso.");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível salvar os dados do condomínio.";
      notify("error", msg);
    } finally {
      setSaving(false);
    }
  }

  const porte = getPorteInfo(details?.units_count ?? 0);
  const isProfileComplete = Boolean(form.name.trim() && form.city.trim());

  return (
    <AppShell title="Condomínio">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[26px]">
          Condomínio
        </h1>
        <p className="mt-1 text-xs text-[var(--muted)] sm:text-sm">
          Dados cadastrais de{" "}
          <strong className="font-semibold text-[var(--ink)]">
            {details?.name ?? "seu condomínio"}
          </strong>
          . Eles aparecem nos boletos, na prestação de contas e no app do morador.
        </p>
      </div>

      {!details ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Nenhum condomínio vinculado para exibição.
        </div>
      ) : (
        <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Structured Sections */}
          <div className="space-y-5 lg:col-span-8">
            {/* Section 1: Identificação */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
              <div className="border-b border-[var(--line)] pb-3.5">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Identificação</h2>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Como o condomínio aparece para moradores e bancos
                </p>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="condo-name"
                    className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                  >
                    Nome completo
                  </label>
                  <input
                    id="condo-name"
                    required
                    disabled={!isManagement}
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="condo-short-name"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Nome curto
                    </label>
                    <input
                      id="condo-short-name"
                      maxLength={24}
                      disabled={!isManagement}
                      value={form.short_name}
                      onChange={(e) => updateField("short_name", e.target.value)}
                      placeholder={form.name.slice(0, 24)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    />
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      {form.short_name.length}/24 · usado no menu e no app
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="condo-cnpj"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      CNPJ
                    </label>
                    <input
                      ref={cnpjInputRef}
                      id="condo-cnpj"
                      disabled={!isManagement}
                      value={form.cnpj}
                      onChange={(e) => updateField("cnpj", e.target.value)}
                      placeholder="00.000.000/0001-00"
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    />
                    {!form.cnpj && isManagement && (
                      <p className="mt-1 text-[11px] text-[var(--muted)]">
                        O condomínio ainda não tem CNPJ.{" "}
                        <button
                          type="button"
                          onClick={() => cnpjInputRef.current?.focus()}
                          className="font-medium text-[var(--accent)] hover:underline"
                        >
                          Informar o CNPJ
                        </button>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="condo-type"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Tipo
                    </label>
                    <select
                      id="condo-type"
                      disabled={!isManagement}
                      value={form.building_type}
                      onChange={(e) =>
                        updateField(
                          "building_type",
                          e.target.value as CondominiumDetails["building_type"],
                        )
                      }
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    >
                      <option value="vertical">Vertical (prédios)</option>
                      <option value="horizontal">Horizontal (casas)</option>
                      <option value="misto">Misto (torres e casas)</option>
                      <option value="comercial">Comercial</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                      Porte
                    </label>
                    <input
                      readOnly
                      disabled
                      value={porte.full}
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--track)]/60 px-3.5 py-2 text-sm text-[var(--ink2)]"
                    />
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      Pelas {details.units_count} unidade(s) ativa(s)
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="condo-municipal"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Inscrição municipal
                    </label>
                    <input
                      id="condo-municipal"
                      disabled={!isManagement}
                      value={form.municipal_registration}
                      onChange={(e) => updateField("municipal_registration", e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="condo-area"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Área do terreno (m²)
                    </label>
                    <input
                      id="condo-area"
                      type="number"
                      step="0.01"
                      min="0"
                      disabled={!isManagement}
                      value={form.land_area_m2}
                      onChange={(e) => updateField("land_area_m2", e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    />
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      Usada na entrada de fração em m²
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Endereço */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
              <div className="border-b border-[var(--line)] pb-3.5">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Endereço</h2>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="condo-address"
                    className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                  >
                    Logradouro, número e bairro
                  </label>
                  <input
                    id="condo-address"
                    disabled={!isManagement}
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="Ex.: Av. Atlântica, 1500 — Copacabana"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="condo-zip"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      CEP
                    </label>
                    <input
                      id="condo-zip"
                      disabled={!isManagement}
                      value={form.zip_code}
                      onChange={(e) => updateField("zip_code", e.target.value)}
                      placeholder="00000-000"
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    />
                  </div>

                  <div className="sm:col-span-6">
                    <label
                      htmlFor="condo-city"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Cidade
                    </label>
                    <input
                      id="condo-city"
                      required
                      disabled={!isManagement}
                      value={form.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="condo-state"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      UF
                    </label>
                    <select
                      id="condo-state"
                      disabled={!isManagement}
                      value={form.state}
                      onChange={(e) => updateField("state", e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-2.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    >
                      <option value="">—</option>
                      {BRAZILIAN_STATES.map((uf) => (
                        <option key={uf} value={uf}>
                          {uf}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="sm:w-1/2">
                  <label
                    htmlFor="condo-ibge"
                    className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                  >
                    Código IBGE do município
                  </label>
                  <input
                    id="condo-ibge"
                    disabled={!isManagement}
                    value={form.ibge_code}
                    onChange={(e) => updateField("ibge_code", e.target.value)}
                    placeholder="Ex.: 3304557"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                  />
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    Feriados municipais e ISS dependem dele
                  </p>
                </div>
              </div>
            </section>

            {/* Section 3: Contato */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
              <div className="border-b border-[var(--line)] pb-3.5">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Contato</h2>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="condo-contact-name"
                    className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                  >
                    Nome
                  </label>
                  <input
                    id="condo-contact-name"
                    disabled={!isManagement}
                    value={form.contact_name}
                    onChange={(e) => updateField("contact_name", e.target.value)}
                    placeholder="Responsável pelo contato"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                  />
                </div>

                <div>
                  <label
                    htmlFor="condo-email"
                    className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                  >
                    E-mail
                  </label>
                  <input
                    id="condo-email"
                    type="email"
                    disabled={!isManagement}
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="contato@condominio.com.br"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                  />
                </div>

                <div>
                  <label
                    htmlFor="condo-phone"
                    className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                  >
                    Telefone
                  </label>
                  <input
                    id="condo-phone"
                    disabled={!isManagement}
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="(21) 3333-4444"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                  />
                </div>
              </div>
            </section>

            {/* Section 4: Cobrança e fundos */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--line)] pb-3.5">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ink)]">Cobrança e fundos</h2>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Regras da convenção vigente; valem a partir da próxima geração de cobranças
                  </p>
                </div>
                <Link
                  href="/sistema/convencao"
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Mudar na Convenção
                </Link>
              </div>

              <div className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="condo-due-day"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Dia de vencimento
                    </label>
                    <input
                      id="condo-due-day"
                      type="number"
                      min={1}
                      max={28}
                      disabled={!isManagement}
                      value={form.billing_due_day}
                      onChange={(e) => updateField("billing_due_day", e.target.value)}
                      placeholder="—"
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    />
                    <p className="mt-1 text-[11px] text-[var(--muted)]">Entre 1 e 28.</p>
                  </div>

                  <div>
                    <label
                      htmlFor="condo-reserve"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Fundo de reserva (% sobre a ordinária)
                    </label>
                    <input
                      id="condo-reserve"
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      disabled={!isManagement}
                      value={form.reserve_fund_percent}
                      onChange={(e) => updateField("reserve_fund_percent", e.target.value)}
                      placeholder="—"
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-70"
                    />
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      Usual: 5% a 10%, conforme a convenção.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[var(--ink2)]">
                      Utilidades medidas individualmente
                    </p>
                    {canManageMatrix && (
                      <Link
                        href="/matriz"
                        className="text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        Mudar em Matriz
                      </Link>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    {UTILITY_OPTIONS.map((util) => {
                      const checked = form.individual_utilities.includes(util.key);
                      return (
                        <button
                          key={util.key}
                          type="button"
                          disabled={!isManagement}
                          onClick={() => toggleUtility(util.key)}
                          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)] disabled:opacity-70"
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full transition ${
                              checked
                                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                                : "border border-[var(--muted)]/50 bg-[var(--bg)]"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                          </span>
                          {util.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Bottom Save / Discard Bar */}
            {isManagement && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--paper)] px-5 py-3.5 shadow-xs">
                <span className="text-xs text-[var(--muted)]">
                  {isDirty ? "Você tem alterações não salvas" : "Tudo salvo"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!isDirty || saving}
                    onClick={handleDiscard}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-xs font-semibold text-[var(--ink2)] transition hover:text-[var(--ink)] disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Descartar
                  </button>
                  <button
                    type="submit"
                    disabled={!isDirty || isOffline || saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-40"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    {saving ? "Salvando..." : "Salvar dados"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Resumo + Estrutura */}
          <div className="space-y-5 lg:col-span-4">
            {/* Resumo Card */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Resumo</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    isProfileComplete
                      ? "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]"
                      : "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]"
                  }`}
                >
                  {isProfileComplete ? "Completo" : "Incompleto"}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--ink)]">
                    {form.short_name.trim() || form.name || details.name}
                  </p>
                  <p className="truncate text-[11px] text-[var(--muted)]">
                    {form.city || details.city}
                    {form.state ? `/${form.state}` : ""}
                    {details.created_at ? ` · cliente desde ${formatClientSince(details.created_at)}` : ""}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-[var(--line)] pt-4">
                <div>
                  <p className="text-[11px] text-[var(--muted)]">Administradora</p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-[var(--ink)]">
                    {details.administradora_name || "Autogestão"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted)]">Síndico</p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-[var(--ink)]">
                    {details.sindico_name || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted)]">Unidades</p>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
                    {details.units_count}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted)]">Vencimento</p>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
                    {form.billing_due_day ? `Dia ${form.billing_due_day}` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted)]">Fundo de reserva</p>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
                    {form.reserve_fund_percent ? `${form.reserve_fund_percent}%` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted)]">Porte</p>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]">{porte.short}</p>
                </div>
              </div>
            </section>

            {/* Estrutura Card */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-[var(--ink)]">Estrutura</h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {details.blocks_summary.length} bloco(s) · {details.units_count} unidade(s)
              </p>

              {details.blocks_summary.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-[var(--line)] p-4 text-center text-xs text-[var(--muted)]">
                  Nenhuma unidade cadastrada ainda.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[var(--line)]">
                  {details.blocks_summary.map((item) => (
                    <li
                      key={item.block}
                      className="flex items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[var(--ink)]">{item.block}</p>
                        <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {details.floors_per_block && details.units_per_floor
                            ? `${details.floors_per_block} andares · ${details.units_per_floor} por andar`
                            : `${item.units_count} unidade(s) ativa(s)`}
                        </p>
                      </div>
                      <span className="font-semibold text-[var(--ink)]">{item.units_count} un.</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </form>
      )}
    </AppShell>
  );
}
