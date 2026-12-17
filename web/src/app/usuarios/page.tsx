"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  ROLE_LABELS,
  type AclCatalogGroup,
  type AclRolePermissions,
  type Condominium,
  type ManagedUser,
  type RoleName,
  type SystemRole,
} from "@/lib/types";
import axios from "axios";
import { Building2, KeyRound, Save, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

export default function UsuariosPage() {
  const { user, isAdministrador, isOffline, notify, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<"users" | "acl">("users");

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<SystemRole[]>([]);
  const [condominiums, setCondominiums] = useState<Condominium[]>([]);
  const [aclCatalog, setAclCatalog] = useState<AclCatalogGroup[]>([]);
  const [aclRoles, setAclRoles] = useState<AclRolePermissions[]>([]);
  const [savingRole, setSavingRole] = useState<string | null>(null);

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
      api.get<{ catalog: AclCatalogGroup[]; roles: AclRolePermissions[] }>("/acl"),
    ])
      .then(([usersRes, condosRes, aclRes]) => {
        setUsers(usersRes.data.data);
        setRoles(usersRes.data.roles);
        setCondominiums(condosRes.data.data);
        setAclCatalog(aclRes.data.catalog);
        setAclRoles(aclRes.data.roles);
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

  function togglePermission(roleName: AclRolePermissions["name"], permName: string) {
    setAclRoles((prev) =>
      prev.map((r) => {
        if (r.name !== roleName) return r;
        const exists = r.permissions.includes(permName);
        return {
          ...r,
          permissions: exists
            ? r.permissions.filter((p) => p !== permName)
            : [...r.permissions, permName],
        };
      }),
    );
  }

  async function handleSaveAcl(targetRole: AclRolePermissions) {
    setSavingRole(targetRole.name);
    try {
      await api.put(`/acl/roles/${targetRole.name}`, {
        permissions: targetRole.permissions,
      });
      notify("success", `Permissões de "${targetRole.label}" atualizadas com sucesso.`);
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível salvar as permissões.";
      notify("error", msg);
    } finally {
      setSavingRole(null);
    }
  }

  const needsCondo =
    role === "administradora_condominio" || role === "sindico" || role === "morador";

  return (
    <AppShell
      title="Usuários e Perfis"
      subtitle="Área exclusiva do Administrador (perfil full) para cadastrar pessoas e gerenciar a ACL de permissões por perfil."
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
          {/* Tabs: Pessoas vs Permissões ACL */}
          <div className="mb-6 inline-flex rounded-xl border border-[var(--line)] bg-[var(--paper)] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === "users"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--ink2)] hover:text-[var(--ink)]"
              }`}
            >
              <Users className="h-4 w-4" />
              Pessoas cadastradas ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("acl")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === "acl"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--ink2)] hover:text-[var(--ink)]"
              }`}
            >
              <KeyRound className="h-4 w-4" />
              Permissões por perfil (ACL)
            </button>
          </div>

          {activeTab === "users" ? (
            <>
              <section
                aria-label="Perfis do sistema"
                className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              >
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
                          {u.id !== user?.id && !u.roles.includes("administrador") && (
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
          ) : (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Controle de Acesso por Perfil (ACL)
                </h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Defina exatamente o que cada perfil pode acessar no sistema. Somente o{" "}
                  <strong>Administrador</strong> pode conceder ou revogar permissões. As alterações
                  entram em vigor imediatamente na API e no menu lateral.
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                {aclRoles.map((aclRole) => (
                  <article
                    key={aclRole.name}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between border-b border-[var(--line)] pb-3">
                        <div>
                          <h3 className="text-sm font-semibold text-[var(--ink)]">
                            {aclRole.label}
                          </h3>
                          <p className="text-[11px] text-[var(--muted)]">
                            {aclRole.permissions.length} permissões ativas
                          </p>
                        </div>
                        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                          ACL
                        </span>
                      </div>

                      <div className="space-y-4">
                        {aclCatalog.map((group) => (
                          <div key={group.module}>
                            <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                              {group.module}
                            </p>
                            <div className="space-y-1.5">
                              {group.permissions.map((perm) => {
                                const checked = aclRole.permissions.includes(perm.name);
                                return (
                                  <label
                                    key={perm.name}
                                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs text-[var(--ink2)] hover:bg-[var(--bg)]"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      disabled={isOffline}
                                      onChange={() => togglePermission(aclRole.name, perm.name)}
                                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                                    />
                                    <span className={checked ? "font-medium text-[var(--ink)]" : ""}>
                                      {perm.label}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isOffline || savingRole === aclRole.name}
                      onClick={() => handleSaveAcl(aclRole)}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingRole === aclRole.name ? "Salvando..." : "Salvar permissões"}
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <Modal
        open={userModalOpen}
        title="Cadastrar pessoa e perfil de acesso"
        onClose={() => setUserModalOpen(false)}
      >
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
