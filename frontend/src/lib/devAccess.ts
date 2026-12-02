import { User } from "@/types";

export const DEFAULT_DEVELOPER_EMAILS = ["flavioleandrovasco@gmail.com"] as const;

export function getDeveloperEmails(): string[] {
  const envValue = process.env.NEXT_PUBLIC_DEV_EMAILS;
  if (envValue && envValue.trim().length > 0) {
    const parsed = envValue
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
    if (parsed.length > 0) {
      return parsed;
    }
  }
  return [...DEFAULT_DEVELOPER_EMAILS];
}

export function isDeveloperEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getDeveloperEmails().includes(normalized);
}

export function decodeJwtPayload(
  token: string
): { sub?: string; email?: string; name?: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const json =
      typeof TextDecoder !== "undefined"
        ? new TextDecoder("utf-8").decode(bytes)
        : binary;
    return JSON.parse(json) as { sub?: string; email?: string; name?: string };
  } catch {
    return null;
  }
}

export function resolveAuthenticatedAdminUser(): User | null {
  if (typeof window === "undefined") return null;

  const token = localStorage.getItem("admin_token");
  const savedUser = localStorage.getItem("admin_user");

  if (savedUser) {
    try {
      const parsed = JSON.parse(savedUser) as User;
      if (parsed && typeof parsed.email === "string" && parsed.email.trim()) {
        return {
          ...parsed,
          email: parsed.email.trim(),
        };
      }
    } catch {
      // Ignora JSON inválido no localStorage
    }
  }

  if (token) {
    const decoded = decodeJwtPayload(token);
    if (decoded?.email && typeof decoded.email === "string" && decoded.email.trim()) {
      const cleanEmail = decoded.email.trim();
      const user: User = {
        id: decoded.sub || "admin",
        name: decoded.name || cleanEmail.split("@")[0],
        email: cleanEmail,
      };
      localStorage.setItem("admin_user", JSON.stringify(user));
      return user;
    }
  }

  return null;
}

export function getAuthenticatedAdminEmail(): string | null {
  const user = resolveAuthenticatedAdminUser();
  return user?.email ? user.email.trim().toLowerCase() : null;
}

export function isAuthenticatedDeveloper(): boolean {
  return isDeveloperEmail(getAuthenticatedAdminEmail());
}
