'use strict';

/* ==========================================================================
   0. Helpers
   ========================================================================== */
var TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

var hexCache = {};
/** Accepts "#rrggbb" or the "rgb(r,g,b)" strings mix() itself produces,
    so blended colours can be blended again (a stone getting polluted). */
function rgbOf(h) {
  if (!hexCache[h]) {
    if (h.charAt(0) === '#') {
      hexCache[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    } else {
      var m = h.match(/-?\d+/g) || [0, 0, 0];
      hexCache[h] = [+m[0], +m[1], +m[2]];
    }
  }
  return hexCache[h];
}
/** Blend two hex colours - the whole world palette is driven through this. */
function mix(a, b, t) {
  var A = rgbOf(a), B = rgbOf(b);
  return 'rgb(' + Math.round(lerp(A[0], B[0], t)) + ',' +
                  Math.round(lerp(A[1], B[1], t)) + ',' +
                  Math.round(lerp(A[2], B[2], t)) + ')';
}
/** A palette colour at a given alpha - for gradients and washes. */
function colA(h, a) {
  var v = rgbOf(h);
  return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a + ')';
}
