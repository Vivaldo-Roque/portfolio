import { useEffect, useRef, useState } from "react";
import portrait from "@/assets/vivaldo-portrait.jpg";
import { PRELOAD_FONTS, PRELOAD_IMAGES } from "@/config/profile";
import { CHAR_HOLD_MS, CHARS, randMs, toMs } from "@/lib/scramble-utils";

/**
 * Scrambles existing text out into green glitch characters until every character vanishes.
 * Uses direct TextNode mutations (zero per-frame innerHTML reparsing).
 */
class ScrambleOut {
  private el: HTMLElement;
  private queue: {
    from: string;
    start: number;
    end: number;
    isSpace: boolean;
    char: string | null;
    nextCharAt?: number;
    cellEl?: HTMLSpanElement;
    visualEl?: HTMLSpanElement;
    textNode?: Text;
    lastText: string;
    lastDud: boolean;
    hidden: boolean;
  }[] = [];
  private frameRequest = 0;
  private lastTickAt = 0;
  private lastRenderAt = 0;
  private elapsedMs = 0;

  constructor(el: HTMLElement) {
    this.el = el;
    this.update = this.update.bind(this);
  }

  start(text?: string) {
    const str = String(text || this.el.textContent || "");
    cancelAnimationFrame(this.frameRequest);
    this.queue = [];

    const frag = document.createDocumentFragment();
    let wordSpan: HTMLSpanElement | null = null;

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const isSpace = /\s/.test(ch);
      const start = randMs(18);
      const end = start + toMs(14) + randMs(22);

      if (isSpace) {
        wordSpan = null;
        const textNode = document.createTextNode(ch);
        frag.appendChild(textNode);
        this.queue.push({
          from: ch,
          start,
          end,
          isSpace: true,
          char: null,
          textNode,
          lastText: ch,
          lastDud: false,
          hidden: false,
        });
        continue;
      }

      if (!wordSpan) {
        wordSpan = document.createElement("span");
        wordSpan.className = "scramble-word";
        frag.appendChild(wordSpan);
      }

      const cell = document.createElement("span");
      cell.className = "scramble-cell";
      cell.dataset.scrambleMeasure = ch;

      const visual = document.createElement("span");
      visual.className = "scramble-cell__visual";
      const textNode = document.createTextNode(ch);
      visual.appendChild(textNode);
      cell.appendChild(visual);
      wordSpan.appendChild(cell);

      this.queue.push({
        from: ch,
        start,
        end,
        isSpace: false,
        char: null,
        cellEl: cell,
        visualEl: visual,
        textNode,
        lastText: ch,
        lastDud: false,
        hidden: false,
      });
    }

    this.el.replaceChildren(frag);
    const now = performance.now();
    this.lastTickAt = now;
    this.lastRenderAt = 0;
    this.elapsedMs = 0;
    this.update(now);
  }

  private update(now = performance.now()) {
    const dt = Math.max(0, Math.min(100, now - this.lastTickAt));
    this.lastTickAt = now;
    this.elapsedMs += dt;

    if (this.lastRenderAt > 0 && now - this.lastRenderAt < 28) {
      this.frameRequest = requestAnimationFrame(this.update);
      return;
    }
    this.lastRenderAt = now;

    let done = 0;

    for (let i = 0; i < this.queue.length; i++) {
      const item = this.queue[i];
      if (this.elapsedMs >= item.end) {
        done++;
        if (!item.hidden) {
          item.hidden = true;
          if (item.cellEl) {
            item.cellEl.style.visibility = "hidden";
          } else if (item.textNode) {
            item.textNode.nodeValue = "";
          }
        }
        continue;
      }
      if (item.isSpace) continue;

      if (this.elapsedMs >= item.start) {
        if (
          !item.char ||
          (item.nextCharAt !== undefined && this.elapsedMs >= item.nextCharAt)
        ) {
          item.char = CHARS[Math.floor(Math.random() * CHARS.length)];
          item.nextCharAt = this.elapsedMs + CHAR_HOLD_MS;
        }
        if (item.textNode && item.lastText !== item.char) {
          item.textNode.nodeValue = item.char;
          item.lastText = item.char;
        }
        if (item.visualEl && !item.lastDud) {
          item.visualEl.className = "scramble-cell__visual scramble-dud";
          item.lastDud = true;
        }
      }
    }

    if (done < this.queue.length) {
      this.frameRequest = requestAnimationFrame(this.update);
    } else {
      this.el.textContent = "";
      this.frameRequest = 0;
      this.queue = [];
    }
  }

  stop() {
    cancelAnimationFrame(this.frameRequest);
    this.frameRequest = 0;
    this.queue = [];
    this.lastTickAt = 0;
    this.elapsedMs = 0;
  }
}

function ScrambleOutLabel({ text, stagger }: { text: string; stagger: number }) {
  return (
    <span style={{ display: "inline-block", position: "relative" }}>
      <span aria-hidden="true" style={{ visibility: "hidden" }}>
        {text}
      </span>
      <span
        data-scramble-out=""
        data-scramble-stagger={stagger}
        data-scramble-text={text}
        aria-label={text}
        style={{ position: "absolute", inset: 0, whiteSpace: "inherit" }}
      >
        {text}
      </span>
    </span>
  );
}

const HOLD_BEFORE_EXIT_MS = 250;
const STAGGER = { counters: 0, bar: 120, eyebrow: 240, backdrop: 760 };
const ITEM_FADE_MS = 460;
const BACKDROP_FADE_MS = 520;
const TOTAL_EXIT_MS = STAGGER.backdrop + BACKDROP_FADE_MS;

const ALL_PRELOAD_IMAGES = [portrait, ...PRELOAD_IMAGES];

