"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  QrCode,
  Download,
  Printer,
  Copy,
  Check,
  ShieldCheck,
  ExternalLink,
  ArrowLeft,
  Code2,
  Loader2,
  LayoutDashboard,
  Server,
  Smartphone,
} from "lucide-react";
import { API_URL, warmUpApi } from "@/lib/api";
import {
  OFFICIAL_MENU_URL,
  SHORT_MENU_DOMAIN,
  getQrCodeImageUrl,
  generateTablePlaquePngBlob,
  printTablePlaque,
} from "@/lib/qrPlaque";

export default function DeveloperQrCodePage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingPlaque, setDownloadingPlaque] = useState(false);
  const [printingPlaque, setPrintingPlaque] = useState(false);
  const [downloadingRawQr, setDownloadingRawQr] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    warmUpApi();

    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("token");

    if (urlToken) {
      localStorage.setItem("admin_token", urlToken);
      window.history.replaceState({}, "", "/admin/dev");
    }

    const token = localStorage.getItem("admin_token");
    if (!token) {
      router.replace("/admin/login?redirect=/admin/dev");
      return;
    }

    setAuthChecked(true);
  }, [router]);

  if (!authChecked) {
    return (
      <main className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center">
        <Loader2 className="animate-spin text-[#F59E0B]" size={28} />
      </main>
    );
  }

  const qrCodeImageUrl = getQrCodeImageUrl(OFFICIAL_MENU_URL);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleCopyMenuUrl = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_MENU_URL);
      setCopiedLink(true);
      showNotice("Link permanente do cardápio copiado!");
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showNotice("Não foi possível copiar o link automaticamente.");
    }
  };

  const handleDownloadPlaque = async () => {
    setDownloadingPlaque(true);
    try {
      const blob = await generateTablePlaquePngBlob(OFFICIAL_MENU_URL);
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = "plaquinha-mesa-cardapio-digital-buteco-do-papa.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      showNotice(
        "Plaquinha de Mesa (Cardápio Digital • 1200×1650 PNG) baixada!"
      );
    } catch {
      window.open(qrCodeImageUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingPlaque(false);
    }
  };

  const handlePrintPlaque = async () => {
    setPrintingPlaque(true);
    try {
      await printTablePlaque(OFFICIAL_MENU_URL);
      showNotice("Janela de impressão da plaquinha de mesa aberta!");
    } catch (err: unknown) {
      showNotice(
        err instanceof Error
          ? err.message
          : "Não foi possível abrir a impressão."
      );
    } finally {
      setPrintingPlaque(false);
    }
  };

  const handleDownloadRawQrCode = async () => {
    setDownloadingRawQr(true);
    try {
      const response = await fetch(qrCodeImageUrl);
      if (!response.ok) throw new Error("Falha ao gerar arquivo PNG.");
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = "qrcode-puro-cardapio-buteco-do-papa-1000x1000.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      showNotice("QR Code puro (1000×1000 PNG) baixado!");
    } catch {
      window.open(qrCodeImageUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingRawQr(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0D0D0D] text-white pb-16">
      {/* Header do Desenvolvedor */}
      <header className="sticky top-0 z-30 bg-[#0D0D0D]/95 backdrop-blur border-b border-[#27272A]">
        <div className="max-w-4xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/40 flex items-center justify-center text-[#F59E0B]">
              <Code2 size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-white">
                  ZyonTech • Área do Desenvolvedor
                </h1>
                <span className="text-[10px] bg-amber-500/20 text-[#F59E0B] border border-amber-500/40 px-2.5 py-0.5 rounded-full font-extrabold uppercase">
                  Flávio Félix
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Gerador Oficial de Plaquinha de Mesa (Cardápio Digital) e Ferramentas Técnicas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#18181B] hover:bg-[#27272A] text-zinc-200 border border-[#27272A] px-3 py-2 rounded-xl transition-colors"
            >
              <LayoutDashboard size={14} className="text-[#F59E0B]" />
              Dashboard Admin
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#18181B] hover:bg-[#27272A] text-zinc-200 border border-[#27272A] px-3 py-2 rounded-xl transition-colors"
            >
              <ArrowLeft size={14} className="text-[#F59E0B]" />
              Cardápio Público
            </Link>
          </div>
        </div>
      </header>

      {feedback && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#18181B] border border-[#F59E0B]/40 text-amber-200 text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl">
          {feedback}
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 pt-8 space-y-6">
        {/* Card Principal: Gerador de Plaquinha de Mesa com QR Code Oficial */}
        <section className="bg-[#18181B] border border-[#27272A] rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col md:flex-row items-center gap-8">
            {/* Pré-visualização fiel da Plaquinha de Mesa do Cardápio Digital */}
            <div className="bg-white p-3 rounded-3xl shadow-2xl shrink-0">
              <div className="w-72 sm:w-80 bg-[#0D0D0D] border-4 border-[#F59E0B] rounded-2xl p-5 flex flex-col items-center text-center shadow-inner">
                <span className="text-lg sm:text-xl font-black uppercase tracking-wider text-[#F59E0B]">
                  BUTECO DO PAPÁ
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300 mt-0.5">
                  Petiscos • Cervejas Geladas • Drinks
                </span>

                {/* Faixa de alto contraste CARDÁPIO DIGITAL */}
                <div className="mt-3 w-full bg-[#F59E0B] text-[#0D0D0D] font-black text-sm sm:text-base uppercase tracking-wider py-2 px-4 rounded-xl shadow-md">
                  CARDÁPIO DIGITAL
                </div>

                {/* Moldura Branca do QR Code */}
                <div className="mt-3.5 bg-white p-3 rounded-2xl border-2 border-[#F59E0B] shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrCodeImageUrl}
                    alt={`QR Code do Cardápio Digital - ${OFFICIAL_MENU_URL}`}
                    width={220}
                    height={220}
                    className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                  />
                </div>

                {/* Instrução curta e amigável */}
                <div className="mt-3.5 space-y-0.5">
                  <p className="text-xs font-extrabold text-white flex items-center justify-center gap-1.5">
                    <Smartphone size={14} className="text-[#F59E0B] shrink-0" />
                    <span>Aponte a câmera do seu celular</span>
                  </p>
                  <p className="text-[11px] font-extrabold text-[#F59E0B]">
                    para acessar nosso cardápio completo!
                  </p>
                </div>

                {/* Link curto no rodapé */}
                <div className="mt-3 w-full bg-[#18181B] border border-[#27272A] rounded-lg py-1.5 px-2.5">
                  <span className="text-[10px] font-mono font-bold text-zinc-400">
                    {SHORT_MENU_DOMAIN}
                  </span>
                </div>
              </div>
            </div>

            {/* Informações e Ações do QR Code */}
            <div className="flex-1 space-y-5 w-full">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-[#F59E0B] text-xs font-extrabold uppercase tracking-wider">
                  <QrCode size={16} />
                  <span>Plaquinha de Mesa Pronta para Impressão</span>
                </div>
                <h2 className="text-xl font-black text-white uppercase tracking-wide">
                  QR Code • Cardápio Digital das Mesas
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Layout completo com identificação imediata de{" "}
                  <strong className="text-[#F59E0B]">CARDÁPIO DIGITAL</strong>{" "}
                  para displays acrílicos, adesivos ou plaquinhas plastificadas
                  nas mesas do <strong className="text-white">Buteco do Papá</strong>.
                </p>
              </div>

              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3.5 flex items-start gap-3">
                <ShieldCheck
                  size={20}
                  className="text-emerald-400 shrink-0 mt-0.5"
                />
                <p className="text-xs text-emerald-200 leading-relaxed font-medium">
                  QR Code estático e vitalício com alta redundância (ECC H - 30%).
                  Qualquer alteração de preços, fotos ou novos pratos no painel
                  reflete automaticamente neste mesmo código.
                </p>
              </div>

              {/* Link Ativo + Copiar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Link Oficial Embutido no QR Code
                  </label>
                  <a
                    href={OFFICIAL_MENU_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F59E0B] hover:underline"
                  >
                    Testar link <ExternalLink size={12} />
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={OFFICIAL_MENU_URL}
                    className="w-full bg-[#0D0D0D] border border-[#27272A] rounded-xl py-3 px-3.5 text-xs text-[#F59E0B] font-mono select-all focus:outline-none focus:border-[#F59E0B]"
                  />
                  <button
                    type="button"
                    onClick={handleCopyMenuUrl}
                    className={`inline-flex items-center gap-1.5 shrink-0 px-4 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all cursor-pointer ${
                      copiedLink
                        ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                        : "bg-[#0D0D0D] hover:bg-[#27272A] border-[#27272A] text-white"
                    }`}
                  >
                    {copiedLink ? (
                      <>
                        <Check size={14} /> Copiado!
                      </>
                    ) : (
                      <>
                        <Copy size={14} /> Copiar
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Botões de Download da Plaquinha Completa + Impressão */}
              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  disabled={downloadingPlaque}
                  onClick={handleDownloadPlaque}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#F59E0B] hover:bg-[#d9822b] text-black font-extrabold uppercase text-xs tracking-wider py-3.5 px-6 rounded-xl transition-all shadow-lg shadow-amber-500/15 disabled:opacity-50 cursor-pointer"
                >
                  {downloadingPlaque ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Montando
                      Plaquinha de Mesa (PNG Alta Resolução)...
                    </>
                  ) : (
                    <>
                      <Download size={16} /> Baixar Plaquinha de Mesa Completa
                      (PNG Alta Resolução)
                    </>
                  )}
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={printingPlaque}
                    onClick={handlePrintPlaque}
                    className="inline-flex items-center justify-center gap-2 bg-[#0D0D0D] hover:bg-[#27272A] text-white border border-[#27272A] font-extrabold uppercase text-xs tracking-wider py-3 px-4 rounded-xl transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {printingPlaque ? (
                      <>
                        <Loader2 size={15} className="animate-spin text-[#F59E0B]" />
                        Preparando...
                      </>
                    ) : (
                      <>
                        <Printer size={15} className="text-[#F59E0B]" />
                        Imprimir / Salvar PDF
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={downloadingRawQr}
                    onClick={handleDownloadRawQrCode}
                    className="inline-flex items-center justify-center gap-2 bg-[#0D0D0D] hover:bg-[#27272A] text-zinc-300 border border-[#27272A] font-bold uppercase text-[11px] tracking-wider py-3 px-4 rounded-xl transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {downloadingRawQr ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Baixando...
                      </>
                    ) : (
                      <>
                        <QrCode size={14} className="text-[#F59E0B]" />
                        Baixar só QR Code (1000×1000)
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Diagnóstico Técnico Rápido do Ambiente */}
        <section className="bg-[#18181B] border border-[#27272A] rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
            <Server size={15} className="text-[#F59E0B]" />
            <span>Configuração Técnica do Ambiente (ZyonTech)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-[#0D0D0D] border border-[#27272A] rounded-xl p-3">
              <span className="text-zinc-500 block text-[10px] uppercase font-bold">
                URL do Cardápio (Vercel)
              </span>
              <span className="font-mono text-zinc-200 break-all">
                {OFFICIAL_MENU_URL}
              </span>
            </div>
            <div className="bg-[#0D0D0D] border border-[#27272A] rounded-xl p-3">
              <span className="text-zinc-500 block text-[10px] uppercase font-bold">
                Endpoint da API (Render)
              </span>
              <span className="font-mono text-zinc-200 break-all">
                {API_URL}
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
