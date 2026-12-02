export const OFFICIAL_MENU_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://cardapio-buteco-papa.vercel.app";

export const SHORT_MENU_DOMAIN = OFFICIAL_MENU_URL.replace(
  /^https?:\/\//i,
  ""
).replace(/\/+$/, "");

export const DEFAULT_BAR_LOGO_SRC = "/logo-buteco.png";
export const QR_LOGO_STORAGE_KEY = "buteco_qr_logo_src_v1";
export const QR_LOGO_NONE_VALUE = "none";

/**
 * Proporção da moldura central da logo sobre a largura do QR Code (21%).
 * Fica dentro da faixa recomendada de 20%–22%, preservando leitura instantânea
 * graças à correção de erro ECC H (30% de redundância).
 */
export const QR_LOGO_BADGE_RATIO = 0.21;

export function getQrCodeImageUrl(url: string = OFFICIAL_MENU_URL): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&format=png&margin=20&ecc=H&data=${encodeURIComponent(
    url
  )}`;
}

export function loadSavedQrLogo(): string | null {
  if (typeof window === "undefined") return DEFAULT_BAR_LOGO_SRC;
  try {
    const saved = localStorage.getItem(QR_LOGO_STORAGE_KEY);
    if (saved === QR_LOGO_NONE_VALUE) {
      return null;
    }
    if (saved && saved.trim().length > 0) {
      return saved;
    }
    return DEFAULT_BAR_LOGO_SRC;
  } catch {
    return DEFAULT_BAR_LOGO_SRC;
  }
}

export function saveQrLogo(logoSrc: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!logoSrc) {
      localStorage.setItem(QR_LOGO_STORAGE_KEY, QR_LOGO_NONE_VALUE);
      return;
    }
    localStorage.setItem(QR_LOGO_STORAGE_KEY, logoSrc);
  } catch {
    // Ignora falha de quota/indisponibilidade do localStorage
  }
}

const ACCEPTED_LOGO_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export function readImageFileAsDataUrl(file: File): Promise<string> {
  if (
    file.type &&
    !ACCEPTED_LOGO_MIME_TYPES.has(file.type.toLowerCase()) &&
    !file.type.toLowerCase().startsWith("image/")
  ) {
    return Promise.reject(
      new Error("Formato inválido. Selecione uma imagem PNG, JPG ou WebP.")
    );
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && reader.result.startsWith("data:")) {
        resolve(reader.result);
      } else {
        reject(new Error("Não foi possível ler a imagem selecionada."));
      }
    };
    reader.onerror = () =>
      reject(new Error("Não foi possível ler a imagem selecionada."));
    reader.readAsDataURL(file);
  });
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

async function fetchQrCodeImage(menuUrl: string): Promise<HTMLImageElement> {
  const qrUrl = getQrCodeImageUrl(menuUrl);
  const qrResponse = await fetch(qrUrl);
  if (!qrResponse.ok) {
    throw new Error("Não foi possível carregar o QR Code em alta resolução.");
  }
  const qrBlob = await qrResponse.blob();
  const qrObjectUrl = URL.createObjectURL(qrBlob);
  try {
    return await loadImage(qrObjectUrl);
  } finally {
    URL.revokeObjectURL(qrObjectUrl);
  }
}

async function loadLogoImage(
  logoSrc?: string | null
): Promise<HTMLImageElement | null> {
  const trimmed = (logoSrc ?? "").trim();
  if (!trimmed) return null;

  // DataURL local carregado via FileReader nunca causa tainted canvas
  if (trimmed.startsWith("data:")) {
    return loadImage(trimmed);
  }

  // Para assets em public/ ou URLs, tenta carregar como Blob local para evitar erro de CORS
  try {
    const response = await fetch(trimmed);
    if (response.ok) {
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      try {
        return await loadImage(objectUrl);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    }
  } catch {
    // Fallback abaixo com crossOrigin = "anonymous"
  }

  return loadImage(trimmed);
}

/**
 * Desenha a logo centralizada sobre o QR Code com fundo branco arredondado e borda suave,
 * ocupando ~21% da largura do QR Code (seguro para ECC H - 30% de redundância)
 * e preservando a proporção original (object-contain).
 */
export function drawLogoCenteredOnQr(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement,
  qrX: number,
  qrY: number,
  qrSize: number
) {
  const badgeSize = qrSize * QR_LOGO_BADGE_RATIO;
  const badgeX = qrX + (qrSize - badgeSize) / 2;
  const badgeY = qrY + (qrSize - badgeSize) / 2;
  const badgeRadius = badgeSize * 0.26;

  ctx.save();

  // Moldura branca arredondada com borda suave para separar a logo dos módulos do QR Code
  drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, badgeRadius);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = Math.max(2, qrSize * 0.0045);
  ctx.strokeStyle = "#E4E4E7";
  ctx.stroke();

  // Área interna com respiro e recorte arredondado (object-contain preservando proporção)
  const innerPad = badgeSize * 0.11;
  const innerSize = badgeSize - innerPad * 2;
  const innerX = badgeX + innerPad;
  const innerY = badgeY + innerPad;
  const innerRadius = Math.max(4, badgeRadius - innerPad * 0.5);

  drawRoundedRect(ctx, innerX, innerY, innerSize, innerSize, innerRadius);
  ctx.clip();

  const naturalW = logoImg.naturalWidth || logoImg.width || innerSize;
  const naturalH = logoImg.naturalHeight || logoImg.height || innerSize;
  const scale = Math.min(innerSize / naturalW, innerSize / naturalH);
  const drawW = naturalW * scale;
  const drawH = naturalH * scale;
  const drawX = innerX + (innerSize - drawW) / 2;
  const drawY = innerY + (innerSize - drawH) / 2;

  ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);

  ctx.restore();
}

function canvasToPngBlob(
  canvas: HTMLCanvasElement,
  errorMessage: string
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(errorMessage));
      },
      "image/png",
      1.0
    );
  });
}

/**
 * Desenha uma Etiqueta Média Compacta (proporção 9cm x 11cm -> 900x1100px)
 * ideal para colar no canto da mesa com Papel Contact:
 * - Topo: BUTECO DO PAPÁ
 * - Destaque: Faixa CARDÁPIO DIGITAL em alto contraste
 * - Centro: QR Code nítido (~5,5cm x 5,5cm -> 530x530px) com logo opcional centralizada
 * - Rodapé: "Aponte a câmera do celular para abrir"
 */
function drawMediumLabelCard(
  ctx: CanvasRenderingContext2D,
  qrImg: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  menuUrl: string = OFFICIAL_MENU_URL,
  logoImg: HTMLImageElement | null = null
) {
  const scaleX = width / 900;
  const scaleY = height / 1100;
  const s = Math.min(scaleX, scaleY);

  ctx.save();
  ctx.translate(x, y);

  // Cartão escuro principal (#0D0D0D) com borda âmbar (#F59E0B)
  drawRoundedRect(ctx, 0, 0, width, height, 32 * s);
  ctx.fillStyle = "#0D0D0D";
  ctx.fill();
  ctx.lineWidth = 8 * s;
  ctx.strokeStyle = "#F59E0B";
  ctx.stroke();

  // 1. Topo: Nome do bar (BUTECO DO PAPÁ)
  ctx.fillStyle = "#F59E0B";
  ctx.font = `900 ${Math.round(58 * s)}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BUTECO DO PAPÁ", width / 2, 82 * scaleY);

  ctx.fillStyle = "#E4E4E7";
  ctx.font = `700 ${Math.round(21 * s)}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
  ctx.fillText("PETISCOS • CERVEJAS GELADAS • DRINKS", width / 2, 130 * scaleY);

  // 2. Destaque: Faixa/Badge "CARDÁPIO DIGITAL" em alto contraste
  const badgeW = 750 * scaleX;
  const badgeH = 88 * scaleY;
  const badgeX = (width - badgeW) / 2;
  const badgeY = 166 * scaleY;

  ctx.save();
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 20 * s);
  ctx.fillStyle = "#F59E0B";
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#0D0D0D";
  ctx.font = `900 ${Math.round(46 * s)}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CARDÁPIO DIGITAL", width / 2, badgeY + badgeH / 2 + 2 * s);

  // 3. Centro: QR Code nítido (~5,5cm x 5,5cm em uma etiqueta de 9cm x 11cm -> 550px de 900px)
  const qrBoxSize = 570 * s;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = 288 * scaleY;

  ctx.save();
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 26 * s);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 6 * s;
  ctx.strokeStyle = "#F59E0B";
  ctx.stroke();
  ctx.restore();

  // QR Code interno com 530x530 (com logo centralizada opcional)
  const qrInnerSize = 530 * s;
  const qrInnerX = (width - qrInnerSize) / 2;
  const qrInnerY = qrBoxY + (qrBoxSize - qrInnerSize) / 2;
  ctx.drawImage(qrImg, qrInnerX, qrInnerY, qrInnerSize, qrInnerSize);

  if (logoImg) {
    drawLogoCenteredOnQr(ctx, logoImg, qrInnerX, qrInnerY, qrInnerSize);
  }

  // 4. Rodapé: Texto curto "Aponte a câmera do celular para abrir"
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(31 * s)}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("Aponte a câmera do celular", width / 2, 912 * scaleY);

  ctx.fillStyle = "#F59E0B";
  ctx.font = `900 ${Math.round(32 * s)}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
  ctx.fillText("para abrir", width / 2, 956 * scaleY);

  // Domínio discreto na base
  const footerW = 720 * scaleX;
  const footerH = 54 * scaleY;
  const footerX = (width - footerW) / 2;
  const footerY = 1004 * scaleY;

  ctx.save();
  drawRoundedRect(ctx, footerX, footerY, footerW, footerH, 14 * s);
  ctx.fillStyle = "#18181B";
  ctx.fill();
  ctx.lineWidth = 2 * s;
  ctx.strokeStyle = "#3F3F46";
  ctx.stroke();
  ctx.restore();

  const shortDomain = menuUrl
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");

  ctx.fillStyle = "#A1A1AA";
  ctx.font = `700 ${Math.round(22 * s)}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  ctx.fillText(shortDomain, width / 2, footerY + footerH / 2 + 1 * s);

  ctx.restore();
}

