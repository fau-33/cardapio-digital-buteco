export const ADMIN_GATE_STORAGE_KEY = "admin_gate_unlocked";
export const DEFAULT_ADMIN_GATE_PASSWORD = "butecodopapa2026";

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

export function isAdminGateUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      localStorage.getItem(ADMIN_GATE_STORAGE_KEY) === "true" ||
      sessionStorage.getItem(ADMIN_GATE_STORAGE_KEY) === "true"
    );
  } catch {
    return false;
  }
}

export function unlockAdminGate(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ADMIN_GATE_STORAGE_KEY, "true");
  } catch {
    // Ignora falha caso localStorage esteja indisponível
  }
  try {
    sessionStorage.setItem(ADMIN_GATE_STORAGE_KEY, "true");
  } catch {
    // Ignora falha caso sessionStorage esteja indisponível
  }
}

export function lockAdminGate(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(ADMIN_GATE_STORAGE_KEY);
  } catch {
    // Ignora falha caso localStorage esteja indisponível
  }
  try {
    sessionStorage.removeItem(ADMIN_GATE_STORAGE_KEY);
  } catch {
    // Ignora falha caso sessionStorage esteja indisponível
  }
}

export function attemptUnlockAdminGate(input: string): boolean {
  if (!verifyAdminGatePassword(input)) {
    return false;
  }
  unlockAdminGate();
  return true;
}
