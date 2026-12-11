"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SearchX } from "lucide-react";
import { Category, Product } from "@/types";
import { apiFetch, warmUpApi } from "@/lib/apiFetch";
import {
  INITIAL_MENU_CATEGORIES,
  getCachedMenu,
  saveMenuToCache,
} from "@/lib/menuCache";
import { Header } from "@/components/menu/Header";
import {
  FeaturedCarousel,
  FeaturedMenuItem,
} from "@/components/menu/FeaturedCarousel";
import { CategoryTabs } from "@/components/menu/CategoryTabs";
import { CategoryTabsSkeleton } from "@/components/menu/CategoryTabsSkeleton";
import { ProductCard } from "@/components/menu/ProductCard";
import { MenuSkeletonList } from "@/components/menu/ProductSkeleton";
import { ProductDetailModal } from "@/components/menu/ProductDetailModal";
import { Footer } from "@/components/menu/Footer";
import { CatMeowSound } from "@/components/CatMeowSound";
import { PlayfulCatsOverlay } from "@/components/PlayfulCatsOverlay";

function normalizeSearchText(value?: string | null): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

const FEATURED_KEYWORDS = [
  "siri catado",
  "arrumadinho",
  "cupim c/ aipim",
  "camarao alho",
  "heineken (600ml)",
  "caldo de camarao",
];

function selectFeaturedItems(categories: Category[]): FeaturedMenuItem[] {
  const allAvailable: FeaturedMenuItem[] = [];
  for (const category of categories) {
    for (const product of category.products ?? []) {
      const isSoldOut = product.available === false || product.isActive === false;
      if (!isSoldOut) {
        allAvailable.push({ product, categoryName: category.name });
      }
    }
  }

  const picked: FeaturedMenuItem[] = [];
  const pickedIds = new Set<string>();

  const addIfNew = (item: FeaturedMenuItem) => {
    if (picked.length >= 4 || pickedIds.has(item.product.id)) return;
    picked.push(item);
    pickedIds.add(item.product.id);
  };

  // 1. Prioriza itens marcados como novidade
  for (const item of allAvailable) {
    if (item.product.isNovelty) {
      addIfNew(item);
    }
  }

  // 2. Destaca pratos e bebidas assinatura da casa
  for (const keyword of FEATURED_KEYWORDS) {
    const match = allAvailable.find((item) =>
      normalizeSearchText(item.product.name).includes(keyword)
    );
    if (match) {
      addIfNew(match);
    }
  }

  // 3. Completa até 4 itens distribuindo entre categorias disponíveis
  for (const category of categories) {
    const firstInCat = allAvailable.find(
      (item) =>
        item.product.categoryId === category.id && !pickedIds.has(item.product.id)
    );
    if (firstInCat) {
      addIfNew(firstInCat);
    }
  }

  for (const item of allAvailable) {
    addIfNew(item);
  }

  return picked;
}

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

