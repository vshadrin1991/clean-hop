'use strict';

/* ==========================================================================
   5. Viewport-derived layout. Everything scales with the screen so phone and
      desktop play the same game.
   ========================================================================== */
var VW = 0, VH = 0, DPR = 1, groundY = 0;
var KW = 0, U = 0, Z = 1, MIN_D = 0, MAX_D = 0;
var B = 0, T_OR = 0;                            // B: the hero's drawn height, the one ruler
var SU = 0;                                     // v10: the background's ruler (layout)
var HERO_W = 0;                                 // the animal's drawn width

var stones = [], items = [], parts = [], ripples = [], pops = [], clouds = [];
var cirrus = [], birds = [];
var fg = [], motes = [], flyers = [], shore = [];
var camKick = 0, camKickV = 0, hitStop = 0, winFlash = 0;
var IDLE_VOICE = 10, idleT = 0, voiceAt = IDLE_VOICE;
var scoreTX = 60, scoreTY = 30, battTX = 60, battTY = 60;
var tweens = [];
var REDUCED = typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Small frame-driven tween list: {t, dur, fn} - fn gets a 0..1 progress. */
function tw(dur, fn) { tweens.push({ t: 0, dur: dur, fn: fn }); }
var camX = 0, camLo = 0, T = 0;
var score = 0, stonesCleared = 0, leaves = 0, sparksMade = 0;   // v10: sparks spawned this run
var lastFall = null;             // what ended the run: 'sparks', 'strip', 'sludge'...
var stripHint = null;            // first power strip ever seen: { s: stone, t: seconds left }
var stripHintSeen = false;
try { stripHintSeen = localStorage.getItem(LS_HINT) === '1'; } catch (e) {}
var energy = 0;                 // things switched off this run - the goal
var offByKind = {};             // kind -> how many, for the end-of-run tip
var GADGET_CHANCE = 0.8;        // most islands have something left running
var mode = 'menu';       // 'menu' | 'play' | 'over'
var phase = 'stand';     // 'stand' | 'charge' | 'air' | 'fall'
var charge = 0, fallT = 0, overT = 0, shake = 0;
var paused = false;
var clean = 0, cleanShown = 0, cleanPctShown = -1;
var won = false, finishSpawned = false, finishCued = false, finishStone = null;
var fireworksT = 0, fireworkNext = 0, fireworkBursts = 0;   // v10 «Салют»
/* The secret (an Easter egg): hold the jump for EGG_HOLD seconds and the aim
   flies off to the finish meadow; let go and the hero leaps all the way there. */
var EGG_HOLD = 10;
var eggArmed = false, eggSecret = false, eggGap = 0, eggT = 0, eggTrailT = 0;
var sunBoost = 0, winT = 0, cheerT = 0;
var introT = 0, INTRO = 1.4;                  // menu -> play: the lights come on
var introBanner = false, bannerT = 0, introClicks = 0;
var stoneId = 0, lastX = 0, lastTop = 0, lastWasCrumble = false, lastW = 0;
var CHARGE_TIME = 0.85, CRUMBLE_FUSE = 1.05;
var chargeT = 0;                                 // time the jump has been held
var ENERGY_GOAL = LVL.target;

var hop = {
  x: 0, y: 0, vx: 0, vy: 0, g: 2000,
  rot: 0, rotV: 0, sqz: 0, sqzV: 0,
  v0: 0, pose: null, flip: false, flipT: 0, flipDur: 1, spin: 0,   // v10: jump pose
  onStone: null, offset: 0, blinkT: 2.5, blink: 0, alpha: 1,
  act: null, actLeft: 0, actDur: 1, actT: 3,      // idle micro-performances
  tailPhase: 0, speak: 0, whee: 0,                // (Decision 4) whee: the take-off "Хоп!" mouth
  dizzy: 0,                                       // v10 «Голова кружится»: seconds of stars
  focus: 0,                                       // v10 focus face: 0..1, eased, while the jump is held
  sleep: 0, zT: 0,                                // 8b: sleep mode
  swim: false,                                    // v10 «Водичка чистая!»: fell into clean water
  cape: false                                     // 8b: B6's reward, per landing
};

