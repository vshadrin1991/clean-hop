'use strict';

/* ==========================================================================
   8b. Easter eggs. Small secrets a young player finds by tapping, waiting
       and playing. None adds points or touches a record. Each is noted in
       localStorage the first time it is found and plays again every time.
   ========================================================================== */
var LS_EGGS = 'cleanHop.eggs.v1';
/* Every egg, in the order the face-tap hints walk through them. A hint
   marks the thing to try as *...*, like the tips do; an egg whose hint is
   null is never suggested. */
var EGGS = [
  { id: 'secret-jump', hint: i18n.t('eggs.hints.secret-jump') },
  { id: 'chatter', hint: null },
  { id: 'tickle', hint: i18n.t('eggs.hints.tickle') },
  { id: 'title', hint: i18n.t('eggs.hints.title') },
  { id: 'sleep', hint: i18n.t('eggs.hints.sleep') },
  { id: 'master', hint: i18n.t('eggs.hints.master') },
  { id: 'diver', hint: i18n.t('eggs.hints.diver') },
  { id: 'bedtime', hint: null },
  { id: 'earth-hour', hint: i18n.t('eggs.hints.earth-hour') },
  { id: 'choir', hint: i18n.t('eggs.hints.choir') },
  { id: 'shades', hint: i18n.t('eggs.hints.shades') },
  { id: 'firefly', hint: i18n.t('eggs.hints.firefly') },
  { id: 'cape', hint: i18n.t('eggs.hints.cape') },
  { id: 'iron', hint: i18n.t('eggs.hints.iron') },
  { id: 'earth-hour-real', hint: i18n.t('eggs.hints.earth-hour-real') },
  { id: 'energy-day', hint: null },
  { id: 'new-year', hint: null },
  { id: 'owlet', hint: i18n.t('eggs.hints.owlet') },
  /* v10 */
  { id: 'unicorn', hint: i18n.t('eggs.hints.unicorn') },
  { id: 'dizzy', hint: i18n.t('eggs.hints.dizzy') },
  { id: 'swim', hint: i18n.t('eggs.hints.swim') },
  { id: 'fireworks', hint: i18n.t('eggs.hints.fireworks') },
  { id: 'jubilee', hint: i18n.t('eggs.hints.jubilee') },
  { id: 'penguin', hint: i18n.t('eggs.hints.penguin') }
];
var eggsFound = {};
function loadEggs() {
  eggsFound = {};
  try {
    var ids = JSON.parse(localStorage.getItem(LS_EGGS) || '[]');
    if (Array.isArray(ids)) for (var i = 0; i < ids.length; i++) eggsFound[ids[i]] = true;
  } catch (e) {}
}
loadEggs();

var elEggToast = document.getElementById('eggToast'), eggToastT = 0;
/** The one-line «found it» toast at the bottom of the screen. */
function eggToast(text) {
  elEggToast.textContent = text;
  elEggToast.classList.add('show');
  clearTimeout(eggToastT);
  eggToastT = setTimeout(function () { elEggToast.classList.remove('show'); }, 1800);
}
/** Note an egg as found. The first time it chimes, shows the toast and
    returns true; after that it stays quiet and returns false. */
function eggFound(id) {
  if (eggsFound[id]) return false;
  eggsFound[id] = true;
  var ids = [];
  for (var k in eggsFound) ids.push(k);
  save(LS_EGGS, JSON.stringify(ids));
  audio.sndTwinkle();
  eggToast(i18n.t('eggs.toastFound'));
  return true;
}

/* A5 «Болтушка»: tap the hero's face on the pause or game-over card and
   it speaks again, with a hint for an egg not found yet. The third tap on
   one card is an egg of its own. */
var FUN_LINES = [
  'Все секреты найдены! Теперь ты — *мастер энергосбережения*.',
  'Секретов больше нет… Главный секрет простой: *выключай свет, когда уходишь*!'
];
var hintAt = 0, faceTaps = 0;
/** The next hint, walking round the eggs not found yet; a fun line once
    every hinted egg is found. */
function nextHint() {
  for (var i = 0; i < EGGS.length; i++) {
    var e = EGGS[(hintAt + i) % EGGS.length];
    if (e.hint && !eggsFound[e.id]) {
      hintAt = (hintAt + i + 1) % EGGS.length;
      return e.hint;
    }
  }
  return pick(FUN_LINES);
}
function faceTap(face, text) {
  audio.init();
  if (VOICES[chosen]) VOICES[chosen].snd();
  if (face.animate && !REDUCED) {
    face.animate([{ transform: 'none' },
                  { transform: 'translateY(-10px) rotate(-6deg)', offset: 0.35 },
                  { transform: 'translateY(1px) rotate(3deg)', offset: 0.7 },
                  { transform: 'none' }], { duration: 500, easing: 'ease-out' });
  }
  setTipText(text, nextHint());
  if (++faceTaps === 3) eggFound('chatter');
}
elTipFace.addEventListener('click', function () { faceTap(elTipFace, elTipMsg); });
elPauseFace.addEventListener('click', function () { faceTap(elPauseFace, elPauseTip); });

/* A1 «Щекотно!»: tap the same hero in the picker five times within three
   seconds and it giggles, hops and spins. */
