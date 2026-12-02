import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_ADMIN_GATE_PASSWORD } from "@/lib/adminGate";

const { replaceMock, pushMock, apiFetchMock } = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  pushMock: vi.fn(),
  apiFetchMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: pushMock,
  }),
}));

vi.mock("@/lib/api", () => ({
  API_URL: "http://api.test",
  apiFetch: apiFetchMock,
  isUnauthorizedError: () => false,
  uploadProductImage: vi.fn(),
  warmUpApi: vi.fn(),
}));

import AdminDashboardPage from "@/app/admin/dashboard/page";
import DeveloperQrCodePage from "@/app/admin/dev/page";
import AdminLoginPage from "@/app/admin/login/page";

function createFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe("Restrição de acesso e visibilidade do Painel Dev (/admin/dev)", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    replaceMock.mockReset();
    pushMock.mockReset();
    apiFetchMock.mockReset();
    apiFetchMock.mockImplementation((path: string) => {
      if (path === "/categories") return Promise.resolve([]);
      if (path === "/products/all") return Promise.resolve([]);
      return Promise.resolve([]);
    });
  });

  describe("/admin/dashboard", () => {
    it("exibe o botão Painel Dev quando o usuário logado é flavioleandrovasco@gmail.com", async () => {
      localStorage.setItem(
        "admin_token",
        createFakeJwt({
          sub: "dev-1",
          name: "Flávio Félix",
          email: "flavioleandrovasco@gmail.com",
        })
      );

      render(<AdminDashboardPage />);

      expect(await screen.findByText("Painel Dev")).toBeInTheDocument();
      const devLinks = screen
        .getAllByRole("link")
        .filter((link) => link.getAttribute("href") === "/admin/dev");
      expect(devLinks.length).toBeGreaterThan(0);
    });

    it("NÃO renderiza nenhum link ou botão para /admin/dev quando logado com outro e-mail (ex: dono do bar)", async () => {
      localStorage.setItem(
        "admin_token",
        createFakeJwt({
          sub: "owner-1",
          name: "Dono do Buteco",
          email: "donodobuteco@gmail.com",
        })
      );

      render(<AdminDashboardPage />);

      await waitFor(() =>
        expect(
          screen.getByText(/donodobuteco@gmail\.com/i)
        ).toBeInTheDocument()
      );

      expect(screen.queryByText("Painel Dev")).not.toBeInTheDocument();
      const devLinks = screen
        .queryAllByRole("link")
        .filter((link) => link.getAttribute("href") === "/admin/dev");
      expect(devLinks).toHaveLength(0);
    });
  });

  describe("/admin/dev", () => {
    it("permite acesso e renderiza a página quando logado como flavioleandrovasco@gmail.com", async () => {
      localStorage.setItem(
        "admin_token",
        createFakeJwt({
          sub: "dev-1",
          name: "Flávio Félix",
          email: "flavioleandrovasco@gmail.com",
        })
      );

      render(<DeveloperQrCodePage />);

      expect(
        await screen.findByText(/ZyonTech • Área do Desenvolvedor/i)
      ).toBeInTheDocument();
      expect(replaceMock).not.toHaveBeenCalled();
    });

    it("redireciona imediatamente para /admin/dashboard quando logado com outro e-mail de administrador", async () => {
      localStorage.setItem(
        "admin_token",
        createFakeJwt({
          sub: "owner-1",
          name: "Dono do Buteco",
          email: "donodobuteco@gmail.com",
        })
      );

      render(<DeveloperQrCodePage />);

      await waitFor(() => {
        expect(replaceMock).toHaveBeenCalledWith("/admin/dashboard");
      });
      expect(
        screen.queryByText(/ZyonTech • Área do Desenvolvedor/i)
      ).not.toBeInTheDocument();
    });

    it("redireciona para /admin/login?redirect=/admin/dev quando não há token", async () => {
      render(<DeveloperQrCodePage />);

      await waitFor(() => {
        expect(replaceMock).toHaveBeenCalledWith(
          "/admin/login?redirect=/admin/dev"
        );
      });
    });
  });

  describe("/admin/login", () => {
    it("solicita a senha do painel antes de exibir o botão Continuar com Google e libera após digitar a senha correta", async () => {
      render(<AdminLoginPage />);

      const gateInput = await screen.findByLabelText(
        /Senha de Acesso do Painel/i
      );
      expect(
        screen.queryByRole("button", { name: /Continuar com Google/i })
      ).not.toBeInTheDocument();

      fireEvent.change(gateInput, {
        target: { value: DEFAULT_ADMIN_GATE_PASSWORD },
      });
      fireEvent.click(
        screen.getByRole("button", { name: /Desbloquear Painel/i })
      );

      expect(
        await screen.findByRole("button", { name: /Continuar com Google/i })
      ).toBeInTheDocument();
      expect(
        screen.queryByText(/ZyonTech Dev Tools/i)
      ).not.toBeInTheDocument();
      const devLinks = screen
        .queryAllByRole("link")
        .filter((link) => link.getAttribute("href") === "/admin/dev");
      expect(devLinks).toHaveLength(0);
    });
  });
});