function layout() {
  var prevGround = groundY, prevDPR = DPR;
  var prevVW = VW, prevMaxD = MAX_D;               // v10.3: what did this resize change?
  VW = Math.max(300, window.innerWidth);
  VH = Math.max(380, window.innerHeight);
  /* v10: the background's ruler. Wide screens keep VH; an upright phone
     uses its width instead, so the far works stay in landscape proportion
     to the hero instead of towering over the islands */
  SU = Math.min(VH, VW * 1.1);
  DPR = Math.min(2, window.devicePixelRatio || 1);
  if (QUALITY === 0) DPR = Math.min(DPR, 1.5);     // leanest tier renders softer
  if (prevDPR !== DPR) clearSpriteCaches();   // device-pixel keys are stale

  canvas.width = Math.round(VW * DPR);
  canvas.height = Math.round(VH * DPR);
  canvas.style.width = VW + 'px';
  canvas.style.height = VH + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  var ar = VW / VH;
  /* camera zoom: portrait phones zoom in so islands fill the width */
  Z = ar < 1 ? clamp(1 + (1 - ar) * 0.5, 1, 1.25) : 1;
  /* one ruler: B is the hero's drawn height; every hero-plane size is a
     multiple of it, so proportions hold from a phone to a big monitor */
  T_OR = clamp((ar - 0.6) / 0.9, 0, 1);          // 0 = portrait, 1 = landscape
  var SPAN = lerp(7, 14, T_OR);                  // how many B fit across the width
  B = Math.min(VH * lerp(0.11, 0.13, T_OR) / Z, (VW / Z) / SPAN);
  B = clamp(B * Z, 48, 150) / Z;                 // on screen: never under 48, never over 150
  U = B / 1.07;
  KW = U;                                        // hero-plane sizes ride on U
  HERO_W = U * 0.85;
  /* upright screens size the hero by the width, so their spare height goes
     to the sky and the smoke (the story), not to empty water */
  groundY = Math.round(VH * (ar >= 1.6 ? 0.66 : (ar >= 1 ? 0.68 : 0.70)));
  MIN_D = VW * 0.20 / Z;
  MAX_D = VW * 0.60 / Z;

  if (prevGround) {                            // keep a live run consistent
    var dy = groundY - prevGround;
    for (var i = 0; i < stones.length; i++) stones[i].baseY += dy;
    for (var j = 0; j < items.length; j++) items[j].y += dy;
    hop.y += dy;
    lastTop += dy;
  }
  /* v10.3: the scenery is laid out across the width - rebuild it only when
     the width changed. A QUALITY drop, a repeated resize event or a phone
     toolbar sliding in must not reshuffle the factories mid-run */
  if (VW !== prevVW) {
    buildClouds();
    buildFactories();
    buildForeground();
    buildMotes();
    buildShore();
  }
  measureScorePill();
  paintPortraits();
  if (prevMaxD && Math.abs(MAX_D / prevMaxD - 1) > 0.01) courseChanged();
}

/** v10.3: the screen turned mid-run. The jump's reach (MIN_D..MAX_D) and
    the island sizes ride on the screen, so the islands built ahead were
    made for the old one: out of reach after a turn to upright, overshot
    after a turn to sideways. Rebuild them from the island the hero stands
    on - mid-air, as soon as it lands. */
var courseStale = false;
function courseChanged() {
  if (mode === 'menu') { reset(); menuWorld(); return; }
  if (mode !== 'play' || won) return;
  if (phase === 'charge') cancelPress();           // the release must not jump
  courseStale = true;
  if (phase === 'stand') rebuildCourse();
}
function rebuildCourse() {
  courseStale = false;
  var cur = hop.onStone;
  if (!cur || cur.type === 'finish') return;
  var keep = [];
  for (var i = 0; i < stones.length; i++)
    if (stones[i] === cur || stones[i].ax < cur.ax) keep.push(stones[i]);
  stones = keep;
  var ki = [];
  for (var j = 0; j < items.length; j++) if (items[j].x < cur.ax) ki.push(items[j]);
  items = ki;
  if (finishStone && finishStone !== cur) {
    finishStone = null; finishSpawned = false;   // finishCued stays: no second cheer
  }
  if (stripHint && stones.indexOf(stripHint.s) < 0) {   // its strip is gone:
    stripHint = null; stripHintSeen = false;            // hint the next one instead
  }
  lastX = cur.ax; lastTop = cur.baseY; lastW = cur.w; lastWasCrumble = false;
  while (!finishSpawned && lastX < camX + VW * 1.9) spawnStone();
}

