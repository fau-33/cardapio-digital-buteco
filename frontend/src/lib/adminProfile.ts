const LOWERCASE_PARTICLES = new Set(["da", "de", "do", "das", "dos", "e"]);

export function formatEmailPrefixToName(prefix: string): string {
  const cleaned = (prefix ?? "")
    .replace(/[._+\-]+/g, " ")
    .replace(/\d+/g, " ")
    .trim();

  const words = cleaned
    .split(/\s+/)
    .map((word) => word.trim())
    .filter(Boolean);

  if (words.length === 0) {
    return "Administrador";
  }

  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && LOWERCASE_PARTICLES.has(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export function formatAdminDisplayName(
  user?: { name?: string | null; email?: string | null } | null
): string {
  if (!user) return "Administrador";

  const rawName = (user.name ?? "").trim().replace(/\s+/g, " ");
  const rawEmail = (user.email ?? "").trim();
  const emailPrefix = rawEmail.includes("@")
    ? rawEmail.split("@")[0].trim()
    : "";

  if (rawName) {
    if (rawName.includes("@")) {
      return formatEmailPrefixToName(rawName.split("@")[0]);
    }

    // Contas antigas sem nome salvo armazenavam o prefixo bruto do e-mail (ex.: "fau_felix30")
    if (emailPrefix && rawName.toLowerCase() === emailPrefix.toLowerCase()) {
      return formatEmailPrefixToName(emailPrefix);
    }

    return rawName;
  }

  if (emailPrefix) {
    return formatEmailPrefixToName(emailPrefix);
  }

  return "Administrador";
}
