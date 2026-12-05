import { useEffect, useRef, useState } from "react";
import { useSound } from "@/context/sound-context";
import { CURSOR_STORAGE_KEY, CURSOR_TOGGLE_EVENT } from "@/lib/events";

const TARGET_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  '[role="button"]',
  'input:not([type="hidden"]):not(:disabled)',
  "textarea:not(:disabled)",
  "select:not(:disabled)",
  "summary",
  ".cursor-pointer",
  "[data-cursor-target]",
].join(", ");

const FREE_W = 24;
const FREE_H = 15;
const BASE_DIAMOND_SIZE = 44;
const BRACKET_SIZE = 13;

// Segmented 45° diamond paths in [-32..32] SVG space (R = 21.5)
const DIAMOND_SEGMENTS = [
  "M -4.95 -16.55 L 0 -21.5 L 4.95 -16.55",
  "M 16.55 -4.95 L 21.5 0 L 16.55 4.95",
  "M 4.95 16.55 L 0 21.5 L -4.95 16.55",
  "M -16.55 4.95 L -21.5 0 L -16.55 -4.95",
  "M 7.5 -14 L 14 -7.5",
  "M 14 7.5 L 7.5 14",
  "M -7.5 14 L -14 7.5",
  "M -14 -7.5 L -7.5 -14",
].join(" ");

type Anchor = {
  x: number;
  y: number;
  w: number;
  h: number;
  diamondX: number;
  diamondY: number;
  diamondScale: number;
};

function measureAnchor(el: HTMLElement, viewW: number, viewH: number): Anchor | null {
  if (!el.isConnected || el.closest('[data-covered="true"]')) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 8 || rect.height < 8) return null;
  if (rect.width > viewW * 0.92 && rect.height > viewH * 0.88) {
    return null;
  }
  if (rect.bottom <= 0 || rect.top >= viewH || rect.right <= 0 || rect.left >= viewW) {
    return null;
  }

  const pad = rect.width > 200 || rect.height > 120 ? 7 : 6;
  const w = Math.max(36, rect.width + pad * 2);
  const h = Math.max(36, rect.height + pad * 2);
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;

  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return {
      x: cx,
      y: cy,
      w,
      h,
      diamondX: rect.right - Math.min(22, rect.width * 0.2),
      diamondY: cy,
      diamondScale: 0.82,
    };
  }

  const minDim = Math.min(rect.width, rect.height);
  const diamondScale = minDim < 36 ? 0.88 : minDim > 110 ? 1.15 : 0.96;

  return {
    x: cx,
    y: cy,
    w,
    h,
    diamondX: cx,
    diamondY: cy,
    diamondScale,
  };
}

function resolveCandidate(node: EventTarget | Element | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  if (node.closest("[data-cursor-ignore]")) return null;
  return node.closest<HTMLElement>(TARGET_SELECTOR);
}

/**
 * High-performance GPU-composited Watch Dogs hack-target cursor:
 * - Zero layout thrashing: all DOM reads (closest / getBoundingClientRect) run once per rAF
 *   strictly before any style writes; pointermove and scroll never force synchronous layout.
 * - Zero-latency free mode: reticle tracks pointer 1:1 with a single transform write.
 * - Minimal compositor layers: hidden lock layers use visibility:hidden so idle scrolling
 *   and free movement cost near-zero CPU/GPU.
 */
