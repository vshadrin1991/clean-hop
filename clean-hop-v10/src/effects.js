'use strict';

/* ==========================================================================
   7. Effects
   ========================================================================== */
function splat(x, y) {
  var murk = [mix('#6b5c3e', P.sludgeMid, 0.4), mix('#4c4130', P.sludgeMid, 0.4),
              mix('#7d6c48', P.sludgeHi, 0.4)];
  for (var i = 0; i < 22; i++) {                 // the broad throw of muck
    var a = rand(-2.5, -0.65), sp = rand(80, 280);
    parts.push({ x: x + rand(-10, 10), y: y, vx: Math.cos(a) * sp * rand(-1, 1),
      vy: Math.sin(a) * sp, g: 880, r: rand(2, 6), life: rand(0.4, 0.95), max: 1,
      c: pick(murk) });
  }
  var dropC = mix(P.sludgeHi, '#ffffff', 0.5);
  for (var c = 0; c < 9; c++) {                  // the crown: a tight upward jet
    var cs = (c / 8 - 0.5) * 2;
    parts.push({ x: x + cs * 9, y: y - 2, vx: cs * rand(50, 110),
      vy: -rand(230, 340) + Math.abs(cs) * 70, g: 900,
      r: rand(2.4, 4.6), life: rand(0.5, 0.8), max: 0.8, kind: 'drop', c: dropC });
  }
  ripples.push({ x: x, y: y + 1, r: 8, vr: 95, life: 0.35, max: 0.35,
                 c: P.foam, a: 0.6, lw: 4 });      // the white crown flash
  for (var j = 0; j < 3; j++) {
    ripples.push({ x: x, y: y + 2, r: 6 + j * 8, life: 0.9 + j * 0.22, max: 1.3 });
  }
  ripples.push({ x: x, y: y + 3, r: 10, life: 2.1, max: 2.1,   // slick spreading out
                 vr: 34, c: '#5d5236', a: 0.34, lw: 3 });
}
function dust(x, y) {
  for (var i = 0; i < 10; i++) {
    parts.push({ x: x + rand(-8, 8), y: y, vx: rand(-70, 70), vy: rand(-90, -20),
      g: 420, r: rand(2, 4.5), life: rand(0.24, 0.46), max: 0.46,
      c: mix(P.moss || '#8fce5c', '#e9f7d8', 0.35) });
  }
}
/** The rotten stone gives way: shards fly off and drop into the sludge. */
function breakStone(s) {
  var top = stoneTop(s);
  for (var i = 0; i < 6; i++) {
    var side = i % 2 ? 1 : -1;
    parts.push({
      x: s.x + rand(-s.w * 0.4, s.w * 0.4), y: top + rand(0, s.w * 0.2),
      vx: side * rand(30, 130), vy: rand(-210, -70), g: 700,
      r: rand(s.w * 0.06, s.w * 0.13), rot: rand(0, TAU), vr: rand(-7, 7),
      life: rand(0.7, 1.2), max: 1.2, kind: 'chunk',
      c: pick(['#6b6357', '#7b7266', '#5d5548', '#5c6b45'])
    });
  }
  for (var j = 0; j < 5; j++) {
    parts.push({ x: s.x + rand(-s.w * 0.3, s.w * 0.3), y: top,
      vx: rand(-50, 50), vy: rand(-60, -10), g: 400, r: rand(2, 4.5),
      life: rand(0.3, 0.6), max: 0.6, c: '#6b5c3e' });
  }
  ripples.push({ x: s.x, y: groundY + 2, r: s.w * 0.3, life: 0.9, max: 0.9,
                 vr: 40, c: '#4c4130', a: 0.5 });
  audio.sndCrack();
}

/** Nobody has touched the hopper in a while, so it pipes up. Returns how
    long its line stays up (0 = it has no voice). */
function speakUp() {
  var v = VOICES[chosen];
  if (!v) return 0;
  v.snd();
  var d = heroSay(idleLine() || v.say, '#ffffff', 0.55, 1.75);  // 8b
  hop.speak = 0.45;
  hop.sqz = 0.13; hop.sqzV = 0;
  return d;
}

/* World → screen through the hero-plane zoom (pivot VW/2, groundY). Used for
   things drawn outside the zoom: fly-to-HUD tokens, and the camera's hero
   offset (keeps the hopper at 30% of the width whatever Z is). */
function scrX(wx) { return VW / 2 + (wx - camX - VW / 2) * Z; }
function scrY(wy) { return groundY + (wy - groundY) * Z; }
function camHeroOff() { return VW * (0.5 - 0.2 / Z); }

/** A score token that arcs from the action up into the HUD counter.
   `to === 'batt'` sends an energy bolt to the battery meter instead. */
function flyScore(wx, wy, text, color, to) {
  flyers.push({ x: scrX(wx), y: scrY(wy), t: 0, dur: to === 'batt' ? 0.55 : 0.62,
                n: text, c: color, batt: to === 'batt' });
}

