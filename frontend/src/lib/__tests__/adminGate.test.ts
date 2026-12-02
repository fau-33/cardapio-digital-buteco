import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_ADMIN_GATE_PASSWORD,
  LEGACY_ADMIN_GATE_STORAGE_KEYS,
  clearLegacyAdminGateStorage,
  getAdminGatePassword,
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

  it("mantém a senha padrão butecodopapa2026 quando NEXT_PUBLIC_ADMIN_GATE_PASSWORD não está definida", () => {
    expect(DEFAULT_ADMIN_GATE_PASSWORD).toBe("butecodopapa2026");
    expect(getAdminGatePassword()).toBe("butecodopapa2026");
    expect(verifyAdminGatePassword("butecodopapa2026")).toBe(true);
    expect(verifyAdminGatePassword("  butecodopapa2026  ")).toBe(true);
    expect(verifyAdminGatePassword("senha-errada")).toBe(false);
    expect(verifyAdminGatePassword("")).toBe(false);
  });

  it("respeita NEXT_PUBLIC_ADMIN_GATE_PASSWORD quando configurada no ambiente", () => {
    vi.stubEnv("NEXT_PUBLIC_ADMIN_GATE_PASSWORD", "  buteco-secreto-99  ");

    expect(getAdminGatePassword()).toBe("buteco-secreto-99");
    expect(verifyAdminGatePassword("buteco-secreto-99")).toBe(true);
    expect(verifyAdminGatePassword(DEFAULT_ADMIN_GATE_PASSWORD)).toBe(false);
  });

  it("não persiste nenhum estado de desbloqueio no localStorage ou sessionStorage", () => {
    expect(verifyAdminGatePassword(DEFAULT_ADMIN_GATE_PASSWORD)).toBe(true);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("remove chaves legadas de desbloqueio do localStorage ao limpar armazenamento antigo", () => {
    for (const key of LEGACY_ADMIN_GATE_STORAGE_KEYS) {
      localStorage.setItem(key, "true");
    }

    clearLegacyAdminGateStorage();

    for (const key of LEGACY_ADMIN_GATE_STORAGE_KEYS) {
      expect(localStorage.getItem(key)).toBeNull();
    }
  });
});
