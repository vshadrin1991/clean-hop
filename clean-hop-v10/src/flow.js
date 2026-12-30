'use strict';

/* ==========================================================================
   8. Game flow
   ========================================================================== */
/* Encouragement is chosen by how the run actually went, not at random. */
var MSG_START = [                                 // fell in the first few hops
  'Первый шаг всегда самый трудный. Пробуй ещё!',
  'Выключишь хоть одну лампочку — уже сбережёшь энергию!',
  'Ничего страшного: зверята готовы к новой попытке.',
  'Не спеши с зарядом — и всё получится.'
];
var MSG_MID = [                                   // a decent run
  'Каждый выключенный прибор — помощь Планете!',
  'Меньше лишнего света — больше энергии для Планеты.',
  'Электростанция уже дымит меньше. Ещё разок?',
  'Маленькие прыжки — большая экономия. Вперёд!',
  'Искры погасли, удлинители выключены. Так держать!',
  'Небо светлеет с каждым выключателем. Продолжай!'
];
var MSG_NEAR = [                                  // bar was almost full
  'Батарейка была почти полной! Ещё один заход.',
  'До финиша оставалось чуть-чуть. Не сдавайся!',
  'Ещё чуть-чуть — и вся энергия будет сбережена!',
  'Так близко! Ещё попытка — и школа заработает от солнца.'
];
var MSG_WIN = [                                   // reached the finish
  'Свет выключен, энергия сбережена — Планета говорит спасибо!',
  'Электростанция отдыхает, а небо снова голубое. Ура!',
  'Школа теперь работает от солнца и ветра. Спасибо!',
  'Вот что бывает, когда никто не оставляет свет зря.',
  'Всё лишнее выключено. Бабочки прилетели сказать спасибо!'
];

/* The parting advice: keyed by what the run switched off most. */
var TIPS = {
  lamp:    ['Уходишь из комнаты — *щёлкни выключателем*. Лампочке тоже нужен отдых!',
            'Днём светло и без лампы: *просто открой шторы*!'],
  tv:      ['Никто не смотрит? *Выключи телевизор совсем* — пульт оставляет его дремать.'],
  charger: ['Телефон зарядился? *Вынь зарядку из розетки* — иначе она греется зря.'],
  fan:     ['Уходишь — *выключи вентилятор*. Пустому стулу не жарко!'],
  iron:    ['Утюг горячий, даже когда не гладит. *Выключил — и он сразу остывает!*'],
  garland: ['Гирлянда красивая, но ей тоже нужен отдых. *Выключай, когда уходишь!*'],
  strip:   ['*Не втыкай много вилок* в один удлинитель — ему тяжело, и он может заискрить.',
            'Уходишь из дома? *Выключи удлинитель кнопкой* — и все приборы уснут разом.',
            'Искрит розетка? *Не трогай её и позови взрослых!*'],
  any:     ['Открываешь холодильник — *закрывай дверцу побыстрее*, пусть холод не убегает!',
            'Горячая вода — это тоже энергия. *Закрывай кран*, пока чистишь зубы.',
            'Приборы «спят», но всё равно едят энергию. *Выключай их кнопкой*.']
};

/** The tip that fits this run: the thing switched off most, else a general one. */
function pickTip() {
  if (lastFall === 'sparks' || lastFall === 'strip') return pick(TIPS.strip);
  var best = null, n = 0;
  for (var k in offByKind) if (offByKind[k] > n) { n = offByKind[k]; best = k; }
  return pick(best && TIPS[best] ? TIPS[best] : TIPS.any);
}

/* The hero gives the advice: its face, its voice, and the tip with the one
   thing to do highlighted. A tip marks that action as *...*. */
function setTipText(el, tip) {
  el.textContent = '';
  var parts = String(tip).split('*');
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    if (i % 2) {
      var m = document.createElement('mark');
      m.textContent = parts[i];
      el.appendChild(m);
    } else el.appendChild(document.createTextNode(parts[i]));
  }
}
function paintFace(c) {
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var cssW = c.clientWidth || 64, cssH = c.clientHeight || 64;
  c.width = Math.round(cssW * dpr);
  c.height = Math.round(cssH * dpr);
  var g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, cssW, cssH);
  g.save();
  g.translate(cssW * 0.5, cssH * 0.90);
  animalStamped(g, chosen, cssW * 0.50, { t: 0, wear: heroWear(true) });   // 8b
  g.restore();
}
function showAdvice(face, who, text, tip) {
  var an = ANIMALS[chosen], vo = VOICES[chosen];
  who.textContent = i18n.t('ui.advises', { voice: vo ? vo.say + ' ' : '', name: an.name });
  setTipText(text, tip);
  paintFace(face);
  faceTaps = 0;                                  // 8b: taps count per card
}
/* A card whose body can still scroll fades its lower edge; one that fits
   shows no fade at all. */
