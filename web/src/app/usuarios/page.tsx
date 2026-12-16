"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  ROLE_LABELS,
  type Condominium,
  type ManagedUser,
  type RoleName,
  type SystemRole,
} from "@/lib/types";
import axios from "axios";
import { Building2, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

export default function UsuariosPage() {
  const { user, isAdministrador, isOffline, notify, refreshUser } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<SystemRole[]>([]);
  const [condominiums, setCondominiums] = useState<Condominium[]>([]);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [condoModalOpen, setCondoModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleName>("morador");
  const [condominiumId, setCondominiumId] = useState<string>("");
  const [unitCode, setUnitCode] = useState("");

  const [condoName, setCondoName] = useState("");
  const [condoCode, setCondoCode] = useState("");
  const [condoCity, setCondoCity] = useState("");

  const load = useCallback(() => {
    if (!user || !isAdministrador) return;
    Promise.all([
      api.get<{ roles: SystemRole[]; data: ManagedUser[] }>("/users"),
      api.get<{ data: Condominium[] }>("/condominiums"),
    ])
      .then(([usersRes, condosRes]) => {
        setUsers(usersRes.data.data);
        setRoles(usersRes.data.roles);
        setCondominiums(condosRes.data.data);
      })
      .catch(() => {
        setUsers([]);
      });
  }, [user, isAdministrador]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateUser(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/users", {
        name,
        email,
        password,
        role,
        condominium_id: condominiumId ? Number(condominiumId) : null,
        unit_code: unitCode || null,
      });
      setUserModalOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      setUnitCode("");
      notify("success", "Usuário cadastrado com sucesso.");
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível cadastrar o usuário.";
      notify("error", msg);
    }
  }

  async function handleCreateCondo(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/condominiums", {
        name: condoName,
        code: condoCode,
        city: condoCity,
      });
      setCondoModalOpen(false);
      setCondoName("");
      setCondoCode("");
      setCondoCity("");
      notify("success", "Condomínio cadastrado com sucesso.");
      await refreshUser();
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível cadastrar o condomínio.";
      notify("error", msg);
    }
  }

  async function handleDeleteUser(target: ManagedUser) {
    if (!window.confirm(`Deseja remover o acesso de ${target.name} (${target.email})?`)) {
      return;
    }
    try {
      await api.delete(`/users/${target.id}`);
      notify("success", "Usuário removido.");
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível remover o usuário.";
      notify("error", msg);
    }
  }

  const needsCondo = role === "sindico" || role === "morador";

  return (
    <AppShell
      title="Usuários e Perfis"
      subtitle="Área exclusiva do Administrador (perfil full) para cadastrar pessoas e atribuir perfis de acesso."
      action={
        isAdministrador ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isOffline}
              onClick={() => setCondoModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)] disabled:opacity-50"
            >
              <Building2 className="h-4 w-4" />
              Novo condomínio
            </button>
            <button
              type="button"
              disabled={isOffline}
              onClick={() => setUserModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              Cadastrar pessoa
            </button>
          </div>
        ) : null
      }
    >
      {!isAdministrador ? (
        <div className="rounded-2xl border border-[var(--red)]/30 bg-[#FCECEE] p-6 text-sm text-[var(--red)]">
          Acesso restrito ao perfil <strong>Administrador</strong>.
        </div>
      ) : (
        <>
          <section aria-label="Perfis do sistema" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map((r) => (
              <article
                key={r.name}
                className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xs"
              >
                <div className="flex items-center gap-2 text-[var(--accent)]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <h2 className="text-sm font-semibold text-[var(--ink)]">{r.label}</h2>
                </div>
                <p className="mt-1.5 text-xs text-[var(--muted)]">{r.description}</p>
              </article>
            ))}
          </section>

          <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
            <h2 className="mb-4 text-base font-semibold text-[var(--ink)]">
              Pessoas cadastradas ({users.length})
            </h2>
            {users.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--muted)]">
                Nenhuma pessoa cadastrada ainda.
              </p>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">{u.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {u.email}
                        {u.condominium ? ` · ${u.condominium.name}` : " · Escopo global"}
                        {u.unit ? ` · ${u.unit.code}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">
                        {u.roles.map((r) => ROLE_LABELS[r] ?? r).join(", ")}
                      </span>
                      {u.id !== user?.id && (
                        <button
                          type="button"
                          disabled={isOffline}
                          onClick={() => handleDeleteUser(u)}
                          aria-label={`Remover ${u.name}`}
                          className="rounded-lg border border-[var(--red)]/30 p-1.5 text-[var(--red)] hover:bg-[#FCECEE] disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <Modal open={userModalOpen} title="Cadastrar pessoa e perfil de acesso" onClose={() => setUserModalOpen(false)}>
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Nome completo</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Senha inicial</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Perfil</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as RoleName)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              <option value="administrador">Administrador (Perfil Full)</option>
              <option value="administradora_condominio">Administradora do Condomínio</option>
              <option value="sindico">Síndico</option>
              <option value="morador">Morador</option>
            </select>
          </div>
          {needsCondo && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Condomínio</label>
                <select
                  required
                  value={condominiumId}
                  onChange={(e) => setCondominiumId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  <option value="">Selecione um condomínio</option>
                  {condominiums.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>
              {role === "morador" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                    Unidade (opcional)
                  </label>
                  <input
                    value={unitCode}
                    onChange={(e) => setUnitCode(e.target.value)}
                    placeholder="Ex.: Bloco A - 302"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
                  />
                </div>
              )}
            </>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              Salvar cadastro
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={condoModalOpen} title="Cadastrar condomínio" onClose={() => setCondoModalOpen(false)}>
        <form onSubmit={handleCreateCondo} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Nome</label>
            <input
              required
              value={condoName}
              onChange={(e) => setCondoName(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Código</label>
            <input
              required
              value={condoCode}
              onChange={(e) => setCondoCode(e.target.value)}
              placeholder="Ex.: COND-01"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Cidade</label>
            <input
              required
              value={condoCity}
              onChange={(e) => setCondoCity(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCondoModalOpen(false)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              Cadastrar
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