export default function TargetCursor() {
  const { playLock } = useSound();
  const playLockRef = useRef(playLock);
  playLockRef.current = playLock;

  const [finePointer, setFinePointer] = useState(false);
  const [userEnabled, setUserEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem(CURSOR_STORAGE_KEY) !== "false";
  });
  const enabled = finePointer && userEnabled;

  const rootRef = useRef<HTMLDivElement>(null);
  const freeBoxRef = useRef<HTMLDivElement>(null);
  const freeBracketsRef = useRef<SVGSVGElement>(null);

  const cornerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const diamondWrapRef = useRef<HTMLDivElement>(null);
  const tetherBarRef = useRef<HTMLDivElement>(null);
  const pulseLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFinePointer(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const onToggle = (e: Event) => {
      const detail = (e as CustomEvent<{ enabled?: boolean }>).detail;
      if (typeof detail?.enabled === "boolean") {
        setUserEnabled(detail.enabled);
      }
    };
    window.addEventListener(CURSOR_TOGGLE_EVENT, onToggle);
    return () => window.removeEventListener(CURSOR_TOGGLE_EVENT, onToggle);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (!enabled) {
      html.classList.remove("custom-cursor-enabled");
      return;
    }

    html.classList.add("custom-cursor-enabled");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    let visible = false;
    let rootVisible = false;
    let mouseX = viewW * 0.5;
    let mouseY = viewH * 0.5;
    let lastDrawnMouseX = NaN;
    let lastDrawnMouseY = NaN;

    let lastTargetNode: EventTarget | null = null;
    let pendingTargetNode: EventTarget | null = null;
    let hasPendingTarget = false;
    let needsScrollProbe = false;
    let scrollProbeTimer: number | null = null;

    let lockedEl: HTMLElement | null = null;
    let cachedAnchor: Anchor | null = null;
    let anchorDirty = false;

    // Bracket bounding box state (expanded to exact button/target dimensions)
    let boxX = mouseX;
    let boxY = mouseY;
    let boxW = FREE_W;
    let boxH = FREE_H;
    let bracketOvershoot = 0;

    // Center segmented white diamond state
    let diaX = mouseX;
    let diaY = mouseY;
    let diaScale = 1;
    let diaSpin = 0;
    let diaPop = 1;
    let lockAlpha = 0;

    // Click shockwave state
    let pulseActive = false;
    let pulseStart = 0;
    let pulseX = 0;
    let pulseY = 0;
    let pulseBaseScale = 1;

    // Cached DOM visibility states to avoid redundant style writes
    let lockLayersVisible = false;
    let tetherVisible = false;
    let pulseVisible = false;
    let lastFreeVis = 1;

    let rafId = 0;
    let lastTime = performance.now();

    const wake = () => {
      if (rafId === 0) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const setLockedTarget = (candidate: HTMLElement | null) => {
      if (candidate === lockedEl) return;
      const nextAnchor = candidate ? measureAnchor(candidate, viewW, viewH) : null;
      const validEl = nextAnchor ? candidate : null;
      if (validEl === lockedEl) return;

      const hadPrev = lockedEl !== null;
      lockedEl = validEl;
      cachedAnchor = nextAnchor;
      anchorDirty = false;

      if (validEl && nextAnchor) {
        if (!hadPrev) {
          boxX = mouseX + (nextAnchor.x - mouseX) * 0.45;
          boxY = mouseY + (nextAnchor.y - mouseY) * 0.45;
          boxW = Math.max(FREE_W, nextAnchor.w * 0.72);
          boxH = Math.max(FREE_H, nextAnchor.h * 0.72);
          diaX = mouseX + (nextAnchor.diamondX - mouseX) * 0.55;
          diaY = mouseY + (nextAnchor.diamondY - mouseY) * 0.55;
          diaScale = nextAnchor.diamondScale;
        }
        if (!reducedMotion) {
          bracketOvershoot = 12;
          diaPop = 1.22;
          diaSpin = hadPrev ? -32 : -45;
        } else {
          bracketOvershoot = 0;
          diaPop = 1;
          diaSpin = 0;
        }
        playLockRef.current();
      }
    };

    const markVisible = (x: number, y: number) => {
      if (!visible) {
        visible = true;
        boxX = x;
        boxY = y;
        diaX = x;
        diaY = y;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      markVisible(mouseX, mouseY);

      if (e.target !== lastTargetNode) {
        pendingTargetNode = e.target;
        hasPendingTarget = true;
      }

      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      markVisible(mouseX, mouseY);

      if (!reducedMotion) {
        bracketOvershoot = -5;
        diaPop = 0.88;
        diaSpin = 45;
      }

      pulseActive = true;
      pulseStart = performance.now();
      pulseX = lockedEl ? diaX : mouseX;
      pulseY = lockedEl ? diaY : mouseY;
      pulseBaseScale = lockedEl ? diaScale : 0.72;
      wake();
    };

    const onPointerUp = () => {
      if (lockedEl && !reducedMotion) {
        bracketOvershoot = 3.5;
        wake();
      }
    };

    const onScroll = () => {
      if (!visible) return;
      if (lockedEl) {
        anchorDirty = true;
        wake();
      }
      // Defer elementFromPoint until scrolling settles — zero synchronous layout during scroll
      if (scrollProbeTimer !== null) window.clearTimeout(scrollProbeTimer);
      scrollProbeTimer = window.setTimeout(() => {
        scrollProbeTimer = null;
        if (!visible) return;
        needsScrollProbe = true;
        wake();
      }, 140);
    };

    const onResize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      if (visible && lockedEl) {
        anchorDirty = true;
        wake();
      }
    };

    const onMouseLeaveWindow = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        visible = false;
        if (rootVisible && rootRef.current) {
          rootVisible = false;
          rootRef.current.style.opacity = "0";
          rootRef.current.style.visibility = "hidden";
        }
      }
    };

    const onWindowBlur = () => {
      visible = false;
      lastTargetNode = null;
      pendingTargetNode = null;
      hasPendingTarget = false;
      lockedEl = null;
      cachedAnchor = null;
      lockAlpha = 0;
      if (rootVisible && rootRef.current) {
        rootVisible = false;
        rootRef.current.style.opacity = "0";
        rootRef.current.style.visibility = "hidden";
      }
    };

    function tick(now: number) {
      rafId = 0;
      if (!visible) return;

      // === PHASE 1: DOM READS ONLY (zero writes before this completes) ===
      if (needsScrollProbe) {
        needsScrollProbe = false;
        lastTargetNode = null;
        const elAtPoint = document.elementFromPoint(mouseX, mouseY);
        setLockedTarget(resolveCandidate(elAtPoint));
      } else if (hasPendingTarget) {
        hasPendingTarget = false;
        lastTargetNode = pendingTargetNode;
        setLockedTarget(resolveCandidate(pendingTargetNode));
      }

      if (lockedEl && anchorDirty) {
        anchorDirty = false;
        const updated = measureAnchor(lockedEl, viewW, viewH);
        if (!updated) {
          setLockedTarget(null);
        } else {
          cachedAnchor = updated;
        }
      }

      // === PHASE 2: PURE MATH ===
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const targetAlpha = cachedAnchor ? 1 : 0;
      if (targetAlpha !== lockAlpha) {
        const alphaLerp = 1 - Math.exp(-(cachedAnchor ? 24 : 20) * dt);
        lockAlpha += (targetAlpha - lockAlpha) * alphaLerp;
        if (!cachedAnchor && lockAlpha < 0.008) lockAlpha = 0;
        else if (cachedAnchor && lockAlpha > 0.995) lockAlpha = 1;
      }

      const showLock = lockAlpha > 0.008;

      const goalX = cachedAnchor ? cachedAnchor.x : mouseX;
      const goalY = cachedAnchor ? cachedAnchor.y : mouseY;
      const goalW = cachedAnchor ? cachedAnchor.w : FREE_W;
      const goalH = cachedAnchor ? cachedAnchor.h : FREE_H;
      const goalDiaX = cachedAnchor ? cachedAnchor.diamondX : mouseX;
      const goalDiaY = cachedAnchor ? cachedAnchor.diamondY : mouseY;
      const goalDiaScale = cachedAnchor ? cachedAnchor.diamondScale : 0.75;

      if (showLock || cachedAnchor) {
        const lockLerp = reducedMotion ? 1 : 1 - Math.exp(-(cachedAnchor ? 26 : 20) * dt);
        boxX += (goalX - boxX) * lockLerp;
        boxY += (goalY - boxY) * lockLerp;
        boxW += (goalW - boxW) * lockLerp;
        boxH += (goalH - boxH) * lockLerp;

        diaX += (goalDiaX - diaX) * lockLerp;
        diaY += (goalDiaY - diaY) * lockLerp;
        diaScale += (goalDiaScale - diaScale) * lockLerp;

        const snapLerp = reducedMotion ? 1 : 1 - Math.exp(-22 * dt);
        bracketOvershoot *= Math.exp(-22 * dt);
        if (Math.abs(bracketOvershoot) < 0.05) bracketOvershoot = 0;
        diaPop += (1 - diaPop) * snapLerp;
        if (Math.abs(1 - diaPop) < 0.003) diaPop = 1;
        diaSpin += (0 - diaSpin) * snapLerp;
        if (Math.abs(diaSpin) < 0.1) diaSpin = 0;
      } else {
        boxX = mouseX;
        boxY = mouseY;
        diaX = mouseX;
        diaY = mouseY;
        bracketOvershoot = 0;
        diaPop = 1;
        diaSpin = 0;
      }

      // === PHASE 3: DOM WRITES ONLY (dirty-checked) ===
      if (!rootVisible && rootRef.current) {
        rootVisible = true;
        rootRef.current.style.visibility = "visible";
        rootRef.current.style.opacity = "1";
      }

      // 1) Zero-latency free reticle + live aim core (single transform write)
      if (freeBoxRef.current && (mouseX !== lastDrawnMouseX || mouseY !== lastDrawnMouseY)) {
        lastDrawnMouseX = mouseX;
        lastDrawnMouseY = mouseY;
        freeBoxRef.current.style.transform = `translate3d(${mouseX - FREE_W * 0.5}px, ${mouseY - FREE_H * 0.5}px, 0)`;
      }

      // Free reticle corner visibility fade (only write when value changes)
      const freeVis = Math.max(0, 1 - lockAlpha * 1.5);
      if (freeBracketsRef.current && Math.abs(freeVis - lastFreeVis) > 0.008) {
        lastFreeVis = freeVis;
        freeBracketsRef.current.style.opacity = freeVis.toFixed(2);
        freeBracketsRef.current.style.transform = `scale(${(0.75 + freeVis * 0.25).toFixed(3)})`;
      }

      // 2) Outer cyan L-brackets + Center 45° segmented white diamond
      const tl = cornerRefs.current[0];
      const tr = cornerRefs.current[1];
      const bl = cornerRefs.current[2];
      const br = cornerRefs.current[3];

      if (showLock) {
        const halfW = boxW * 0.5 + bracketOvershoot;
        const halfH = boxH * 0.5 + bracketOvershoot;
        const alphaStr = lockAlpha.toFixed(2);
        const left = (boxX - halfW).toFixed(1);
        const right = (boxX + halfW - BRACKET_SIZE).toFixed(1);
        const top = (boxY - halfH).toFixed(1);
        const bottom = (boxY + halfH - BRACKET_SIZE).toFixed(1);

        if (tl && tr && bl && br) {
          if (!lockLayersVisible) {
            tl.style.visibility = "visible";
            tr.style.visibility = "visible";
            bl.style.visibility = "visible";
            br.style.visibility = "visible";
          }
          tl.style.opacity = alphaStr;
          tl.style.transform = `translate3d(${left}px, ${top}px, 0)`;

          tr.style.opacity = alphaStr;
          tr.style.transform = `translate3d(${right}px, ${top}px, 0)`;

          bl.style.opacity = alphaStr;
          bl.style.transform = `translate3d(${left}px, ${bottom}px, 0)`;

          br.style.opacity = alphaStr;
          br.style.transform = `translate3d(${right}px, ${bottom}px, 0)`;
        }

        if (diamondWrapRef.current) {
          if (!lockLayersVisible) {
            diamondWrapRef.current.style.visibility = "visible";
          }
          const combinedScale = diaScale * diaPop;
          diamondWrapRef.current.style.opacity = alphaStr;
          diamondWrapRef.current.style.transform = `translate3d(${(diaX - BASE_DIAMOND_SIZE * 0.5).toFixed(1)}px, ${(diaY - BASE_DIAMOND_SIZE * 0.5).toFixed(1)}px, 0) rotate(${diaSpin.toFixed(2)}deg) scale(${combinedScale.toFixed(3)})`;
        }

        lockLayersVisible = true;
      } else if (lockLayersVisible) {
        lockLayersVisible = false;
        if (tl && tr && bl && br) {
          tl.style.opacity = "0";
          tl.style.visibility = "hidden";
          tr.style.opacity = "0";
          tr.style.visibility = "hidden";
          bl.style.opacity = "0";
          bl.style.visibility = "hidden";
          br.style.opacity = "0";
          br.style.visibility = "hidden";
        }
        if (diamondWrapRef.current) {
          diamondWrapRef.current.style.opacity = "0";
          diamondWrapRef.current.style.visibility = "hidden";
        }
      }

      // 3) GPU-composited 1px solid white tether line from diamond edge to live pointer
      if (tetherBarRef.current) {
        const dx = mouseX - diaX;
        const dy = mouseY - diaY;
        const l1Dist = Math.abs(dx) + Math.abs(dy);
        const diamondRadiusPx = ((BASE_DIAMOND_SIZE * diaScale) / 64) * 21.5 * diaPop;

        if (lockAlpha > 0.08 && l1Dist > diamondRadiusPx + 3) {
          const startX = diaX + (dx / l1Dist) * diamondRadiusPx;
          const startY = diaY + (dy / l1Dist) * diamondRadiusPx;
          const segDx = mouseX - startX;
          const segDy = mouseY - startY;
          const len = Math.hypot(segDx, segDy);
          const angle = Math.atan2(segDy, segDx);

          if (!tetherVisible) {
            tetherVisible = true;
            tetherBarRef.current.style.visibility = "visible";
          }
          tetherBarRef.current.style.opacity = (lockAlpha * 0.92).toFixed(2);
          tetherBarRef.current.style.transform = `translate3d(${startX.toFixed(1)}px, ${startY.toFixed(1)}px, 0) rotate(${angle.toFixed(4)}rad) scaleX(${len.toFixed(1)})`;
        } else if (tetherVisible) {
          tetherVisible = false;
          tetherBarRef.current.style.opacity = "0";
          tetherBarRef.current.style.visibility = "hidden";
        }
      }

      // 4) Click Shockwave Pulse
      if (pulseLayerRef.current) {
        if (pulseActive) {
          const p = (now - pulseStart) / 260;
          if (p >= 1) {
            pulseActive = false;
            if (pulseVisible) {
              pulseVisible = false;
              pulseLayerRef.current.style.opacity = "0";
              pulseLayerRef.current.style.visibility = "hidden";
            }
          } else {
            const ease = 1 - Math.pow(1 - p, 3);
            const s = pulseBaseScale * (1 + ease * 0.75);
            if (!pulseVisible) {
              pulseVisible = true;
              pulseLayerRef.current.style.visibility = "visible";
            }
            pulseLayerRef.current.style.opacity = ((1 - ease) * 0.85).toFixed(2);
            pulseLayerRef.current.style.transform = `translate3d(${(pulseX - BASE_DIAMOND_SIZE * 0.5).toFixed(1)}px, ${(pulseY - BASE_DIAMOND_SIZE * 0.5).toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
          }
        } else if (pulseVisible) {
          pulseVisible = false;
          pulseLayerRef.current.style.opacity = "0";
          pulseLayerRef.current.style.visibility = "hidden";
        }
      }

      const stillMoving =
        pulseActive ||
        Math.abs(targetAlpha - lockAlpha) > 0.01 ||
        (showLock &&
          (Math.abs(goalX - boxX) > 0.25 ||
            Math.abs(goalY - boxY) > 0.25 ||
            Math.abs(goalW - boxW) > 0.35 ||
            Math.abs(goalH - boxH) > 0.35 ||
            Math.abs(bracketOvershoot) > 0.08 ||
            Math.abs(diaSpin) > 0.15 ||
            Math.abs(1 - diaPop) > 0.005));

      if (stillMoving) {
        rafId = requestAnimationFrame(tick);
      }
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("mouseout", onMouseLeaveWindow, { passive: true });
    window.addEventListener("blur", onWindowBlur);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (scrollProbeTimer !== null) window.clearTimeout(scrollProbeTimer);
      html.classList.remove("custom-cursor-enabled");
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onResize);
      document.removeEventListener("mouseout", onMouseLeaveWindow);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] select-none overflow-hidden"
      style={{ opacity: 0, visibility: "hidden", contain: "strict" }}
    >
      {/* GPU-Composited 1.5px Solid White Connection Line (no box-shadow on scaled layer) */}
      <div
        ref={tetherBarRef}
        className="absolute left-0 top-0 h-[1.5px] w-[1px] origin-left bg-white/95"
        style={{ opacity: 0, visibility: "hidden" }}
      />

      {/* Click Execution Diamond Shockwave */}
      <div
        ref={pulseLayerRef}
        className="absolute left-0 top-0 origin-center"
        style={{
          width: BASE_DIAMOND_SIZE,
          height: BASE_DIAMOND_SIZE,
          opacity: 0,
          visibility: "hidden",
        }}
      >
        <svg viewBox="-32 -32 64 64" className="h-full w-full">
          <path
            d="M 0 -22 L 22 0 L 0 22 L -22 0 Z"
            fill="none"
            stroke="#38A9FF"
            strokeWidth="1.8"
          />
        </svg>
      </div>

      {/* 4 Outer Cyan-Turquoise L-Brackets that expand to exact button/card corners */}
      {[
        "M 1 11 L 1 1 L 11 1", // Top-Left
        "M 2 1 L 12 1 L 12 11", // Top-Right
        "M 1 2 L 1 12 L 11 12", // Bottom-Left
        "M 2 12 L 12 12 L 12 2", // Bottom-Right
      ].map((d, i) => (
        <div
          key={i}
          ref={(el) => {
            cornerRefs.current[i] = el;
          }}
          className="absolute left-0 top-0"
          style={{ width: BRACKET_SIZE, height: BRACKET_SIZE, opacity: 0, visibility: "hidden" }}
        >
          <svg viewBox="0 0 13 13" className="h-full w-full overflow-visible">
            <path
              d={d}
              fill="none"
              stroke="rgba(0, 0, 0, 0.88)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={d}
              fill="none"
              stroke="#38A9FF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}

      {/* Inner 45° Segmented White Diamond (single layer — translate + rotate + scale combined) */}
      <div
        ref={diamondWrapRef}
        className="absolute left-0 top-0 origin-center"
        style={{
          width: BASE_DIAMOND_SIZE,
          height: BASE_DIAMOND_SIZE,
          opacity: 0,
          visibility: "hidden",
        }}
      >
        <svg viewBox="-32 -32 64 64" className="h-full w-full">
          <path
            d={DIAMOND_SEGMENTS}
            fill="none"
            stroke="rgba(0, 0, 0, 0.9)"
            strokeWidth="4"
            strokeLinecap="butt"
            strokeLinejoin="miter"
          />
          <path
            d={DIAMOND_SEGMENTS}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="butt"
            strokeLinejoin="miter"
          />
        </svg>
      </div>

      {/* Zero-Latency Free-Mode Reticle + Live Aim Core (merged into a single composited layer) */}
      <div
        ref={freeBoxRef}
        className="absolute left-0 top-0 will-change-transform"
        style={{ width: FREE_W, height: FREE_H }}
      >
        <svg
          ref={freeBracketsRef}
          viewBox="0 0 24 15"
          className="h-full w-full origin-center overflow-visible"
        >
          <path
            d="M 1 5.5 L 1 1 L 6.5 1 M 17.5 1 L 23 1 L 23 5.5 M 1 9.5 L 1 14 L 6.5 14 M 17.5 14 L 23 14 L 23 9.5"
            fill="none"
            stroke="rgba(0, 0, 0, 0.85)"
            strokeWidth="3.2"
            strokeLinecap="square"
          />
          <path
            d="M 1 5.5 L 1 1 L 6.5 1 M 17.5 1 L 23 1 L 23 5.5 M 1 9.5 L 1 14 L 6.5 14 M 17.5 14 L 23 14 L 23 9.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="square"
          />
        </svg>
        <div className="absolute left-1/2 top-1/2 h-[3.5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-[0.5px] bg-[#38A9FF] ring-1 ring-black/85" />
      </div>
    </div>
  );
}
