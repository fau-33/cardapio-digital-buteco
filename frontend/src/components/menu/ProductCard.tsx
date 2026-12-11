"use client";

import { useRef, useState } from "react";
import { Product } from "@/types";
import {
  getFallbackProductImageUrl,
  getProductImageAlt,
  getProductImageUrl,
} from "@/lib/productImage";
import { ProductDetailModal } from "@/components/menu/ProductDetailModal";

interface ProductCardProps {
  product: Product;
  categoryName?: string;
  showCategoryBadge?: boolean;
  onSelect?: (
    product: Product,
    categoryName?: string,
    triggerEl?: HTMLElement | null
  ) => void;
}

export function ProductCard({
  product,
  categoryName,
  showCategoryBadge = false,
  onSelect,
}: ProductCardProps) {
  const formattedPrice = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(product.price));

  const primaryUrl = getProductImageUrl(product, categoryName);
  const fallbackUrl = getFallbackProductImageUrl(product.name, categoryName);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [internalModalOpen, setInternalModalOpen] = useState(false);
  const [internalTriggerEl, setInternalTriggerEl] =
    useState<HTMLElement | null>(null);

  const triggerButtonRef = useRef<HTMLButtonElement>(null);

  const imageSrc = failedUrl === primaryUrl ? fallbackUrl : primaryUrl;
  const imageAlt = getProductImageAlt(product, categoryName);
  const cardDescription = product.description?.trim() || imageAlt;
  const isSoldOut = product.available === false || product.isActive === false;

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(product, categoryName, triggerButtonRef.current);
      return;
    }
    setInternalTriggerEl(triggerButtonRef.current);
    setInternalModalOpen(true);
  };

  return (
    <>
      <article
        className={`group w-full max-w-full overflow-hidden rounded-2xl bg-[#141418] border border-white/10 transition-all duration-300 shadow-sm shadow-black/30 ${
          isSoldOut
            ? "opacity-75"
            : "hover:border-[#F59E0B]/45 hover:bg-[#18181E] hover:shadow-lg hover:shadow-black/50"
        }`}
        aria-label={`${product.name}${product.isNovelty ? ", novidade" : ""}${isSoldOut ? ", esgotado" : ""}, preço ${formattedPrice}`}
      >
        <button
          ref={triggerButtonRef}
          type="button"
          onClick={handleCardClick}
          aria-haspopup="dialog"
          aria-label={`Ver detalhes de ${product.name}, ${formattedPrice}${isSoldOut ? ", esgotado" : ""}`}
          className="w-full h-full text-left p-3.5 sm:p-4 flex items-stretch justify-between gap-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F59E0B] cursor-pointer"
        >
          {/* Informações do item */}
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5 py-0.5">
            <div>
              {showCategoryBadge && categoryName && (
                <span className="inline-block text-[11px] font-medium text-amber-400/85 mb-1">
                  {categoryName}
                </span>
              )}

              <div className="flex items-start gap-2 flex-wrap">
                <h3 className="font-semibold text-[15px] sm:text-base text-[#F5F5F4] leading-snug break-words line-clamp-2 group-hover:text-amber-200 transition-colors">
                  {product.name}
                </h3>

                {product.isNovelty && !isSoldOut && (
                  <span
                    className="inline-flex items-center bg-amber-500/15 text-amber-300 border border-amber-500/35 text-[10px] font-bold px-2 py-0.5 rounded-full tracking-wide shrink-0 mt-0.5"
                    aria-label="Item em destaque como novidade"
                  >
                    Novidade
                  </span>
                )}

                {isSoldOut && (
                  <span
                    className="inline-flex items-center bg-zinc-800/90 text-zinc-300 border border-white/15 text-[10px] font-semibold px-2 py-0.5 rounded-full tracking-wide shrink-0 mt-0.5"
                    aria-label="Item esgotado"
                  >
                    Esgotado
                  </span>
                )}
              </div>

              {cardDescription && (
                <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2 leading-relaxed break-words">
                  {cardDescription}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span
                className={`text-sm sm:text-base font-extrabold tabular-nums tracking-tight whitespace-nowrap ${
                  isSoldOut ? "text-zinc-500 line-through" : "text-[#F59E0B]"
                }`}
                aria-label={`Preço: ${formattedPrice}`}
              >
                {formattedPrice}
              </span>
            </div>
          </div>

          {/* Foto do item */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 aspect-square rounded-xl overflow-hidden shrink-0 border border-white/10 bg-[#1B1B22] self-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt={imageAlt}
              width={400}
              height={400}
              loading="lazy"
              decoding="async"
              onError={() => {
                if (imageSrc !== fallbackUrl) {
                  setFailedUrl(primaryUrl);
                }
              }}
              className={`w-full h-full object-cover block transition-transform duration-500 ease-out group-hover:scale-105 ${
                isSoldOut ? "grayscale opacity-60" : ""
              }`}
            />
          </div>
        </button>
      </article>

      {!onSelect && (
        <ProductDetailModal
          product={internalModalOpen ? product : null}
          categoryName={categoryName}
          onClose={() => setInternalModalOpen(false)}
          restoreFocusTo={internalTriggerEl}
        />
      )}
    </>
  );
}
