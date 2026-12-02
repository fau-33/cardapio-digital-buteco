import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminGate } from "@/components/admin/AdminGate";
import {
  DEFAULT_ADMIN_GATE_PASSWORD,
  LEGACY_ADMIN_GATE_STORAGE_KEYS,
} from "@/lib/adminGate";

const { pushMock, replaceMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
}));

vi.mock("@/lib/api", () => ({
  API_URL: "http://api.test",
  warmUpApi: vi.fn(),
}));

import AdminLoginPage from "@/app/admin/login/page";
import AdminRegisterPage from "@/app/admin/register/page";
import ResetPasswordPage from "@/app/admin/reset-password/page";

async function unlockGateInScreen() {
  const input = await screen.findByLabelText(/Senha de Acesso do Painel/i);
  fireEvent.change(input, {
    target: { value: DEFAULT_ADMIN_GATE_PASSWORD },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /Desbloquear Painel/i })
  );
}

describe("AdminGate, botão mostrar/ocultar senha e cadastro direto", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    pushMock.mockReset();
    replaceMock.mockReset();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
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

  it("exige butecodopapa2026 a cada novo acesso, não salva no localStorage e ignora chaves antigas", async () => {
    // Simula navegador que já tinha o desbloqueio salvo anteriormente no localStorage
    for (const key of LEGACY_ADMIN_GATE_STORAGE_KEYS) {
      localStorage.setItem(key, "true");
    }

    const { unmount } = render(
      <AdminGate>
        <button type="button">Continuar com Google</button>
      </AdminGate>
    );

    // Deve exigir a senha mesmo com chaves antigas no localStorage (sem bypass automático)
    expect(
      await screen.findByLabelText(/Senha de Acesso do Painel/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Continuar com Google/i })
    ).not.toBeInTheDocument();

    // Limpa chaves antigas do localStorage
    for (const key of LEGACY_ADMIN_GATE_STORAGE_KEYS) {
      expect(localStorage.getItem(key)).toBeNull();
    }

    // Desbloqueia apenas em memória (React state) durante a visita atual
    await unlockGateInScreen();

    expect(
      await screen.findByRole("button", { name: /Continuar com Google/i })
    ).toBeInTheDocument();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    // Simula recarregar/entrar novamente na área administrativa
    unmount();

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

  it("alterna mostrar/ocultar senha na tela de Login (/admin/login)", async () => {
    render(<AdminLoginPage />);
    await unlockGateInScreen();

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
    render(<AdminRegisterPage />);
    await unlockGateInScreen();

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

  it("envia { name, email, password } no cadastro (/admin/register) e redireciona direto para /admin/dashboard", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        accessToken: "jwt-novo-admin",
        admin: {
          id: "admin-1",
          name: "Flávio Leandro",
          email: "fau_felix30@hotmail.com",
        },
      }),
    } as Response);

    render(<AdminRegisterPage />);
    await unlockGateInScreen();

    const nameInput = await screen.findByLabelText(/^Nome$/i);
    const emailInput = screen.getByLabelText(/^E-mail$/i);
    const passwordInput = screen.getByLabelText(/^Senha$/i);

    fireEvent.change(nameInput, {
      target: { value: "Flávio Leandro" },
    });
    fireEvent.change(emailInput, {
      target: { value: "fau_felix30@hotmail.com" },
    });
    fireEvent.change(passwordInput, {
      target: { value: "280283Df" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Cadastrar e Acessar Painel/i })
    );

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/admin/dashboard");
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.test/auth/register",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Flávio Leandro",
          email: "fau_felix30@hotmail.com",
          password: "280283Df",
        }),
      })
    );
    expect(localStorage.getItem("admin_token")).toBe("jwt-novo-admin");
    expect(JSON.parse(localStorage.getItem("admin_user") || "{}")).toMatchObject({
      name: "Flávio Leandro",
      email: "fau_felix30@hotmail.com",
    });
    for (const key of LEGACY_ADMIN_GATE_STORAGE_KEYS) {
      expect(localStorage.getItem(key)).toBeNull();
    }
  });

  it("alterna mostrar/ocultar senha na tela de Redefinição de Senha (/admin/reset-password)", async () => {
    render(<ResetPasswordPage />);
    await unlockGateInScreen();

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
