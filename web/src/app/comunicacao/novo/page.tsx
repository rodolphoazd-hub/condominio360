"use client";

import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import axios from "axios";
import {
  ArrowLeft,
  Building2,
  Check,
  Info,
  Mail,
  Send,
  Smartphone,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

interface AnnouncementTemplate {
  key: string;
  label: string;
  title: string;
  body: string;
  category: string;
}

const ANNOUNCEMENT_TEMPLATES: AnnouncementTemplate[] = [
  {
    key: "assembleia",
    label: "Convocação de assembleia",
    title: "Convocação de Assembleia Geral",
    body: "Convocamos todos os condôminos para a Assembleia Geral que será realizada no dia [data], às [hora] (1ª chamada) e às [hora] (2ª chamada), no(a) [local]. Pauta principal: [assuntos]. Sua participação é fundamental.",
    category: "Assembleia",
  },
  {
    key: "dedetizacao",
    label: "Dedetização",
    title: "Dedetização das áreas comuns",
    body: "Informamos que será realizada a dedetização preventiva nas áreas comuns no dia [data], das [hora] às [hora]. Recomendamos manter portas e janelas fechadas e evitar a circulação de crianças e pets nos locais tratados.",
    category: "Manutenção",
  },
  {
    key: "falta_agua",
    label: "Falta de água",
    title: "Interrupção no fornecimento de água",
    body: "Haverá interrupção no fornecimento de água no dia [data], das [hora] às [hora], para [motivo]. Recomendamos reservar água para o período.",
    category: "Manutenção",
  },
  {
    key: "festa",
    label: "Festa do condomínio",
    title: "Confraternização do condomínio",
    body: "Convidamos todos os moradores para a nossa confraternização no dia [data], a partir das [hora], no(a) [local]. Traga sua família e participe desse momento de integração!",
    category: "Eventos",
  },
  {
    key: "elevador",
    label: "Manutenção de elevador",
    title: "Manutenção preventiva dos elevadores",
    body: "A equipe técnica realizará a manutenção preventiva dos elevadores no dia [data], das [hora] às [hora]. Durante o serviço, um elevador poderá ficar temporariamente indisponível.",
    category: "Manutenção",
  },
  {
    key: "fachada",
    label: "Obra na fachada",
    title: "Serviço de manutenção na fachada",
    body: "Informamos que haverá execução de serviços na fachada no período de [data inicial] a [data final], das [hora] às [hora]. Solicitamos atenção redobrada ao circular próximo às áreas isoladas e manter as janelas protegidas.",
    category: "Obras",
  },
  {
    key: "seguranca",
    label: "Segurança",
    title: "Orientações importantes de segurança",
    body: "Reforçamos a importância de aguardar o fechamento completo dos portões ao entrar ou sair do condomínio e de comunicar à portaria qualquer movimentação atípica. A segurança coletiva depende da colaboração de todos.",
    category: "Segurança",
  },
];

const CATEGORIES = [
  "Aviso geral",
  "Manutenção",
  "Assembleia",
  "Segurança",
  "Obras",
  "Eventos",
  "Financeiro",
];

const ROLE_OPTIONS = [
  { value: "morador", label: "Moradores" },
  { value: "sindico", label: "Síndico" },
  { value: "administradora_condominio", label: "Administradora" },
];

interface AudiencePreview {
  units_count: number;
  people_count: number;
  emails_count: number;
  available_blocks: string[];
}

function formatTodayLong(): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function formatCurrentTime(): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

export default function NovoComunicadoPage() {
  const router = useRouter();
  const {
    user,
    selectedCondominiumId,
    canSwitchCondominium,
    hasPermission,
    isOffline,
    notify,
  } = useAuth();

  const canManage = hasPermission("announcements.manage");

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("Aviso geral");

  const [targetType, setTargetType] = useState<"all" | "blocks" | "roles">("all");
  const [selectedBlocks, setSelectedBlocks] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>(["morador"]);

  const [channelApp, setChannelApp] = useState(true);
  const [channelEmail, setChannelEmail] = useState(true);
  const [requireConfirmation, setRequireConfirmation] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");

  const [audience, setAudience] = useState<AudiencePreview>({
    units_count: 0,
    people_count: 0,
    emails_count: 0,
    available_blocks: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [previewClock] = useState(() => formatCurrentTime());
  const [todayLabel] = useState(() => formatTodayLong());

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominium?.id || user?.condominiums[0]?.id || 0;

  const activeCondoName =
    user?.condominiums.find((c) => c.id === effectiveCondominiumId)?.name ??
    user?.condominium?.name ??
    "Condo360";

  useEffect(() => {
    if (!user || !canManage || effectiveCondominiumId <= 0) return;
    api
      .get<AudiencePreview>("/announcements/audience-preview", {
        params: {
          condominium_id: effectiveCondominiumId,
          target_type: targetType,
          target_blocks: targetType === "blocks" ? selectedBlocks : undefined,
          target_roles: targetType === "roles" ? selectedRoles : undefined,
        },
      })
      .then((res) => setAudience(res.data))
      .catch(() => {
        setAudience({ units_count: 0, people_count: 0, emails_count: 0, available_blocks: [] });
      });
  }, [user, canManage, effectiveCondominiumId, targetType, selectedBlocks, selectedRoles]);

  function handleApplyTemplate(templateKey: string) {
    setSelectedTemplate(templateKey);
    const tpl = ANNOUNCEMENT_TEMPLATES.find((item) => item.key === templateKey);
    if (!tpl) return;
    setTitle(tpl.title);
    setBody(tpl.body);
    setCategory(tpl.category);
  }

  function toggleBlock(block: string) {
    setSelectedBlocks((prev) =>
      prev.includes(block) ? prev.filter((item) => item !== block) : [...prev, block],
    );
  }

  function toggleRole(role: string) {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((item) => item !== role) : [...prev, role],
    );
  }

  async function handlePublish(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !body.trim()) {
      notify("error", "Preencha o título e o texto do comunicado.");
      return;
    }

    const channels = [
      ...(channelApp ? (["app"] as const) : []),
      ...(channelEmail ? (["email"] as const) : []),
    ];

    if (channels.length === 0) {
      notify("error", "Selecione ao menos um canal de envio (App ou E-mail).");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/announcements", {
        condominium_id: effectiveCondominiumId,
        title: title.trim(),
        body: body.trim(),
        category,
        audience: "all",
        target_type: targetType,
        target_blocks: targetType === "blocks" ? selectedBlocks : null,
        target_roles: targetType === "roles" ? selectedRoles : null,
        channels,
        pinned,
        require_read_confirmation: requireConfirmation,
        scheduled_at: scheduleEnabled && scheduledAt ? scheduledAt : null,
      });

      notify(
        "success",
        scheduleEnabled && scheduledAt
          ? "Comunicado agendado com sucesso."
          : "Comunicado publicado com sucesso.",
      );
      router.push("/comunicacao");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível publicar o comunicado.";
      notify("error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="Novo comunicado">
      {!canManage ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Você não tem permissão para publicar comunicados.
        </div>
      ) : (
        <form onSubmit={handlePublish}>
          {/* Breadcrumb + Top Header */}
          <div className="mb-6">
            <p className="text-xs text-[var(--muted)]">
              <Link href="/comunicacao" className="hover:text-[var(--accent)] hover:underline">
                Convivência
              </Link>{" "}
              /{" "}
              <Link href="/comunicacao" className="hover:text-[var(--accent)] hover:underline">
                Comunicados
              </Link>{" "}
              / <span className="font-medium text-[var(--ink2)]">Novo</span>
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Link
                  href="/comunicacao"
                  aria-label="Voltar para comunicados"
                  className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--ink2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
                    Novo comunicado
                  </h1>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Para os moradores de{" "}
                    <strong className="font-semibold text-[var(--ink2)]">{activeCondoName}</strong>.
                    Os destinatários são calculados pelos vínculos ativos de cada unidade.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/comunicacao"
                  className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-4 py-2 text-xs font-semibold text-[var(--ink2)] transition hover:border-[var(--ink2)] hover:text-[var(--ink)]"
                >
                  Cancelar
                </Link>
                <button
                  type="submit"
                  disabled={isOffline || submitting || effectiveCondominiumId <= 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {submitting
                    ? "Publicando..."
                    : scheduleEnabled && scheduledAt
                      ? "Agendar envio"
                      : "Publicar agora"}
                </button>
              </div>
            </div>
          </div>

          {/* Main 2-column grid */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN: Form Sections */}
            <div className="space-y-5 lg:col-span-7">
              {/* Card 1: Conteúdo */}
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
                  <h2 className="text-sm font-semibold text-[var(--ink)]">Conteúdo</h2>
                  <select
                    aria-label="Usar um modelo de comunicado"
                    value={selectedTemplate}
                    onChange={(e) => handleApplyTemplate(e.target.value)}
                    className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="">Usar um modelo...</option>
                    {ANNOUNCEMENT_TEMPLATES.map((tpl) => (
                      <option key={tpl.key} value={tpl.key}>
                        {tpl.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-4 space-y-4">
                  {canSwitchCondominium && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                        Condomínio
                      </label>
                      <select
                        value={effectiveCondominiumId}
                        onChange={(e) => {
                          setCondominiumId(Number(e.target.value));
                          setSelectedBlocks([]);
                        }}
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        {user?.condominiums.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="announcement-title"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Título
                    </label>
                    <input
                      id="announcement-title"
                      required
                      maxLength={80}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ex.: Interrupção no fornecimento de água"
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      {title.length}/80 caracteres · aparece na notificação
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="announcement-body"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Texto
                    </label>
                    <textarea
                      id="announcement-body"
                      required
                      rows={5}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Escreva a mensagem completa para os moradores ou selecione um modelo acima..."
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="announcement-category"
                      className="mb-1 block text-xs font-medium text-[var(--ink2)]"
                    >
                      Categoria
                    </label>
                    <select
                      id="announcement-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none sm:w-64"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {/* Card 2: Para quem */}
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Para quem</h2>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Segmente por torre/bloco ou por perfil do morador
                </p>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { value: "all", label: "Todos os moradores" },
                      { value: "blocks", label: "Torres ou blocos" },
                      { value: "roles", label: "Por perfil" },
                    ] as const
                  ).map((opt) => {
                    const active = targetType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setTargetType(opt.value)}
                        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--ink)]"
                            : "border-[var(--line)] bg-[var(--paper)] text-[var(--ink2)] hover:border-[var(--accent)]/50"
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? "border-[var(--accent)] bg-[var(--paper)]"
                              : "border-[var(--muted)]/50"
                          }`}
                        >
                          {active && (
                            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {targetType === "blocks" && (
                  <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-3.5">
                    <p className="mb-2 text-xs font-medium text-[var(--ink2)]">
                      Selecione os blocos/torres:
                    </p>
                    {audience.available_blocks.length === 0 ? (
                      <p className="text-xs text-[var(--muted)]">
                        Nenhum bloco cadastrado nas unidades deste condomínio ainda.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {audience.available_blocks.map((block) => {
                          const checked = selectedBlocks.includes(block);
                          return (
                            <button
                              key={block}
                              type="button"
                              onClick={() => toggleBlock(block)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                                checked
                                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                                  : "border-[var(--line)] bg-[var(--paper)] text-[var(--ink2)]"
                              }`}
                            >
                              {block}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {targetType === "roles" && (
                  <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-3.5">
                    <p className="mb-2 text-xs font-medium text-[var(--ink2)]">
                      Selecione os perfis destinatários:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {ROLE_OPTIONS.map((opt) => {
                        const checked = selectedRoles.includes(opt.value);
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => toggleRole(opt.value)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                              checked
                                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                                : "border-[var(--line)] bg-[var(--paper)] text-[var(--ink2)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Real audience metrics */}
                <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-[var(--bg)] p-4">
                  <div>
                    <p className="text-[11px] font-medium text-[var(--muted)]">Unidades</p>
                    <p className="mt-1 text-xl font-bold text-[var(--ink)]">
                      {audience.units_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[var(--muted)]">Pessoas</p>
                    <p className="mt-1 text-xl font-bold text-[var(--ink)]">
                      {audience.people_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[var(--muted)]">Com e-mail</p>
                    <p className="mt-1 text-xl font-bold text-[var(--ink)]">
                      {audience.emails_count}
                    </p>
                  </div>
                </div>
              </section>

              {/* Card 3: Como enviar */}
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Como enviar</h2>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setChannelApp((prev) => !prev)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      channelApp
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]/40"
                        : "border-[var(--line)] bg-[var(--paper)]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                        channelApp
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "border border-[var(--muted)]/50"
                      }`}
                    >
                      {channelApp && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                        <Smartphone className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        App
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                        Notificação no celular e portal
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setChannelEmail((prev) => !prev)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      channelEmail
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]/40"
                        : "border-[var(--line)] bg-[var(--paper)]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                        channelEmail
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "border border-[var(--muted)]/50"
                      }`}
                    >
                      {channelEmail && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                        <Mail className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        E-mail
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                        Para quem aceitou comunicação
                      </p>
                    </div>
                  </button>
                </div>

                <div className="mt-4 divide-y divide-[var(--line)]">
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink)]">
                        Exigir confirmação de leitura
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                        O morador toca em &ldquo;Li e estou ciente&rdquo;. Quem não confirmar recebe
                        lembrete.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={requireConfirmation}
                      aria-label="Exigir confirmação de leitura"
                      onClick={() => setRequireConfirmation((prev) => !prev)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                        requireConfirmation ? "bg-[var(--accent)]" : "bg-[var(--track)]"
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition ${
                          requireConfirmation ? "translate-x-5.5" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink)]">Fixar no topo do app</p>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                        Fica em destaque até ser desafixado.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={pinned}
                      aria-label="Fixar no topo do app"
                      onClick={() => setPinned((prev) => !prev)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                        pinned ? "bg-[var(--accent)]" : "bg-[var(--track)]"
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition ${
                          pinned ? "translate-x-5.5" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="py-3.5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold text-[var(--ink)]">Agendar envio</p>
                        <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                          Sai automaticamente na data e hora escolhidas.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={scheduleEnabled}
                        aria-label="Agendar envio"
                        onClick={() => setScheduleEnabled((prev) => !prev)}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                          scheduleEnabled ? "bg-[var(--accent)]" : "bg-[var(--track)]"
                        }`}
                      >
                        <span
                          className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition ${
                            scheduleEnabled ? "translate-x-5.5" : "translate-x-0.5"
                          }`}
                        />
                      </button>
                    </div>

                    {scheduleEnabled && (
                      <div className="mt-3">
                        <input
                          type="datetime-local"
                          required={scheduleEnabled}
                          value={scheduledAt}
                          onChange={(e) => setScheduledAt(e.target.value)}
                          className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Bottom Action Row */}
              <div className="flex justify-end gap-2">
                <Link
                  href="/comunicacao"
                  className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-4 py-2 text-xs font-semibold text-[var(--ink2)] transition hover:text-[var(--ink)]"
                >
                  Cancelar
                </Link>
                <button
                  type="submit"
                  disabled={isOffline || submitting || effectiveCondominiumId <= 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {submitting
                    ? "Publicando..."
                    : scheduleEnabled && scheduledAt
                      ? "Agendar envio"
                      : "Publicar agora"}
                </button>
              </div>
            </div>

            {/* RIGHT COLUMN: Live Previews */}
            <div className="space-y-5 lg:col-span-5">
              {/* Mobile Lock Screen Preview */}
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Prévia da notificação</h2>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Como aparece na tela bloqueada do celular
                </p>

                <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#0F656B] via-[#0E515E] to-[#102D45] p-5 text-white">
                  <p className="text-center text-2xl font-bold tracking-tight">{previewClock}</p>

                  <div className="mt-3 rounded-xl bg-white/95 p-3.5 text-[#142D42] shadow-md">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-wider text-[#486072] uppercase">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-[#0B8988]" aria-hidden="true" />
                        CONDO360
                      </span>
                      <span className="font-normal normal-case text-[#748597]">agora</span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-[#142D42]">
                      {title.trim() || "Título do comunicado"}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[#486072]">
                      Novo comunicado de {activeCondoName}:{" "}
                      {title.trim() || "Escreva um título para visualizar a prévia."}
                    </p>
                  </div>
                </div>
              </section>

              {/* E-mail Preview */}
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Prévia do e-mail</h2>

                <div className="mt-3 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg)]/40">
                  <div className="border-b border-[var(--line)] bg-[var(--bg)] px-4 py-2.5 text-[11px] text-[var(--muted)]">
                    De:{" "}
                    <span className="font-medium text-[var(--ink2)]">
                      {activeCondoName} &lt;comunicacao@condo360.com&gt;
                    </span>
                  </div>
                  <div className="bg-[var(--paper)] p-4">
                    <div className="flex items-center gap-2 border-b border-[var(--line)] pb-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-semibold text-[var(--ink)]">
                        {activeCondoName}
                      </span>
                    </div>

                    <h3 className="mt-3 text-sm font-bold text-[var(--ink)]">
                      {title.trim() || "Título do comunicado"}
                    </h3>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[var(--ink2)]">
                      {body.trim() ||
                        "O texto completo do comunicado aparecerá aqui conforme você digita ou escolhe um modelo pré-escrito."}
                    </p>

                    <p className="mt-4 border-t border-[var(--line)] pt-3 text-[10px] leading-relaxed text-[var(--muted)]">
                      {user?.name ?? "Gestão"} · {todayLabel}. Você recebe este e-mail por ser
                      morador de {activeCondoName}.
                    </p>
                  </div>
                </div>
              </section>

              {/* Resumo do envio */}
              <section className="rounded-2xl border border-[var(--banner-border)] bg-[var(--banner-bg)] p-4">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--ink)]">Resumo do envio</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ink2)]">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        {audience.people_count} pessoa(s) em {audience.units_count} unidade(s)
                      </span>
                      {channelApp && (
                        <span className="rounded-md bg-[var(--paper)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink)] ring-1 ring-[var(--line)]">
                          App
                        </span>
                      )}
                      {channelEmail && (
                        <span className="rounded-md bg-[var(--paper)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink)] ring-1 ring-[var(--line)]">
                          E-mail
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </form>
      )}
    </AppShell>
  );
}
