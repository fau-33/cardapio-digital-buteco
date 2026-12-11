import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductCard } from "@/components/menu/ProductCard";

const product = {
  id: "p1",
  categoryId: "cat-cervejas",
  name: "Heineken (600ml)",
  description: "Cerveja puro malte servida estupidamente gelada na mesa.",
  price: "17.00",
  isNovelty: true,
  isActive: true,
};

describe("ProductCard", () => {
  it("exibe nome, descrição resumida, preço em BRL e imagem com texto alternativo", () => {
    render(<ProductCard product={product} categoryName="Cervejas" />);
    expect(screen.getAllByText("Heineken (600ml)").length).toBeGreaterThan(0);
    expect(
      screen.getByText("Cerveja puro malte servida estupidamente gelada na mesa.")
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Preço: R\$\s?17,00/)).toBeInTheDocument();
    const images = screen.getAllByRole("img");
    for (const img of images) {
      expect(img.getAttribute("alt")?.trim()).toBeTruthy();
    }
    expect(
      screen.getByLabelText("Item em destaque como novidade")
    ).toBeInTheDocument();
  });

  it("exibe badge discreto de Esgotado quando available === false", () => {
    render(
      <ProductCard
        product={{ ...product, available: false }}
        categoryName="Cervejas"
      />
    );

    expect(screen.getByLabelText("Item esgotado")).toHaveTextContent(
      "Esgotado"
    );
    expect(
      screen.queryByLabelText("Item em destaque como novidade")
    ).not.toBeInTheDocument();
  });

  it("abre o modal de detalhes ao tocar no card e fecha com Escape restaurando o scroll", () => {
    render(<ProductCard product={product} categoryName="Cervejas" />);

    fireEvent.click(
      screen.getByRole("button", { name: /Ver detalhes de Heineken/ })
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByText("Cervejas")).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "Cerveja puro malte servida estupidamente gelada na mesa."
      )
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/R\$\s?17,00/)).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("permite alternar zoom da foto e fechar pelo botão fechar", () => {
    render(<ProductCard product={product} categoryName="Cervejas" />);

    fireEvent.click(
      screen.getByRole("button", { name: /Ver detalhes de Heineken/ })
    );

    const zoomBtn = screen.getByRole("button", {
      name: /Aplicar super zoom na foto de Heineken/,
    });
    expect(zoomBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(zoomBtn);
    expect(
      screen.getByRole("button", {
        name: /Reduzir zoom da foto de Heineken/,
      })
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(
      screen.getByRole("button", { name: /Fechar detalhes de Heineken/ })
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