function syncMore(overlay) {
  var card = overlay.querySelector('.card'), b = overlay.querySelector('.cbody');
  if (!card || !b) return;
  card.classList.toggle('more', b.scrollTop + b.clientHeight < b.scrollHeight - 2);
}
/* The menu never scrolls: when the heroes and the difficulty dial need
   more room than the screen has, the body zooms down just enough to show
   them all at once. The footer button keeps its full size. */
var elMenuFit = document.getElementById('menuFit'), FIT_MIN = 0.5;
function fitMenu() {
  var b = elMenu.querySelector('.cbody');
  if (elMenu.classList.contains('hidden')) return;
  var z = 1;
  elMenuFit.style.zoom = '';
  for (var i = 0; i < 8 && z > FIT_MIN && b.scrollHeight > b.clientHeight + 1; i++) {
    z = Math.max(FIT_MIN, Math.min(z - 0.01, z * b.clientHeight / b.scrollHeight));
    elMenuFit.style.zoom = z;
  }
  syncMore(elMenu);
}
/** Pick the line that matches this run's story. */
function encouragement(isNew) {
  if (won && eggSecret) return i18n.t('over.secretQuiet');
  if (won) return isNew ? i18n.t('over.recordWin') : pick(MSG_WIN);
  if (isNew && score >= 5) return i18n.t('over.recordTeam');
  if (clean >= 0.7) return pick(MSG_NEAR);
  if (score < 5) return pick(MSG_START);
  return pick(MSG_MID);
}

function updateHud() {
  elScore.textContent = score;
  elBest.textContent = Math.max(best, score);
  var pct = Math.round(clean * 100);
  if (pct !== cleanPctShown) {
    cleanPctShown = pct;
    elCleanFill.style.width = 'max(0px, calc(' + pct + '% - 2px))';
  }
  elCleanPct.textContent = Math.min(energy, ENERGY_GOAL) + '/' + ENERGY_GOAL;
  elEnergyExtra.textContent = energy > ENERGY_GOAL ? '+' + (energy - ENERGY_GOAL) : '';
  elMeter.classList.toggle('full', energy >= ENERGY_GOAL);     // v10: the battery glows
}

