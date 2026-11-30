import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  API_URL,
  ApiError,
  apiFetch,
  isUnauthorizedError,
  uploadProductImage,
} from "@/lib/api";

function rejectionOf(promise: Promise<unknown>): Promise<ApiError> {
  return promise.then(
    () => {
      throw new Error("A promessa deveria ter sido rejeitada");
    },
    (error: unknown) => error as ApiError
  );
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("apiFetch", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    fetchMock.mockReset();
  });

  it("chama a API e retorna o JSON", async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ id: "cat-1" }]));
    await expect(apiFetch("/categories/menu")).resolves.toEqual([
      { id: "cat-1" },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_URL}/categories/menu`,
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("envia o token do administrador como Bearer", async () => {
    localStorage.setItem("admin_token", "jwt-123");
    fetchMock.mockResolvedValue(jsonResponse({}));
    await apiFetch("/products/all");
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers).toMatchObject({
      Authorization: "Bearer jwt-123",
      "Content-Type": "application/json",
    });
  });

  it("não envia Authorization sem token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}));
    await apiFetch("/products");
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers).not.toHaveProperty("Authorization");
  });

  it("lança ApiError com status e mensagens de validação do backend", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: ["preço inválido", "nome obrigatório"] }, 400)
    );
    const error = await rejectionOf(apiFetch("/products"));
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.message).toBe("preço inválido, nome obrigatório");
  });

  it("identifica 401 mesmo quando a mensagem é 'Unauthorized'", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: "Unauthorized", statusCode: 401 }, 401)
    );
    const error = await rejectionOf(apiFetch("/products/all"));
    expect(error.message).toBe("Unauthorized");
    expect(isUnauthorizedError(error)).toBe(true);
    expect(isUnauthorizedError(new Error("401"))).toBe(false);
  });

  it("usa mensagem padrão quando o erro não é JSON", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 502 }));
    await expect(apiFetch("/products")).rejects.toThrow(
      "Erro na requisição: 502"
    );
  });

  it("converte falha de rede (API offline) em ApiError status 0", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const error = await rejectionOf(apiFetch("/products"));
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toMatch(/Não foi possível conectar/);
  });

  it("aborta requisições lentas após o timeout", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError"))
          );
        })
    );
    const promise = rejectionOf(apiFetch("/categories/menu", {}, 1000));
    await vi.advanceTimersByTimeAsync(1000);
    const error = await promise;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toMatch(/demorou demais/);
  });

  it("aplica o timeout também quando o corpo da resposta não chega", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      const body = new ReadableStream({
        start(streamController) {
          init.signal?.addEventListener("abort", () =>
            streamController.error(new DOMException("aborted", "AbortError"))
          );
        },
      });
      return new Response(body, {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    const promise = rejectionOf(apiFetch("/products/admin", {}, 1000));
    await vi.advanceTimersByTimeAsync(1000);
    const error = await promise;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toMatch(/demorou demais/);
  });

  it("respeita o cancelamento feito pelo chamador", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError"))
          );
        })
    );
    const promise = rejectionOf(apiFetch("/x", { signal: controller.signal }));
    controller.abort();
    const error = await promise;
    expect(error).toBeInstanceOf(DOMException);
  });
});

describe("uploadProductImage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("envia multipart com token e propaga erro de tamanho como ApiError", async () => {
    localStorage.setItem("admin_token", "jwt-123");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse({ message: "File too large", statusCode: 413 }, 413)
      );
    vi.stubGlobal("fetch", fetchMock);

    const file = new File(["x"], "foto.jpg", { type: "image/jpeg" });
    const error = await rejectionOf(uploadProductImage(file));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(413);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/products/upload-image`);
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.headers).toEqual({ Authorization: "Bearer jwt-123" });
  });
});
