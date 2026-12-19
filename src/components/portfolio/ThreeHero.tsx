import { useEffect, useRef } from "react";
import * as THREE from "three";
import portrait from "@/assets/vivaldo-portrait.jpg";
import graduation from "@/assets/me_graduation_ceremony.jpg";
import workstation from "@/assets/work_station.jpg";
import cadet from "@/assets/me_42cadet.jpg";
import { useLanguage } from "@/context/language-context";
import {
  buildPhotoAccurateLowPoly,
  EJECT_SLOTS,
  samplePoseInto,
  smootherstep01,
  smoothstep01,
  type Pose,
} from "./serra-da-leba-3d";

export type StageMode = "tech";

type Card = { tag: string; title: string; subtitle: string; image: string; badge: string };

/** Chapter index → photo. Edit here or in YAML (three_card_N_*) to update slides. */
const CARD_IMAGES: Record<number, string | undefined> = {
  1: portrait,          // About — retrato
  2: graduation,        // Origin — cerimónia de formatura
  3: workstation,       // Work — estação de trabalho
  4: cadet,             // Skills — 42 Luanda cadete
};

export default function ThreeHero({ activeChapter = 0 }: { activeChapter?: number }) {
  const { t } = useLanguage();
  const mountRef = useRef<HTMLDivElement>(null);
  const cardSlotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const mobileSlotRef = useRef<HTMLDivElement>(null);
  const mobileCardRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(activeChapter);
  activeRef.current = activeChapter;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#000000", 0.011);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
    camera.position.set(0, 0.4, 33);

    // Photo-sampled low-poly Serra da Leba
    const texLoader = new THREE.TextureLoader();
    const lebaTex = texLoader.load(`${import.meta.env.BASE_URL}img/header.jpg`, (tex) => {
      if (tex.image) scene.add(buildPhotoAccurateLowPoly(tex.image as HTMLImageElement));
    });
    lebaTex.colorSpace = THREE.SRGBColorSpace;

    // Mist sprites
    const mistTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d")!;
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, "rgba(255,255,255,0.28)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();
    const mists: THREE.Sprite[] = [];
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mistTex,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          color: "#dce8f5",
        }),
      );
      s.scale.set(16 + Math.random() * 14, 4.5, 1);
      s.position.set(
        (Math.random() - 0.5) * 34,
        -4 + Math.random() * 10,
        1 + Math.random() * 6,
      );
      scene.add(s);
      mists.push(s);
    }

    // Birds in flight
    const birdMat = new THREE.MeshBasicMaterial({
      color: "#FFFFFF",
      side: THREE.DoubleSide,
      fog: false,
    });
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([0, 0, 0.28, 0, 0, -0.28, 0.95, 0, -0.08]),
        3,
      ),
    );
    type Bird = {
      g: THREE.Group;
      l: THREE.Mesh;
      r: THREE.Mesh;
      speed: number;
      flap: number;
      off: number;
      baseY: number;
      amp: number;
      depthPhase: number;
      z0: number;
    };
    const birds: Bird[] = [];
    const COUNT = window.innerWidth < 700 ? 14 : 24;
    for (let i = 0; i < COUNT; i++) {
      const g = new THREE.Group();
      const l = new THREE.Mesh(wingGeo, birdMat);
      const r = new THREE.Mesh(wingGeo, birdMat);
      r.scale.x = -1;
      g.add(l, r);
      g.scale.setScalar(0.45 + Math.random() * 0.65);
      scene.add(g);
      birds.push({
        g,
        l,
        r,
        speed: 1.4 + Math.random() * 1.8,
        flap: 5.5 + Math.random() * 4,
        off: Math.random() * 60,
        baseY: -2 + Math.random() * 9,
        amp: 0.7 + Math.random() * 1.6,
        depthPhase: Math.random() * Math.PI * 2,
        z0: 3 + Math.random() * 12,
      });
    }

    // 3D Rubik rig with 4 ejectable chapter cubies
    const techRig = new THREE.Group();
    const boxGeo = new THREE.BoxGeometry(0.78, 0.78, 0.78);
    const edgeGeo = new THREE.EdgesGeometry(boxGeo);
    const darkMat = new THREE.MeshBasicMaterial({ color: "#070a0f" });
    const greenEdge = new THREE.LineBasicMaterial({
      color: "#38A9FF",
      transparent: true,
      opacity: 0.92,
    });
    const boneEdge = new THREE.LineBasicMaterial({
      color: "#B8C2BC",
      transparent: true,
      opacity: 0.42,
    });

    type Cubie = {
      g: THREE.Group;
      gx: number;
      gy: number;
      gz: number;
      mats: (THREE.MeshBasicMaterial | THREE.LineBasicMaterial)[];
      baseOpacity: number[];
      eject: number;
    };
    const cubies: Cubie[] = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const slot = EJECT_SLOTS.findIndex(([a, b, c]) => a === x && b === y && c === z);
          const ejectable = slot !== -1;
          const isAccent =
            ejectable || (x === 1 && y === 1) || (x === -1 && z === 1 && y === 0);
          const bodyMat = ejectable ? darkMat.clone() : darkMat;
          if (ejectable) bodyMat.transparent = true;
          const edgeMat = ejectable
            ? (greenEdge.clone() as THREE.LineBasicMaterial)
            : isAccent
              ? greenEdge
              : boneEdge;
          if (ejectable) edgeMat.opacity = 1;

          const g = new THREE.Group();
          g.add(new THREE.Mesh(boxGeo, bodyMat), new THREE.LineSegments(edgeGeo, edgeMat));
          g.position.set(x * 0.88, y * 0.88, z * 0.88);
          techRig.add(g);
          cubies.push({
            g,
            gx: x,
            gy: y,
            gz: z,
            mats: ejectable ? [bodyMat, edgeMat] : [],
            baseOpacity: ejectable ? [1, edgeMat.opacity] : [],
            eject: ejectable ? slot + 1 : 0,
          });
        }
      }
    }

    const ring1 = new THREE.Mesh(
      new THREE.RingGeometry(2.85, 2.88, 64),
      new THREE.MeshBasicMaterial({
        color: "#38A9FF",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.48,
      }),
    );
    ring1.rotation.x = Math.PI / 2.4;
    const ring2 = new THREE.Mesh(
      new THREE.RingGeometry(3.45, 3.47, 64),
      new THREE.MeshBasicMaterial({
        color: "#8A948E",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.25,
      }),
    );
    ring2.rotation.y = Math.PI / 3;
    techRig.add(ring1, ring2);
    scene.add(techRig);

    // PS2-inspired luminous orbital trail that follows the active cubie along its cubic Bézier arc
    const TRAIL_COUNT = 14;
    const trailPositions = new Float32Array(TRAIL_COUNT * 3);
    const trailColors = new Float32Array(TRAIL_COUNT * 3);
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const falloff = 1 - i / TRAIL_COUNT;
      const intensity = falloff * falloff;
      // Soft cyan-to-white luminous gradient (#38A9FF -> #C8ECFF)
      trailColors[i * 3] = (0.35 + 0.55 * intensity) * intensity;
      trailColors[i * 3 + 1] = (0.72 + 0.25 * intensity) * intensity;
      trailColors[i * 3 + 2] = 1.0 * intensity;
    }
    const trailGeo = new THREE.BufferGeometry();
    const trailPosAttr = new THREE.BufferAttribute(trailPositions, 3);
    trailGeo.setAttribute("position", trailPosAttr);
    trailGeo.setAttribute("color", new THREE.BufferAttribute(trailColors, 3));
    const trailMat = new THREE.PointsMaterial({
      size: 0.72,
      map: mistTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    trailPoints.frustumCulled = false;
    trailPoints.visible = false;
    scene.add(trailPoints);

    let cachedSlotLeft = 0;
    let cachedSlotTop = 0;
    let cachedSlotW = 300;
    let cachedSlotH = 360;

    const measureSlotDom = () => {
      const desktopSlot = cardSlotRef.current;
      const mobileSlot = mobileSlotRef.current;
      let r = desktopSlot?.getBoundingClientRect();
      if ((!r || r.width === 0) && mobileSlot) {
        r = mobileSlot.getBoundingClientRect();
      }
      if (r && r.width > 0) {
        cachedSlotLeft = r.left;
        cachedSlotTop = r.top;
        cachedSlotW = r.width;
        cachedSlotH = r.height;
      }
    };
    window.addEventListener("resize", measureSlotDom);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      measureSlotDom();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove);

    const timer = new THREE.Timer();
    timer.connect(document);
    const SPAN = 44;
    let raf = 0;
    let isDisposed = false;
    let isPaused = false;
    let lastFrameMs = performance.now();
    let smoothProgress = 0;
    let cachedDist = 18;
    let cachedWorldW = 4.2;
    let cachedWorldH = 5.1;
    let cachedVw = window.innerWidth || 1;
    let cachedVh = window.innerHeight || 1;
    const ejectDelay = [0, 0, 0, 0, 0];
    const ejectRaw = [0, 0, 0, 0, 0];
    const ejectState = [0, 0, 0, 0, 0];
    const pose: Pose = {
      camPos: [0, 0, 0],
      lookAt: [0, 0, 0],
      rigPos: [0, 0, 0],
      rigRot: [0, 0, 0],
    };

    const rigWorldPos = new THREE.Vector3();
    const targetWorld = new THREE.Vector3();
    const slotPos = new THREE.Vector3();
    const slotWorld = new THREE.Vector3();
    const outDir = new THREE.Vector3();
    const ctrl1 = new THREE.Vector3();
    const ctrl2 = new THREE.Vector3();
    const bezierWorld = new THREE.Vector3();
    const bezierLocal = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();
    const camForward = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const rigQInv = new THREE.Quaternion();
    const camQ = new THREE.Quaternion();
    const baseQ = new THREE.Quaternion();
    const spinQ = new THREE.Quaternion();
    const faceQ = new THREE.Quaternion();
    const euler = new THREE.Euler();

    // Evaluates a C2-smooth cubic Bézier point in world space without allocations
    const evalCubicBezier = (
      p0: THREE.Vector3,
      p1: THREE.Vector3,
      p2: THREE.Vector3,
      p3: THREE.Vector3,
      u: number,
      out: THREE.Vector3,
    ) => {
      const inv = 1 - u;
      const inv2 = inv * inv;
      const inv3 = inv2 * inv;
      const u2 = u * u;
      const u3 = u2 * u;
      const b1 = 3 * inv2 * u;
      const b2 = 3 * inv * u2;
      out.set(
        inv3 * p0.x + b1 * p1.x + b2 * p2.x + u3 * p3.x,
        inv3 * p0.y + b1 * p1.y + b2 * p2.y + u3 * p3.y,
        inv3 * p0.z + b1 * p1.z + b2 * p2.z + u3 * p3.z,
      );
      return out;
    };

    let lastDesktopK = -1;
    let lastMobileK = -1;
    let lastDesktopChapter = -1;
    let lastMobileChapter = -1;

    const updateCardSlotCache = () => {
      const vh = cachedVh;
      const vw = cachedVw;
      techRig.getWorldPosition(rigWorldPos);
      cachedDist = camera.position.distanceTo(rigWorldPos);
      const ndcX = ((cachedSlotLeft + cachedSlotW / 2) / vw) * 2 - 1;
      const ndcY = -(((cachedSlotTop + cachedSlotH / 2) / vh) * 2 - 1);
      dir.set(ndcX, ndcY, 0.5).unproject(camera).sub(camera.position).normalize();
      targetWorld.copy(camera.position).addScaledVector(dir, cachedDist);
      const worldPerPx =
        (2 * cachedDist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / vh;
      cachedWorldW = cachedSlotW * worldPerPx;
      cachedWorldH = cachedSlotH * worldPerPx;
    };

    const shouldRun = () => !isDisposed && !document.hidden && window.scrollY <= cachedVh * 4.85;

    const wakeLoop = () => {
      if (isPaused && shouldRun()) {
        isPaused = false;
        lastFrameMs = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const onViewportResize = () => {
      cachedVw = window.innerWidth || 1;
      cachedVh = window.innerHeight || 1;
      wakeLoop();
    };
    window.addEventListener("resize", onViewportResize, { passive: true });
    window.addEventListener("scroll", wakeLoop, { passive: true });
    document.addEventListener("visibilitychange", wakeLoop);

    const tick = (timestamp = performance.now()) => {
      if (!shouldRun()) {
        raf = 0;
        isPaused = true;
        return;
      }
      raf = requestAnimationFrame(tick);

      // Frame-rate independent delta time clamped to avoid jumps after tab switches
      const dt = Math.min(0.05, Math.max(0.001, (timestamp - lastFrameMs) / 1000));
      lastFrameMs = timestamp;

      const vh = cachedVh;
      if (!reduced) timer.update(timestamp);
      const t = reduced ? 0 : timer.getElapsed();
      const targetProgress = Math.max(0, Math.min(4, window.scrollY / vh));
      const progressAlpha = 1 - Math.exp(-4.2 * dt);
      smoothProgress += (targetProgress - smoothProgress) * progressAlpha;
      const sp = smoothProgress;

      const activeTarget = Math.round(targetProgress);
      const onChapterSlot =
        activeTarget >= 1 &&
        activeTarget <= 4 &&
        Math.abs(targetProgress - activeTarget) < 0.35;

      // Unhurried, PS2-inspired smooth driver:
      // 1) Brief departure delay so the main cube settles before the cubie detaches
      // 2) Long, even travel duration (both opening & returning)
      // 3) Single gentle damping stage (avoiding stacked S-curves that accelerate mid-flight)
      const DEPARTURE_DELAY = 0.22;
      const OPEN_DURATION = 1.65;
      const CLOSE_DURATION = 1.4;
      const smoothFollow = 1 - Math.exp(-5.6 * dt);
      for (let c = 1; c <= 4; c++) {
        const wantOpen = onChapterSlot && activeTarget === c;
        if (wantOpen) {
          if (ejectRaw[c] <= 0.001 && ejectDelay[c] < DEPARTURE_DELAY) {
            ejectDelay[c] += dt;
          } else {
            ejectRaw[c] = Math.min(1, ejectRaw[c] + dt / OPEN_DURATION);
          }
        } else {
          ejectDelay[c] = 0;
          ejectRaw[c] = Math.max(0, ejectRaw[c] - dt / CLOSE_DURATION);
        }
        ejectState[c] += (ejectRaw[c] - ejectState[c]) * smoothFollow;
        if (wantOpen && ejectRaw[c] >= 1 && ejectState[c] > 0.998) ejectState[c] = 1;
        else if (!wantOpen && ejectRaw[c] <= 0 && ejectState[c] < 0.002) ejectState[c] = 0;
      }

      samplePoseInto(sp, pose);

      const mouseAlpha = 1 - Math.exp(-3.1 * dt);
      mouse.x += (mouse.tx - mouse.x) * mouseAlpha;
      mouse.y += (mouse.ty - mouse.y) * mouseAlpha;

      camera.position.set(
        pose.camPos[0] + mouse.x * 1.4 + Math.sin(t * 0.15) * 0.35,
        pose.camPos[1] - mouse.y * 0.9 + Math.cos(t * 0.18) * 0.22,
        pose.camPos[2] + 9,
      );
      camera.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
      camera.updateMatrixWorld();

      // Responsive cube framing: keep the 3D Rubik cube in open visual space away from chapter text
      const isCompactViewport = cachedVw < 1024;
      const chapterFactor = smootherstep01(0.15, 0.9, sp);
      const rigOffsetX = isCompactViewport ? 1.15 * chapterFactor : 2.15 * chapterFactor;
      const rigOffsetY = isCompactViewport ? 2.85 * chapterFactor : 0.35 * chapterFactor;
      const rigOffsetZ = isCompactViewport ? -3.2 * chapterFactor : -0.6 * chapterFactor;

      techRig.position.set(
        pose.rigPos[0] + rigOffsetX + mouse.x * 0.6,
        pose.rigPos[1] + rigOffsetY - mouse.y * 0.4 + Math.sin(t * 1.1) * 0.15,
        pose.rigPos[2] + rigOffsetZ,
      );
      techRig.rotation.set(
        pose.rigRot[0] + t * 0.15,
        pose.rigRot[1] + t * 0.22,
        pose.rigRot[2],
      );
      techRig.updateMatrixWorld();

      const fract = Math.sin((sp % 1) * Math.PI);
      const expand = 0.88 + fract * 0.36;

      updateCardSlotCache();
      const cardWorldW = cachedWorldW;
      const cardWorldH = cachedWorldH;

      techRig.getWorldQuaternion(rigQInv).invert();
      camera.getWorldQuaternion(camQ);
      faceQ.copy(rigQInv).multiply(camQ);
      camRight.set(1, 0, 0).applyQuaternion(camQ);
      camUp.set(0, 1, 0).applyQuaternion(camQ);
      camForward.set(0, 0, -1).applyQuaternion(camQ);

      let activeE = 0;
      let displayChapter = activeRef.current;
      for (let c = 1; c <= 4; c++) {
        if (ejectState[c] > activeE) {
          activeE = ejectState[c];
          displayChapter = c;
        }
      }

      let trailUpdated = false;

      for (let idx = 0; idx < cubies.length; idx++) {
        const c = cubies[idx];
        slotPos.set(c.gx * expand, c.gy * expand, c.gz * expand);
        euler.set(0, c.gy === 1 ? sp * 1.5 : 0, 0);
        baseQ.setFromEuler(euler);

        const e = c.eject ? ejectState[c.eject] : 0;

        if (e <= 0.001) {
          c.g.position.copy(slotPos);
          c.g.scale.set(1, 1, 1);
          c.g.quaternion.copy(baseQ);
          for (let j = 0; j < c.mats.length; j++) {
            c.mats[j].opacity = c.baseOpacity[j];
          }
          continue;
        }

        // Compute pure world-space Cubic Bézier arc (immune to techRig's continuous rotation)
        slotWorld.copy(slotPos).applyMatrix4(techRig.matrixWorld);
        outDir.subVectors(slotWorld, rigWorldPos);
        if (outDir.lengthSq() < 0.0001) outDir.set(1, 0.5, 1);
        outDir.normalize();

        // P1: graceful radial lift outward from the cube & gently toward the viewer
        ctrl1
          .copy(slotWorld)
          .addScaledVector(outDir, 2.3)
          .addScaledVector(camUp, 1.05)
          .addScaledVector(camForward, -1.5);

        // P2: sweeping orbital approach into the card plane (PS2-style harmonic curve)
        ctrl2
          .copy(targetWorld)
          .addScaledVector(camUp, 0.85)
          .addScaledVector(camRight, -1.75)
          .addScaledVector(camForward, -1.6);

        // Single smooth S-curve per channel (calm, readable gliding speed with zero mid-air whip)
        const fly = smoothstep01(0.0, 0.84, e);
        const unfold = smoothstep01(0.52, 0.92, e);

        evalCubicBezier(slotWorld, ctrl1, ctrl2, targetWorld, fly, bezierWorld);
        bezierLocal.copy(bezierWorld);
        techRig.worldToLocal(bezierLocal);
        c.g.position.copy(bezierLocal);

        // Update luminous orbital trail for the primary active cubie while in flight
        if (c.eject === displayChapter && e > 0.01 && e < 0.96) {
          const trailStrength = Math.sin(fly * Math.PI);
          trailMat.opacity = 0.72 * trailStrength;
          trailPoints.visible = trailStrength > 0.02;
          if (trailPoints.visible) {
            for (let ti = 0; ti < TRAIL_COUNT; ti++) {
              const sampleU = Math.max(0, fly - ti * 0.028);
              evalCubicBezier(slotWorld, ctrl1, ctrl2, targetWorld, sampleU, bezierWorld);
              trailPositions[ti * 3] = bezierWorld.x;
              trailPositions[ti * 3 + 1] = bezierWorld.y;
              trailPositions[ti * 3 + 2] = bezierWorld.z;
            }
            trailPosAttr.needsUpdate = true;
            trailUpdated = true;
          }
        }

        // Single graceful banking glide into flat camera alignment (no chaotic tumbling)
        const rotT = smoothstep01(0.04, 0.86, e);
        const glideBank = Math.sin(rotT * Math.PI);
        euler.set(glideBank * 0.22, glideBank * 0.62, glideBank * -0.14);
        spinQ.setFromEuler(euler);
        c.g.quaternion.copy(baseQ).slerp(faceQ, rotT).multiply(spinQ);

        const sx = THREE.MathUtils.lerp(1, Math.max(1, cardWorldW / 0.78), unfold);
        const sy = THREE.MathUtils.lerp(1, Math.max(1, cardWorldH / 0.78), unfold);
        const sz = THREE.MathUtils.lerp(1, 0.04, unfold);
        c.g.scale.set(sx, sy, sz);

        // Dark core dissolves slightly ahead of the glowing cyan wireframe so the card blooms inside the frame
        const coreFade = 1 - smootherstep01(0.68, 0.9, e);
        const edgeFade = 1 - smootherstep01(0.78, 0.99, e);
        if (c.mats.length >= 2) {
          c.mats[0].opacity = c.baseOpacity[0] * coreFade;
          c.mats[1].opacity = c.baseOpacity[1] * edgeFade;
        }
      }

      if (!trailUpdated && trailPoints.visible) {
        trailPoints.visible = false;
        trailMat.opacity = 0;
      }

      ring1.rotation.z = t * 0.3;
      ring2.rotation.x = -t * 0.2;

      // Seamless HTML card handoff: emerges directly inside the unfolded 3D frame with matched scale & gentle settle
      const k = smootherstep01(0.62, 0.94, activeE);
      const kQuant = k < 0.005 ? 0 : k > 0.995 ? 1 : Math.round(k * 1000) / 1000;

      const desktopEl = cardRef.current;
      if (desktopEl && (kQuant !== lastDesktopK || displayChapter !== lastDesktopChapter)) {
        lastDesktopK = kQuant;
        lastDesktopChapter = displayChapter;
        if (kQuant === 0) {
          desktopEl.style.opacity = "0";
          desktopEl.style.visibility = "hidden";
        } else {
          desktopEl.style.opacity = String(kQuant);
          desktopEl.style.transform = `perspective(1000px) rotateY(${((1 - kQuant) * -6).toFixed(2)}deg) scale(${(0.94 + 0.06 * kQuant).toFixed(4)})`;
          desktopEl.style.visibility = "visible";
          desktopEl.dataset.chapter = String(displayChapter);
        }
      }

      const mobileEl = mobileCardRef.current;
      if (mobileEl && (kQuant !== lastMobileK || displayChapter !== lastMobileChapter)) {
        lastMobileK = kQuant;
        lastMobileChapter = displayChapter;
        if (kQuant === 0) {
          mobileEl.style.opacity = "0";
          mobileEl.style.visibility = "hidden";
        } else {
          mobileEl.style.opacity = String(kQuant);
          mobileEl.style.transform = `perspective(800px) rotateX(${((1 - kQuant) * 6).toFixed(2)}deg) scale(${(0.94 + 0.06 * kQuant).toFixed(4)})`;
          mobileEl.style.visibility = "visible";
          mobileEl.dataset.chapter = String(displayChapter);
        }
      }

      const mistScale = dt * 60;
      for (let i = 0; i < mists.length; i++) {
        const s = mists[i];
        s.position.x += (0.008 + (i % 3) * 0.003) * mistScale;
        if (s.position.x > 22) s.position.x = -22;
      }

      for (let i = 0; i < birds.length; i++) {
        const b = birds[i];
        const p = (b.off + t * b.speed) % SPAN;
        const x = p - SPAN / 2;
        const z = b.z0 + Math.sin(t * 0.45 + b.depthPhase) * 5.5;
        const y = b.baseY + Math.sin(t * 0.7 + b.depthPhase) * b.amp;
        b.g.position.set(x, y, z);
        b.g.rotation.y = -Math.PI / 2 + Math.cos(t * 0.45 + b.depthPhase) * 0.35;
        b.g.rotation.z = Math.sin(t * 0.7 + b.depthPhase) * 0.12;
        const f = Math.sin(t * b.flap + b.depthPhase) * 0.75;
        b.l.rotation.z = f;
        b.r.rotation.z = -f;
      }

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(raf);
      timer.dispose();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", measureSlotDom);
      window.removeEventListener("resize", onViewportResize);
      window.removeEventListener("scroll", wakeLoop);
      document.removeEventListener("visibilitychange", wakeLoop);
      lebaTex.dispose();
      mistTex.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose?.();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const cards = [1, 2, 3, 4].map((ch) => ({
    chapter: ch,
    tag: t(`three_card_${ch}_tag`),
    title: t(`three_card_${ch}_title`),
    subtitle: t(`three_card_${ch}_subtitle`),
    badge: t(`three_card_${ch}_badge`),
    image: CARD_IMAGES[ch]!,
  }));

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden bg-black"
    >
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Light atmospheric scrims so the 3D Serra da Leba scene, birds, and cube stay clearly visible */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/15 to-black/45 lg:hidden" />
      <div className="absolute inset-y-0 left-0 hidden w-[65%] bg-gradient-to-r from-black/45 via-black/20 via-50% to-transparent lg:block" />
      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent" />

      {/* Subtle landmark caption with crisp contrast over terrain */}
      <p
        className="font-mono-code absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-black/65 px-3 py-1 text-[9px] uppercase tracking-[0.25em] text-white/75 sm:bottom-5 sm:text-[10px] sm:tracking-[0.3em]"
      >
        Serra da Leba · Huíla, Angola
      </p>

      {/* Mobile Compact Ejected Card Slot (all 4 layers pre-mounted -> zero image decode on fast scroll) */}
      <div
        ref={mobileSlotRef}
        className="absolute bottom-11 right-4 left-4 z-10 h-[4.75rem] sm:left-auto sm:w-80 lg:hidden"
      >
        <div
          ref={mobileCardRef}
          data-chapter="1"
          className="group relative h-full w-full overflow-hidden rounded-2xl border border-white/15 bg-black/92 will-change-transform"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          {cards.map((card) => (
            <div
              key={card.chapter}
              className={`absolute inset-0 flex items-center gap-3 p-2.5 ${
                card.chapter === 1
                  ? "opacity-0 group-data-[chapter='1']:opacity-100"
                  : card.chapter === 2
                    ? "opacity-0 group-data-[chapter='2']:opacity-100"
                    : card.chapter === 3
                      ? "opacity-0 group-data-[chapter='3']:opacity-100"
                      : "opacity-0 group-data-[chapter='4']:opacity-100"
              }`}
            >
              <img
                src={card.image}
                alt={card.title}
                decoding="async"
                className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover object-[50%_20%]"
                style={{ filter: "grayscale(0.3) contrast(1.06)" }}
              />
              <div className="min-w-0 flex-1">
                <span className="font-mono-code inline-flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-moss">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-moss" />
                  {card.badge}
                </span>
                <p className="font-display truncate text-xs font-semibold text-white sm:text-sm">
                  {card.title}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">{card.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Right-hand card slot (all 4 layers pre-mounted -> zero image decode on fast scroll) */}
      <div className="absolute inset-y-0 right-8 z-10 hidden items-center lg:flex xl:right-16">
        <div ref={cardSlotRef} className="relative h-[22rem] w-72 xl:w-80">
          <div
            ref={cardRef}
            data-chapter="1"
            className="group absolute inset-0 overflow-hidden rounded-2xl border border-white/15 bg-black/92 p-3 will-change-transform"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            <div className="relative h-full w-full overflow-hidden rounded-xl border border-border bg-black">
              {cards.map((card) => (
                <div
                  key={card.chapter}
                  className={`absolute inset-0 ${
                    card.chapter === 1
                      ? "opacity-0 group-data-[chapter='1']:opacity-100"
                      : card.chapter === 2
                        ? "opacity-0 group-data-[chapter='2']:opacity-100"
                        : card.chapter === 3
                          ? "opacity-0 group-data-[chapter='3']:opacity-100"
                          : "opacity-0 group-data-[chapter='4']:opacity-100"
                  }`}
                >
                  <img
                    src={card.image}
                    alt={card.title}
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_22%]"
                    style={{ filter: "grayscale(0.55) contrast(1.08) brightness(0.95)" }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 via-45% to-transparent" />
                  <span className="font-mono-code absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-input bg-black/85 px-2.5 py-1 text-[9px] uppercase tracking-widest text-foreground">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-moss" />
                    {card.badge}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="font-mono-code text-[10px] uppercase tracking-widest text-moss">
                      {card.tag}
                    </p>
                    <p className="font-display mt-0.5 text-sm font-semibold text-foreground">
                      {card.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{card.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
