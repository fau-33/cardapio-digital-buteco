"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Sparkles, Tag, X, ZoomIn, ZoomOut } from "lucide-react";
import { Product } from "@/types";
import {
  getFallbackProductImageUrl,
  getHighResProductImageUrl,
  getProductImageAlt,
  getProductImageUrl,
} from "@/lib/productImage";

interface ProductDetailModalProps {
  product: Product | null;
  categoryName?: string;
  onClose: () => void;
  restoreFocusTo?: HTMLElement | null;
}

interface ProductDetailDialogProps {
  product: Product;
  categoryName?: string;
  onClose: () => void;
  restoreFocusTo?: HTMLElement | null;
}

function ProductDetailDialog({
  product,
  categoryName,
  onClose,
  restoreFocusTo,
}: ProductDetailDialogProps) {
  const [isExtraZoomed, setIsExtraZoomed] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(restoreFocusTo ?? null);

  const uniqueId = useId();
  const modalTitleId = `product-detail-title-${uniqueId}`;
  const modalDescId = `product-detail-desc-${uniqueId}`;

  useEffect(() => {
    restoreFocusRef.current = restoreFocusTo ?? null;
  }, [restoreFocusTo]);

  const handleClose = useCallback(() => {
    onClose();
    restoreFocusRef.current?.focus();
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleClose]);

  const formattedPrice = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(product.price));

  const primaryUrl = getProductImageUrl(product, categoryName);
  const fallbackUrl = getFallbackProductImageUrl(product.name, categoryName);
  const imageSrc = failedUrl === primaryUrl ? fallbackUrl : primaryUrl;
  const highResImageSrc = getHighResProductImageUrl(imageSrc);
  const imageAlt = getProductImageAlt(product, categoryName);
  const fullDescription = product.description?.trim() || imageAlt;
  const isSoldOut = product.available === false || product.isActive === false;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={modalTitleId}
      aria-describedby={modalDescId}
      onClick={handleClose}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/80 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-sheet relative w-full max-w-lg bg-[#141418] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl shadow-black/90 max-h-[92vh] flex flex-col"
      >
        {/* Indicador de puxador mobile */}
        <div
          aria-hidden="true"
          className="sm:hidden flex justify-center pt-2.5 pb-1.5 bg-[#141418]"
        >
          <span className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Botões superiores (Zoom + Fechar) */}
        <div className="absolute top-4 right-3.5 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExtraZoomed((prev) => !prev)}
            aria-label={
              isExtraZoomed
                ? `Reduzir zoom da foto de ${product.name}`
                : `Aplicar super zoom na foto de ${product.name}`
            }
            aria-pressed={isExtraZoomed}
            title={isExtraZoomed ? "Reduzir zoom" : "Ampliar imagem"}
            className="bg-[#0B0B0D]/80 hover:bg-[#1E1E26] text-zinc-200 hover:text-[#F59E0B] border border-white/15 p-2.5 rounded-full shadow-lg backdrop-blur-md transition-all duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            {isExtraZoomed ? (
              <ZoomOut size={17} aria-hidden="true" />
            ) : (
              <ZoomIn size={17} aria-hidden="true" />
            )}
          </button>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label={`Fechar detalhes de ${product.name}`}
            title="Fechar (Esc)"
            className="bg-[#0B0B0D]/80 hover:bg-[#F59E0B] text-[#F5F5F4] hover:text-[#0B0B0D] border border-white/15 hover:border-[#F59E0B] p-2.5 rounded-full shadow-lg backdrop-blur-md transition-all duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        {/* Foto ampliada do item */}
        <div
          onClick={() => setIsExtraZoomed((prev) => !prev)}
          className={`relative w-full aspect-[4/3] max-h-[48vh] bg-[#1B1B22] overflow-hidden select-none shrink-0 ${
            isExtraZoomed ? "cursor-zoom-out" : "cursor-zoom-in"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={highResImageSrc}
            alt={imageAlt}
            width={960}
            height={720}
            decoding="async"
            onError={() => {
              if (imageSrc !== fallbackUrl) {
                setFailedUrl(primaryUrl);
              }
            }}
            className={`w-full h-full object-cover block transition-transform duration-500 ease-out ${
              isExtraZoomed ? "scale-135" : "scale-100"
            } ${isSoldOut ? "grayscale opacity-65" : ""}`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#141418] via-[#141418]/40 to-transparent"
          />
        </div>

        {/* Conteúdo descritivo completo */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {categoryName && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-semibold">
                <Tag size={12} aria-hidden="true" />
                <span>{categoryName}</span>
              </span>
            )}

            {product.isNovelty && !isSoldOut && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/40 text-xs font-semibold">
                <Sparkles size={12} aria-hidden="true" />
                <span>Novidade</span>
              </span>
            )}

            {isSoldOut && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-300 border border-white/15 text-xs font-semibold">
                Esgotado
              </span>
            )}
          </div>

          <div className="flex items-start justify-between gap-4">
            <h3
              id={modalTitleId}
              className="font-serif text-2xl sm:text-[26px] font-bold text-[#F5F5F4] leading-tight"
            >
              {product.name}
            </h3>
            <span
              className={`text-xl sm:text-2xl font-extrabold tabular-nums tracking-tight whitespace-nowrap shrink-0 pt-0.5 ${
                isSoldOut ? "text-zinc-500 line-through" : "text-[#F59E0B]"
              }`}
            >
              {formattedPrice}
            </span>
          </div>

          <p
            id={modalDescId}
            className="text-sm text-zinc-300 leading-relaxed"
          >
            {fullDescription}
          </p>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-xs text-zinc-400">
            <span>
              {isSoldOut
                ? "Item temporariamente indisponível."
                : "Atendimento na mesa • Solicite ao garçom"}
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#F5F5F4] font-semibold border border-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function ProductDetailModal({
  product,
  categoryName,
  onClose,
  restoreFocusTo,
}: ProductDetailModalProps) {
  if (!product || typeof document === "undefined") {
    return null;
  }

  return (
    <ProductDetailDialog
      key={product.id}
      product={product}
      categoryName={categoryName}
      onClose={onClose}
      restoreFocusTo={restoreFocusTo}
    />
  );
}
