"use client";

import { Category } from "@/types";
import { useRef, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CategoryTabsProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string) => void;
}

export function CategoryTabs({
  categories,
  selectedCategoryId,
  onSelectCategory,
}: CategoryTabsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 10);
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [categories]);

  // Centraliza a pílula ativa automaticamente
  useEffect(() => {
    if (scrollRef.current && selectedCategoryId) {
      const activeEl = scrollRef.current.querySelector(
        `[data-category-id="${selectedCategoryId}"]`
      ) as HTMLElement;
      if (activeEl) {
        const containerWidth = scrollRef.current.clientWidth;
        const elLeft = activeEl.offsetLeft;
        const elWidth = activeEl.clientWidth;
        scrollRef.current.scrollTo({
          left: elLeft - containerWidth / 2 + elWidth / 2,
          behavior: "smooth",
        });
      }
    }
  }, [selectedCategoryId]);

  const scrollByAmount = (offset: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  const handlePrevCategory = () => {
    const currentIndex = categories.findIndex(
      (c) => c.id === selectedCategoryId
    );
    if (currentIndex > 0) {
      onSelectCategory(categories[currentIndex - 1].id);
    }
  };

  const handleNextCategory = () => {
    const currentIndex = categories.findIndex(
      (c) => c.id === selectedCategoryId
    );
    if (currentIndex < categories.length - 1 && currentIndex !== -1) {
      onSelectCategory(categories[currentIndex + 1].id);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setHasMoved(false);
    setStartX(e.pageX - (scrollRef.current?.offsetLeft || 0));
    setScrollLeft(scrollRef.current?.scrollLeft || 0);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const x = e.pageX - (scrollRef.current?.offsetLeft || 0);
    const walk = x - startX;
    if (Math.abs(walk) > 5) {
      setHasMoved(true);
    }
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollLeft - walk;
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  if (categories.length === 0) return null;

  return (
    <div
      className="w-full sticky top-0 z-30 backdrop-blur-xl bg-[#0B0B0D]/85 border-b border-white/10"
      role="region"
      aria-label="Categorias do cardápio"
    >
      <div className="max-w-4xl mx-auto relative flex items-center px-2">
        {showLeftArrow && (
          <button
            type="button"
            onClick={() => {
              scrollByAmount(-180);
              handlePrevCategory();
            }}
            className="absolute left-1.5 z-10 bg-[#141418]/95 hover:bg-[#1E1E26] text-[#F59E0B] border border-white/10 p-2 rounded-full shadow-lg shadow-black/50 transition-all flex items-center justify-center backdrop-blur-md active:scale-95 touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            aria-label="Categoria anterior"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
        )}

        <nav
          ref={scrollRef}
          onScroll={checkScroll}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="w-full overflow-x-auto py-3.5 px-7 no-scrollbar flex items-center gap-2 select-none cursor-grab active:cursor-grabbing scroll-smooth"
        >
          {categories.map((category) => {
            const isActive = selectedCategoryId === category.id;

            return (
              <button
                key={category.id}
                type="button"
                data-category-id={category.id}
                onClick={(e) => {
                  if (hasMoved) {
                    e.preventDefault();
                    return;
                  }
                  onSelectCategory(category.id);
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0D] ${
                  isActive
                    ? "bg-[#F59E0B] text-[#0B0B0D] shadow-md shadow-amber-500/25 font-bold"
                    : "bg-[#141418] text-zinc-300 hover:text-[#F5F5F4] hover:bg-[#1E1E26] border border-white/10"
                }`}
                aria-pressed={isActive}
              >
                {category.name}
              </button>
            );
          })}
        </nav>

        {showRightArrow && (
          <button
            type="button"
            onClick={() => {
              scrollByAmount(180);
              handleNextCategory();
            }}
            className="absolute right-1.5 z-10 bg-[#141418]/95 hover:bg-[#1E1E26] text-[#F59E0B] border border-white/10 p-2 rounded-full shadow-lg shadow-black/50 transition-all flex items-center justify-center backdrop-blur-md active:scale-95 touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            aria-label="Próxima categoria"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