/**
 * Gera um PNG 1000x1000 somente com o QR Code em alta resolução (com logo centralizada opcional).
 */
export async function generateRawQrCodePngBlob(
  menuUrl: string = OFFICIAL_MENU_URL,
  logoSrc?: string | null
): Promise<Blob> {
  const [qrImg, logoImg] = await Promise.all([
    fetchQrCodeImage(menuUrl),
    loadLogoImage(logoSrc),
  ]);

  const size = 1000;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Contexto 2D do Canvas indisponível.");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(qrImg, 0, 0, size, size);

  if (logoImg) {
    drawLogoCenteredOnQr(ctx, logoImg, 0, 0, size);
  }

  return canvasToPngBlob(canvas, "Falha ao exportar PNG do QR Code (1000×1000).");
}

/**
 * Gera um PNG de alta resolução de 1 Etiqueta Média (9cm x 11cm -> 990x1190px com margem de corte)
 * ideal para impressão avulsa e aplicação com papel contact na mesa.
 */
export async function generateMediumTableLabelPngBlob(
  menuUrl: string = OFFICIAL_MENU_URL,
  logoSrc?: string | null
): Promise<Blob> {
  const [qrImg, logoImg] = await Promise.all([
    fetchQrCodeImage(menuUrl),
    loadLogoImage(logoSrc),
  ]);

  // Escala de 100px por cm: etiqueta 9x11cm = 900x1100px + margem de respiro/corte (45px cada lado)
  const labelW = 900;
  const labelH = 1100;
  const bleed = 45;
  const width = labelW + bleed * 2;
  const height = labelH + bleed * 2;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Contexto 2D do Canvas indisponível.");
  }

  // Fundo branco externo (margem de respiro para tesoura e papel contact)
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  // Linha tracejada de guia de corte ao redor da etiqueta
  ctx.save();
  ctx.strokeStyle = "#A1A1AA";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([14, 10]);
  drawRoundedRect(ctx, 18, 18, width - 36, height - 36, 38);
  ctx.stroke();
  ctx.restore();

  // Desenha a etiqueta média (9x11cm) centralizada
  drawMediumLabelCard(ctx, qrImg, bleed, bleed, labelW, labelH, menuUrl, logoImg);

  return canvasToPngBlob(
    canvas,
    "Falha ao exportar PNG da etiqueta média (9x11cm)."
  );
}

