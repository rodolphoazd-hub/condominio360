import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "./AppShell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      name: "Administrador",
      email: "admin@condo360.com",
      roles: ["administrador"],
      permissions: [],
      condominium: null,
      unit: null,
      condominiums: [],
    },
    loading: false,
    isOffline: false,
    isAdministrador: true,
    canSwitchCondominium: true,
    canManageMatrix: true,
    isManagement: true,
    hasPermission: () => true,
    selectedCondominiumId: null,
    setSelectedCondominiumId: vi.fn(),
    toast: null,
    notify: vi.fn(),
    login: vi.fn(),
    refreshUser: vi.fn(),
    logout: vi.fn(),
  }),
}));

describe("AppShell sidebar design and collapse", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("exibe seções do menu lateral e recolhe para modo somente ícone", async () => {
    const user = userEvent.setup();
    render(
      <AppShell title="Visão geral">
        <div>Conteúdo</div>
      </AppShell>,
    );

    expect(screen.getByText("Condo360")).toBeInTheDocument();
    expect(screen.getByText("Gestão Inteligente")).toBeInTheDocument();
    expect(screen.getByText("Painel de controle")).toBeInTheDocument();
    expect(screen.getByText("Conta")).toBeInTheDocument();

    const collapseBtn = screen.getByRole("button", { name: "Recolher menu lateral" });
    await user.click(collapseBtn);

    expect(screen.queryByText("Painel de controle")).not.toBeInTheDocument();
    expect(screen.queryByText("Gestão Inteligente")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Visão geral" })).toHaveAttribute(
      "title",
      "Visão geral",
    );

    const expandBtn = screen.getByRole("button", { name: "Expandir menu lateral" });
    await user.click(expandBtn);

    expect(screen.getByText("Painel de controle")).toBeInTheDocument();
    expect(screen.getByText("Conta")).toBeInTheDocument();
  });
});
