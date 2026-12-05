import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type SoundContextValue = {
  muted: boolean;
  toggleMute: () => void;
  playClick: () => void;
  playHover: () => void;
  playLock: () => void;
  playScrollTick: () => void;
  playGlitch: () => void;
  playTextGlitch: () => void;
};

const SoundContext = createContext<SoundContextValue | null>(null);

const STORAGE_KEY = "portfolio_sound_muted";

export function SoundProvider({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(STORAGE_KEY) === "true";
  });

  const ctxRef = useRef<AudioContext | null>(null);
  const lastHoverRef = useRef(0);
  const lastLockRef = useRef(0);
  const lastGlitchRef = useRef(0);
  const lastTextGlitchRef = useRef(0);
  const mutedRef = useRef(muted);

  useEffect(() => {
    mutedRef.current = muted;
    localStorage.setItem(STORAGE_KEY, String(muted));
  }, [muted]);

  const getAudioContext = useCallback((): AudioContext | null => {
    if (mutedRef.current || typeof window === "undefined") return null;
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === "suspended") {
      void ctxRef.current.resume().catch(() => { });
      return null;
    }
    return ctxRef.current;
  }, []);

  // Unlock AudioContext on first user gesture so UI & cube transition sounds play immediately
  useEffect(() => {
    const events = ["pointerdown", "mousedown", "keydown", "touchstart"] as const;
    const cleanup = () => {
      events.forEach((ev) => window.removeEventListener(ev, unlock));
    };

    const unlock = () => {
      if (mutedRef.current) return;
      if (!ctxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        ctxRef.current = new AudioCtx();
      }
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") {
        void ctx
          .resume()
          .then(() => {
            if (ctx.state === "running") cleanup();
          })
          .catch(() => { });
      } else if (ctx.state === "running") {
        cleanup();
      }
    };

    events.forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));
    return cleanup;
  }, []);

  const playClick = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  }, [getAudioContext]);

  const playHover = useCallback(() => {
    const nowMs = performance.now();
    if (nowMs - lastHoverRef.current < 45) return;
    lastHoverRef.current = nowMs;

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(2100, now + 0.022);

    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.03);
  }, [getAudioContext]);

  const playLock = useCallback(() => {
    const nowMs = performance.now();
    if (nowMs - lastLockRef.current < 65) return;
    lastLockRef.current = nowMs;
    lastHoverRef.current = nowMs;

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Watch Dogs Profiler crisp digital target-lock chirp (two-step acquire + lock)
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1850, now);
    filter.Q.setValueAtTime(1.4, now);

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(920, now);
    osc1.frequency.exponentialRampToValueAtTime(1480, now + 0.026);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.095, now + 0.004);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1960, now + 0.024);
    osc2.frequency.exponentialRampToValueAtTime(2340, now + 0.068);
    gain2.gain.setValueAtTime(0.001, now + 0.024);
    gain2.gain.linearRampToValueAtTime(0.075, now + 0.029);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.072);

    osc1.connect(gain1);
    gain1.connect(filter);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    filter.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.035);
    osc2.start(now + 0.024);
    osc2.stop(now + 0.075);
  }, [getAudioContext]);

  const playScrollTick = useCallback(() => {
    // Scroll sound disabled to keep scrolling smooth and distraction-free
  }, []);

  const playGlitch = useCallback(() => {
    const nowMs = performance.now();
    if (nowMs - lastGlitchRef.current < 140) return;
    lastGlitchRef.current = nowMs;

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.setValueAtTime(880, now + 0.02);
    osc.frequency.setValueAtTime(140, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.075);

    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.085);
  }, [getAudioContext]);

  const playTextGlitch = useCallback(() => {
    const nowMs = performance.now();
    if (nowMs - lastTextGlitchRef.current < 350) return;
    lastTextGlitchRef.current = nowMs;

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1550, now);
    filter.Q.setValueAtTime(3.2, now);
    filter.connect(ctx.destination);

    // 3 soft, short digital micro-ticks for a subtle data-scramble texture
    const steps = [0, 0.024, 0.048];
    const freqs = [1180, 1640, 1320];
    steps.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freqs[idx], now + offset);
      osc.frequency.exponentialRampToValueAtTime(freqs[idx] * 0.72, now + offset + 0.018);

      gain.gain.setValueAtTime(0.0008, now + offset);
      gain.gain.linearRampToValueAtTime(0.013, now + offset + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.02);

      osc.connect(gain);
      gain.connect(filter);

      osc.start(now + offset);
      osc.stop(now + offset + 0.022);
    });
  }, [getAudioContext]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (!next) {
        if (!ctxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) ctxRef.current = new AudioCtx();
        }
        const ctx = ctxRef.current;
        if (ctx) {
          if (ctx.state === "suspended") {
            void ctx
              .resume()
              .then(() => {
                if (!mutedRef.current) playClick();
              })
              .catch(() => { });
          } else {
            setTimeout(() => playClick(), 0);
          }
        }
      }
      return next;
    });
  }, [playClick]);

  // Global delegated listeners for button/link clicks and hover
  useEffect(() => {
    const interactiveSelector = 'button, a, [role="button"]';

    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(interactiveSelector);
      if (target) {
        playClick();
      }
    };

    const onPointerEnter = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && typeof target.matches === "function" && target.matches(interactiveSelector)) {
        playHover();
      }
    };

    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("pointerenter", onPointerEnter, { capture: true });

    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("pointerenter", onPointerEnter, { capture: true });
    };
  }, [playClick, playHover]);

  return (
    <SoundContext.Provider
      value={{
        muted,
        toggleMute,
        playClick,
        playHover,
        playLock,
        playScrollTick,
        playGlitch,
        playTextGlitch,
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound(): SoundContextValue {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error("useSound must be used within a SoundProvider");
  }
  return ctx;
}
