'use strict';

/* ==========================================================================
   4. The animals. One draw routine serves both the picker portraits and the
      live hopper, so the two can never drift apart.
      Chunky blocky heads, oversized eyes - a mobile-game silhouette.
   ========================================================================== */
var ANIMALS = {
  kitten: { name: 'Котёнок', fur: '#f9ae4f', fur2: '#e28b2c', pale: '#ffe7c2',
            inner: '#ff9db4', nose: '#ff7f9c', eye: '#2b2118', iris: '#3f7d3a' },
  bunny:  { name: 'Зайчик', fur: '#f3ece0', fur2: '#d9cdba', pale: '#fffdf8',
            inner: '#ffb3c7', nose: '#ff7f9c', eye: '#2b2118', iris: '#7a5bd0' },
  duck:   { name: 'Утёнок', fur: '#ffd648', fur2: '#f0ba26', pale: '#fff1a6',
            inner: '#ff9d3d', nose: '#ff9d3d', eye: '#2b2118', iris: '#2f7fd0' },
  fox:    { name: 'Лисёнок', fur: '#ff8a4c', fur2: '#e3672c', pale: '#fff3e6',
            inner: '#ffc3a4', nose: '#3d2a1d', eye: '#2b2118', iris: '#c0782a' },
  beaver: { name: 'Бобрёнок', fur: '#a97551', fur2: '#8a5c3d', pale: '#e8cba8',
            inner: '#c99a76', nose: '#3d2a1d', eye: '#2b2118', iris: '#5a3f2a' },
  dog:    { name: 'Собачка', fur: '#f6f2e9', fur2: '#1f1c1a', pale: '#fffdf8',
            inner: '#e8a88e', nose: '#1a1310', eye: '#1f1a14', iris: '#241d16', tan: '#c98d4e' },
  owlet:  { name: 'Совёнок', fur: '#b08a64', fur2: '#7d5c3e', pale: '#f0e2c4',
            inner: '#a98a66', nose: '#e8a13d', eye: '#241a12', iris: '#d08a2e' },
  /* v10: the secret star-collector - lavender-white, a rainbow mane, a gold horn */
  unicorn: { name: 'Единорожек', fur: '#f6f1ff', fur2: '#d8c9f2', pale: '#ffffff',
             inner: '#ffc2dc', nose: '#e58fb1', eye: '#2b2118', iris: '#8a5bd8',
             horn: '#ffd44a',
             mane: ['#ff8fb0', '#ffd44a', '#7ee06a', '#63c7f0', '#b98cff'] },
  /* v10: the last secret - a penguin chick who keeps the ice from melting */
  penguin: { name: 'Пингвинёнок', fur: '#34435a', fur2: '#222d3d', pale: '#f4f8fc',
             inner: '#ffb3c7', nose: '#ffae3a', eye: '#1c1a22', iris: '#3b82c4',
             feet: '#ff9d3d',
             trail: ['#cdeeff', '#ffffff', '#9fd8f5'] }
};
var ORDER = ['kitten', 'bunny', 'duck', 'fox', 'beaver', 'dog'];   // + owlet, unicorn, penguin once found

/**
 * Difficulty is one dial, 0 (gentlest) to 100 (hardest). Four named waypoints
 * anchor it and every position in between blends their settings, so the road
 * is exactly as long - and as tough - as the player drags it.
 *   target - appliances to switch off: the length of the road
 *   ramp   - how quickly gaps widen and stones shrink along the way
 *   swing  - seconds for one sweep of the power meter; slower is easier
 */
var DIFF_POINTS = [
  { at: 0,   name: 'Суперпростой', target: 5,  ramp: 60, swing: 1.35 },
  { at: 33,  name: 'Простой',      target: 10, ramp: 40, swing: 0.85 },
  { at: 67,  name: 'Средний',      target: 18, ramp: 34, swing: 0.85 },
  { at: 100, name: 'Сложный',      target: 30, ramp: 26, swing: 0.85 }
];
var LS_DIFF = 'cleanHop.diff.v1';

/** Settings for one dial position. The gentlest band keeps every hazard home. */
function diffCfg(v) {
  v = clamp(Math.round(v), 0, 100);
  var i = 0;
  while (i < DIFF_POINTS.length - 2 && v > DIFF_POINTS[i + 1].at) i++;
  var a = DIFF_POINTS[i], b = DIFF_POINTS[i + 1];
  var t = (v - a.at) / (b.at - a.at);
  var band = v <= 16 ? 0 : (v < 50 ? 1 : (v < 84 ? 2 : 3));   // nearest waypoint names it
  return {
    value: v,
    name: DIFF_POINTS[band].name,
    target: Math.round(lerp(a.target, b.target, t)),
    ramp: lerp(a.ramp, b.ramp, t),
    swing: lerp(a.swing, b.swing, t),
    calm: band === 0
  };
}

var diffValue = 67;
try {
  var sd = localStorage.getItem(LS_DIFF);
  if (sd !== null && !isNaN(parseInt(sd, 10))) {
    diffValue = clamp(parseInt(sd, 10), 0, 100);
  } else {                                       // arriving from the four-button picker
    var oldLvl = localStorage.getItem(LS_LEVEL);
    var fromLvl = { supereasy: 0, easy: 33, normal: 67, hard: 100 };
    if (oldLvl && fromLvl[oldLvl] !== undefined) diffValue = fromLvl[oldLvl];
  }
} catch (e) {}
var LVL = diffCfg(diffValue);

/* Records are kept per road length: a 25-point road and a 70-point road are
   not the same run, wherever the dial's name boundaries happen to fall. */
function bestKey() { return LS_BEST + '.energy' + LVL.target; }
function loadBest() {
  try { best = parseInt(localStorage.getItem(bestKey()) || '0', 10) || 0; }
  catch (e) { best = 0; }
}
try {                                            // carry older records over, once
  var legacy = localStorage.getItem(LS_BEST);
  if (legacy && !localStorage.getItem(LS_BEST + '.normal')) {
    localStorage.setItem(LS_BEST + '.normal', legacy);
  }
  var carry = { supereasy: 10, easy: 20, normal: 40, hard: 70 };
  for (var ck in carry) {
    var oldRec = localStorage.getItem(LS_BEST + '.' + ck);
    var pathKey = LS_BEST + '.path' + carry[ck];
    if (oldRec && !localStorage.getItem(pathKey)) localStorage.setItem(pathKey, oldRec);
  }
} catch (e) {}
loadBest();
var chosen = 'kitten';
try { var sc = localStorage.getItem(LS_CHAR); if (sc && ANIMALS[sc]) chosen = sc; } catch (e) {}

function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function fillRR(g, x, y, w, h, r) { rr(g, x, y, w, h, r); g.fill(); }
function ellF(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function ellR(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); }