function reset() {
  stones.length = 0; items.length = 0; parts.length = 0;
  ripples.length = 0; pops.length = 0;
  courseStale = false;                             // v10.3: a new run starts square
  score = 0; stonesCleared = 0; leaves = 0; energy = 0; offByKind = {}; stripsOff = 0; sparksMade = 0;
  T = 0; stoneId = 0; lastWasCrumble = false;
  fallT = 0; overT = 0; shake = 0; charge = 0;
  lastFall = null; stripHint = null; hop.swim = false;
  flyers.length = 0; tweens.length = 0;
  camKick = 0; camKickV = 0; hitStop = 0; winFlash = 0;
  flipStreak = 0; hop.dizzy = 0;                   // v10 «Голова кружится»
  if (QUALITY !== 2) {                             // a fresh run gets full shine
    QUALITY = 2; qBadT = 0;
    layout();
  }
  clean = 0; cleanShown = 0; cleanPctShown = -1;
  /* the double-blink cue replays every run */
  for (var fi = 0; fi < factories.length; fi++) {
    var fa = factories[fi];
    fa.blinked = 0; fa.blinkT = 0; fa.onT = 0; fa.ignited = 0;
  }
  for (var si = 0; si < shore.length; si++) {
    var so = shore[si];
    so.blinked = 0; so.blinkT = 0; so.onT = 0; so.ignited = 0;
  }
  elCleanFill.style.setProperty('--seg',
    ENERGY_GOAL > 24 ? '100%' : (100 / ENERGY_GOAL) + '%');
  won = false; finishSpawned = false; finishCued = false; finishStone = null;
  fireworksT = 0; fireworkBursts = 0;
  eggArmed = false; eggSecret = false; eggT = 0; hop.egg = null; hop.cape = false;
  sunBoost = 0; winT = 0; cheerT = 0;
  bullseyes = 0; shadesOn = false;               // 8b: the rewards are per-run
  firefly.on = false;                            // 8b: the friend comes fresh
  choirPos = 0;                                  // 8b: the choir waits in the menu
  elOver.classList.remove('win');

  var start = makeStone(VW * 0.26, groundY - Math.max(42, VH * 0.075),
                        Math.max(120, VW * 0.30), 'start');
  start.visited = true;
  stones.push(start);
  lastX = start.ax; lastTop = start.baseY; lastW = start.w;

  hop.x = start.ax; hop.y = stoneTop(start);
  hop.vx = 0; hop.vy = 0; hop.rot = 0; hop.rotV = 0;
  hop.sqz = 0; hop.sqzV = 0; hop.alpha = 1;
  hop.v0 = 0; hop.pose = null; hop.flip = false; hop.flipT = 0; hop.spin = 0;
  hop.focus = 0;                                  // v10: every run starts with a calm face
  hop.onStone = start; hop.offset = 0;
  hop.act = null; hop.actLeft = 0; hop.actT = rand(2.5, 4.5);
  hop.tailPhase = 0; hop.speak = 0; hop.sleep = 0; hop.zT = 0; hop.whee = 0;
  idleT = 0; voiceAt = IDLE_VOICE;

  camLo = start.ax - camHeroOff();
  camX = camLo;
  phase = 'stand';

  for (var i = 0; i < 6; i++) spawnStone();
  updateHud();
}

/** The menu sits on a really-restored world - clean sky, dark factories,
   dormant gadgets - so starting a run can show everything switching on. */
function menuWorld() {
  clean = 1; cleanShown = 1;
  for (var i = 0; i < factories.length; i++) {
    var f = factories[i];
    f.lightOn = 0; f.blinked = 1; f.blinkT = 0; f.onT = 0; f.ignited = 0;
  }
  for (var si = 0; si < shore.length; si++) {
    var so = shore[si];
    so.lightOn = 0; so.blinked = 1; so.blinkT = 0; so.onT = 0; so.ignited = 0;
  }
  for (var st = 0; st < stones.length; st++)
    if (stones[st].gadget) stones[st].gadget.wake = 0;
}

/** The "lights come on" cascade: the visible factories and street lamps
   switch on left to right across the screen, then the island gadgets wake
   in the same sweep. Lights off screen simply come on at once. */
function cueIntro() {
  var i, x, vis = [], all = [], o;
  for (i = 0; i < factories.length; i++) {
    o = factories[i];
    x = ((o.x - camX * 0.07 + 320) % (VW * 2.2) + VW * 2.2) % (VW * 2.2) - 320;
    all.push(o);
    if (x > -300 && x < VW + 300) vis.push({ o: o, x: x });
  }
  for (i = 0; i < shore.length; i++) {
    o = shore[i];
    if (o.kind === 'lamp') {
      x = ((o.x - camX * 0.32 + 240) % (VW * 1.9) + VW * 1.9) % (VW * 1.9) - 240;
      if (x > -140 && x < VW + 140) vis.push({ o: o, x: x });
    }
    all.push(o);
  }
  for (i = 0; i < all.length; i++) { all[i].onAt = 0; all[i].ignited = 0; all[i].onT = 0; }
  vis.sort(function (a, b) { return a.x - b.x; });
  for (i = 0; i < vis.length; i++)
    vis[i].o.onAt = REDUCED ? 0.15 : 0.15 + 0.06 * i;

  var gs = [];
  for (i = 0; i < stones.length; i++) {
    var g = stones[i].gadget;
    if (g) gs.push({ o: g, x: stones[i].ax - camX + g.dx * stones[i].w });
  }
  gs.sort(function (a, b) { return a.x - b.x; });
  for (i = 0; i < gs.length; i++)
    gs[i].o.wakeAt = REDUCED ? 0.35 : 0.35 + 0.12 * i;
}

