export const OFFICIAL_MENU_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://cardapio-buteco-papa.vercel.app";

export const SHORT_MENU_DOMAIN = OFFICIAL_MENU_URL.replace(
  /^https?:\/\//i,
  ""
).replace(/\/+$/, "");

export function getQrCodeImageUrl(url: string = OFFICIAL_MENU_URL): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&format=png&margin=20&ecc=H&data=${encodeURIComponent(
    url
  )}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar imagem: ${src}`));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Gera um arquivo PNG de alta resolução (1200x1650px) da plaquinha de mesa
 * completa ("BUTECO DO PAPÁ" + faixa "CARDÁPIO DIGITAL" + QR Code ECC-H +
 * instrução "Aponte a câmera do seu celular para acessar" + domínio no rodapé).
 */
export async function generateTablePlaquePngBlob(
  menuUrl: string = OFFICIAL_MENU_URL
): Promise<Blob> {
  const qrUrl = getQrCodeImageUrl(menuUrl);
  const qrResponse = await fetch(qrUrl);
  if (!qrResponse.ok) {
    throw new Error("Não foi possível carregar o QR Code em alta resolução.");
  }
  const qrBlob = await qrResponse.blob();
  const qrObjectUrl = URL.createObjectURL(qrBlob);

  try {
    const qrImg = await loadImage(qrObjectUrl);

    const width = 1200;
    const height = 1650;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Contexto 2D do Canvas indisponível.");
    }

    // 1. Fundo branco externo (margem de impressão e corte)
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);

    // Linha pontilhada discreta de guia de corte
    ctx.save();
    ctx.strokeStyle = "#D4D4D8";
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 44);
    ctx.stroke();
    ctx.restore();

    // 2. Cartão principal escuro (#0D0D0D) com borda âmbar (#F59E0B)
    const cardX = 56;
    const cardY = 56;
    const cardW = width - 112;
    const cardH = height - 112;

    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
    ctx.fillStyle = "#0D0D0D";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#F59E0B";
    ctx.stroke();
    ctx.restore();

    // 3. Cabeçalho: Nome do Bar ("BUTECO DO PAPÁ")
    ctx.fillStyle = "#F59E0B";
    ctx.font = "900 66px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BUTECO DO PAPÁ", width / 2, 175);

    ctx.fillStyle = "#E4E4E7";
    ctx.font = "700 26px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("PETISCOS • CERVEJAS GELADAS • DRINKS", width / 2, 235);

    // 4. Faixa/Badge de alto contraste: "CARDÁPIO DIGITAL"
    const badgeW = 760;
    const badgeH = 110;
    const badgeX = (width - badgeW) / 2;
    const badgeY = 290;

    ctx.save();
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 24);
    ctx.fillStyle = "#F59E0B";
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#0D0D0D";
    ctx.font = "900 56px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CARDÁPIO DIGITAL", width / 2, badgeY + badgeH / 2 + 2);

    // 5. Moldura branca central com o QR Code nítido
    const qrBoxSize = 780;
    const qrBoxX = (width - qrBoxSize) / 2;
    const qrBoxY = 445;

    ctx.save();
    drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#F59E0B";
    ctx.stroke();
    ctx.restore();

    const qrPadding = 35;
    ctx.drawImage(
      qrImg,
      qrBoxX + qrPadding,
      qrBoxY + qrPadding,
      qrBoxSize - qrPadding * 2,
      qrBoxSize - qrPadding * 2
    );

    // 6. Instrução amigável abaixo do QR Code
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 38px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "Aponte a câmera do seu celular",
      width / 2,
      1305
    );

    ctx.fillStyle = "#F59E0B";
    ctx.font = "800 36px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(
      "para acessar nosso cardápio completo!",
      width / 2,
      1360
    );

    // 7. Rodapé com o link curto oficial
    const footerW = 820;
    const footerH = 74;
    const footerX = (width - footerW) / 2;
    const footerY = 1430;

    ctx.save();
    drawRoundedRect(ctx, footerX, footerY, footerW, footerH, 18);
    ctx.fillStyle = "#18181B";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#3F3F46";
    ctx.stroke();
    ctx.restore();

    const shortDomain = menuUrl
      .replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "");

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 28px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
    ctx.fillText(shortDomain, width / 2, footerY + footerH / 2 + 2);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Falha ao exportar PNG da plaquinha."));
        },
        "image/png",
        1.0
      );
    });
  } finally {
    URL.revokeObjectURL(qrObjectUrl);
  }
}

/**
 * Abre uma janela de impressão limpa com a plaquinha de mesa em alta definição
 * pronta para imprimir diretamente ou salvar como PDF.
 */
export async function printTablePlaque(menuUrl: string = OFFICIAL_MENU_URL) {
  const blob = await generateTablePlaquePngBlob(menuUrl);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Erro ao preparar impressão."));
    reader.readAsDataURL(blob);
  });

  const printWin = window.open("", "_blank", "width=850,height=1100");
  if (!printWin) {
    throw new Error(
      "O navegador bloqueou a janela de impressão. Permita pop-ups para imprimir."
    );
  }

  printWin.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Plaquinha de Mesa - Buteco do Papá (Cardápio Digital)</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: #f4f4f5;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 16px;
    }
    .plaque-img {
      width: 105mm;
      max-width: 100%;
      height: auto;
      background: #fff;
      box-shadow: 0 10px 30px rgba(0,0,0,0.18);
      border-radius: 12px;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .plaque-img { box-shadow: none; width: 115mm; }
    }
  </style>
</head>
<body>
  <img src="${dataUrl}" alt="Plaquinha Cardápio Digital - Buteco do Papá" class="plaque-img" onload="setTimeout(() => { window.focus(); window.print(); }, 250);" />
</body>
</html>`);
  printWin.document.close();
}
