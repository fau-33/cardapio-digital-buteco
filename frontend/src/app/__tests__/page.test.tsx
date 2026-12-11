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
      {
        id: "s1",
        categoryId: "srv-petiscos",
        name: "Torresmo da Casa",
        description: "Barriga suína pururucada com limão galego.",
        price: "30.00",
        isNovelty: true,
      },
    ],
  },
  {
    id: "srv-drinks",
    name: "Drinks",
    order: 2,
    products: [
      {
        id: "s2",
        categoryId: "srv-drinks",
        name: "Caipirinha",
        description: "Cachaça artesanal, limão taiti e gelo cristal.",
        price: "18.00",
      },
    ],
  },
];

const getCatalogSection = () => screen.getByTestId("menu-catalog");

const getCatalogHeading = () =>
  within(getCatalogSection()).getByRole("heading", { level: 2 });

describe("HomePage (cardápio público)", () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
  });

  it("renderiza o novo visual Gastrobar Premium, Destaques da Casa, gatos na base e rodapé ZyonTech", async () => {
    apiFetchMock.mockRejectedValue(new Error("offline"));
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Buteco do Papá" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Aberto agora • Atendimento na mesa")
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Petiscos Artesanais • Cerveja Estupidamente Gelada • Drinks Autorais"
      )
    ).toBeInTheDocument();

    const featured = screen.getByRole("region", { name: "Destaques da Casa" });
    expect(
      within(featured).getAllByText("★ Sugestão da Casa").length
    ).toBeLessThanOrEqual(4);
    expect(
      within(featured).getAllByText("★ Sugestão da Casa").length
    ).toBeGreaterThan(0);

    expect(screen.getByTestId("playful-cats-overlay")).toBeInTheDocument();
    expect(screen.getByText("Cardápio Digital por ZyonTech")).toBeInTheDocument();

    const main = screen.getByRole("main");
    expect(main).toHaveClass("pb-24");

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith("/categories/menu")
    );
  });

  it("renderiza o cardápio local imediatamente e mantém-no com a API offline", async () => {
    apiFetchMock.mockRejectedValue(new Error("offline"));
    render(<HomePage />);

    const [first] = INITIAL_MENU_CATEGORIES;
    expect(getCatalogHeading()).toHaveTextContent(first.name);
    expect(
      within(getCatalogSection()).getAllByText(first.products![0].name).length
    ).toBeGreaterThan(0);

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith("/categories/menu")
    );
    expect(getCatalogHeading()).toHaveTextContent(first.name);
  });

  it("filtra os produtos pela categoria selecionada", async () => {
    apiFetchMock.mockRejectedValue(new Error("offline"));
    render(<HomePage />);
    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());

    const [first, second] = INITIAL_MENU_CATEGORIES;
    fireEvent.click(screen.getByRole("button", { name: second.name }));

    expect(getCatalogHeading()).toHaveTextContent(second.name);
    const catalog = getCatalogSection();
    expect(
      within(catalog).getAllByText(second.products![0].name).length
    ).toBeGreaterThan(0);
    const firstOnly = first.products!.find(
      (p) => !second.products!.some((s) => s.name === p.name)
    )!;
    expect(within(catalog).queryByText(firstOnly.name)).not.toBeInTheDocument();
  });

  it("filtra pratos e bebidas em tempo real pela barra de busca e oculta os destaques", async () => {
    apiFetchMock.mockRejectedValue(new Error("offline"));
    render(<HomePage />);
    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());

    const searchInput = screen.getByPlaceholderText(
      /Buscar petiscos, caldos, cervejas/i
    );

    fireEvent.change(searchInput, { target: { value: "camarao" } });

    expect(
      screen.queryByRole("region", { name: "Destaques da Casa" })
    ).not.toBeInTheDocument();
    expect(getCatalogHeading()).toHaveTextContent("Resultados da busca");
    expect(
      within(getCatalogSection()).getByText("Camarão Alho e Óleo")
    ).toBeInTheDocument();
    expect(
      within(getCatalogSection()).getByText("Caldo de Camarão")
    ).toBeInTheDocument();

    // Limpa busca e restaura o carrossel de destaques
    fireEvent.click(
      within(getCatalogSection()).getByRole("button", { name: "Limpar busca" })
    );
    expect(
      screen.getByRole("region", { name: "Destaques da Casa" })
    ).toBeInTheDocument();
  });

  it("abre o modal de detalhes ao clicar em qualquer item do cardápio", async () => {
    apiFetchMock.mockResolvedValue(apiMenu);
    render(<HomePage />);

    const catalog = getCatalogSection();
    await waitFor(() =>
      expect(within(catalog).getByText("Torresmo da Casa")).toBeInTheDocument()
    );

    fireEvent.click(
      within(catalog).getByRole("button", {
        name: /Ver detalhes de Torresmo da Casa/,
      })
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByText("Torresmo da Casa")).toBeInTheDocument();
    expect(
      within(dialog).getByText("Barriga suína pururucada com limão galego.")
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Petiscos")).toBeInTheDocument();
    expect(within(dialog).getByText(/R\$\s?30,00/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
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
    expect(getCatalogHeading()).toHaveTextContent("Petiscos");
    expect(JSON.parse(localStorage.getItem(MENU_CACHE_KEY)!)).toEqual(apiMenu);

    fireEvent.click(screen.getByRole("button", { name: "Drinks" }));
    expect(
      within(getCatalogSection()).getAllByText("Caipirinha").length
    ).toBeGreaterThan(0);
    expect(
      within(getCatalogSection()).queryByText("Torresmo da Casa")
    ).not.toBeInTheDocument();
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
    expect(getCatalogHeading()).toHaveTextContent(
      INITIAL_MENU_CATEGORIES[0].name
    );
  });
});
