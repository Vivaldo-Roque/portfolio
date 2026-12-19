import { useEffect, useRef, type ElementType, type HTMLAttributes, type RefObject } from "react";
import { useSound } from "@/context/sound-context";
import { CHAR_HOLD_MS, CHARS, randMs } from "@/lib/scramble-utils";

type QueueItem = {
  from: string;
  to: string;
  start: number;
  end: number;
  isSpace: boolean;
  char?: string;
  nextCharAt?: number;
  visualEl?: HTMLSpanElement;
  textNode?: Text;
  lastText: string;
  lastDud: boolean;
};

export class TextScrambler {
  private el: HTMLElement;
  private text = "";
  private queue: QueueItem[] = [];
  private frameRequest = 0;
  private lastTickAt = 0;
  private lastRenderAt = 0;
  private elapsedMs = 0;
  private resolve: (() => void) | null = null;

  constructor(el: HTMLElement) {
    this.el = el;
    this.update = this.update.bind(this);
  }

  setText(nextText: string): Promise<void> {
    const target = String(nextText || "");
    const prev = this.text || "";
    const len = Math.max(prev.length, target.length);
    const promise = new Promise<void>((res) => {
      this.resolve = res;
    });

    cancelAnimationFrame(this.frameRequest);
    this.queue = [];

    // Build cell DOM nodes ONCE via DocumentFragment (zero innerHTML reparsing per frame)
    const frag = document.createDocumentFragment();
    let wordSpan: HTMLSpanElement | null = null;

    for (let i = 0; i < len; i++) {
      const from = prev[i] || "";
      const to = target[i] || "";
      const isSpace = /\s/.test(to);
      const start = randMs(40);
      const end = start + randMs(40);

      if (isSpace) {
        wordSpan = null;
        if (to === "\n") {
          frag.appendChild(document.createElement("br"));
        } else {
          frag.appendChild(document.createTextNode(to));
        }
        this.queue.push({ from, to, start, end, isSpace: true, lastText: to, lastDud: false });
        continue;
      }

      if (!wordSpan) {
        wordSpan = document.createElement("span");
        wordSpan.className = "scramble-word";
        frag.appendChild(wordSpan);
      }

      const cell = document.createElement("span");
      cell.className = "scramble-cell";
      cell.dataset.scrambleMeasure = to || from || " ";

      const visual = document.createElement("span");
      visual.className = "scramble-cell__visual";
      const initialChar = from || "\u00A0";
      const textNode = document.createTextNode(initialChar);
      visual.appendChild(textNode);
      cell.appendChild(visual);
      wordSpan.appendChild(cell);

      this.queue.push({
        from,
        to,
        start,
        end,
        isSpace: false,
        visualEl: visual,
        textNode,
        lastText: initialChar,
        lastDud: false,
      });
    }

    this.el.replaceChildren(frag);
    this.text = target;
    const now = performance.now();
    this.lastTickAt = now;
    this.lastRenderAt = 0;
    this.elapsedMs = 0;
    this.update(now);
    return promise;
  }

  private update(now = performance.now()) {
    const dt = Math.max(0, Math.min(100, now - this.lastTickAt));
    this.lastTickAt = now;
    this.elapsedMs += dt;

    // Throttle visual character mutations to ~35fps (matches CHAR_HOLD_MS)
    if (this.lastRenderAt > 0 && now - this.lastRenderAt < 28) {
      let allDone = true;
      for (let i = 0, n = this.queue.length; i < n; i++) {
        const item = this.queue[i];
        if (!item.isSpace && this.elapsedMs < item.end) {
          allDone = false;
          break;
        }
      }
      if (!allDone) {
        this.frameRequest = requestAnimationFrame(this.update);
        return;
      }
    }
    this.lastRenderAt = now;

    let complete = 0;

    for (let i = 0, n = this.queue.length; i < n; i++) {
      const item = this.queue[i];
      if (item.isSpace) {
        complete++;
        continue;
      }

      let nextChar: string;
      let isDud = false;

      if (this.elapsedMs >= item.end) {
        complete++;
        nextChar = item.to;
      } else if (this.elapsedMs >= item.start) {
        if (
          !item.char ||
          (item.nextCharAt !== undefined && this.elapsedMs >= item.nextCharAt)
        ) {
          item.char = CHARS[Math.floor(Math.random() * CHARS.length)];
          item.nextCharAt = this.elapsedMs + CHAR_HOLD_MS;
        }
        nextChar = item.char;
        isDud = true;
      } else {
        nextChar = item.from || "\u00A0";
      }

      if (item.textNode && item.lastText !== nextChar) {
        item.textNode.nodeValue = nextChar;
        item.lastText = nextChar;
      }
      if (item.visualEl && item.lastDud !== isDud) {
        item.visualEl.className = isDud
          ? "scramble-cell__visual scramble-dud"
          : "scramble-cell__visual";
        item.lastDud = isDud;
      }
    }

    if (complete === this.queue.length) {
      // Collapse cell spans back into a single lightweight text node
      this.el.textContent = this.text;
      const res = this.resolve;
      this.resolve = null;
      this.frameRequest = 0;
      this.queue = [];
      if (res) res();
    } else {
      this.frameRequest = requestAnimationFrame(this.update);
    }
  }

  stop() {
    cancelAnimationFrame(this.frameRequest);
    this.frameRequest = 0;
    this.resolve = null;
    this.queue = [];
    this.text = "";
    this.lastTickAt = 0;
    this.elapsedMs = 0;
  }
}

