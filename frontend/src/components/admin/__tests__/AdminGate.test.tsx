import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminGate } from "@/components/admin/AdminGate";
import {
  ADMIN_GATE_STORAGE_KEY,
  DEFAULT_ADMIN_GATE_PASSWORD,
} from "@/lib/adminGate";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

vi.mock("@/lib/api", () => ({
  API_URL: "http://api.test",
  warmUpApi: vi.fn(),
}));

import AdminLoginPage from "@/app/admin/login/page";
import AdminRegisterPage from "@/app/admin/register/page";
import ResetPasswordPage from "@/app/admin/reset-password/page";

describe("AdminGate e botão mostrar/ocultar senha", () => {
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

  it("alterna a visibilidade da senha no AdminGate ao clicar no botão de olhozinho", async () => {
    render(
      <AdminGate>
        <button type="button">Continuar com Google</button>
      </AdminGate>
    );

    const input = (await screen.findByLabelText(
      /Senha de Acesso do Painel/i
    )) as HTMLInputElement;
    expect(input.type).toBe("password");

    const toggleBtn = screen.getByRole("button", { name: /Mostrar senha/i });
    expect(toggleBtn).toHaveAttribute("type", "button");

    fireEvent.click(toggleBtn);
    expect(input.type).toBe("text");
    expect(
      screen.getByRole("button", { name: /Ocultar senha/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Ocultar senha/i }));
    expect(input.type).toBe("password");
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

  it("salva o desbloqueio permanentemente no localStorage e mantém liberado ao recarregar/navegar", async () => {
    const { unmount } = render(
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

    // Simula sair da tela administrativa, fechar aba (limpa sessionStorage) e reabrir a página
    unmount();
    sessionStorage.clear();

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

  it("alterna mostrar/ocultar senha na tela de Login (/admin/login)", async () => {
    localStorage.setItem(ADMIN_GATE_STORAGE_KEY, "true");
    render(<AdminLoginPage />);

    const passwordInput = (await screen.findByLabelText(
      /^Senha$/i
    )) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    const toggleBtn = screen.getByRole("button", { name: /Mostrar senha/i });
    expect(toggleBtn).toHaveAttribute("type", "button");

    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe("text");

    fireEvent.click(screen.getByRole("button", { name: /Ocultar senha/i }));
    expect(passwordInput.type).toBe("password");
  });

  it("alterna mostrar/ocultar senha na tela de Cadastro (/admin/register)", async () => {
    localStorage.setItem(ADMIN_GATE_STORAGE_KEY, "true");
    render(<AdminRegisterPage />);

    const passwordInput = (await screen.findByLabelText(
      /^Senha$/i
    )) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    const toggleBtn = screen.getByRole("button", { name: /Mostrar senha/i });
    expect(toggleBtn).toHaveAttribute("type", "button");

    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe("text");

    fireEvent.click(screen.getByRole("button", { name: /Ocultar senha/i }));
    expect(passwordInput.type).toBe("password");
  });

  it("alterna mostrar/ocultar senha na tela de Redefinição de Senha (/admin/reset-password)", async () => {
    localStorage.setItem(ADMIN_GATE_STORAGE_KEY, "true");
    render(<ResetPasswordPage />);

    const passwordInput = (await screen.findByLabelText(
      /Nova Senha/i
    )) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    const toggleBtn = screen.getByRole("button", { name: /Mostrar senha/i });
    expect(toggleBtn).toHaveAttribute("type", "button");

    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe("text");

    fireEvent.click(screen.getByRole("button", { name: /Ocultar senha/i }));
    expect(passwordInput.type).toBe("password");
  });
});