/**
 * Gera uma Folha A4 (210mm x 297mm -> 2100x2970px) com 4 Etiquetas Médias
 * organizadas em grade 2x2 (aprox. 9cm x 11cm cada), com margem de respiro e linhas
 * tracejadas de guia de corte para facilitar o recorte e colagem com Papel Contact.
 */
export async function generateA4FourMediumLabelsPngBlob(
  menuUrl: string = OFFICIAL_MENU_URL,
  logoSrc?: string | null
): Promise<Blob> {
  const [qrImg, logoImg] = await Promise.all([
    fetchQrCodeImage(menuUrl),
    loadLogoImage(logoSrc),
  ]);

  // A4 a ~100px/cm (21cm x 29,7cm -> 2100 x 2970px, mantendo proporção exata 210x297mm)
  const sheetW = 2100;
  const sheetH = 2970;

  // Cada etiqueta tem 9cm x 11cm (900 x 1100px)
  const labelW = 900;
  const labelH = 1100;

  // Espaçamento (respiro) entre as etiquetas para facilitar recorte e papel contact
  const gapX = 100; // 1,0 cm entre colunas
  const gapY = 140; // 1,4 cm entre linhas

  const gridW = labelW * 2 + gapX; // 1900px (sobra 1cm de cada lado da folha A4)
  const gridH = labelH * 2 + gapY; // 2340px
  const startX = (sheetW - gridW) / 2; // 100px
  const startY = 230; // Cabeçalho superior + margem

  const canvas = document.createElement("canvas");
  canvas.width = sheetW;
  canvas.height = sheetH;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Contexto 2D do Canvas indisponível.");
  }

  // 1. Fundo branco da Folha A4
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, sheetW, sheetH);

  // 2. Cabeçalho discreto de instrução da folha de recorte
  ctx.fillStyle = "#18181B";
  ctx.font = "900 32px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    "BUTECO DO PAPÁ • FOLHA A4 COM 4 ETIQUETAS MÉDIAS DE MESA (9 cm × 11 cm)",
    sheetW / 2,
    88
  );

  ctx.fillStyle = "#52525B";
  ctx.font = "600 23px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(
    "✂ Recorte nas linhas tracejadas • Deixe ~1 cm de borda extra no Papel Contact para vedar bem na mesa",
    sheetW / 2,
    136
  );

  // 3. Linhas tracejadas de guia de corte (cruz central + contorno externo de cada célula)
  const cutPad = 26; // margem branca de respiro ao redor de cada etiqueta dentro da linha de corte

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const lx = startX + col * (labelW + gapX);
      const ly = startY + row * (labelH + gapY);

      // Guia tracejada individual com margem de respiro ao redor da etiqueta
      ctx.save();
      ctx.strokeStyle = "#A1A1AA";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([16, 12]);
      drawRoundedRect(
        ctx,
        lx - cutPad,
        ly - cutPad,
        labelW + cutPad * 2,
        labelH + cutPad * 2,
        38
      );
      ctx.stroke();
      ctx.restore();

      // Desenha a Etiqueta Média (9x11cm) com logo opcional centralizada no QR Code
      drawMediumLabelCard(ctx, qrImg, lx, ly, labelW, labelH, menuUrl, logoImg);
    }
  }

  // Linhas guias retas tracejadas cruzando os eixos vertical e horizontal entre as 4 etiquetas
  const midX = startX + labelW + gapX / 2;
  const midY = startY + labelH + gapY / 2;

  ctx.save();
  ctx.strokeStyle = "#71717A";
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 14]);

  // Linha vertical central de corte
  ctx.beginPath();
  ctx.moveTo(midX, startY - 50);
  ctx.lineTo(midX, startY + gridH + 50);
  ctx.stroke();

  // Linha horizontal central de corte
  ctx.beginPath();
  ctx.moveTo(startX - 50, midY);
  ctx.lineTo(startX + gridW + 50, midY);
  ctx.stroke();
  ctx.restore();

  // Símbolo de tesoura / indicação nas extremidades das linhas de corte
  ctx.fillStyle = "#71717A";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✂ LINHA DE CORTE", midX, startY - 68);
  ctx.fillText("✂ LINHA DE CORTE", midX, startY + gridH + 74);

  // Rodapé técnico da folha A4
  ctx.fillStyle = "#71717A";
  ctx.font = "600 21px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `Formato A4 (210mm × 297mm) • QR Code 5,5cm × 5,5cm (ECC-H) • ${OFFICIAL_MENU_URL}`,
    sheetW / 2,
    sheetH - 95
  );

  return canvasToPngBlob(
    canvas,
    "Falha ao exportar PNG da Folha A4 com 4 etiquetas."
  );
}