var tickleKind = null, tickleN = 0, tickleT0 = 0;
/** The portrait's name label speaks for a moment, then comes back. */
function pickSay(btn, text) {
  var n = btn.querySelector('.nm');
  if (!n) return;
  clearTimeout(n.sayT);
  n.textContent = text;
  n.classList.add('say');
  n.sayT = setTimeout(function () {
    n.textContent = ANIMALS[btn.dataset.kind] ? ANIMALS[btn.dataset.kind].name : '???';
    n.classList.remove('say');
  }, 1600);
}
function tickle(kind, btn) {
  var t = performance.now();
  if (kind !== tickleKind || t - tickleT0 > 3000) { tickleKind = kind; tickleN = 0; tickleT0 = t; }
  if (++tickleN < 5) return;
  tickleKind = null; tickleN = 0;
  if (VOICES[kind]) VOICES[kind].snd();
  var c = btn.querySelector('canvas');
  if (c && c.animate && !REDUCED) {
    c.animate([{ transform: 'none' },
               { transform: 'translateY(-12px) rotate(-10deg)', offset: 0.25 },
               { transform: 'translateY(-6px) rotate(350deg)', offset: 0.75 },
               { transform: 'rotate(360deg)' }], { duration: 800, easing: 'ease-in-out' });
  }
  pickSay(btn, i18n.t('speech.tickle'));
  eggFound('tickle');
}

/* A3 «Выключатель»: the title is a light switch. Every third click the
   how-to line under it says so. */
var elTitle = document.getElementById('title');
var elTitleLamp = document.getElementById('titleLamp');
var elHowto = document.getElementById('howto');
var HOWTO = elHowto.textContent, howtoT = 0, titleFlips = 0;
elTitle.addEventListener('click', function () {
  audio.init();
  elTitleLamp.classList.toggle('off');
  audio.sndSwitch(0.7);
  if (++titleFlips % 3) return;
  elHowto.textContent = i18n.t('ui.howtoCorrected');
  clearTimeout(howtoT);
  howtoT = setTimeout(function () { elHowto.textContent = HOWTO; }, 2500);
  eggFound('title');
});

/* B1 «Спящий режим»: left alone for SLEEP_AT seconds the hero nods off,
   the way devices save energy. The next press only wakes it up. */
var SLEEP_AT = 40;
function sndYawn() { audio.tone('sine', 520, 240, 0.7, 0.10); audio.tone('sine', 780, 360, 0.6, 0.04, 0.05); }
function fallAsleep() {
  hushSay();                                      // v10: no talking in its sleep
  hop.sleep = 0.001; hop.zT = 0.5;
  sndYawn();
  popup(hop.x, hop.y - KW * 2.6, i18n.t('popups.sleepMode'), '#cfe6ff', LABEL_DUR);
  eggFound('sleep');
}
function sleepTick(dt) {
  hop.sleep += dt;
  hop.zT -= dt;
  if (hop.zT <= 0) {
    hop.zT = 1.1;
    popup(hop.x + KW * rand(0.3, 0.6), hop.y - KW * 1.5, 'z', '#ffffff', 1.4);
  }
}
function wakeUp() {
  hop.sleep = 0;
  hop.sqz = 0.3; hop.sqzV = 0;                   // a startled little squash
  heroSay(i18n.t('speech.wake'), '#ffffff', 0, 2.2);
  if (VOICES[chosen]) VOICES[chosen].snd();
}

/* B4 «Мастер выключателей»: every kind of gadget switched off in one run,
   plus a power strip wherever the level has them. Strips are counted
   apart from offByKind - the tip picker and the card's gadget parade
   read that and have no strip in them. */
var stripsOff = 0;
var elMedal = document.getElementById('medal');
var TIP_MASTER = '*Лампа, телевизор, зарядка и вентилятор* — всё выключено! Дома делай так же.';
function masterOfSwitches() {
  var need = ['lamp', 'tv', 'charger', 'fan'];
  for (var i = 0; i < need.length; i++)
    if (!offByKind[need[i]] && !(need[i] === 'lamp' && offByKind.garland)) return false;
  return LVL.calm || stripsOff > 0;
}
/* Date and time eggs read the clock through here, so a test can set it. */
var clockOverride = null;
function clockNow() { return clockOverride !== null ? new Date(clockOverride) : new Date(); }

/* C4 «Пора спать»: late in the evening, the first card of the session
   says it is time to switch this screen off too. No hint on purpose -
   nobody should be sent to play late to find it. */
var bedtimeShown = false;
var TIP_BEDTIME = 'Уже поздно! *Выключи и этот экран* — зверята тоже идут спать 🌙';
function isLate() { var h = clockNow().getHours(); return h >= 21 || h < 6; }

/* B5 «Бульк-бульк!»: runs in a row that fell before any island. Kept for
   the session only; any other ending starts the count again. */
