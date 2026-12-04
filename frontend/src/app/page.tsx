"use client";

import { useCallback, useEffect, useState } from "react";
import { Category } from "@/types";
import { apiFetch, warmUpApi } from "@/lib/apiFetch";
import {
  INITIAL_MENU_CATEGORIES,
  getCachedMenu,
  saveMenuToCache,
} from "@/lib/menuCache";
import { Header } from "@/components/menu/Header";
import { CategoryTabs } from "@/components/menu/CategoryTabs";
import { ProductCard } from "@/components/menu/ProductCard";
import { Footer } from "@/components/menu/Footer";
import { CatMeowSound } from "@/components/CatMeowSound";

function resolveSelectedCategoryId(
  nextCategories: Category[],
  prevCategories: Category[],
  prevSelectedId: string | null
): string | null {
  if (nextCategories.length === 0) return null;
  if (!prevSelectedId) return nextCategories[0].id;

  const byExactId = nextCategories.find((c) => c.id === prevSelectedId);
  if (byExactId) return byExactId.id;

  const prevSelected = prevCategories.find((c) => c.id === prevSelectedId);
  if (prevSelected) {
    const normalizedPrevName = prevSelected.name.trim().toLowerCase();
    const byName = nextCategories.find(
      (c) => c.name.trim().toLowerCase() === normalizedPrevName
    );
    if (byName) return byName.id;
  }

  return nextCategories[0].id;
}

type MenuState = {
  categories: Category[];
  selectedCategoryId: string | null;
};

const INITIAL_MENU_STATE: MenuState = {
  categories: INITIAL_MENU_CATEGORIES,
  selectedCategoryId: INITIAL_MENU_CATEGORIES[0]?.id ?? null,
};

function applyMenu(prev: MenuState, nextCategories: Category[]): MenuState {
  return {
    categories: nextCategories,
    selectedCategoryId: resolveSelectedCategoryId(
      nextCategories,
      prev.categories,
      prev.selectedCategoryId
    ),
  };
}

export default function HomePage() {
  const [{ categories, selectedCategoryId }, setMenu] =
    useState<MenuState>(INITIAL_MENU_STATE);

  const setSelectedCategoryId = useCallback((id: string) => {
    setMenu((prev) => ({ ...prev, selectedCategoryId: id }));
  }, []);

  useEffect(() => {
    let cancelled = false;

    // 1. Dispara warm-up silencioso na raiz da API
    warmUpApi();

    async function revalidateMenu() {
      // 2. Aplica a última versão salva no localStorage (Stale). A leitura só pode
      // ocorrer após a hidratação para não divergir do HTML gerado no servidor.
      await Promise.resolve();
      if (cancelled) return;
      const cached = getCachedMenu();
      if (cached && cached.length > 0) {
        setMenu((prev) => applyMenu(prev, cached));
      }

      // 3. Revalida em background no backend (While-Revalidate) sem travar a tela
      try {
        const freshData = await apiFetch<Category[]>("/categories/menu");
        if (cancelled) return;
        if (Array.isArray(freshData) && freshData.length > 0) {
          saveMenuToCache(freshData);
          setMenu((prev) => applyMenu(prev, freshData));
        }
      } catch {
        // Mantém o cardápio instantâneo (cache/fallback) visível sem erro para o cliente
      }
    }

    revalidateMenu();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCategory =
    categories.find((c) => c.id === selectedCategoryId) ?? categories[0];

  return (
    <main className="min-h-screen bg-[#0D0D0D] text-white flex flex-col justify-between pb-0">
      <CatMeowSound />
      <div>
        <Header />

        <CategoryTabs
          categories={categories}
          selectedCategoryId={selectedCategory?.id ?? selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
        />

        <section className="w-full max-w-3xl mx-auto px-3 sm:px-4 py-6">
          {selectedCategory && (
            <div className="w-full">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#F59E0B] mb-4 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 bg-[#F59E0B] rounded-full inline-block shrink-0"></span>
                <span className="truncate">{selectedCategory.name}</span>
              </h2>

              <div className="grid grid-cols-1 gap-3 w-full">
                {(selectedCategory.products ?? []).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={selectedCategory.name}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <Footer />
    </main>
  );
}
