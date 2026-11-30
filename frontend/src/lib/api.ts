export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

let warmedUp = false;

/**
 * Dispara uma chamada leve e silenciosa na raiz da API para despertar o backend
 * (ex.: cold start no Render) imediatamente ao abrir qualquer página.
 */
export function warmUpApi(): void {
  if (typeof window === "undefined" || warmedUp) return;
  warmedUp = true;

  fetch(`${API_URL}/`, {
    method: "GET",
    mode: "cors",
    cache: "no-store",
  }).catch(() => {
    // Falha silenciosa caso o servidor ainda esteja subindo
  });
}

export const API_TIMEOUT_MS = 60_000;

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

async function extractErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      const errorData = await response.json();
      if (errorData?.message) {
        return Array.isArray(errorData.message)
          ? errorData.message.join(", ")
          : errorData.message;
      }
    }
  } catch {
    // Falha ao obter detalhes do erro
  }
  return fallback;
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  timeoutMs: number = API_TIMEOUT_MS
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("admin_token") : null;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  // Evita requisições penduradas indefinidamente quando a API está lenta/offline
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const externalSignal = options.signal;
  const forwardAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", forwardAbort);
  }

  const toApiError = (error: unknown) => {
    if (externalSignal?.aborted) return error;
    return new ApiError(
      0,
      controller.signal.aborted
        ? "O servidor demorou demais para responder. Tente novamente em instantes."
        : "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."
    );
  };

  try {
    let response: Response;
    try {
      response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
    } catch (error) {
      throw toApiError(error);
    }

    if (!response.ok) {
      throw new ApiError(
        response.status,
        await extractErrorMessage(
          response,
          `Erro na requisição: ${response.status}`
        )
      );
    }

    // O prazo também cobre a leitura do corpo, que pode travar após os cabeçalhos.
    try {
      return (await response.json()) as T;
    } catch (error) {
      if (controller.signal.aborted) throw toApiError(error);
      throw error;
    }
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", forwardAbort);
  }
}

export interface UploadImageResponse {
  url: string;
  secure_url: string;
  publicId: string;
  width: number;
  height: number;
}

export async function uploadProductImage(
  file: File
): Promise<UploadImageResponse> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("admin_token") : null;

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/products/upload-image`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    throw new ApiError(
      response.status,
      await extractErrorMessage(
        response,
        `Erro no upload da imagem: ${response.status}`
      )
    );
  }

  return response.json();
}
