'use strict';

/* ==========================================================================
   12. Main loop - fixed-step physics, rendered every animation frame
   ========================================================================== */
var lastT = 0, acc = 0, STEP = 1 / 120;
var QUALITY = 2;                                   // 2 full, 1 lean, 0 leanest
var fpsWin = new Float32Array(60), fpsIdx = 0, fpsN = 0, fpsSum = 0;
var fpsAvg = 60, qBadT = 0;

function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastT) lastT = ts;
  var dt = (ts - lastT) / 1000;
  lastT = ts;
  if (dt > 0.25) dt = 0.25;

  /* rolling 60-frame FPS; if it sags, shed decorative layers for good */
  if (dt > 0) {
    fpsSum += dt - fpsWin[fpsIdx];
    fpsWin[fpsIdx] = dt;
    fpsIdx = (fpsIdx + 1) % 60;
    if (fpsN < 60) fpsN++;
    fpsAvg = fpsN / fpsSum;
    if (fpsN >= 60 && mode === 'play' && QUALITY > 0) {
      var lim = QUALITY === 2 ? 50 : 40;
      qBadT = fpsAvg < lim ? qBadT + dt : 0;
      if (qBadT >= 2) {
        QUALITY--;
        qBadT = 0;
        if (QUALITY === 0) layout();               // DPR drops to 1.5 there
      }
    }
  }
  if (hitStop > 0) {
    hitStop -= dt;                               // hold the frame on a bullseye
    acc = 0;
  } else if (paused) {
    acc = 0;                                     // resume without a time jump
  } else {
    acc += dt;
    var steps = 0;
    while (acc >= STEP && steps < 40) { update(STEP); acc -= STEP; steps++; }
    if (steps >= 40) acc = 0;
  }
  render();
}

/* ==========================================================================
   13. Boot
   ========================================================================== */
i18n.init();                                        // 0: language before anything paints
loadSprites(function () { paintPortraits(); });  // picker art pops in when ready
buildPicker();
buildDifficulty();
['menu', 'pause', 'over'].forEach(function (id) {
  var ov = document.getElementById(id), b = ov.querySelector('.cbody');
  if (b) b.addEventListener('scroll', function () { syncMore(ov); });
  window.addEventListener('resize', function () { syncMore(ov); });
  syncMore(ov);
});
setDifficulty(diffValue);
layout();
reset();
menuWorld();
eggsAtMenu();                                    // 8b: day banner, Earth Hour
fitMenu();
window.addEventListener('resize', fitMenu);
if (document.fonts) document.fonts.ready.then(fitMenu);   // the real font's lines
audio.setMuted(audio.muted);
updateHud();
requestAnimationFrame(frame);