/** One tap skips the intro: everything snaps to where it was heading. */
function skipIntro() {
  introT = 0;
  cleanShown = clean;
  for (var i = 0; i < factories.length; i++) {
    var f = factories[i];
    f.onAt = 0; f.ignited = 1; f.onT = 0; f.lightOn = 1;
  }
  for (var si = 0; si < shore.length; si++) {
    var so = shore[si];
    so.onAt = 0; so.ignited = 1; so.onT = 0; so.lightOn = 1;
  }
  for (var st = 0; st < stones.length; st++)
    if (stones[st].gadget) { stones[st].gadget.wake = 1; stones[st].gadget.wakeAt = 0; }
  bannerT = Math.max(bannerT, 2.3);                    // the banner eases out
}

function startGame() {
  nightStop(); night = 0; nightSparks = [];            // 8b: play is always day
  var from = cleanShown;                               // the world on screen
  introT = ((typeof INTRO_ON === 'undefined' || INTRO_ON !== false) &&
            from >= 0.3) ? INTRO : 0;
  introClicks = 0;
  reset();
  runsPlayed++; save(LS_RUNS, String(runsPlayed));     // v10 «Юбилей»
  cleanShown = from;                                   // ease down, don't snap
  introBanner = introT > 0 && from >= 0.6;
  bannerT = 0;
  if (introT > 0) cueIntro();
  mode = 'play';
  setPaused(false);
  elPauseBtn.hidden = false;
  elMenu.classList.add('hidden');
  elOver.classList.add('hidden');
}

/** Freeze the whole world: no time passes, so nothing drifts or crumbles. */
function setPaused(v) {
  paused = v;
  if (v) {
    cancelPress();
    elPause.classList.remove('hidden');
    showAdvice(elPauseFace, elPauseWho, elPauseTip, pick(TIPS.any));
    syncMore(elPause);
  }
  else elPause.classList.add('hidden');
}
function toMenu() {
  mode = 'menu';
  setPaused(false);
  elPauseBtn.hidden = true;
  introT = 0; introBanner = false;
  reset();
  menuWorld();
  elOver.classList.add('hidden');
  elMenu.classList.remove('hidden');
  buildPicker();                                 // 8b/D1: new wins may show
  eggsAtMenu();                                  // 8b: day banner, Earth Hour
  fitMenu();
}
/** The card's little parade: this run's gadgets, lit on the left, dark on
   the right - drawn through the same display-resolution sprite cache. */
var STRIP_SPR = { lamp: 'island-lamp', tv: 'gadget-tv',
                  charger: 'gadget-charger', fan: 'gadget-fan',
                  iron: 'gadget-iron', garland: 'gadget-garland' };
function paintOverStrip() {
  var cv = document.getElementById('overStrip');
  var kinds = [];
  for (var k in offByKind) if (offByKind[k] > 0) kinds.push(k);
  cv.classList.toggle('empty', !kinds.length || !spritesReady);
  if (!kinds.length || !spritesReady) return;
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var W = cv.clientWidth || 320, H = 56;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  var g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  var n = kinds.length, cell = Math.min(64, W / n), cw = cell * 0.78;
  var boxH = H - 12;
  for (var i = 0; i < n; i++) {
    var name = STRIP_SPR[kinds[i]], b = BIT[name];
    if (!b) continue;
    var lit = n === 1 ? 0 : 1 - i / (n - 1);         // fades out left → right
    var cx = W / 2 + (i - (n - 1) / 2) * cell;       // the cell's centre
    var h = Math.min(boxH, cw / b.ar), w2 = h * b.ar; // fit by height
    var x = cx - w2 / 2;
    if (lit > 0.05) {                                // a soft pool of light
      g.save();                                      // clipped to its own cell
      g.beginPath();
      g.rect(cx - cell / 2, 0, cell, H);
      g.clip();
      g.globalCompositeOperation = 'lighter';
      var gg = g.createRadialGradient(cx, H - h * 0.55, 2,
                                      cx, H - h * 0.55, w2 * 0.72);
      gg.addColorStop(0, 'rgba(255,216,115,' + 0.30 * lit + ')');
      gg.addColorStop(1, 'rgba(255,216,115,0)');
      g.fillStyle = gg;
      ellF(g, cx, H - h * 0.55, w2 * 0.72, w2 * 0.5);
      g.restore();
    }
    sprOn(g, name, x, H - h - 7, w2, h, { clean: 1, lit: lit });
    g.globalAlpha = 0.35;                            // feet on a soft shadow
    g.fillStyle = 'rgba(32,48,58,.5)';
    ellF(g, cx, H - 5, w2 * 0.34, 3);
    g.globalAlpha = 1;
  }
}

