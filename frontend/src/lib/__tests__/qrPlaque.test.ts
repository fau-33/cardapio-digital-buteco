import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_BAR_LOGO_SRC,
  QR_LOGO_BADGE_RATIO,
  QR_LOGO_STORAGE_KEY,
  drawLogoCenteredOnQr,
  generateA4FourMediumLabelsPngBlob,
  generateMediumTableLabelPngBlob,
  generateRawQrCodePngBlob,
  getQrCodeImageUrl,
  loadSavedQrLogo,
  readImageFileAsDataUrl,
  saveQrLogo,
} from "@/lib/qrPlaque";

function createMockCanvasContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    clip: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
    setLineDash: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "left" as CanvasTextAlign,
    textBaseline: "alphabetic" as CanvasTextBaseline,
  };
}

describe("qrPlaque (logo centralizada no QR Code e exportações)", () => {
  const originalImage = globalThis.Image;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.Image = originalImage;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it("gera URL do QR Code com ECC H (30% de redundância) e usa proporção de logo de 28% dentro do limite seguro", () => {
    const url = getQrCodeImageUrl("https://cardapio-buteco-papa.vercel.app");
    expect(url).toContain("ecc=H");
    expect(url).toContain("size=1000x1000");
    expect(QR_LOGO_BADGE_RATIO).toBe(0.28);
    expect(QR_LOGO_BADGE_RATIO).toBeLessThan(0.3);
  });

  it("salva e carrega a preferência da logo no localStorage (padrão, personalizada e removida)", () => {
    expect(loadSavedQrLogo()).toBe(DEFAULT_BAR_LOGO_SRC);

    saveQrLogo("data:image/png;base64,AAA");
    expect(localStorage.getItem(QR_LOGO_STORAGE_KEY)).toBe(
      "data:image/png;base64,AAA"
    );
    expect(loadSavedQrLogo()).toBe("data:image/png;base64,AAA");

    saveQrLogo(null);
    expect(loadSavedQrLogo()).toBeNull();

    saveQrLogo(DEFAULT_BAR_LOGO_SRC);
    expect(loadSavedQrLogo()).toBe(DEFAULT_BAR_LOGO_SRC);
  });

  it("converte arquivo PNG/JPG/WebP em DataURL e rejeita arquivos que não são imagens", async () => {
    const pngFile = new File(["fake-png-bytes"], "logo.png", {
      type: "image/png",
    });
    const dataUrl = await readImageFileAsDataUrl(pngFile);
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);

    const txtFile = new File(["hello"], "notes.txt", { type: "text/plain" });
    await expect(readImageFileAsDataUrl(txtFile)).rejects.toThrow(
      /Formato inválido/i
    );
  });

  it("desenha a logo centralizada no QR Code preservando proporção (object-contain) dentro da moldura branca de 28%", () => {
    const ctx = createMockCanvasContext();
    const logoImg = {
      naturalWidth: 400,
      naturalHeight: 200,
      width: 400,
      height: 200,
    } as HTMLImageElement;

    drawLogoCenteredOnQr(
      ctx as unknown as CanvasRenderingContext2D,
      logoImg,
      100,
      200,
      1000
    );

    expect(ctx.fill).toHaveBeenCalled();
    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.clip).toHaveBeenCalled();
    expect(ctx.drawImage).toHaveBeenCalledTimes(1);

    const [, drawX, drawY, drawW, drawH] = ctx.drawImage.mock.calls[0];
    // Proporção 2:1 preservada
    expect(drawW / drawH).toBeCloseTo(2, 2);
    // Largura desenhada ocupa quase toda a moldura de 28% (280px), mantendo padding reduzido
    expect(drawW).toBeGreaterThan(250);
    expect(drawW).toBeLessThan(280);
    // Centralizada no QR (centro em x=600, y=700)
    expect(drawX + drawW / 2).toBeCloseTo(600, 1);
    expect(drawY + drawH / 2).toBeCloseTo(700, 1);
  });

  describe("exportações em Canvas com e sem logo", () => {
    let mockCtx: ReturnType<typeof createMockCanvasContext>;

    beforeEach(() => {
      mockCtx = createMockCanvasContext();

      URL.createObjectURL = vi.fn(() => "blob:mock-url");
      URL.revokeObjectURL = vi.fn();

      vi.spyOn(globalThis, "fetch").mockResolvedValue({
        ok: true,
        blob: async () => new Blob(["png"], { type: "image/png" }),
      } as Response);

      class MockImage {
        crossOrigin = "";
        naturalWidth = 300;
        naturalHeight = 300;
        width = 300;
        height = 300;
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        private _src = "";
        get src() {
          return this._src;
        }
        set src(value: string) {
          this._src = value;
          setTimeout(() => this.onload?.(), 0);
        }
      }
      globalThis.Image = MockImage as unknown as typeof Image;

      const originalCreateElement = document.createElement.bind(document);
      vi.spyOn(document, "createElement").mockImplementation(
        (tagName: string) => {
          if (tagName.toLowerCase() === "canvas") {
            return {
              width: 0,
              height: 0,
              getContext: () => mockCtx,
              toBlob: (cb: (blob: Blob | null) => void) =>
                cb(new Blob(["exported-png"], { type: "image/png" })),
            } as unknown as HTMLCanvasElement;
          }
          return originalCreateElement(tagName);
        }
      );
    });

    it("generateRawQrCodePngBlob desenha QR + logo quando logoSrc é fornecido e apenas QR quando null", async () => {
      const blobWithLogo = await generateRawQrCodePngBlob(
        "https://cardapio-buteco-papa.vercel.app",
        "data:image/png;base64,AAA"
      );
      expect(blobWithLogo.type).toBe("image/png");
      expect(mockCtx.drawImage).toHaveBeenCalledTimes(2);

      mockCtx.drawImage.mockClear();

      const blobWithoutLogo = await generateRawQrCodePngBlob(
        "https://cardapio-buteco-papa.vercel.app",
        null
      );
      expect(blobWithoutLogo.type).toBe("image/png");
      expect(mockCtx.drawImage).toHaveBeenCalledTimes(1);
    });

    it("generateMediumTableLabelPngBlob inclui a logo centralizada na etiqueta 9x11cm e suporta versão sem logo", async () => {
      await generateMediumTableLabelPngBlob(
        "https://cardapio-buteco-papa.vercel.app",
        DEFAULT_BAR_LOGO_SRC
      );
      // 1 QR Code + 1 Logo centralizada
      expect(mockCtx.drawImage).toHaveBeenCalledTimes(2);

      mockCtx.drawImage.mockClear();

      await generateMediumTableLabelPngBlob(
        "https://cardapio-buteco-papa.vercel.app",
        null
      );
      // Apenas 1 QR Code limpo
      expect(mockCtx.drawImage).toHaveBeenCalledTimes(1);
    });

    it("generateA4FourMediumLabelsPngBlob desenha a logo nas 4 etiquetas (2x2) com guias de corte", async () => {
      await generateA4FourMediumLabelsPngBlob(
        "https://cardapio-buteco-papa.vercel.app",
        "data:image/png;base64,AAA"
      );
      // 4 etiquetas × (1 QR Code + 1 Logo) = 8 drawImage
      expect(mockCtx.drawImage).toHaveBeenCalledTimes(8);
      expect(mockCtx.fillText).toHaveBeenCalledWith(
        "✂ LINHA DE CORTE",
        expect.any(Number),
        expect.any(Number)
      );

      mockCtx.drawImage.mockClear();

      await generateA4FourMediumLabelsPngBlob(
        "https://cardapio-buteco-papa.vercel.app",
        null
      );
      // 4 etiquetas × 1 QR Code limpo = 4 drawImage
      expect(mockCtx.drawImage).toHaveBeenCalledTimes(4);
    });
  });
});
