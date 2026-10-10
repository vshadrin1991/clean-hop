'use strict';

/* ==========================================================================
   6. Stones, power strips and collectibles
   ========================================================================== */
function makeStone(x, baseY, w, type) {
  return {
    id: ++stoneId, ax: x, x: x, baseY: baseY, w: w, type: type,
    amp: 0, msp: 0, mph: 0,
    bsp: rand(1.1, 2.0), bph: rand(0, TAU),
    visited: false, trig: false, tt: 0, sink: 0, sinkV: 0, dead: false,
    strip: 0,                                   // 0 = none, else half-width of the power strip
    stripX: 0,                                  // strip centre, as an offset from the stone
    stripLive: 1,                               // 1 live .. 0 switched off (eased)
    stripCut: false,                            // its gadget has been switched off
    stripWait: 0,                               // beat between the gadget click and the strip's
    sparkT: 0,                                  // overloaded-cable spark throttle
    gadget: null,                               // something left running: { kind, dx, on, glow, wait, ph, speed, spin }
    notch: rand(0, TAU),                        // sway phase variation
    deco: makeDeco(),                           // what grows on top
    roots: 1 + ((Math.random() * 3) | 0),
    impactT: 0, impactX: 0,                     // grass flinch after a landing
    broke: false                                // chunks thrown once, when it gives
  };
}
/** Two or three plants per island, placed once so they never jitter. */
function makeDeco() {
  var d = [], n = 2 + ((Math.random() * 3) | 0);
  for (var i = 0; i < n; i++) {
    d.push({ dx: rand(-0.36, 0.36), kind: (Math.random() * 4) | 0,
             s: rand(0.8, 1.35), ph: rand(0, TAU) });
  }
  return d;
}
function stoneX(s) { return s.amp ? s.ax + Math.sin(T * s.msp + s.mph) * s.amp : s.ax; }
function stoneTop(s) { return s.baseY + Math.sin(T * s.bsp + s.bph) * 2.5 + s.sink; }
/* Depth is measured to the waterline, so an island always sits IN the sludge
   however high its top rides. */
function stoneH(s) { return Math.max(30, s.w * 0.44, (groundY - s.baseY) + 24); }

/**
 * Append the next stone. Gaps are clamped so every jump is provably inside
 * the hopper's envelope, even at the worst phase of two drifting stones.
 */
/** Where the finish meadow's top sits - one place for the spawner and the
    secret jump's aim. */
function finishBaseY() { return groundY - 34 * clamp(VW / 900, 0.7, 1.2); }
function finishGap(gap) {
  return clamp(gap === undefined ? rand(VW * 0.32, VW * 0.42) : gap,
               MIN_D + VW * 0.10 + 10, MAX_D * 0.80);
}
/** The finish meadow, `gap` past the last island (a random gap if none). */
function spawnFinish(gap) {
  var f = makeStone(lastX + finishGap(gap), finishBaseY(),
                    Math.max(VW * 0.55, 260), 'finish');
  f.bsp = 0; f.bph = 0;                        // a meadow does not bob
  f.flowers = [];
  for (var fi = 0; fi < 16; fi++) {
    f.flowers.push({ dx: rand(-0.46, 0.46), dy: rand(4, 30),
      c: pick(['#ffd44a', '#ff8fb0', '#ffffff', '#c48cff']), r: rand(2.6, 4.4) });
  }
  stones.push(f);
  finishStone = f;
  lastX = f.ax; lastTop = f.baseY; lastW = f.w;
  finishSpawned = true;
  return f;
}