/* The title after a fall: praise every spark caught, and say «много» only
   when there really are many. No number in the text, so no plural forms. */
function sparkTitle(n) {
  if (n >= 5) return i18n.t('over.spark5');
  if (n >= 2) return i18n.t('over.spark2');
  if (n === 1) return i18n.t('over.spark1');
  return i18n.t('ui.overDefault');
}

function gameOver() {
  mode = 'over';
  overT = 0;
  setPaused(false);
  elPauseBtn.hidden = true;
  audio.chargeStop();
  var isNew = !eggSecret && score > best;       // a secret shortcut sets no record
  if (isNew) { best = score; save(bestKey(), String(best)); }
  elOverTitle.textContent = won ? (eggSecret ? i18n.t('over.wonSecret') : i18n.t('over.won'))
    : lastFall === 'sparks' ? i18n.t('over.lostSparks')
    : sparkTitle(leaves);
  var t0 = performance.now();                    // the score rolls up to its total
  (function tick(now) {
    var p = clamp((now - t0) / 650, 0, 1);
    elFinal.textContent = Math.round(score * (1 - Math.pow(1 - p, 3)));
    if (p < 1 && mode === 'over') requestAnimationFrame(tick);
  })(t0);
  elFinalEnergy.textContent = energy <= ENERGY_GOAL
    ? i18n.t('ui.energyOf', { e: energy, g: ENERGY_GOAL })
    : i18n.t('ui.energyBeyond', { e: energy, g: ENERGY_GOAL });
  elFinalLeaves.textContent = leaves;
  elFinalBest.textContent = best;
  elNewBest.classList.toggle('hidden', !isNew);
  elEcoMsg.textContent = encouragement(isNew);
  elOver.classList.toggle('win', won);
  elOver.classList.remove('hidden');
  showAdvice(elTipFace, elTipWho, elTipMsg, pickTip());
  eggsAtGameOver();                              // 8b: medal, diver, bedtime
  syncMore(elOver);
  paintOverStrip();
  updateHud();
  if (won) audio.sndWinCard(); else audio.sndOver();
  var vc = chosen;                       // the hero says it as the bubble pops in
  setTimeout(function () {
    if (mode === 'over' && VOICES[vc]) VOICES[vc].snd();
  }, REDUCED ? 0 : 900);
}

function fallIn(reason) {
  if (phase === 'fall') return;
  hop.egg = null;
  eggArmed = false;
  lastFall = reason;
  hop.swim = (reason === 'sludge' || reason === 'sink') && cleanShown >= 0.9;   // v10
  audio.chargeStop();
  phase = 'fall';
  fallT = 0;
  if (hop.flip) { hop.rot += flipAngle(); hop.flip = false; }   // v10: tumble on from mid-flip
  hop.rotV = rand(-4.5, 4.5);
  hop.sqz = 0.30; hop.sqzV = 0;                  // stretched thin by the plunge
  hop.onStone = null;
  splat(hop.x, groundY);
  audio.sndSplat();
  shake = 9;
  popup(hop.x, groundY - KW * 2.2, reason === 'sparks' ? i18n.t('popups.sparks') : i18n.t('popups.ouch'), '#ffd44a');
}

/** Click - the island's gadget goes off, and the energy saved is worth a point. */
function switchOff(s) {
  var G = s.gadget, K = GADGETS[G.kind], top = stoneTop(s);
  var gx = s.x + G.dx * s.w, gy = top - audio.gadgetH(G.kind) * 0.8;
  G.on = false;
  G.offT = T;                              // for the little "off" puff
  tw(0.18, function (k) { G.glow = 1 - k; });   // the glow folds up, not cuts
  energy++;
  offByKind[G.kind] = (offByKind[G.kind] || 0) + 1;
  score += 1;
  clean = clamp(energy / ENERGY_GOAL, 0, 1);
  popup(gx, top - KW * 2.9, K.label, '#a8f07a', LABEL_DUR);
  flyScore(gx, gy, '+1', '#a8f07a');
  flyScore(gx, gy, '⚡', '#ffd44a', 'batt');       // the saved energy flies home
  sparkle(gx, gy, '#a8f07a');
  if (!REDUCED) {
    /* the world pulse: a light ring rolls out over the water */
    ripples.push({ x: gx, y: groundY + 2, r: 1, vr: U * 5, life: 0.6, max: 0.6,
                   c: P.glow || '#ffd98a', a: 0.25, lw: 3, add: 1 });
    camKick = 3; camKickV = 0;
  }
  audio.sndSwitch();
  if (K.snd) K.snd();
  updateHud();
  checkFinishCue();
  if (s.strip && !s.stripCut) s.stripWait = 0.45;  // a beat later its strip goes too
  if (G.kind === 'iron') eggFound('iron');           // 8b: the rare find
}

