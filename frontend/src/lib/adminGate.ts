export const DEFAULT_ADMIN_GATE_PASSWORD = "butecodopapa2026";
export const LEGACY_ADMIN_GATE_STORAGE_KEYS = [
  "buteco_admin_gate_unlocked_v1",
  "admin_gate_unlocked",
] as const;

export function getAdminGatePassword(): string {
  const envValue = process.env.NEXT_PUBLIC_ADMIN_GATE_PASSWORD?.trim();
  if (envValue && envValue.length > 0) {
    return envValue;
  }
  return DEFAULT_ADMIN_GATE_PASSWORD;
}

export function verifyAdminGatePassword(input: string): boolean {
  const candidate = (input ?? "").trim();
  if (!candidate) return false;
  return candidate === getAdminGatePassword();
}

export function clearLegacyAdminGateStorage(): void {
  if (typeof window === "undefined") return;
  try {
    for (const key of LEGACY_ADMIN_GATE_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignora falha caso localStorage esteja indisponível
  }
}