function buildClouds() {
  clouds.length = 0;
  var DEPTH = [0.07, 0.16, 0.26];                  // three parallax tiers
  for (var i = 0; i < 12; i++) {
    var tier = i % 3;
    var c = { x: rand(-260, VW * 2.4), y: rand(VH * 0.06, VH * 0.40),
      s: rand(0.5, 1.25), p: DEPTH[tier] * rand(0.9, 1.1),
      spd: (3 + tier * 3.2) * rand(0.8, 1.3),      // nearer tiers drift faster
      bobA: rand(3, 9), bobS: rand(0.10, 0.24),    // a little vertical bob
      a: rand(0.5, 0.92), ph: rand(0, TAU), lobes: [], ext: 1 };
    var n = 4 + ((Math.random() * 3) | 0);
    c.lobes.push({ dx: 0, dy: -0.12, r: 1 });     // the main mass
    for (var j = 1; j < n; j++) {
      c.lobes.push({ dx: rand(-1.15, 1.15), dy: rand(-0.34, 0.10), r: rand(0.42, 0.86) });
    }
    for (var k = 0; k < c.lobes.length; k++) {
      c.ext = Math.max(c.ext, Math.abs(c.lobes[k].dx) + c.lobes[k].r);
    }
    clouds.push(c);
  }
  clouds.sort(function (a, b) { return a.p - b.p; });

  cirrus.length = 0;                              // high thin wisps
  for (var w = 0; w < 7; w++) {
    cirrus.push({ x: rand(-200, VW * 2), y: rand(VH * 0.03, VH * 0.22),
      s: rand(0.7, 1.6), a: rand(0.10, 0.24), ph: rand(0, TAU) });
  }
  birds.length = 0;                               // return with the clean air
  for (var b = 0; b < 3; b++) {
    birds.push({ x: rand(0, VW * 2), y: rand(VH * 0.12, VH * 0.34),
      s: rand(0.7, 1.2), spd: rand(30, 48),        // a crossing every ~10 s
      ph: rand(0, TAU), n: 3 + ((Math.random() * 3) | 0) });
  }
}
/** The industrial band on the horizon. Each unit is one works: a plant,
    a pair of cooling towers, a tank farm, or a lone chimney. */
var factories = [];
var FKINDS = ['plant', 'towers', 'works', 'tanks', 'stack'];
function buildFactories() {
  factories.length = 0;
  var span = VW * 2.2, n = 9;
  for (var i = 0; i < n; i++) {
    factories.push({
      x: (span / n) * i + rand(-20, 20),
      kind: FKINDS[i % FKINDS.length],
      s: rand(0.84, 1.22),
      seed: rand(0, TAU),
      offAt: 0.12 + 0.76 * (i / (n - 1)) + rand(-0.04, 0.04),  // when its lights go out
      lightOn: 1                                               // 1 lit .. 0 dark, eased
    });
    /* per-pane variety: brightness, flicker speed and phase, plus the order
       they go dark in once the building gives out */
    var f = factories[factories.length - 1], np = FMETA[f.kind].panes.length;
    f.pb = []; f.ps = []; f.pp = []; f.po = [];
    for (var j = 0; j < np; j++) {
      f.pb.push(rand(0.85, 1));
      f.ps.push(rand(0.6, 1.3));
      f.pp.push(rand(0, TAU));
      f.po.push(rand(0.02, 0.98));
    }
  }
}

/** Where the flying score tokens should land: the middle of the score pill. */
function measureScorePill() {
  var r = elScore.getBoundingClientRect();
  scoreTX = r.left + r.width / 2;
  scoreTY = r.top + r.height / 2;
  var mr = elMeter.getBoundingClientRect();      // energy tokens land on the battery
  battTX = mr.left + mr.width / 2;
  battTY = mr.top + mr.height / 2;
}

/** The shoreline strip in front of the works: lamps, trees, benches, wires. */
var SHORE_KINDS = ['lamp', 'tree', 'pole', 'pine', 'bush', 'lamp', 'tree', 'bench'];
function buildShore() {
  shore.length = 0;
  var span = VW * 1.9, n = 14;
  for (var i = 0; i < n; i++) {
    shore.push({ x: (span / n) * i + rand(-13, 13),
                 kind: SHORE_KINDS[i % SHORE_KINDS.length],
                 s: rand(0.8, 1.28), seed: rand(0, TAU),
                 offAt: 0.08 + 0.84 * (i / n), lightOn: 1 });
  }
}

/** Reeds and grass right under the lens: the closest, fastest-moving layer. */
function buildForeground() {
  fg.length = 0;
  var span = VW * 2.2;
  for (var i = 0; i < 5; i++) {              // a sparse fringe, not a curtain
    fg.push({ x: rand(-200, span), s: rand(0.7, 1.5), ph: rand(0, TAU),
              kind: (Math.random() * 2) | 0, a: rand(0.6, 0.75) });
  }
}

/** Specks on the air: grey ash while it is filthy, golden pollen once clean.
    In the New Year week they are snow instead, and a snowfall needs more. */
function buildMotes() {
  motes.length = 0;
  var n = isNewYear() ? 80 : 18;
  for (var i = 0; i < n; i++) {
    motes.push({ x: rand(0, VW * 2), y: rand(VH * 0.25, groundY),
                 s: rand(0.9, 2.3), ph: rand(0, 1), sp: rand(0.4, 1.1),
                 rise: rand(9, 26) });
  }
}