/** The gadget is off, so its power strip clicks off too - worth two more. */
function stripSwitchOff(s) {
  var top = stoneTop(s), sx = s.x + s.stripX;
  s.stripCut = true;
  stripsOff++;                                   // 8b: for the switch master
  score += 2;
  popup(sx, top - KW * 3.7, i18n.t('popups.stripOff'), '#ffe27a', LABEL_DUR);
  flyScore(sx, top - KW, '+2', '#ffe27a');
  sparkle(sx + s.strip * 0.9, top - 4, '#ffe27a');
  audio.sndStripOff();
  updateHud();
}

function land(s, top) {
  var wasEgg = hop.egg;                        // 8b: a cape flies in with it
  hop.egg = null;
  // Landing on the power strip is the miss - jump over it, not into it.
  if (s.strip) {
    var tx = s.x + s.stripX;
    if (Math.abs(hop.x - tx) < s.strip + KW * 0.22) {
      hop.y = top;
      sparkle(hop.x, top - 4, '#fff3a0');             // it bites back
      sparkle(hop.x, top - 4, '#ffc93c');
      if (!s.stripCut) audio.sndZap();
      fallIn(s.stripCut ? 'strip' : 'sparks');
      return;
    }
  }
  var impact = hop.v0 > 0 ? clamp(hop.vy / hop.v0, 0, 1) : 0;   // v10: 0 soft .. 1 hard
  phase = 'stand';
  hop.onStone = s;
  hop.y = top;
  hop.vy = 0;
  hop.rot = 0;
  hop.sqz = -(0.12 + 0.08 * impact); hop.sqzV = 0; // landing squash grows with the fall
  flipStreak = hop.flip ? flipStreak + 1 : 0;      // v10 «Голова кружится»: flips in a row
  if (hop.flip) {                                  // (Decision 3) landed mid-somersault:
    hop.spin = flipAngle() % TAU;                  // keep the angle, right itself the
    if (hop.spin > Math.PI) hop.spin -= TAU;       // short way (update() decays spin)
    hop.flip = false;
  }
  if (flipStreak >= 3) {
    flipStreak = 0;
    hop.dizzy = 3;
    heroSay(i18n.t('speech.dizzy'), '#ffd44a', 0, 2.6);
    eggFound('dizzy');
  }

  var off = hop.x - s.x;
  dust(hop.x, top);
  impactBurst(s, top);

  if (!s.visited) {
    s.visited = true;
    stonesCleared++;
    var acc = 1 - Math.min(1, Math.abs(off) / (s.w * 0.5));
    if (acc > 0.72) {
      score += 2;
      popup(hop.x, top - KW * 2.1, i18n.t('popups.center'), '#ffd44a');
      sparkle(hop.x, top - KW * 0.6, '#ffd44a');
      flyScore(hop.x, top - KW * 1.7, '+2', '#ffd44a');
      camKick = 8; camKickV = 0;
      hitStop = 0.075;                            // a beat of stillness on a bullseye
      audio.sndPerfect();
    } else {
      score += 1;
      popup(hop.x, top - KW * 2.0, '+1', '#ffffff');
      flyScore(hop.x, top - KW * 1.6, '+1', '#ffffff');
      camKick = 4.5; camKickV = 0;
      audio.sndScore();
    }
    updateHud();
    shadesStreak(acc);                             // 8b: bullseyes earn the shades
    if (s.gadget && s.gadget.on) s.gadget.wait = 0.2;   // a beat later: click, lights out
  } else {
    audio.sndLand();
    bullseyes = 0;                                 // 8b: a plain landing ends it
  }

  // settle onto the stone so the hopper never dangles off the edge
  var limit = s.w * 0.5 - KW * 0.24;
  if (s.strip) {                               // ...and never onto the strip
    var lo = s.stripX + s.strip + KW * 0.24;
    hop.offset = clamp(off, Math.min(lo, limit), limit);
  } else {
    hop.offset = clamp(off, -limit, limit);
  }
  hop.x = s.x + hop.offset;

  /* D3, the landing step: coming down on the gadget shuffles the hero onto
     free grass - a quick side-step, never onto the strip, never off the rim;
     if no free spot fits, the hero just stays put */
  var G = s.gadget;
  if (G) {
    var gx = G.dx * s.w;
    var need = HERO_W * 0.5 + audio.gadgetW(G.kind) * 0.5;
    if (Math.abs(hop.offset - gx) < need) {
      var rim = s.w * 0.5 - B * 0.2;
      var dir = gx >= 0 ? -1 : 1;                  // toward the island centre
      var spot = clamp(gx + dir * need, -rim, rim);
      if (s.strip) {                               // never onto the strip
        var sLo = s.stripX + s.strip + KW * 0.24;
        spot = clamp(spot, Math.min(sLo, rim), rim);
      }
      if (Math.abs(spot - gx) >= need) {
        var o0 = hop.offset;
        var stp = clamp(spot - o0, -0.35 * B, 0.35 * B);
        if (Math.abs(stp) > 0.5)
          tw(0.15, function (k) { hop.offset = o0 + stp * k; });
      }
    }
  }

  if (s.type === 'crumble' && !s.trig) { s.trig = true; s.tt = 0; audio.sndCrack(); }
  if (s.type === 'finish' && !won) {
    won = true;
    phase = 'cheer';
    winT = 0; cheerT = 0;
    sparkle(hop.x, hop.y - KW * 0.8, '#ffd44a');
    winFlash = 1;
    if (LVL.value >= 84 && !wasEgg) {              // v10 «Салют»: «Сложный» is done
      fireworksT = 2.8; fireworkNext = 0;
      eggFound('fireworks');
    }
    if (wasEgg) {                                // 8b/B6: the cape's own line
      hop.cape = true;                           // it stays on for the cheer
      popup(hop.x, hop.y - KW * 3.1, i18n.t('popups.superHero'), '#ffd44a', 2.4);
      sparkle(hop.x, hop.y - KW * 2.2, '#ff8fb0');
      eggFound('cape');
    }
    audio.sndFanfare();
  }
}

