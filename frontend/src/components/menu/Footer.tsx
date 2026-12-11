"use client";

import Link from "next/link";
import { Lock, MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full bg-[#0B0B0D] border-t border-white/10 pt-10 pb-8 px-4 mt-14 text-center text-zinc-400">
      <div className="max-w-4xl mx-auto flex flex-col items-center gap-4">
        <div className="flex flex-col items-center gap-1.5">
          <p className="font-serif text-lg font-bold text-[#F5F5F4] tracking-tight">
            Buteco do Papá
          </p>
          <p className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
            <MapPin size={13} className="text-[#F59E0B] shrink-0" aria-hidden="true" />
            <span>Atendimento presencial na mesa • Petiscos &amp; Bebidas Geladas</span>
          </p>
        </div>

        <p className="max-w-lg text-[11px] text-zinc-500 leading-relaxed">
          Imagens meramente ilustrativas. Preços e disponibilidade sujeitos a
          alteração sem aviso prévio. Consulte nossa equipe sobre taxa de
          serviço opcional.
        </p>

        <div className="w-24 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-xs">
          <p className="text-zinc-500">
            © 2026 Buteco do Papá. Todos os direitos reservados.
          </p>
          <span className="hidden sm:inline text-zinc-700" aria-hidden="true">
            •
          </span>
          <p className="font-semibold text-[#F59E0B]/90 tracking-wide">
            Cardápio Digital por ZyonTech
          </p>
        </div>

        <div className="pt-1">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-[#F59E0B] transition-colors font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded px-2 py-1"
          >
            <Lock size={11} aria-hidden="true" />
            <span>Painel Admin</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
