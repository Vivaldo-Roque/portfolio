import { useLanguage } from "@/context/language-context";
import { useLocation, useNavigate, useParams } from "@tanstack/react-router";

/**
 * Reusable PT | EN Language Switcher Pill used across FloatingNav,
 * ChapterDetail, and ProjectShowcase.
 * Updates both i18n and the /$lang segment in the URL while preserving hash/subroutes.
 */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  // useParams returns {} if we're not inside a parameterized route — safe to call unconditionally
  const params = useParams({ strict: false }) as {
    lang?: string;
    chapterId?: string;
    projectId?: string;
  };

  const handleSwitch = (lang: "pt" | "en") => {
    setLanguage(lang);
    if (params.lang !== lang) {
      const hash = location.hash ? location.hash.replace(/^#/, "") : undefined;
      if (params.projectId) {
        navigate({
          to: "/$lang/projects/$projectId",
          params: { lang, projectId: params.projectId },
          hash,
          replace: true,
        });
      } else if (params.chapterId) {
        navigate({
          to: "/$lang/chapter/$chapterId",
          params: { lang, chapterId: params.chapterId },
          hash,
          replace: true,
        });
      } else {
        navigate({
          to: "/$lang",
          params: { lang },
          hash,
          replace: true,
        });
      }
    }
  };

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`font-mono-code inline-flex items-center rounded-full border border-input bg-black/75 p-0.5 text-[10px] uppercase tracking-widest backdrop-blur-md sm:text-[11px] ${className}`}
    >
      {(["pt", "en"] as const).map((lang) => {
        const isActive = language === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => handleSwitch(lang)}
            aria-pressed={isActive}
            className={`rounded-full px-2.5 py-1 transition ${
              isActive
                ? "bg-moss font-bold text-black shadow-[0_0_10px_rgba(56,169,255,0.4)]"
                : "text-white/65 hover:text-white"
            }`}
          >
            {lang.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