/* v10: the hero's jump body language, as goals for the squash spring.
   sqz > 0 is tall and thin, < 0 short and wide; lean tips the body back
   around its feet (every jump goes right); crouch dips the head. */
var NEUTRAL_POSE = { sqz: 0, lean: 0, crouch: 0 };
function jumpPose(ph, ch, vy, v0) {
  if (ph === 'charge') {
    var e = 1 - (1 - ch) * (1 - ch);                 // ease-out: sinks in fast
    return { sqz: -0.24 * e, lean: -0.12 * e, crouch: e };
  }
  if (ph === 'air' && v0 > 0)                         // stretched at speed, round at the apex
    return { sqz: 0.10 * clamp(Math.abs(vy) / v0, 0, 1), lean: 0, crouch: 0 };
  return NEUTRAL_POSE;
}
/** (Decision 3) how far through its somersault the hero is, in radians. */
function flipAngle() {
  var u = clamp(hop.flipT / hop.flipDur, 0, 1);
  return TAU * u * u * (3 - 2 * u);                  // smoothstep: tuck, roll, open
}

/* v10 focus face: while the jump is held the hero frowns at its target -
   the upper lids come down, slanting to the nose, and the eyes follow the
   aim ring out as the power swings. f is hop.focus (eased 0..1), ch the
   live power, armed = the secret jump is aimed. The optional parts
   (Decisions 1-3) each add one line above the return. */
function focusFace(f, ch, armed) {
  var ff = { lid: f, look: (0.40 + 0.40 * ch) * f };
  ff.tongue = clamp((f - 0.35) / 0.65, 0, 1);    // (Decision 1) tongue out in concentration
  ff.flush = ch > 0.85 ? f * (ch - 0.85) / 0.15 : 0;   // (Decision 2) straining at full power
  if (armed) { ff.lid = 0; ff.tongue = 0; ff.flush = 0; }   // (Decision 3) the secret: star-struck
  ff.wow = !!armed && f > 0.5;
  return ff;
}