var diverRuns = 0;
/** Game-over eggs dress the card here, after it has been filled in. */
function eggsAtGameOver() {
  /* 8b/D1: a real win (never the secret leap) marks this hero a champion */
  if (won && !eggSecret) {
    finishes++; save(LS_FINISHES, String(finishes));   // v10: toward the penguin
    winsSet[chosen] = true;
    save(LS_WINS, JSON.stringify(winsSet));
    owletCheck();
  }
  if (won && !eggSecret && LVL.value >= 84)        // v10 «Салют»
    elEcoMsg.textContent = i18n.t('over.ecoFireworks');
  if (won && isNewYear())                          // 8b/C3: the seasonal line
    elEcoMsg.textContent = i18n.t('over.ecoNewYear');
  if (unicornRun() && !starsEarned()) {            // v10: every spark - the unicorn
    save(LS_STARS, '1');
    unicornCheck();
    eggFound('unicorn');
    elOverTitle.textContent = i18n.t('over.sparksAllTitle');
    elEcoMsg.textContent = i18n.t('over.sparksAll');
  }
  var master = masterOfSwitches();
  elMedal.classList.toggle('hidden', !master);
  if (master) {
    setTipText(elTipMsg, TIP_MASTER);
    eggFound('master');
  }
  if (!won && hop.swim) {                          // v10 «Водичка чистая!»
    elOverTitle.textContent = i18n.t('over.swimTitle');
    elEcoMsg.textContent = i18n.t('over.swim');
    eggFound('swim');
  }
  diverRuns = (!won && lastFall && stonesCleared === 0) ? diverRuns + 1 : 0;
  if (diverRuns >= 3) {
    elOverTitle.textContent = i18n.t('over.diverTitle');
    elEcoMsg.textContent = i18n.t('over.diver');
    eggFound('diver');
  }
  if (penguinCheck())                            // v10: the 20th finish - the last secret hero
    elEcoMsg.textContent = 'Это был ' + PENGUIN_RUNS + '-й финиш — в меню тебя ждёт Пингвинёнок!';
  if (!bedtimeShown && isLate()) {               // last, so its tip wins
    bedtimeShown = true;
    setTipText(elTipMsg, TIP_BEDTIME);
    eggFound('bedtime');
  }
}

/* --------------------------------------------------------------------
   Phase 2-3. The rest of the catalogue: same rules - cosmetic only,
   quiet by default, and every date check goes through clockNow().
   -------------------------------------------------------------------- */

/* Shared pieces: what the hero wears right now (a space-separated list
   drawAnimal reads), and the calendar helpers all the date eggs share. */
function heroWear(inPlay) {
  var w = isNewYear() ? 'hat-knit ' : '';
  if (inPlay) {
    if (hop.egg || hop.cape) w += 'cape ';
    if (shadesOn) w += 'shades ';
  }
  return w;
}
function isNewYear() {
  var n = clockNow(), m = n.getMonth(), d = n.getDate();
  return (m === 11 && d >= 25) || (m === 0 && d <= 10);
}
/* 11 ноября - Международный день энергосбережения. */
function isEnergyDay() {
  var n = clockNow();
  return n.getMonth() === 10 && n.getDate() === 11;
}
/* The real Earth Hour: the last Saturday of March, 20:30-21:30 local. */
function earthHourReal() {
  var n = clockNow();
  if (n.getMonth() !== 2) return false;
  var lastSat = 31 - ((new Date(n.getFullYear(), 2, 31).getDay() + 1) % 7);
  if (n.getDate() !== lastSat) return false;
  var mins = n.getHours() * 60 + n.getMinutes();
  return mins >= 20 * 60 + 30 && mins < 21 * 60 + 30;
}

/* ---- B2 «Крутые очки»: a run of bullseye landings earns sunglasses.
   The streak counts centre hits on islands not visited yet; any other
   landing breaks it. The two gentlest roads need one less - they are
   for little ones. */
var bullseyes = 0, shadesOn = false;
function shadesNeed() { return diffValue < 50 ? 3 : 4; }  // Суперпростой и Простой
function sndShades() {
  audio.tone('sine', 480, 1500, 0.30, 0.13, 0.02);       // a slide whistle up
  audio.tone('sine', 1500, 1900, 0.16, 0.10, 0.28);
}
function shadesStreak(acc) {
  if (acc > 0.72) {
    bullseyes++;
    if (!shadesOn && bullseyes >= shadesNeed()) {
      shadesOn = true;
      popup(hop.x, hop.y - KW * 2.4, i18n.t('popups.cool'), '#ffd44a', LABEL_DUR);
      sndShades();
      eggFound('shades');
    }
  } else bullseyes = 0;
}

/* ---- B3 «Светлячок»: the fifth spark of a run wakes a little friend.
   It drifts along behind the hero and, on the meadow, flies to school.
   Drawn after a real one, the common firefly Photinus pyralis: dark wing
   covers with pale edges held up in flight, the pink-and-black shield over
   its head, and a lantern only in the tail. The light is its own
   yellow-green: a soft glow all around it that never quite goes out, and
   short flashes that swell it - each one on the rise of a little dip, the
   «J» this firefly is known for. Between flashes it wanders on whims of
   its own. */
var firefly = { on: false, x: 0, y: 0, vx: 0, vy: 0, ph: 0, face: 1,
                wx: 0, wy: 0, wt: 0, fc: 0, per: 2.6 };
