import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "../../context/language-context";
import { ScrambleText, useScrambleSection } from "./ScrambleText";

export type ChapterId = "about" | "origin" | "work" | "skills";

export const CHAPTERS: { id: ChapterId; index: string; nav: string }[] = [
  { id: "about", index: "01", nav: "navabout" },
  { id: "origin", index: "02", nav: "navorigin" },
  { id: "work", index: "03", nav: "navworks" },
  { id: "skills", index: "04", nav: "navskills" },
];

const KEYS: Record<ChapterId, { chapter: string; pre: string; grad: string; sub: string }> = {
  about: {
    chapter: "about_chapter",
    pre: "about_title_pre",
    grad: "about_title_gradient",
    sub: "about_me_p1",
  },
  origin: {
    chapter: "origin_chapter",
    pre: "origin_title_pre",
    grad: "origin_title_gradient",
    sub: "origin_subtitle",
  },
  work: {
    chapter: "works_chapter",
    pre: "works_title_pre",
    grad: "works_title_gradient",
    sub: "works_subtitle",
  },
  skills: {
    chapter: "skills_chapter",
    pre: "skills_title_pre",
    grad: "skills_title_gradient",
    sub: "skills_subtitle",
  },
};

/**
 * One full-screen "chapter".
 * IMPORTANT: The outer `<div id={id} className="snap-target snap-viewport">` is a normal-flow
 * element (not sticky!) so its scroll-snap position is 100% static when scrolling up or down,
 * while the sticky `<section data-stack>` covers the entire page height so it stays pinned at top:0
 * as the next chapter slides over it.
 */
export default function Chapter({ id, index }: { id: ChapterId; index: number }) {
  const slotRef = useRef<HTMLDivElement>(null);
  const { t, language } = useLanguage();
  const k = KEYS[id];
  const cur = CHAPTERS[index];

  useScrambleSection(slotRef, { staggerMs: 140 });

  return (
    <>
      {/* Static 1-px anchor in normal flow so scroll-snap has an immovable target both up & down */}
      <div id={id} className="snap-target pointer-events-none h-0 w-full" aria-hidden="true" />
      <section
        ref={slotRef}
        data-stack
        style={{ zIndex: index + 1 }}
        className="chapter section-sticky snap-viewport flex items-center overflow-hidden bg-transparent"
      >
        <span
          aria-hidden
          className="font-display pointer-events-none absolute right-2 top-20 select-none text-[24vw] font-bold leading-none text-foreground/[0.035] lg:bottom-0 lg:right-4 lg:top-auto lg:text-[28vw]"
        >
          {cur.index}
        </span>
        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-28 pt-20 sm:px-6 lg:pb-0 lg:pt-0">
          <div className="max-w-xl lg:max-w-[50%] xl:max-w-[52%]">
            <p className="font-mono-code text-stroke-body flex items-center gap-2.5 whitespace-nowrap text-[11px] uppercase tracking-[0.22em] text-white/95 sm:text-xs sm:tracking-[0.25em]">
              <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-moss" aria-hidden />
              <ScrambleText text={`${cur.index} / 0${CHAPTERS.length + 1} · ${t(cur.nav)}`} />
            </p>
            <ScrambleText
              as="h2"
              text={`${t(k.pre)} ${t(k.grad)}`}
              className="font-display text-stroke-heading mt-4 text-3xl font-bold leading-[1.02] tracking-tight text-white sm:mt-5 sm:text-5xl xl:text-6xl"
            />
            <ScrambleText
              as="p"
              text={t(k.sub)}
              className="text-stroke-body mt-4 max-w-lg text-sm leading-relaxed text-white/95 sm:mt-6 sm:text-base xl:text-lg"
            />
            <Link
              to="/$lang/chapter/$chapterId"
              params={{ lang: language, chapterId: id }}
              className="group mt-7 inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/75 px-5 py-2.5 font-mono-code text-[11px] uppercase tracking-widest text-white transition hover:border-moss hover:text-moss sm:mt-9 sm:px-6 sm:py-3 sm:text-xs"
            >
              {t("btn_see_details")}
              <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
