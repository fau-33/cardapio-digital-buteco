"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, RotateCcw, Trash2 } from "lucide-react";
import {
  DEFAULT_BAR_LOGO_SRC,
  readImageFileAsDataUrl,
  saveQrLogo,
} from "@/lib/qrPlaque";

type QrCodeWithLogoPreviewProps = {
  qrCodeImageUrl: string;
  menuUrl: string;
  logoSrc: string | null;
  sizeClassName?: string;
};

export function QrCodeWithLogoPreview({
  qrCodeImageUrl,
  menuUrl,
  logoSrc,
  sizeClassName = "w-40 h-40 sm:w-44 sm:h-44",
}: QrCodeWithLogoPreviewProps) {
  return (
    <div className={`relative inline-block ${sizeClassName}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qrCodeImageUrl}
        alt={`QR Code do Cardápio Digital - ${menuUrl}`}
        width={192}
        height={192}
        className="w-full h-full object-contain block"
      />
      {logoSrc && (
        <div
          data-testid="qr-logo-preview-badge"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[21%] h-[21%] rounded-[26%] bg-white border border-zinc-200 shadow-sm p-[2.3%] flex items-center justify-center overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="Logo do bar no centro do QR Code"
            className="w-full h-full object-contain"
          />
        </div>
      )}
    </div>
  );
}

type QrLogoControlsProps = {
  logoSrc: string | null;
  onChangeLogo: (nextLogoSrc: string | null) => void;
  onNotice?: (message: string) => void;
  compact?: boolean;
};

export function QrLogoControls({
  logoSrc,
  onChangeLogo,
  onNotice,
  compact = false,
}: QrLogoControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      saveQrLogo(dataUrl);
      onChangeLogo(dataUrl);
      onNotice?.("Logo personalizada aplicada no centro do QR Code!");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Não foi possível carregar a logo selecionada.";
      setError(msg);
    }
  };

  const handleUseDefaultLogo = () => {
    setError("");
    saveQrLogo(DEFAULT_BAR_LOGO_SRC);
    onChangeLogo(DEFAULT_BAR_LOGO_SRC);
    onNotice?.("Logo padrão do Buteco aplicada no centro do QR Code!");
  };

  const handleRemoveLogo = () => {
    setError("");
    saveQrLogo(null);
    onChangeLogo(null);
    onNotice?.("Logo removida. QR Code limpo restaurado.");
  };

  const isDefaultLogo = logoSrc === DEFAULT_BAR_LOGO_SRC;

  return (
    <div
      className={`bg-[#0D0D0D] border border-[#27272A] rounded-xl ${
        compact ? "p-3 space-y-2.5" : "p-3.5 space-y-3"
      }`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt="Miniatura da logo selecionada"
              className="w-6 h-6 rounded-md bg-white p-0.5 object-contain border border-zinc-700 shrink-0"
            />
          ) : (
            <div className="w-6 h-6 rounded-md bg-[#18181B] border border-dashed border-zinc-600 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-200">
              Logo no Centro do QR Code
            </p>
            <p className="text-[10px] text-zinc-400 truncate">
              {logoSrc
                ? isDefaultLogo
                  ? "Logo oficial do Buteco ativa (21% • ECC H)"
                  : "Logo personalizada ativa (21% • ECC H)"
                : "Sem logo — exibindo QR Code limpo"}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-[11px] text-red-400 font-medium">
          {error}
        </p>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label="Selecionar imagem da logo para o QR Code"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 bg-[#18181B] hover:bg-[#27272A] text-[#F59E0B] border border-[#F59E0B]/40 font-extrabold uppercase text-[11px] tracking-wider py-2 px-3 rounded-lg transition-colors cursor-pointer"
        >
          <ImagePlus size={14} />
          Colocar Logo no QR Code
        </button>

        {!isDefaultLogo && (
          <button
            type="button"
            onClick={handleUseDefaultLogo}
            className="inline-flex items-center justify-center gap-1.5 bg-[#18181B] hover:bg-[#27272A] text-zinc-200 border border-[#27272A] font-bold uppercase text-[10px] tracking-wider py-2 px-3 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw size={13} className="text-[#F59E0B]" />
            Usar Logo Padrão
          </button>
        )}

        {logoSrc && (
          <button
            type="button"
            onClick={handleRemoveLogo}
            className="inline-flex items-center justify-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-bold uppercase text-[10px] tracking-wider py-2 px-3 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 size={13} />
            Remover Logo
          </button>
        )}
      </div>
    </div>
  );
}
