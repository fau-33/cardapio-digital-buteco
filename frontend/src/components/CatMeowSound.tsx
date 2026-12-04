"use client";

import { useEffect } from "react";

export const MEOW_SESSION_KEY = "buteco_meow_played";
export const MEOW_AUDIO_SRC = "/sounds/miau.mp3";
export const INTERACTION_EVENTS = [
  "pointerdown",
  "touchstart",
  "click",
  "keydown",
] as const;

type PlayResult = "played" | "blocked" | "unavailable";

type WindowWithWebkitAudio = Window & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

function hasPlayedInSession(): boolean {
  try {
    return window.sessionStorage.getItem(MEOW_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markPlayedInSession(): void {
  try {
    window.sessionStorage.setItem(MEOW_SESSION_KEY, "1");
  } catch {
    // Ignora falha caso sessionStorage esteja bloqueado no navegador
  }
}

function isAutoplayBlockedError(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "name" in error) {
    return (error as { name?: unknown }).name === "NotAllowedError";
  }
  return false;
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const win = window as WindowWithWebkitAudio;
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

async function resumeAudioContext(
  ctx: AudioContext,
  fromUserGesture: boolean
): Promise<boolean> {
  if (ctx.state === "running") return true;
  if (ctx.state !== "suspended") return false;

  if (fromUserGesture) {
    try {
      await ctx.resume();
      return true;
    } catch {
      return false;
    }
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const resumed = await Promise.race<boolean>([
      ctx.resume().then(() => (ctx.state as AudioContextState) === "running"),
      new Promise<boolean>((resolve) => {
        timeoutId = setTimeout(() => resolve(false), 120);
      }),
    ]);
    return resumed;
  } catch {
    return false;
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

async function playSynthesizedMeow(
  fromUserGesture: boolean
): Promise<PlayResult> {
  const AudioContextCtor = getAudioContextConstructor();
  if (!AudioContextCtor) return "unavailable";

  let ctx: AudioContext;
  try {
    ctx = new AudioContextCtor();
  } catch {
    return "unavailable";
  }

  if (ctx.state === "suspended") {
    const resumed = await resumeAudioContext(ctx, fromUserGesture);
    if (!resumed) {
      void ctx.close?.().catch?.(() => {});
      return "blocked";
    }
  }

  try {
    const now = ctx.currentTime;
    const duration = 0.55;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Contorno tonal característico de miado ("mi-a-u")
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.34);
    osc.frequency.exponentialRampToValueAtTime(420, now + duration);

    // Formante vocal para timbre mais natural
    filter.type = "bandpass";
    filter.Q.setValueAtTime(3.8, now);
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(1850, now + 0.17);
    filter.frequency.exponentialRampToValueAtTime(720, now + duration);

    // Envelope suave de volume
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.34);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.onended = () => {
      void ctx.close?.().catch?.(() => {});
    };

    osc.start(now);
    osc.stop(now + duration + 0.02);

    return "played";
  } catch {
    void ctx.close?.().catch?.(() => {});
    return "unavailable";
  }
}

export function CatMeowSound() {
  useEffect(() => {
    if (hasPlayedInSession()) {
      return;
    }

    let cancelled = false;
    let mp3Unavailable = false;
    let interactionHandled = false;
    let listenersAttached = false;
    let audio: HTMLAudioElement | null = null;

    const onAudioError = () => {
      mp3Unavailable = true;
    };

    const createAudio = (): HTMLAudioElement | null => {
      if (typeof Audio === "undefined") return null;
      const el = new Audio(MEOW_AUDIO_SRC);
      el.preload = "auto";
      el.volume = 0.6;
      el.addEventListener?.("error", onAudioError, { once: true });
      return el;
    };

    const playMeow = async (fromUserGesture: boolean): Promise<PlayResult> => {
      if (cancelled || hasPlayedInSession()) {
        return "played";
      }

      if (!mp3Unavailable && !audio?.error) {
        if (!audio) {
          audio = createAudio();
        }

        if (audio) {
          try {
            const playPromise = audio.play();
            if (playPromise !== undefined) {
              await playPromise;
            }
            if (cancelled) {
              audio.pause?.();
              return "unavailable";
            }
            markPlayedInSession();
            return "played";
          } catch (error) {
            if (cancelled) {
              return "unavailable";
            }
            if (isAutoplayBlockedError(error)) {
              if (!fromUserGesture) {
                return "blocked";
              }
            } else {
              mp3Unavailable = true;
            }
          }
        }
      }

      const synthResult = await playSynthesizedMeow(fromUserGesture);
      if (cancelled) {
        return "unavailable";
      }
      if (synthResult === "played") {
        markPlayedInSession();
      }
      return synthResult;
    };

    const removeInteractionListeners = () => {
      if (!listenersAttached) return;
      listenersAttached = false;
      for (const eventName of INTERACTION_EVENTS) {
        window.removeEventListener(eventName, onFirstInteraction);
      }
    };

    const onFirstInteraction = () => {
      if (cancelled || interactionHandled) return;
      interactionHandled = true;
      removeInteractionListeners();

      if (hasPlayedInSession()) return;
      void playMeow(true);
    };

    const attachInteractionListeners = () => {
      if (cancelled || listenersAttached || hasPlayedInSession()) return;
      listenersAttached = true;
      for (const eventName of INTERACTION_EVENTS) {
        window.addEventListener(eventName, onFirstInteraction, { once: true });
      }
    };

    void playMeow(false).then((result) => {
      if (!cancelled && result === "blocked") {
        attachInteractionListeners();
      }
    });

    return () => {
      cancelled = true;
      removeInteractionListeners();
      if (audio) {
        audio.removeEventListener?.("error", onAudioError);
      }
    };
  }, []);

  return null;
}

export default CatMeowSound;
