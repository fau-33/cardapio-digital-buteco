"use client";

import { useState } from "react";
import { Product } from "@/types";
import {
  getFallbackProductImageUrl,
  getProductImageAlt,
  getProductImageUrl,
} from "@/lib/productImage";

export interface FeaturedMenuItem {
  product: Product;
  categoryName: string;
}

interface FeaturedCarouselProps {
  items: FeaturedMenuItem[];
  onSelectProduct: (product: Product, categoryName: string) => void;
}

function FeaturedCard({
  item,
  onSelectProduct,
}: {
  item: FeaturedMenuItem;
  onSelectProduct: (product: Product, categoryName: string) => void;
}) {
  const { product, categoryName } = item;
  const primaryUrl = getProductImageUrl(product, categoryName);
  const fallbackUrl = getFallbackProductImageUrl(product.name, categoryName);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const imageSrc = failedUrl === primaryUrl ? fallbackUrl : primaryUrl;
  const imageAlt = getProductImageAlt(product, categoryName);
  const isSoldOut = product.available === false || product.isActive === false;

  const formattedPrice = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(product.price));

  return (
    <button
      type="button"
      onClick={() => onSelectProduct(product, categoryName)}
      aria-label={`Ver detalhes de ${product.name}, ${formattedPrice}`}
      className="group snap-start shrink-0 w-[76vw] max-w-[285px] sm:w-[270px] text-left rounded-2xl bg-[#141418] border border-white/10 hover:border-[#F59E0B]/50 overflow-hidden shadow-lg shadow-black/40 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0D] flex flex-col"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1B1B22]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          width={640}
          height={480}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (imageSrc !== fallbackUrl) {
              setFailedUrl(primaryUrl);
            }
          }}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
            isSoldOut ? "grayscale opacity-60" : ""
          }`}
        />

        {/* Gradiente sutil inferior para integração com o card escuro */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#141418] via-[#141418]/40 to-transparent"
        />

        {/* Selo Dourado Sugestão da Casa */}
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-[#0B0B0D] text-[11px] font-bold shadow-md shadow-black/40">
          ★ Sugestão da Casa
        </span>

        {isSoldOut && (
          <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#0B0B0D]/85 border border-white/15 text-zinc-300 text-[10px] font-semibold backdrop-blur-sm">
            Esgotado
          </span>
        )}
      </div>

      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          <span className="text-[11px] font-medium text-amber-400/85">
            {categoryName}
          </span>
          <h3 className="mt-0.5 font-serif text-base sm:text-lg font-semibold text-[#F5F5F4] leading-snug line-clamp-1 group-hover:text-amber-200 transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <span className="text-base sm:text-lg font-extrabold text-[#F59E0B] tabular-nums tracking-tight">
            {formattedPrice}
          </span>
          <span className="text-xs font-medium text-zinc-400 group-hover:text-[#F5F5F4] transition-colors">
            Ver detalhes
          </span>
        </div>
      </div>
    </button>
  );
}

export function FeaturedCarousel({
  items,
  onSelectProduct,
}: FeaturedCarouselProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Destaques da Casa"
      className="w-full max-w-4xl mx-auto pt-6 pb-5 px-4"
    >
      <div className="flex items-end justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-semibold text-[#F59E0B] tracking-wide mb-0.5">
            Sugestão do Chef
          </p>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#F5F5F4] leading-tight">
            Destaques da Casa
          </h2>
        </div>
        <span className="text-xs text-zinc-400 hidden sm:inline">
          Deslize para explorar
        </span>
      </div>

      <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
        {items.slice(0, 4).map((item) => (
          <FeaturedCard
            key={item.product.id}
            item={item}
            onSelectProduct={onSelectProduct}
          />
        ))}
      </div>
    </section>
  );
}
