import { describe, expect, it } from "vitest";
import {
  INITIAL_MENU_CATEGORIES,
  MENU_CACHE_KEY,
  getCachedMenu,
  saveMenuToCache,
} from "@/lib/menuCache";

describe("menuCache", () => {
  it("retorna null quando não há cache", () => {
    expect(getCachedMenu()).toBeNull();
  });

  it("salva e recupera o cardápio", () => {
    const menu = [{ id: "cat-1", name: "Petiscos", products: [] }];
    saveMenuToCache(menu);
    expect(getCachedMenu()).toEqual(menu);
  });

  it("ignora JSON corrompido", () => {
    localStorage.setItem(MENU_CACHE_KEY, "{corrompido");
    expect(getCachedMenu()).toBeNull();
  });

  it("não sobrescreve o cache com lista vazia", () => {
    saveMenuToCache([{ id: "cat-1", name: "Petiscos" }]);
    saveMenuToCache([]);
    expect(getCachedMenu()).toHaveLength(1);
  });

  it("cardápio local de fallback tem categorias ordenadas e produtos acessíveis", () => {
    expect(INITIAL_MENU_CATEGORIES.length).toBeGreaterThan(0);
    const orders = INITIAL_MENU_CATEGORIES.map((c) => c.order ?? 0);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));

    for (const category of INITIAL_MENU_CATEGORIES) {
      const names = (category.products ?? []).map((p) => p.name);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
      for (const product of category.products ?? []) {
        expect(product.categoryId).toBe(category.id);
        expect(product.isActive).toBe(true);
        expect(product.altText?.trim()).toBeTruthy();
        expect(Number(product.price)).toBeGreaterThan(0);
      }
    }
  });
});
