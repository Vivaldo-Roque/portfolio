import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  ArrowDown,
  ExternalLink,
  Globe,
  Maximize2,
  Pause,
  Play,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
  Smartphone,
  Monitor,
  Film,
} from "lucide-react";
import { Github } from "@/components/portfolio/BrandIcons";
import { LanguageSwitcher } from "@/components/portfolio/LanguageSwitcher";
import { type Scene, type ShowcaseProject } from "@/lib/projects";
import { useLanguage } from "@/context/language-context";

type Media = { image?: string; video?: string; poster?: string };

function youtubeEmbed(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&autoplay=1` : null;
}

/**
 * YouTube without the grey "3 dots" screen: shows the video thumbnail first
 * (own poster or YouTube's), and only mounts the iframe after the user clicks play.
 */
function YouTubePlayer({
  id,
  poster,
  alt,
  className,
  autoLoad,
}: {
  id: string;
  poster?: string;
  alt: string;
  className?: string;
  autoLoad?: boolean;
}) {
  const [playing, setPlaying] = useState(!!autoLoad);
  const thumb = poster || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  if (playing) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
        title={alt}
        allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={
          autoLoad
            ? "aspect-video w-[min(92vw,1100px)] rounded-xl border border-border bg-black"
            : className
        }
      />
    );
  }

  return (
    <div
      className={
        autoLoad
          ? "group relative aspect-video w-[min(92vw,1100px)] cursor-pointer overflow-hidden rounded-xl border border-border bg-black"
          : "relative h-full w-full"
      }
      onClick={autoLoad ? () => setPlaying(true) : undefined}
    >
      <img src={thumb} alt={alt} className="h-full w-full object-cover" />
      <span className="absolute inset-0 flex items-center justify-center bg-black/30">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-moss text-black shadow-xl transition group-hover:scale-110">
          <Play className="h-7 w-7 translate-x-0.5" fill="currentColor" />
        </span>
      </span>
    </div>
  );
}
/** Renders an image, a local/remote video file or a YouTube embed. */
function MediaView({
  media,
  alt,
  interactive,
  className,
  rotation = 0,
}: {
  media: Media;
  alt: string;
  /** true inside the lightbox: full controls, sound, no autoplay loop */
  interactive?: boolean;
  className?: string;
  rotation?: number;
}) {
  const rotateStyle = rotation ? { transform: `rotate(${rotation}deg)` } : undefined;
  if (media.video) {
    const yt = youtubeEmbed(media.video);
    if (yt) {
      const id = yt.match(/embed\/([\w-]+)/)?.[1] ?? "";
      return (
        <YouTubePlayer
          id={id}
          poster={media.poster}
          alt={alt}
          className={className}
          autoLoad={!!interactive}
        />
      );
    }
    return (
      <video
        src={media.video}
        poster={media.poster || media.image}
        className={className}
        style={rotateStyle}
        playsInline
        {...(interactive
          ? { controls: true, autoPlay: true }
          : { muted: true, loop: true, autoPlay: true })}
      />
    );
  }
  return <img src={media.image} alt={alt} loading="eager" className={className} style={rotateStyle} />;
}

function Lightbox({ media, alt, onClose }: { media: Media; alt: string; onClose: () => void }) {
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const isEmbed = !!media.video && !!youtubeEmbed(media.video);

  const clampZoom = (z: number) => Math.min(4, Math.max(1, Math.round(z * 100) / 100));

  const updateZoom = (next: number) => {
    const clamped = clampZoom(next);
    setZoom(clamped);
    if (clamped <= 1) setPan({ x: 0, y: 0 });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (isEmbed) return;
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setZoom((z) => clampZoom(z + 0.25));
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        setZoom((z) => {
          const next = clampZoom(z - 0.25);
          if (next <= 1) setPan({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === "0") {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, isEmbed]);

  const handleWheel = (e: React.WheelEvent) => {
    if (isEmbed) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    updateZoom(zoom + delta);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isEmbed || zoom <= 1) return;
    // Allow interacting with native video controls bar at the bottom
    if ((e.target as HTMLElement).tagName === "VIDEO") {
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      if (e.clientY > rect.bottom - 52) return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragStartRef.current) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragging) return;
    setDragging(false);
    dragStartRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/90 p-4 backdrop-blur-sm sm:p-10"
      onClick={onClose}
      onWheel={handleWheel}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
    >
      <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
        {!isEmbed && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                updateZoom(zoom - 0.25);
              }}
              disabled={zoom <= 1}
              aria-label="Zoom out"
              title="Zoom out (-)"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-input bg-black/80 text-white transition hover:border-moss hover:text-moss disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resetView();
              }}
              aria-label="Reset zoom"
              title="Reset zoom (0)"
              className="font-mono-code flex h-10 min-w-[3.5rem] items-center justify-center rounded-full border border-input bg-black/80 px-3 text-xs text-white transition hover:border-moss hover:text-moss"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                updateZoom(zoom + 0.25);
              }}
              disabled={zoom >= 4}
              aria-label="Zoom in"
              title="Zoom in (+)"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-input bg-black/80 text-white transition hover:border-moss hover:text-moss disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRotation((r) => (r + 90) % 360);
              }}
              aria-label="Rodar 90°"
              title="Rodar 90°"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-input bg-black/80 text-white transition hover:border-moss hover:text-moss"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </>
        )}
        <button
          onClick={onClose}
          aria-label="Close"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-input bg-black/80 text-white transition hover:border-moss hover:text-moss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <motion.div
        initial={{ scale: 0.96 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.96 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full max-w-full items-center justify-center"
      >
        <div
          onDoubleClick={
            !isEmbed && !media.video
              ? (e) => {
                  e.stopPropagation();
                  updateZoom(zoom > 1 ? 1 : 2);
                }
              : undefined
          }
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transition: dragging ? "none" : "transform 180ms ease-out",
            cursor: !isEmbed && zoom > 1 ? (dragging ? "grabbing" : "grab") : undefined,
          }}
          className="flex max-h-full max-w-full select-none items-center justify-center"
        >
          <MediaView
            media={media}
            alt={alt}
            interactive
            rotation={rotation}
            className={
              isEmbed
                ? "aspect-video w-[min(92vw,1100px)] rounded-xl border border-border bg-black"
                : "max-h-[82vh] max-w-[82vw] rounded-xl border border-border bg-black object-contain transition-transform duration-300"
            }
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

/**
 * Framed Device / Browser window around a project image or video.
 * Click opens it enlarged in a lightbox.
 */
function FramedProjectVisual({
  media,
  alt,
  caption,
  isMobile,
  badge,
  onOpen,
  wide,
}: {
  media: Media;
  alt: string;
  caption?: string;
  isMobile?: boolean;
  badge?: string;
  onOpen: (m: Media, alt: string) => void;
  wide?: boolean;
}) {
  const isVideo = !!media.video;
  const isEmbed = isVideo && !!youtubeEmbed(media.video!);
  const [rotation, setRotation] = useState(0);
  return (
    <div className={`relative mx-auto w-full ${wide ? "max-w-4xl" : "max-w-xl"}`}>
      <div className="overflow-hidden rounded-2xl border border-input bg-surface/95 shadow-[0_25px_70px_rgba(0,0,0,0.75)] backdrop-blur-md">
        <div className="flex items-center justify-between gap-3 border-b border-border bg-black/80 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-moss" />
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white/20" />
            <span className="font-mono-code ml-2 min-w-0 truncate text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {caption || alt}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!isEmbed && (
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                aria-label="Rodar 90°"
                title="Rodar 90°"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-foreground/80 transition hover:border-moss hover:text-moss"
              >
                <RotateCw className="h-3 w-3" />
              </button>
            )}
            {badge && (
              <span className="font-mono-code inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[9px] uppercase tracking-widest text-foreground/80">
                {isVideo ? (
                  <Film className="h-3 w-3 text-moss" />
                ) : isMobile ? (
                  <Smartphone className="h-3 w-3 text-moss" />
                ) : (
                  <Monitor className="h-3 w-3 text-moss" />
                )}
                {badge}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(media, alt)}
          aria-label={`Ampliar: ${alt}`}
          className="group relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden bg-black"
        >
          <div className="absolute inset-0 bg-grid opacity-30" />
          <MediaView
            media={media}
            alt={alt}
            rotation={rotation}
            className="pointer-events-none relative z-10 h-full w-full object-contain transition-transform duration-500"
          />
          <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <span className="font-mono-code absolute bottom-3 right-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-input bg-black/80 px-3 py-1.5 text-[10px] uppercase tracking-widest text-white opacity-80 backdrop-blur-md transition group-hover:border-moss group-hover:text-moss group-hover:opacity-100">
            <Maximize2 className="h-3 w-3" />
            {isVideo ? "Play" : "Zoom"}
          </span>
        </button>
      </div>
    </div>
  );
}

function SceneBlock({
  scene,
  index,
  total,
  project,
  scrollRoot,
  onOpen,
}: {
  scene: Scene;
  index: number;
  total: number;
  project: ShowcaseProject & { category?: "Web" | "Mobile" };
  scrollRoot: RefObject<HTMLDivElement | null>;
  onOpen: (m: Media, alt: string) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    container: scrollRoot as RefObject<HTMLElement>,
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0]);

  const hasText = !!(scene.title || scene.body || scene.eyebrow);
  const hasMedia = !!(scene.image || scene.video);
  const textOnly = !hasMedia;
  const isFull = textOnly || scene.layout === "full" || !hasText;
  const isEven = index % 2 === 0;
  const alt = `${project.name}${scene.title ? ` — ${scene.title}` : ""}`;

  const text = hasText && (
    <div
      className={
        textOnly
          ? "mx-auto max-w-3xl text-center"
          : isFull
            ? "mx-auto mb-8 max-w-2xl text-center"
            : ""
      }
    >
      {scene.eyebrow && (
        <p
          className={`font-mono-code flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-moss ${isFull ? "justify-center" : ""}`}
        >
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-moss" />
          {scene.eyebrow} · {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
        </p>
      )}
      {scene.title && (
        <h3
          className={`font-display mt-3 ${textOnly ? "text-4xl sm:text-6xl" : "text-3xl sm:text-5xl"} font-bold leading-tight text-white`}
        >
          {scene.title}
        </h3>
      )}
      {scene.body && (
        <p
          className={`mt-4 leading-relaxed text-muted-foreground ${textOnly ? "text-lg sm:text-2xl" : "text-base sm:text-lg"}`}
        >
          {scene.body}
        </p>
      )}
    </div>
  );

  const visual = (
    <FramedProjectVisual
      media={scene}
      alt={alt}
      caption={scene.caption || `${project.name} // ${String(index + 1).padStart(2, "0")}`}
      isMobile={project.category === "Mobile"}
      badge={scene.video ? "VIDEO" : `SCENE ${String(index + 1).padStart(2, "0")}`}
      onOpen={onOpen}
      wide={isFull}
    />
  );

  return (
    <section
      ref={ref}
      data-scene-index={index}
      className="relative flex min-h-screen w-full snap-start items-center justify-center overflow-hidden border-t border-border/60 py-20"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid opacity-25" />

      <motion.div
        style={{ y, opacity }}
        className={`relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8 ${
          isFull ? "" : "grid items-center gap-8 lg:grid-cols-12 lg:gap-12"
        }`}
      >
        {isFull ? (
          <>
            {text}
            {hasMedia && visual}
          </>
        ) : (
          <>
            <div className={`lg:col-span-5 ${isEven ? "lg:order-2" : "lg:order-1"}`}>{text}</div>
            <div className={`lg:col-span-7 ${isEven ? "lg:order-1" : "lg:order-2"}`}>{visual}</div>
          </>
        )}
      </motion.div>
    </section>
  );
}
export default function ProjectShowcase({
  project,
  onClose,
}: {
  project: ShowcaseProject & { category?: "Web" | "Mobile" };
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const scrollRoot = useRef<HTMLDivElement>(null);
  const [auto, setAuto] = useState(false);
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<{ media: Media; alt: string } | null>(null);
  const hasScenes = project.scenes.length > 0;
  const total = project.scenes.length + 1;

  useEffect(() => {
    const root = scrollRoot.current;
    if (!root) return;
    const sections = root.querySelectorAll<HTMLElement>("[data-scene-index]");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio > 0.5) {
            setActive(Number(e.target.getAttribute("data-scene-index")));
          }
        });
      },
      { root, threshold: [0.5, 0.75] },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto) return;
    const root = scrollRoot.current;
    if (!root) return;
    const id = setInterval(() => {
      const next = (active + 1) % total;
      root
        .querySelector<HTMLElement>(`[data-scene-index="${next}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 5000);
    return () => clearInterval(id);
  }, [auto, active, total]);

  const goTo = (i: number) => {
    scrollRoot.current
      ?.querySelector<HTMLElement>(`[data-scene-index="${i}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const heroMedia: Media = {
    image: project.image,
    video: project.video,
    poster: project.poster || project.image,
  };
  const openLightbox = (media: Media, alt: string) => setLightbox({ media, alt });

  return (
    <div className="relative h-full w-full bg-background">
      {/* Top Floating Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="pointer-events-auto rounded-full border border-input bg-black/80 px-4 py-2 backdrop-blur-md">
          <p className="font-mono-code flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-moss">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-moss" />
            showcase · {String(active + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
          </p>
          <p className="font-display text-xs font-semibold text-white sm:text-sm">{project.name}</p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <LanguageSwitcher />
          {hasScenes && (
            <button
              onClick={() => setAuto((a) => !a)}
              className="font-mono-code inline-flex items-center gap-2 rounded-full border border-input bg-black/80 px-3.5 py-2 text-[11px] uppercase tracking-widest text-white backdrop-blur-md transition hover:border-moss hover:text-moss"
              aria-label={auto ? "Pause auto-play" : "Play auto-play"}
            >
              {auto ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {auto ? t("showcase_auto") : t("showcase_scroll")}
              </span>
            </button>
          )}
          {project.liveUrl && project.liveUrl !== project.href && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Live"
              className="font-mono-code inline-flex items-center gap-2 rounded-full border border-moss/60 bg-black/80 px-3.5 py-2 text-[11px] uppercase tracking-widest text-moss backdrop-blur-md transition hover:bg-moss hover:text-black"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Live</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {project.href && project.href !== "#" && (
            <a
              href={project.href}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={project.href.includes("github.com") ? "GitHub" : "Link"}
              className="font-mono-code inline-flex items-center gap-2 rounded-full border border-input bg-black/80 px-3.5 py-2 text-[11px] uppercase tracking-widest text-white backdrop-blur-md transition hover:border-moss hover:text-moss"
            >
              {project.href.includes("github.com") ? (
                <Github className="h-3.5 w-3.5" />
              ) : (
                <Globe className="h-3.5 w-3.5" />
              )}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}{" "}
          <button
            onClick={onClose}
            aria-label="Close showcase"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-input bg-black/80 text-white backdrop-blur-md transition hover:border-moss hover:text-moss sm:h-10 sm:w-10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Right Scene Progress Dots */}
      {hasScenes && (
        <div className="pointer-events-none absolute right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 sm:flex">
          {Array.from({ length: total }).map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Go to scene ${i + 1}`}
              className={`pointer-events-auto h-2.5 rounded-full transition-all ${
                active === i ? "w-6 bg-moss" : "w-2.5 bg-white/25 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
      )}

      {auto && (
        <motion.div
          key={active}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 5, ease: "linear" }}
          className="absolute inset-x-0 top-0 z-40 h-0.5 origin-left bg-moss"
        />
      )}

      <div
        ref={scrollRoot}
        className="h-full w-full snap-y snap-mandatory overflow-y-auto scroll-smooth"
      >
        {/* SCENE 00: Hero Overview */}
        <section
          data-scene-index={0}
          className="relative flex min-h-screen w-full snap-start items-center justify-center overflow-hidden py-24"
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid opacity-30" />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-8 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12"
          >
            <div className="lg:col-span-5">
              <p className="font-mono-code flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-moss">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-moss" />
                Showcase{hasScenes ? ` · 01/${String(total).padStart(2, "0")}` : ""}
              </p>
              <h1 className="font-display mt-3 text-4xl font-bold leading-[0.98] text-white sm:text-6xl">
                {project.name}
              </h1>
              <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
                {project.description}
              </p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-mono-code rounded-full border border-input bg-surface px-3 py-1 text-[10px] uppercase tracking-widest text-foreground/85"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {hasScenes && (
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => goTo(1)}
                    className="font-mono-code inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold uppercase tracking-widest text-black transition hover:bg-white/90"
                  >
                    {t("showcase_explore_scenes")}
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              <FramedProjectVisual
                media={heroMedia}
                alt={project.name}
                onOpen={openLightbox}
                caption={`${project.name} // ${t("showcase_primary_capture")}`}
                isMobile={project.category === "Mobile"}
                badge={project.video ? "VIDEO" : "OVERVIEW"}
              />
            </div>
          </motion.div>
        </section>

        {/* SCENES 01..04 */}
        {project.scenes.map((s, i) => (
          <SceneBlock
            key={i}
            scene={s}
            index={i + 1}
            total={total}
            project={project}
            scrollRoot={scrollRoot}
            onOpen={openLightbox}
          />
        ))}
      </div>
      <AnimatePresence>
        {lightbox && (
          <Lightbox media={lightbox.media} alt={lightbox.alt} onClose={() => setLightbox(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

