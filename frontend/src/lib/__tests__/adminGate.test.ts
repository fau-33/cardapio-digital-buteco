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

  it("não desbloqueia com senha incorreta e salva liberação no storage quando correta", () => {
    expect(isAdminGateUnlocked()).toBe(false);

    expect(attemptUnlockAdminGate("errada")).toBe(false);
    expect(isAdminGateUnlocked()).toBe(false);

    expect(attemptUnlockAdminGate(DEFAULT_ADMIN_GATE_PASSWORD)).toBe(true);
    expect(isAdminGateUnlocked()).toBe(true);
    expect(localStorage.getItem(ADMIN_GATE_STORAGE_KEY)).toBe("true");
    expect(sessionStorage.getItem(ADMIN_GATE_STORAGE_KEY)).toBe("true");
  });

  it("reconhece liberação salva apenas no sessionStorage e permite bloquear novamente", () => {
    sessionStorage.setItem(ADMIN_GATE_STORAGE_KEY, "true");
    expect(isAdminGateUnlocked()).toBe(true);

    lockAdminGate();
    expect(isAdminGateUnlocked()).toBe(false);

    unlockAdminGate();
    expect(isAdminGateUnlocked()).toBe(true);
  });
});
