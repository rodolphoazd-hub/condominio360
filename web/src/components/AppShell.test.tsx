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
    window.sessionStorage.clear();
  });

  it("abre apenas o grupo clicado (accordion) e recolhe para modo somente ícone", async () => {
    const user = userEvent.setup();
    render(
      <AppShell title="Painel">
        <div>Conteúdo</div>
      </AppShell>,
    );

    expect(screen.getAllByText("Condo360").length).toBeGreaterThan(0);
    expect(screen.getByPlaceholderText("Buscar no menu")).toBeInTheDocument();
    expect(screen.getByText("Cadastros")).toBeInTheDocument();
    expect(screen.getByText("Convivência")).toBeInTheDocument();
    expect(screen.getByText("Operação")).toBeInTheDocument();

    // Clicking Cadastros opens only Cadastros; clicking Convivência closes Cadastros
    await user.click(screen.getByRole("button", { name: "Cadastros" }));
    expect(screen.getByText("Mais cadastros")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Convivência" }));
    expect(screen.queryByText("Mais cadastros")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Comunicados" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Reservas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Registro de ocorrência" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Telefones úteis" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Solicitar mudança" })).toBeInTheDocument();

    const collapseBtn = screen.getByRole("button", { name: "Recolher menu lateral" });
    await user.click(collapseBtn);

    expect(screen.queryByPlaceholderText("Buscar no menu")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Painel" })).toHaveAttribute("title", "Painel");

    const expandBtn = screen.getByRole("button", { name: "Expandir menu lateral" });
    await user.click(expandBtn);

    expect(screen.getByPlaceholderText("Buscar no menu")).toBeInTheDocument();
  });

  it("abre o menu abaixo do nome do usuário com opções de conta, tema e sair", async () => {
    const user = userEvent.setup();
    render(
      <AppShell title="Painel">
        <div>Conteúdo</div>
      </AppShell>,
    );

    await user.click(screen.getByRole("button", { name: "Menu do usuário" }));

    expect(screen.getByRole("menuitem", { name: "Minha conta" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Meu plano" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Central de ajuda" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Sair" })).toBeInTheDocument();

    await user.click(screen.getByRole("menuitemradio", { name: "Escuro" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("permite adicionar e remover a tela atual nos atalhos e exibe acessados recentemente", async () => {
    const user = userEvent.setup();
    render(
      <AppShell title="Painel">
        <div>Conteúdo</div>
      </AppShell>,
    );

    await user.click(
      screen.getByRole("button", { name: "Atalhos e acessados recentemente" }),
    );

    expect(screen.getByText("Atalhos")).toBeInTheDocument();
    expect(screen.getByText("Acessados recentemente")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Adicionar aos atalhos" }));
    expect(screen.getByRole("button", { name: "Tirar dos atalhos" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tirar dos atalhos" }));
    expect(screen.getByRole("button", { name: "Adicionar aos atalhos" })).toBeInTheDocument();
  });

  it("permite favoritar e desfavoritar itens no menu lateral na seção Favoritos", async () => {
    const user = userEvent.setup();
    render(
      <AppShell title="Painel">
        <div>Conteúdo</div>
      </AppShell>,
    );

    await user.click(screen.getByRole("button", { name: "Cadastros" }));
    await user.click(screen.getByRole("button", { name: "Favoritar Unidades e Matriz" }));

    expect(screen.getByText("Favoritos")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remover Matriz do Condomínio dos favoritos" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Remover Matriz do Condomínio dos favoritos" }),
    );
    expect(screen.queryByText("Favoritos")).not.toBeInTheDocument();
  });
});
