import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminGate } from "@/components/admin/AdminGate";
import {
  ADMIN_GATE_STORAGE_KEY,
  DEFAULT_ADMIN_GATE_PASSWORD,
} from "@/lib/adminGate";

describe("AdminGate", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("exige a senha de acesso do painel antes de exibir o conteúdo de login", async () => {
    render(
      <AdminGate>
        <button type="button">Continuar com Google</button>
      </AdminGate>
    );

    expect(
      await screen.findByLabelText(/Senha de Acesso do Painel/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Continuar com Google/i })
    ).not.toBeInTheDocument();
  });

  it("mostra erro ao informar senha incorreta e mantém o login bloqueado", async () => {
    render(
      <AdminGate>
        <button type="button">Continuar com Google</button>
      </AdminGate>
    );

    const input = await screen.findByLabelText(/Senha de Acesso do Painel/i);
    fireEvent.change(input, { target: { value: "senha-incorreta" } });
    fireEvent.click(
      screen.getByRole("button", { name: /Desbloquear Painel/i })
    );

    expect(
      await screen.findByText(/Senha de acesso incorreta/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Continuar com Google/i })
    ).not.toBeInTheDocument();
  });

  it("libera a tela de login ao digitar a senha correta e persiste no navegador", async () => {
    render(
      <AdminGate>
        <button type="button">Continuar com Google</button>
      </AdminGate>
    );

    const input = await screen.findByLabelText(/Senha de Acesso do Painel/i);
    fireEvent.change(input, {
      target: { value: DEFAULT_ADMIN_GATE_PASSWORD },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Desbloquear Painel/i })
    );

    expect(
      await screen.findByRole("button", { name: /Continuar com Google/i })
    ).toBeInTheDocument();
    expect(localStorage.getItem(ADMIN_GATE_STORAGE_KEY)).toBe("true");
    expect(sessionStorage.getItem(ADMIN_GATE_STORAGE_KEY)).toBe("true");
  });

  it("não pede a senha novamente quando o navegador já foi liberado", async () => {
    localStorage.setItem(ADMIN_GATE_STORAGE_KEY, "true");

    render(
      <AdminGate>
        <button type="button">Continuar com Google</button>
      </AdminGate>
    );

    expect(
      await screen.findByRole("button", { name: /Continuar com Google/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Senha de Acesso do Painel/i)
    ).not.toBeInTheDocument();
  });
});
