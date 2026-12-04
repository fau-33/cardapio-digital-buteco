import { fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CatMeowSound,
  INTERACTION_EVENTS,
  MEOW_AUDIO_SRC,
  MEOW_SESSION_KEY,
} from "@/components/CatMeowSound";

function createAudioMock(playMock: ReturnType<typeof vi.fn>) {
  const instance = {
    play: playMock,
    pause: vi.fn(),
    preload: "",
    volume: 0,
  };
  const ctor = vi.fn(() => instance);
  return { ctor, instance };
}

describe("CatMeowSound", () => {
  const originalAudio = globalThis.Audio;

  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    globalThis.Audio = originalAudio;
    window.sessionStorage.clear();
  });

  it("não renderiza nenhum elemento visual na interface", () => {
    const playMock = vi.fn().mockResolvedValue(undefined);
    const { ctor } = createAudioMock(playMock);
    globalThis.Audio = ctor as unknown as typeof Audio;

    const { container } = render(<CatMeowSound />);
    expect(container.innerHTML).toBe("");
    expect(container.firstChild).toBeNull();
  });

  it("pré-carrega /sounds/miau.mp3 com preload='auto' e volume=1 e toca apenas 1 vez por sessão", async () => {
    const playMock = vi.fn().mockResolvedValue(undefined);
    const { ctor, instance } = createAudioMock(playMock);
    globalThis.Audio = ctor as unknown as typeof Audio;

    const firstRender = render(<CatMeowSound />);

    await waitFor(() => {
      expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBe("1");
    });

    expect(ctor).toHaveBeenCalledWith(MEOW_AUDIO_SRC);
    expect(instance.preload).toBe("auto");
    expect(instance.volume).toBe(1);
    expect(playMock).toHaveBeenCalledTimes(1);

    firstRender.unmount();

    // Segunda montagem na mesma sessão não deve tocar novamente
    render(<CatMeowSound />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(ctor).toHaveBeenCalledTimes(1);
    expect(playMock).toHaveBeenCalledTimes(1);
  });

  it("não toca novamente quando buteco_meow_played já está salvo no sessionStorage", async () => {
    window.sessionStorage.setItem(MEOW_SESSION_KEY, "1");

    const playMock = vi.fn().mockResolvedValue(undefined);
    const { ctor } = createAudioMock(playMock);
    globalThis.Audio = ctor as unknown as typeof Audio;

    render(<CatMeowSound />);
    fireEvent.pointerDown(window);
    fireEvent.touchEnd(window);
    fireEvent.click(window);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(ctor).not.toHaveBeenCalled();
    expect(playMock).not.toHaveBeenCalled();
  });

  it("aguarda gesto do usuário com capture=true quando autoplay é bloqueado e só marca sessionStorage após play() resolver", async () => {
    const blockedError = new DOMException("Autoplay blocked", "NotAllowedError");
    let resolveSecondPlay: () => void = () => {};
    const secondPlayPromise = new Promise<void>((resolve) => {
      resolveSecondPlay = resolve;
    });

    const playMock = vi
      .fn()
      .mockRejectedValueOnce(blockedError)
      .mockReturnValueOnce(secondPlayPromise);

    const { ctor } = createAudioMock(playMock);
    globalThis.Audio = ctor as unknown as typeof Audio;

    const addListenerSpy = vi.spyOn(window, "addEventListener");
    const removeListenerSpy = vi.spyOn(window, "removeEventListener");

    render(<CatMeowSound />);

    await waitFor(() => {
      expect(playMock).toHaveBeenCalledTimes(1);
    });

    // Não marcou como tocado enquanto bloqueado
    expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBeNull();

    // Verifica listeners registrados com { capture: true }
    await waitFor(() => {
      for (const eventName of INTERACTION_EVENTS) {
        expect(addListenerSpy).toHaveBeenCalledWith(
          eventName,
          expect.any(Function),
          { capture: true }
        );
      }
    });

    // Sequência rápida de toque mobile (touchstart + pointerdown + touchend + click)
    fireEvent.touchStart(window);
    fireEvent.pointerDown(window);
    fireEvent.touchEnd(window);
    fireEvent.click(window);

    // Enquanto a promessa não resolver, ainda não deve marcar no sessionStorage nem duplicar chamadas
    expect(playMock).toHaveBeenCalledTimes(2);
    expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBeNull();

    // Só marca quando play() resolver com sucesso
    resolveSecondPlay();

    await waitFor(() => {
      expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBe("1");
    });

    for (const eventName of INTERACTION_EVENTS) {
      expect(removeListenerSpy).toHaveBeenCalledWith(
        eventName,
        expect.any(Function),
        { capture: true }
      );
    }

    // Interações subsequentes não tocam novamente
    fireEvent.keyDown(window, { key: "Enter" });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(playMock).toHaveBeenCalledTimes(2);
  });

  it("tenta novamente no gesto seguinte (ex.: touchend/click) se o primeiro toque ainda for rejeitado pelo navegador", async () => {
    const blockedError = new DOMException("Not allowed", "NotAllowedError");
    const playMock = vi
      .fn()
      .mockRejectedValueOnce(blockedError) // autoplay bloqueado
      .mockRejectedValueOnce(blockedError) // touchstart bloqueado (ex.: iOS)
      .mockResolvedValueOnce(undefined); // touchend/click desbloqueado

    const { ctor } = createAudioMock(playMock);
    globalThis.Audio = ctor as unknown as typeof Audio;

    render(<CatMeowSound />);

    await waitFor(() => {
      expect(playMock).toHaveBeenCalledTimes(1);
    });
    expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBeNull();

    // Primeiro evento ainda rejeita
    fireEvent.touchStart(window);
    await waitFor(() => {
      expect(playMock).toHaveBeenCalledTimes(2);
    });
    expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBeNull();

    // Gesto seguinte (touchend) consegue reproduzir e marca no sessionStorage
    fireEvent.touchEnd(window);
    await waitFor(() => {
      expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBe("1");
    });
    expect(playMock).toHaveBeenCalledTimes(3);
  });
});
