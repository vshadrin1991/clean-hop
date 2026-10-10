'use strict';

/* ==========================================================================
   10. Simulation
   ========================================================================== */
function update(dt) {
  T += dt;
  shake = Math.max(0, shake - dt * 26);
  camKickV += (-camKick * 300 - camKickV * 17) * dt;   // camera settles back
  camKick += camKickV * dt;
  if (winFlash > 0) winFlash = Math.max(0, winFlash - dt * 2.2);

  for (var ti = tweens.length - 1; ti >= 0; ti--) {      // tiny tween list
    var twn = tweens[ti];
    twn.t += dt;
    var tk = clamp(twn.t / twn.dur, 0, 1);
    twn.fn(tk);
    if (tk >= 1) tweens.splice(ti, 1);
  }

  for (var fl = flyers.length - 1; fl >= 0; fl--) {    // score tokens to the HUD
    var fo = flyers[fl];
    fo.t += dt;
    if (fo.t >= fo.dur) {
      flyers.splice(fl, 1);
      var pill = fo.batt ? elMeter : elScore.parentNode;
      var cls = fo.batt ? 'bump' : 'pop';
      pill.classList.remove(cls);
      void pill.offsetWidth;                            // restart the animation
      pill.classList.add(cls);
    }
  }
  if (introT > 0) introT = Math.max(0, introT - dt);
  var tIntro = introT > 0 ? INTRO - introT : -1;      // seconds into the cascade
  if (introBanner) {
    bannerT += dt;
    if (bannerT >= 2.6) introBanner = false;
  }
  var cEase = introT > 0 && REDUCED ? 5 : 2.4;        // reduced motion: ~0.6 s
  cleanShown += (clean - cleanShown) * (1 - Math.exp(-cEase * dt));
  if (won) sunBoost = Math.min(1, sunBoost + dt * 0.75);

  /* 8b: the menu's secret night - dusk eases in and out, and the sequence
     ends itself after twelve seconds (a tap ends it sooner). */
  var nRate = REDUCED ? 8 : (nightTarget > night ? 0.9 : 1.3);
  if (nightTarget > night) night = Math.min(nightTarget, night + dt * nRate);
  else if (nightTarget < night) night = Math.max(nightTarget, night - dt * nRate);
  if (nightSeq) {
    nightT += dt;
    if (!nightAuto && nightT > 12) nightStop();
  }
  updateFirefly(dt);                                 // 8b: the little friend drifts

  for (var i = 0; i < clouds.length; i++) clouds[i].x -= clouds[i].spd * dt;
  for (var fi = 0; fi < factories.length; fi++) {            // lights out, one by one
    var fa = factories[fi], want = clean >= fa.offAt ? 0 : 1;
    if (nightSeq) want = (nightT > 0.9 && nightT < (fa.nightOffAt || 0)) ? 1 : 0;
    if (tIntro >= 0) {                                 // the intro's cascade
      if (tIntro < fa.onAt) want = -1;                 // dark until its cue
      else if (!fa.ignited) { fa.ignited = 1; fa.onT = REDUCED ? 0 : 0.2; }
    }
    if (fa.onT > 0) {                                  // clicks on: 1 / 0.12 / 1
      fa.onT -= dt;
      var eo = 0.2 - Math.max(0, fa.onT);
      fa.lightOn = (eo < 0.07 || eo >= 0.14) ? 1 : 0.12;
      if (fa.onT <= 0) fa.lightOn = 1;
    } else {
      /* a dying light blinks twice over 400 ms, so cause reads as effect */
      if (want === 0 && !fa.blinked) { fa.blinked = 1; fa.blinkT = 0.4; }
      if (fa.blinkT > 0) {
        fa.blinkT -= dt;
        var eb = 0.4 - Math.max(0, fa.blinkT);
        fa.lightOn = (Math.floor(eb / 0.1) % 2 === 0) ? 1 : 0.12;
      } else {
        /* after the blink the panes fade over ~1.2 s, winking out one by one;
           the intro's hold just keeps them dark */
        var wv = want < 0 ? 0 : want;
        var rate = (want === 0 && fa.blinked) ? 2.5 : 6;
        fa.lightOn += (wv - fa.lightOn) * Math.min(1, dt * rate);
        if (want === 1) fa.blinked = 0;              // lit again: the blink re-arms
      }
    }
  }
  for (var si = 0; si < shore.length; si++) {                // street lamps the same
    var so = shore[si], wantL = clean >= so.offAt ? 0 : 1;
    if (nightSeq) wantL = (nightT > 0.9 && nightT < (so.nightOffAt || 0)) ? 1 : 0;
    if (tIntro >= 0) {
      if (tIntro < so.onAt) wantL = -1;
      else if (!so.ignited) { so.ignited = 1; so.onT = REDUCED ? 0 : 0.2; }
    }
    if (so.onT > 0) {
      so.onT -= dt;
      var eo2 = 0.2 - Math.max(0, so.onT);
      so.lightOn = (eo2 < 0.07 || eo2 >= 0.14) ? 1 : 0.12;
      if (so.onT <= 0) so.lightOn = 1;
    } else {
      if (wantL === 0 && !so.blinked) { so.blinked = 1; so.blinkT = 0.4; }
      if (so.blinkT > 0) {
        so.blinkT -= dt;
        var eb2 = 0.4 - Math.max(0, so.blinkT);
        so.lightOn = (Math.floor(eb2 / 0.1) % 2 === 0) ? 1 : 0.12;
        if (so.blinkT <= 0) so.lightOn = 0;
      } else {
        so.lightOn += ((wantL < 0 ? 0 : wantL) - so.lightOn) * Math.min(1, dt * 6);
        if (wantL === 1) so.blinked = 0;             // lit again: the blink re-arms
      }
    }
  }
  for (var i2 = 0; i2 < stones.length; i2++) {
    var s = stones[i2];
    s.x = stoneX(s);
    if (s.impactT > 0) s.impactT = Math.max(0, s.impactT - dt);
    if (s.gadget) {
      var G = s.gadget;
      var wk = G.wake === undefined ? 1 : G.wake;
      if (tIntro >= 0 && wk < 1 && tIntro >= (G.wakeAt || 0)) {
        if (wk === 0 && introClicks < 4) { introClicks++; audio.sndSwitch(0.5); }
        G.wake = Math.min(1, wk + dt / 0.15); wk = G.wake;
      }
      if (G.on && G.wait > 0 && mode === 'play') {
        G.wait -= dt;
        if (G.wait <= 0) switchOff(s);
      } else if (!G.on && G.glow > 0) {
        G.glow = Math.max(0, G.glow - dt * 5.6);    // collapses in ~180 ms
      }
      G.speed = G.on ? wk : Math.max(0, G.speed - dt * 0.9);
      G.spin += dt * 16 * G.speed;
    }
    if (s.strip) {
      if (s.stripWait > 0 && mode === 'play') {
        s.stripWait -= dt;
        if (s.stripWait <= 0) stripSwitchOff(s);
      }
      s.stripLive += ((s.stripCut ? 0 : 1) - s.stripLive) * Math.min(1, dt * 5);
    }
    if (s.trig && !s.dead) {
      s.tt += dt;
      s.sparkT -= dt;
      if (s.sparkT <= 0) {                        // the overloaded cable spits sparks
        s.sparkT = 0.12;
        parts.push({ x: s.x + rand(-0.25, 0.25) * s.w,
                     y: stoneTop(s) + stoneH(s) * 0.2,
                     vx: rand(-60, 60), vy: rand(-140, -60), g: 500,
                     r: rand(1.4, 2.6), life: 0.3, max: 0.3, c: '#ffd44a' });
      }
      if (s.tt > CRUMBLE_FUSE) {
        if (!s.broke) { s.broke = true; breakStone(s); }
        s.sinkV += 340 * dt;
        s.sink += s.sinkV * dt;
        if (s.baseY + s.sink > groundY + stoneH(s) + 20) s.dead = true;
      }
    }
  }

  if (!stripHintSeen && mode === 'play') {          // first meeting: say what it is
    for (var sh = 0; sh < stones.length; sh++) {
      var ss = stones[sh];
      if (ss.strip && !ss.visited && ss.x - camX < VW * (0.5 + 0.35 / Z)) {
        stripHint = { s: ss, t: 5 };
        stripHintSeen = true;
        save(LS_HINT, '1');
        break;
      }
    }
  }
  if (stripHint) { stripHint.t -= dt; if (stripHint.t <= 0) stripHint = null; }

  if (mode === 'play') {
    if (phase === 'charge') {
      // Dynamic power: the meter swings to full and back again for as long as
      // the jump is held, so the leap is decided by *when* you let go.
      chargeT += dt;
      if (!eggArmed && chargeT >= EGG_HOLD) armEgg();
      if (eggArmed) { charge = 1; eggT += dt; }
      else {
        charge = 0.5 - 0.5 * Math.cos(Math.PI * chargeT / LVL.swing);
        audio.chargeUpdate(charge);
      }
    }

    if (phase === 'stand' || phase === 'charge') {
      var st = hop.onStone;
      if (st) {
        hop.x = st.x + hop.offset;
        hop.y = stoneTop(st);
        if (hop.y > groundY - 1) fallIn('sink');    // rode a polluted stone under
      }
    } else if (phase === 'air') {
      var prevY = hop.y;
      hop.vy += hop.g * dt;
      hop.x += hop.vx * dt;
      hop.y += hop.vy * dt;
      hop.rot = clamp(Math.atan2(hop.vy, hop.vx) * 0.32, -0.5, 0.5);
      hop.flipT += dt;                             // v10: somersault clock
      if (hop.egg && !REDUCED) {                 // a golden trail on the secret leap
        eggTrailT -= dt;
        if (eggTrailT <= 0) {
          eggTrailT = 0.035;
          for (var ei = 0; ei < 2; ei++)
            parts.push({ x: hop.x + rand(-6, 6), y: hop.y - KW * rand(0.2, 0.8),
              vx: rand(-30, 30), vy: rand(-20, 30), g: 60, r: rand(1.8, 3.4),
              life: rand(0.45, 0.8), max: 0.8, c: pick(['#ffd44a', '#fff3a0', '#ffffff']) });
        }
      }

      // collectibles: caught where they are drawn, mid-float
      for (var it = 0; it < items.length; it++) {
        var o = items[it];
        if (o.taken) continue;
        var oy = sparkY(o);
        var dx = hop.x - o.x, dy = (hop.y - KW * 0.62) - oy;
        if (dx * dx + dy * dy < (o.r + KW * 0.42) * (o.r + KW * 0.42)) {
          o.taken = true;
          leaves++;
          if (leaves === 5 && !firefly.on) fireflyWake();   // 8b: a friend wakes
          score += 3;
          popup(o.x, oy - 8, i18n.t('popups.sparkPlus'), '#ffc93c');
          flyScore(o.x, oy, '+3', '#ffc93c');
          sparkle(o.x, oy, '#ffc93c');
          audio.sndLeaf();
          updateHud();
        }
      }

      if (hop.vy > 0) {                          // only land while descending
        for (var k = 0; k < stones.length; k++) {
          var c = stones[k];
          if (c.dead) continue;
          if (hop.egg && c !== hop.egg) continue;   // the secret leap flies over the rest
          var top = stoneTop(c);
          if (top > groundY - 1) continue;
          if (prevY <= top && hop.y >= top && Math.abs(hop.x - c.x) <= c.w * 0.5 + 3) {
            land(c, top);
            break;
          }
        }
      }
      if (phase === 'air' && hop.y > groundY) fallIn('sludge');
    } else if (phase === 'cheer') {
      // Landed on the meadow: bounce, throw petals, let the sun come up.
      var cs = hop.onStone;
      if (cs) { hop.x = cs.x + hop.offset; hop.y = stoneTop(cs); }
      winT += dt;
      cheerT -= dt;
      if (cheerT <= 0) {
        cheerT = 0.40;
        hop.sqz = 0.26; hop.sqzV = 0;
        sparkle(hop.x + rand(-40, 40), hop.y - KW * rand(0.8, 2.4), pick(['#ffd44a', '#ff8fb0', '#7ee06a']));
        audio.sndTwinkle();
      }
      if (winT > 3.0) gameOver();
    } else if (phase === 'fall') {
      fallT += dt;
      hop.y += (26 + fallT * 60) * dt;           // a plunge, then it keeps settling
      hop.rotV *= Math.max(0, 1 - dt * 3.4);     // the tumble dies out in the muck
      hop.rot += hop.rotV * dt;
      hop.alpha = clamp(1 - Math.max(0, fallT - 0.55) / 0.6, 0, 1);
      if (fallT > 0.35 && fallT - dt <= 0.35)    // rings keep spreading off the spot
        ripples.push({ x: hop.x, y: groundY + 2, r: 12, life: 1.1, max: 1.1 });
      if (fallT > 0.75 && fallT - dt <= 0.75)
        ripples.push({ x: hop.x, y: groundY + 2, r: 9, life: 1.0, max: 1.0 });
      if (fallT > 1.25) gameOver();
    }

    if (courseStale && phase === 'stand') rebuildCourse();   // v10.3: landed after a turn
    while (!finishSpawned && lastX < camX + VW * 1.9) spawnStone();

    if (stones.length > 26) {
      var keep = [];
      for (var m = 0; m < stones.length; m++) {
        if (stones[m] === hop.onStone || stones[m].ax > camX - VW * 0.7) keep.push(stones[m]);
      }
      stones = keep;
    }
    if (items.length > 14) {
      var ki = [];
      for (var n = 0; n < items.length; n++) if (items[n].x > camX - VW * 0.5) ki.push(items[n]);
      items = ki;
    }
  } else if (mode === 'over') {
    overT += dt;
  }

  var tgt = Math.max(camLo, hop.x - camHeroOff());
  camX += (tgt - camX) * (1 - Math.exp(-9 * dt));

  /* v10: the squash spring chases the pose the phase asks for - a crouch
     while held, a stretch at speed - instead of always springing to 0 */
  hop.pose = jumpPose(phase, charge, hop.vy, hop.v0);
  hop.sqzV += ((hop.pose.sqz - hop.sqz) * 260 - hop.sqzV * 16) * dt;
  hop.sqz += hop.sqzV * dt;
  if (phase !== 'air') hop.spin *= Math.exp(-18 * dt);   // a cut-short flip rights itself
  if (hop.dizzy > 0) hop.dizzy -= dt;              // v10 «Голова кружится»
  /* v10 focus face: eases in fast while the jump is held, out a little slower */
  var focusTo = (mode === 'play' && phase === 'charge') ? 1 : 0;
  hop.focus += (focusTo - hop.focus) * (1 - Math.exp(-(focusTo ? 14 : 8) * dt));
  if (fireworksT > 0) {                          // v10 «Салют»: bursts high over the meadow
    fireworksT -= dt; fireworkNext -= dt;
    if (fireworkNext <= 0) {
      fireworkNext = 0.32; fireworkBursts++;
      /* pick a spot on screen, then map it into the zoomed hero plane */
      var fx = camX + VW / 2 + (VW * rand(0.2, 0.8) - VW / 2) / Z;
      var fy = groundY + (VH * rand(0.14, 0.36) - groundY) / Z;
      sparkle(fx, fy, pick(['#ffd44a', '#ff8fb0', '#7ee06a', '#63c7f0', '#c48cff']));
      sparkle(fx, fy, '#ffffff');
      audio.tone('sine', 900 + rand(-120, 180), 1400, 0.16, 0.05);   // a soft pop-whistle
    }
  }
  hop.blinkT -= dt;
  if (hop.blinkT <= 0) { hop.blink = 0.13; hop.blinkT = rand(2.2, 5.5); }
  if (hop.blink > 0) hop.blink -= dt;

  // Idle micro-performances: standing still, the hopper looks around,
  // flicks its tail or bounces on the spot. The dog also lolls its tongue.
  if (mode === 'play' && phase === 'stand' && !hop.sleep) {   // asleep: no tricks
    if (hop.actLeft > 0) {
      hop.actLeft -= dt;
      if (hop.actLeft <= 0) { hop.act = null; hop.actT = rand(2.6, 5.5); }
    } else {
      hop.actT -= dt;
      if (hop.actT <= 0) {
        hop.act = pick(chosen === 'dog' ? ['look', 'tail', 'bounce', 'tongue']
                                        : ['look', 'tail', 'bounce']);
        hop.actDur = hop.act === 'bounce' ? 0.6 : 1.0;
        hop.actLeft = hop.actDur;
      }
    }
  } else if (hop.act) { hop.act = null; hop.actLeft = 0; }
  hop.tailPhase += dt * (hop.act === 'tail' ? 3.4 : 1);
  if (hop.speak > 0) hop.speak -= dt;
  if (hop.whee > 0) hop.whee -= dt;               // (Decision 4)

  // Left alone on a stone, the hopper starts talking to itself - and in
  // the end nods off (8b: sleep mode).
  if (mode === 'play' && phase === 'stand') {
    idleT += dt;
    if (hop.sleep > 0) sleepTick(dt);
    else if (idleT >= SLEEP_AT) fallAsleep();
    else if (idleT >= voiceAt) {
      var saidFor = speakUp();                   // v10: never over its own last line
      voiceAt = idleT + Math.max(rand(3.5, 6), saidFor + 1.5);
    }
  } else {
    idleT = 0; voiceAt = IDLE_VOICE;
  }


  for (var p = parts.length - 1; p >= 0; p--) {
    var q = parts[p];
    q.life -= dt;
    if (q.life <= 0) { parts.splice(p, 1); continue; }
    q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.vr) q.rot += q.vr * dt;
  }
  for (var r = ripples.length - 1; r >= 0; r--) {
    ripples[r].life -= dt; ripples[r].r += (ripples[r].vr || 46) * dt;
    if (ripples[r].life <= 0) ripples.splice(r, 1);
  }
  for (var v = pops.length - 1; v >= 0; v--) {
    var pp = pops[v];
    pp.life -= dt;
    if (pp.say) {                                // v10: the hero's words ride along with it
      pp.oy -= pp.vy * dt;
      pp.x = hop.x + pp.ox; pp.y = hop.y + pp.oy;
    } else pp.y -= (pp.vy || 42) * dt;
    if (pp.life <= 0) pops.splice(v, 1);
  }
}
