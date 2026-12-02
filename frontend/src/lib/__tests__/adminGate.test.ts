import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ADMIN_GATE_STORAGE_KEY,
  DEFAULT_ADMIN_GATE_PASSWORD,
  attemptUnlockAdminGate,
  getAdminGatePassword,
  isAdminGateUnlocked,
  lockAdminGate,
  unlockAdminGate,
  verifyAdminGatePassword,
} from "@/lib/adminGate";

describe("adminGate", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("usa chave fixa versionada no localStorage (buteco_admin_gate_unlocked_v1)", () => {
    expect(ADMIN_GATE_STORAGE_KEY).toBe("buteco_admin_gate_unlocked_v1");
  });

  it("usa a senha padrão quando NEXT_PUBLIC_ADMIN_GATE_PASSWORD não está definida", () => {
    expect(getAdminGatePassword()).toBe(DEFAULT_ADMIN_GATE_PASSWORD);
    expect(verifyAdminGatePassword(DEFAULT_ADMIN_GATE_PASSWORD)).toBe(true);
    expect(verifyAdminGatePassword(`  ${DEFAULT_ADMIN_GATE_PASSWORD}  `)).toBe(
      true
    );
    expect(verifyAdminGatePassword("senha-errada")).toBe(false);
    expect(verifyAdminGatePassword("")).toBe(false);
  });

  it("respeita NEXT_PUBLIC_ADMIN_GATE_PASSWORD quando configurada no ambiente", () => {
    vi.stubEnv("NEXT_PUBLIC_ADMIN_GATE_PASSWORD", "  buteco-secreto-99  ");

    expect(getAdminGatePassword()).toBe("buteco-secreto-99");
    expect(verifyAdminGatePassword("buteco-secreto-99")).toBe(true);
    expect(verifyAdminGatePassword(DEFAULT_ADMIN_GATE_PASSWORD)).toBe(false);
  });

  it("persiste o desbloqueio permanentemente no localStorage mesmo após limpar sessionStorage ou remover tokens de login", () => {
    expect(isAdminGateUnlocked()).toBe(false);

    expect(attemptUnlockAdminGate("errada")).toBe(false);
    expect(isAdminGateUnlocked()).toBe(false);

    expect(attemptUnlockAdminGate(DEFAULT_ADMIN_GATE_PASSWORD)).toBe(true);
    expect(isAdminGateUnlocked()).toBe(true);
    expect(localStorage.getItem(ADMIN_GATE_STORAGE_KEY)).toBe("true");

    // Simula fechamento da aba (sessionStorage limpo) e logout (remoção de admin_token/admin_user)
    sessionStorage.clear();
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");

    expect(isAdminGateUnlocked()).toBe(true);
  });

  it("migra automaticamente desbloqueio salvo na chave legada (admin_gate_unlocked)", () => {
    localStorage.setItem("admin_gate_unlocked", "true");

    expect(isAdminGateUnlocked()).toBe(true);
    expect(localStorage.getItem(ADMIN_GATE_STORAGE_KEY)).toBe("true");

    lockAdminGate();
    expect(isAdminGateUnlocked()).toBe(false);

    unlockAdminGate();
    expect(isAdminGateUnlocked()).toBe(true);
  });
});