export function ScrambleText({
  as: Tag = "span",
  text,
  className,
  ...rest
}: {
  as?: ElementType;
  text: string;
  className?: string;
} & HTMLAttributes<HTMLElement>) {
  const str = String(text || "");
  const overlayRef = useRef<HTMLSpanElement>(null);
  const prevTextRef = useRef<string>(str);
  const { playTextGlitch } = useSound();
  const playTextGlitchRef = useRef(playTextGlitch);
  playTextGlitchRef.current = playTextGlitch;

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    if (prevTextRef.current !== str) {
      prevTextRef.current = str;
      playTextGlitchRef.current();
      const scrambler = new TextScrambler(el);
      scrambler.setText(str);
      return () => scrambler.stop();
    } else {
      el.textContent = str;
    }
  }, [str]);

  return (
    <Tag
      {...rest}
      className={className}
      style={{ display: "block", position: "relative" }}
    >
      <span aria-hidden="true" style={{ visibility: "hidden", display: "block" }}>
        {str}
      </span>
      <span
        ref={overlayRef}
        data-scramble-overlay="true"
        data-scramble-text={str}
        aria-label={str}
        style={{ position: "absolute", top: 0, left: 0, right: 0, whiteSpace: "inherit" }}
      >
        {str}
      </span>
    </Tag>
  );
}

/**
 * Monako-style scroll glitch trigger:
 * Observes a container (or individual scramble elements) and triggers a staggered
 * character scramble whenever the section enters the active viewport zone.
 */
export function useScrambleSection(
  ref: RefObject<HTMLElement | null>,
  { staggerMs = 140 }: { entryRatio?: number; staggerMs?: number } = {},
) {
  const { playTextGlitch } = useSound();
  const playTextGlitchRef = useRef(playTextGlitch);
  playTextGlitchRef.current = playTextGlitch;

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const getItems = () =>
      Array.from(root.querySelectorAll<HTMLElement>("[data-scramble-overlay]"), (el) => ({
        el,
        scrambler: new TextScrambler(el),
      }));

    let items = getItems();
    const timers: number[] = [];
    let settleTimer = 0;
    let isActive = false;
    let runId = 0;
    let hasCheckedOnce = false;
    let checkRaf = 0;

    // Cache stack index and viewport height to avoid DOM queries & layout reads on every scroll tick
    let cachedVh = window.innerHeight || 1;
    let cachedStackIdx = -1;

    const refreshMetrics = () => {
      const snapEl = document.querySelector<HTMLElement>(".snap-viewport");
      cachedVh = snapEl?.getBoundingClientRect().height || window.innerHeight || 1;
      const stacks = document.querySelectorAll<HTMLElement>("[data-stack]");
      cachedStackIdx = -1;
      for (let i = 0; i < stacks.length; i++) {
        if (stacks[i] === root) {
          cachedStackIdx = i;
          break;
        }
      }
    };

    const reset = () => {
      if (settleTimer) {
        window.clearTimeout(settleTimer);
        settleTimer = 0;
      }
      for (let i = 0; i < timers.length; i++) window.clearTimeout(timers[i]);
      timers.length = 0;
      for (let i = 0; i < items.length; i++) {
        items[i].scrambler.stop();
        items[i].el.textContent = items[i].el.dataset.scrambleText || "";
      }
    };

    const trigger = (withSound: boolean) => {
      items = getItems();
      runId += 1;
      const currentRun = runId;
      reset();
      if (withSound) {
        playTextGlitchRef.current();
      }
      for (let idx = 0; idx < items.length; idx++) {
        const { el, scrambler } = items[idx];
        el.textContent = "";
        timers.push(
          window.setTimeout(() => {
            if (runId !== currentRun) return;
            scrambler.setText(el.dataset.scrambleText || "");
          }, idx * staggerMs),
        );
      }
    };

    const check = () => {
      const vh = cachedVh;
      let inView = false;
      if (cachedStackIdx !== -1) {
        const progress = (window.scrollY - cachedStackIdx * vh) / vh;
        inView = progress >= -0.45 && progress <= 0.55;
      } else {
        const rect = root.getBoundingClientRect();
        inView = rect.top <= vh * 0.65 && rect.bottom >= vh * 0.35;
      }

      if (inView && !isActive) {
        isActive = true;
        const withSound = hasCheckedOnce;
        if (settleTimer) window.clearTimeout(settleTimer);
        // Wait briefly before building scramble DOM spans so fast scrolling skips intermediate sections cleanly
        if (!hasCheckedOnce) {
          trigger(false);
        } else {
          settleTimer = window.setTimeout(() => {
            settleTimer = 0;
            if (isActive) trigger(withSound);
          }, 110);
        }
      } else if (!inView && isActive) {
        isActive = false;
        runId += 1;
        reset();
      }
      hasCheckedOnce = true;
    };

    const scheduleCheck = () => {
      if (checkRaf) return;
      checkRaf = requestAnimationFrame(() => {
        checkRaf = 0;
        check();
      });
    };

    const onResize = () => {
      refreshMetrics();
      scheduleCheck();
    };

    refreshMetrics();
    check();
    window.addEventListener("scroll", scheduleCheck, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      if (checkRaf) cancelAnimationFrame(checkRaf);
      window.removeEventListener("scroll", scheduleCheck);
      window.removeEventListener("resize", onResize);
      runId += 1;
      reset();
    };
  }, [ref, staggerMs]);
}