var FF_J = 0.8;                                    // one dip-and-flash, seconds
function fireflyWake() {
  firefly.on = true;
  firefly.x = hop.x; firefly.y = hop.y - KW;
  firefly.vx = 0; firefly.vy = -KW * 1.5;          // it lifts off the spark
  firefly.face = 1; firefly.wt = 0;
  firefly.fc = 0.3; firefly.per = 2.6;             // and says hello at once
  popup(hop.x, hop.y - KW * 2.0, i18n.t('popups.firefly'), '#ffe98a', sayDur(i18n.t('popups.firefly')));
  eggFound('firefly');
}
/* the J: down, then back up - the lantern lights at the bottom and fades
   on the climb */
function fireflyDip(c) { return c < FF_J ? KW * 0.22 * Math.sin(Math.PI * c / FF_J) : 0; }
function fireflyGlow(c) {
  if (c < 0.3 || c > FF_J) return 0;
  if (c < 0.38) return (c - 0.3) / 0.08;           // on fast...
  var u = (c - 0.38) / (FF_J - 0.38);
  return (1 - u) * (1 - u);                        // ...off slow
}
/* its own soft light, all around it: never quite out, breathing a little,
   and swelling brighter and wider with each flash */
function fireflyAura(lit, ph) {
  var base = 0.4 + (REDUCED ? 0 : 0.06 * Math.sin(ph * 2.4));
  return { r: KW * (0.55 + 0.35 * lit), a: base + (1 - base) * lit };
}
function updateFirefly(dt) {
  if (!firefly.on) return;
  var f = firefly;
  f.ph += dt;
  f.fc += dt;
  if (f.fc >= f.per) { f.fc -= f.per; f.per = 2.2 + Math.random() * 1.2; }
  f.wt -= dt;
  if (f.wt <= 0) {                                 // a new whim every second or so
    f.wt = 0.8 + Math.random() * 1.0;
    f.wx = (Math.random() - 0.5) * KW * 0.9;
    f.wy = (Math.random() - 0.5) * KW * 0.6;
  }
  var tx, ty;
  if (won && finishStone) {                        // it knows where it lives
    tx = finishStone.x + finishStone.w * 0.12;
    ty = stoneTop(finishStone) - finishStone.w * 0.5;
  } else {
    tx = hop.x - KW * 1.15;
    ty = hop.y - KW * 1.1;
  }
  tx += f.wx; ty += f.wy + fireflyDip(f.fc);
  /* a soft spring, not a glide: it swings past its mark and comes back,
     the way a slow flier does. Small steps keep a long frame steady. */
  var vmax = KW * 9;
  for (var s = dt; s > 1e-4; s -= 1 / 60) {
    var h = Math.min(s, 1 / 60);
    f.vx += ((tx - f.x) * 14 - f.vx * 5.6) * h;
    f.vy += ((ty - f.y) * 14 - f.vy * 5.6) * h;
    var sp = Math.hypot(f.vx, f.vy);
    if (sp > vmax) { f.vx *= vmax / sp; f.vy *= vmax / sp; }
    f.x += f.vx * h; f.y += f.vy * h;
  }
  var want = f.vx > KW * 0.25 ? 1 : (f.vx < -KW * 0.25 ? -1 : (f.face < 0 ? -1 : 1));
  f.face += (want - f.face) * Math.min(1, dt * 7);  // turns round, not flips
}
function drawFirefly() {
  if (!firefly.on) return;
  var f = firefly, L = KW * 0.3;                   // L: nose to tail
  var fx = f.x - camX, fy = f.y;
  var lit = fireflyGlow(f.fc);
  /* in flight the body hangs tail-down, steeper as it climbs */
  var tilt = 0.42 + clamp(-f.vy / (KW * 8), -0.25, 0.25);
  var sx = (f.face < 0 ? -1 : 1) * Math.max(0.12, Math.abs(f.face));
  var g = ctx, INK = '#221e19';
  /* where the lantern sits on screen: the tail tip, turned with the body */
  var ct = Math.cos(tilt), st = Math.sin(tilt);
  var gx = fx + sx * (-0.48 * L * ct + 0.05 * L * st), gy = fy + 0.48 * L * st + 0.05 * L * ct;
  /* its light fills the air all around it first, so the little body stays
     a dark shape in front of its own glow... */
  var au = fireflyAura(lit, f.ph);
  fireflyLight(fx, fy, au.r, [
    [0, 'rgba(235,255,160,' + (0.5 * au.a) + ')'],
    [0.35, 'rgba(200,250,90,' + (0.25 * au.a) + ')'],
    [0.7, 'rgba(165,230,60,' + (0.08 * au.a) + ')'],
    [1, 'rgba(150,220,40,0)']]);
  /* ...and a flash lights the air round the tail on top of it */
  if (lit > 0.01) fireflyLight(gx, gy, KW * (0.2 + 0.45 * lit), [
    [0, 'rgba(235,255,160,' + (0.8 * lit) + ')'],
    [0.25, 'rgba(200,250,90,' + (0.4 * lit) + ')'],
    [0.6, 'rgba(165,230,60,' + (0.12 * lit) + ')'],
    [1, 'rgba(150,220,40,0)']]);
  g.save();
  g.translate(fx, fy);
  g.scale(sx, 1);
  g.rotate(-tilt);
  /* the flying wings, a blur under the raised covers */
  var wb = Math.sin(f.ph * 40) * 0.15;
  g.fillStyle = 'rgba(214,224,232,0.2)';
  for (var k = -1; k <= 1; k++) {
    var a = -1.8 + k * 0.45 + wb, c = Math.cos(a), sn = Math.sin(a);
    ellR(g, 0.02 * L + c * 0.3 * L, -0.08 * L + sn * 0.3 * L, 0.3 * L, 0.075 * L, a);
  }
  /* the far wing cover */
  g.fillStyle = '#2c271e';
  ellR(g, 0.06 * L + Math.cos(-2.0) * 0.21 * L, -0.07 * L + Math.sin(-2.0) * 0.21 * L,
       0.23 * L, 0.07 * L, -2.0);
  /* legs, dangling */
  g.strokeStyle = INK; g.lineWidth = Math.max(0.7, 0.022 * L); g.lineCap = 'round';
  g.beginPath();
  for (var j = 0; j < 3; j++) {
    var lx = (0.02 + 0.06 * j) * L;
    g.moveTo(lx, 0.08 * L);
    g.lineTo(lx - 0.07 * L, 0.22 * L);
    g.lineTo(lx - 0.03 * L, 0.3 * L);
  }
  g.stroke();
  /* the abdomen, its last segments the lantern: pale by day, lit in a flash */
  g.save();
  g.beginPath(); g.ellipse(-0.26 * L, 0.05 * L, 0.3 * L, 0.14 * L, 0.05, 0, TAU);
  g.fillStyle = '#463c2d'; g.fill();
  g.clip();
  g.fillStyle = 'rgb(' + Math.round(232 + 16 * lit) + ',' + Math.round(226 + 29 * lit) +
                ',' + Math.round(168 + 32 * lit) + ')';
  g.fillRect(-0.6 * L, -0.2 * L, 0.26 * L, 0.4 * L);
  g.strokeStyle = 'rgba(20,16,10,0.35)'; g.lineWidth = Math.max(0.5, 0.015 * L);
  g.beginPath();                                   // segment seams, dark part only
  g.moveTo(-0.24 * L, -0.2 * L); g.lineTo(-0.24 * L, 0.2 * L);
  g.moveTo(-0.12 * L, -0.2 * L); g.lineTo(-0.12 * L, 0.2 * L);
  g.stroke();
  g.restore();
  /* head and feelers, peeking out from under the shield */
  g.fillStyle = INK;
  ellF(g, 0.24 * L, 0.07 * L, 0.065 * L, 0.065 * L);
  g.lineWidth = Math.max(0.7, 0.022 * L);
  g.beginPath();
  g.moveTo(0.28 * L, 0.05 * L); g.quadraticCurveTo(0.42 * L, -0.02 * L, 0.52 * L, -0.16 * L);
  g.moveTo(0.27 * L, 0.06 * L); g.quadraticCurveTo(0.42 * L, 0.04 * L, 0.57 * L, -0.06 * L);
  g.stroke();
  /* the shield: pale rim, pink middle, a black spot */
  g.fillStyle = '#efd28c'; ellF(g, 0.12 * L, -0.02 * L, 0.16 * L, 0.13 * L);
  g.fillStyle = '#d8604e'; ellF(g, 0.1 * L, -0.03 * L, 0.085 * L, 0.07 * L);
  g.fillStyle = '#1d1a16'; ellF(g, 0.1 * L, -0.035 * L, 0.035 * L, 0.035 * L);
  /* the near wing cover, raised: dark with a pale seam */
  var ec = Math.cos(-2.3), es = Math.sin(-2.3);
  g.beginPath();
  g.ellipse(0.06 * L + ec * 0.22 * L, -0.06 * L + es * 0.22 * L, 0.24 * L, 0.075 * L, -2.3, 0, TAU);
  g.fillStyle = '#3b3428'; g.fill();
  g.strokeStyle = '#dcc57a'; g.lineWidth = Math.max(0.6, 0.025 * L); g.stroke();
  g.restore();
  /* and the lantern itself: a small ember between flashes, brightest in one */
  var em = Math.max(lit, 0.3);
  fireflyLight(gx, gy, KW * 0.12 * (0.5 + 0.5 * em), [
    [0, 'rgba(250,255,215,' + (0.9 * em) + ')'],
    [1, 'rgba(220,255,120,0)']]);
}
function fireflyLight(x, y, r, stops) {            // additive, like real light
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  var gg = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (var i = 0; i < stops.length; i++) gg.addColorStop(stops[i][0], stops[i][1]);
  ctx.fillStyle = gg;
  ellF(ctx, x, y, r, r);
  ctx.restore();
}

