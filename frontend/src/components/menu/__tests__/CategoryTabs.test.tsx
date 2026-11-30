import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CategoryTabs } from "@/components/menu/CategoryTabs";

const categories = [
  { id: "cat-petiscos", name: "Petiscos" },
  { id: "cat-caldos", name: "Caldos" },
  { id: "cat-cervejas", name: "Cervejas" },
];

describe("CategoryTabs", () => {
  it("marca a categoria selecionada com aria-pressed", () => {
    render(
      <CategoryTabs
        categories={categories}
        selectedCategoryId="cat-caldos"
        onSelectCategory={vi.fn()}
      />
    );
    expect(
      screen.getByRole("region", { name: "Categorias do cardápio" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Caldos" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Petiscos" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("notifica a seleção de outra categoria", () => {
    const onSelect = vi.fn();
    render(
      <CategoryTabs
        categories={categories}
        selectedCategoryId="cat-petiscos"
        onSelectCategory={onSelect}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Cervejas" }));
    expect(onSelect).toHaveBeenCalledWith("cat-cervejas");
  });

  it("avança para a próxima categoria pela seta quando há overflow (telas 360-430px)", () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(360);
    const onSelect = vi.fn();
    render(
      <CategoryTabs
        categories={categories}
        selectedCategoryId="cat-petiscos"
        onSelectCategory={onSelect}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Próxima categoria" }));
    expect(onSelect).toHaveBeenCalledWith("cat-caldos");
  });

  it("remove o listener de resize ao desmontar", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(
      <CategoryTabs
        categories={categories}
        selectedCategoryId="cat-petiscos"
        onSelectCategory={vi.fn()}
      />
    );
    unmount();
    expect(removeSpy).toHaveBeenCalledWith("resize", expect.any(Function));
  });

  it("não renderiza nada sem categorias", () => {
    const { container } = render(
      <CategoryTabs
        categories={[]}
        selectedCategoryId={null}
        onSelectCategory={vi.fn()}
      />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
