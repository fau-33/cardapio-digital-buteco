"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import {
  ADMIN_GATE_STORAGE_KEY,
  attemptUnlockAdminGate,
  isAdminGateUnlocked,
} from "@/lib/adminGate";

type AdminGateProps = {
  children: ReactNode;
};

export function AdminGate({ children }: AdminGateProps) {
  const [checked, setChecked] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setUnlocked(isAdminGateUnlocked());
    setChecked(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === ADMIN_GATE_STORAGE_KEY && event.newValue === "true") {
        setUnlocked(true);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleUnlock = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (attemptUnlockAdminGate(password)) {
      setUnlocked(true);
      setPassword("");
      return;
    }

    setError("Senha de acesso incorreta. Tente novamente.");
  };

  if (!checked) {
    return (
      <main className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center">
        <Loader2 className="animate-spin text-[#F59E0B]" size={28} />
      </main>
    );
  }

  if (unlocked) {
    return <>{children}</>;
  }

  return (
    <main className="relative min-h-screen bg-[#ffffff] bg-[url('/images/admin-bahia-bg.jpg')] bg-center sm:bg-right bg-contain bg-no-repeat text-white flex flex-col justify-center px-4 py-12 overflow-hidden">
      <div className="relative z-10 max-w-md w-full mx-auto bg-[#18181B]/75 backdrop-blur-md border border-white/20 rounded-2xl p-8 shadow-2xl shadow-black/50">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-[#F59E0B] transition-colors mb-6"
        >
          <ArrowLeft size={16} /> Voltar para o Cardápio
        </Link>

        <div className="text-center mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-buteco.png"
            alt="Logo Buteco do Papá"
            width={40}
            height={40}
            className="w-10 h-10 rounded-full object-contain mx-auto mb-3 shadow-md"
          />
          <h1 className="text-2xl font-black text-[#F59E0B] tracking-wide uppercase">
            Buteco do Papá
          </h1>
          <p className="text-sm text-zinc-300 mt-1">
            Acesso Restrito • Painel Administrativo
          </p>
        </div>

        <div className="bg-amber-500/10 border border-amber-500/25 text-amber-100 text-xs p-3.5 rounded-xl mb-6 flex items-start gap-2.5 leading-relaxed">
          <ShieldCheck
            size={16}
            className="text-[#F59E0B] shrink-0 mt-0.5"
          />
          <span>
            Área exclusiva da equipe do bar. Digite a senha de acesso do painel
            para liberar a tela de login.
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-lg mb-5 text-center"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleUnlock} className="space-y-4">
          <div>
            <label
              htmlFor="admin-gate-password"
              className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2"
            >
              Senha de Acesso do Painel
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                <KeyRound size={18} />
              </span>
              <input
                id="admin-gate-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                required
                autoFocus
                autoComplete="off"
                className="w-full bg-[#0D0D0D] border border-[#27272A] rounded-xl py-3 pl-10 pr-11 text-white text-sm focus:outline-none focus:border-[#F59E0B] transition-colors placeholder:text-zinc-500"
                placeholder="Digite a senha do painel"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-[#F59E0B] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!password.trim()}
            className="w-full mt-2 bg-[#F59E0B] hover:bg-[#d9822b] text-black font-extrabold uppercase text-xs tracking-wider py-3.5 rounded-xl transition-all shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            Desbloquear Painel
          </button>
        </form>
      </div>
    </main>
  );
}
