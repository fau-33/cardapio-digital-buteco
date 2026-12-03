import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_BAR_LOGO_SRC,
  QR_LOGO_NONE_VALUE,
  QR_LOGO_STORAGE_KEY,
} from "@/lib/qrPlaque";

const {
  replaceMock,
  pushMock,
  generateA4Mock,
  generateMediumMock,
  printA4Mock,
  generateRawQrMock,
} = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  pushMock: vi.fn(),
  generateA4Mock: vi.fn(),
  generateMediumMock: vi.fn(),
  printA4Mock: vi.fn(),
  generateRawQrMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: pushMock,
  }),
}));

vi.mock("@/lib/api", () => ({
  API_URL: "http://api.test",
  warmUpApi: vi.fn(),
}));

vi.mock("@/lib/qrPlaque", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/qrPlaque")>();
  return {
    ...actual,
    generateA4FourMediumLabelsPngBlob: generateA4Mock,
    generateMediumTableLabelPngBlob: generateMediumMock,
    printA4FourMediumLabels: printA4Mock,
    generateRawQrCodePngBlob: generateRawQrMock,
  };
});

import DeveloperQrCodePage from "@/app/admin/dev/page";

function createDevJwt(): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(
    JSON.stringify({
      sub: "dev-1",
      name: "Flavio Felix",
      email: "flavioleandrovasco@gmail.com",
    })
  );
  return `${header}.${body}.signature`;
}

describe("Gerador de Etiqueta / QR Code com Logo (/admin/dev)", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("admin_token", createDevJwt());
    replaceMock.mockReset();
    pushMock.mockReset();
    generateA4Mock.mockReset().mockResolvedValue(new Blob(["a4"], { type: "image/png" }));
    generateMediumMock.mockReset().mockResolvedValue(new Blob(["label"], { type: "image/png" }));
    printA4Mock.mockReset().mockResolvedValue(undefined);
    generateRawQrMock.mockReset().mockResolvedValue(new Blob(["qr"], { type: "image/png" }));

    URL.createObjectURL = vi.fn(() => "blob:download");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("exibe a pré-visualização com a logo padrão do bar e permite remover e restaurar", async () => {
    render(<DeveloperQrCodePage />);

    const badge = await screen.findByTestId("qr-logo-preview-badge");
    expect(badge.className).toContain("w-[28%]");
    expect(badge.className).toContain("h-[28%]");
    expect(
      screen.getByText("Logo oficial do Buteco ativa (28% • ECC H)")
    ).toBeInTheDocument();
    const previewImg = badge.querySelector("img") as HTMLImageElement;
    expect(previewImg.getAttribute("src")).toBe(DEFAULT_BAR_LOGO_SRC);

    // Remover Logo -> volta ao QR Code limpo
    fireEvent.click(screen.getByRole("button", { name: /Remover Logo/i }));

    expect(screen.queryByTestId("qr-logo-preview-badge")).not.toBeInTheDocument();
    expect(localStorage.getItem(QR_LOGO_STORAGE_KEY)).toBe(QR_LOGO_NONE_VALUE);

    // Exportação sem logo passa null
    fireEvent.click(
      screen.getByRole("button", {
        name: /Baixar Folha A4 \(4 Etiquetas p\/ Recortar\)/i,
      })
    );
    await waitFor(() => {
      expect(generateA4Mock).toHaveBeenCalledWith(expect.any(String), null);
    });

    // Restaurar logo padrão
    fireEvent.click(screen.getByRole("button", { name: /Usar Logo Padrão/i }));
    const restoredBadge = await screen.findByTestId("qr-logo-preview-badge");
    expect(restoredBadge.querySelector("img")?.getAttribute("src")).toBe(
      DEFAULT_BAR_LOGO_SRC
    );
  });

  it("permite fazer upload de logo personalizada e repassa a DataURL para todas as exportações", async () => {
    render(<DeveloperQrCodePage />);

    await screen.findByRole("button", { name: /Colocar Logo no QR Code/i });

    const fileInput = screen.getByLabelText(
      /Selecionar imagem da logo para o QR Code/i
    ) as HTMLInputElement;

    const logoFile = new File(["mock-logo-binary"], "minha-logo.png", {
      type: "image/png",
    });

    fireEvent.change(fileInput, { target: { files: [logoFile] } });

    let uploadedDataUrl = "";
    await waitFor(() => {
      const badge = screen.getByTestId("qr-logo-preview-badge");
      const src = badge.querySelector("img")?.getAttribute("src") ?? "";
      expect(src).toMatch(/^data:image\/png;base64,/);
      uploadedDataUrl = src;
    });

    expect(
      screen.getByText("Logo personalizada ativa (28% • ECC H)")
    ).toBeInTheDocument();

    expect(localStorage.getItem(QR_LOGO_STORAGE_KEY)).toBe(uploadedDataUrl);

    // 1. Baixar Folha A4 (2x2)
    fireEvent.click(
      screen.getByRole("button", {
        name: /Baixar Folha A4 \(4 Etiquetas p\/ Recortar\)/i,
      })
    );
    await waitFor(() => {
      expect(generateA4Mock).toHaveBeenCalledWith(
        expect.any(String),
        uploadedDataUrl
      );
    });

    // 2. Baixar Etiqueta Média (PNG)
    fireEvent.click(
      screen.getByRole("button", { name: /Baixar Etiqueta Média \(PNG\)/i })
    );
    await waitFor(() => {
      expect(generateMediumMock).toHaveBeenCalledWith(
        expect.any(String),
        uploadedDataUrl
      );
    });

    // 3. Imprimir Folha A4 (2x2)
    fireEvent.click(
      screen.getByRole("button", { name: /Imprimir Folha A4 \(2×2\)/i })
    );
    await waitFor(() => {
      expect(printA4Mock).toHaveBeenCalledWith(
        expect.any(String),
        uploadedDataUrl
      );
    });

    // 4. Baixar só QR Code (1000×1000)
    fireEvent.click(
      screen.getByRole("button", { name: /Baixar só QR Code \(1000×1000\)/i })
    );
    await waitFor(() => {
      expect(generateRawQrMock).toHaveBeenCalledWith(
        expect.any(String),
        uploadedDataUrl
      );
    });
  });
});
