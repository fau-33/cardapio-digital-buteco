"use client";

import { Search, X } from "lucide-react";

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  totalResults?: number;
}

export function Header({
  searchQuery = "",
  onSearchChange,
  totalResults,
}: HeaderProps) {
  const hasQuery = searchQuery.trim().length > 0;

  return (
    <header className="relative overflow-hidden border-b border-white/10 bg-[#0B0B0D]">
      {/* Fundo atmosférico radial âmbar/cobre */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 65% at 50% 0%, rgba(245, 158, 11, 0.18) 0%, rgba(217, 119, 6, 0.08) 42%, rgba(11, 11, 13, 0) 78%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-52 w-[26rem] sm:w-[36rem] rounded-full bg-amber-500/15 blur-3xl"
      />

      <div className="relative z-10 max-w-4xl mx-auto px-4 pt-7 pb-7 sm:pt-10 sm:pb-9 flex flex-col items-center text-center">
        {/* Badge de status ao vivo */}
        <div
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141418]/90 border border-white/10 shadow-sm mb-5 backdrop-blur-md"
          role="status"
          aria-live="polite"
        >
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-[11px] sm:text-xs font-medium text-[#F5F5F4]/90 tracking-wide">
            Aberto agora • Atendimento na mesa
          </span>
        </div>

        {/* Logo Oficial em moldura circular com brilho dourado sutil */}
        <div className="relative mb-4">
          <div
            aria-hidden="true"
            className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[#D97706]/50 via-[#F59E0B]/30 to-transparent blur-md opacity-80"
          />
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-1 bg-gradient-to-b from-[#F59E0B]/60 via-[#D97706]/30 to-white/10 shadow-xl shadow-amber-950/50">
            <div className="w-full h-full rounded-full bg-[#141418] p-1.5 flex items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-buteco.png"
                alt="Logo Buteco do Papá"
                width={88}
                height={88}
                className="w-full h-full rounded-full object-contain"
              />
            </div>
          </div>
        </div>

        {/* Título editorial em Playfair Display */}
        <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-[#F5F5F4] leading-tight">
          Buteco do Papá
        </h1>

        {/* Filete ornamental fino em ouro âmbar */}
        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-3 mt-3 mb-3 w-44"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#F59E0B]/60" />
          <span className="h-1.5 w-1.5 rotate-45 bg-[#F59E0B]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#F59E0B]/60" />
        </div>

        {/* Subtítulo refinado */}
        <p className="max-w-xl text-xs sm:text-sm text-zinc-300/90 leading-relaxed font-normal">
          Petiscos Artesanais • Cerveja Estupidamente Gelada • Drinks Autorais
        </p>

        {/* Barra de busca rápida em vidro fosco */}
        {onSearchChange && (
          <div className="w-full max-w-xl mt-6">
            <label htmlFor="menu-search-input" className="sr-only">
              Buscar no cardápio
            </label>
            <div className="relative group">
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-[#F59E0B] transition-colors"
              />
              <input
                id="menu-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar petiscos, caldos, cervejas ou drinks..."
                autoComplete="off"
                className="w-full rounded-2xl bg-[#141418]/75 backdrop-blur-md border border-white/10 pl-11 pr-11 py-3.5 text-sm text-[#F5F5F4] placeholder:text-zinc-500 shadow-lg shadow-black/30 focus:outline-none focus:border-[#F59E0B]/60 focus:ring-2 focus:ring-[#F59E0B]/20 transition-all"
              />
              {hasQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-zinc-400 hover:text-[#F5F5F4] hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            {hasQuery && typeof totalResults === "number" && (
              <p className="mt-2 text-xs text-zinc-400 text-left px-1">
                {totalResults === 0
                  ? `Nenhum item encontrado para "${searchQuery.trim()}"`
                  : totalResults === 1
                    ? `1 item encontrado para "${searchQuery.trim()}"`
                    : `${totalResults} itens encontrados para "${searchQuery.trim()}"`}
              </p>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
