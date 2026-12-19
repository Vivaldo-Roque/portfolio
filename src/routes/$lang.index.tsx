import { memo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import FloatingNav from "@/components/portfolio/FloatingNav";
import Hero from "@/components/portfolio/Hero";
import Chapter, { CHAPTERS } from "@/components/portfolio/Chapter";
import Contact from "@/components/portfolio/Contact";
import Footer from "@/components/portfolio/Footer";
import ThreeHero from "@/components/portfolio/ThreeHero";
import Preloader from "@/components/portfolio/Preloader";

export const Route = createFileRoute("/$lang/")({
  component: Index,
});

import { SUSPEND_SNAP_EVENT } from "@/lib/events";
const SUSPEND_DURATION_MS = 1200;

const MemoPreloader = memo(Preloader);
const MemoFloatingNav = memo(FloatingNav);
const MemoThreeHero = memo(ThreeHero);
const MemoHero = memo(Hero);
const MemoChapter = memo(Chapter);
const MemoContact = memo(Contact);
const MemoFooter = memo(Footer);

function useChapterTransitions() {
  useEffect(() => {
    const root = document.documentElement;
    let stacks = Array.from(document.querySelectorAll<HTMLElement>("[data-stack]"));
    let stopEl = document.querySelector<HTMLElement>("[data-scroll-snap-stop]");
    let snapViewportEl = document.querySelector<HTMLElement>(".snap-viewport");
    let cachedVh = snapViewportEl?.getBoundingClientRect().height || window.innerHeight || 1;
    let cachedStopOffsetTop = stopEl ? stopEl.offsetTop : null;

    let ticking = false;
    let rafId = 0;
    let snapEnabled = true;
    let suspendUntil = 0;
    let suspendTimer = 0;

    const refreshRefs = () => {
      stacks = Array.from(document.querySelectorAll<HTMLElement>("[data-stack]"));
      stopEl = document.querySelector<HTMLElement>("[data-scroll-snap-stop]");
      snapViewportEl = document.querySelector<HTMLElement>(".snap-viewport");
      cachedVh = snapViewportEl?.getBoundingClientRect().height || window.innerHeight || 1;
      cachedStopOffsetTop = stopEl ? stopEl.offsetTop : null;
    };

    const runUpdate = () => {
      ticking = false;
      rafId = 0;

      // Pure arithmetic — ZERO layout reads (getBoundingClientRect) during scroll!
      const vh = cachedVh;
      const sy = window.scrollY;
      const now = performance.now();
      const stopTop = cachedStopOffsetTop !== null ? cachedStopOffsetTop - sy : null;

      for (let i = 0; i < stacks.length; i++) {
        const el = stacks[i];
        const raw = (sy - i * vh) / vh;
        const p = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
        const isBlurring = p > 0.002 && p < 0.998;
        const isCovered = p >= 0.998;
        const nextBlurring = isBlurring ? "true" : "false";
        const nextCovered = isCovered ? "true" : "false";
        if (el.dataset.blurring !== nextBlurring) {
          el.dataset.blurring = nextBlurring;
        }
        if (el.dataset.covered !== nextCovered) {
          el.dataset.covered = nextCovered;
        }
        const nextVal = p.toFixed(3);
        if (el.dataset.blur !== nextVal) {
          el.dataset.blur = nextVal;
          el.style.setProperty("--hero-blur", nextVal);
        }
      }

      if (now < suspendUntil) {
        if (root.classList.contains("snap-scroll")) {
          root.classList.remove("snap-scroll");
        }
        return;
      }

      if (stopTop !== null) {
        const low = Math.max(24, vh * 0.04);
        const high = Math.max(96, vh * 0.14);
        if (snapEnabled && stopTop <= low) {
          snapEnabled = false;
        } else if (!snapEnabled && stopTop > high) {
          snapEnabled = true;
        }
      } else {
        snapEnabled = true;
      }

      root.classList.toggle("snap-scroll", snapEnabled);
    };

    const scheduleUpdate = () => {
      if (ticking) return;
      ticking = true;
      rafId = requestAnimationFrame(runUpdate);
    };

    const onResize = () => {
      refreshRefs();
      scheduleUpdate();
    };

    const onSuspend = (e: Event) => {
      const detail = (e as CustomEvent<{ duration?: number }>).detail;
      const duration = Number(detail?.duration) || SUSPEND_DURATION_MS;
      suspendUntil = performance.now() + duration;
      root.classList.remove("snap-scroll");
      window.clearTimeout(suspendTimer);
      suspendTimer = window.setTimeout(scheduleUpdate, duration);
    };

    window.addEventListener(SUSPEND_SNAP_EVENT, onSuspend);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    runUpdate();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener(SUSPEND_SNAP_EVENT, onSuspend);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(suspendTimer);
      root.classList.remove("snap-scroll");
    };
  }, []);
}

function Index() {
  useChapterTransitions();

  return (
    <main className="relative min-h-screen bg-background text-foreground">
      <MemoPreloader />
      {/* Top snap sentinel at y=0 */}
      <div className="snap-target pointer-events-none absolute left-0 top-0 h-px w-px" aria-hidden="true" />
      <MemoFloatingNav />

      {/* Fixed global 3D + Portrait stage that transforms across Hero + 4 Chapters */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <MemoThreeHero />
      </div>

      <MemoHero />
      {CHAPTERS.map((c, i) => (
        <MemoChapter key={c.id} id={c.id} index={i} />
      ))}
      <div
        id="contact-slot"
        className="snap-target relative bg-background"
        style={{ zIndex: CHAPTERS.length + 2 }}
        data-scroll-snap-stop="true"
      >
        <MemoContact />
        <MemoFooter />
      </div>
    </main>
  );
}
