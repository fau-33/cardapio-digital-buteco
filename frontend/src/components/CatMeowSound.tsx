"use client";

import { useEffect } from "react";

export const MEOW_SESSION_KEY = "buteco_meow_played";
export const MEOW_AUDIO_SRC = "/sounds/miau.mp3";
export const INTERACTION_EVENTS = [
  "pointerdown",
  "touchstart",
  "touchend",
  "click",
  "keydown",
] as const;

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

export function CatMeowSound() {
  useEffect(() => {
    if (hasPlayedInSession() || typeof Audio === "undefined") {
      return;
    }

    let cancelled = false;
    let hasPlayed = false;
    let playbackPending = false;
    let listenersAttached = false;

    const audio = new Audio(MEOW_AUDIO_SRC);
    audio.preload = "auto";
    audio.volume = 1;

    const removeInteractionListeners = () => {
      if (!listenersAttached) return;
      listenersAttached = false;
      for (const eventName of INTERACTION_EVENTS) {
        window.removeEventListener(eventName, handleUserInteraction, {
          capture: true,
        });
      }
    };

    const attachInteractionListeners = () => {
      if (cancelled || hasPlayed || listenersAttached || hasPlayedInSession()) {
        return;
      }
      listenersAttached = true;
      for (const eventName of INTERACTION_EVENTS) {
        window.addEventListener(eventName, handleUserInteraction, {
          capture: true,
        });
      }
    };

    const tryPlayAudio = (attachOnFailure: boolean) => {
      if (cancelled || hasPlayed || playbackPending || hasPlayedInSession()) {
        return;
      }

      playbackPending = true;

      let playResult: Promise<void> | undefined;
      try {
        playResult = audio.play();
      } catch {
        playbackPending = false;
        if (attachOnFailure) {
          attachInteractionListeners();
        }
        return;
      }

      Promise.resolve(playResult)
        .then(() => {
          playbackPending = false;
          if (cancelled) {
            audio.pause?.();
            return;
          }
          hasPlayed = true;
          removeInteractionListeners();
          markPlayedInSession();
        })
        .catch(() => {
          playbackPending = false;
          if (cancelled) {
            return;
          }
          if (attachOnFailure) {
            attachInteractionListeners();
          }
        });
    };

    function handleUserInteraction() {
      tryPlayAudio(false);
    }

    tryPlayAudio(true);

    return () => {
      cancelled = true;
      removeInteractionListeners();
    };
  }, []);

  return null;
}

export default CatMeowSound;