/**
 * Abre janela de impressão em formato A4 retrato com a grade 2x2 (4 etiquetas médias de 9x11cm)
 * pronta para imprimir em escala 100% ou salvar em PDF.
 */
export async function printA4FourMediumLabels(
  menuUrl: string = OFFICIAL_MENU_URL,
  logoSrc?: string | null
) {
  const blob = await generateA4FourMediumLabelsPngBlob(menuUrl, logoSrc);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(new Error("Erro ao preparar folha A4 para impressão."));
    reader.readAsDataURL(blob);
  });

  const printWin = window.open("", "_blank", "width=900,height=1150");
  if (!printWin) {
    throw new Error(
      "O navegador bloqueou a janela de impressão. Permita pop-ups para imprimir."
    );
  }

  printWin.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Folha A4 (4 Etiquetas Médias 9x11cm) - Buteco do Papá</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: #e4e4e7;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 16px;
    }
    .a4-sheet {
      width: 210mm;
      height: 297mm;
      max-width: 100%;
      object-fit: contain;
      background: #fff;
      box-shadow: 0 10px 30px rgba(0,0,0,0.22);
    }
    @media print {
      html, body {
        width: 210mm;
        height: 297mm;
        background: #fff;
        padding: 0;
        margin: 0;
      }
      .a4-sheet {
        width: 210mm;
        height: 297mm;
        box-shadow: none;
      }
    }
  </style>