/* ---- A2 «Хор зверят»: the picker portraits tapped left to right inside
   five seconds sing up a scale, then all together. Each voice is pitched
   through the shared voicePitch multiplier, like notes on a ladder. ---- */
var choirPos = 0, choirT0 = 0;
var SCALE = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2];  // up the ladder; v10: 8th and 9th rungs
function choirTap(kind, btn) {
  var i = ORDER.indexOf(kind), now = performance.now();
  if (now - choirT0 > 5000) choirPos = 0;              // too slow - start over
  if (i === choirPos) {
    if (choirPos === 0) choirT0 = now;
    voicePitch = SCALE[i]; VOICES[kind].snd(); voicePitch = 1;
    pickSay(btn, '♪');
    if (++choirPos >= ORDER.length) choirSing();
    return true;
  }
  choirPos = 0;
  if (i === 0) {                                       // tapping the first
    choirPos = 1; choirT0 = now;                       // starts the count again
    voicePitch = SCALE[0]; VOICES[kind].snd(); voicePitch = 1;
    pickSay(btn, '♪');
  }
  return false;
}
function choirSing() {
  eggFound('choir');
  var step = 260;
  for (var i = 0; i < ORDER.length; i++) {             // up the scale, one by one
    (function (k, p, d) {
      setTimeout(function () {
        if (mode !== 'menu') return;
        voicePitch = p; VOICES[k].snd(); voicePitch = 1;
      }, d);
    })(ORDER[i], SCALE[i], i * step);
  }
  setTimeout(function () {                             // and now, all together
    if (mode !== 'menu') return;
    if (audio.ctx && audio.master) audio.master.gain.value = 0.5 * 0.55;   // duck the chorus
    for (var i = 0; i < ORDER.length; i++) VOICES[ORDER[i]].snd();
    setTimeout(function () { audio.setMuted(audio.muted); }, 1000);      // restore the level
  }, ORDER.length * step + 80);
  elMenu.classList.add('choir');
  setTimeout(function () { elMenu.classList.remove('choir'); }, 3200);
}

