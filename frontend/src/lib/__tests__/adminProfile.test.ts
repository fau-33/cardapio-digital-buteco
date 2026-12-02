import { describe, expect, it } from "vitest";
import {
  formatAdminDisplayName,
  formatEmailPrefixToName,
} from "@/lib/adminProfile";

describe("adminProfile (formatAdminDisplayName)", () => {
  it("usa o nome real cadastrado ou vindo do Google quando disponível", () => {
    expect(
      formatAdminDisplayName({
        name: "Flávio Leandro",
        email: "fau_felix30@hotmail.com",
      })
    ).toBe("Flávio Leandro");

    expect(
      formatAdminDisplayName({
        name: "  Dono   do Buteco  ",
        email: "donodobuteco@gmail.com",
      })
    ).toBe("Dono do Buteco");
  });

  it("limpa o prefixo do e-mail para contas antigas sem nome salvo ou com o prefixo bruto salvo como nome", () => {
    expect(
      formatAdminDisplayName({
        name: "fau_felix30",
        email: "fau_felix30@hotmail.com",
      })
    ).toBe("Fau Felix");

    expect(
      formatAdminDisplayName({
        name: "",
        email: "fau_felix30@hotmail.com",
      })
    ).toBe("Fau Felix");

    expect(
      formatAdminDisplayName({
        email: "joao.silva_1990@gmail.com",
      })
    ).toBe("Joao Silva");

    expect(
      formatAdminDisplayName({
        name: "dono_do_bar2026",
        email: "dono_do_bar2026@gmail.com",
      })
    ).toBe("Dono do Bar");
  });

  it("formata corretamente quando o campo name contém um endereço de e-mail completo", () => {
    expect(
      formatAdminDisplayName({
        name: "maria-clara.souza99@outlook.com",
        email: "maria-clara.souza99@outlook.com",
      })
    ).toBe("Maria Clara Souza");
  });

  it("retorna Administrador como fallback seguro quando não há letras válidas", () => {
    expect(formatAdminDisplayName(null)).toBe("Administrador");
    expect(formatAdminDisplayName({ name: "", email: "12345@gmail.com" })).toBe(
      "Administrador"
    );
    expect(formatEmailPrefixToName("999_00")).toBe("Administrador");
  });
});
