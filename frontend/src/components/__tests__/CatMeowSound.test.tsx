import { fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CatMeowSound,
  INTERACTION_EVENTS,
  MEOW_AUDIO_SRC,
  MEOW_SESSION_KEY,
} from "@/components/CatMeowSound";

type MockAudioParam = {
  setValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
};

function createAudioParamMock(): MockAudioParam {
  return {
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
}

function createAudioContextMock(options?: {
  initialState?: AudioContextState;
  resumeUnlocks?: boolean;
}) {
  const osc = {
    type: "sine" as OscillatorType,
    frequency: createAudioParamMock(),
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as (() => void) | null,
  };
  const filter = {
    type: "lowpass" as BiquadFilterType,
    Q: createAudioParamMock(),
    frequency: createAudioParamMock(),
    connect: vi.fn(),
  };
  const gain = {
    gain: createAudioParamMock(),
    connect: vi.fn(),
  };

  let state: AudioContextState = options?.initialState ?? "running";
  const resume = vi.fn(async () => {
    if (options?.resumeUnlocks !== false) {
      state = "running";
    }
  });
  const close = vi.fn().mockResolvedValue(undefined);

  const instance = {
    get state() {
      return state;
    },
    currentTime: 0,
    destination: {},
    createOscillator: vi.fn(() => osc),
    createBiquadFilter: vi.fn(() => filter),
    createGain: vi.fn(() => gain),
    resume,
    close,
  };

  const Ctor = vi.fn(() => instance);

  return { Ctor, instance, osc, filter, gain, resume, close, setState: (next: AudioContextState) => { state = next; } };
}

describe("CatMeowSound", () => {
  const originalAudio = globalThis.Audio;
  const originalAudioContext = globalThis.AudioContext;

  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    globalThis.Audio = originalAudio;
    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      writable: true,
      value: originalAudioContext,
    });
    window.sessionStorage.clear();
  });

  it("não renderiza nenhum elemento visual na interface", () => {
    const playMock = vi.fn().mockResolvedValue(undefined);
    globalThis.Audio = vi.fn(() => ({
      play: playMock,
      pause: vi.fn(),
      preload: "",
      volume: 1,
      error: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof Audio;

    const { container } = render(<CatMeowSound />);
    expect(container.innerHTML).toBe("");
    expect(container.firstChild).toBeNull();
  });

  it("toca /sounds/miau.mp3 apenas 1 vez por sessão", async () => {
    const playMock = vi.fn().mockResolvedValue(undefined);
    const audioCtor = vi.fn(() => ({
      play: playMock,
      pause: vi.fn(),
      preload: "",
      volume: 1,
      error: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    globalThis.Audio = audioCtor as unknown as typeof Audio;

    const firstRender = render(<CatMeowSound />);

    await waitFor(() => {
      expect(playMock).toHaveBeenCalledTimes(1);
    });
    expect(audioCtor).toHaveBeenCalledWith(MEOW_AUDIO_SRC);
    expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBe("1");

    firstRender.unmount();

    // Segunda montagem na mesma sessão não deve tocar novamente
    render(<CatMeowSound />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(audioCtor).toHaveBeenCalledTimes(1);
    expect(playMock).toHaveBeenCalledTimes(1);
  });

  it("não toca novamente quando buteco_meow_played já está salvo no sessionStorage", async () => {
    window.sessionStorage.setItem(MEOW_SESSION_KEY, "1");

    const playMock = vi.fn().mockResolvedValue(undefined);
    const audioCtor = vi.fn(() => ({
      play: playMock,
      pause: vi.fn(),
      preload: "",
      volume: 1,
      error: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    globalThis.Audio = audioCtor as unknown as typeof Audio;

    render(<CatMeowSound />);
    fireEvent.pointerDown(window);
    fireEvent.click(window);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(audioCtor).not.toHaveBeenCalled();
    expect(playMock).not.toHaveBeenCalled();
  });

  it("respeita bloqueio de autoplay, registra listeners once e toca no primeiro toque", async () => {
    const blockedError = new DOMException("Autoplay blocked", "NotAllowedError");
    const playMock = vi
      .fn()
      .mockRejectedValueOnce(blockedError)
      .mockResolvedValueOnce(undefined);

    globalThis.Audio = vi.fn(() => ({
      play: playMock,
      pause: vi.fn(),
      preload: "",
      volume: 1,
      error: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof Audio;

    const addListenerSpy = vi.spyOn(window, "addEventListener");

    render(<CatMeowSound />);

    await waitFor(() => {
      expect(playMock).toHaveBeenCalledTimes(1);
    });

    // Ainda não marcou como tocado pois o autoplay foi bloqueado
    expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBeNull();

    // Verifica listeners { once: true } para pointerdown, touchstart, click, keydown
    await waitFor(() => {
      for (const eventName of INTERACTION_EVENTS) {
        expect(addListenerSpy).toHaveBeenCalledWith(
          eventName,
          expect.any(Function),
          { once: true }
        );
      }
    });

    // Simula sequência rápida de toque mobile (touchstart + pointerdown + click)
    fireEvent.touchStart(window);
    fireEvent.pointerDown(window);
    fireEvent.click(window);

    await waitFor(() => {
      expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBe("1");
    });

    // Deve ter tocado apenas 1 vez após o primeiro toque (1 tentativa bloqueada + 1 execução)
    expect(playMock).toHaveBeenCalledTimes(2);

    // Interações subsequentes não tocam novamente
    fireEvent.keyDown(window, { key: "Enter" });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(playMock).toHaveBeenCalledTimes(2);
  });

  it("usa fallback sintetizado via AudioContext quando /sounds/miau.mp3 não está disponível", async () => {
    const missingFileError = new DOMException(
      "Failed to load because no supported source was found.",
      "NotSupportedError"
    );
    const playMock = vi.fn().mockRejectedValue(missingFileError);

    globalThis.Audio = vi.fn(() => ({
      play: playMock,
      pause: vi.fn(),
      preload: "",
      volume: 1,
      error: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof Audio;

    const audioCtxMock = createAudioContextMock({ initialState: "running" });
    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      writable: true,
      value: audioCtxMock.Ctor,
    });

    render(<CatMeowSound />);

    await waitFor(() => {
      expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBe("1");
    });

    expect(audioCtxMock.Ctor).toHaveBeenCalledTimes(1);
    expect(audioCtxMock.osc.start).toHaveBeenCalledTimes(1);
    expect(audioCtxMock.osc.stop).toHaveBeenCalledTimes(1);
  });

  it("aguarda primeiro toque quando o mp3 falha e o AudioContext está suspenso pelo navegador", async () => {
    const missingFileError = new DOMException("Not found", "NotSupportedError");
    const playMock = vi.fn().mockRejectedValue(missingFileError);

    globalThis.Audio = vi.fn(() => ({
      play: playMock,
      pause: vi.fn(),
      preload: "",
      volume: 1,
      error: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof Audio;

    let attempt = 0;
    const firstCtx = createAudioContextMock({
      initialState: "suspended",
      resumeUnlocks: false,
    });
    const secondCtx = createAudioContextMock({
      initialState: "suspended",
      resumeUnlocks: true,
    });

    const audioCtxCtor = vi.fn(() => {
      attempt += 1;
      return attempt === 1 ? firstCtx.instance : secondCtx.instance;
    });

    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      writable: true,
      value: audioCtxCtor,
    });

    render(<CatMeowSound />);

    await waitFor(() => {
      expect(firstCtx.resume).toHaveBeenCalledTimes(1);
    });

    expect(firstCtx.osc.start).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBeNull();

    // Primeiro toque do cliente desbloqueia o AudioContext e toca o miado sintetizado
    fireEvent.pointerDown(window);

    await waitFor(() => {
      expect(window.sessionStorage.getItem(MEOW_SESSION_KEY)).toBe("1");
    });

    expect(secondCtx.resume).toHaveBeenCalledTimes(1);
    expect(secondCtx.osc.start).toHaveBeenCalledTimes(1);
    expect(secondCtx.osc.stop).toHaveBeenCalledTimes(1);
  });
});
