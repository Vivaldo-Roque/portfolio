import { useEffect, useState } from "react";
import { Crosshair, Volume2, VolumeX } from "lucide-react";
import { useSound } from "@/context/sound-context";
import { CURSOR_STORAGE_KEY, CURSOR_TOGGLE_EVENT } from "@/lib/events";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function UtilityControls({ className = "" }: { className?: string }) {
  const { muted, toggleMute } = useSound();
  const [cursorEnabled, setCursorEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem(CURSOR_STORAGE_KEY) !== "false";
  });

  useEffect(() => {
    const onToggle = (e: Event) => {
      const detail = (e as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") {
        setCursorEnabled(detail.enabled);
      }
    };
    window.addEventListener(CURSOR_TOGGLE_EVENT, onToggle);
    return () => window.removeEventListener(CURSOR_TOGGLE_EVENT, onToggle);
  }, []);

  const toggleCursor = () => {
    const next = !cursorEnabled;
    setCursorEnabled(next);
    localStorage.setItem(CURSOR_STORAGE_KEY, String(next));
    window.dispatchEvent(new CustomEvent(CURSOR_TOGGLE_EVENT, { detail: { enabled: next } }));
  };

  return (
    <div className={`flex items-center gap-2 sm:gap-2.5 ${className}`}>
      <button
        type="button"
        onClick={toggleCursor}
        aria-label={
          cursorEnabled ? "Disable tactical focus cursor" : "Enable tactical focus cursor"
        }
        title={cursorEnabled ? "Desativar foco tático" : "Ativar foco tático"}
        className={`hidden h-8 w-8 items-center justify-center rounded-full border bg-black/60 backdrop-blur-md transition hover:border-moss hover:text-moss md:flex ${
          cursorEnabled ? "border-moss/50 text-moss" : "border-input text-white/45"
        }`}
      >
        <Crosshair className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
        title={muted ? "Ativar som" : "Silenciar som"}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-input bg-black/60 text-white/80 backdrop-blur-md transition hover:border-moss hover:text-moss"
      >
        {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      </button>
      <LanguageSwitcher />
    </div>
  );
}
