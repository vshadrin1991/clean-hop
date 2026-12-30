'use strict';

/* ==========================================================================
   9. Input - pointer events ride on the canvas, so overlay buttons never
      double-fire a jump. Keyboard is global.
   ========================================================================== */
function press() {
  if (paused) return;
  idleT = 0; voiceAt = IDLE_VOICE;               // you touched it - it goes quiet
  audio.init();
  if (mode === 'menu') { startGame(); return; }
  if (mode === 'over') { if (overT > 0.45) startGame(); return; }
  if (introT > 0) { skipIntro(); return; }        // a tap skips, not charges
  if (mode === 'play' && phase === 'stand') {
    if (hop.sleep > 0) { wakeUp(); return; }      // 8b: this press only wakes
    phase = 'charge'; charge = 0; chargeT = 0; eggArmed = false; audio.chargeStart();
  }
}
function release() {
  if (mode === 'play' && phase === 'charge') { if (eggArmed) doEggJump(); else doJump(); }
  else audio.chargeStop();
}
function cancelPress() {
  if (mode === 'play' && phase === 'charge') { phase = 'stand'; charge = 0; }
  eggArmed = false;
  audio.chargeStop();
}

canvas.addEventListener('pointerdown', function (e) {
  e.preventDefault();
  if (mode === 'menu') {                          // 8b: the secret sun lives here
    if (nightSeq) { if (nightT > 0.6) nightStop(); return; }
    var sun = sunPos(), dx = e.clientX - sun.x, dy = e.clientY - sun.y;
    var rr = sun.r * 2.6;                         // generous: little fingers
    if (dx * dx + dy * dy < rr * rr) sunTap();
    return;
  }
  press();
}, { passive: false });
window.addEventListener('pointerup', function () { release(); });
window.addEventListener('pointercancel', cancelPress);
window.addEventListener('blur', cancelPress);
canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

window.addEventListener('keydown', function (e) {
  if (e.target === elDiffRange && /^(Arrow|Home|End|Page)/.test(e.code)) return;  // the dial moves itself
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
    if (document.activeElement && document.activeElement.tagName === 'BUTTON' &&
        (mode !== 'play' || paused)) return;   // let a focused button do its own thing
    e.preventDefault();
    if (!e.repeat) press();
  } else if (mode === 'menu' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    e.preventDefault();
    var i = ORDER.indexOf(chosen) + (e.code === 'ArrowRight' ? 1 : -1);
    setChosen(ORDER[(i + ORDER.length) % ORDER.length]);
  } else if (mode === 'menu' && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) {
    e.preventDefault();
    setDifficulty(diffValue + (e.code === 'ArrowUp' ? 5 : -5));
  } else if (e.code === 'Escape') {
    e.preventDefault();
    if (mode === 'play') setPaused(!paused);
  } else if (e.key === 'm' || e.key === 'M') {
    audio.init(); audio.setMuted(!audio.muted);
  }
});
window.addEventListener('keyup', function (e) {
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') release();
});

/* A touch screen has no space bar and no Esc: same controls, other words. */
var COARSE = (typeof matchMedia === 'function' &&
              matchMedia('(pointer: coarse)').matches) ||
             (navigator.maxTouchPoints || 0) > 0;
if (COARSE) {
  var elKeysMenu = document.getElementById('keysMenu');
  var elKeysPause = document.getElementById('keysPause');
  if (elKeysMenu) elKeysMenu.textContent = i18n.t('ui.keysMenuTouch');
  if (elKeysPause) elKeysPause.textContent = i18n.t('ui.keysPauseTouch');
}

elMute.addEventListener('click', function () { audio.init(); audio.setMuted(!audio.muted); });
elPauseBtn.addEventListener('click', function () { if (mode === 'play') setPaused(!paused); });
document.getElementById('resumeBtn').addEventListener('click', function () { setPaused(false); });
document.getElementById('menuBtn').addEventListener('click', function () { audio.init(); toMenu(); });
document.getElementById('playBtn').addEventListener('click', function () { audio.init(); startGame(); });
document.getElementById('againBtn').addEventListener('click', function () { audio.init(); startGame(); });
document.getElementById('changeBtn').addEventListener('click', function () { audio.init(); toMenu(); });
document.addEventListener('visibilitychange', function () {
  if (document.hidden) { cancelPress(); if (mode === 'play') setPaused(true); }
});
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', function () { setTimeout(layout, 120); });

/* ---- character picker ---- */
var portraits = [];
function buildPicker() {
  owletCheck();                                  // 8b/D1: the set may be complete
  unicornCheck();                                // v10: every spark on «Средний»+
  penguinCheck();                                // v10: twenty finishes
  ORDER.sort(function (a, b) { return HERO_RANK.indexOf(a) - HERO_RANK.indexOf(b); });
  elPicker.innerHTML = '';
  portraits = [];
  ORDER.forEach(function (kind) {
    var b = document.createElement('button');
    b.className = winsSet[kind] ? 'pick won' : 'pick';   // D1: finished once
    b.type = 'button';
    if (winsSet[kind]) {                         // the ring, said out loud too
      b.setAttribute('aria-label', i18n.t('ui.finishWonAria', { name: ANIMALS[kind].name }));
      b.title = i18n.t('ui.finishWon');
    }
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', kind === chosen ? 'true' : 'false');
    b.dataset.kind = kind;
    var c = document.createElement('canvas');
    var n = document.createElement('span');
    n.className = 'nm';
    n.textContent = ANIMALS[kind].name;
    b.appendChild(c); b.appendChild(n);
    b.addEventListener('click', function () {
      audio.init(); setChosen(kind); audio.sndScore();
      tickle(kind, b);                           // 8b: five quick taps tickle
      choirTap(kind, b);                         // 8b: left-to-right choir
    });
    elPicker.appendChild(b);
    portraits.push({ kind: kind, canvas: c, btn: b });
  });
  /* 8b/D1: once the search is on, a locked slot shows someone is hiding */
  if (!owletIn() && winsCount() >= 3)
    lockedCard('owlet', '???', i18n.t('picker.owletAria'),
               i18n.t('picker.owletBubble'), i18n.t('picker.owletTip'));
  /* v10: halfway to twenty finishes, the penguin's shadow starts counting */
  if (!penguinIn() && finishes >= PENGUIN_HINT_AT) {
    var left = PENGUIN_RUNS - finishes;
    lockedCard('penguin', finishes + '/' + PENGUIN_RUNS,
               i18n.t('picker.penguinAria', { f: finishes, n: PENGUIN_RUNS }),
               i18n.t('picker.penguinBubble', { left: left }),
               i18n.t('picker.penguinTip', { left: left }));
  }
  paintPortraits();
  pickerBuilt = true;                            // v10: later penguins have just arrived
}
/** A locked «?» card: `kind`'s silhouette, a caption, and a tap that says
    what to do. It is never picked. */