/* ---- A4 «Час Земли» + C1: the menu's secret night. Tap the sun (or its
   little stand-in on the card) three times and dusk falls; the world's
   lights wake, then go out one by one, and the stars come out. On the
   real Earth Hour the menu opens like this by itself. A tap, or twelve
   seconds, brings the morning back. ---- */
var night = 0, nightTarget = 0, nightSeq = 0, nightT = 0, nightAuto = false;
var nightLine = '';
var sunTaps = 0, sunTapT = 0;
/* The card's own little sun, for screens where the sky's one is covered. */
var elSunBtn = document.getElementById('sunBtn');
if (elSunBtn) elSunBtn.addEventListener('click', function () { audio.init(); sunTap(); });
var NIGHT = {
  skyTop: '#0d1526', skyMid: '#1c2b48', skyLow: '#3a4a66', horizon: '#56607e',
  sun: '#e8e4d0', cloud: '#31405e', cloudSh: '#222e46', cloudHi: '#445574',
  ridge: '#243049', far: '#2d3b54', near: '#35435c', city: '#2b3850',
  sludgeHi: '#30405a', sludgeMid: '#273650', sludgeLo: '#1b2740',
  foam: '#48587a', waveHi: '#3d4e6e',
  rock: '#494f5f', rockEdge: '#383e4e', moss: '#46594e', mossHi: '#587062',
  rim: '#0a0f1e'
};
var STARS = null;
function sunTap() {
  if (mode !== 'menu') return;
  if (nightSeq) { if (nightT > 0.6) nightStop(); return; }
  var now = performance.now();
  if (now - sunTapT > 1800) sunTaps = 0;
  sunTapT = now;
  if (++sunTaps >= 3) { sunTaps = 0; nightGo(false); }
}
function nightGo(auto) {
  nightSeq = 1; nightT = 0; nightTarget = 1; nightAuto = !!auto;
  nightLine = auto ? i18n.t('eggs.nightAuto')
                   : i18n.t('eggs.nightManual');
  /* the lights' cue sheet: on at dusk, then off in a wave, left to right */
  var ls = factories.concat(shore).sort(function (a, b) { return a.x - b.x; });
  for (var i = 0; i < ls.length; i++) ls[i].nightOffAt = 2.2 + i * 0.16;
  nightSparksMake();                             // what they save, as sparks
  eggFound(auto ? 'earth-hour-real' : 'earth-hour');
}
function nightStop() { nightSeq = 0; nightTarget = 0; nightAuto = false; }
/** The crescent's place: the sun's own corner, upper right, under the
   night's line (VH*0.10) and clear of the HUD. It rises once the sun has
   gone; reduced motion puts it straight there. */
function moonPos() {
  var u = REDUCED ? 1 : clamp((nightT - 0.8) / 1.6, 0, 1);
  var e = 1 - (1 - u) * (1 - u);                   // eases to a stop
  return { x: sunPos().x, y: VH * (0.30 - 0.12 * e), r: VH * 0.042,
           a: night * clamp(u / 0.3, 0, 1) };
}
/* Stars twinkle in, and once the sun is down the evening crescent rises in
   its corner, lit on the side facing where the sun went. */
