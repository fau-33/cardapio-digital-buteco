import { describe, expect, it } from "vitest";
import { validateRealEmail } from "@/lib/emailValidation";

describe("validateRealEmail", () => {
  it("normaliza e aceita e-mail real", () => {
    expect(validateRealEmail("  Admin.Buteco@Gmail.com ")).toEqual({
      valid: true,
      normalizedEmail: "admin.buteco@gmail.com",
    });
  });

  it.each([
    "",
    "sem-arroba",
    "a@gmail.com",
    "admin@teste.com",
    "admin@mailinator.com",
    "admin@dominio.test",
    "admin@@gmail.com",
  ])("rejeita %j", (email) => {
    const result = validateRealEmail(email);
    expect(result.valid).toBe(false);
    expect(result.error).toBeTruthy();
  });
});