export default function Preloader({ onDone }: { onDone?: () => void }) {
  const total = ALL_PRELOAD_IMAGES.length + PRELOAD_FONTS.length;
  const [counts, setCounts] = useState({ images: 0, fonts: 0 });
  const [phase, setPhase] = useState<"loading" | "exiting" | "done">("loading");
  const rootRef = useRef<HTMLDivElement>(null);
  const loadedImages = useRef(new Set<string>());

  useEffect(() => {
    let cancelled = false;
    PRELOAD_FONTS.forEach((f, idx) => {
      const done = () => {
        window.setTimeout(() => {
          if (!cancelled) {
            setCounts((c) => ({
              ...c,
              fonts: Math.min(PRELOAD_FONTS.length, c.fonts + 1),
            }));
          }
        }, 90 * (idx + 1));
      };
      if (
        typeof document !== "undefined" &&
        document.fonts &&
        typeof document.fonts.load === "function"
      ) {
        document.fonts.load(f).then(done, done);
      } else {
        done();
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const markImageLoaded = (key: string, idx: number) => {
    if (loadedImages.current.has(key)) return;
    loadedImages.current.add(key);
    window.setTimeout(() => {
      setCounts((c) => ({
        ...c,
        images: Math.min(ALL_PRELOAD_IMAGES.length, c.images + 1),
      }));
    }, 75 * (idx + 1));
  };

  const loadedTotal = counts.images + counts.fonts;
  const progress = total === 0 ? 1 : Math.min(1, loadedTotal / total);

  useEffect(() => {
    if (phase !== "loading" || loadedTotal < total) return;
    const t = window.setTimeout(() => setPhase("exiting"), HOLD_BEFORE_EXIT_MS);
    return () => window.clearTimeout(t);
  }, [loadedTotal, total, phase]);

  useEffect(() => {
    if (phase !== "exiting") return;
    const root = rootRef.current;
    const scramblers: ScrambleOut[] = [];
    const timers: number[] = [];

    if (root) {
      Array.from(root.querySelectorAll<HTMLElement>("[data-scramble-out]")).forEach(
        (el) => {
          const stagger = Number(el.getAttribute("data-scramble-stagger") || 0);
          const text = el.getAttribute("data-scramble-text") || el.textContent || "";
          const s = new ScrambleOut(el);
          scramblers.push(s);
          timers.push(window.setTimeout(() => s.start(text), stagger));
        },
      );
    }

    const doneTimer = window.setTimeout(() => setPhase("done"), TOTAL_EXIT_MS);
    return () => {
      window.clearTimeout(doneTimer);
      timers.forEach((t) => window.clearTimeout(t));
      scramblers.forEach((s) => s.stop());
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "done") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "done") onDone?.();
  }, [phase, onDone]);

  if (phase === "done") return null;

  const isExiting = phase === "exiting";
  const imgCounter = `IMG ${counts.images.toString().padStart(2, "0")}/${ALL_PRELOAD_IMAGES.length.toString().padStart(2, "0")}`;
  const fntCounter = `FNT ${counts.fonts.toString().padStart(2, "0")}/${PRELOAD_FONTS.length.toString().padStart(2, "0")}`;

  const itemStyle = (delayMs: number) => ({
    transition: `opacity ${ITEM_FADE_MS}ms ease-out, transform ${ITEM_FADE_MS}ms ease-out`,
    transitionDelay: `${delayMs}ms`,
    opacity: isExiting ? 0 : 1,
    transform: isExiting ? "translateY(-6px)" : "translateY(0)",
  });

  return (
    <div
      ref={rootRef}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.floor(progress * 100)}
      aria-label="Loading"
      className="pointer-events-auto fixed inset-0 z-[9999] flex items-center justify-center bg-black"
      style={{
        opacity: isExiting ? 0 : 1,
        transition: `opacity ${BACKDROP_FADE_MS}ms ease-out`,
        transitionDelay: isExiting ? `${STAGGER.backdrop}ms` : "0ms",
      }}
    >
      {/* Hidden 1x1 off-screen image preloader nodes */}
      <div
        className="pointer-events-none fixed -left-[9999px] -top-[9999px] h-px w-px overflow-hidden opacity-0"
        aria-hidden="true"
      >
        {ALL_PRELOAD_IMAGES.map((src, i) => {
          const key = `${src}-${i}`;
          return (
            <img
              key={key}
              src={src}
              alt=""
              draggable={false}
              loading="eager"
              decoding="async"
              onLoad={() => markImageLoaded(key, i)}
              onError={() => markImageLoaded(key, i)}
              className="h-px w-px"
            />
          );
        })}
      </div>

      <div className="relative flex flex-col items-center gap-8 px-6">
        <div
          className="font-mono-code flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-muted-foreground"
          style={itemStyle(STAGGER.eyebrow)}
        >
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-moss" />
          <ScrambleOutLabel text="loading resources" stagger={STAGGER.eyebrow} />
        </div>

        <div className="w-full" style={itemStyle(STAGGER.bar)}>
          <div className="h-px w-64 max-w-full overflow-hidden bg-border">
            <div
              className="h-full origin-left bg-foreground"
              style={{
                transform: `scaleX(${progress})`,
                transition: "transform 180ms ease-out",
              }}
            />
          </div>
        </div>

        <div
          className="font-mono-code flex items-center gap-6 text-[9px] uppercase tracking-[0.22em] text-muted-foreground/75"
          style={itemStyle(STAGGER.counters)}
        >
          <ScrambleOutLabel text={imgCounter} stagger={STAGGER.counters} />
          <ScrambleOutLabel text={fntCounter} stagger={STAGGER.counters + 60} />
        </div>
      </div>
    </div>
  );
}
