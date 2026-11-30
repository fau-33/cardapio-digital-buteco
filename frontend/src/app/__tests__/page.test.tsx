import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Category } from "@/types";
import { INITIAL_MENU_CATEGORIES, MENU_CACHE_KEY } from "@/lib/menuCache";

const { apiFetchMock } = vi.hoisted(() => ({ apiFetchMock: vi.fn() }));

vi.mock("@/lib/apiFetch", () => ({
  apiFetch: apiFetchMock,
  warmUpApi: vi.fn(),
  API_URL: "http://api.test",
}));

import HomePage from "@/app/page";

const apiMenu: Category[] = [
  {
    id: "srv-petiscos",
    name: "Petiscos",
    order: 1,
    products: [
      { id: "s1", categoryId: "srv-petiscos", name: "Torresmo da Casa", price: "30.00" },
    ],
  },
  {
    id: "srv-drinks",
    name: "Drinks",
    order: 2,
    products: [
      { id: "s2", categoryId: "srv-drinks", name: "Caipirinha", price: "18.00" },
    ],
  },
];

const productGrid = () => {
  const heading = screen.getByRole("heading", { level: 2 });
  return heading.parentElement as HTMLElement;
};

describe("HomePage (cardápio público)", () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
  });

  it("renderiza o cardápio local imediatamente e mantém-no com a API offline", async () => {
    apiFetchMock.mockRejectedValue(new Error("offline"));
    render(<HomePage />);

    const [first] = INITIAL_MENU_CATEGORIES;
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(first.name);
    expect(
      within(productGrid()).getAllByText(first.products![0].name).length
    ).toBeGreaterThan(0);

    await waitFor(() => expect(apiFetchMock).toHaveBeenCalledWith("/categories/menu"));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(first.name);
  });

  it("filtra os produtos pela categoria selecionada", async () => {
    apiFetchMock.mockRejectedValue(new Error("offline"));
    render(<HomePage />);
    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());

    const [first, second] = INITIAL_MENU_CATEGORIES;
    fireEvent.click(screen.getByRole("button", { name: second.name }));

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(second.name);
    const grid = productGrid();
    expect(
      within(grid).getAllByText(second.products![0].name).length
    ).toBeGreaterThan(0);
    const firstOnly = first.products!.find(
      (p) => !second.products!.some((s) => s.name === p.name)
    )!;
    expect(within(grid).queryByText(firstOnly.name)).not.toBeInTheDocument();
  });

  it("substitui pelo cardápio da API, salva no cache e preserva a categoria pelo nome", async () => {
    let resolveApi: (value: Category[]) => void = () => {};
    apiFetchMock.mockReturnValue(
      new Promise<Category[]>((resolve) => {
        resolveApi = resolve;
      })
    );
    render(<HomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Petiscos" }));
    resolveApi(apiMenu);

    expect(await screen.findAllByText("Torresmo da Casa")).not.toHaveLength(0);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Petiscos");
    expect(JSON.parse(localStorage.getItem(MENU_CACHE_KEY)!)).toEqual(apiMenu);

    fireEvent.click(screen.getByRole("button", { name: "Drinks" }));
    expect(within(productGrid()).getAllByText("Caipirinha").length).toBeGreaterThan(0);
    expect(within(productGrid()).queryByText("Torresmo da Casa")).not.toBeInTheDocument();
  });

  it("usa o cache local (stale) enquanto a API não responde", async () => {
    localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(apiMenu));
    apiFetchMock.mockReturnValue(new Promise(() => {}));
    render(<HomePage />);

    expect(await screen.findAllByText("Torresmo da Casa")).not.toHaveLength(0);
  });

  it("ignora resposta vazia da API", async () => {
    apiFetchMock.mockResolvedValue([]);
    render(<HomePage />);
    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      INITIAL_MENU_CATEGORIES[0].name
    );
  });
});
