'use strict';

/* ==========================================================================
   11. Rendering. The whole palette is a blend between "polluted" and
       "restored", driven by cleanShown - the before/after is the background.
   ========================================================================== */
var P = {};
function palette() {
  var c = cleanShown;
  P.skyTop   = mix('#6f6f86', '#2f9fe8', c);
  P.skyMid   = mix('#9b98a6', '#8fd6fa', c);
  P.skyLow   = mix('#c9bfb0', '#d8f3ff', c);
  P.horizon  = mix('#d7b98f', '#fff0cf', c);
  P.sun      = mix('#e8d9a4', '#fff3c4', c);
  P.cloud    = mix('#a9a6b2', '#ffffff', c);
  P.cloudSh  = mix('#a89d84', '#d9e9f6', c);
  P.cloudHi  = mix('#e2d8bf', '#ffffff', c);
  P.ridge    = mix('#8e8c9c', '#9fd0ea', c);
  P.far      = mix('#7f8a7a', '#7cc9a0', c);
  P.near     = mix('#66705c', '#4fb574', c);
  P.city     = mix('#5a5866', '#6fa88c', c);
  P.sludgeHi = mix('#56644f', '#4fc6cf', c);
  P.sludgeMid= mix('#3b4a3c', '#2a8fa0', c);
  P.sludgeLo = mix('#26302a', '#17505c', c);
  P.foam     = mix('#8a7a56', '#bff0e4', c);
  P.waveHi   = mix('#a8976a', '#e6fbff', c);
  P.rock     = mix('#857a6a', '#7c8c72', c);
  P.rockEdge = mix('#6f6556', '#687a60', c);
  P.moss     = mix('#57bf55', '#5fd35a', c);
  P.mossHi   = mix('#7ee06a', '#9cf27d', c);
  P.glow     = '#ffd873';
  P.day      = lerp(1, 0.5, c);                  // lights dim in full sun
  P.rim      = mix('#2b2a38', '#1f3b3a', c);
  P.shadow   = colA(mix('#1e1c28', '#14323c', c), lerp(0.35, 0.25, c));
  if (night > 0.01) {                            // 8b: the menu's secret night
    for (var nk in NIGHT) P[nk] = mix(P[nk], NIGHT[nk], night);
  }
  if (P.rim !== cssRim) {                        // HUD borders track the palette
    cssRim = P.rim;
    document.documentElement.style.setProperty('--rim', colA(P.rim, 0.5));
  }
}
var cssRim = '';

/* Atmospheric depth: layers mix toward the horizon colour by their depth
   z (0 = at the viewer, 1 = hero plane). Stronger while the air is dirty. */
function hazeAmt(z) { return (1 - z) * lerp(0.55, 0.30, cleanShown); }
function haze(hex, z) { return mix(hex, P.horizon, hazeAmt(z)); }

/** The sun's disc: high on the right by day. At the secret night it sinks
   and fades right out, leaving its corner to the moon. */
function sunPos() {
  return { x: VW * 0.82, y: VH * 0.14 + night * VH * 0.34,
           r: Math.max(26, VW * 0.045) * (1 + 0.38 * sunBoost), a: 1 - night };
}

