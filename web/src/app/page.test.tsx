import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  it("renderiza o cabeçalho e os módulos principais do Condo360", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { name: "Condo360" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Comunicação")).toBeInTheDocument();
    expect(screen.getByText("Chamados")).toBeInTheDocument();
    expect(screen.getByText("Reservas")).toBeInTheDocument();
    expect(screen.getByText("Documentos")).toBeInTheDocument();
    expect(screen.getByText("Manutenção")).toBeInTheDocument();
  });
});
