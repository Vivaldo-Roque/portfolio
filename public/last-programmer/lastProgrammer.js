/*!
 * O Último Programador — Deploy na Sexta-feira 3D (lastProgrammer.js)
 * Zero-dependency 3D Perspective Low-Poly Vertical Runner (3 lanes)
 * + End-of-Run Turn-Based Pokémon-Style Boss Battle!
 * Works via <script src="lastProgrammer.js"> (auto-mounts [data-last-programmer])
 * or dynamic import in React / Vite / Next / Vanilla JS.
 */
(function (root) {
  "use strict";

  var STYLE_ID = "lp-game-styles-v5";
  var INSTANCE_MAP = typeof WeakMap !== "undefined" ? new WeakMap() : null;

  var LANE_X = [-2.25, 0, 2.25];
  var TRACK_HALF_W = 3.55;
  var PLAYER_Z = 2.6;
  var BOSS_TRIGGER_PCT = 90;

  var BOSS_INTENTS = [
    {
      id: "attack",
      label: "⚠ Prepara ATAQUE 404 (-20 HP)",
      damage: 20,
      shielded: false,
      vulnerable: true,
    },
    {
      id: "heavy",
      label: "⚡ A carregar CRASH 500! (-36 HP — USA FIREWALL!)",
      damage: 36,
      shielded: false,
      vulnerable: false,
    },
    {
      id: "shield",
      label: "🛡 Ativou ESCUDO BUGADO! (USA REFACTOR para quebrar!)",
      damage: 14,
      shielded: true,
      vulnerable: false,
    },
    {
      id: "leak",
      label: "🔥 Memory Leak exposto! (VULNERÁVEL A HOTFIX!)",
      damage: 18,
      shielded: false,
      vulnerable: true,
    },
  ];

  var DEFAULT_CAPTIONS = {
    start:
      "←/→ ou Swipe para esquivar · Espaço/Toque para saltar · Chega aos 90% para enfrentar o Boss!",
    chip: "Chip recolhido! +Pontos e +Ataque para a batalha final!",
    bugDown: "PATCH 200 OK · Cyber-Bug abatido em corrida!",
    shieldUp: "Escudo 3D ativo: protege na corrida e na luta final!",
    shieldBreak: "Escudo absorveu o impacto!",
    strikeWarn: "Mira 500 na tua faixa — MUDA DE FAIXA ou SALTA!",
    wave2: "STAGING · 17:52 alcançado! Velocidade aumentou!",
    wave3: "PRODUÇÃO · 17:57 à vista! O Boss BUG-500 aproxima-se!",
    challenge: "90% — BUG-500 SUPREMO apareceu! Escolhe bem os ataques por turnos!",
    correct: "BUG-500 DERROTADO! Rumo aos 100% — DEPLOY 200 OK!",
    wrong: "Foste derrotado pelo BUG-500… Rollback forçado!",
    win: "18:00 · DEPLOY 200 OK! Todos os bugs eliminados — bom fim de semana!",
    lose: "HTTP 500 · Rollback forçado… Tenta novamente!",
  };

  /* -------------------------------------------------------------------------- */
  /*  SCOPED CSS INJECTION (HUD + POKÉMON-STYLE BATTLE ARENA)                   */
  /* -------------------------------------------------------------------------- */
  function injectStyles() {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".lp-ui-root{position:absolute;overflow:hidden;pointer-events:none;font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#f8fafc;user-select:none;-webkit-user-select:none;z-index:5;box-sizing:border-box;}",
      ".lp-ui-root *,.lp-ui-root *::before,.lp-ui-root *::after{box-sizing:border-box;}",
      ".lp-hud{position:absolute;inset:0;padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none;}",
      ".lp-hud-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;}",
      ".lp-hud-group{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}",
      ".lp-pill{background:rgba(7,10,18,0.84);border:1px solid rgba(148,163,184,0.26);border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;letter-spacing:0.06em;display:inline-flex;align-items:center;gap:5px;backdrop-filter:blur(6px);text-shadow:0 1px 2px rgba(0,0,0,0.8);}",
      ".lp-pill-hearts{color:#f87171;border-color:rgba(248,113,113,0.35);}",
      ".lp-pill-wave{color:#38bdf8;border-color:rgba(56,189,248,0.35);}",
      ".lp-pill-drones{color:#fca5a5;}",
      ".lp-pill-shield{color:#67e8f9;border-color:rgba(103,232,249,0.55);background:rgba(8,51,68,0.78);}",
      ".lp-pill-combo{color:#facc15;border-color:rgba(250,204,21,0.5);background:rgba(66,32,6,0.78);}",
      ".lp-pill-score{color:#ffffff;font-size:12px;}",
      ".lp-hud-bottom{display:flex;flex-direction:column;gap:6px;align-items:stretch;}",
      ".lp-control-row{display:flex;align-items:center;gap:10px;background:rgba(7,10,18,0.84);border:1px solid rgba(56,189,248,0.35);border-radius:10px;padding:6px 10px;backdrop-filter:blur(6px);}",
      ".lp-control-label{font-size:10px;font-weight:800;letter-spacing:0.14em;color:#38bdf8;white-space:nowrap;}",
      ".lp-control-track{position:relative;flex:1;height:9px;background:rgba(15,23,42,0.95);border-radius:999px;overflow:hidden;border:1px solid rgba(148,163,184,0.2);}",
      ".lp-control-fill{height:100%;width:0%;background:linear-gradient(90deg,#0284c7,#38bdf8,#4ade80);border-radius:999px;transition:width 0.08s linear;}",
      ".lp-control-pct{font-size:10px;font-weight:700;color:#e2e8f0;min-width:34px;text-align:right;}",
      ".lp-caption{align-self:center;background:rgba(5,8,15,0.82);border:1px solid rgba(255,255,255,0.14);border-radius:8px;padding:4px 10px;font-size:11px;color:#e2e8f0;text-align:center;max-width:94%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".lp-modal-backdrop{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;background:rgba(3,6,14,0.78);backdrop-filter:blur(5px);pointer-events:auto;}",
      ".lp-card{width:min(100%,520px);max-height:96%;overflow-y:auto;background:linear-gradient(180deg,rgba(12,18,32,0.98),rgba(6,9,18,0.99));border:1px solid rgba(56,189,248,0.45);border-radius:16px;padding:14px 16px;box-shadow:0 18px 50px rgba(0,0,0,0.8),0 0 28px rgba(56,189,248,0.18);display:flex;flex-direction:column;gap:9px;}",
      ".lp-card-header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}",
      ".lp-badge{font-size:10px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;padding:4px 9px;border-radius:999px;background:rgba(56,189,248,0.16);color:#38bdf8;border:1px solid rgba(56,189,248,0.4);}",
      ".lp-badge-boss{background:rgba(239,68,68,0.18);color:#f87171;border-color:rgba(248,113,113,0.45);}",
      ".lp-title{margin:0;font-size:clamp(17px,3vw,22px);font-weight:800;line-height:1.2;color:#ffffff;letter-spacing:-0.01em;}",
      ".lp-subtitle{margin:0;font-size:clamp(12px,2vw,13.5px);line-height:1.45;color:#cbd5e1;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}",
      ".lp-cta-btn{pointer-events:auto;cursor:pointer;padding:11px 18px;border-radius:999px;border:none;background:linear-gradient(90deg,#38bdf8,#22c55e);color:#030712;font-family:inherit;font-size:12.5px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;transition:transform 0.12s,filter 0.15s;align-self:flex-start;}",
      ".lp-cta-btn:hover{filter:brightness(1.08);transform:translateY(-1px);}",
      ".lp-stats-row{display:flex;flex-wrap:wrap;gap:8px;}",
      /* Pokémon-style Battle UI */
      ".lp-pk-arena{position:relative;width:100%;height:152px;border-radius:12px;border:1px solid rgba(56,189,248,0.3);background:radial-gradient(circle at 74% 32%,rgba(220,38,38,0.22),transparent 45%),radial-gradient(circle at 24% 78%,rgba(56,189,248,0.2),transparent 48%),linear-gradient(180deg,#080d1a,#0d1526);overflow:hidden;}",
      ".lp-pk-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}",
      ".lp-pk-box{position:absolute;background:rgba(5,9,18,0.88);border:1px solid rgba(148,163,184,0.35);border-radius:10px;padding:6px 9px;width:47%;backdrop-filter:blur(4px);}",
      ".lp-pk-enemy{top:8px;left:8px;border-color:rgba(248,113,113,0.45);}",
      ".lp-pk-player{bottom:8px;right:8px;border-color:rgba(56,189,248,0.45);}",
      ".lp-pk-row{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10.5px;font-weight:800;letter-spacing:0.04em;}",
      ".lp-pk-hp-track{width:100%;height:7px;background:#0f172a;border-radius:999px;overflow:hidden;margin-top:4px;border:1px solid rgba(255,255,255,0.12);}",
      ".lp-pk-hp-fill{height:100%;width:100%;background:#4ade80;transition:width 0.35s ease,background 0.25s;}",
      ".lp-pk-meta{margin-top:3px;font-size:9.5px;color:#cbd5e1;display:flex;justify-content:space-between;gap:4px;}",
      ".lp-pk-intent{font-size:11px;font-weight:700;color:#fde047;background:rgba(113,63,18,0.34);border:1px solid rgba(250,204,21,0.38);border-radius:8px;padding:5px 9px;text-align:center;}",
      ".lp-pk-log{min-height:36px;background:rgba(4,8,16,0.92);border:1px solid rgba(148,163,184,0.28);border-radius:10px;padding:7px 10px;font-size:12px;line-height:1.35;color:#f8fafc;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}",
      ".lp-pk-moves{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;}",
      ".lp-pk-move-btn{pointer-events:auto;cursor:pointer;padding:8px 10px;border-radius:10px;border:1px solid rgba(148,163,184,0.34);background:rgba(20,29,48,0.94);color:#f8fafc;text-align:left;display:flex;flex-direction:column;gap:2px;transition:transform 0.1s,border-color 0.15s,background 0.15s;}",
      ".lp-pk-move-btn:hover:not(:disabled){border-color:#38bdf8;background:rgba(30,45,74,0.98);transform:translateY(-1px);}",
      ".lp-pk-move-btn:active:not(:disabled){transform:scale(0.98);}",
      ".lp-pk-move-btn:disabled{opacity:0.4;cursor:not-allowed;}",
      ".lp-pk-move-top{display:flex;align-items:center;justify-content:space-between;gap:4px;font-family:'JetBrains Mono',monospace;font-size:11.5px;font-weight:800;}",
      ".lp-pk-move-sub{font-family:system-ui,-apple-system,sans-serif;font-size:10.5px;color:#94a3b8;}",
      "@media (max-width:520px){.lp-hud{padding:8px;}.lp-pill{font-size:10px;padding:3px 7px;}.lp-card{padding:10px 11px;gap:7px;}.lp-pk-arena{height:132px;}.lp-pk-box{width:54%;padding:5px 7px;}.lp-pk-move-btn{padding:7px 8px;}}",
    ].join("\n");
    document.head.appendChild(style);
  }

  /* -------------------------------------------------------------------------- */
  /*  MATH, GEOMETRY & SYNTH AUDIO HELPERS                                      */
  /* -------------------------------------------------------------------------- */
  function poly(ctx, pts, fill, stroke, lineWidth) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1;
      ctx.stroke();
    }
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function createSynth() {
    var ctx = null;
    var muted = false;
    function ensure() {
      if (muted || typeof window === "undefined") return null;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        try {
          ctx = new AC();
        } catch (_e) {
          ctx = null;
        }
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }
    function tone(freq, dur, type, vol, slideTo) {
      var ac = ensure();
      if (!ac) return;
      try {
        var now = ac.currentTime;
        var osc = ac.createOscillator();
        var gain = ac.createGain();
        osc.type = type || "triangle";
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
        }
        gain.gain.setValueAtTime(vol || 0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + dur);
      } catch (_e) {
        /* ignore audio restriction */
      }
    }
    return {
      setMuted: function (m) {
        muted = !!m;
      },
      lane: function () {
        tone(260, 0.07, "sine", 0.035, 390);
      },
      jump: function (doubleJump) {
        tone(doubleJump ? 420 : 300, 0.13, "triangle", 0.05, doubleJump ? 680 : 510);
      },
      chip: function () {
        tone(660, 0.09, "sine", 0.05, 980);
      },
      hitEnemy: function (superEff) {
        tone(superEff ? 560 : 410, 0.14, "square", 0.05, superEff ? 880 : 280);
      },
      heal: function () {
        tone(440, 0.12, "sine", 0.05, 660);
        setTimeout(function () {
          tone(660, 0.15, "sine", 0.05, 880);
        }, 90);
      },
      shieldUp: function () {
        tone(440, 0.18, "sine", 0.055, 880);
      },
      shieldHit: function () {
        tone(320, 0.2, "sawtooth", 0.05, 160);
      },
      damage: function () {
        tone(160, 0.26, "sawtooth", 0.07, 55);
      },
      warn: function () {
        tone(740, 0.08, "square", 0.03, 620);
      },
      laser: function () {
        tone(240, 0.18, "sawtooth", 0.05, 70);
      },
      correct: function () {
        tone(523, 0.11, "triangle", 0.06, 784);
        setTimeout(function () {
          tone(784, 0.18, "triangle", 0.06, 1046);
        }, 90);
      },
      wrong: function () {
        tone(210, 0.25, "sawtooth", 0.06, 95);
      },
      win: function () {
        tone(523, 0.12, "triangle", 0.06, 659);
        setTimeout(function () {
          tone(659, 0.12, "triangle", 0.06, 784);
        }, 110);
        setTimeout(function () {
          tone(784, 0.28, "triangle", 0.07, 1046);
        }, 220);
      },
      close: function () {
        if (ctx && ctx.close) {
          ctx.close().catch(function () {});
          ctx = null;
        }
      },
    };
  }

  /* -------------------------------------------------------------------------- */
  /*  MAIN 3D ENGINE MOUNT                                                      */
  /* -------------------------------------------------------------------------- */
  function mount(canvas, userOptions) {
    if (!canvas || typeof canvas.getContext !== "function") {
      throw new Error("LastProgrammer.mount requires a valid <canvas> element.");
    }

    if (INSTANCE_MAP && INSTANCE_MAP.has(canvas)) {
      INSTANCE_MAP.get(canvas).destroy();
    } else if (canvas._lastProgrammer) {
      canvas._lastProgrammer.destroy();
    }

    var opts = Object.assign({}, userOptions || {});
    var gameCfg = Object.assign({}, opts.game || {});

    var baseSpeed = clamp(Number(opts.speed || gameCfg.speed || 1) || 1, 0.4, 3);
    var totalWaves = Math.max(1, Math.round(Number(opts.waves || gameCfg.waves || 3) || 3));
    var maxLives = Math.max(1, Math.round(Number(opts.lives || gameCfg.lives || 3) || 3));
    var baseDrones = Math.max(2, Math.round(Number(opts.drones || gameCfg.drones || 5) || 5));
    var autoJump = Boolean(opts.autoJump != null ? opts.autoJump : gameCfg.autoJump);
    var uiMode = opts.ui === "none" ? "none" : "default";
    var showCaptions = opts.captions !== false;
    var captions = Object.assign(
      {},
      DEFAULT_CAPTIONS,
      typeof opts.captions === "object" && opts.captions ? opts.captions : {},
    );
    var onEvent = typeof opts.onEvent === "function" ? opts.onEvent : null;

    var ctx = canvas.getContext("2d");
    var synth = createSynth();
    synth.setMuted(Boolean(opts.muted));

    var motionQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    var reducedMotion = Boolean(motionQuery && motionQuery.matches);
    function onMotionChange(e) {
      reducedMotion = Boolean(e.matches);
    }
    if (motionQuery) {
      if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);
      else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);
    }

    var LOGICAL_H = 450;
    var LOGICAL_W = 800;
    var HORIZON_Y = 148;
    var dpr = 1;

    var cam = { x: 0, y: 3.4, z: -5.4, fov: 495 };

    function project(wx, wy, wz) {
      var dz = wz - cam.z;
      if (dz < 0.35) return null;
      var s = cam.fov / dz;
      return {
        x: LOGICAL_W * 0.5 + (wx - cam.x) * s,
        y: HORIZON_Y + (cam.y - wy) * s,
        s: s,
        z: wz,
      };
    }

    /* ---------------------------------------------------------------------- */
    /*  GAME STATE                                                            */
    /* ---------------------------------------------------------------------- */
    var state = "start"; // 'start' | 'running' | 'battle' | 'win' | 'lose'
    var manualPaused = false;
    var offscreenPaused = false;
    var hiddenPaused = false;
    var destroyed = false;

    var score = 0;
    var lives = maxLives;
    var wave = 1;
    var totalFiniteBugs = baseDrones + 3;
    var dronesLeft = totalFiniteBugs;
    var combo = 1;
    var hasShield = false;
    var chipsCollected = 0;
    var chipsTowardBug = 0;
    var progress = 0; // 0% -> 90% triggers Pokémon Boss Battle -> 100% Win!
    var bossDefeated = false;
    var trackOffset = 0;
    var runCycle = 0;
    var globalTime = 0;

    var shakeTimer = 0;
    var glitchTimer = 0;
    var damageFlash = 0;
    var invulnTimer = 0;
    var waveBannerTimer = 0;
    var waveBannerText = "";
    var droneGreenTimer = 0;
    var droneApproach = 0;

    var player = {
      lane: 1,
      x: 0,
      y: 0,
      vy: 0,
      roll: 0,
      jumpsUsed: 0,
      coyote: 0,
    };

    var sideBuildings = [];
    var codeColumns = [];
    var obstacles = [];
    var items = [];
    var particles = [];
    var pulseBeams = [];
    var popups = [];
    var drones = [];
    var groundStrike = null;

    var nextObstacleIn = 0.85;
    var nextItemIn = 0.95;
    var nextStrikeIn = 4.6;
    var activeBattle = null;
    var currentCaption = captions.start;
    var captionTimer = 6;

    function getStageInfo() {
      if (progress < 38) return { env: "DEV", clock: "17:45", idx: 1 };
      if (progress < 74) return { env: "STAGING", clock: "17:52", idx: 2 };
      if (progress < 100) return { env: "PROD", clock: "17:58", idx: 3 };
      return { env: "PROD 200 OK", clock: "18:00", idx: 3 };
    }

    /* ---------------------------------------------------------------------- */
    /*  3D SCENERY & FINITE CYBER-BUG SWARM                                   */
    /* ---------------------------------------------------------------------- */
    function initScenery() {
      sideBuildings = [];
      codeColumns = [];

      for (var z = 4; z <= 68; z += 5.5) {
        sideBuildings.push(makeSideBuilding(-1, z + rand(-1, 1)));
        sideBuildings.push(makeSideBuilding(1, z + rand(-1, 1)));
      }

      var cols = Math.floor(LOGICAL_W / 32);
      for (var i = 0; i < cols; i++) {
        codeColumns.push({
          x: i * 32 + rand(2, 20),
          y: rand(-140, HORIZON_Y),
          speed: rand(26, 68),
          len: Math.floor(rand(3, 7)),
          seed: Math.floor(rand(0, 999)),
        });
      }
    }

    function makeSideBuilding(side, z) {
      var w = rand(2.2, 4.2);
      var h = rand(5.5, 14.5);
      var d = rand(2.6, 4.4);
      var x = side * (TRACK_HALF_W + 1.2 + w * 0.5 + rand(0.2, 1.8));
      return {
        side: side,
        x: x,
        z: z,
        w: w,
        h: h,
        d: d,
        antenna: Math.random() < 0.55 ? rand(1.2, 2.8) : 0,
        blinkPhase: rand(0, Math.PI * 2),
        winTint:
          Math.random() < 0.55
            ? "rgba(250,204,21,0.55)"
            : Math.random() < 0.85
              ? "rgba(56,189,248,0.52)"
              : "rgba(248,113,113,0.55)",
      };
    }

    function spawnFiniteBugSwarm(count) {
      drones = [];
      for (var i = 0; i < count; i++) {
        var side = i % 2 === 0 ? -1 : 1;
        var tier = Math.floor(i / 2);
        drones.push({
          id: i,
          slotX: side * (1.15 + (tier % 3) * 0.44),
          slotY: 1.48 + (i % 3) * 0.36,
          slotZ: 0.8 - (tier % 3) * 0.42,
          x: side * 3.8,
          y: 2.8,
          z: -1.4,
          phase: rand(0, Math.PI * 2),
          alive: true,
          retreating: false,
        });
      }
    }

    function destroyOneBugMidRun() {
      for (var i = drones.length - 1; i >= 0; i--) {
        if (drones[i].alive) {
          var b = drones[i];
          b.alive = false;
          dronesLeft = Math.max(1, dronesLeft - 1);
          pulseBeams.push({
            x1: player.x,
            y1: player.y + 1.2,
            z1: PLAYER_Z,
            x2: b.x,
            y2: b.y,
            z2: b.z,
            life: 0.28,
          });
          spawnExplosion3D(b.x, b.y, b.z, "#4ade80", "#38bdf8", "#facc15");
          var sp = project(b.x, b.y + 0.35, b.z);
          addPopup(sp ? sp.x : LOGICAL_W * 0.5, sp ? sp.y : 210, "BUG ABATIDO! +150", "#4ade80");
          score += 150 * combo;
          combo = Math.min(3, combo + 1);
          synth.correct();
          setCaption(captions.bugDown, 2.8);
          return;
        }
      }
    }

    /* ---------------------------------------------------------------------- */
    /*  DOM UI OVERLAY (100% textContent)                                     */
    /* ---------------------------------------------------------------------- */
    var uiRoot = null;
    var hudHeartsEl = null;
    var hudWaveEl = null;
    var hudDronesEl = null;
    var hudShieldEl = null;
    var hudComboEl = null;
    var hudScoreEl = null;
    var controlFillEl = null;
    var controlPctEl = null;
    var captionEl = null;
    var modalBackdropEl = null;
    var parentRestoredPosition = false;
    var hostParent = canvas.parentElement;

    function buildUI() {
      if (uiMode === "none" || typeof document === "undefined" || !hostParent) return;
      injectStyles();

      var computedPos = window.getComputedStyle(hostParent).position;
      if (computedPos === "static") {
        hostParent.style.position = "relative";
        parentRestoredPosition = true;
      }

      uiRoot = document.createElement("div");
      uiRoot.className = "lp-ui-root";
      uiRoot.setAttribute("role", "region");
      uiRoot.setAttribute("aria-label", "Deploy na Sexta-feira 3D HUD");

      var hud = document.createElement("div");
      hud.className = "lp-hud";

      var top = document.createElement("div");
      top.className = "lp-hud-top";

      var leftGroup = document.createElement("div");
      leftGroup.className = "lp-hud-group";

      hudHeartsEl = document.createElement("span");
      hudHeartsEl.className = "lp-pill lp-pill-hearts";

      hudWaveEl = document.createElement("span");
      hudWaveEl.className = "lp-pill lp-pill-wave";

      hudDronesEl = document.createElement("span");
      hudDronesEl.className = "lp-pill lp-pill-drones";

      hudShieldEl = document.createElement("span");
      hudShieldEl.className = "lp-pill lp-pill-shield";
      hudShieldEl.style.display = "none";

      hudComboEl = document.createElement("span");
      hudComboEl.className = "lp-pill lp-pill-combo";
      hudComboEl.style.display = "none";

      leftGroup.appendChild(hudHeartsEl);
      leftGroup.appendChild(hudWaveEl);
      leftGroup.appendChild(hudDronesEl);
      leftGroup.appendChild(hudShieldEl);
      leftGroup.appendChild(hudComboEl);

      hudScoreEl = document.createElement("span");
      hudScoreEl.className = "lp-pill lp-pill-score";

      top.appendChild(leftGroup);
      top.appendChild(hudScoreEl);

      var bottom = document.createElement("div");
      bottom.className = "lp-hud-bottom";

      captionEl = document.createElement("div");
      captionEl.className = "lp-caption";
      if (!showCaptions) captionEl.style.display = "none";

      var ctrlRow = document.createElement("div");
      ctrlRow.className = "lp-control-row";

      var ctrlLabel = document.createElement("span");
      ctrlLabel.className = "lp-control-label";
      ctrlLabel.textContent = "DEPLOY";

      var ctrlTrack = document.createElement("div");
      ctrlTrack.className = "lp-control-track";
      controlFillEl = document.createElement("div");
      controlFillEl.className = "lp-control-fill";
      ctrlTrack.appendChild(controlFillEl);

      controlPctEl = document.createElement("span");
      controlPctEl.className = "lp-control-pct";
      controlPctEl.textContent = "0%";

      ctrlRow.appendChild(ctrlLabel);
      ctrlRow.appendChild(ctrlTrack);
      ctrlRow.appendChild(controlPctEl);

      bottom.appendChild(captionEl);
      bottom.appendChild(ctrlRow);

      hud.appendChild(top);
      hud.appendChild(bottom);

      modalBackdropEl = document.createElement("div");
      modalBackdropEl.className = "lp-modal-backdrop";
      modalBackdropEl.style.display = "none";
      modalBackdropEl.addEventListener("pointerdown", function (e) {
        e.stopPropagation();
      });

      uiRoot.appendChild(hud);
      uiRoot.appendChild(modalBackdropEl);
      hostParent.appendChild(uiRoot);

      syncUIBounds();
      syncHUD();
      renderScreenModal("start");
    }

    function syncUIBounds() {
      if (!uiRoot) return;
      uiRoot.style.left = canvas.offsetLeft + "px";
      uiRoot.style.top = canvas.offsetTop + "px";
      uiRoot.style.width = canvas.clientWidth + "px";
      uiRoot.style.height = canvas.clientHeight + "px";
    }

    function setCaption(text, dur) {
      currentCaption = String(text || "");
      captionTimer = dur || 4.2;
      if (captionEl && showCaptions) {
        captionEl.textContent = currentCaption;
        captionEl.style.opacity = "1";
      }
    }

    function syncHUD() {
      if (!uiRoot) return;
      var hearts = "";
      for (var i = 0; i < maxLives; i++) {
        hearts += i < lives ? "♥" : "♡";
        if (i < maxLives - 1) hearts += " ";
      }
      var stg = getStageInfo();
      hudHeartsEl.textContent = hearts;
      hudWaveEl.textContent = stg.env + " · " + stg.clock;
      hudDronesEl.textContent = "BUGS: " + dronesLeft;
      hudScoreEl.textContent = String(Math.floor(score)).padStart(5, "0") + " PTS";

      if (hasShield) {
        hudShieldEl.style.display = "inline-flex";
        hudShieldEl.textContent = "◆ ESCUDO";
      } else {
        hudShieldEl.style.display = "none";
      }

      if (combo > 1) {
        hudComboEl.style.display = "inline-flex";
        hudComboEl.textContent = "COMBO ×" + combo;
      } else {
        hudComboEl.style.display = "none";
      }

      var pct = Math.round(clamp(progress, 0, 100));
      controlFillEl.style.width = pct + "%";
      controlPctEl.textContent = pct + "%";

      if (captionEl && showCaptions) {
        captionEl.textContent = currentCaption;
        captionEl.style.opacity = captionTimer > 0 ? "1" : "0.55";
      }
    }

    function clearNode(node) {
      while (node && node.firstChild) {
        node.removeChild(node.firstChild);
      }
    }

    function renderScreenModal(kind) {
      if (!modalBackdropEl) return;
      clearNode(modalBackdropEl);

      if (!kind) {
        modalBackdropEl.style.display = "none";
        return;
      }

      modalBackdropEl.style.display = "flex";
      var card = document.createElement("div");
      card.className = "lp-card";

      var badge = document.createElement("span");
      badge.className = "lp-badge";

      var title = document.createElement("h2");
      title.className = "lp-title";

      var desc = document.createElement("p");
      desc.className = "lp-subtitle";

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lp-cta-btn";

      if (kind === "start") {
        badge.textContent = "SEXTA 17:45 // CORRIDA 3D + BOSS FINAL";
        title.textContent = String(gameCfg.title || "Deploy na Sexta-feira 3D");
        desc.textContent = String(
          gameCfg.subtitle ||
            "Esquiva dos obstáculos e inimigos nas 3 faixas (←/→, A/D ou Swipe; Espaço ou Toque para saltar) e apanha Chips. Nos 90% finais, enfrenta o BUG-500 SUPREMO numa batalha por turnos estilo Pokémon!",
        );
        btn.textContent = "Iniciar Corrida 3D";
        btn.addEventListener("click", function () {
          startGame();
        });
      } else if (kind === "win") {
        badge.textContent = "18:00 // HTTP 200 OK · BOM FIM DE SEMANA!";
        title.textContent = String(gameCfg.winTitle || "BUG-500 Derrotado! Deploy 200 OK!");
        desc.textContent =
          "Venceste a batalha final por turnos e publicaste em Produção antes das 18:00! Já podes fechar o laptop.";
        btn.textContent = "Jogar Novamente";
        btn.addEventListener("click", function () {
          restart();
        });
      } else if (kind === "lose") {
        var stg = getStageInfo();
        badge.textContent = "HTTP 500 // ROLLBACK FORÇADO";
        title.textContent = String(gameCfg.loseTitle || "Deploy Interrompido!");
        desc.textContent =
          "Foste travado aos " +
          Math.round(progress) +
          "% (" +
          stg.env +
          " · " +
          stg.clock +
          "). Tenta outra vez para derrotar o BUG-500!";
        btn.textContent = "Tentar Novamente";
        btn.addEventListener("click", function () {
          restart();
        });
      }

      var header = document.createElement("div");
      header.className = "lp-card-header";
      header.appendChild(badge);
      card.appendChild(header);
      card.appendChild(title);
      card.appendChild(desc);

      if (kind === "win" || kind === "lose") {
        var stats = document.createElement("div");
        stats.className = "lp-stats-row";

        var s1 = document.createElement("span");
        s1.className = "lp-pill lp-pill-score";
        s1.textContent = "PONTOS: " + Math.floor(score);

        var s2 = document.createElement("span");
        s2.className = "lp-pill lp-pill-wave";
        s2.textContent = "ROTA: " + Math.round(progress) + "%";

        stats.appendChild(s1);
        stats.appendChild(s2);
        card.appendChild(stats);
      }

      card.appendChild(btn);
      modalBackdropEl.appendChild(card);
    }

    /* ---------------------------------------------------------------------- */
    /*  END-OF-RUN POKÉMON-STYLE TURN-BASED BOSS BATTLE (90% MARK)            */
    /* ---------------------------------------------------------------------- */
    function openBossBattle() {
      state = "battle";
      groundStrike = null;
      obstacles = [];

      var bossMaxHp = baseSpeed > 1.12 ? 150 : baseSpeed < 0.9 ? 100 : 125;
      var playerMaxHp = 90 + lives * 15;
      var atkBonus = Math.min(12, chipsCollected * 2);

      activeBattle = {
        turn: 1,
        busy: false,
        bossName: "BUG-500 SUPREMO",
        bossHp: bossMaxHp,
        bossMaxHp: bossMaxHp,
        playerHp: playerMaxHp,
        playerMaxHp: playerMaxHp,
        atkBonus: atkBonus,
        shieldReady: hasShield,
        bossShake: 0,
        playerShake: 0,
        intentIdx: 0,
        intent: BOSS_INTENTS[0],
        pp: { refactor: 3, firewall: 3, heal: 2 },
        log: "BUG-500 SUPREMO bloqueou o Portão de Produção! Escolhe o ataque certo para zerar o HP dele!",
      };

      setCaption(captions.challenge, 8);
      emit("challenge", {
        challenge: {
          type: "pokemon-battle",
          category: "BOSS FINAL",
          bossHp: bossMaxHp,
          playerHp: playerMaxHp,
          timeLimit: 0,
        },
      });

      if (uiMode !== "none") {
        renderBossBattleModal(activeBattle);
      }
    }

    function pickNextIntent(btl) {
      // Predictable tactical cycle with slight variation so strategy matters!
      var seq = [1, 2, 3, 0, 1, 2];
      var idx = seq[(btl.turn - 1) % seq.length];
      btl.intentIdx = idx;
      btl.intent = BOSS_INTENTS[idx];
    }

    function renderBossBattleModal(btl) {
      if (!modalBackdropEl) return;
      clearNode(modalBackdropEl);
      modalBackdropEl.style.display = "flex";

      var card = document.createElement("div");
      card.className = "lp-card";

      var header = document.createElement("div");
      header.className = "lp-card-header";

      var badge = document.createElement("span");
      badge.className = "lp-badge lp-badge-boss";
      badge.textContent = "PROD 17:58 // BATALHA FINAL POR TURNOS";

      var turnPill = document.createElement("span");
      turnPill.className = "lp-badge";
      turnPill.textContent = "TURNO 1";

      header.appendChild(badge);
      header.appendChild(turnPill);

      // Pokémon Arena Canvas + Dual HP Panels
      var arena = document.createElement("div");
      arena.className = "lp-pk-arena";

      var pkCanvas = document.createElement("canvas");
      pkCanvas.className = "lp-pk-canvas";
      pkCanvas.width = 480;
      pkCanvas.height = 152;
      arena.appendChild(pkCanvas);

      // Enemy HP Box (top-left, Pokémon style)
      var enemyBox = document.createElement("div");
      enemyBox.className = "lp-pk-box lp-pk-enemy";
      var enemyRow = document.createElement("div");
      enemyRow.className = "lp-pk-row";
      var enemyNameEl = document.createElement("span");
      enemyNameEl.textContent = btl.bossName;
      var enemyLvEl = document.createElement("span");
      enemyLvEl.style.color = "#f87171";
      enemyLvEl.textContent = "LV.99";
      enemyRow.appendChild(enemyNameEl);
      enemyRow.appendChild(enemyLvEl);

      var enemyTrack = document.createElement("div");
      enemyTrack.className = "lp-pk-hp-track";
      var enemyFill = document.createElement("div");
      enemyFill.className = "lp-pk-hp-fill";
      enemyTrack.appendChild(enemyFill);

      var enemyMeta = document.createElement("div");
      enemyMeta.className = "lp-pk-meta";
      var enemyHpText = document.createElement("span");
      var enemyStatusText = document.createElement("span");
      enemyMeta.appendChild(enemyHpText);
      enemyMeta.appendChild(enemyStatusText);

      enemyBox.appendChild(enemyRow);
      enemyBox.appendChild(enemyTrack);
      enemyBox.appendChild(enemyMeta);

      // Player HP Box (bottom-right, Pokémon style)
      var playerBox = document.createElement("div");
      playerBox.className = "lp-pk-box lp-pk-player";
      var playerRow = document.createElement("div");
      playerRow.className = "lp-pk-row";
      var playerNameEl = document.createElement("span");
      playerNameEl.textContent = "DEV 42 · VIVALDO";
      var playerLvEl = document.createElement("span");
      playerLvEl.style.color = "#38bdf8";
      playerLvEl.textContent = "ATQ +" + btl.atkBonus;
      playerRow.appendChild(playerNameEl);
      playerRow.appendChild(playerLvEl);

      var playerTrack = document.createElement("div");
      playerTrack.className = "lp-pk-hp-track";
      var playerFill = document.createElement("div");
      playerFill.className = "lp-pk-hp-fill";
      playerTrack.appendChild(playerFill);

      var playerMeta = document.createElement("div");
      playerMeta.className = "lp-pk-meta";
      var playerHpText = document.createElement("span");
      var playerStatusText = document.createElement("span");
      playerMeta.appendChild(playerHpText);
      playerMeta.appendChild(playerStatusText);

      playerBox.appendChild(playerRow);
      playerBox.appendChild(playerTrack);
      playerBox.appendChild(playerMeta);

      arena.appendChild(enemyBox);
      arena.appendChild(playerBox);

      // Boss Telegraphed Intent Bar
      var intentEl = document.createElement("div");
      intentEl.className = "lp-pk-intent";

      // Retro Pokémon Dialogue Log
      var logEl = document.createElement("div");
      logEl.className = "lp-pk-log";

      // 4 Tactical Move Buttons (2x2 Grid)
      var movesGrid = document.createElement("div");
      movesGrid.className = "lp-pk-moves";

      var moveDefs = [
        {
          id: "hotfix",
          title: "⚡ HOTFIX",
          sub: "Rápido · Crítico se Vulnerável",
          ppKey: null,
        },
        {
          id: "refactor",
          title: "🔥 REFACTOR",
          sub: "Dano alto · Quebra Escudo",
          ppKey: "refactor",
        },
        {
          id: "firewall",
          title: "🛡 FIREWALL",
          sub: "Bloqueia 80% + Contra-ataque",
          ppKey: "firewall",
        },
        {
          id: "heal",
          title: "☕ CAFÉ / ROLLBACK",
          sub: "Recupera +40 HP",
          ppKey: "heal",
        },
      ];

      var moveButtons = [];
      moveDefs.forEach(function (mv) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lp-pk-move-btn";

        var topLine = document.createElement("div");
        topLine.className = "lp-pk-move-top";
        var nameSpan = document.createElement("span");
        nameSpan.textContent = mv.title;
        var ppSpan = document.createElement("span");
        ppSpan.style.color = "#38bdf8";
        topLine.appendChild(nameSpan);
        topLine.appendChild(ppSpan);

        var subLine = document.createElement("div");
        subLine.className = "lp-pk-move-sub";
        subLine.textContent = mv.sub;

        btn.appendChild(topLine);
        btn.appendChild(subLine);

        btn.addEventListener("click", function () {
          if (btl.busy || state !== "battle") return;
          executeTurn(mv.id);
        });

        moveButtons.push({ btn: btn, ppSpan: ppSpan, def: mv });
        movesGrid.appendChild(btn);
      });

      card.appendChild(header);
      card.appendChild(arena);
      card.appendChild(intentEl);
      card.appendChild(logEl);
      card.appendChild(movesGrid);
      modalBackdropEl.appendChild(card);

      var pctx = pkCanvas.getContext("2d");

      function hpColor(ratio) {
        return ratio > 0.5 ? "#4ade80" : ratio > 0.25 ? "#facc15" : "#ef4444";
      }

      function drawArenaSprites() {
        pctx.clearRect(0, 0, 480, 152);

        // Enemy platform (top-right)
        pctx.fillStyle = "rgba(239,68,68,0.18)";
        pctx.beginPath();
        pctx.ellipse(362, 108, 66, 15, 0, 0, Math.PI * 2);
        pctx.fill();

        // Player platform (bottom-left)
        pctx.fillStyle = "rgba(56,189,248,0.18)";
        pctx.beginPath();
        pctx.ellipse(116, 134, 62, 14, 0, 0, Math.PI * 2);
        pctx.fill();

        // Draw Boss BUG-500 SUPREMO (low-poly giant crimson cyber-beetle on right)
        var bx = 362 + (btl.bossShake > 0 ? rand(-7, 7) : 0);
        var by = 66 + Math.sin(globalTime * 4) * 3;
        if (btl.bossHp > 0) {
          var wingFlap = reducedMotion ? 0 : Math.sin(globalTime * 24) * 7;
          poly(
            pctx,
            [
              [bx - 12, by - 8],
              [bx - 56, by - 28 + wingFlap],
              [bx - 24, by + 6],
            ],
            "rgba(252,165,165,0.34)",
            "#f87171",
            1.2,
          );
          poly(
            pctx,
            [
              [bx + 12, by - 8],
              [bx + 56, by - 28 + wingFlap],
              [bx + 24, by + 6],
            ],
            "rgba(252,165,165,0.34)",
            "#f87171",
            1.2,
          );
          poly(
            pctx,
            [
              [bx, by - 28],
              [bx - 30, by - 4],
              [bx, by + 22],
            ],
            "#dc2626",
          );
          poly(
            pctx,
            [
              [bx, by - 28],
              [bx + 30, by - 4],
              [bx, by + 22],
            ],
            "#7f1d1d",
          );
          poly(
            pctx,
            [
              [bx - 6, by - 22],
              [bx + 6, by - 22],
              [bx + 4, by + 18],
              [bx - 4, by + 18],
            ],
            "#0f172a",
          );
          poly(
            pctx,
            [
              [bx, by - 10],
              [bx + 10, by],
              [bx, by + 10],
              [bx - 10, by],
            ],
            btl.intent.shielded ? "#38bdf8" : "#facc15",
          );
          if (btl.intent.shielded) {
            pctx.strokeStyle = "rgba(56,189,248,0.85)";
            pctx.lineWidth = 2.5;
            pctx.beginPath();
            pctx.arc(bx, by, 38, 0, Math.PI * 2);
            pctx.stroke();
          }
        }

        // Draw Player DEV 42 (back-shoulder Pokémon angle on bottom-left)
        var px = 114 + (btl.playerShake > 0 ? rand(-6, 6) : 0);
        var py = 128;
        // Torso + camo backpack + "42"
        poly(
          pctx,
          [
            [px - 22, py - 46],
            [px + 22, py - 46],
            [px + 17, py - 4],
            [px - 17, py - 4],
          ],
          "#14151c",
        );
        poly(
          pctx,
          [
            [px - 16, py - 43],
            [px + 16, py - 43],
            [px + 15, py - 10],
            [px - 15, py - 10],
          ],
          "#3f4f31",
        );
        poly(
          pctx,
          [
            [px - 11, py - 34],
            [px + 11, py - 34],
            [px + 11, py - 18],
            [px - 11, py - 18],
          ],
          "#090a10",
          "#facc15",
          1.2,
        );
        pctx.fillStyle = "#facc15";
        pctx.font = "bold 12px monospace";
        pctx.textAlign = "center";
        pctx.fillText("42", px, py - 22);
        // Head + backwards cap
        poly(
          pctx,
          [
            [px - 11, py - 66],
            [px + 11, py - 66],
            [px + 10, py - 48],
            [px - 10, py - 48],
          ],
          "#5e3823",
        );
        poly(
          pctx,
          [
            [px - 13, py - 62],
            [px - 6, py - 74],
            [px + 7, py - 74],
            [px + 13, py - 62],
          ],
          "#1e293b",
        );
        poly(
          pctx,
          [
            [px - 12, py - 63],
            [px + 12, py - 63],
            [px + 9, py - 57],
            [px - 9, py - 57],
          ],
          "#0f172a",
        );
        if (btl.shieldReady) {
          pctx.strokeStyle = "rgba(103,232,249,0.85)";
          pctx.lineWidth = 2.2;
          pctx.beginPath();
          pctx.arc(px, py - 36, 38, 0, Math.PI * 2);
          pctx.stroke();
        }
      }

      function syncBattleUI() {
        turnPill.textContent = "TURNO " + btl.turn;

        var eRatio = clamp(btl.bossHp / btl.bossMaxHp, 0, 1);
        enemyFill.style.width = (eRatio * 100).toFixed(1) + "%";
        enemyFill.style.background = hpColor(eRatio);
        enemyHpText.textContent = "HP " + Math.max(0, btl.bossHp) + "/" + btl.bossMaxHp;
        enemyStatusText.textContent = btl.intent.shielded
          ? "🛡 ESCUDO"
          : btl.intent.vulnerable
            ? "🎯 VULNERÁVEL"
            : "";

        var pRatio = clamp(btl.playerHp / btl.playerMaxHp, 0, 1);
        playerFill.style.width = (pRatio * 100).toFixed(1) + "%";
        playerFill.style.background = hpColor(pRatio);
        playerHpText.textContent = "HP " + Math.max(0, btl.playerHp) + "/" + btl.playerMaxHp;
        playerStatusText.textContent = btl.shieldReady ? "🛡 PROTEGIDO" : "";

        intentEl.textContent = btl.intent.label;
        logEl.textContent = btl.log;

        for (var i = 0; i < moveButtons.length; i++) {
          var mb = moveButtons[i];
          var ppLeft = mb.def.ppKey ? btl.pp[mb.def.ppKey] : null;
          mb.ppSpan.textContent = ppLeft == null ? "∞" : ppLeft + " PP";
          mb.btn.disabled = btl.busy || (ppLeft != null && ppLeft <= 0);
        }

        drawArenaSprites();
      }

      function executeTurn(moveId) {
        btl.busy = true;
        var defending = false;
        var playerMsg = "";

        if (moveId === "hotfix") {
          var baseDmg = 24 + btl.atkBonus;
          if (btl.intent.shielded) {
            var reduced = Math.round(baseDmg * 0.45);
            btl.bossHp = Math.max(0, btl.bossHp - reduced);
            playerMsg =
              "Usaste HOTFIX! O escudo do BUG-500 absorveu parte do golpe (-" + reduced + " HP).";
            synth.shieldHit();
          } else if (btl.intent.vulnerable) {
            var crit = Math.round(baseDmg * 1.55);
            btl.bossHp = Math.max(0, btl.bossHp - crit);
            playerMsg = "Usaste HOTFIX! É SUPER EFICAZ! (-" + crit + " HP)";
            synth.hitEnemy(true);
          } else {
            btl.bossHp = Math.max(0, btl.bossHp - baseDmg);
            playerMsg = "Usaste HOTFIX! Acertaste no BUG-500 (-" + baseDmg + " HP).";
            synth.hitEnemy(false);
          }
          btl.bossShake = 0.28;
        } else if (moveId === "refactor") {
          btl.pp.refactor = Math.max(0, btl.pp.refactor - 1);
          var refDmg = 36 + btl.atkBonus;
          if (btl.intent.shielded) {
            refDmg = Math.round(refDmg * 1.4);
            playerMsg = "Usaste REFACTOR! QUEBRASTE O ESCUDO — SUPER EFICAZ! (-" + refDmg + " HP)";
            synth.hitEnemy(true);
          } else {
            playerMsg = "Usaste REFACTOR! Dano massivo no código inimigo (-" + refDmg + " HP)!";
            synth.hitEnemy(false);
          }
          btl.bossHp = Math.max(0, btl.bossHp - refDmg);
          btl.bossShake = 0.34;
        } else if (moveId === "firewall") {
          btl.pp.firewall = Math.max(0, btl.pp.firewall - 1);
          defending = true;
          btl.shieldReady = true;
          playerMsg = "Ativaste FIREWALL! Preparado para bloquear e contra-atacar!";
          synth.shieldUp();
        } else if (moveId === "heal") {
          btl.pp.heal = Math.max(0, btl.pp.heal - 1);
          var healAmt = Math.min(40, btl.playerMaxHp - btl.playerHp);
          btl.playerHp += healAmt;
          playerMsg = "Bebeste CAFÉ / ROLLBACK! Recuperaste +" + healAmt + " HP!";
          synth.heal();
        }

        btl.log = playerMsg;
        syncBattleUI();

        // Check Boss Defeated!
        if (btl.bossHp <= 0) {
          setTimeout(function () {
            resolveBossBattle(true, "boss-defeated");
          }, 720);
          return;
        }

        // Boss Counter-Turn after short Pokémon-style beat
        setTimeout(function () {
          if (destroyed || state !== "battle") return;
          var incoming = btl.intent.damage;
          var enemyMsg = "";

          if (defending) {
            var blockedDmg = Math.max(3, Math.round(incoming * 0.2));
            var counterDmg = 22 + Math.round(btl.atkBonus * 0.5);
            btl.playerHp = Math.max(0, btl.playerHp - blockedDmg);
            btl.bossHp = Math.max(0, btl.bossHp - counterDmg);
            btl.shieldReady = false;
            btl.bossShake = 0.26;
            synth.hitEnemy(true);
            enemyMsg =
              "FIREWALL bloqueou o golpe (-" +
              blockedDmg +
              " HP) e contra-atacou (-" +
              counterDmg +
              " HP no Boss)!";
          } else if (btl.shieldReady) {
            btl.shieldReady = false;
            hasShield = false;
            synth.shieldHit();
            enemyMsg = "O teu Escudo da corrida absorveu totalmente o golpe do BUG-500!";
          } else {
            btl.playerHp = Math.max(0, btl.playerHp - incoming);
            btl.playerShake = 0.3;
            triggerDamageFX();
            synth.damage();
            enemyMsg = "BUG-500 contra-atacou! Perdeste -" + incoming + " HP!";
          }

          btl.log = enemyMsg;
          btl.turn += 1;
          pickNextIntent(btl);
          syncBattleUI();

          if (btl.bossHp <= 0) {
            setTimeout(function () {
              resolveBossBattle(true, "counter-ko");
            }, 650);
            return;
          }
          if (btl.playerHp <= 0) {
            setTimeout(function () {
              resolveBossBattle(false, "player-ko");
            }, 650);
            return;
          }

          btl.busy = false;
          syncBattleUI();
        }, 720);
      }

      btl._redraw = drawArenaSprites;
      syncBattleUI();
    }

    function resolveBossBattle(won, reason) {
      if (state !== "battle") return;
      activeBattle = null;

      if (modalBackdropEl) {
        modalBackdropEl.style.display = "none";
        clearNode(modalBackdropEl);
      }

      if (won) {
        bossDefeated = true;
        synth.correct();
        var bonus = 600 * combo;
        score += bonus;
        droneGreenTimer = 6.0;

        for (var i = 0; i < drones.length; i++) {
          if (drones[i].alive) {
            drones[i].alive = false;
            spawnExplosion3D(
              drones[i].x,
              drones[i].y,
              drones[i].z,
              "#4ade80",
              "#22c55e",
              "#facc15",
            );
          }
        }
        dronesLeft = 0;
        obstacles = [];
        groundStrike = null;
        addPopup(LOGICAL_W * 0.5, 195, "BOSS KO! +" + bonus, "#4ade80");
        setCaption(captions.correct, 4.5);
        state = "running";
        invulnTimer = 3.0;
        emit("correct", { reason: reason || "boss-defeated", pointsAdded: bonus });
      } else {
        lives = 0;
        synth.wrong();
        triggerDamageFX();
        emit("wrong", { reason: reason || "player-ko" });
        triggerLose("boss-battle");
      }
      syncHUD();
    }

    function finishDeployWin() {
      progress = 100;
      state = "win";
      droneGreenTimer = 10;
      synth.win();
      setCaption(captions.win, 10);
      syncHUD();
      renderScreenModal("win");
      emit("win");
    }

    function triggerLose(reason) {
      state = "lose";
      groundStrike = null;
      setCaption(captions.lose, 10);
      syncHUD();
      renderScreenModal("lose");
      emit("lose", { reason: reason || "depleted" });
    }

    /* ---------------------------------------------------------------------- */
    /*  DAMAGE, 3D PARTICLES & EVENTS                                         */
    /* ---------------------------------------------------------------------- */
    function triggerDamageFX() {
      damageFlash = 0.42;
      if (!reducedMotion) {
        shakeTimer = 0.36;
        glitchTimer = 0.42;
      }
    }

    function damagePlayer(reason) {
      if (invulnTimer > 0 || state !== "running") return;
      if (hasShield) {
        hasShield = false;
        invulnTimer = 1.1;
        synth.shieldHit();
        spawnExplosion3D(player.x, player.y + 1.0, PLAYER_Z, "#38bdf8", "#67e8f9", "#ffffff");
        addPopup(LOGICAL_W * 0.5, 220, "ESCUDO!", "#67e8f9");
        setCaption(captions.shieldBreak, 3.2);
        syncHUD();
        emit("shield", { reason: reason });
        return;
      }

      synth.damage();
      lives = Math.max(0, lives - 1);
      combo = 1;
      invulnTimer = 1.35;
      triggerDamageFX();
      spawnExplosion3D(player.x, player.y + 0.9, PLAYER_Z, "#ef4444", "#f97316", "#fca5a5");
      addPopup(LOGICAL_W * 0.5, 220, "-1 ♥", "#f87171");
      syncHUD();

      if (lives <= 0) {
        triggerLose(reason);
      }
    }

    function spawnExplosion3D(x, y, z, c1, c2, c3) {
      var count = reducedMotion ? 8 : 22;
      var cols = [c1, c2, c3];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: x,
          y: y,
          z: z,
          vx: rand(-5, 5),
          vy: rand(1, 6.5),
          vz: rand(-4, 4),
          size: rand(0.08, 0.22),
          color: cols[i % cols.length],
          life: rand(0.35, 0.78),
          maxLife: 0.78,
        });
      }
    }

    function addPopup(sx, sy, text, color) {
      popups.push({
        x: clamp(sx, 90, LOGICAL_W - 90),
        y: clamp(sy, 70, LOGICAL_H - 90),
        text: text,
        color: color || "#ffffff",
        life: 0.95,
      });
    }

    function emit(type, extra) {
      if (!onEvent) return;
      var stg = getStageInfo();
      var payload = Object.assign(
        {
          type: type,
          score: Math.floor(score),
          lives: lives,
          dronesLeft: dronesLeft,
          bugsLeft: dronesLeft,
          totalBugsRemaining: dronesLeft,
          remainingDrones: dronesLeft,
          drones: dronesLeft,
          wave: stg.idx,
          waves: totalWaves,
          progress: Math.round(progress),
          stage: stg.env,
          clock: stg.clock,
          combo: combo,
          shield: hasShield,
        },
        extra || {},
      );
      try {
        onEvent(payload);
      } catch (_err) {
        /* protect game loop */
      }
    }

    /* ---------------------------------------------------------------------- */
    /*  CONTROLS (3 LANES + DOUBLE JUMP)                                      */
    /* ---------------------------------------------------------------------- */
    function moveLane(delta) {
      if (destroyed || manualPaused) return;
      if (state === "start") {
        startGame();
        return;
      }
      if (state !== "running") return;
      var next = clamp(player.lane + delta, 0, 2);
      if (next !== player.lane) {
        player.lane = next;
        player.roll = delta * 0.32;
        synth.lane();
      }
    }

    function doJump() {
      if (destroyed) return;
      if (state === "start") {
        startGame();
        return;
      }
      if (state !== "running" || manualPaused) return;

      var onGround = player.y <= 0.02 || player.coyote > 0;
      if (onGround && player.jumpsUsed === 0) {
        player.vy = 11.4;
        player.jumpsUsed = 1;
        player.coyote = 0;
        synth.jump(false);
        spawnExplosion3D(player.x, 0.1, PLAYER_Z, "#94a3b8", "#38bdf8", "#cbd5e1");
      } else if (player.jumpsUsed < 2) {
        player.vy = 10.2;
        player.jumpsUsed = 2;
        synth.jump(true);
        spawnExplosion3D(player.x, player.y + 0.2, PLAYER_Z, "#38bdf8", "#67e8f9", "#ffffff");
      }
    }

    function startGame() {
      score = 0;
      lives = maxLives;
      wave = 1;
      totalFiniteBugs = baseDrones + 3;
      dronesLeft = totalFiniteBugs;
      combo = 1;
      hasShield = false;
      chipsCollected = 0;
      chipsTowardBug = 0;
      progress = 0;
      bossDefeated = false;
      trackOffset = 0;
      droneApproach = 0;
      droneGreenTimer = 0;
      waveBannerText = "SEXTA 17:45 · DEV";
      waveBannerTimer = 1.8;
      invulnTimer = 0;
      shakeTimer = 0;
      glitchTimer = 0;
      damageFlash = 0;
      obstacles = [];
      items = [];
      particles = [];
      pulseBeams = [];
      popups = [];
      groundStrike = null;
      activeBattle = null;
      nextObstacleIn = 0.85;
      nextItemIn = 0.9;
      nextStrikeIn = 4.2;

      player.lane = 1;
      player.x = 0;
      player.y = 0;
      player.vy = 0;
      player.roll = 0;
      player.jumpsUsed = 0;

      spawnFiniteBugSwarm(totalFiniteBugs);
      state = "running";
      setCaption(captions.start, 5.2);
      renderScreenModal(null);
      syncHUD();
      emit("start");
    }

    function restart() {
      manualPaused = false;
      startGame();
    }

    /* ---------------------------------------------------------------------- */
    /*  3D SIMULATION UPDATE                                                  */
    /* ---------------------------------------------------------------------- */
    function update(rawDt) {
      var dt = Math.min(rawDt, 0.05);
      globalTime += dt;

      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      if (glitchTimer > 0) glitchTimer = Math.max(0, glitchTimer - dt);
      if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - dt);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
      if (waveBannerTimer > 0) waveBannerTimer = Math.max(0, waveBannerTimer - dt);
      if (droneGreenTimer > 0) droneGreenTimer = Math.max(0, droneGreenTimer - dt);
      if (captionTimer > 0) captionTimer = Math.max(0, captionTimer - dt);

      if (state === "battle" && activeBattle) {
        if (activeBattle.bossShake > 0)
          activeBattle.bossShake = Math.max(0, activeBattle.bossShake - dt);
        if (activeBattle.playerShake > 0)
          activeBattle.playerShake = Math.max(0, activeBattle.playerShake - dt);
        if (activeBattle._redraw) activeBattle._redraw();
      }

      var stg = getStageInfo();
      if (stg.idx > wave) {
        wave = stg.idx;
        waveBannerText = "SEXTA " + stg.clock + " · " + stg.env;
        waveBannerTimer = 2.0;
        setCaption(wave === 2 ? captions.wave2 : captions.wave3, 3.5);
        emit("wave");
      }

      var waveFactor = 1 + (wave - 1) * 0.14;
      var timeScale = state === "battle" ? 0.1 : state === "running" ? 1 : 0.35;
      var effDt = dt * timeScale;
      var worldSpeed = 24.5 * baseSpeed * waveFactor;

      var targetX = LANE_X[player.lane];
      player.x += (targetX - player.x) * Math.min(1, dt * 15);
      player.roll += (0 - player.roll) * Math.min(1, dt * 10);
      cam.x += (player.x * 0.36 - cam.x) * Math.min(1, dt * 6);
      cam.y += (3.35 + player.y * 0.25 - cam.y) * Math.min(1, dt * 6);

      trackOffset = (trackOffset + worldSpeed * effDt) % 4;
      for (var b = 0; b < sideBuildings.length; b++) {
        sideBuildings[b].z -= worldSpeed * effDt;
        if (sideBuildings[b].z < -4.5) {
          var side = sideBuildings[b].side;
          sideBuildings[b] = makeSideBuilding(side, 66 + rand(0, 6));
        }
      }

      for (var c = 0; c < codeColumns.length; c++) {
        var col = codeColumns[c];
        col.y += col.speed * (reducedMotion ? 0.35 : 1) * effDt;
        if (col.y - col.len * 13 > HORIZON_Y + 20) {
          col.y = rand(-110, -15);
          col.x = rand(10, LOGICAL_W - 10);
        }
      }

      if (state === "running" || state === "battle") {
        runCycle += effDt * 12.5 * baseSpeed * waveFactor;
      } else {
        runCycle += dt * 3.4;
      }

      for (var d = 0; d < drones.length; d++) {
        var bug = drones[d];
        if (!bug.alive && !bug.retreating) continue;
        var bobX = Math.cos(globalTime * 2.7 + bug.phase) * 0.22;
        var bobY = Math.sin(globalTime * 4.2 + bug.phase) * 0.16;
        var tx = bug.retreating ? bug.slotX * 3.5 : player.x * 0.45 + bug.slotX + bobX;
        var ty = bug.retreating ? 6.5 : bug.slotY + bobY;
        var tz = bug.retreating ? -5.0 : bug.slotZ + droneApproach * 0.75;
        bug.x += (tx - bug.x) * Math.min(1, dt * 4.5);
        bug.y += (ty - bug.y) * Math.min(1, dt * 4.5);
        bug.z += (tz - bug.z) * Math.min(1, dt * 4.5);
      }

      for (var p = particles.length - 1; p >= 0; p--) {
        var pt = particles[p];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vy -= 14 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(p, 1);
      }
      for (var pb = pulseBeams.length - 1; pb >= 0; pb--) {
        pulseBeams[pb].life -= dt;
        if (pulseBeams[pb].life <= 0) pulseBeams.splice(pb, 1);
      }
      for (var pp = popups.length - 1; pp >= 0; pp--) {
        popups[pp].y -= 36 * dt;
        popups[pp].life -= dt;
        if (popups[pp].life <= 0) popups.splice(pp, 1);
      }

      if (state !== "running") return;

      if (player.y > 0 || player.vy > 0) {
        player.vy -= 32 * dt;
        player.y += player.vy * dt;
        if (player.y <= 0) {
          player.y = 0;
          player.vy = 0;
          player.jumpsUsed = 0;
        }
      } else {
        player.coyote = 0.085;
      }
      if (player.y > 0 && player.coyote > 0) {
        player.coyote = Math.max(0, player.coyote - dt);
      }

      score += dt * 18 * combo;
      if (!bossDefeated) {
        progress = Math.min(BOSS_TRIGGER_PCT, progress + dt * 2.65 * baseSpeed);
        if (progress >= BOSS_TRIGGER_PCT) {
          openBossBattle();
          syncHUD();
          return;
        }
      } else {
        progress = Math.min(100, progress + dt * 5.2);
        if (progress >= 100) {
          finishDeployWin();
          return;
        }
      }

      if (!bossDefeated) {
        nextObstacleIn -= dt;
        if (nextObstacleIn <= 0) {
          var lanes = shuffle([0, 1, 2]);
          var count = Math.random() < (wave === 1 ? 0.35 : 0.58) ? 2 : 1;
          for (var o = 0; o < count; o++) {
            var ln = lanes[o];
            var isLow = Math.random() < 0.38;
            obstacles.push({
              lane: ln,
              x: LANE_X[ln],
              z: 58,
              w: 1.55,
              h: isLow ? 0.85 : 2.15,
              d: 1.4,
              kind: isLow ? "low" : "rack",
            });
          }
          nextObstacleIn = rand(0.95, 1.5) / (baseSpeed * (1 + (wave - 1) * 0.08));
        }

        nextItemIn -= dt;
        if (nextItemIn <= 0) {
          var itemLane = Math.floor(Math.random() * 3);
          var spawnShield = !hasShield && Math.random() < 0.22;
          items.push({
            lane: itemLane,
            x: LANE_X[itemLane],
            y: Math.random() < 0.32 ? 1.75 : 0.85,
            z: 56,
            kind: spawnShield ? "shield" : "chip",
            phase: rand(0, Math.PI * 2),
          });
          nextItemIn = rand(0.95, 1.65);
        }

        nextStrikeIn -= dt;
        if (!groundStrike && nextStrikeIn <= 0 && dronesLeft > 0) {
          groundStrike = {
            timer: 0,
            duration: 0.8,
            lane: player.lane,
            x: LANE_X[player.lane],
            fired: false,
            blastTimer: 0,
          };
          synth.warn();
          setCaption(captions.strikeWarn, 2.2);
          nextStrikeIn = rand(5.0, 7.0) / waveFactor;
        }
      }

      if (groundStrike) {
        if (!groundStrike.fired) {
          groundStrike.timer += dt;
          if (autoJump && groundStrike.timer >= 0.35 && player.lane === groundStrike.lane) {
            var safeStrikeLane = findSafeLane(groundStrike.lane);
            if (safeStrikeLane !== player.lane) moveLane(safeStrikeLane - player.lane);
          }
          if (groundStrike.timer >= groundStrike.duration) {
            groundStrike.fired = true;
            groundStrike.blastTimer = 0.28;
            synth.laser();
            if (Math.abs(player.x - groundStrike.x) < 0.95 && player.y < 1.05) {
              damagePlayer("drone-strike");
            } else {
              addPopup(LOGICAL_W * 0.5, 220, "DESVIO 3D!", "#38bdf8");
            }
          }
        } else {
          groundStrike.blastTimer -= dt;
          if (groundStrike.blastTimer <= 0) {
            groundStrike = null;
          }
        }
      }

      for (var oi = obstacles.length - 1; oi >= 0; oi--) {
        var ob = obstacles[oi];
        ob.z -= worldSpeed * dt;

        if (
          autoJump &&
          ob.z > PLAYER_Z + 0.4 &&
          ob.z < PLAYER_Z + 11 &&
          Math.abs(ob.x - player.x) < 0.95
        ) {
          if (ob.kind === "low" && player.y <= 0.05) {
            doJump();
          } else {
            var safeLn = findSafeLane(-1);
            if (safeLn !== player.lane) {
              moveLane(safeLn > player.lane ? 1 : -1);
            } else if (player.y <= 0.05) {
              doJump();
            }
          }
        }

        var zHit = Math.abs(ob.z - PLAYER_Z) < ob.d * 0.5 + 0.45;
        var xHit = Math.abs(ob.x - player.x) < ob.w * 0.5 + 0.36;
        var yHit = player.y < ob.h - 0.15;
        if (zHit && xHit && yHit) {
          obstacles.splice(oi, 1);
          damagePlayer("obstacle");
          continue;
        }

        if (ob.z < -4.5) {
          obstacles.splice(oi, 1);
        }
      }

      for (var ii = items.length - 1; ii >= 0; ii--) {
        var it = items[ii];
        it.z -= worldSpeed * dt;

        var izHit = Math.abs(it.z - PLAYER_Z) < 1.1;
        var ixHit = Math.abs(it.x - player.x) < 1.05;
        var iyHit = Math.abs(it.y - (player.y + 0.9)) < 1.25;
        if (izHit && ixHit && iyHit) {
          items.splice(ii, 1);
          var sp = project(it.x, it.y + 0.4, PLAYER_Z);
          var px = sp ? sp.x : LOGICAL_W * 0.5;
          var py = sp ? sp.y : 250;
          if (it.kind === "chip") {
            synth.chip();
            chipsCollected += 1;
            var chipPts = 80 * combo;
            score += chipPts;
            progress = Math.min(BOSS_TRIGGER_PCT, progress + 3.6);
            chipsTowardBug += 1;
            if (chipsTowardBug >= 2 && dronesLeft > 1) {
              chipsTowardBug = 0;
              destroyOneBugMidRun();
            } else {
              addPopup(px, py, "+" + chipPts + " · CHIP", "#facc15");
              setCaption(captions.chip, 2.2);
              spawnExplosion3D(it.x, it.y, PLAYER_Z, "#facc15", "#38bdf8", "#ffffff");
            }
          } else {
            hasShield = true;
            synth.shieldUp();
            addPopup(px, py, "ESCUDO ATIVO", "#67e8f9");
            setCaption(captions.shieldUp, 3.2);
            spawnExplosion3D(it.x, it.y, PLAYER_Z, "#67e8f9", "#06b6d4", "#ffffff");
            emit("shield-up");
          }
          continue;
        }

        if (it.z < -4.0) {
          items.splice(ii, 1);
        }
      }

      syncHUD();
    }

    function findSafeLane(avoidLane) {
      var order = [1, 0, 2];
      for (var c = 0; c < order.length; c++) {
        var ln = order[c];
        if (ln === avoidLane) continue;
        var blocked = false;
        for (var k = 0; k < obstacles.length; k++) {
          var o = obstacles[k];
          if (o.lane === ln && o.z > PLAYER_Z - 1.2 && o.z < PLAYER_Z + 13) {
            blocked = true;
            break;
          }
        }
        if (!blocked) return ln;
      }
      return player.lane;
    }

    /* ---------------------------------------------------------------------- */
    /*  3D PERSPECTIVE LOW-POLY RENDERING                                     */
    /* ---------------------------------------------------------------------- */
    function render() {
      ctx.save();
      ctx.scale(dpr, dpr);
      var cssH = canvas.clientHeight || 450;
      var scale = cssH / LOGICAL_H;
      ctx.scale(scale, scale);

      if (shakeTimer > 0 && !reducedMotion) {
        var mag = (shakeTimer / 0.36) * 9;
        ctx.translate(rand(-mag, mag), rand(-mag, mag));
      }

      drawSkyAndHorizon();
      drawCodeRain();
      draw3DCorridorRoad();
      drawFinishGate3D();

      var drawList = [];
      for (var b = 0; b < sideBuildings.length; b++) {
        drawList.push({ z: sideBuildings[b].z, kind: "bldg", obj: sideBuildings[b] });
      }
      for (var o = 0; o < obstacles.length; o++) {
        drawList.push({ z: obstacles[o].z, kind: "obs", obj: obstacles[o] });
      }
      for (var it = 0; it < items.length; it++) {
        drawList.push({ z: items[it].z, kind: "item", obj: items[it] });
      }
      for (var p = 0; p < particles.length; p++) {
        drawList.push({ z: particles[p].z, kind: "part", obj: particles[p] });
      }
      drawList.push({ z: PLAYER_Z, kind: "player", obj: player });
      for (var d = 0; d < drones.length; d++) {
        if (drones[d].alive || drones[d].retreating) {
          drawList.push({ z: drones[d].z, kind: "bug", obj: drones[d] });
        }
      }

      drawList.sort(function (a, b2) {
        return b2.z - a.z;
      });

      draw3DGroundStrikeTarget();

      for (var i = 0; i < drawList.length; i++) {
        var entry = drawList[i];
        if (entry.kind === "bldg") draw3DBuilding(entry.obj);
        else if (entry.kind === "obs") draw3DObstacle(entry.obj);
        else if (entry.kind === "item") draw3DItem(entry.obj);
        else if (entry.kind === "part") draw3DParticle(entry.obj);
        else if (entry.kind === "player") {
          draw3DProgrammer();
          draw3DInvasionLink();
        } else if (entry.kind === "bug") {
          draw3DCyberBug(entry.obj);
        }
      }

      draw3DPulseBeams();
      draw3DGroundStrikeBeam();
      drawPopups();
      drawWaveBanner();
      drawVignetteAndGlitch();

      ctx.restore();
    }

    function drawFinishGate3D() {
      if (progress < 78) return;
      var gateZ = clamp((100 - progress) * 2.6 + PLAYER_Z, 1.5, 62);
      var bl = project(-TRACK_HALF_W, 0, gateZ);
      var br = project(TRACK_HALF_W, 0, gateZ);
      var tl = project(-TRACK_HALF_W, 4.6, gateZ);
      var tr = project(TRACK_HALF_W, 4.6, gateZ);
      if (!bl || !br || !tl || !tr) return;

      var col = bossDefeated ? "#4ade80" : "#ef4444";
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2, (br.x - bl.x) * 0.025);
      ctx.beginPath();
      ctx.moveTo(bl.x, bl.y);
      ctx.lineTo(tl.x, tl.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.stroke();

      poly(
        ctx,
        [
          [tl.x, tl.y],
          [tr.x, tr.y],
          [tr.x, tr.y + (bl.y - tl.y) * 0.22],
          [tl.x, tl.y + (bl.y - tl.y) * 0.22],
        ],
        bossDefeated ? "rgba(22,163,74,0.45)" : "rgba(185,28,28,0.45)",
      );
      ctx.restore();
    }

    function draw3DPulseBeams() {
      for (var i = 0; i < pulseBeams.length; i++) {
        var bm = pulseBeams[i];
        var p1 = project(bm.x1, bm.y1, bm.z1);
        var p2 = project(bm.x2, bm.y2, bm.z2);
        if (!p1 || !p2) continue;
        ctx.save();
        ctx.globalAlpha = clamp(bm.life / 0.28, 0, 1);
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawSkyAndHorizon() {
      var skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 45);
      skyGrad.addColorStop(0, "#04060d");
      skyGrad.addColorStop(0.55, "#0d1022");
      skyGrad.addColorStop(0.84, bossDefeated ? "#063729" : "#310d1b");
      skyGrad.addColorStop(1, droneGreenTimer > 0 || bossDefeated ? "#10b981" : "#881326");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, HORIZON_Y + 45);

      ctx.fillStyle = "#060912";
      ctx.fillRect(0, HORIZON_Y, LOGICAL_W, LOGICAL_H - HORIZON_Y);

      var vp = project(0, 0.8, 60);
      if (vp) {
        var r = 64;
        var pts = [];
        for (var k = 0; k < 8; k++) {
          var a = (k / 8) * Math.PI * 2;
          pts.push([vp.x + Math.cos(a) * r, HORIZON_Y - 6 + Math.sin(a) * r * 0.45]);
        }
        poly(
          ctx,
          pts,
          droneGreenTimer > 0 || bossDefeated ? "rgba(74,222,128,0.26)" : "rgba(239,68,68,0.26)",
        );
      }
    }

    function drawCodeRain() {
      var glyphs = ["0", "1", "4", "2", "{", "}", "/", ">", ";"];
      ctx.font = "10px monospace";
      for (var i = 0; i < codeColumns.length; i++) {
        var col = codeColumns[i];
        for (var j = 0; j < col.len; j++) {
          var gy = col.y - j * 12;
          if (gy < -10 || gy > HORIZON_Y + 10) continue;
          var alpha = (1 - j / col.len) * (j === 0 ? 0.4 : 0.18);
          ctx.fillStyle =
            droneGreenTimer > 0 || bossDefeated
              ? "rgba(74,222,128," + alpha.toFixed(2) + ")"
              : j === 0
                ? "rgba(56,189,248," + alpha.toFixed(2) + ")"
                : "rgba(248,113,113," + (alpha * 0.72).toFixed(2) + ")";
          ctx.fillText(glyphs[(col.seed + j) % glyphs.length], col.x, gy);
        }
      }
    }

    function draw3DCorridorRoad() {
      var zFar = 64;
      var zNear = -2.8;

      var fl = project(-TRACK_HALF_W, 0, zFar);
      var fr = project(TRACK_HALF_W, 0, zFar);
      var nl = project(-TRACK_HALF_W, 0, zNear);
      var nr = project(TRACK_HALF_W, 0, zNear);
      if (!fl || !fr || !nl || !nr) return;

      poly(
        ctx,
        [
          [fl.x, fl.y],
          [fr.x, fr.y],
          [nr.x, nr.y],
          [nl.x, nl.y],
        ],
        "#131c2e",
      );

      var segLen = 4;
      for (var z = zFar; z > zNear; z -= segLen) {
        var z1 = Math.min(zFar, z - trackOffset);
        var z0 = Math.max(zNear, z1 - segLen);
        if (z1 <= z0) continue;
        var a1 = project(-TRACK_HALF_W, 0, z1);
        var b1 = project(TRACK_HALF_W, 0, z1);
        var b0 = project(TRACK_HALF_W, 0, z0);
        var a0 = project(-TRACK_HALF_W, 0, z0);
        if (!a1 || !b1 || !b0 || !a0) continue;
        var band = Math.floor(z / segLen) % 2 === 0;
        poly(
          ctx,
          [
            [a1.x, a1.y],
            [b1.x, b1.y],
            [b0.x, b0.y],
            [a0.x, a0.y],
          ],
          band ? "#1a253b" : "#121a2b",
          "rgba(56,189,248,0.09)",
          1,
        );
      }

      var railColor = droneGreenTimer > 0 || bossDefeated ? "#4ade80" : "#38bdf8";
      var railXs = [-TRACK_HALF_W, -1.12, 1.12, TRACK_HALF_W];
      for (var r = 0; r < railXs.length; r++) {
        var pFar = project(railXs[r], 0.02, zFar);
        var pNear = project(railXs[r], 0.02, zNear);
        if (!pFar || !pNear) continue;
        ctx.strokeStyle = r === 0 || r === 3 ? railColor : "rgba(148,163,184,0.34)";
        ctx.lineWidth = r === 0 || r === 3 ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.moveTo(pFar.x, pFar.y);
        ctx.lineTo(pNear.x, pNear.y);
        ctx.stroke();
      }
    }

    function draw3DBox(cx, yBot, cz, w, h, d, colFront, colTop, colSide) {
      var hw = w * 0.5;
      var hd = d * 0.5;
      var zF = cz - hd;
      var zB = cz + hd;
      var yT = yBot + h;

      var fbl = project(cx - hw, yBot, zF);
      var fbr = project(cx + hw, yBot, zF);
      var ftl = project(cx - hw, yT, zF);
      var ftr = project(cx + hw, yT, zF);

      var bbl = project(cx - hw, yBot, zB);
      var bbr = project(cx + hw, yBot, zB);
      var btl = project(cx - hw, yT, zB);
      var btr = project(cx + hw, yT, zB);

      if (!fbl || !fbr || !ftl || !ftr || !bbl || !bbr || !btl || !btr) return null;

      if (cx > cam.x + hw) {
        poly(
          ctx,
          [
            [fbl.x, fbl.y],
            [ftl.x, ftl.y],
            [btl.x, btl.y],
            [bbl.x, bbl.y],
          ],
          colSide,
        );
      } else if (cx < cam.x - hw) {
        poly(
          ctx,
          [
            [fbr.x, fbr.y],
            [ftr.x, ftr.y],
            [btr.x, btr.y],
            [bbr.x, bbr.y],
          ],
          colSide,
        );
      }

      if (yT < cam.y) {
        poly(
          ctx,
          [
            [ftl.x, ftl.y],
            [ftr.x, ftr.y],
            [btr.x, btr.y],
            [btl.x, btl.y],
          ],
          colTop,
        );
      }

      poly(
        ctx,
        [
          [fbl.x, fbl.y],
          [ftl.x, ftl.y],
          [ftr.x, ftr.y],
        ],
        colFront,
      );
      poly(
        ctx,
        [
          [fbl.x, fbl.y],
          [ftr.x, ftr.y],
          [fbr.x, fbr.y],
        ],
        colFront,
      );

      return { fbl: fbl, fbr: fbr, ftl: ftl, ftr: ftr };
    }

    function draw3DBuilding(b) {
      var fade = clamp(1 - b.z / 76, 0.18, 1);
      ctx.save();
      ctx.globalAlpha = fade;
      var faces = draw3DBox(b.x, 0, b.z, b.w, b.h, b.d, "#111827", "#1e293b", "#0a0f1c");
      if (faces) {
        var fw = faces.fbr.x - faces.fbl.x;
        var fh = faces.fbl.y - faces.ftl.y;
        if (fw > 10 && fh > 14) {
          ctx.fillStyle = b.winTint;
          for (var r = 0; r < 4; r++) {
            for (var c = 0; c < 2; c++) {
              var wx = faces.ftl.x + fw * (0.22 + c * 0.42);
              var wy = faces.ftl.y + fh * (0.14 + r * 0.2);
              ctx.fillRect(wx, wy, Math.max(2, fw * 0.16), Math.max(2, fh * 0.08));
            }
          }
        }
        if (b.antenna > 0) {
          var aBase = project(b.x, b.h, b.z);
          var aTop = project(b.x, b.h + b.antenna, b.z);
          if (aBase && aTop) {
            ctx.strokeStyle = "#334155";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(aBase.x, aBase.y);
            ctx.lineTo(aTop.x, aTop.y);
            ctx.stroke();
            var blink = reducedMotion
              ? 0.8
              : 0.35 + 0.65 * Math.max(0, Math.sin(globalTime * 5 + b.blinkPhase));
            var bc = droneGreenTimer > 0 || bossDefeated ? "74,222,128" : "239,68,68";
            ctx.fillStyle = "rgba(" + bc + "," + blink.toFixed(2) + ")";
            ctx.fillRect(aTop.x - 2.5, aTop.y - 2.5, 5, 5);
          }
        }
      }
      ctx.restore();
    }

    function draw3DObstacle(ob) {
      if (ob.kind === "low") {
        var lf = draw3DBox(ob.x, 0, ob.z, ob.w, ob.h, 0.55, "#991b1b", "#ef4444", "#450a0a");
        if (lf) {
          var lw = lf.fbr.x - lf.fbl.x;
          var lh = lf.fbl.y - lf.ftl.y;
          ctx.fillStyle = "#facc15";
          ctx.fillRect(lf.ftl.x + lw * 0.1, lf.ftl.y + lh * 0.35, lw * 0.8, Math.max(2, lh * 0.22));
        }
      } else {
        var rf = draw3DBox(ob.x, 0, ob.z, ob.w, ob.h, ob.d, "#1e293b", "#475569", "#0f172a");
        if (rf) {
          var rw = rf.fbr.x - rf.fbl.x;
          var rh = rf.fbl.y - rf.ftl.y;
          if (rw > 8 && rh > 10) {
            for (var bay = 0; bay < 3; bay++) {
              var by = rf.ftl.y + rh * (0.14 + bay * 0.27);
              ctx.fillStyle = "#090e1a";
              ctx.fillRect(rf.ftl.x + rw * 0.12, by, rw * 0.76, rh * 0.17);
              ctx.fillStyle = bay === 0 ? "#ef4444" : "#38bdf8";
              ctx.fillRect(
                rf.ftl.x + rw * 0.18,
                by + rh * 0.04,
                Math.max(2, rw * 0.12),
                Math.max(2, rh * 0.08),
              );
              ctx.fillStyle = "#facc15";
              ctx.fillRect(
                rf.ftl.x + rw * 0.36,
                by + rh * 0.04,
                Math.max(2, rw * 0.09),
                Math.max(2, rh * 0.08),
              );
            }
          }
        }
      }
    }

    function draw3DItem(it) {
      var bobY = it.y + Math.sin(globalTime * 4.5 + it.phase) * 0.18;
      var p = project(it.x, bobY, it.z);
      if (!p) return;
      var sz = clamp(p.s * 0.36, 4, 24);

      if (it.kind === "chip") {
        var spinW = Math.max(0.35, Math.abs(Math.cos(globalTime * 3.5 + it.phase))) * sz;
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = Math.max(1, sz * 0.12);
        ctx.beginPath();
        ctx.moveTo(p.x - spinW * 1.35, p.y);
        ctx.lineTo(p.x + spinW * 1.35, p.y);
        ctx.moveTo(p.x, p.y - sz * 1.25);
        ctx.lineTo(p.x, p.y + sz * 1.25);
        ctx.stroke();

        poly(
          ctx,
          [
            [p.x - spinW, p.y - sz * 0.85],
            [p.x + spinW, p.y - sz * 0.85],
            [p.x + spinW, p.y + sz * 0.85],
            [p.x - spinW, p.y + sz * 0.85],
          ],
          "#0f172a",
          "#facc15",
          1.4,
        );
        poly(
          ctx,
          [
            [p.x, p.y - sz * 0.45],
            [p.x + spinW * 0.55, p.y],
            [p.x, p.y + sz * 0.45],
            [p.x - spinW * 0.55, p.y],
          ],
          "#facc15",
        );
      } else {
        poly(
          ctx,
          [
            [p.x, p.y - sz * 1.25],
            [p.x - sz * 0.95, p.y],
            [p.x, p.y - sz * 0.12],
          ],
          "#a5f3fc",
        );
        poly(
          ctx,
          [
            [p.x, p.y - sz * 1.25],
            [p.x, p.y - sz * 0.12],
            [p.x + sz * 0.95, p.y],
          ],
          "#22d3ee",
        );
        poly(
          ctx,
          [
            [p.x - sz * 0.95, p.y],
            [p.x, p.y + sz * 1.25],
            [p.x, p.y - sz * 0.12],
          ],
          "#0891b2",
        );
        poly(
          ctx,
          [
            [p.x, p.y - sz * 0.12],
            [p.x, p.y + sz * 1.25],
            [p.x + sz * 0.95, p.y],
          ],
          "#155e75",
        );
      }
    }

    function draw3DParticle(pt) {
      var p = project(pt.x, pt.y, pt.z);
      if (!p) return;
      var sz = Math.max(2, p.s * pt.size);
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      poly(
        ctx,
        [
          [p.x, p.y - sz],
          [p.x + sz * 0.9, p.y + sz * 0.7],
          [p.x - sz * 0.9, p.y + sz * 0.7],
        ],
        pt.color,
      );
      ctx.restore();
    }

    function draw3DProgrammer() {
      var groundP = project(player.x, 0.02, PLAYER_Z);
      var footP = project(player.x, player.y, PLAYER_Z);
      if (!groundP || !footP) return;

      var shScale = clamp(1 - player.y / 3.8, 0.3, 1);
      var shR = groundP.s * 0.56 * shScale;
      poly(
        ctx,
        [
          [groundP.x - shR, groundP.y],
          [groundP.x, groundP.y - shR * 0.34],
          [groundP.x + shR, groundP.y],
          [groundP.x, groundP.y + shR * 0.34],
        ],
        "rgba(0,0,0,0.5)",
      );

      var u = footP.s * 0.022;
      var airborne = player.y > 0.05;
      var bob = airborne ? 0 : Math.abs(Math.sin(runCycle)) * 4 * u;

      ctx.save();
      if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 1) {
        ctx.globalAlpha = 0.55;
      }
      ctx.translate(footP.x, footP.y - bob);
      ctx.rotate(player.roll);

      var stride = airborne ? 0.8 : Math.sin(runCycle);
      var leftLift = Math.max(0, stride) * 14 * u;
      var rightLift = Math.max(0, -stride) * 14 * u;

      poly(
        ctx,
        [
          [-24 * u, -48 * u],
          [24 * u, -48 * u],
          [16 * u, -30 * u],
          [-16 * u, -30 * u],
        ],
        "rgba(56,189,248,0.16)",
      );

      drawBackLeg(-10 * u, leftLift, u);
      drawBackLeg(10 * u, rightLift, u);

      poly(
        ctx,
        [
          [-23 * u, -50 * u],
          [-14 * u, -52 * u],
          [-17 * u, -36 * u],
          [-25 * u, -38 * u],
        ],
        "#5e3823",
      );
      poly(
        ctx,
        [
          [14 * u, -52 * u],
          [23 * u, -50 * u],
          [25 * u, -38 * u],
          [17 * u, -36 * u],
        ],
        "#4a2b1a",
      );
      poly(
        ctx,
        [
          [-21 * u, -56 * u],
          [21 * u, -56 * u],
          [19 * u, -48 * u],
          [-19 * u, -48 * u],
        ],
        "#083344",
        "#38bdf8",
        1.2,
      );

      poly(
        ctx,
        [
          [-18 * u, -58 * u],
          [18 * u, -58 * u],
          [14 * u, -26 * u],
          [-14 * u, -26 * u],
        ],
        "#12131a",
      );
      poly(
        ctx,
        [
          [-24 * u, -52 * u],
          [-17 * u, -58 * u],
          [-15 * u, -44 * u],
          [-22 * u, -44 * u],
        ],
        "#181a22",
      );
      poly(
        ctx,
        [
          [17 * u, -58 * u],
          [24 * u, -52 * u],
          [22 * u, -44 * u],
          [15 * u, -44 * u],
        ],
        "#0b0c12",
      );

      poly(
        ctx,
        [
          [-14 * u, -55 * u],
          [14 * u, -55 * u],
          [13 * u, -29 * u],
          [-13 * u, -29 * u],
        ],
        "#3f4f31",
      );
      poly(
        ctx,
        [
          [-13 * u, -54 * u],
          [2 * u, -54 * u],
          [-6 * u, -41 * u],
        ],
        "#8c7f53",
      );
      poly(
        ctx,
        [
          [3 * u, -54 * u],
          [13 * u, -54 * u],
          [12 * u, -39 * u],
          [0, -42 * u],
        ],
        "#232e1b",
      );
      poly(
        ctx,
        [
          [-12 * u, -39 * u],
          [3 * u, -41 * u],
          [-4 * u, -30 * u],
          [-12 * u, -30 * u],
        ],
        "#5c4832",
      );
      poly(
        ctx,
        [
          [2 * u, -39 * u],
          [12 * u, -39 * u],
          [12 * u, -30 * u],
          [-2 * u, -30 * u],
        ],
        "#6b7c50",
      );

      poly(
        ctx,
        [
          [-9 * u, -48 * u],
          [9 * u, -48 * u],
          [9 * u, -36 * u],
          [-9 * u, -36 * u],
        ],
        "#090a10",
        "#facc15",
        1,
      );
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-6.5 * u, -46.5 * u, 2.2 * u, 5.5 * u);
      ctx.fillRect(-6.5 * u, -42.5 * u, 5.5 * u, 2 * u);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-2.5 * u, -46.5 * u, 2.2 * u, 9 * u);
      ctx.fillStyle = "#10b981";
      ctx.fillRect(1.5 * u, -46.5 * u, 5.5 * u, 2 * u);
      ctx.fillRect(4.8 * u, -46.5 * u, 2.2 * u, 4.8 * u);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(1.5 * u, -42.6 * u, 5.5 * u, 2 * u);
      ctx.fillRect(1.5 * u, -42.6 * u, 2.2 * u, 5.2 * u);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(1.5 * u, -39.2 * u, 5.6 * u, 2 * u);

      poly(
        ctx,
        [
          [-4.5 * u, -63 * u],
          [4.5 * u, -63 * u],
          [4.5 * u, -57 * u],
          [-4.5 * u, -57 * u],
        ],
        "#472919",
      );
      poly(
        ctx,
        [
          [-10 * u, -76 * u],
          [10 * u, -76 * u],
          [9 * u, -62 * u],
          [-9 * u, -62 * u],
        ],
        "#5e3823",
      );
      ctx.fillStyle = "#05070b";
      ctx.fillRect(-11.5 * u, -71 * u, 3 * u, 3.2 * u);
      ctx.fillRect(8.5 * u, -71 * u, 3 * u, 3.2 * u);

      poly(
        ctx,
        [
          [-11 * u, -73 * u],
          [-6 * u, -83 * u],
          [6 * u, -83 * u],
          [11 * u, -73 * u],
        ],
        "#1e293b",
      );
      poly(
        ctx,
        [
          [-10 * u, -74 * u],
          [10 * u, -74 * u],
          [8 * u, -69 * u],
          [-8 * u, -69 * u],
        ],
        "#0f172a",
        "#334155",
        1,
      );
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-2.5 * u, -76 * u, 5 * u, 2 * u);

      if (hasShield) {
        var hex = [];
        for (var h = 0; h < 6; h++) {
          var ang = (h / 6) * Math.PI * 2 + globalTime * 1.5;
          hex.push([Math.cos(ang) * 34 * u, -42 * u + Math.sin(ang) * 44 * u]);
        }
        poly(ctx, hex, "rgba(56,189,248,0.14)", "rgba(103,232,249,0.72)", 1.8);
      }

      ctx.restore();
    }

    function drawBackLeg(offsetX, lift, u) {
      poly(
        ctx,
        [
          [offsetX - 6 * u, -27 * u],
          [offsetX + 6 * u, -27 * u],
          [offsetX + 5.5 * u, -10 * u - lift * 0.7],
          [offsetX - 5.5 * u, -10 * u - lift * 0.7],
        ],
        "#3f6212",
      );
      ctx.fillStyle = "#4d7c0f";
      ctx.fillRect(offsetX + (offsetX < 0 ? -7 * u : 3.5 * u), -22 * u, 3.5 * u, 7 * u);

      poly(
        ctx,
        [
          [offsetX - 4.5 * u, -10 * u - lift * 0.7],
          [offsetX + 4.5 * u, -10 * u - lift * 0.7],
          [offsetX + 4.5 * u, -3.5 * u - lift],
          [offsetX - 4.5 * u, -3.5 * u - lift],
        ],
        "#f1f5f9",
      );
      poly(
        ctx,
        [
          [offsetX - 5.5 * u, -4 * u - lift],
          [offsetX + 5.5 * u, -4 * u - lift],
          [offsetX + 6 * u, 0 - lift],
          [offsetX - 6 * u, 0 - lift],
        ],
        "#1c1917",
      );
      ctx.fillStyle = "#292524";
      ctx.fillRect(offsetX - 4.5 * u, -6.5 * u - lift, 9 * u, 2 * u);
    }

    function getLeadDrone() {
      var best = null;
      for (var i = 0; i < drones.length; i++) {
        if (drones[i].alive && (!best || drones[i].z > best.z)) {
          best = drones[i];
        }
      }
      return best;
    }

    function draw3DInvasionLink() {
      var lead = getLeadDrone();
      if (!lead || state === "win" || bossDefeated) return;
      var pBug = project(lead.x, lead.y, lead.z);
      var pLap = project(player.x, player.y + 1.25, PLAYER_Z);
      if (!pBug || !pLap) return;

      var isGreen = droneGreenTimer > 0 || lead.retreating;
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -globalTime * 48;
      ctx.lineWidth = state === "battle" ? 2.6 : 1.9;
      ctx.strokeStyle = isGreen
        ? "rgba(74,222,128,0.85)"
        : state === "battle"
          ? "rgba(250,204,21,0.9)"
          : "rgba(239,68,68,0.8)";
      ctx.beginPath();
      ctx.moveTo(pBug.x, pBug.y);
      ctx.lineTo(pLap.x, pLap.y);
      ctx.stroke();
      ctx.restore();
    }

    function draw3DCyberBug(bug) {
      var p = project(bug.x, bug.y, bug.z);
      if (!p) return;
      var u = clamp(p.s * 0.015, 0.5, 1.55);
      var x = p.x;
      var y = p.y;

      var greenMode = droneGreenTimer > 0 || bug.retreating || state === "win" || bossDefeated;
      var shellLight = greenMode ? "#22c55e" : "#dc2626";
      var shellDark = greenMode ? "#15803d" : "#7f1d1d";
      var eyeCol = greenMode ? "#86efac" : "#f87171";
      var wingCol = greenMode ? "rgba(134,239,172,0.34)" : "rgba(252,165,165,0.34)";

      var flap = reducedMotion ? 0 : Math.sin(globalTime * 38 + bug.phase) * 11 * u;
      poly(
        ctx,
        [
          [x - 6 * u, y - 4 * u],
          [x - 32 * u, y - 16 * u + flap],
          [x - 14 * u, y + 3 * u + flap * 0.4],
        ],
        wingCol,
        greenMode ? "rgba(74,222,128,0.55)" : "rgba(248,113,113,0.55)",
        1,
      );
      poly(
        ctx,
        [
          [x + 6 * u, y - 4 * u],
          [x + 32 * u, y - 16 * u + flap],
          [x + 14 * u, y + 3 * u + flap * 0.4],
        ],
        wingCol,
        greenMode ? "rgba(74,222,128,0.55)" : "rgba(248,113,113,0.55)",
        1,
      );

      ctx.strokeStyle = "#334155";
      ctx.lineWidth = Math.max(1.2, 1.6 * u);
      var sides = [-1, 1];
      for (var s = 0; s < 2; s++) {
        var sd = sides[s];
        for (var l = 0; l < 2; l++) {
          var twitch = reducedMotion ? 0 : Math.sin(globalTime * 16 + l + bug.phase) * 2.5 * u;
          ctx.beginPath();
          ctx.moveTo(x + sd * (9 + l * 4) * u, y + 4 * u);
          ctx.lineTo(x + sd * (16 + l * 4) * u, y + 11 * u + twitch);
          ctx.lineTo(x + sd * (12 + l * 3) * u, y + 16 * u + twitch);
          ctx.stroke();
        }
      }

      poly(
        ctx,
        [
          [x, y - 14 * u],
          [x - 16 * u, y - 2 * u],
          [x, y + 11 * u],
        ],
        shellLight,
      );
      poly(
        ctx,
        [
          [x, y - 14 * u],
          [x + 16 * u, y - 2 * u],
          [x, y + 11 * u],
        ],
        shellDark,
      );
      poly(
        ctx,
        [
          [x - 3 * u, y - 12 * u],
          [x + 3 * u, y - 12 * u],
          [x + 2 * u, y + 9 * u],
          [x - 2 * u, y + 9 * u],
        ],
        "#0f172a",
      );
      poly(
        ctx,
        [
          [x, y - 6 * u],
          [x + 5 * u, y - 1 * u],
          [x, y + 4 * u],
          [x - 5 * u, y - 1 * u],
        ],
        eyeCol,
      );
    }

    function draw3DGroundStrikeTarget() {
      if (!groundStrike) return;
      var progressRatio = clamp(groundStrike.timer / groundStrike.duration, 0, 1);
      draw3DFloorRing(groundStrike.x, PLAYER_Z, 1.05, "rgba(239,68,68,0.28)", "#ef4444", 2);
      if (!groundStrike.fired) {
        draw3DFloorRing(
          groundStrike.x,
          PLAYER_Z,
          Math.max(0.12, 1.05 * (1 - progressRatio)),
          "rgba(248,113,113,0.4)",
          "#fca5a5",
          1.6,
        );
      }
    }

    function draw3DGroundStrikeBeam() {
      if (!groundStrike || !groundStrike.fired) return;
      var lead = getLeadDrone();
      var pSrc = lead ? project(lead.x, lead.y, lead.z) : { x: LOGICAL_W * 0.5, y: 120 };
      var pDst = project(groundStrike.x, 0.05, PLAYER_Z);
      if (!pSrc || !pDst) return;

      poly(
        ctx,
        [
          [pSrc.x - 5, pSrc.y],
          [pSrc.x + 5, pSrc.y],
          [pDst.x + 26, pDst.y],
          [pDst.x - 26, pDst.y],
        ],
        "rgba(239,68,68,0.58)",
      );
      poly(
        ctx,
        [
          [pSrc.x - 2, pSrc.y],
          [pSrc.x + 2, pSrc.y],
          [pDst.x + 10, pDst.y],
          [pDst.x - 10, pDst.y],
        ],
        "rgba(254,226,226,0.92)",
      );
    }

    function draw3DFloorRing(wx, wz, radius, fill, stroke, lw) {
      var pts = [];
      for (var i = 0; i < 12; i++) {
        var a = (i / 12) * Math.PI * 2;
        var p = project(wx + Math.cos(a) * radius, 0.04, wz + Math.sin(a) * radius);
        if (p) pts.push([p.x, p.y]);
      }
      if (pts.length >= 3) poly(ctx, pts, fill, stroke, lw);
    }

    function drawPopups() {
      ctx.save();
      ctx.font = "bold 13px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      for (var j = 0; j < popups.length; j++) {
        var pp = popups[j];
        ctx.globalAlpha = clamp(pp.life, 0, 1);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.restore();
    }

    function drawWaveBanner() {
      if (waveBannerTimer <= 0 || state !== "running") return;
      var alpha = Math.min(1, waveBannerTimer * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      var cx = LOGICAL_W * 0.5;
      poly(
        ctx,
        [
          [cx - 140, 66],
          [cx + 140, 66],
          [cx + 128, 98],
          [cx - 128, 98],
        ],
        "rgba(7,12,24,0.88)",
        "rgba(56,189,248,0.65)",
        1.5,
      );
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 13.5px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(waveBannerText, cx, 87);
      ctx.restore();
    }

    function drawVignetteAndGlitch() {
      var cx = LOGICAL_W * 0.5;
      var cy = LOGICAL_H * 0.5;
      var grad = ctx.createRadialGradient(cx, cy, LOGICAL_H * 0.3, cx, cy, LOGICAL_W * 0.68);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      if (damageFlash > 0) {
        grad.addColorStop(1, "rgba(185,28,28," + (0.45 + damageFlash * 0.6).toFixed(2) + ")");
      } else if (lives === 1 && state === "running") {
        grad.addColorStop(1, "rgba(127,29,29,0.52)");
      } else {
        grad.addColorStop(1, "rgba(2,4,10,0.62)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      if (glitchTimer > 0 && !reducedMotion) {
        for (var g = 0; g < 6; g++) {
          var gy = rand(20, LOGICAL_H - 30);
          var gh = rand(4, 16);
          var gx = rand(-40, 40);
          ctx.fillStyle = g % 2 === 0 ? "rgba(239,68,68,0.28)" : "rgba(56,189,248,0.28)";
          ctx.fillRect(gx, gy, LOGICAL_W, gh);
        }
      }
    }

    /* ---------------------------------------------------------------------- */
    /*  RESIZING, VISIBILITY, SWIPE/KEYBOARD INPUTS & RAF LOOP                */
    /* ---------------------------------------------------------------------- */
    function resize() {
      if (destroyed) return;
      canvas.style.display = "block";
      var rect = canvas.getBoundingClientRect();
      var cssW = rect.width || canvas.width || 800;
      var cssH = rect.height || canvas.height || 450;

      if (!rect.width && !canvas.style.width) {
        canvas.style.width = "100%";
        cssW = canvas.parentElement ? canvas.parentElement.clientWidth || 800 : 800;
      }
      if (!rect.height && !canvas.style.height) {
        canvas.style.height = "450px";
        cssH = 450;
      }

      dpr = clamp((typeof window !== "undefined" && window.devicePixelRatio) || 1, 1, 2);
      var targetW = Math.max(1, Math.round(cssW * dpr));
      var targetH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      LOGICAL_W = clamp(Math.round((cssW / Math.max(1, cssH)) * LOGICAL_H), 340, 1100);
      syncUIBounds();
    }

    var resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(function () {
        resize();
      });
      resizeObserver.observe(canvas);
      if (hostParent) resizeObserver.observe(hostParent);
    } else if (typeof window !== "undefined") {
      window.addEventListener("resize", resize);
    }

    var intersectionObserver = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        function (entries) {
          var entry = entries[0];
          if (!entry) return;
          offscreenPaused = !entry.isIntersecting;
          if (!isPaused()) scheduleTick();
        },
        { threshold: 0.05 },
      );
      intersectionObserver.observe(canvas);
    }

    function onVisibilityChange() {
      hiddenPaused = Boolean(typeof document !== "undefined" && document.hidden);
      if (!isPaused()) scheduleTick();
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    var pointerStart = null;
    function onPointerDown(e) {
      if (destroyed) return;
      if (e.button != null && e.button !== 0) return;
      pointerStart = { x: e.clientX, y: e.clientY };
    }
    function onPointerUp(e) {
      if (destroyed || !pointerStart) return;
      var dx = e.clientX - pointerStart.x;
      var dy = e.clientY - pointerStart.y;
      pointerStart = null;
      if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
        moveLane(dx > 0 ? 1 : -1);
      } else {
        doJump();
      }
    }

    function onKeyDown(e) {
      if (destroyed || offscreenPaused || hiddenPaused) return;
      var code = e.code || e.key;
      var active = document.activeElement;
      var tag = active && active.tagName ? active.tagName.toLowerCase() : "";
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        tag === "button" ||
        tag === "a"
      )
        return;

      if (code === "ArrowLeft" || code === "KeyA") {
        if (state === "running") {
          e.preventDefault();
          moveLane(-1);
        }
      } else if (code === "ArrowRight" || code === "KeyD") {
        if (state === "running") {
          e.preventDefault();
          moveLane(1);
        }
      } else if (code === "Space" || code === " " || code === "ArrowUp" || code === "KeyW") {
        if (state === "running" || state === "start") {
          e.preventDefault();
          doJump();
        }
      }
    }

    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", onKeyDown);
    }

    function isPaused() {
      return destroyed || manualPaused || offscreenPaused || hiddenPaused;
    }

    var rafId = 0;
    var lastTs = 0;

    function tick(ts) {
      rafId = 0;
      if (isPaused()) {
        lastTs = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      var dt = (ts - lastTs) / 1000;
      lastTs = ts;

      update(dt);
      render();
      scheduleTick();
    }

    function scheduleTick() {
      if (!rafId && !isPaused() && typeof requestAnimationFrame !== "undefined") {
        rafId = requestAnimationFrame(tick);
      }
    }

    resize();
    initScenery();
    spawnFiniteBugSwarm(totalFiniteBugs);
    buildUI();
    render();
    scheduleTick();

    /* ---------------------------------------------------------------------- */
    /*  RETURNED CONTROLLER API                                               */
    /* ---------------------------------------------------------------------- */
    var controller = {
      pause: function () {
        manualPaused = true;
        if (rafId && typeof cancelAnimationFrame !== "undefined") {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      resume: function () {
        if (destroyed) return;
        manualPaused = false;
        lastTs = 0;
        scheduleTick();
      },
      jump: function () {
        doJump();
      },
      moveLeft: function () {
        moveLane(-1);
      },
      moveRight: function () {
        moveLane(1);
      },
      answer: function (val) {
        if (state !== "battle" || !activeBattle) return false;
        var ok = Boolean(val);
        resolveBossBattle(ok, ok ? "headless-win" : "headless-lose");
        return ok;
      },
      restart: function () {
        restart();
      },
      setMuted: function (m) {
        synth.setMuted(Boolean(m));
      },
      setMode: function () {
        /* preserved for API backwards-compatibility */
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        if (rafId && typeof cancelAnimationFrame !== "undefined") {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointerup", onPointerUp);
        if (typeof window !== "undefined") {
          window.removeEventListener("keydown", onKeyDown);
          window.removeEventListener("resize", resize);
        }
        if (typeof document !== "undefined") {
          document.removeEventListener("visibilitychange", onVisibilityChange);
        }
        if (motionQuery) {
          if (motionQuery.removeEventListener)
            motionQuery.removeEventListener("change", onMotionChange);
          else if (motionQuery.addListener) motionQuery.removeListener(onMotionChange);
        }
        if (resizeObserver) resizeObserver.disconnect();
        if (intersectionObserver) intersectionObserver.disconnect();
        if (uiRoot && uiRoot.parentNode) {
          uiRoot.parentNode.removeChild(uiRoot);
        }
        if (parentRestoredPosition && hostParent) {
          hostParent.style.position = "";
        }
        synth.close();
        if (INSTANCE_MAP) INSTANCE_MAP.delete(canvas);
        delete canvas._lastProgrammer;
      },
    };

    if (INSTANCE_MAP) INSTANCE_MAP.set(canvas, controller);
    canvas._lastProgrammer = controller;
    return controller;
  }

  /* -------------------------------------------------------------------------- */
  /*  AUTO-MOUNT FOR <canvas data-last-programmer>                              */
  /* -------------------------------------------------------------------------- */
  function autoMountAll() {
    if (typeof document === "undefined") return;
    var nodes = document.querySelectorAll("canvas[data-last-programmer]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if ((INSTANCE_MAP && INSTANCE_MAP.has(el)) || el._lastProgrammer) continue;
      var ds = el.dataset || {};
      mount(el, {
        speed: ds.speed ? Number(ds.speed) : undefined,
        waves: ds.waves ? Number(ds.waves) : undefined,
        lives: ds.lives ? Number(ds.lives) : undefined,
        drones: ds.drones ? Number(ds.drones) : undefined,
        autoJump: ds.autoJump === "true" || ds.autoJump === "",
        ui: ds.ui || undefined,
        captions: ds.captions === "false" ? false : undefined,
      });
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", autoMountAll);
    } else {
      setTimeout(autoMountAll, 0);
    }
  }

  var LastProgrammer = {
    mount: mount,
    autoMount: autoMountAll,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = LastProgrammer;
  }
  if (root) {
    root.LastProgrammer = LastProgrammer;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this);