function drawSky() {
  var g = ctx.createLinearGradient(0, 0, 0, groundY);
  g.addColorStop(0, P.skyTop);
  g.addColorStop(0.55, P.skyMid);
  g.addColorStop(1, P.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VW, groundY + 1);

  /* warm haze where the sky meets the water */
  var hg = ctx.createLinearGradient(0, groundY - VH * 0.22, 0, groundY);
  hg.addColorStop(0, colA(P.horizon, 0));
  hg.addColorStop(1, colA(P.horizon, 0.30 + 0.12 * cleanShown));
  ctx.fillStyle = hg;
  ctx.fillRect(0, groundY - VH * 0.22, VW, VH * 0.22 + 1);

  var sun = sunPos(), sx = sun.x, sy = sun.y, sr = sun.r;   // 8b: it can set
  /* the halo breathes: a slow swell of its reach and warmth, so even a still
     sky feels alive; the breathing only starts once the air is clearing */
  var breathe = REDUCED ? 0 : Math.sin(T * 0.5) * 0.5 + Math.sin(T * 0.31 + 1.2) * 0.5;
  var reach = (3.2 + 1.1 * sunBoost) * (1 + breathe * 0.05 * cleanShown);

  ctx.globalAlpha = clamp(0.35 + 0.4 * cleanShown + 0.28 * sunBoost + breathe * 0.05 * cleanShown, 0, 1) * sun.a;
  var halo = ctx.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * reach);
  halo.addColorStop(0, 'rgba(255,240,190,0.6)');
  halo.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = halo;
  ellF(ctx, sx, sy, sr * reach, sr * reach);
  ctx.globalAlpha = 1;

  if (sunBoost > 0.01) {                       // slow turning rays at the finish
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(T * 0.16);
    ctx.globalAlpha = 0.20 * sunBoost * (1 - night);
    ctx.fillStyle = '#fff0b4';
    for (var ry = 0; ry < 12; ry++) {
      ctx.rotate(TAU / 12);
      ctx.beginPath();
      ctx.moveTo(0, -sr * 1.25);
      ctx.lineTo(-sr * 0.16, -sr * (2.5 + 0.5 * sunBoost));
      ctx.lineTo(sr * 0.16, -sr * (2.5 + 0.5 * sunBoost));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  var sCol = sunBoost > 0 ? mix('#fff3c4', '#ffffff', sunBoost * 0.5) : P.sun;
  var disc = ctx.createRadialGradient(sx, sy - sr * 0.18, sr * 0.08, sx, sy, sr);
  disc.addColorStop(0, '#fffdf0');                 // hot centre, soft edge
  disc.addColorStop(0.6, sCol);
  disc.addColorStop(1, colA(sCol, 0.8));
  ctx.globalAlpha = sun.a;                         // gone by full night
  ctx.fillStyle = disc;
  ellF(ctx, sx, sy, sr, sr);
  ctx.globalAlpha = 1;

  if (night > 0.02) drawNightSky();                // 8b: stars, moon, the line
}

/** v10: the clean sky's hot-air balloon - where it is this frame, or null
    while the air is still dirty (and at the menu's secret night). It drifts
    right, a slow crossing per wrap, and never takes a tap. */
function balloonAt() {
  var a = clamp((cleanShown - 0.6) / 0.2, 0, 1) * (1 - night);
  if (a <= 0.01) return null;
  var span = VW * 2.6, w = Math.max(26, SU * 0.075);
  var x = VW * 0.3 - camX * 0.10 + T * 9;
  x = ((x + 200) % span + span) % span - 200;
  return { x: x, y: groundY * 0.30 + Math.sin(T * 0.5) * 4, w: w, a: a };
}

function drawClouds() {
  var span = VW * 2.6;

  /* high cirrus, almost still */
  for (var w = 0; w < cirrus.length; w++) {
    var q = cirrus[w];
    var qx = q.x - camX * 0.03;
    qx = ((qx + 260) % span + span) % span - 260;
    if (qx < -260 || qx > VW + 260) continue;
    sprC('cirrus', qx, q.y, 190 * q.s, { a: q.a });
  }

  /* the cumulus layer */
  for (var i = 0; i < clouds.length; i++) {
    var c = clouds[i];
    var x = c.x - camX * c.p;
    x = ((x + 300) % span + span) % span - 300;
    var u = 42 * c.s;
    if (x < -u * 3 || x > VW + u * 3) continue;
    var breathe = 1 + Math.sin(T * 0.45 + c.ph) * 0.022;
    var cy = c.y + Math.sin(T * c.bobS + c.ph) * c.bobA;
    sprC('cloud-' + (i % 3 + 1), x, cy, c.ext * u * 2.05 * breathe, { a: c.a });
  }

  /* v10: a hot-air balloon drifts over once the air is clean; it hangs from
     its envelope, so the sway pivots near the crown, not the basket */
  var bal = balloonAt();
  if (bal && bal.x > -bal.w * 2 && bal.x < VW + bal.w * 2)
    sprC('balloon', bal.x, bal.y, bal.w,
         { a: bal.a, rot: REDUCED ? 0 : Math.sin(T * 0.4) * 0.045 + Math.sin(T * 0.23 + 1.7) * 0.02, px: 0.5, py: 0.18 });

  /* birds come back once the air is properly clean */
  if (cleanShown > 0.6 && QUALITY >= 2) {
    var fOn = clamp((cleanShown - 0.6) / 0.4, 0, 1);
    ctx.globalAlpha = fOn * 0.75;
    ctx.strokeStyle = '#4a5a52';
    for (var f = 0; f < birds.length; f++) {
      var fl = birds[f];
      var fx = fl.x - camX * 0.13 - T * fl.spd;
      fx = ((fx + 300) % span + span) % span - 300;
      if (fx < -120 || fx > VW + 120) continue;
      var nf = Math.max(1, Math.ceil(fl.n * fOn));   // flock grows as air clears
      ctx.lineWidth = Math.max(1.2, 1.8 * fl.s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var bd = 0; bd < nf; bd++) {
        var bx = fx + bd * 15 * fl.s;
        var by = fl.y + Math.abs(bd - (nf - 1) * 0.5) * 8 * fl.s +
                 Math.sin(T * 0.7 + fl.ph + bd) * 3;
        var flap = Math.sin(T * 7 + fl.ph + bd * 0.8) * 3 * fl.s;
        ctx.moveTo(bx - 5 * fl.s, by + flap);
        ctx.quadraticCurveTo(bx, by - 2 * fl.s, bx + 5 * fl.s, by + flap);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

/** A hazy treeline far behind the works - the deepest layer before the sky. */
function drawDistantRidge() {
  var base = groundY - SU * 0.15;
  ctx.fillStyle = haze(P.ridge, 0.15);
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(-4, base + SU * 0.12);
  for (var sx = -4; sx <= VW + 24; sx += 24) {
    var wx = (camX * 0.02 + sx) * 0.0032;
    ctx.lineTo(sx, base - SU * 0.055 * (0.45 + 0.32 * Math.sin(wx)
               + 0.23 * Math.sin(wx * 2.3 + 1.7)));
  }
  ctx.lineTo(VW + 4, base + SU * 0.12);
  ctx.closePath();
  ctx.fill();

  if (cleanShown > 0.3) {                        // little pines dot the ridgeline
    ctx.globalAlpha = (cleanShown - 0.3) * 0.55;
    ctx.fillStyle = haze(mix(P.ridge, '#2e6541', 0.45), 0.15);
    for (var i = 0; i < 14; i++) {
      var px = ((i * 173 + 40 - camX * 0.02) % (VW + 140) + VW + 140) % (VW + 140) - 70;
      var wx2 = (camX * 0.02 + px) * 0.0032;
      var ry = base - SU * 0.055 * (0.45 + 0.32 * Math.sin(wx2)
                 + 0.23 * Math.sin(wx2 * 2.3 + 1.7));
      var ph = 5 + (i % 3) * 2.4;
      ctx.beginPath();
      ctx.moveTo(px - ph * 0.55, ry + 1);
      ctx.lineTo(px, ry - ph);
      ctx.lineTo(px + ph * 0.55, ry + 1);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  /* its base melts into the sky - aerial haze */
  var hz = ctx.createLinearGradient(0, base - SU * 0.09, 0, base + SU * 0.13);
  hz.addColorStop(0, colA(P.skyLow, 0));
  hz.addColorStop(1, colA(P.skyLow, 0.8));
  ctx.fillStyle = hz;
  ctx.fillRect(0, base - SU * 0.09, VW, SU * 0.23);
}

/** A rising column of puffs: dark smoke from stacks, pale steam from towers. */
function drawPlume(x, y, u, amount, seed, color, rise, drift, speed) {
  if (amount <= 0.02) return;
  ctx.fillStyle = color;
  /* a dense wisp hugging the stack mouth anchors the column to its source */
  ctx.globalAlpha = amount * 0.5;
  ellF(ctx, x, y - u * 0.04, u * 0.17, u * 0.12);
  for (var k = 0; k < 24; k++) {
    var ph = (T * speed + seed + k / 24) % 1;
    var e = ph * ph;                             // drift accelerates downwind
    var py = y - ph * rise;
    var wob = ph * u * 0.38;                     // straight at the lip, sways aloft
    var px = x + Math.sin(ph * 2.6 + seed * 2 + k * 0.5) * wob + e * drift;
    var r = u * (0.14 + ph * 0.46);              // puffs overlap into a column
    ctx.globalAlpha = amount * (1 - ph) * (1 - ph * 0.5) * 0.34;
    ellF(ctx, px, py, r, r * (0.86 + ph * 0.10));
  }
  ctx.globalAlpha = 1;
}

/** A wind turbine that fades in and spins as the land recovers. */
function drawTurbine(x, base, u, amount, speed, hz) {
  if (amount < 0.04) return;
  var th = u * 2.5;
  sprB('turbine-tower', x, base, th * 0.375, { a: amount, haze: hz });
  var bs = u * 3.1;
  /* the wind gusts: a slow swell and a slower one, phased by where the tower
     stands so no two turbines ever turn in step; a turbine still fading in
     is still spinning up, so it turns slower than a full-grown one */
  var gust = Math.sin(T * 0.45 + x * 0.013) * 0.5 + Math.sin(T * 0.13 + x * 0.007) * 0.3;
  var ramp = 0.25 + 0.75 * amount;
  spr('turbine-blades', x - bs / 2, base - th - bs / 2, bs, bs,
      { a: amount, rot: (T * 1.1 + gust) * (speed || 1) * ramp, haze: hz });
}

/** A pair of solar panels that fade in as energy is saved. */
function drawSolar(x, base, u, amount, hz) {
  if (amount < 0.2) return;
  var a = clamp((amount - 0.2) * 1.6, 0, 1);
  sprB('solar-panel', x, base, u * 1.3, { a: a, haze: hz });
  sprB('solar-panel', x + u * 1.25, base, u * 1.3, { a: a, haze: hz });
}

/** A hazier, smaller band further back - depth without extra detail.
    The pylons live here too (z = 0.25): shorter, two thin wires. */
/* pylon sprite is 40x120: never crowd pylons closer than 4 widths */
function pylonStep() { return Math.max(VW * 0.55, SU * 0.22 / 3 * 4); }
/** Screen x of every pylon the power line needs this frame, left → right.
   The loop runs one pylon past the right edge so the last wire always
   leaves the screen instead of ending in mid-air. */
function pylonXs() {
  var par = 0.035, pstep = pylonStep(), out = [];
  for (var k = Math.floor((camX * par - 90) / pstep);
       k * pstep - camX * par < VW + 90 + pstep; k++)
    out.push(k * pstep - camX * par);
  return out;
}

function drawFarWorks() {
  var par = 0.035, base = groundY - SU * 0.058, span = VW * 1.7;
  var hz = hazeAmt(0.25);
  var fade = 0.30 + 0.14 * (1 - cleanShown);
  for (var i = 0; i < 11; i++) {
    var x = i * (span / 11) + 26 - camX * par;
    x = ((x + 220) % span + span) % span - 220;
    if (x < -200 || x > VW + 200) continue;
    var u = SU * 0.026 * (0.78 + (i % 3) * 0.24);
    var tower = i % 3 === 0;
    sprB(tower ? 'farwork-1' : 'farwork-2', x + u, base, u * (tower ? 2.0 : 2.6),
         { a: fade, haze: hz });
  }

  /* power lines feeding the town: pulses hurry while demand is high */
  var ph = SU * 0.22, pw = ph / 3;               // pylon sprite is 40x120
  var pstep = pylonStep();
  var pulseV = 0.25 + 0.75 * (1 - cleanShown);
  var prev = null, xs = pylonXs();
  for (var k = 0; k < xs.length; k++) {
    var px2 = xs[k];
    sprB('pylon', px2, base, pw, { a: 0.85, haze: hz });
    var cur = [px2 - pw * 0.40, base - ph * 0.85,   // top crossarm, both tips
               px2 + pw * 0.40, base - ph * 0.85];
    if (prev) {
      ctx.strokeStyle = haze('#56625a', 0.25);
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var wn = 0; wn < 2; wn++) {
        var x1 = prev[wn * 2], y1 = prev[wn * 2 + 1];
        var x2 = cur[wn * 2], y2 = cur[wn * 2 + 1];
        var mx = (x1 + x2) / 2, my = Math.max(y1, y2) + pstep * 0.07;
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      /* bright pulses riding the wires, slowing as less energy is burned */
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = colA(P.glow, 0.85);
      for (var dn = 0; dn < 3; dn++) {
        var wn2 = (dn + k) % 2;                     // dots spread over the wires
        var xa = prev[wn2 * 2], ya = prev[wn2 * 2 + 1];
        var xb = cur[wn2 * 2], yb = cur[wn2 * 2 + 1];
        var cx = (xa + xb) / 2, cy = Math.max(ya, yb) + pstep * 0.07;
        var tt = (T * pulseV + dn / 3 + k * 0.37) % 1;
        var u1 = 1 - tt;
        ellF(ctx, u1 * u1 * xa + 2 * u1 * tt * cx + tt * tt * xb,
              u1 * u1 * ya + 2 * u1 * tt * cy + tt * tt * yb, 2.1, 2.1);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    prev = cur;
  }
}

/* Wide smog banks drifting between the ridge and the town while it's dirty. */
function drawSmog() {
  var amt = 0.25 * (1 - cleanShown);
  if (amt < 0.02) return;
  var span = VW * 1.9;
  for (var i = 0; i < 3; i++) {
    var y = groundY - SU * (0.17 - i * 0.045) + Math.sin(T * 0.10 + i * 2.0) * 5;
    var rw = VW * (0.45 + 0.10 * i), rh = SU * (0.030 + 0.007 * i);
    for (var b = 0; b < 2; b++) {
      var ph = ((T * (0.006 + i * 0.0022) + i * 0.37 + b * 0.53) % 1 + 1) % 1;
      var x = ph * span - span * 0.30;
      var a = amt * (0.55 + 0.30 * Math.sin(ph * Math.PI));
      var g = ctx.createRadialGradient(x, y, rh * 0.2, x, y, rw * 0.5);
      g.addColorStop(0, colA(P.cloud, a));
      g.addColorStop(1, colA(P.cloud, 0));
      ctx.fillStyle = g;
      ellF(ctx, x, y, rw * 0.5, rh);
    }
  }
}

/** Lit windows, pane by pane: a warm fill inside each sprite rect with its
   own brightness and flicker, the crossbar redrawn on top, and a faint halo
   that only shows while the smog is thick. Panes wink out one by one as
   lightOn falls past each pane's own threshold. */
function drawFactoryWindows(f, m, x, y, k, hz) {
  var n = m.panes.length;
  if (!n || f.lightOn <= 0.01) return;
  var y0 = 1e9, y1 = -1e9, j, p;
  for (j = 0; j < n; j++) {
    p = m.panes[j];
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1] + (p[3] || m.pane));
  }
  var grd = ctx.createLinearGradient(0, y + y0 * k, 0, y + y1 * k);
  grd.addColorStop(0, mix('#fff1c2', P.horizon, 0.3 * hz));
  grd.addColorStop(1, mix('#ffc75a', P.horizon, 0.3 * hz));
  var inset = m.frame[1] * 0.5;
  ctx.save();
  for (j = 0; j < n; j++) {
    if (f.lightOn <= f.po[j] * 0.85) continue;   // this pane already gave out
    p = m.panes[j];
    var pw = p[2] || m.pane, ph = p[3] || m.pane;
    var a = f.lightOn * f.pb[j] *
            (0.94 + 0.06 * Math.sin(T * TAU * f.ps[j] + f.pp[j]));
    if (a <= 0.01) continue;
    var rx = x + (p[0] + inset) * k, ry = y + (p[1] + inset) * k;
    var rw = (pw - inset * 2) * k, rh = (ph - inset * 2) * k;
    ctx.globalAlpha = clamp(a, 0, 1);
    ctx.fillStyle = grd;
    ctx.fillRect(rx, ry, rw, rh);
    /* the warm fill covered the sprite's own crossbar - put it back */
    ctx.globalAlpha = clamp(a, 0, 1) * 0.6;
    ctx.strokeStyle = m.frame[0];
    ctx.lineWidth = Math.max(0.6, k);
    ctx.beginPath();
    ctx.moveTo(rx + rw / 2, ry); ctx.lineTo(rx + rw / 2, ry + rh);
    ctx.moveTo(rx, ry + rh / 2); ctx.lineTo(rx + rw, ry + rh / 2);
    ctx.stroke();
    var ha = 0.12 * f.lightOn * (1 - cleanShown);
    if (ha > 0.005) {                            // a faint halo in the smog
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ha;
      ctx.fillStyle = P.glow;
      var pad = 1.5 * k;
      ctx.fillRect(rx - pad, ry - pad, rw + pad * 2, rh + pad * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.restore();
}

function drawFactory(f, x, base, u, body, trim, smoke, hz) {
  var m = FMETA[f.kind];
  if (!m) return;
  var ws = u * m.span, hs = ws / 2.1818;         // factory sprites are 480x220
  spr(m.spr, x, base - hs, ws, hs, { haze: hz });

  drawFactoryWindows(f, m, x, base - hs, ws / 480, hz);

  for (var st = 0; st < m.stacks.length; st++) {
    var s = m.stacks[st];
    drawPlume(x + s[0] * ws, base - hs + s[1] * hs, u, smoke * s[3],
              f.seed + st, s[2], u * s[4], u * s[5], s[6]);
  }

  if (m.beacon) {                                // the slow red pulse
    var bc = (Math.sin(T * 2.2 + f.seed) + 1) * 0.5;
    ctx.globalAlpha = 0.35 + bc * 0.65;
    ctx.fillStyle = '#ff5b4a';
    ellF(ctx, x + m.beacon[0] * ws, base - hs + m.beacon[1] * hs, u * 0.11, u * 0.11);
    ctx.globalAlpha = 1;
  }

  /* what replaces the smoke: a turbine, panels and a tree, in with the savings */
  drawTurbine(x + u * 4.2, base, u, cleanShown, 0, hz);
  drawSolar(x + u * 2.2, base, u, cleanShown, hz);
  if (cleanShown > 0.05) {
    sprB('shore-tree', x - u * 1.3, base, u * 1.15, { a: cleanShown, haze: hz });
  }
}

function drawSkyline() {
  var par = 0.07, base = groundY - SU * 0.062;
  var span = VW * 2.2;
  var smoke = 1 - cleanShown;
  var body = haze(P.city, 0.5);
  var trim = haze(mix('#4a4639', '#6b9a82', cleanShown), 0.5);
  var hz = hazeAmt(0.5);

  /* a low industrial terrace the factories stand on. Without it they hang
     in mid-air wherever the near hills dip below their feet. */
  var grd = ctx.createLinearGradient(0, base, 0, groundY + 4);
  grd.addColorStop(0, haze(mix(P.far, '#ffffff', 0.16), 0.5));  // skyline seam
  grd.addColorStop(0.3, haze(mix(P.far, P.city, 0.45), 0.5));
  grd.addColorStop(1, haze(mix(P.far, P.city, 0.75), 0.5));
  ctx.fillStyle = grd;
  ctx.fillRect(0, base, VW, groundY + 4 - base);

  for (var i = 0; i < factories.length; i++) {
    var f = factories[i];
    var x = f.x - camX * par;
    x = ((x + 320) % span + span) % span - 320;
    if (x < -300 || x > VW + 300) continue;
    drawFactory(f, x, base, SU * 0.040 * f.s, body, trim, smoke, hz);
  }
}

/** Shafts of light fanning down from the sun; they strengthen as it clears. */
function drawGodRays() {
  /* only once the air is properly clear, easing in over 0.7..1.0 */
  if (QUALITY < 2) return;
  var amt = clamp((cleanShown - 0.7) / 0.3, 0, 1) * 0.17 + 0.30 * sunBoost;
  if (amt < 0.02) return;
  ctx.save();
  ctx.translate(VW * 0.82, VH * 0.14);
  ctx.rotate(1.85 + Math.sin(T * 0.05) * 0.05);
  ctx.fillStyle = '#fff6d0';
  for (var i = 0; i < 6; i++) {
    ctx.rotate(0.19);
    ctx.globalAlpha = amt * (0.45 + 0.35 * Math.sin(T * 0.35 + i * 1.7));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-VH * 0.05, VH * 1.6);
    ctx.lineTo(VH * 0.09, VH * 1.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawMotes() {
  var span = VW * 2;
  /* the same pool reads as falling grey ash while dirty, rising warm
     pollen once clean - or, all through the New Year week (8b/C3), snow */
  var up = cleanShown > 0.5;
  var snow = isNewYear();
  /* the snowfall rides on the cleanup: a blizzard over the filthy world that
     thins as the air clears, and is fully over once the sun is out again */
  var snowI = snow ? clamp(1 - cleanShown, 0, 1) : 0;
  var snowN = Math.ceil(motes.length * snowI);
  ctx.fillStyle = snow ? '#ffffff' : mix('#9a9aa2', '#ffe9a3', cleanShown);
  for (var i = 0; i < motes.length; i++) {
    if (QUALITY < 2 && (i & 1)) continue;          // lean tiers run half the motes
    if (snow && i >= snowN) continue;              // the shower thins out
    var m = motes[i];
    var x = m.x - camX * 0.5;
    x = ((x + 100) % span + span) % span - 100;
    if (x < -20 || x > VW + 20) continue;
    if (snow) {
      /* a lazy snowfall: big flakes sink faster and read closer, small ones
         hang back; each fades in under the sky's edge and melts away just
         above the water, and reduced motion drops the sideways sway */
      var track = groundY + 28;                          // fall line, top to water
      var fy = (m.ph * track + T * (26 + m.s * 20)) % track - 16;
      var sx = x + (REDUCED ? 0 : Math.sin(T * m.sp + m.ph * TAU) * (5 + m.s * 5));
      ctx.globalAlpha = (0.55 + m.s * 0.15) * (0.3 + 0.7 * snowI) *
        clamp((fy + 4) / 26, 0, 1) * clamp((groundY - fy) / 34, 0, 1);
      ellF(ctx, sx, fy, m.s * 1.9, m.s * 1.9);
      continue;
    }
    var cyc = ((T * m.rise / (VH * 0.6)) + m.ph) % 1;
    var y = m.y + (up ? -1 : 1) * cyc * VH * 0.6 + Math.sin(T * m.sp + m.ph * TAU) * 9;
    ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.5;
    ellF(ctx, x, y, m.s, m.s);
  }
  ctx.globalAlpha = 1;
}

/** The nearest layer of all - big, soft, and faster than everything behind. */
/** v10.3: the foreground reeds' size (before each reed's own scale).
    Every screen with VW >= VH keeps the v10 rule exactly (groundY >= 0.66 VH
    there); an upright phone has a tall water band, so the reeds grow with
    it and the bottom corners stay framed. */
function reedU() {
  return clamp(Math.max(Math.min(VW, VH) * 0.117, (VH - groundY) * 0.30), 36, 99);
}

function drawForeground() {
  var span = VW * 2.2;
  var reedCol = mix(P.sludgeLo, P.near, 0.35);   // reeds sit in the water colour
  for (var i = 0; i < fg.length; i++) {
    var f = fg[i];
    var x = f.x - camX * 1.35;
    x = ((x + 320) % span + span) % span - 320;
    if (x < -180 || x > VW + 180) continue;
    var u = reedU() * f.s;
    var base = VH + u * 0.1;
    var sway = Math.sin(T * 0.9 + f.ph) * 0.05;
    /* they frame the bottom corners: full strength at the edges, a ghost
       in the middle where the action reads */
    var edge = Math.min(1, Math.abs(x - VW / 2) / (VW * 0.30));
    sprB(f.kind === 0 ? 'fg-grass' : 'fg-cattails', x, base, u,
         { a: f.a * (0.35 + 0.65 * edge), rot: sway, px: 0.5, py: 1,
           haze: { amt: 0.78, col: reedCol } });
  }
}

/** How strongly a street lamp's light is drawn - cone, halo and bulb all
    ride on it. Only lightOn drives it, so a lamp that is off is dark. */
function streetLampGlow(o) { return 0.46 * o.lightOn; }

function drawShore() {
  var par = 0.32, span = VW * 1.9;
  var base = groundY - SU * 0.040;
  var hz = hazeAmt(0.8);

  for (var i = 0; i < shore.length; i++) {
    var o = shore[i];
    var x = o.x - camX * par;
    x = ((x + 240) % span + span) % span - 240;
    if (x < -140 || x > VW + 140) continue;
    var u = SU * 0.055 * o.s;
    var sway = Math.sin(T * 0.8 + o.seed) * 0.04;

    if (o.kind === 'lamp') {
      var lampGlow = streetLampGlow(o);
      var lw = u * 0.95, lh = lw * 160 / 90;
      sprB('shore-lamp', x + lw * 0.345, base, lw, { haze: hz, lit: o.lightOn });
      var hx = x + lw * 0.401, hy = base - lh * 0.79;
      if (lampGlow > 0.005) {
        /* a cone of light pooling on the ground */
        ctx.globalCompositeOperation = 'lighter';
        var cg = ctx.createLinearGradient(0, hy, 0, base);
        cg.addColorStop(0, colA(P.glow, lampGlow * 0.9));
        cg.addColorStop(1, colA(P.glow, 0));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(hx - u * 0.08, hy + u * 0.04);
        ctx.lineTo(hx + u * 0.42, base);
        ctx.lineTo(hx - u * 0.44, base);
        ctx.closePath();
        ctx.fill();
        /* a soft radial halo around the lamp head */
        var gl2 = ctx.createRadialGradient(hx, hy, u * 0.02, hx, hy, u * 0.52);
        gl2.addColorStop(0, colA(P.glow, Math.min(1, lampGlow * 1.76)));
        gl2.addColorStop(1, colA(P.glow, 0));
        ctx.fillStyle = gl2;
        ellF(ctx, hx, hy, u * 0.52, u * 0.38);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fff0b8';                 // the bulb itself
        ctx.globalAlpha = o.lightOn;
        ellF(ctx, hx, hy, u * 0.075, u * 0.05);
        ctx.globalAlpha = 1;
      }

    } else if (o.kind === 'tree') {
      sprB('shore-tree', x, base, u * 1.25, { rot: sway, px: 0.5, py: 1, haze: hz });
    } else if (o.kind === 'pine') {
      sprB('shore-pine', x, base, u * 0.95, { rot: sway * 0.6, px: 0.5, py: 1, haze: hz });
    } else if (o.kind === 'bush') {
      sprB('shore-bush', x, base, u * 0.9, { haze: hz });
    } else if (o.kind === 'bench') {
      sprB('shore-bench', x, base, u * 1.05, { haze: hz });
    } else {                                       // a pair of poles and a wire
      var wp = u * 1.82, wh = wp * 150 / 180;
      sprB('shore-poles', x + wp * 0.411, base, wp, { haze: hz });
      ctx.fillStyle = haze('#3f4a42', 0.8);        // three birds sitting on it
      for (var bd = 0; bd < 3; bd++) {
        var q = 0.28 + bd * 0.22;
        var fx = 0.089 + q * 0.822;
        var bxx = x + wp * 0.411 - wp / 2 + fx * wp;
        var byy = base - wh + wh * (24 + 18 * 4 * q * (1 - q)) / 150 - u * 0.07;
        var hopb = Math.sin(T * 1.4 + bd * 2 + o.seed) > 0.93 ? -u * 0.05 : 0;
        ellF(ctx, bxx, byy + hopb, u * 0.055, u * 0.045);
        ellF(ctx, bxx + u * 0.04, byy - u * 0.04 + hopb, u * 0.03, u * 0.028);
      }
    }
  }

}

function drawHills(par, amp, base, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VH);
  for (var sx = 0; sx <= VW + 18; sx += 18) {
    var wx = (camX * par + sx) * 0.0042 + seed;
    ctx.lineTo(sx, base - amp * (0.52 + 0.32 * Math.sin(wx)
               + 0.16 * Math.sin(wx * 2.7 + seed)
               + 0.10 * Math.sin(wx * 4.9 + seed * 2)));
  }
  ctx.lineTo(VW, VH);
  ctx.closePath();
  ctx.fill();

  /* a sunlit lip along the contour */
  ctx.strokeStyle = mix(color, '#ffffff', 0.16);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (var sx2 = 0; sx2 <= VW + 18; sx2 += 18) {
    var wx2 = (camX * par + sx2) * 0.0042 + seed;
    var y2 = base - amp * (0.52 + 0.32 * Math.sin(wx2)
             + 0.16 * Math.sin(wx2 * 2.7 + seed)
             + 0.10 * Math.sin(wx2 * 4.9 + seed * 2));
    if (sx2 === 0) ctx.moveTo(sx2, y2); else ctx.lineTo(sx2, y2);
  }
  ctx.stroke();
}

/** v10.3: oily slick i (0..4) this frame - world centre, x-radius and
    strength. Sized by the hero ruler U: an upright phone got flat plates
    two thirds of the screen wide. Only a trace stays once the water is clean. */
function slickAt(i) {
  var x = ((i * 233 - camX * 0.5) % (VW + 300) + VW + 300) % (VW + 300) - 150;
  return { x: x + Math.sin(T * 0.6 + i) * U * 0.25,
           y: groundY + U * (0.45 + (i % 3) * 0.5) + Math.sin(T * 0.4 + i * 1.3) * U * 0.04,
           rx: U * (0.7 + (i % 3) * 0.2) * (1 + Math.sin(T * 0.55 + i * 1.9) * 0.07),
           a: 0.30 * (1 - cleanShown * 0.8) };
}

function drawSludge() {
  var g = ctx.createLinearGradient(0, groundY, 0, VH);
  g.addColorStop(0, P.sludgeHi);
  g.addColorStop(0.38, P.sludgeMid);
  g.addColorStop(1, P.sludgeLo);
  ctx.fillStyle = g;
  ctx.fillRect(0, groundY, VW, VH - groundY);

  /* the sky's reflection: a crisp lighter band right under the surface */
  var bandC = mix(P.skyLow, P.sludgeHi, 0.5);
  var band = ctx.createLinearGradient(0, groundY, 0, groundY + 12);
  band.addColorStop(0, colA(bandC, 0.55));
  band.addColorStop(1, colA(bandC, 0));
  ctx.fillStyle = band;
  ctx.fillRect(0, groundY, VW, 12);

  /* the far surface catches the sky - a soft wide haze behind the band */
  var hz = ctx.createLinearGradient(0, groundY, 0, groundY + VH * 0.14);
  hz.addColorStop(0, colA(P.waveHi, 0.10));
  hz.addColorStop(1, colA(P.waveHi, 0));
  ctx.fillStyle = hz;
  ctx.fillRect(0, groundY, VW, VH * 0.14);

  /* v10.3: oily slicks - soft discs with a rainbow rim, flattened by the
     view; they dull as the land recovers */
  for (var i = 0; i < 5; i++) {
    var sl = slickAt(i);
    if (sl.a < 0.01) break;
    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.scale(1, 0.2);
    var og = ctx.createRadialGradient(0, 0, sl.rx * 0.15, 0, 0, sl.rx);
    og.addColorStop(0, colA('#63d1c0', sl.a * 0.45));
    og.addColorStop(0.55, colA('#63d1c0', sl.a));
    og.addColorStop(0.75, colA('#9d7be0', sl.a));
    og.addColorStop(0.9, colA('#ffd36b', sl.a * 0.6));
    og.addColorStop(1, colA('#9d7be0', 0));
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(0, 0, sl.rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* the surface itself moves: two soft sine crests slide along the waterline
     (a long swell one way, a short ripple the other) while light glints
     twinkle across the top hand of water - faint and oily while dirty,
     bright sparks once clean */
  if (!REDUCED) {
    var crestA = 0.10 + 0.22 * cleanShown;
    for (var wpass = 0; wpass < 2; wpass++) {
      var wlen = VW / (5 - wpass * 1.6);
      var wamp = 1.1 + wpass * 0.7;
      var wph = T * (0.9 + wpass * 0.5) * (wpass ? -1 : 1);
      ctx.beginPath();
      for (var wx = 0; wx <= VW + 8; wx += 8) {
        var wy = groundY + 1 + wpass * 3.5 +
                 Math.sin(wx / wlen * TAU + wph) * wamp;
        if (wx === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
      }
      ctx.strokeStyle = colA(P.waveHi, crestA * (0.5 - wpass * 0.18));
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    var gspan = VW + 160;
    ctx.fillStyle = P.waveHi;
    for (var gi = 0; gi < 16; gi++) {
      if (QUALITY < 2 && (gi & 1)) continue;
      var gs = wHash(gi * 13 + 5), gs2 = wHash(gi * 29 + 11), gs3 = wHash(gi * 47 + 7);
      var gx = ((gs * gspan + T * (6 + gs2 * 10) - camX * 0.5) % gspan + gspan) % gspan - 80;
      var gy = groundY + 3 + gs2 * VH * 0.09;
      var tw = Math.sin(T * (1.5 + gs3 * 2) + gs * TAU);
      if (tw <= 0) continue;
      var gw = U * (0.25 + gs3 * 0.5) * (0.6 + 0.4 * tw);
      ctx.globalAlpha = tw * (0.10 + 0.30 * cleanShown) * (1 - gs2 * 0.6);
      ellF(ctx, gx, gy, gw, Math.max(0.8, gw * 0.06));
    }
    ctx.globalAlpha = 1;
  }
}

/* v10: clear water comes alive. Little fish shadows glide under the surface
   and lily pads rest on it, fading in from 35% clean. Every slot is placed
   by wHash, never Math.random, so #shot scenes stay identical to v9. */
var PADS = 7, FISH = 4, PAD_W = [0.8, 1.0, 1.25];
var padsShown = 0, fishShown = 0, padRects = [];
function wHash(n) {
  var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function lifeA() { return clamp((cleanShown - 0.35) / 0.45, 0, 1); }
/** A water slot's x: scrolls with the camera at parallax `par`, drifts by
    `drift`, and wraps just outside what the hero-plane zoom Z shows. */
function wrapX(seed, par, drift) {
  var half = VW / (2 * Z) + U * 3, span = half * 2;
  return (((wHash(seed) * span + drift - camX * par) % span) + span) % span + VW / 2 - half;
}
function drawFish() {
  fishShown = 0;
  var a = lifeA();
  if (a <= 0.01 || QUALITY < 1) return;
  var band = VH - groundY;                          // the visible water strip
  ctx.fillStyle = colA('#0d3038', 0.22 * a);
  for (var i = 0; i < FISH; i++) {
    var f = 0.2 + 0.65 * wHash(i + 31);             // share of the visible band
    var dir = wHash(i + 41) < 0.5 ? -1 : 1;
    var x = wrapX(i + 61, 1 + f * 0.35, dir * T * U * (0.25 + 0.2 * wHash(i + 51)));
    var y = groundY + band * f / Z + Math.sin(T * 0.9 + i * 2) * U * 0.08;
    var L = U * (0.45 + 0.25 * wHash(i + 71));
    var wag = Math.sin(T * 6 + i) * 0.35;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);                              // head at +x, facing its way
    ellF(ctx, 0, 0, L * 0.5, L * 0.16);
    ctx.beginPath();                                // the tail wags
    ctx.moveTo(-L * 0.42, 0);
    ctx.lineTo(-L * 0.72, -L * (0.16 + wag * 0.1));
    ctx.lineTo(-L * 0.72, L * (0.16 - wag * 0.1));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    fishShown++;
  }
}
/** Pads live in the lower water band on stable world spots. A pad that would
    land on an island's keel — the hull narrows to a point with depth — is
    pushed sideways out of its cone, so pads always float on open water. */
function drawPads() {
  padsShown = 0; padRects.length = 0;
  var a = lifeA();
  if (a <= 0.01) return;
  var band = VH - groundY;                          // the visible water strip
  var half = VW / (2 * Z) + U * 1.2, span = half * 2;
  for (var i = 0; i < PADS; i++) {
    var f = 0.35 + 0.55 * wHash(i + 1);              // share of the visible band
    var name = i % 3 === 0 ? 'lily-pad-flower' : 'lily-pad';
    var w = U * PAD_W[i % 3] * (1 + f * 0.35), b = BIT[name];
    var h = b ? w / b.ar : w * 0.4;
    var hw = w * Z / 2, hh = h * Z / 2;
    var sy = groundY + band * f + Math.sin(T * 0.8 + i) * 1.5;
    if (sy - hh < groundY + 5) sy = groundY + 5 + hh; // top stays in the water
    if (sy + hh > VH - 2) sy = VH - 2 - hh;
    var y = groundY + (sy - groundY) / Z;
    var cx = wrapX(i + 11, 1, 0);
    for (var k = 0; k < stones.length; k++) {        // sidestep every keel
      var s = stones[k], hs = s.w * 1.10 * 170 / 240;
      var fp = (y - (stoneTop(s) - hs * 0.1294)) / (hs * 0.8706);
      if (fp <= 0 || fp > 1.02) continue;            // above/below the sprite
      var reach = islandHalfAt(s.w, fp) * 1.10 + w / 2 + U * 0.12;
      var dx = cx - (s.x - camX);
      if (Math.abs(dx) < reach) {
        cx = s.x - camX + (dx < 0 ? -reach : reach);
        if (cx > VW / 2 + half) cx -= span;
        if (cx < VW / 2 - half) cx += span;
      }
    }
    var sx = VW / 2 + (cx - VW / 2) * Z;
    sprC(name, cx, y, w, { flip: i % 2 === 1, a: a });
    if (sx + hw > 0 && sx - hw < VW) {
      padsShown++;
      padRects.push([sx - hw, sy - hh, sx + hw, sy + hh]);
    }
  }
}

/** A rainbow arching over the goal once it is reached. */
function drawRainbow() {
  if (!won || !finishStone || sunBoost < 0.02) return;
  var cx = finishStone.x - camX, cy = groundY + VH * 0.05;
  var R = VH * 0.62;
  var bands = ['#ff8f6b', '#ffc24a', '#ffe98a', '#8fe07a', '#7ad3e8', '#8fa8ee', '#c69bf0'];
  ctx.save();
  ctx.globalAlpha = 0.22 * sunBoost;
  ctx.lineWidth = Math.max(6, VH * 0.016);
  for (var i = 0; i < bands.length; i++) {
    ctx.strokeStyle = bands[i];
    ctx.beginPath();
    ctx.arc(cx, cy, R - i * ctx.lineWidth, Math.PI * 1.04, Math.PI * 1.96);
    ctx.stroke();
  }
  ctx.restore();
}

/** Bold rounded font sized so `text` never spills past `maxW`. */
function signFont(text, px, maxW) {
  var F = '"Avenir Next Rounded","Trebuchet MS","Segoe UI",system-ui,sans-serif';
  var size = Math.max(8, Math.round(px));
  ctx.font = '800 ' + size + 'px ' + F;
  var fit = ctx.measureText(text).width / maxW;
  if (fit > 1) ctx.font = '800 ' + Math.max(8, Math.floor(size / fit)) + 'px ' + F;
}

/** The goal: a flowering meadow with a tree, a signpost and a finish flag. */
function drawMeadow(s, px, top, w, h) {
  var hw = w * 0.5;

  if (won) {                                      // warm glow once it is reached
    ctx.save();
    ctx.globalAlpha = 0.22 * sunBoost;
    var gl = ctx.createRadialGradient(px, top - h, w * 0.1, px, top - h * 0.4, w * 0.85);
    gl.addColorStop(0, '#fff3b0');
    gl.addColorStop(1, 'rgba(255,243,176,0)');
    ctx.fillStyle = gl;
    ellF(ctx, px, top - h * 0.4, w * 0.85, w * 0.5);
    ctx.restore();
  }

  /* the school stands behind the meadow, part of the finish;
     its rooftop signboard is translated - school-be.svg says «Гімназія» */
  sprB(i18n.lang === 'be' ? 'school-be' : 'school', px + w * 0.02, top + h * 0.10, w * 0.8);

  /* solar panels on the gym roof, glinting once the sun wins */
  var sw8 = w * 0.8, sh8 = sw8 / 2;                   // school sprite is 480x240
  var sL = px + w * 0.02 - sw8 / 2, sT = top + h * 0.10 - sh8;
  for (var sp = 0; sp < 3; sp++) {
    sprB('solar-panel', sL + sw8 * (100 + sp * 25) / 480, sT + sh8 * 47 / 240,
         sw8 * 24 / 480);
  }
  if (won) {                                          // a glint sweeps the panels
    var gl8 = (T * 0.6) % 1;
    ctx.fillStyle = 'rgba(255,255,255,' + 0.5 * Math.sin(gl8 * Math.PI) + ')';
    ctx.fillRect(sL + sw8 * (96 + gl8 * 80) / 480, sT + sh8 * 38 / 240,
                 sw8 * 6 / 480, sh8 * 9 / 240);
  }

  /* the bank - a wide island sprite, its keel lost under the waterline */
  var ws = w * 1.04, hs = Math.max(h / 0.87, ws * 0.42);
  /* v10: meets the water like every island; scenery reflections shed
     first, so the bank mirrors only at QUALITY 2 */
  drawIslandBody('island-2', px - ws / 2, top - hs * 0.1294, ws, hs, 1, 0.6, 2);

  ctx.strokeStyle = 'rgba(255,255,255,0.5)';      // waterline: a crisp ring, no veil
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, groundY, hw * 0.94, Math.max(3, w * 0.02), 0, 0.1, Math.PI - 0.1);
  ctx.stroke();

  /* grass along the rim */
  for (var g = 0; g < 8; g++) {
    var gx = px - hw * 0.88 + (w * 0.88 / 7) * g;
    sprB('deco-grasstuft', gx, top + 3, w * 0.045,
         { rot: Math.sin(T * 1.5 + g * 0.7) * 0.05, px: 0.5, py: 1 });
  }

  /* cattails along both shores */
  for (var rd = 0; rd < 6; rd++) {
    var side = rd < 3 ? -1 : 1;
    var rx = px + side * (hw * 0.72 + (rd % 3) * w * 0.05);
    sprB('cattail', rx, top + 3, w * 0.035,
         { rot: Math.sin(T * 1.1 + rd) * 0.06, px: 0.5, py: 1 });
  }

  /* the tree */
  var tx = px - w * 0.30;
  sprB('meadow-tree', tx, top + 4, w * 0.17,
       { rot: Math.sin(T * 0.9) * 0.028, px: 0.5, py: 1 });

  /* fallen log and bushes */
  sprB('meadow-log', px + w * 0.09, top + 3, w * 0.13);
  sprB('meadow-bush', px - w * 0.08, top + 3, w * 0.11);
  sprB('meadow-bush', px + w * 0.26, top + 3, w * 0.10, { flip: true });

  /* flowers */
  for (var i = 0; i < s.flowers.length; i++) {
    var f = s.flowers[i];
    var nod = Math.sin(T * 1.7 + i) * 0.05;
    sprB(i % 2 ? 'flower' : 'deco-daisy', px + f.dx * w, top - f.dy * 0.5 + 2,
         f.r * (i % 2 ? 6.5 : 9), { rot: nod, px: 0.5, py: 1 });
  }

  /* stepping stones from the landing side */
  ctx.fillStyle = 'rgba(150,150,138,0.75)';
  for (var st2 = 0; st2 < 3; st2++) {
    ellF(ctx, px - hw * 0.62 + st2 * w * 0.10, top + 6 - st2 * 1.5, 9 - st2, 3.4);
  }

  /* a small turbine on the bank spins faster as the sun takes over */
  drawTurbine(px + w * 0.46, top + 3, w * 0.07, 1, 1 + 2 * sunBoost);

  /* signpost */
  var sgx = px + w * 0.15;
  var sgw = w * 0.13, sgh = sgw * 100 / 80;
  sprB('signpost', sgx, top + 2, sgw);

  ctx.fillStyle = '#3f7a45';
  signFont(i18n.t('signs.finish'), Math.max(11, w * 0.035), sgw * 0.68);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(i18n.t('signs.finish'), sgx, top + 2 - sgh + sgh * 0.21);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  /* finish flag, fluttering */
  sprB('flag', px + w * 0.40, top + 2, w * 0.12,
       { rot: Math.sin(T * 3) * 0.05, px: 0.13, py: 1 });

  /* petals drifting off the tree */
  for (var pe = 0; pe < 7; pe++) {
    var pt2 = (T * 0.17 + pe / 7) % 1;
    var ppx = tx + Math.sin(pt2 * 6 + pe) * 15 + pt2 * 26;
    var ppy = top - 60 + pt2 * 58;
    ctx.save();
    ctx.globalAlpha = (1 - pt2) * 0.85;
    ctx.translate(ppx, ppy);
    ctx.rotate(pt2 * 6 + pe);
    ctx.fillStyle = pe % 2 ? '#ffc7de' : '#fff0a8';
    ellF(ctx, 0, 0, 3.4, 2);
    ctx.restore();
  }

  /* butterflies and a bee */
  for (var b = 0; b < 3; b++) {
    var bx2 = px + Math.sin(T * (0.5 + b * 0.2) + b * 2) * w * 0.32 - w * 0.1;
    var by2 = top - 52 - b * 22 + Math.sin(T * (1.6 + b * 0.4)) * 7;
    var wing = Math.abs(Math.sin(T * 9 + b)) * 0.8 + 0.2;
    ctx.fillStyle = b % 2 ? '#ff9fc4' : '#ffd44a';
    ellF(ctx, bx2 - 4 * wing, by2, 4.4 * wing, 3.4);
    ellF(ctx, bx2 + 4 * wing, by2, 4.4 * wing, 3.4);
    ctx.fillStyle = '#6b4a2f';
    ellF(ctx, bx2, by2, 1.3, 3.0);
  }
  var bee = px + w * 0.2 + Math.sin(T * 1.9) * w * 0.16;
  var beeY = top - 20 + Math.sin(T * 3.1) * 9;
  ctx.fillStyle = '#ffd44a';
  ellF(ctx, bee, beeY, 3.4, 2.6);
  ctx.fillStyle = '#3d2a1d';
  ellF(ctx, bee + 1.4, beeY, 1.1, 2.4);
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#ffffff';
  ellF(ctx, bee - 0.5, beeY - 2.6, 2.6, 1.4);
  ctx.globalAlpha = 1;
}

/** Approximate half-width of an island sprite at depth fraction f. */
function islandHalfAt(w, f) {
  var hw = w * 0.5;
  if (f <= 0.62) return hw * lerp(0.98, 0.80, f / 0.62);
  return hw * lerp(0.80, 0.18, clamp((f - 0.62) / 0.38, 0, 1));
}

/**
 * The first island: a signpost and a jetty pointing the way to the first stone.
 */
function drawStartExtras(s, px, top, w, h) {
  /* the jetty, reaching out towards the first jump */
  var jx = px + w * 0.32, jw = w * 0.30;
  /* v10.3: its legs go under the water like the islands' keels, U/2 deep
     on every screen (sized by VH they sank 52 px on a tall phone); the
     mirror still shows only at QUALITY 2 */
  var jh = (groundY - top) + U * 0.5 + 8;
  drawIslandBody('jetty', jx, top - 5, jw, jh, 1, 0.5, 2);

  /* signpost pointing the way onward */
  var sgx = px + w * 0.22;
  var sgw = w * 0.30, sgh = sgw * 100 / 80;
  sprB('signpost', sgx, top + 2, sgw);
  ctx.fillStyle = '#3f7a45';
  signFont(i18n.t('signs.start'), Math.max(10, w * 0.052), sgw * 0.68);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(i18n.t('signs.start'), sgx, top + 2 - sgh + sgh * 0.21);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#5fc45c';                       // this way
  ctx.beginPath();
  ctx.moveTo(sgx + sgw * 0.24, top - 34);
  ctx.lineTo(sgx + sgw * 0.44, top - 29);
  ctx.lineTo(sgx + sgw * 0.24, top - 24);
  ctx.closePath();
  ctx.fill();
}

/* The running light a gadget throws: one warm halo (source-over, so it
   stays warm on a bright sky and never clips to white) plus a small hot
   core (the only lighter pass, capped at 0.5). Driven by LIGHT[kind]. */
function drawGadgetLight(G, x, base, h, g) {
  var L = LIGHT[G.kind];
  if (!L || g <= 0.01) return;
  var at = audio.lightAt(G, x, base, h), col = L.col || P.glow;
  if (L.halo) {
    var hr = L.halo.rx * h, vr = L.halo.ry * h;
    var hg = ctx.createRadialGradient(at.x, at.y, Math.min(hr, vr) * 0.15,
                                      at.x, at.y, Math.max(hr, vr));
    hg.addColorStop(0, colA(col, L.halo.a * P.day * g));
    hg.addColorStop(1, colA(col, 0));
    ctx.fillStyle = hg;
    ellF(ctx, at.x, at.y, hr, vr);
  }
  if (L.core) {
    var blink = G.kind !== 'charger' || Math.sin(T * 5 + G.ph) > 0;
    var ca = Math.min(L.core.a * P.day * g * (blink ? 1 : 0.15), 0.5);
    var cr = L.core.r * h;
    if (ca > 0.01 && cr > 0.5) {
      ctx.globalCompositeOperation = 'lighter';
      var cg = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, cr);
      cg.addColorStop(0, colA(col, ca));
      cg.addColorStop(1, colA(col, 0));
      ctx.fillStyle = cg;
      ellF(ctx, at.x, at.y, cr, cr);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

/* A gadget's light smearing down into the sludge: only real light sources
   (lamp, TV), painted in drawStone BEFORE the island's own reflection so
   the reflection lies on top - light in the water, not a beam over it. */
function drawGadgetStreak(s, px, top) {
  var G = s.gadget;
  if (!G || QUALITY < 2) return;
  var L = LIGHT[G.kind];
  if (!L || !L.streak) return;
  var g = G.glow;
  if (!G.on) g *= 0.5 + 0.5 * Math.abs(Math.sin(T * 40));
  else g *= 0.9 + 0.1 * Math.sin(T * TAU * 1.2 + G.ph);
  if (g <= 0.01) return;
  var h = audio.gadgetH(G.kind);
  var at = audio.lightAt(G, px + G.dx * s.w, top + 2, h);
  var a = L.streak * P.day * g, col = L.col || P.glow;
  var sg = ctx.createLinearGradient(0, groundY + 2, 0, groundY + h * 1.1);
  sg.addColorStop(0, colA(col, a));
  sg.addColorStop(1, colA(col, 0));
  ctx.fillStyle = sg;
  var swx = at.x + Math.sin(T * 2.2 + G.ph) * 2.5, hw = h * 0.08;
  ctx.beginPath();
  ctx.moveTo(swx - hw, groundY + 2);
  ctx.lineTo(swx + hw, groundY + 2);
  ctx.lineTo(swx + hw * 0.32, groundY + h * 1.1);
  ctx.lineTo(swx - hw * 0.32, groundY + h * 1.1);
  ctx.closePath();
  ctx.fill();
}

/**
 * A lamp left burning on an island: a warm halo and rays while it is on,
 * a cold grey bulb once someone has landed and clicked it off.
 */
function drawLamp(s, G, x, base, h, g) {
  var lw = h * 0.4, bx = x, by = base - h * 0.83, br = lw * 0.275;

  if (g > 0.01) {
    /* a warm pool on the grass, clipped to the island's top ellipse so it
       never paints the rock sides */
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(s.x - camX, base - 1, s.w * 0.54, s.w * 0.06, 0, 0, TAU);
    ctx.clip();
    ctx.fillStyle = colA(P.glow, 0.12 * P.day * g);
    ellF(ctx, x, base - 1, lw * 1.6, lw * 0.32);
    ctx.restore();
    /* a crown of rays turning slowly around the bulb: this one is ON */
    ctx.strokeStyle = colA(P.glow, 0.6 * P.day * g);
    ctx.lineWidth = Math.max(1.4, br * 0.28);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var r = 0; r < 6; r++) {
      var a = T * 0.45 + G.ph + r * TAU / 6;
      var r0 = br * 1.5, r1 = br * (2.1 + 0.2 * Math.sin(T * 4 + r + G.ph));
      ctx.moveTo(bx + Math.cos(a) * r0, by + Math.sin(a) * r0);
      ctx.lineTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1);
    }
    ctx.stroke();
  }

  /* body + grey bulb always; the lit warm bulb rides on top at alpha g */
  sprB('island-lamp', x, base, lw, { lit: g });

  /* the switch on the pole: lever up while the light burns */
  var sw = lw * 0.36, sh = h * 0.12, sx = x - sw / 2, sy = base - h * 0.44;
  ctx.fillStyle = '#eef2ea';
  fillRR(ctx, sx, sy, sw, sh, sw * 0.25);
  ctx.fillStyle = G.on ? '#e0a33a' : '#6f8a73';
  fillRR(ctx, sx + sw * 0.3, sy + sh * (G.on ? 0.14 : 0.5), sw * 0.4, sh * 0.36, sw * 0.1);
}

/** Common set-up for anything left running, then the kind's own drawing. */
function drawGadget(s, px, top) {
  var G = s.gadget, h = audio.gadgetH(G.kind);
  var x = px + G.dx * s.w, base = top + 2;
  var wk = G.wake === undefined ? 1 : G.wake;              // asleep in the menu
  var g = G.glow * wk;                                     // 1 running, 0 off
  if (!G.on) g *= 0.5 + 0.5 * Math.abs(Math.sin(T * 40));  // it stutters out
  else g *= 0.9 + 0.1 * Math.sin(T * TAU * 1.2 + G.ph);    // 1.2 Hz pulse
  drawGadgetLight(G, x, base, h, g);           // light from the real source
  /* the switch-off moment: flash, a little pop, a click-spark ring */
  var pp = !G.on && G.offT ? T - G.offT : 9;
  var pop = (!REDUCED && pp < 0.18) ? 1 + 0.15 * Math.sin(Math.PI * pp / 0.18) : 1;
  ctx.save();
  if (pop !== 1) {
    ctx.translate(x, base);
    ctx.scale(pop, pop);
    ctx.translate(-x, -base);
  }
  if (G.kind === 'lamp') drawLamp(s, G, x, base, h, g);
  else if (G.kind === 'tv') drawTV(G, x, base, h, g);
  else if (G.kind === 'charger') drawCharger(G, x, base, h, g);
  else if (G.kind === 'iron') drawIron(s, G, x, base, h, g);
  else if (G.kind === 'garland') drawGarland(G, x, base, h, g);
  else drawFan(G, x, base, h, g);
  ctx.restore();

  if (!REDUCED && pp < 0.22) {                          // flash + click ring
    var at = audio.lightAt(G, x, base, h);
    if (pp < 0.12) {                                    // white flash disc
      var fg2 = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, h * 0.5);
      fg2.addColorStop(0, 'rgba(255,255,255,' +
                       (0.5 * P.day * (1 - pp / 0.12)) + ')');
      fg2.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fg2;
      ellF(ctx, at.x, at.y, h * 0.5, h * 0.5);
    }
    ctx.globalAlpha = (1 - pp / 0.22) * 0.8;            // the "click" spark ring
    ctx.strokeStyle = P.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(at.x, at.y, 4 + (pp / 0.22) * h * 0.55, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /* just switched off: a small grey check puff floats up for a beat */
  if (!G.on && G.offT && T - G.offT < 0.45) {
    var pp = (T - G.offT) / 0.45;
    ctx.save();
    ctx.globalAlpha = (1 - pp) * 0.9;
    var py = base - h * 0.55 - pp * h * 0.3;
    ctx.fillStyle = '#eef2ea';
    ellF(ctx, x, py, Math.max(7, h * 0.13), Math.max(7, h * 0.13));
    ctx.fillStyle = '#5f7a63';
    ctx.font = '800 ' + Math.max(9, Math.round(h * 0.13)) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓', x, py + 1);
    ctx.restore();
  }
}

/** A TV playing to nobody: a flickering colour screen; off, it collapses to a line. */
function drawTV(G, x, base, h, g) {
  var w = h;                                               // sprite is square
  /* the picture lives in the lit layer; the flicker is just its alpha */
  var flick = G.on ? 0.82 + 0.18 * Math.sin(T * 9 + G.ph * 3) : 1;
  sprB('gadget-tv', x, base, w, { lit: g * flick });
  var sx = x - w / 2 + w * 0.167, sw = w * 0.55,
      sy = base - h + h * 0.475, sh = h * 0.45;            // mid-screen
  if (!G.on && G.glow > 0) {                               // the old CRT "blip"
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = G.glow;
    ctx.fillRect(x - sw * 0.5 * G.glow, sy + sh / 2 - 1, sw * G.glow, 2);
    ctx.globalAlpha = 1;
  }
  if (G.glow <= 0.01) {                        // off: glass, not a void
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, h * 0.025);
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + w * 0.63, base - h + h * 0.32);
    ctx.lineTo(x - w / 2 + w * 0.35, base - h + h * 0.60);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** A charger left in a socket: blinking LED; off, the plug sits pulled out. */
function drawCharger(G, x, base, h, g) {
  var w = h * 40 / 70;
  /* the LED is in the lit layer - blinking just gates its alpha */
  var blink = G.on && Math.sin(T * 5 + G.ph) > 0;
  sprB('gadget-charger', x, base, w, { lit: g * (blink ? 1 : 0.15) });
  var cx = x, cy = base - h + h * 0.243, out = (1 - G.glow) * w * 0.55;
  ctx.fillStyle = '#f4f6f2';                               // the plug
  fillRR(ctx, cx - w * 0.16 + out, cy - w * 0.14, w * 0.32, w * 0.28, 3);
  ctx.strokeStyle = '#4e6350';                             // its cable to the grass
  ctx.lineWidth = Math.max(1.2, w * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx + out + w * 0.16, cy);
  ctx.quadraticCurveTo(cx + out + w * 0.6, cy + h * 0.3, cx + w * 0.4, base - 1);
  ctx.stroke();
}

/** 8b/B7: the forgotten iron, parked upright on its heel - hot while on,
   steaming faintly off the soleplate (its right edge) once off. */
function drawIron(s, G, x, base, h, g) {
  var w = h * 44 / 64;
  sprB('gadget-iron', x, base, w, { lit: g });
  if (!G.on && G.offT && T - G.offT < 1.1) {          // a wisp of cooling steam
    var st = T - G.offT;
    ctx.globalAlpha = (1 - st / 1.1) * 0.55;
    ctx.fillStyle = '#eef4f6';
    ellF(ctx, x + w * (0.44 + st * 0.10), base - h * (0.50 + st * 0.35),
         w * 0.12 * (1 + st), w * 0.085 * (1 + st));
    ellF(ctx, x + w * (0.40 + st * 0.06), base - h * (0.74 + st * 0.30),
         w * 0.09 * (1 + st), w * 0.065 * (1 + st));
    ctx.globalAlpha = 1;
  }
}

/** 8b/C3: a string of lights on two poles - the New Year stand-in for a
   lamp. All the colour lives in the lit layer; off, it is just dark bulbs. */
function drawGarland(G, x, base, h, g) {
  sprB('gadget-garland', x, base, h * 56 / 64, { lit: g });
}

/** A fan spinning in an empty room: blades coast to a stop after the click. */
function drawFan(G, x, base, h, g) {
  var w = h * 50 / 80;
  sprB('gadget-fan', x, base, w, { lit: g });
  var cx = x, cy = base - h + h * 0.30, r = w * 0.34;
  /* blades: the real 3 plus three ghost copies trailing behind while it
     spins - cheap motion blur that reads "running" at a glance */
  var blur = clamp(G.speed, 0, 1);
  ctx.fillStyle = 'rgba(200,232,240,1)';
  for (var b = 0; b < 3; b++) {
    for (var gh = 3; gh >= 0; gh--) {
      var a = G.spin + b * TAU / 3 - gh * 0.12 * blur;
      ctx.globalAlpha = gh === 0 ? 0.9 : (0.30 - gh * 0.075) * blur;
      if (ctx.globalAlpha <= 0.01) continue;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ellF(ctx, r * 0.5, 0, r * 0.5, r * 0.22);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#37473c';                               // the hub
  ellF(ctx, cx, cy, r * 0.22, r * 0.22);
  if (G.speed > 0.3) {                         // short wind strokes ahead
    ctx.strokeStyle = 'rgba(255,255,255,' + 0.35 * G.speed + ')';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var l = 0; l < 3; l++) {
      var ly = cy - r * 0.6 + l * r * 0.6,
          lx = cx + r * 1.15 + ((T * 60 + l * 17) % (r * 1.5));
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo(lx + r * 0.28, ly - r * 0.10, lx + r * 0.55, ly);
    }
    ctx.stroke();
  }
}

/** A yellow-and-black caution band on the grass: exactly where not to land. */
function drawCaution(x0, x1, y, a) {
  var h = 4, step = 7;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.beginPath();
  ctx.rect(x0, y - h / 2, x1 - x0, h);
  ctx.clip();
  ctx.fillStyle = '#ffd44a';
  ctx.fillRect(x0, y - h / 2, x1 - x0, h);
  ctx.fillStyle = '#20303a';
  for (var sx = x0 - h; sx < x1; sx += step) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h / 2);
    ctx.lineTo(sx + h, y - h / 2);
    ctx.lineTo(sx + h + step / 2, y - h / 2);
    ctx.lineTo(sx + step / 2, y + h / 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** One jagged little spark, `len` long, heading along angle `ang`. */
function zigzag(x, y, len, ang) {
  var c = Math.cos(ang), s = Math.sin(ang);
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (var i = 1; i <= 3; i++) {
    var d = len * i / 3, o = (i % 2 ? 1 : -1) * len * 0.25;
    ctx.lineTo(x + c * d - s * o, y + s * d + c * o);
  }
  ctx.stroke();
}

/**
 * An overloaded power strip on the island's near edge - the part you must
 * not land on. Live while its gadget runs: red switch, sparks at the
 * sockets. It goes quiet once that gadget is switched off.
 */
function drawPowerStrip(s, px, top) {
  var cx = px + s.stripX, sr = s.strip;
  var W = B * 0.9, H = W * 50 / 80;                  // sprite is 80x50
  var live = s.stripLive;
  var L = cx - W / 2, Tp = top + 3 - H;              // sprite's top-left corner
  var near = phase === 'air' && hop.y < top &&       // someone is sailing over it
             Math.abs(hop.x - (s.x + s.stripX)) < sr * 4;

  drawCaution(cx - sr, cx + sr, top + 4, 0.55 + 0.45 * live);  // on the grass lip, in front
  sprB('power-strip', cx, top + 3, W);

  /* red contact glow bleeding onto the grass: danger reads at any zoom */
  if (live > 0.02) {
    ctx.globalCompositeOperation = 'lighter';
    var rg = ctx.createRadialGradient(cx, top + 2, 0, cx, top + 2, W * 0.85);
    rg.addColorStop(0, 'rgba(255,91,74,' + 0.20 * live + ')');
    rg.addColorStop(1, 'rgba(255,91,74,0)');
    ctx.fillStyle = rg;
    ellF(ctx, cx, top + 2, W * 0.85, W * 0.30);
    ctx.globalCompositeOperation = 'source-over';
  }

  /* the rocker switch: lit red while live, grey once off */
  var rx = L + 0.8125 * W, ry = Tp + 0.644 * H, rw = 0.1225 * W, rh = 0.112 * H;
  if (live > 0.02) {
    var pulse = 0.8 + 0.2 * Math.sin(T * 3 + s.id);
    var gl = ctx.createRadialGradient(rx + rw / 2, ry + rh / 2, rw * 0.2,
                                      rx + rw / 2, ry + rh / 2, rw * 2.2);
    gl.addColorStop(0, 'rgba(255,91,74,' + 0.6 * live * pulse + ')');
    gl.addColorStop(1, 'rgba(255,91,74,0)');
    ctx.fillStyle = gl;
    ellF(ctx, rx + rw / 2, ry + rh / 2, rw * 2.2, rw * 2.2);
  }
  ctx.fillStyle = mix('#8a938d', '#ff5b4a', live);
  fillRR(ctx, rx, ry, rw, rh, Math.max(1, rw * 0.15));

  /* sparks at the crammed sockets: now and then, and fast when threatened */
  if (live > 0.5 && Math.sin(T * (near ? 15 : 5) + s.id * 1.7) > 0.55) {
    var len = Math.max(6, W * 0.126);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffc93c';
    ctx.lineWidth = Math.max(2.5, W * 0.04);
    zigzag(L + 0.40 * W, Tp + 0.66 * H, len, -2.4);
    zigzag(L + 0.575 * W, Tp + 0.66 * H, len, -0.7);
    zigzag(L + 0.4875 * W, Tp + 0.44 * H, len, -1.57);
    ctx.strokeStyle = '#fff3a0';
    ctx.lineWidth = Math.max(1.4, W * 0.02);
    zigzag(L + 0.40 * W, Tp + 0.66 * H, len, -2.4);
    zigzag(L + 0.575 * W, Tp + 0.66 * H, len, -0.7);
    zigzag(L + 0.4875 * W, Tp + 0.44 * H, len, -1.57);
  }
}

/** The strip's mains cord across the grass to the gadget it keeps running. */
/** Where the cord's far end plugs into the gadget: plugX * gw left of the
   gadget's drawn centre, plugY * h above its base - the sprite's own
   socket, not a fixed offset that misses thin feet. */
function stripCordEnd(G, gx, base) {
  var K = GADGETS[G.kind];
  return { x: gx + K.plugX * audio.gadgetW(G.kind),
           y: base - K.plugY * audio.gadgetH(G.kind) };
}

function drawStripCord(s, px, top) {
  var G = s.gadget;
  if (!G) return;
  var W = B * 0.9, H = W * 50 / 80;
  var x0 = px + s.stripX + W / 2, y0 = top + 3 - H * 0.06;          // sprite's cord port
  var end = stripCordEnd(G, px + G.dx * s.w, top + 2);
  var x1 = end.x, y1 = end.y;
  var mx = (x0 + x1) / 2, my = top + 4;                              // lies on the grass
  ctx.strokeStyle = '#3d4a45';
  ctx.lineWidth = Math.max(2, W * 0.03);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, my, x1, y1);
  ctx.stroke();
  if (s.stripLive < 0.1) return;
  for (var k = 0; k < 3; k++) {                                      // current flowing out
    var u = (T * 0.9 + s.id * 0.37 + k / 3) % 1, a = 1 - u;
    var bx = a * a * x0 + 2 * a * u * mx + u * u * x1;
    var by = a * a * y0 + 2 * a * u * my + u * u * y1;
    ctx.globalAlpha = s.stripLive;
    ctx.fillStyle = 'rgba(255,214,90,0.35)';
    ellF(ctx, bx, by, W * 0.05, W * 0.05);
    ctx.fillStyle = '#ffd65a';
    ellF(ctx, bx, by, W * 0.022, W * 0.022);
  }
  ctx.globalAlpha = 1;
}

function drawStone(s) {
  var px = s.x - camX;
  var top = stoneTop(s);
  var w = s.w, h = stoneH(s);
  if (px + w < -70 || px - w > VW + 70) return;
  if (s.type === 'finish') { drawMeadow(s, px, top, w, h); return; }

  var polluted = 0;
  if (s.trig) {
    polluted = clamp(s.tt / CRUMBLE_FUSE, 0, 1);
    if (s.sink < 2) px += Math.sin(T * (28 + polluted * 34)) * 3 * polluted;
  }

  /* the sprite keeps its 240:170 aspect at any rise - no stretched pots;
     whatever sits under the waterline is melted away by the keel fade */
  var ws = w * 1.10, hs = ws * 170 / 240;
  s.dws = ws; s.dhs = hs;                         // drawn size, for the size guard
  var waterF = clamp((groundY - top) / (hs * 0.8706), 0, 1);
  var wh = islandHalfAt(w, waterF) * 1.10;

  /* a running gadget's light smears into the sludge first, so the island's
     own reflection can lie on top of it */
  drawGadgetStreak(s, px, top);

  /* one of five silhouettes; odd ids take the pre-mirrored twin, which
     keeps its light on the sun side (a flipped sprite would not) */
  var isl = 'island-' + (s.id % 5 + 1) + ((s.id % 2) === 1 ? '-m' : '');

  /* v10: seen through the water below the line, mirrored on it, solid
     above it. The island darkens with grime as a crumble fuse burns. */
  drawIslandBody(isl, px - ws / 2, top - hs * 0.1294, ws, hs,
                 cleanShown * (1 - polluted * 0.85), 0.62, 1);

  /* contact shadows: whatever stands on the grass sits IN it, not floats */
  ctx.fillStyle = P.shadow;
  if (s.gadget) {
    var gh2 = audio.gadgetH(s.gadget.kind);
    ellF(ctx, px + s.gadget.dx * s.w, top + 1, gh2 * 0.30, gh2 * 0.055);
  }
  if (s.strip) ellF(ctx, px + s.stripX, top + 2, s.strip * 1.1, s.strip * 0.2);
  if (hop.onStone === s)
    ellF(ctx, hop.x - camX, top + 1, HERO_W * 0.35, HERO_W * 0.06);

  /* roots trailing into the water */
  ctx.strokeStyle = colA(P.rim, 0.35);
  ctx.lineWidth = Math.max(1.4, w * 0.017);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (var rt = 0; rt < s.roots; rt++) {
    var rx = px + (rt - (s.roots - 1) * 0.5) * w * 0.26;
    var drift = Math.sin(T * 1.3 + rt + s.notch) * 4;
    ctx.moveTo(rx, top + h * 0.62);
    ctx.quadraticCurveTo(rx + drift, top + h * 0.9, rx + drift * 1.6, groundY + 14);
  }
  ctx.stroke();

  /* waterline: one ripple lapping outwards, then the crisp ring on top.
     v10: no foam halo - it lay across the island like a pane of glass */
  if (!REDUCED) {
    var lap = ((T + s.id * 0.77) % 2.6) / 2.6;
    ctx.strokeStyle = colA(P.foam, 0.45 * (1 - lap));
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(px, groundY + 1, wh * (1.02 + lap * 0.22),
                Math.max(2.5, w * 0.035) * (1 + lap * 0.6), 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.strokeStyle = colA(P.foam, 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, groundY, wh, Math.max(2.5, w * 0.035), 0, 0.1, Math.PI - 0.1);
  ctx.stroke();

  /* flecks of foam drifting where the island sits */
  ctx.fillStyle = P.foam;
  for (var fk = 0; fk < 3; fk++) {
    ctx.globalAlpha = 0.32;
    ellF(ctx, px + Math.sin(s.id * 2.3 + fk * 2.1) * wh * 0.8,
         groundY + 2 + Math.sin(T * 1.6 + fk * 1.9 + s.id) * 1.6, 3.2, 1.4);
  }
  ctx.globalAlpha = 1;

  /* the garden on top: a grass fringe, then the day's plantings */
  var flinch = s.impactT > 0 ? s.impactT / 0.42 : 0;
  for (var g = 0; g < 5; g++) {
    var gx = px - w * 0.36 + (w * 0.72 / 4) * g;
    var sway = Math.sin(T * 1.5 + g + s.id) * 0.05;
    if (flinch > 0) {                            // pushed away from the landing
      var fd = (gx - px) - s.impactX;
      sway += (fd >= 0 ? 1 : -1) * flinch * 0.16 * Math.exp(-Math.abs(fd) / (w * 0.28));
    }
    sprB('deco-grasstuft', gx, top + 1, w * 0.10, { rot: sway, px: 0.5, py: 1 });
  }
  if (polluted < 0.45) {
    for (var d = 0; d < s.deco.length; d++) {
      var o = s.deco[d];
      var ox = px + o.dx * w;
      var nod = Math.sin(T * 1.6 + o.ph) * 0.06;
      if (o.kind === 0) {                          // daisies, once it is greener
        if (cleanShown < 0.2) continue;
        sprB('deco-daisy', ox, top + 1, 11 * o.s,
             { a: clamp((cleanShown - 0.2) * 2.2, 0, 1), rot: nod, px: 0.5, py: 1 });
      } else {
        var dn = ['', 'deco-toadstool', 'deco-seedling', 'deco-berrybush'][o.kind];
        sprB(dn, ox, top + 1, (o.kind === 3 ? 12 : 10) * o.s,
             { rot: nod, px: 0.5, py: 1 });
      }
    }
  }
  if (s.strip) drawStripCord(s, px, top);
  if (s.gadget) drawGadget(s, px, top);

  /* --- type-specific marks --- */
  if (s.type === 'start') {
    drawStartExtras(s, px, top, w, h);

  } else if (s.type === 'moving') {
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    var dir = Math.cos(T * s.msp + s.mph) >= 0 ? 1 : -1;
    for (var a = 0; a < 2; a++) {
      var ax = px + dir * (w * 0.15 + a * 9);
      ctx.beginPath();
      ctx.moveTo(ax, top + h * 0.40 - 5);
      ctx.lineTo(ax + dir * 6, top + h * 0.40);
      ctx.lineTo(ax, top + h * 0.40 + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';     // bow wave
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px, groundY + 2, w * 0.5, 6, 0, 0, Math.PI);
    ctx.stroke();

  } else if (s.type === 'crumble') {
    /* an overloaded cable zig-zags across the top - it sparks, then the
       island gives out */
    ctx.strokeStyle = P.rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - w * 0.30, top + h * 0.10);
    ctx.lineTo(px - w * 0.15, top + h * 0.32);
    ctx.lineTo(px - w * 0.02, top + h * 0.14);
    ctx.lineTo(px + w * 0.12, top + h * 0.34);
    ctx.lineTo(px + w * 0.27, top + h * 0.12);
    ctx.stroke();
    if (s.trig) {
      var left = clamp(1 - s.tt / CRUMBLE_FUSE, 0, 1);
      ctx.strokeStyle = left > 0.35 ? '#ffd44a' : '#ff7b5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, top - 19, 8, -Math.PI / 2, -Math.PI / 2 + TAU * left);
      ctx.stroke();
    }
  }

  /* --- overloaded power strip: the part you must not land on --- */
  if (s.strip) drawPowerStrip(s, px, top);
}

/** One sun spark: a soft glow behind the slowly turning sprite. `glow` is
   the halo's strength, `a` fades the whole spark in and out. */
function drawSpark(x, y, r, ph, glow, a) {
  ctx.globalAlpha = glow * a;
  ctx.fillStyle = '#ffe79a';
  ellF(ctx, x, y, r * 1.28, r * 1.28);
  ctx.globalAlpha = 1;
  sprC('sun-spark', x, y, r * 2.2, { rot: T * 0.8 + ph, a: a });
}
/** Where a collectible spark is this frame, drawn and caught alike: it
   floats `amp` KW up and down about its resting place. A spark without a
   float stays put, and so does every spark under reduced motion. */
function sparkY(o) {
  if (REDUCED || !o.amp) return o.y;
  return o.y + Math.sin(T * o.sp + o.ph) * o.amp * KW;
}
/** Collectible sun spark, slowly turning with a soft glow as it floats. */
function drawItems() {
  for (var i = 0; i < items.length; i++) {
    var o = items[i];
    if (o.taken) continue;
    var x = o.x - camX, y = sparkY(o);
    if (x < -60 || x > VW + 60) continue;
    drawSpark(x, y, o.r, o.ph, 0.18, 1);
  }
}

var _reflCan = null;
/** Scratch canvas for water reflections, sized to whatever is asked of it. */
function reflCanvas(w, h) {
  var nw = Math.max(16, Math.ceil(w));
  var nh = Math.max(16, Math.ceil(h === undefined ? w : h));
  if (!_reflCan) _reflCan = document.createElement('canvas');
  if (_reflCan.width !== nw) _reflCan.width = nw;
  if (_reflCan.height !== nh) _reflCan.height = nh;
  return _reflCan;
}

/* Hero outline (D5): the animal is rendered once into a scratch canvas,
   its silhouette is tinted P.rim in a second canvas, and that is stamped
   four times just off the edges before the animal itself goes on top -
   a soft 1.5-px outline that separates the hopper from the mid-ground.
   Works for every procedural animal; the canvases are reused, never
   reallocated. Feet land at the caller's origin. */
var _heroA = null, _heroR = null;
function animalStamped(g, kind, W, opts) {
  var CS = W * 1.9;                                    // box around the animal
  var px = Math.max(16, Math.ceil(CS * DPR));
  if (!_heroA) {
    _heroA = document.createElement('canvas');
    _heroR = document.createElement('canvas');
  }
  if (_heroA.width !== px) { _heroA.width = _heroA.height = px; _heroR.width = _heroR.height = px; }
  var ag = _heroA.getContext('2d');
  ag.setTransform(1, 0, 0, 1, 0, 0);
  ag.globalAlpha = 1;
  ag.globalCompositeOperation = 'source-over';
  ag.clearRect(0, 0, px, px);
  ag.setTransform(DPR, 0, 0, DPR, px / 2, px - 4 * DPR);
  drawAnimal(ag, kind, W, opts);
  var rg = _heroR.getContext('2d');
  rg.setTransform(1, 0, 0, 1, 0, 0);
  rg.globalCompositeOperation = 'source-over';
  rg.clearRect(0, 0, px, px);
  rg.drawImage(_heroA, 0, 0);
  rg.globalCompositeOperation = 'source-in';            // tint to a silhouette
  rg.fillStyle = P.rim || '#2b2a38';
  rg.fillRect(0, 0, px, px);
  rg.globalCompositeOperation = 'source-over';
  if (opts && opts.sil) {                               // the locked "?" hero
    g.globalAlpha *= 0.8;
    g.drawImage(_heroR, -CS / 2, -(CS - 4), CS, CS);
    return;
  }
  var o = 1.5;
  g.save();
  g.globalAlpha *= 0.6;
  g.drawImage(_heroR, -CS / 2 - o, -(CS - 4), CS, CS);
  g.drawImage(_heroR, -CS / 2 + o, -(CS - 4), CS, CS);
  g.drawImage(_heroR, -CS / 2, -(CS - 4) - o, CS, CS);
  g.drawImage(_heroR, -CS / 2, -(CS - 4) + o, CS, CS);
  g.restore();
  g.drawImage(_heroA, -CS / 2, -(CS - 4), CS, CS);
}

/**
 * A sprite's reflection: its above-water part mirrored under the surface,
 * tinted by the sludge and drawn in strips that sway with the water.
 * (x,y,w,h) is the sprite's upright rect; frac is how much of it sits
 * above groundY. Mirrors the same flip/clean state as the source draw.
 */
function sprReflection(name, x, y, w, h, frac, o) {
  var b = BIT[name];
  if (!b || frac <= 0.03 || w < 12) return;
  o = o || {};
  var rw = Math.ceil(w), rh = Math.max(8, Math.ceil(h * frac));
  var rc = reflCanvas(rw, rh), rg = rc.getContext('2d');
  rg.setTransform(1, 0, 0, 1, 0, 0);
  rg.globalCompositeOperation = 'source-over';
  rg.globalAlpha = 1;
  rg.clearRect(0, 0, rw, rh);

  /* the top `frac` of the sprite, flipped so the waterline row sits on top */
  var e = sprGet(rg, name, w, h, o);
  if (!e) return;
  rg.save();
  if (o.flip) { rg.translate(rw, 0); rg.scale(-1, 1); }
  rg.scale(1, -1);
  var cl = o.clean === undefined ? cleanShown : o.clean;
  var sh = e.c.height * clamp(frac, 0, 1);
  if (e.d && cl < 1) rg.drawImage(e.d, 0, 0, e.d.width, sh, 0, -rh, rw, rh);
  rg.globalAlpha = e.d ? cl : 1;
  if (rg.globalAlpha > 0) rg.drawImage(e.c, 0, 0, e.c.width, sh, 0, -rh, rw, rh);
  rg.restore();

  /* sink it into the water colour - source-atop touches only the sprite */
  rg.globalCompositeOperation = 'source-atop';
  rg.globalAlpha = 0.42;
  var tg = rg.createLinearGradient(0, 0, 0, rh);
  tg.addColorStop(0, P.sludgeHi);
  tg.addColorStop(1, P.sludgeLo);
  rg.fillStyle = tg;
  rg.fillRect(0, 0, rw, rh);
  rg.globalCompositeOperation = 'source-over';
  rg.globalAlpha = 1;

  /* lay it down in swaying strips, stretched a touch - water reads taller */
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, groundY + 1, VW, VH - groundY - 1);
  ctx.clip();
  var N = 5, sh2 = rh / N, grow = 1.12;
  var ra = 0.25 + 0.35 * cleanShown;                 // clearer water, clearer mirror
  for (var i = 0; i < N; i++) {
    ctx.globalAlpha = ra * (1 - (i / N) * 0.55);
    ctx.drawImage(rc, 0, i * sh2, rw, sh2,
                  x + Math.sin(T * 2.6 + i * 0.8 + x * 0.01) * (0.4 + i * 0.4),
                  groundY + 2 + i * sh2 * grow, rw, sh2 * grow + 0.5);
  }
  ctx.restore();
}

/** v10: the rows of a sprite below the waterline, seen through the water:
    tinted toward the water colour, laid in wavering strips that fade with
    depth. x, y, w, h are the whole sprite box, as for spr(). */
function sprSubmerged(name, x, y, w, h, o) {
  var cut = Math.max(0, groundY + 1 - y);        // sprite rows above the water
  if (cut >= h - 2 || w < 12) return;
  o = o || {};
  var e = sprGet(ctx, name, w, h, o);
  if (!e) return;
  var rw = Math.ceil(w), rh = Math.max(8, Math.ceil(h - cut));
  var rc = reflCanvas(rw, rh), rg = rc.getContext('2d');
  rg.setTransform(1, 0, 0, 1, 0, 0);
  rg.globalCompositeOperation = 'source-over';
  rg.globalAlpha = 1;
  rg.clearRect(0, 0, rw, rh);
  var cl = o.clean === undefined ? cleanShown : o.clean;
  var sy = e.c.height * (cut / h), sh = e.c.height - sy;
  if (e.d && cl < 1) rg.drawImage(e.d, 0, sy, e.d.width, sh, 0, 0, rw, rh);
  rg.globalAlpha = e.d ? cl : 1;
  if (rg.globalAlpha > 0) rg.drawImage(e.c, 0, sy, e.c.width, sh, 0, 0, rw, rh);

  /* sink it into the water colour - source-atop touches only the sprite */
  rg.globalCompositeOperation = 'source-atop';
  rg.globalAlpha = 0.6;
  var tg = rg.createLinearGradient(0, 0, 0, rh);
  tg.addColorStop(0, P.sludgeHi);
  tg.addColorStop(1, P.sludgeLo);
  rg.fillStyle = tg;
  rg.fillRect(0, 0, rw, rh);
  rg.globalCompositeOperation = 'source-over';
  rg.globalAlpha = 1;

  var N = QUALITY >= 1 ? 6 : 1, sh2 = rh / N;
  var sa = lerp(0.30, 0.50, cleanShown);           // clearer water shows more
  for (var i = 0; i < N; i++) {
    ctx.globalAlpha = sa * (1 - (i / N) * 0.7);
    ctx.drawImage(rc, 0, i * sh2, rw, sh2,
                  x + Math.sin(T * 1.9 + i * 1.1 + x * 0.013) * (0.5 + i * 0.35),
                  y + cut + i * sh2, rw, sh2 + 0.5);
  }
  ctx.globalAlpha = 1;
}

/** v10: an island sprite meeting the water - seen through the water below
    the waterline, mirrored on the surface (from QUALITY reflQ up, the
    mirror capped at reflMax of the sprite), and solid only above the line.
    Every island and the finish bank go through here. */
function drawIslandBody(name, x, y, w, h, clean, reflMax, reflQ) {
  sprSubmerged(name, x, y, w, h, { clean: clean });
  if (QUALITY >= reflQ)
    sprReflection(name, x, y, w, h, clamp((groundY - y) / h, 0, reflMax),
                  { clean: clean });
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w, y - h, w * 3, Math.max(0, groundY + 1 - (y - h)));
  ctx.clip();
  spr(name, x, y, w, h, { clean: clean });
  ctx.restore();
}

/** What the hero's face and body show this frame - drawHopper's options
    for drawAnimal. v10: the focus face takes the eyes while the jump is held. */
function heroOpts() {
  var pr = hop.actLeft > 0 ? 1 - hop.actLeft / hop.actDur : 0;
  var look = hop.act === 'look' ? Math.sin(pr * TAU) : 0;
  var held = phase === 'charge';
  var ff = focusFace(hop.focus, held ? charge : 0, held && eggArmed);
  return {
    t: T, tp: hop.tailPhase,
    look: look + ff.look,                         // v10: eyes on the aim ring
    blink: (hop.blink > 0 && hop.focus < 0.5) || hop.sleep > 0,   // 8b: asleep, eyes shut; v10: no blinks while focused
    focus: ff.lid,
    focusTongue: ff.tongue,                       // (Decision 1)
    flush: ff.flush,                              // (Decision 2)
    wow: ff.wow,                                  // (Decision 3)
    crouch: held && hop.pose ? hop.pose.crouch : 0,   // v10
    yuck: phase === 'fall' && !hop.swim,          // v10: clean water is no "yuck"
    tongue: hop.act === 'tongue',
    speak: hop.speak > 0 || hop.whee > 0,         // (Decision 4) and on take-off
    air: phase === 'air' || phase === 'fall',
    wear: heroWear(true)                          // 8b: cape mid-leap, shades, hat
  };
}

function drawHopper() {
  var px = hop.x - camX, py = hop.y;

  /* what the current idle performance is doing this frame */
  var pr = hop.actLeft > 0 ? 1 - hop.actLeft / hop.actDur : 0;
  var bounce = hop.act === 'bounce' ? -Math.abs(Math.sin(pr * TAU)) * KW * 0.18 : 0;
  var opts = heroOpts();

  /* Reflection in the sludge. Painted mirrored into a scratch canvas, then
     laid down in horizontal strips that sway and fade with depth and get
     pulled into the water colour - reads as a reflection, not a second
     animal standing under the first. Held close to the surface and faded
     out with height - a true-distance mirror is a ghost on a high jump. */
  var refl = clamp(1 - (groundY - py) / (VH * 0.30), 0, 1);
  if (phase !== 'fall' && py < groundY - 2 && refl > 0.02) {
    var rc = reflCanvas(HERO_W * 1.7), rg = rc.getContext('2d');
    rg.setTransform(1, 0, 0, 1, 0, 0);
    rg.globalCompositeOperation = 'source-over';
    rg.globalAlpha = 1;
    rg.clearRect(0, 0, rc.width, rc.height);
    rg.save();
    rg.translate(rc.width / 2, HERO_W * 0.16);
    rg.scale(1, -1);
    drawAnimal(rg, chosen, HERO_W, opts);
    rg.restore();
    /* sink it into the water colour - on the scratch canvas source-atop
       touches only the animal pixels, never a frame around them */
    rg.globalCompositeOperation = 'source-atop';
    rg.globalAlpha = 0.38;
    var tg = rg.createLinearGradient(0, 0, 0, rc.height);
    tg.addColorStop(0, P.sludgeHi);
    tg.addColorStop(1, P.sludgeLo);
    rg.fillStyle = tg;
    rg.fillRect(0, 0, rc.width, rc.height);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, groundY, VW, VH - groundY);
    ctx.clip();
    var topY = groundY + (groundY - py) * 0.38 - KW * 0.16;
    var N = 8, sh2 = rc.height / N, sq = 0.85;      // squashed, faint: not a face
    for (var i = 0; i < N; i++) {
      var sway = Math.sin(T * 3.1 + i * 0.9 + hop.x * 0.02) * Math.min(2.4, 0.5 + i * 0.9);
      ctx.globalAlpha = (0.25 + 0.35 * cleanShown) * refl * (1 - (i / N) * 0.5) * 0.6;
      ctx.drawImage(rc, 0, i * sh2, rc.width, sh2,
                    px - rc.width / 2 + sway, topY + i * sh2 * sq,
                    rc.width, sh2 * sq + 0.5);
    }
    ctx.restore();
  }

  /* contact shadow: sits on the surface under the feet - the stone it's
     standing on, or whatever is directly below mid-flight - and shrinks
     and fades the higher the hopper is above it */
  var surfY = groundY + 2;                                 // water, over sludge
  if (phase !== 'air' && phase !== 'fall' && hop.onStone) surfY = py + 3;
  else if (phase === 'air') {
    for (var su = 0; su < stones.length; su++) {
      var st = stones[su];
      if (hop.x > st.x - st.w * 0.5 && hop.x < st.x + st.w * 0.5) {
        surfY = stoneTop(st) + 3; break;
      }
    }
  }
  var lift = clamp(1 - (surfY - py) / (VH * 0.45), 0, 1);
  if (lift > 0.03 && phase !== 'fall') {
    ctx.globalAlpha = lift;
    ctx.fillStyle = P.shadow;
    ellF(ctx, px, surfY, KW * (0.42 - bounce / (KW * 2.2)) * (0.55 + 0.45 * lift),
         KW * 0.11 * (0.55 + 0.45 * lift));
    ctx.globalAlpha = 1;
  }

  /* jump trail: ghost dots tracing the arc just flown, in the fur colour */
  if (phase === 'air') {
    var C = ANIMALS[chosen];
    for (var i = 1; i <= 5; i++) {
      var th = i * 0.055;
      var tx = px - hop.vx * th,
          ty = py - hop.vy * th - 0.5 * hop.g * th * th;
      ctx.globalAlpha = 0.30 * (1 - i / 6) * hop.alpha;
      var trl = C.mane || C.trail;                // v10: a rainbow trail, an icy one
      ctx.fillStyle = trl ? trl[i % trl.length] : C.fur;
      ellF(ctx, tx, ty - HERO_W * 0.55, 4.5 - i * 0.5, 4.5 - i * 0.5);
    }
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.globalAlpha = hop.alpha;
  var pose = hop.pose || NEUTRAL_POSE;
  var shiver = (phase === 'charge' && charge > 0.85 && !REDUCED)   // v10: straining at full power
    ? Math.sin(T * 70) * KW * 0.018 * (charge - 0.85) / 0.15 : 0;
  ctx.translate(px + shiver, py + bounce);
  ctx.rotate(hop.rot + pose.lean);                 // v10: leans back around its feet
  var spin = (hop.flip && phase === 'air' ? flipAngle() : 0) + (hop.spin || 0);
  if (spin) {                                      // (Decision 3) roll about the belly
    ctx.translate(0, -HERO_W * 0.5);
    ctx.rotate(spin);
    ctx.translate(0, HERO_W * 0.5);
  }
  var idle = (phase === 'stand' && mode === 'play')
    ? (hop.sleep ? Math.sin(T * 1.3) * 0.035 : Math.sin(T * 2.6) * 0.022) : 0;  // slow breaths asleep
  var sqz = hop.sqz;                               // the spring already chases the crouch
  ctx.scale(1 - sqz * 0.72 - idle, 1 + sqz + idle);
  animalStamped(ctx, chosen, HERO_W, opts);
  ctx.restore();

  if (hop.dizzy > 0 && phase !== 'fall') {         // v10 «Голова кружится»: stars circle the head
    ctx.globalAlpha = Math.min(1, hop.dizzy / 0.5) * hop.alpha;
    for (var ds = 0; ds < 3; ds++) {
      var an = T * 4 + ds * TAU / 3;
      drawStar(px + Math.cos(an) * HERO_W * 0.42,
               py - HERO_W * 1.45 + Math.sin(an) * HERO_W * 0.10, HERO_W * 0.08);
    }
    ctx.globalAlpha = 1;
  }

  if (phase === 'fall') {
    var surf = Math.min(py, groundY);            // puffs hover where it went in
    ctx.globalAlpha = 0.5 * hop.alpha;
    if (!hop.swim) {                             // v10: clean water does not stink
      ctx.fillStyle = '#9fbf6a';
      for (var i = 0; i < 3; i++) {              // light stink puffs, kid-friendly
        ellF(ctx, px + Math.sin(T * 3 + i * 2) * 12 + i * 6,
             surf - KW * (1.2 + i * 0.42), 7 + i * 2.5, 6 + i * 2);
      }
    }
    ctx.fillStyle = '#d8ecdc';                   // bubbles burble up behind it
    for (var b = 0; b < 5; b++) {
      var bt = (fallT - 0.10 - b * 0.15) / 0.5;
      if (bt <= 0 || bt >= 1) continue;
      ctx.globalAlpha = 0.55 * (1 - bt * bt);
      if (hop.swim) ctx.fillStyle = ['#e6fbff', '#ffc2d6', '#fff3a0'][b % 3];   // v10: happy bubbles
      ellF(ctx, px + Math.sin(b * 5.3) * KW * 0.45 + Math.sin(T * 4 + b * 1.7) * 3,
           groundY + (1 - bt) * KW * 0.9 + 4, 2.5 + (b % 3), 2.5 + (b % 3));
    }
    ctx.globalAlpha = 1;
  }
}

/* The hero's true drawn height in CSS px: draw the animal once into a
   scratch canvas and measure the alpha bounding box. Used by the visual
   scenario; cheap enough to call per check, not per frame. */
var _heroCan = null;
function heroH() {
  if (!_heroCan) _heroCan = document.createElement('canvas');
  var wpx = Math.ceil(KW * 2.2), c = _heroCan;
  c.width = c.height = wpx;
  var g = c.getContext('2d');
  g.save();
  g.translate(wpx / 2, wpx - 2);
  drawAnimal(g, chosen, HERO_W, { t: 0 });
  g.restore();
  var d = g.getImageData(0, 0, wpx, wpx).data, top = wpx, bot = 0;
  for (var y = 0; y < wpx; y++) {
    for (var x = 0; x < wpx; x++) {
      if (d[(y * wpx + x) * 4 + 3] > 8) { if (y < top) top = y; if (y > bot) bot = y; }
    }
  }
  return bot > top ? bot - top : HERO_W;
}

/* v10.3: the far shore mirrored in the water. grabHorizon() copies the
   finished background band just above the waterline (screen space, before
   the hero plane zooms) upside down into a scratch canvas, tinted toward
   the water; drawHorizonMirror() lays it under the line in swaying strips
   that fade with depth. drawImage only - game code never reads pixels,
   so a double-clicked (file://) game keeps working. */
var _mirCan = null, mirH = 0;
function grabHorizon() {
  mirH = 0;
  if (QUALITY < 1) return;                         // the leanest tier sheds it
  var mh = Math.round(Math.min(groundY * 0.45, (VH - groundY) * 0.80));
  if (mh < 12) return;
  var cw = canvas.width, ch = Math.round(mh * DPR);
  if (!_mirCan) _mirCan = document.createElement('canvas');
  if (_mirCan.width !== cw) _mirCan.width = cw;
  if (_mirCan.height !== ch) _mirCan.height = ch;
  var mg = _mirCan.getContext('2d');
  mg.setTransform(1, 0, 0, -1, 0, ch);             // flipped: row 0 = the waterline
  mg.globalCompositeOperation = 'copy';
  mg.globalAlpha = 1;
  mg.drawImage(canvas, 0, Math.round((groundY - mh) * DPR), cw, ch, 0, 0, cw, ch);
  mg.setTransform(1, 0, 0, 1, 0, 0);
  mg.globalCompositeOperation = 'source-atop';     // sink it into the water colour
  mg.globalAlpha = 0.5;
  var tg = mg.createLinearGradient(0, 0, 0, ch);
  tg.addColorStop(0, P.sludgeHi);
  tg.addColorStop(1, P.sludgeLo);
  mg.fillStyle = tg;
  mg.fillRect(0, 0, cw, ch);
  mg.globalCompositeOperation = 'source-over';
  mg.globalAlpha = 1;
  mirH = mh;
}
function drawHorizonMirror() {
  if (!mirH) return;
  ctx.save();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);          // screen space, like the background
  var N = QUALITY >= 2 ? 8 : 4, sh = mirH / N, grow = 1.2;
  var a = lerp(0.30, 0.55, cleanShown);            // clearer water, clearer mirror
  for (var i = 0; i < N; i++) {
    var dy = groundY + 1 + i * sh * grow;
    if (dy > VH) break;
    ctx.globalAlpha = a * (1 - (i / N) * 0.8);
    ctx.drawImage(_mirCan, 0, i * sh * DPR, _mirCan.width, sh * DPR,
                  Math.sin(T * 1.6 + i * 0.9) * (0.5 + i * 0.45), dy, VW, sh * grow + 0.6);
  }
  ctx.restore();
}

function drawSludgeTint() {
  /* darker with depth, so the surface reads as a plane, not a flat wash -
     warm murk while filthy, deep teal once the water clears */
  var tc = mix('#261c10', '#0d3038', cleanShown);
  var tg = ctx.createLinearGradient(0, groundY, 0, VH);
  tg.addColorStop(0, colA(tc, 0.16 - cleanShown * 0.08));
  tg.addColorStop(1, colA(tc, 0.44 - cleanShown * 0.20));
  ctx.fillStyle = tg;
  ctx.fillRect(0, groundY, VW, VH - groundY);
}

function drawSurface() {
  ctx.fillStyle = P.foam;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 7);
  for (var x = 0; x <= VW; x += 8) {
    ctx.lineTo(x, groundY + Math.sin((x + camX * 0.6) * 0.02 + T * 1.5) * 2.4);
  }
  ctx.lineTo(VW, groundY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.globalAlpha = 0.04 + 0.20 * cleanShown + 0.20 * sunBoost;
  ctx.fillStyle = '#fff3c4';                     // the sun's path on the water
  for (var gl = 0; gl < 9; gl++) {
    var gy = groundY + 7 + gl * 9;
    var gw = VW * 0.085 * (1 - gl / 13) * (0.55 + 0.45 * Math.sin(T * 2.1 + gl * 1.3));
    ellF(ctx, VW * 0.82 + Math.sin(T * 1.3 + gl) * 7, gy, Math.max(1, gw), 2.1);
  }
  ctx.globalAlpha = 1;

  /* long thin wave lenses sliding with the water */
  for (var k = 0; k < 4; k++) {
    var yb = groundY + 13 + k * (VH - groundY) * 0.17;
    var amp = 2.4 + k * 0.9;
    var ph = T * (1.15 + k * 0.28) + k * 2.1;
    var par = 0.5 + k * 0.1;
    ctx.fillStyle = colA(P.waveHi, 0.07 + 0.09 * cleanShown);   // v10: livelier when clean
    ctx.beginPath();
    for (var sx = -8; sx <= VW + 8; sx += 10) {
      var wy = yb + Math.sin((sx + camX * par) * 0.017 + ph) * amp;
      if (sx === -8) ctx.moveTo(sx, wy); else ctx.lineTo(sx, wy);
    }
    for (var bx = VW + 8; bx >= -8; bx -= 10) {
      ctx.lineTo(bx, yb + 3.6 + Math.sin((bx + camX * par) * 0.017 + ph + 0.9) * amp);
    }
    ctx.closePath();
    ctx.fill();
  }

  /* small caustic glints twinkling on the surface */
  ctx.fillStyle = P.waveHi;
  for (var gi = 0; gi < 16; gi++) {                 // v10: more glints (was 10)
    var gx = ((gi * 211 + 57 - camX * 0.5) % (VW + 160) + VW + 160) % (VW + 160) - 80;
    var gy2 = groundY + 14 + (gi % 4) * (VH - groundY) * 0.16;
    var tw = Math.sin(T * 2.2 + gi * 1.7);
    if (tw < 0.05) continue;
    ctx.globalAlpha = (0.06 + 0.16 * cleanShown) * tw;
    ellF(ctx, gx, gy2, 6 + (gi % 3) * 3, 1.5);
  }
  ctx.globalAlpha = 1;
}

/** First power strip ever: a speech bubble pointing at it for five seconds. */
function drawStripHint() {
  if (!stripHint) return;
  var s = stripHint.s, top = stoneTop(s);
  var x = s.x + s.stripX - camX, y = top - s.strip * 1.9 - KW * 0.4;
  var a = clamp(Math.min(stripHint.t, 5 - stripHint.t) * 3, 0, 1);  // fades in and out
  var fs = Math.max(12, Math.round(KW * 0.3));
  var l1 = i18n.t('intro.sparksL1'), l2 = i18n.t('intro.sparksL2');
  ctx.font = '800 ' + fs + 'px "Avenir Next Rounded","Trebuchet MS","Segoe UI",system-ui,sans-serif';
  var bw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + fs * 1.4;
  var bh = fs * 3.1;
  var bx = clamp(x - bw / 2, 8, VW - bw - 8), by = y - bh;
  ctx.globalAlpha = a;
  ctx.fillStyle = '#fffaf0';
  fillRR(ctx, bx, by, bw, bh, fs * 0.8);
  ctx.beginPath();                                   // the tail, pointing down at it
  ctx.moveTo(x - fs * 0.5, by + bh - 1);
  ctx.lineTo(x, by + bh + fs * 0.7);
  ctx.lineTo(x + fs * 0.5, by + bh - 1);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#20303a';
  ctx.fillText(l1, bx + bw / 2, by + fs * 1.35);
  ctx.fillStyle = '#5d7a83';
  ctx.fillText(l2, bx + bw / 2, by + fs * 2.55);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

/** The intro's headline: why the sunny menu world just went grey. Screen
   space (the world zoom is already on), same pill style as drawStripHint. */
function drawIntroBanner() {
  if (!introBanner) return;
  var a = REDUCED ? (bannerT > 0.2 && bannerT < 2.6 ? 1 : 0)
                  : clamp(Math.min((bannerT - 0.2) / 0.2, (2.6 - bannerT) / 0.4),
                          0, 1);
  if (a <= 0.01) return;
  ctx.save();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  var fs = Math.max(13, Math.round(KW * 0.32));
  var f1 = '800 ' + fs + 'px "Avenir Next Rounded","Trebuchet MS","Segoe UI",system-ui,sans-serif';
  var f2 = '400 ' + Math.round(fs * 0.85) + 'px "Avenir Next Rounded","Trebuchet MS","Segoe UI",system-ui,sans-serif';
  var l1 = i18n.t('intro.l1');
  var l2 = i18n.t('intro.l2');
  ctx.font = f1; var w1 = ctx.measureText(l1).width;
  ctx.font = f2; var w2 = ctx.measureText(l2).width;
  var bw = Math.max(w1, w2) + fs * 1.6, bh = fs * 3.0;
  var bx = (VW - bw) / 2, by = VH * 0.2;
  ctx.globalAlpha = a;
  ctx.fillStyle = '#fffaf0';
  fillRR(ctx, bx, by, bw, bh, fs * 0.8);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#20303a';
  ctx.font = f1;
  ctx.fillText(l1, VW / 2, by + fs * 1.3);
  ctx.fillStyle = '#5d7a83';
  ctx.font = f2;
  ctx.fillText(l2, VW / 2, by + fs * 2.4);
  ctx.textAlign = 'left';
  ctx.restore();
}

/** Armed: the ring glides out to the meadow along a golden arc; off screen,
    an arrow at the edge points the way. */
function drawEggAim() {
  var tg = eggTarget();
  var k = 1 - Math.pow(1 - clamp(eggT / 0.8, 0, 1), 3);
  var rx = lerp(hop.x + MAX_D, tg.x, k) - camX, ry = lerp(hop.y, tg.top, k);
  var hx = hop.x - camX, H = VH * 0.34 / Z;
  var edge = VW / 2 + (VW / 2) / Z - 30;          // right edge, before the zoom
  ctx.save();
  ctx.strokeStyle = 'rgba(255,212,74,0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.setLineDash([8, 9]);
  ctx.lineDashOffset = -T * 40;                   // the dashes flow toward the target
  ctx.beginPath();
  ctx.moveTo(hx, hop.y - KW * 0.4);
  ctx.quadraticCurveTo((hx + rx) / 2, Math.min(hop.y, ry) - 2 * H, rx, ry);
  ctx.stroke();
  ctx.setLineDash([]);
  if (rx <= edge) {                               // the ring, when it is in view
    ctx.strokeStyle = '#ffd44a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(rx, ry + 4, 22, 8, 0, 0, TAU);
    ctx.stroke();
  } else {                                        // or an arrow at the edge
    var ay = clamp(ry - KW * 1.2, VH * 0.25, groundY - KW);
    ctx.fillStyle = '#ffd44a';
    ctx.strokeStyle = 'rgba(28,38,26,0.85)';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(edge + 18, ay);
    ctx.lineTo(edge - 4, ay - 16);
    ctx.lineTo(edge - 4, ay + 16);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.font = '800 ' + Math.round(Math.max(13, KW * 0.34)) + 'px ' +
      '"Avenir Next Rounded","Trebuchet MS","Segoe UI",system-ui,sans-serif';
    ctx.textAlign = 'right';
    ctx.strokeText(i18n.t('signs.finish'), edge - 10, ay + 5);
    ctx.fillText(i18n.t('signs.finish'), edge - 10, ay + 5);
    ctx.lineJoin = 'miter';
  }
  var bw = Math.max(56, KW * 1.5), bh = 9;        // the bar: full, gold, pulsing
  var bx = hx - bw / 2, by = hop.y - KW * 2.3;
  ctx.fillStyle = 'rgba(20,34,26,0.34)';
  rr(ctx, bx - 2, by - 2, bw + 4, bh + 4, (bh + 4) / 2); ctx.fill();
  ctx.globalAlpha = 0.75 + 0.25 * Math.sin(T * 10);
  ctx.fillStyle = '#ffd44a';
  rr(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
  ctx.restore();
}
function drawAim() {
  if (phase !== 'charge') return;
  if (eggArmed) { drawEggAim(); return; }
  var p = clamp(charge, 0.04, 1);
  var d = MIN_D + p * (MAX_D - MIN_D);

  /* the arc you'll fly - a faint dashed line from your feet to the ring */
  var apex = VH * (0.13 + 0.10 * p);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  for (var i = 0; i <= 18; i++) {
    var u = i / 18;
    var ax = hop.x - camX + d * u;
    var ay = hop.y - 4 * apex * u * (1 - u);
    if (i === 0) ctx.moveTo(ax, ay - KW * 0.4); else ctx.lineTo(ax, ay);
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(hop.x + d - camX, hop.y + 4, 15, 5.5, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();

  var bw = Math.max(56, KW * 1.5), bh = 9;
  var bx = hop.x - camX - bw / 2, by = hop.y - KW * 2.3;
  ctx.fillStyle = 'rgba(20,34,26,0.34)';
  rr(ctx, bx - 2, by - 2, bw + 4, bh + 4, (bh + 4) / 2); ctx.fill();
  ctx.fillStyle = 'hsl(' + Math.round(lerp(132, 6, charge)) + ',82%,54%)';
  rr(ctx, bx, by, Math.max(bh, bw * charge), bh, bh / 2); ctx.fill();
}

function drawEffects() {
  for (var i = 0; i < ripples.length; i++) {
    var rp = ripples[i];
    var lt = clamp(rp.life / rp.max, 0, 1);
    ctx.globalAlpha = lt * (rp.a || 0.45);
    if (rp.add) ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rp.c || '#cbbf9a';
    ctx.lineWidth = (rp.lw || 2) * clamp(lt + 0.2, 0.3, 1.15);  // thins as it spreads
    ctx.beginPath();
    ctx.ellipse(rp.x - camX, rp.y, rp.r, rp.r * 0.32, 0, 0, TAU);
    ctx.stroke();
    if (rp.add) ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = lt * (rp.a || 0.45) * 0.35;              // a soft second skin
    ctx.beginPath();
    ctx.ellipse(rp.x - camX, rp.y, rp.r + 4, (rp.r + 4) * 0.32, 0, 0, TAU);
    ctx.stroke();
  }
  for (var j = 0; j < parts.length; j++) {
    var q = parts[j];
    ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
    ctx.fillStyle = q.c;
    if (q.kind === 'chunk') {                    // tumbling shard of stone
      ctx.save();
      ctx.translate(q.x - camX, q.y);
      ctx.rotate(q.rot);
      ctx.beginPath();
      ctx.moveTo(-q.r, -q.r * 0.62);
      ctx.lineTo(q.r * 0.82, -q.r);
      ctx.lineTo(q.r, q.r * 0.7);
      ctx.lineTo(-q.r * 0.72, q.r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (q.kind === 'drop') {              // a water droplet, nose-first
      ctx.save();
      ctx.translate(q.x - camX, q.y);
      ctx.rotate(Math.atan2(q.vy, q.vx) + Math.PI / 2);
      ellF(ctx, 0, 0, q.r * 0.62, q.r * 1.18);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(q.x - camX, q.y, q.r, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';                        // no spikes on М, В, Ж
  for (var k = 0; k < pops.length; k++) {
    var o = pops[k];
    ctx.globalAlpha = popAlpha(o);
    ctx.font = popFont();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(28,38,26,0.85)';     // readable on smog and on blue sky
    ctx.fillStyle = o.c;
    if (o.say) {                                 // v10: the hero's words - on screen, wrapped if long
      var L = sayLayout(o);
      for (var li = 0; li < L.lines.length; li++) {
        var ly = o.y - (L.lines.length - 1 - li) * L.lh;   // the last line sits where one would
        ctx.strokeText(L.lines[li], L.x, ly);
        ctx.fillText(L.lines[li], L.x, ly);
      }
    } else {
      ctx.strokeText(o.t, o.x - camX, o.y);
      ctx.fillText(o.t, o.x - camX, o.y);
    }
  }
  ctx.globalAlpha = 1;
  ctx.lineJoin = 'miter';
  ctx.textAlign = 'left';
}

/** Score tokens flying to the HUD, drawn in screen space. */
function drawFlyers() {
  for (var i = 0; i < flyers.length; i++) {
    var f = flyers[i];
    var pr = clamp(f.t / f.dur, 0, 1);
    var e = pr * pr * (3 - 2 * pr);
    var tx = f.batt ? battTX : scoreTX, ty = f.batt ? battTY : scoreTY;
    var x = lerp(f.x, tx, e);
    var y = lerp(f.y, ty, e) - Math.sin(pr * Math.PI) * 54;
    var sc = 1 - pr * 0.35;
    if (f.batt) {                                        // a 6-dot trail behind it
      ctx.fillStyle = f.c;
      for (var td = 1; td <= 6; td++) {
        var tp = Math.max(0, pr - td * 0.045);
        var te = tp * tp * (3 - 2 * tp);
        var txd = lerp(f.x, tx, te);
        var tyd = lerp(f.y, ty, te) - Math.sin(tp * Math.PI) * 54;
        ctx.globalAlpha = (1 - td / 7) * 0.45;
        ellF(ctx, txd, tyd, 3.4 * (1 - td / 8), 3.4 * (1 - td / 8));
      }
    }
    ctx.globalAlpha = pr > 0.85 ? (1 - pr) / 0.15 : 1;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(x, y, 13 * sc, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#20303a';
    ctx.font = '800 ' + Math.round(13 * sc) + 'px ' +
      '"Avenir Next Rounded","Trebuchet MS","Segoe UI",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.n, x, y + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.globalAlpha = 1;
}

function render() {
  palette();
  ctx.save();
  var kx = shake > 0.2 ? rand(-shake, shake) : 0;
  var ky = (shake > 0.2 ? rand(-shake, shake) : 0) + camKick;
  if (kx !== 0 || ky !== 0) ctx.translate(kx, ky);

  drawSky();
  drawClouds();
  drawGodRays();
  drawRainbow();
  drawDistantRidge();
  drawFarWorks();
  drawSmog();
  drawHills(0.10, SU * 0.16, groundY + 2, haze(P.far, 0.35), 0.8);
  drawSkyline();
  drawHills(0.22, SU * 0.11, groundY + 2, haze(P.near, 0.65), 2.6);
  drawShore();
  grabHorizon();              // v10.3: the far shore, before the hero plane draws

  /* the hero plane zooms around the waterline: Z scales the world between
     the background and the vignette, so phone-portrait islands fill the
     width without touching the sky or the HUD */
  ctx.save();
  ctx.translate(VW / 2, groundY);
  ctx.scale(Z, Z);
  ctx.translate(-VW / 2, -groundY);
  drawSludge();
  drawFish();                 // v10: under the surface, beneath the reflections
  drawHorizonMirror();        // v10.3: the far shore upside down in the water
  for (var i = 0; i < stones.length; i++) drawStone(stones[i]);
  drawPads();                 // v10: on the surface, in front of the keels
  drawItems();
  drawNightSparks();          // 8b: the night's sparks bob over the islands
  drawMotes();
  drawHopper();               // before the tint, so a sinking hopper goes under it
  drawFirefly();              // 8b: the friend rides above it
  drawSludgeTint();
  drawSurface();
  drawEffects();
  drawStripHint();
  drawIntroBanner();
  drawAim();
  ctx.restore();

  if (sunBoost > 0.01) {
    ctx.fillStyle = 'rgba(255,236,170,' + (0.09 * sunBoost) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }

  drawForeground();
  drawFlyers();

  if (winFlash > 0.01) {                          // a bright beat on reaching the meadow
    ctx.fillStyle = 'rgba(255,255,255,' + (winFlash * winFlash * 0.45) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }

  var v = ctx.createRadialGradient(VW * 0.5, VH * 0.45, Math.min(VW, VH) * 0.3,
                                   VW * 0.5, VH * 0.5, Math.max(VW, VH) * 0.78);
  v.addColorStop(0, colA(P.rim, 0));
  v.addColorStop(1, colA(P.rim, 0.12));
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VW, VH);
  ctx.restore();
}