function drawNightSky() {
  if (!STARS) {
    STARS = [];
    for (var i = 0; i < 90; i++)
      STARS.push({ x: Math.random(), y: Math.random() * 0.52,
                   r: 0.7 + Math.random() * 1.5,
                   sp: 0.5 + Math.random() * 2.2, ph: Math.random() * TAU });
  }
  for (var i = 0; i < STARS.length; i++) {
    var st = STARS[i], tw = 0.55 + 0.45 * Math.sin(T * st.sp + st.ph);
    ctx.fillStyle = 'rgba(232,242,255,' + (night * tw * 0.9) + ')';
    ctx.beginPath();
    ctx.arc(st.x * VW, st.y * VH, st.r, 0, TAU);
    ctx.fill();
  }
  var m = moonPos();
  if (m.a > 0.01) {
    /* a real crescent: the disc less the bite, clipped to the disc, so the
       sky shows through the bite at any height (a painted bite would not
       match the sky's gradient) */
    var bx = m.x - m.r * 0.45, by = m.y - m.r * 0.18, br = m.r * 0.82;
    ctx.save();
    ctx.globalAlpha = m.a;
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.clip();
    ctx.fillStyle = '#f2eed8';
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, TAU);
    ctx.moveTo(bx + br, by);
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fill('evenodd');
    ctx.restore();
  }
  if (nightSeq && nightLine) {
    var la = clamp((night - 0.45) * 2.4, 0, 1);
    if (la > 0.01) {
      ctx.save();
      ctx.globalAlpha = la;
      signFont(nightLine, VH * 0.034, VW * 0.86);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(10,16,30,0.9)'; ctx.shadowBlur = 10;
      ctx.fillStyle = '#e8f2ff';
      ctx.fillText(nightLine, VW * 0.5, VH * 0.10);
      ctx.restore();
    }
  }
}

/* The night's sparks: as the lights go out, the energy they saved hangs
   over the islands on screen as sun sparks, bobbing gently up and down.
   They come out left to right, in step with the lights going off, and go
   with the morning. The menu's camera stays put, so each keeps its island. */
var nightSparks = [];
function nightSparksMake() {
  nightSparks = [];
  var half = VW / (2 * Z);                         // the hero plane's view
  for (var i = 0; i < stones.length; i++) {
    var s = stones[i];
    for (var k = -1; k <= 1; k += 2) {             // two per island...
      var off = (k * 0.22 + rand(-0.04, 0.04)) * s.w;
      if (Math.abs(s.x + off - camX - VW / 2) > half - KW * 0.3) continue;  // ...on screen
      nightSparks.push({ s: s, off: off,
                         lift: KW * rand(2.0, 2.5), amp: KW * rand(0.18, 0.28),
                         sp: rand(1.6, 2.6), ph: rand(0, TAU), at: 0 });
    }
  }
  nightSparks.sort(function (a, b) { return (a.s.x + a.off) - (b.s.x + b.off); });
  var step = Math.min(0.22, 1.8 / Math.max(1, nightSparks.length));
  for (var j = 0; j < nightSparks.length; j++) nightSparks[j].at = 2.4 + j * step;
}
/** Where a night spark is and how bright: it comes up from a little below
   as it appears, then bobs. Reduced motion keeps it still. */
function nightSparkPos(p) {
  var u = REDUCED ? (nightT >= p.at ? 1 : 0) : clamp((nightT - p.at) / 0.5, 0, 1);
  var bob = REDUCED ? 0 : Math.sin(T * p.sp + p.ph) * p.amp;
  return { x: p.s.x + p.off - camX,
           y: stoneTop(p.s) - p.lift + bob + (1 - u) * (1 - u) * KW * 0.5,
           a: night * u };
}
function drawNightSparks() {
  if (night < 0.01) return;
  for (var i = 0; i < nightSparks.length; i++) {
    var q = nightSparkPos(nightSparks[i]);
    if (q.a > 0.01) drawSpark(q.x, q.y, B * 0.225, nightSparks[i].ph, 0.18 + 0.22 * night, q.a);
  }
}

/* ---- D1 «Совёнок»: a seventh hero who only appears to champions.
   Winning once with each of the six adds him to the picker; from three
   wins on, a locked «?» slot hints that someone else is coming. Wins are
   remembered apart from the eggs, so losing the file costs only him. */
var LS_WINS = 'cleanHop.wins.v1';
var winsSet = {};
function loadWins() {
  winsSet = {};
  try {
    var w = JSON.parse(localStorage.getItem(LS_WINS) || '{}');
    for (var k in w) if (ANIMALS[k]) winsSet[k] = true;
  } catch (e) {}
}
function winsCount() {
  var n = 0;
  for (var i = 0; i < BASE_ORDER.length; i++) if (winsSet[BASE_ORDER[i]]) n++;
  return n;
}
var BASE_ORDER = ORDER.slice();
function owletIn() { return ORDER.indexOf('owlet') > -1; }
/* Unlocks the owlet the moment the set is complete. Runs at the top of
   buildPicker too, so the picker's shape always matches the record. */
function owletCheck() {
  if (!owletIn() && winsCount() >= BASE_ORDER.length) {
    ORDER.push('owlet');
    eggFound('owlet');
    return true;
  }
  return false;
}
loadWins();

/* ---- v10 «Единорожек»: an eighth hero for star collectors. Catch every
   spark of a run and reach the finish with the dial on «Средний» or
   «Сложный» (50 and up; the secret leap never counts) and a unicorn trots
   into the picker. Kept under its own key, like the owlet's wins. ---- */