function lockedCard(kind, caption, aria, bubble, tip) {
  var lb = document.createElement('button');
  lb.className = 'pick locked';
  lb.type = 'button';
  lb.dataset.lock = kind;
  lb.setAttribute('role', 'radio');
  lb.setAttribute('aria-checked', 'false');
  lb.setAttribute('aria-disabled', 'true');
  lb.setAttribute('aria-label', aria);
  lb.title = tip;
  lb.addEventListener('click', function () {
    audio.init();
    pickSay(lb, bubble);
    elHowto.textContent = tip;
    clearTimeout(howtoT);
    howtoT = setTimeout(function () { elHowto.textContent = i18n.t('ui.howto'); }, 2600);
  });
  var lc = document.createElement('canvas');
  var ln = document.createElement('span');
  ln.className = 'nm';
  ln.textContent = caption;
  lb.appendChild(lc); lb.appendChild(ln);
  elPicker.appendChild(lb);
  paintLocked(lc, kind);
  return lb;
}
/* A locked slot's silhouette - the hero's shape, without giving it away. */
function paintLocked(c, kind) {
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var cssW = c.clientWidth || 52, cssH = c.clientHeight || 52;
  c.width = Math.round(cssW * dpr); c.height = Math.round(cssH * dpr);
  var g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, cssW, cssH);
  g.save();
  g.translate(cssW * 0.5, cssH * 0.90);
  animalStamped(g, kind, cssW * 0.50, { t: 0, sil: true });
  g.restore();
}
/* ---- difficulty dial ---- */
function buildDifficulty() {
  elDiffRange.value = String(diffValue);
  elDiffRange.addEventListener('input', function () {
    audio.init();
    setDifficulty(parseInt(elDiffRange.value, 10));
  });
}
/** Apply a dial position everywhere it matters: road, record, readouts, feel. */
function setDifficulty(v) {
  var prevTarget = LVL.target, prevName = LVL.name;
  diffValue = clamp(Math.round(v), 0, 100);
  LVL = diffCfg(diffValue);
  save(LS_DIFF, String(diffValue));
  ENERGY_GOAL = LVL.target;
  elCleanFill.style.setProperty('--seg',
    ENERGY_GOAL > 24 ? '100%' : (100 / ENERGY_GOAL) + '%');
  if (parseInt(elDiffRange.value, 10) !== diffValue) elDiffRange.value = String(diffValue);

  var hue = Math.round(lerp(122, 6, diffValue / 100));   // a green road to a red one
  elDiffRange.parentNode.style.setProperty('--dialc', 'hsl(' + hue + ',62%,40%)');
  elDiffName.textContent = LVL.name;
  elDiffPath.textContent = i18n.t('ui.diffPath', { n: LVL.target });
  elDiffRange.setAttribute('aria-valuetext', i18n.t('ui.diffAria', { name: LVL.name, n: LVL.target }));
  elLvlChip.textContent = i18n.t('ui.lvlChip', { name: LVL.name, n: LVL.target });

  loadBest();                                    // each road length keeps its own record
  clean = clamp(energy / ENERGY_GOAL, 0, 1);
  updateHud();

  if (LVL.name !== prevName) audio.sndScore();         // a chime for a new name,
  else if (LVL.target !== prevTarget) {          // a soft tick per step of road
    audio.tone('sine', 520 + diffValue * 6, 520 + diffValue * 6, 0.05, 0.05);
  }
}

function setChosen(kind) {
  chosen = kind;
  save(LS_CHAR, kind);
  for (var i = 0; i < portraits.length; i++) {
    portraits[i].btn.setAttribute('aria-checked', portraits[i].kind === kind ? 'true' : 'false');
  }
}
function paintPortraits() {
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  for (var i = 0; i < portraits.length; i++) {
    var c = portraits[i].canvas;
    var cssW = c.clientWidth || 52, cssH = c.clientHeight || 52;
    c.width = Math.round(cssW * dpr);
    c.height = Math.round(cssH * dpr);
    var g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssH);
    g.save();
    g.translate(cssW * 0.5, cssH * 0.90);
    animalStamped(g, portraits[i].kind, cssW * 0.50, { t: 0, wear: heroWear(false) });
    g.restore();
  }
  var locks = elPicker.querySelectorAll('.pick.locked');   // the silhouettes too
  for (var li = 0; li < locks.length; li++)
    paintLocked(locks[li].querySelector('canvas'), locks[li].dataset.lock);
}