function spawnStone() {
  if (finishSpawned) return;

  // The bar is full: the next thing ahead is the finish meadow, and nothing
  // after it. Wide and low-set, so the last hop is a generous one.
  if (clean >= 1) { spawnFinish(); return; }

  var diff = clamp(score / LVL.ramp, 0, 1);
  var maxAmp = VW * 0.05;
  var r = Math.random();
  var calm = LVL.calm;
  var pC = (!calm && stonesCleared >= 5 && !lastWasCrumble) ? 0.05 + 0.20 * diff : 0;
  var pM = (!calm && stonesCleared >= 3) ? 0.12 + 0.30 * diff : 0;
  var type = r < pC ? 'crumble' : (r < pC + pM ? 'moving' : 'normal');

  /* /Z: gaps are authored in screen space - under portrait zoom they must
     shrink in world units or every hop clamps to max range (and the
     strip's "short hop" window below never opens). */
  var gap = rand(VW * (0.28 + 0.10 * diff) / Z, VW * (0.34 + 0.20 * diff) / Z);
  var lo = MIN_D + 2 * maxAmp + 10;
  var hi = (type === 'moving' ? MAX_D * 0.72 : MAX_D * 0.88);
  gap = clamp(gap, lo, Math.max(lo + 6, hi));

  /* islands are sized in B: a generous 2.8->2.0 across the ramp in landscape,
     2.2->1.6 upright - the hero never outweighs the island it lands on */
  var wS = lerp(2.2, 2.8, T_OR) * B, wE = lerp(1.6, 2.0, T_OR) * B;
  var w = lerp(wS, wE, diff) * rand(0.9, 1.1);
  /* keep a 0.6-B edge gap between islands; if the jump's own cap is tighter,
     slim the island instead of stretching the gap past MAX_D */
  var hiCap = Math.max(lo + 6, hi);
  var edgeMin = (lastW + w) * 0.5 + B * 0.6;
  if (edgeMin > hiCap) {
    w = Math.max(w - (edgeMin - hiCap) * 2, B);
    edgeMin = Math.min(hiCap, (lastW + w) * 0.5 + B * 0.6);
  }
  gap = Math.max(gap, edgeMin);
  var rise = Math.min(rand(0.45, 0.8) * B, w * 1.10 * (170 / 240) * 0.4);
  var fromX = lastX, fromTop = lastTop;

  var s = makeStone(fromX + gap, groundY - rise, w, type);
  if (type === 'moving') {
    s.amp = rand(maxAmp * 0.55, maxAmp);
    s.msp = rand(0.7, 1.4);
    s.mph = rand(0, TAU);
  }

  // Overloaded power strip: sits on the near edge, so the safe zone is the far half.
  // Only on stones roomy enough to still leave a fair landing strip.
  if (!calm && stonesCleared >= 6 && type !== 'crumble' && gap < MAX_D * 0.70 &&
      w > 2.1 * B && Math.random() < 0.14 + 0.26 * diff) {
    s.strip = Math.max(w * 0.17, 0.45 * B);
    s.stripX = -w * 0.31;
  }

  // Something left running in broad daylight: landing here switches it off.
  // Kept off crumblers (they sink away); a power strip always powers one.
  // 8b: the iron is a rare thing - about one island in forty, never early;
  // and in the New Year week one lamp in five is a little garland.
  var ironHere = s.id >= 8 && Math.random() < 0.025;
  if (type !== 'crumble' && (s.strip || ironHere || Math.random() < GADGET_CHANCE)) {
    var side = s.strip ? 1 : (Math.random() < 0.5 ? -1 : 1);
    var gk = ironHere ? 'iron' : pick(GADGET_KINDS);
    if (!ironHere && gk === 'lamp' && isNewYear() && Math.random() < 0.2) gk = 'garland';
    s.gadget = { kind: gk, dx: side * rand(0.24, 0.30), on: true,
                 glow: 1, wait: 0, ph: rand(0, TAU), speed: 1, spin: 0,
                 wake: introT > 0 ? 0 : 1 };   // asleep until the intro wakes it
  }

  stones.push(s);
  lastX = s.ax;
  lastTop = s.baseY;
  lastW = s.w;
  lastWasCrumble = (type === 'crumble');

  // A sun spark sits on the ideal arc for this gap: reward the well-judged jump.
  // It floats up and down about that spot (sparkY), each at its own pace.
  if (stones.length >= 3 && Math.random() < 0.45) {
    var pReq = clamp((gap - MIN_D) / (MAX_D - MIN_D), 0, 1);
    var apexReq = VH * (0.13 + 0.10 * pReq);
    items.push({
      x: fromX + gap * 0.5,
      y: fromTop - apexReq * 0.82,                 // its resting place
      r: B * 0.225,
      amp: rand(0.34, 0.44), sp: rand(1.6, 2.4),   // float: KW each way, rad/s
      ph: rand(0, TAU), taken: false, kind: 'spark'
    });
    sparksMade++;                                  // v10: the unicorn counts them all
  }
}