/** Landing shock: a flat expanding ring, dust thrown sideways, grass flinch. */
function impactBurst(s, top) {
  ripples.push({ x: hop.x, y: top + 2, r: KW * 0.28, life: 0.34, max: 0.34,
                 vr: KW * 5.2, c: '#ffffff', a: 0.55, lw: 2.5 });
  /* and two concentric rings spreading along the island's waterline */
  ripples.push({ x: hop.x, y: groundY + 2, r: KW * 0.16, life: 0.5, max: 0.5,
                 vr: KW * 3.2, c: P.foam || '#eef7ee', a: 0.5, lw: 2 });
  ripples.push({ x: hop.x, y: groundY + 2, r: KW * 0.34, life: 0.5, max: 0.5,
                 vr: KW * 2.6, c: P.foam || '#eef7ee', a: 0.36, lw: 1.6 });
  for (var i = 0; i < 8; i++) {
    var side = i < 4 ? -1 : 1;
    parts.push({ x: hop.x + side * rand(2, 10), y: top,
      vx: side * rand(60, 150), vy: rand(-70, -14), g: 460,
      r: rand(1.8, 4), life: rand(0.22, 0.42), max: 0.42, c: '#eaf7da' });
  }
  s.impactT = 0.42;
  s.impactX = hop.x - s.x;
}

function sparkle(x, y, color) {
  for (var i = 0; i < 13; i++) {
    var a = rand(0, TAU), sp = rand(60, 200);
    parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      g: 250, r: rand(1.6, 3.6), life: rand(0.35, 0.72), max: 0.72, c: color });
  }
}
/* Floating text. dur = seconds on screen (0.95 unless given). It stays
   solid, fades over its last POP_FADE s, and rises ~40 px whatever its
   length, so long labels drift slowly instead of flying off. */
var POP_FADE = 0.45, LABEL_DUR = 1.8;
function popup(x, y, text, color, dur) {
  var d = dur || 0.95;
  pops.push({ x: x, y: y, t: text, c: color, life: d, max: d, vy: 40 / d });
}
function popAlpha(o) { return clamp(o.life / Math.min(POP_FADE, o.max), 0, 1); }

/* The hero's own words - the idle voice, «Ой, голова кружится!», «ОЙ! Я НЕ
   СПЛЮ!» - stay up long enough for a child to read: SAY_MIN s for «Мяу!»,
   SAY_PER_CHAR s more per letter, SAY_MAX s at most. Labels and scores keep
   popup()'s own, shorter timings. */
var SAY_MIN = 1.8, SAY_PER_CHAR = 0.07, SAY_MAX = 4.5;
/** Seconds a spoken line stays up. */
function sayDur(text) {
  return clamp(1.2 + SAY_PER_CHAR * text.length, SAY_MIN, SAY_MAX);
}
/** The hero says `text`, `ox` KW to the right of and `oy` KW above its feet.
    Returns how long the line stays up. */
function heroSay(text, color, ox, oy) {
  for (var i = pops.length - 1; i >= 0; i--)     // the new line replaces the old
    if (pops[i].say) pops.splice(i, 1);
  var d = sayDur(text);
  pops.push({ x: hop.x + KW * ox, y: hop.y - KW * oy, t: text, c: color,
              life: d, max: d, vy: 40 / d,
              say: true, ox: KW * ox, oy: -KW * oy });   // the offsets ride along
  return d;
}
/** The hero stops talking: its words fade out now, over the usual last POP_FADE s. */
function hushSay() {
  for (var i = 0; i < pops.length; i++)
    if (pops[i].say) pops[i].life = Math.min(pops[i].life, POP_FADE);
}
/** Floating text's size and font - one place for the draw loop and sayLayout. */
function popFontPx() { return Math.round(Math.max(15, KW * 0.42)); }
function popFont() {
  return '800 ' + popFontPx() + 'px ' +
    '"Avenir Next Rounded","Trebuchet MS","Segoe UI",system-ui,sans-serif';
}
/** Where a spoken line is drawn (drawing units, inside the hero-plane zoom):
    nudged inside the screen edges, and split in two at the space nearest the
    middle if it is still too wide. A dash stays at the end of the first line. */
function sayLayout(o) {
  ctx.font = popFont();
  var pad = 8 / Z;                               // 8 screen px from each edge
  var left = VW / 2 - VW / (2 * Z) + pad, right = VW / 2 + VW / (2 * Z) - pad;
  var lines = [o.t], w = ctx.measureText(o.t).width;
  if (w > right - left) {
    var mid = o.t.length / 2, cut = -1;
    for (var i = 1; i < o.t.length - 1; i++) {
      if (o.t.charAt(i) !== ' ' || o.t.charAt(i + 1) === '—') continue;
      if (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid)) cut = i;
    }
    if (cut > 0) {
      lines = [o.t.slice(0, cut), o.t.slice(cut + 1)];
      w = Math.max(ctx.measureText(lines[0]).width, ctx.measureText(lines[1]).width);
    }
  }
  var half = w / 2, x = o.x - camX;
  x = w > right - left ? (left + right) / 2 : clamp(x, left + half, right - half);
  return { x: x, lines: lines, w: w, lh: popFontPx() * 1.15 };
}

/** Called after every score change: the full bar opens the finish. */
function checkFinishCue() {
  if (clean >= 1 && !finishCued) {
    finishCued = true;
    popup(hop.x, hop.y - KW * 2.8, i18n.t('popups.finishAhead'), '#ffd44a', LABEL_DUR);
    sparkle(hop.x, hop.y - KW, '#ffd44a');
    audio.sndPerfect();
  }
}