type SelectedProductModalState = {
  product: Product;
  categoryName?: string;
  triggerEl?: HTMLElement | null;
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
  const [searchQuery, setSearchQuery] = useState("");
  const [activeProductModal, setActiveProductModal] =
    useState<SelectedProductModalState | null>(null);

  const catalogSectionRef = useRef<HTMLElement>(null);

  const handleSelectCategory = useCallback((id: string) => {
    setSearchQuery("");
    setMenu((prev) => ({ ...prev, selectedCategoryId: id }));
    if (
      catalogSectionRef.current &&
      typeof catalogSectionRef.current.scrollIntoView === "function"
    ) {
      catalogSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, []);

  const handleOpenProductModal = useCallback(
    (
      product: Product,
      categoryName?: string,
      triggerEl?: HTMLElement | null
    ) => {
      setActiveProductModal({ product, categoryName, triggerEl });
    },
    []
  );

  const handleCloseProductModal = useCallback(() => {
    setActiveProductModal(null);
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

  const featuredItems = useMemo(
    () => selectFeaturedItems(categories),
    [categories]
  );

  const normalizedQuery = normalizeSearchText(searchQuery);
  const hasActiveSearch = normalizedQuery.length > 0;

  const searchResults = useMemo(() => {
    if (!hasActiveSearch) return [];
    const matches: { product: Product; categoryName: string }[] = [];

    for (const category of categories) {
      const catMatch = normalizeSearchText(category.name).includes(
        normalizedQuery
      );
      for (const product of category.products ?? []) {
        const nameMatch = normalizeSearchText(product.name).includes(
          normalizedQuery
        );
        const descMatch = normalizeSearchText(product.description).includes(
          normalizedQuery
        );
        const altMatch = normalizeSearchText(product.altText).includes(
          normalizedQuery
        );

        if (catMatch || nameMatch || descMatch || altMatch) {
          matches.push({ product, categoryName: category.name });
        }
      }
    }

    return matches;
  }, [categories, hasActiveSearch, normalizedQuery]);

  const activeCategoryProducts = selectedCategory?.products ?? [];

  return (
    <main className="min-h-screen bg-[#0B0B0D] text-[#F5F5F4] flex flex-col justify-between pb-24">
      <CatMeowSound />

      <div>
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          totalResults={hasActiveSearch ? searchResults.length : undefined}
        />

        {!hasActiveSearch && categories.length > 0 && (
          <FeaturedCarousel
            items={featuredItems}
            onSelectProduct={(product, categoryName) =>
              handleOpenProductModal(product, categoryName)
            }
          />
        )}

        {categories.length === 0 ? (
          <CategoryTabsSkeleton />
        ) : (
          <CategoryTabs
            categories={categories}
            selectedCategoryId={
              hasActiveSearch
                ? null
                : (selectedCategory?.id ?? selectedCategoryId)
            }
            onSelectCategory={handleSelectCategory}
          />
        )}

        {categories.length === 0 ? (
          <MenuSkeletonList />
        ) : (
          <section
            ref={catalogSectionRef}
            id="menu-catalogo"
            data-testid="menu-catalog"
            className="w-full max-w-4xl mx-auto px-4 py-7 scroll-mt-20"
          >
            {hasActiveSearch ? (
              <div className="w-full">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-6 rounded-full bg-[#F59E0B] shrink-0"
                    />
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#F5F5F4] truncate">
                      Resultados da busca
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-xs font-semibold text-[#F59E0B] hover:text-amber-300 transition-colors shrink-0"
                  >
                    Limpar busca
                  </button>
                </div>

                {searchResults.length === 0 ? (
                  <div className="rounded-2xl bg-[#141418] border border-white/10 p-8 sm:p-10 text-center flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-[#F59E0B]">
                      <SearchX size={22} aria-hidden="true" />
                    </div>
                    <p className="font-serif text-lg font-semibold text-[#F5F5F4]">
                      Nenhum item encontrado
                    </p>
                    <p className="text-xs sm:text-sm text-zinc-400 max-w-sm">
                      Não encontramos resultados para &ldquo;{searchQuery.trim()}
                      &rdquo;. Tente buscar por outro petisco, caldo ou bebida.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="mt-2 px-5 py-2.5 rounded-full bg-[#F59E0B] text-[#0B0B0D] text-xs font-bold hover:bg-amber-400 transition-colors"
                    >
                      Voltar ao cardápio
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 w-full">
                    {searchResults.map(({ product, categoryName }) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        categoryName={categoryName}
                        showCategoryBadge
                        onSelect={handleOpenProductModal}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              selectedCategory && (
                <div className="w-full" data-testid="category-section">
                  <div className="flex items-center gap-3 mb-5">
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-7 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] shrink-0"
                    />
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#F5F5F4] truncate">
                      {selectedCategory.name}
                    </h2>
                    <div
                      aria-hidden="true"
                      className="hidden sm:block h-px flex-1 bg-gradient-to-r from-white/15 to-transparent"
                    />
                    <span className="text-xs font-medium text-zinc-400 tabular-nums shrink-0 ml-auto sm:ml-0">
                      {activeCategoryProducts.length}{" "}
                      {activeCategoryProducts.length === 1 ? "item" : "itens"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 w-full">
                    {activeCategoryProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        categoryName={selectedCategory.name}
                        onSelect={handleOpenProductModal}
                      />
                    ))}
                  </div>
                </div>
              )
            )}
          </section>
        )}
      </div>

      <Footer />

      <ProductDetailModal
        product={activeProductModal?.product ?? null}
        categoryName={activeProductModal?.categoryName}
        onClose={handleCloseProductModal}
        restoreFocusTo={activeProductModal?.triggerEl}
      />

      <PlayfulCatsOverlay />
    </main>
  );
}