/* v10 egg 20 «Голова кружится»: somersaults landed in a row */
var flipStreak = 0;
/** A small five-point star in the spark yellow - on g, or the main canvas. */
function drawStar(x, y, r, g) {
  g = g || ctx;
  g.fillStyle = '#ffd44a';
  g.beginPath();
  for (var k = 0; k < 10; k++) {
    var rk = k % 2 ? r * 0.45 : r, a = -Math.PI / 2 + k * Math.PI / 5;
    g.lineTo(x + Math.cos(a) * rk, y + Math.sin(a) * rk);
  }
  g.closePath();
  g.fill();
}

function doJump() {
  var p = clamp(charge, 0.04, 1);
  var d = MIN_D + p * (MAX_D - MIN_D);
  var apex = VH * (0.13 + 0.10 * p);
  var t = 0.60 + 0.30 * p;
  hop.g = 8 * apex / (t * t);
  hop.vy = -4 * apex / t;
  hop.vx = d / t;
  hop.onStone = null;
  hop.v0 = -hop.vy;                               // v10: the flight's top speed
  hop.sqz = 0.10 + 0.14 * p; hop.sqzV = 0;        // take-off stretch grows with power
  hop.flip = p >= 0.92 && !REDUCED;               // (Decision 3) full power somersaults
  hop.flipT = 0; hop.flipDur = t * 0.8;
  dust(hop.x, hop.y);                             // kicked off the grass
  phase = 'air';
  hushSay();                                      // v10: off to the next island
  charge = 0;
  audio.chargeStop();
  audio.sndJump(p);
  hop.whee = 0.35;                                // (Decision 4) "Хоп!" - the mouth pops open
}
/** Held long enough: the secret reveals itself. */
function armEgg() {
  eggArmed = true;
  eggT = 0;                                      // the aim glides out over 0.8 s
  eggGap = finishGap();                          // where a new meadow would appear
  charge = 1;
  audio.chargeStop();                                  // no ten-second whine: a chime instead
  audio.sndTwinkle();
  sparkle(hop.x, hop.y - KW * 0.8, '#ffd44a');
  sparkle(hop.x, hop.y - KW * 0.8, '#ffffff');
  /* centred on the screen, not on the hero: a long word near the left
     edge of a narrow phone would run off it */
  popup(camX + VW / 2, hop.y - KW * 2.6, i18n.t('popups.secretJump'), '#ffd44a', LABEL_DUR);
}
/** The secret jump's landing spot: the meadow if it is already there, else
    the spot where it will appear. World units: { x, top }. */
function eggTarget() {
  if (finishStone) return { x: finishStone.x, top: stoneTop(finishStone) };
  return { x: lastX + finishGap(eggGap), top: finishBaseY() };
}
/** Let go while armed: one tall arc that comes down on the meadow's centre. */
function doEggJump() {
  eggSecret = clean < 1;                         // the goal was not reached yet
  eggFound('secret-jump');
  var f = finishStone || spawnFinish(eggGap);
  var dx = f.x - hop.x, dy = stoneTop(f) - hop.y;    // dy > 0: the meadow sits lower
  var H = VH * 0.34 / Z;                         // apex height above the take-off
  var T = clamp(0.9 + dx / (VW * 1.4), 1.1, 2.0);    // flight time
  var k = (Math.sqrt(2 * H) + Math.sqrt(Math.max(0, 2 * H + 2 * dy))) / T;
  hop.g = k * k;
  hop.vy = -k * Math.sqrt(2 * H);
  hop.vx = dx / T;
  hop.egg = f;                                   // only this island may catch us
  hop.onStone = null;
  hop.sqz = 0.2; hop.sqzV = 0;
  hop.v0 = -hop.vy; hop.flip = false;             // v10: the secret leap never flips
  phase = 'air';
  hushSay();                                      // v10: off to the next island
  charge = 0;
  eggArmed = false;
  eggTrailT = 0;
  audio.chargeStop();
  audio.sndJump(1);
  hop.whee = 0.35;                                // (Decision 4) "Хоп!" - the mouth pops open
}
