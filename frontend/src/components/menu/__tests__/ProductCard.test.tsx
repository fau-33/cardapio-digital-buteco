import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductCard } from "@/components/menu/ProductCard";

const product = {
  id: "p1",
  categoryId: "cat-cervejas",
  name: "Heineken (600ml)",
  price: "17.00",
  isNovelty: true,
  isActive: true,
};

describe("ProductCard", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("exibe nome, preço em BRL e imagem com texto alternativo", () => {
    render(<ProductCard product={product} categoryName="Cervejas" />);
    expect(screen.getAllByText("Heineken (600ml)").length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/Preço: R\$\s?17,00/)).toBeInTheDocument();
    const images = screen.getAllByRole("img");
    for (const img of images) {
      expect(img.getAttribute("alt")?.trim()).toBeTruthy();
    }
    expect(
      screen.getByLabelText("Item em destaque como novidade")
    ).toBeInTheDocument();
  });

  it("abre o modal acessível e fecha com Escape restaurando o scroll", () => {
    vi.useFakeTimers();
    render(<ProductCard product={product} categoryName="Cervejas" />);

    fireEvent.click(
      screen.getByRole("button", { name: /Ampliar foto de Heineken/ })
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("limpa o timeout pendente ao desmontar durante o fechamento", () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearTimeout");
    const { unmount } = render(
      <ProductCard product={product} categoryName="Cervejas" />
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Ampliar foto de Heineken/ })
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Fechar visualização ampliada/ })
    );
    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });
});