</head>
<body>
  <img src="${dataUrl}" alt="Folha A4 com 4 Etiquetas Médias (9x11cm) - Buteco do Papá" class="a4-sheet" onload="setTimeout(() => { window.focus(); window.print(); }, 250);" />
</body>
</html>`);
  printWin.document.close();
}

/**
 * Mantém compatibilidade com os nomes anteriores apontando para a Etiqueta Média (9x11cm).
 */
export async function generateTablePlaquePngBlob(
  menuUrl: string = OFFICIAL_MENU_URL,
  logoSrc?: string | null
): Promise<Blob> {
  return generateMediumTableLabelPngBlob(menuUrl, logoSrc);
}

/**
 * Abre janela de impressão limpa com 1 etiqueta média (9cm x 11cm) em tamanho real.
 */
export async function printTablePlaque(
  menuUrl: string = OFFICIAL_MENU_URL,
  logoSrc?: string | null
) {
  const blob = await generateMediumTableLabelPngBlob(menuUrl, logoSrc);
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
  <title>Etiqueta Média de Mesa (9x11cm) - Buteco do Papá</title>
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
      width: 99mm;
      max-width: 100%;
      height: auto;
      background: #fff;
      box-shadow: 0 10px 30px rgba(0,0,0,0.18);
      border-radius: 12px;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .plaque-img { box-shadow: none; width: 99mm; }
    }
  </style>
</head>
<body>
  <img src="${dataUrl}" alt="Etiqueta Média Cardápio Digital - Buteco do Papá" class="plaque-img" onload="setTimeout(() => { window.focus(); window.print(); }, 250);" />
</body>
</html>`);
  printWin.document.close();
}