var LS_STARS = 'cleanHop.stars.v1';
var HERO_RANK = BASE_ORDER.concat(['owlet', 'unicorn', 'penguin']);   // picker order, secrets last
function unicornIn() { return ORDER.indexOf('unicorn') > -1; }
function starsEarned() {
  try { return localStorage.getItem(LS_STARS) === '1'; } catch (e) { return false; }
}
/** This run earns the unicorn: the finish, every spark caught, «Средний»+. */
function unicornRun() {
  return won && !eggSecret && LVL.value >= 50 && sparksMade > 0 && leaves >= sparksMade;
}
function unicornCheck() {
  if (!unicornIn() && starsEarned()) { ORDER.push('unicorn'); return true; }
  return false;
}

/* v10 egg 23 «Юбилей»: every game started is counted; the first menu after
   a round number celebrates it, once per number */
var LS_RUNS = 'cleanHop.runs.v1', LS_JUB = 'cleanHop.jubilee.v1';
var JUBILEES = [10, 25, 50, 100];
var runsPlayed = 0, jubileeSeen = 0;
try {
  runsPlayed = parseInt(localStorage.getItem(LS_RUNS) || '0', 10) || 0;
  jubileeSeen = parseInt(localStorage.getItem(LS_JUB) || '0', 10) || 0;
} catch (e) {}

/* ---- v10 «Пингвинёнок»: the ninth and last secret hero. Twenty real
   finishes - any level, any hero, never the secret leap - and a penguin
   chick swims into the picker. From the 10th a locked «?» counts. A penguin
   already found (by the old twenty-games rule) stays. ---- */
var PENGUIN_RUNS = 20, PENGUIN_HINT_AT = 10;
var LS_FINISHES = 'cleanHop.finishes.v1';
var finishes = 0;
try { finishes = parseInt(localStorage.getItem(LS_FINISHES) || '0', 10) || 0; } catch (e) {}
/* Set once the page's first picker exists: a penguin added after that has
   just arrived (the party); one added by the very first build was here already. */
var pickerBuilt = false, penguinNew = false;
function penguinIn() { return ORDER.indexOf('penguin') > -1; }
/** Adds the penguin once the finish is reached twenty times. True when it just joined. */
function penguinCheck() {
  if (!penguinIn() && (finishes >= PENGUIN_RUNS || eggsFound.penguin)) {
    ORDER.push('penguin');
    penguinNew = pickerBuilt;
    eggFound('penguin');                         // false (no toast) if already noted
    return true;
  }
  return false;
}

/* ---- C2 + C3 hooks that run each time the menu opens: the day banner,
   the real Earth Hour's automatic night, and the New Year hello. ---- */
var elDayBanner = document.getElementById('dayBanner');
/** v10: the first menu with a freshly arrived penguin - a hop, a whistle,
    confetti, and a banner (unless a day or jubilee banner already has the spot). */
function penguinHello() {
  if (!penguinNew || !penguinIn()) return;
  penguinNew = false;
  var card = elPicker.querySelector('.pick[data-kind="penguin"]');
  if (card) card.classList.add('arrive');
  if (elDayBanner.classList.contains('hidden')) {
    elDayBanner.textContent = i18n.t('banner.penguin');
    elDayBanner.classList.remove('hidden');
  }
  if (!REDUCED) {
    elMenu.classList.add('party');
    setTimeout(function () { elMenu.classList.remove('party'); }, 3200);
  }
  setTimeout(sndWhistle, 250);
}
function eggsAtMenu() {
  if (isEnergyDay()) {
    elDayBanner.textContent = i18n.t('banner.energyDay');
    elDayBanner.classList.remove('hidden');
    eggFound('energy-day');
  } else elDayBanner.classList.add('hidden');
  var jb = 0;                                    // v10 «Юбилей»: the latest round number reached
  for (var ji = 0; ji < JUBILEES.length; ji++) if (runsPlayed >= JUBILEES[ji]) jb = JUBILEES[ji];
  if (jb > jubileeSeen && !isEnergyDay()) {
    jubileeSeen = jb; save(LS_JUB, String(jb));
    elDayBanner.textContent = 'Это твоя ' + jb + '-я игра! Спасибо, что бережёшь энергию!';
    elDayBanner.classList.remove('hidden');
    elMenu.classList.add('party');
    setTimeout(function () { elMenu.classList.remove('party'); }, 3200);
    eggFound('jubilee');
  }
  if (earthHourReal() && !nightSeq) nightGo(true);
  if (isNewYear()) eggFound('new-year');
  penguinHello();                                // v10: after the day and jubilee banners
}

/* The hero's idle line, bent by the eggs: a greeting on the day itself,
   and the owlet says the quiet thing it knows. Returns null = use v.say. */
var dayGreet = '';
function idleLine() {
  if (isEnergyDay() && dayGreet !== clockNow().toDateString()) {
    dayGreet = clockNow().toDateString();
    return i18n.t('greet.energyDay');
  }
  if (chosen === 'owlet' && Math.random() < 0.5)
    return i18n.t('greet.owlet');
  if (chosen === 'unicorn' && Math.random() < 0.5)          // v10
    return i18n.t('greet.unicorn');
  if (chosen === 'penguin' && Math.random() < 0.5)          // v10
    return i18n.t('greet.penguin');
  return null;
}
