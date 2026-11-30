import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_DEVELOPER_EMAILS,
  decodeJwtPayload,
  getAuthenticatedAdminEmail,
  getDeveloperEmails,
  isAuthenticatedDeveloper,
  isDeveloperEmail,
  resolveAuthenticatedAdminUser,
} from "@/lib/devAccess";

function createFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe("devAccess", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("usa flavioleandrovasco@gmail.com como lista padrão de e-mails de desenvolvedor", () => {
    expect(DEFAULT_DEVELOPER_EMAILS).toEqual(["flavioleandrovasco@gmail.com"]);
    expect(getDeveloperEmails()).toEqual(["flavioleandrovasco@gmail.com"]);
  });

  it("permite sobrescrever ou expandir a lista via NEXT_PUBLIC_DEV_EMAILS com trim e lowercase", () => {
    vi.stubEnv(
      "NEXT_PUBLIC_DEV_EMAILS",
      "  FLAVIOLEANDROVASCO@gmail.com , dev2@zyontech.com.br  "
    );

    expect(getDeveloperEmails()).toEqual([
      "flavioleandrovasco@gmail.com",
      "dev2@zyontech.com.br",
    ]);
  });

  it("identifica corretamente o e-mail do desenvolvedor ignorando maiúsculas e espaços", () => {
    expect(isDeveloperEmail("flavioleandrovasco@gmail.com")).toBe(true);
    expect(isDeveloperEmail("  FlavioLeandroVasco@Gmail.com ")).toBe(true);
    expect(isDeveloperEmail("dono.buteco@gmail.com")).toBe(false);
    expect(isDeveloperEmail("")).toBe(false);
    expect(isDeveloperEmail(null)).toBe(false);
    expect(isDeveloperEmail(undefined)).toBe(false);
  });

  it("extrai o usuário autenticado a partir de admin_user no localStorage", () => {
    localStorage.setItem(
      "admin_user",
      JSON.stringify({
        id: "1",
        name: "Flávio Félix",
        email: "  FlavioLeandroVasco@gmail.com ",
      })
    );

    const user = resolveAuthenticatedAdminUser();
    expect(user?.email).toBe("FlavioLeandroVasco@gmail.com");
    expect(getAuthenticatedAdminEmail()).toBe("flavioleandrovasco@gmail.com");
    expect(isAuthenticatedDeveloper()).toBe(true);
  });

  it("extrai o e-mail decodificando o payload JWT do admin_token quando admin_user não existe (ex: Google OAuth)", () => {
    const token = createFakeJwt({
      sub: "google-123",
      name: "Dono do Bar",
      email: "donodobar@gmail.com",
    });
    localStorage.setItem("admin_token", token);

    const user = resolveAuthenticatedAdminUser();
    expect(user).toEqual({
      id: "google-123",
      name: "Dono do Bar",
      email: "donodobar@gmail.com",
    });
    expect(getAuthenticatedAdminEmail()).toBe("donodobar@gmail.com");
    expect(isAuthenticatedDeveloper()).toBe(false);
  });

  it("reconhece o desenvolvedor quando autenticado via JWT do Google OAuth sem admin_user prévio", () => {
    const token = createFakeJwt({
      sub: "dev-99",
      email: "FLAVIOLEANDROVASCO@GMAIL.COM",
    });
    localStorage.setItem("admin_token", token);

    expect(isAuthenticatedDeveloper()).toBe(true);
    expect(decodeJwtPayload(token)?.email).toBe("FLAVIOLEANDROVASCO@GMAIL.COM");
  });
});
