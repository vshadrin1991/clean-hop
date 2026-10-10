'use strict';

/* ==========================================================================
   3. Audio - every sound synthesised on the fly, no files
   ========================================================================== */

class AudioEngine {
  constructor() {
    this.ctx = null; this.master = null; this.noise = null;
    this.muted = false; this.osc = null; this.oscGain = null;
    try { this.muted = localStorage.getItem(LS_MUTE) === '1'; } catch (e) {}
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    var buf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
  }

  tone(type, f0, f1, dur, vol, delay) {
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + (delay || 0);
    var o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  noiseBurst(dur, vol, f0, f1, delay) {
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + (delay || 0);
    var src = this.ctx.createBufferSource(); src.buffer = this.noise;
    var flt = this.ctx.createBiquadFilter(); flt.type = 'lowpass';
    flt.frequency.setValueAtTime(f0, t0);
    flt.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t0 + dur);
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  chargeStart() {
    if (!this.ctx || this.muted || this.osc) return;
    var o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 170;
    g.gain.value = 0.0001;
    g.gain.linearRampToValueAtTime(0.07, this.ctx.currentTime + 0.07);
    o.connect(g); g.connect(this.master); o.start();
    this.osc = o; this.oscGain = g;
  }

  chargeUpdate(p) {
    if (this.osc) this.osc.frequency.setTargetAtTime(170 + p * 440, this.ctx.currentTime, 0.03);
  }

  chargeStop() {
    if (!this.osc) return;
    try {
      var t = this.ctx.currentTime;
      this.oscGain.gain.cancelScheduledValues(t);
      this.oscGain.gain.setValueAtTime(Math.max(0.0001, this.oscGain.gain.value), t);
      this.oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      this.osc.stop(t + 0.09);
    } catch (e) {}
    this.osc = null; this.oscGain = null;
  }

  sndJump(p)   { this.tone('sine', 380 + p * 150, 780 + p * 400, 0.16, 0.20); }

  sndLand()    { this.tone('triangle', 190, 115, 0.10, 0.16); this.noiseBurst(0.06, 0.05, 1400, 300); }

  sndScore()   { this.tone('sine', 920, 920, 0.09, 0.14); this.tone('sine', 1380, 1380, 0.10, 0.10, 0.06); }

  sndPerfect() { this.tone('sine', 880, 880, 0.09, 0.14); this.tone('sine', 1175, 1175, 0.09, 0.13, 0.07);
                          this.tone('sine', 1568, 1568, 0.18, 0.12, 0.14); }

  sndLeaf()    { this.tone('sine', 1046, 1046, 0.08, 0.13); this.tone('sine', 1568, 1568, 0.08, 0.12, 0.06);
                          this.tone('sine', 2093, 2093, 0.14, 0.10, 0.12); }

  sndSplat()   { this.noiseBurst(0.42, 0.30, 900, 90); this.tone('sine', 200, 60, 0.32, 0.11); }

  sndCrack()   { this.noiseBurst(0.14, 0.10, 2400, 400); }

  sndSwitch(vol) {
    var v = vol === undefined ? 1 : vol;
    this.noiseBurst(0.035, 0.16 * v, 6000, 2200); this.tone('square', 1900, 1900, 0.025, 0.04 * v);
    this.tone('sine', 700, 280, 0.22, 0.09 * v, 0.05);
  }

  sndTvOff()      { this.noiseBurst(0.20, 0.07, 3200, 500, 0.04); }

  sndFanOff()     { this.tone('sawtooth', 190, 55, 0.45, 0.035, 0.04); }

  sndChargerOff() { this.tone('sine', 1250, 1250, 0.05, 0.06, 0.05); }

  sndIronOff() {
    this.noiseBurst(0.30, 0.09, 5200, 1100, 0.02);
    this.tone('sine', 720, 460, 0.18, 0.09, 0.05);
  }

  sndStripOff() { this.noiseBurst(0.04, 0.14, 5000, 1800); this.tone('sine', 300, 70, 0.5, 0.06, 0.05); }

  sndZap()      { this.noiseBurst(0.16, 0.16, 8000, 2500); this.tone('square', 110, 55, 0.28, 0.05); }

  gadgetH(kind) { return Math.max(22 / Z, GADGETS[kind].hB * B); }

  gadgetW(kind) {                         // drawn sprite width
    var b = BIT[GADGETS[kind].sprite];
    return this.gadgetH(kind) * (b ? b.ar : 0.6);
  }

  lightAt(G, x, base, h) {                // the source, in world coords
    var L = LIGHT[G.kind], w = this.gadgetW(G.kind);
    return { x: x - w / 2 + w * L.ax, y: base - h + h * L.ay };
  }

  sndFanfare() {
    this.tone('triangle', 523, 523, 0.15, 0.17, 0.00);   // C
    this.tone('triangle', 659, 659, 0.15, 0.17, 0.12);   // E
    this.tone('triangle', 784, 784, 0.15, 0.17, 0.24);   // G
    this.tone('triangle', 1046, 1046, 0.38, 0.19, 0.36); // C'
    this.tone('sine', 261, 261, 0.62, 0.13, 0.36);       // bass root under it
    this.tone('sine', 1318, 1318, 0.55, 0.09, 0.44);
    this.tone('sine', 1568, 1568, 0.66, 0.08, 0.50);
    for (var i = 0; i < 5; i++) {                   // sparkle tail
      this.tone('sine', 1568 + i * 209, 1568 + i * 209, 0.20, 0.055, 0.56 + i * 0.09);
    }
  }

  sndTwinkle() {
    var f = 1568 + ((Math.random() * 4) | 0) * 196;
    this.tone('sine', f, f, 0.16, 0.075);
    this.tone('sine', f * 2, f * 2, 0.12, 0.035, 0.03);
  }

  sndWinCard() {
    this.tone('sine', 392, 392, 0.7, 0.10);
    this.tone('sine', 523, 523, 0.7, 0.09, 0.04);
    this.tone('sine', 659, 659, 0.8, 0.08, 0.08);
    this.tone('triangle', 1046, 1046, 0.5, 0.05, 0.12);
  }

  sndOver()    { this.tone('triangle', 392, 392, 0.16, 0.13, 0.06);
                          this.tone('triangle', 311, 311, 0.16, 0.13, 0.22);
                          this.tone('triangle', 233, 233, 0.36, 0.13, 0.38); }

  sndMeow() {
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime, D = 0.62;
    var jf = voicePitch * (1 + rand(-0.04, 0.04)); // no two meows alike

    var o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(425 * jf, t0);
    o.frequency.exponentialRampToValueAtTime(690 * jf, t0 + 0.17);
    o.frequency.setValueAtTime(690 * jf, t0 + 0.27);
    o.frequency.exponentialRampToValueAtTime(355 * jf, t0 + D);

    var o2 = this.ctx.createOscillator();             // a shade detuned - live folds
    o2.type = 'sawtooth';
    o2.frequency.setValueAtTime(431 * jf, t0);
    o2.frequency.exponentialRampToValueAtTime(699 * jf, t0 + 0.17);
    o2.frequency.setValueAtTime(699 * jf, t0 + 0.27);
    o2.frequency.exponentialRampToValueAtTime(360 * jf, t0 + D);
    var g2 = this.ctx.createGain();
    g2.gain.value = 0.35;

    var lfo = this.ctx.createOscillator();            // the wobble of a real voice
    lfo.type = 'sine';
    lfo.frequency.value = 15;
    var lfoG = this.ctx.createGain();
    lfoG.gain.setValueAtTime(4, t0);
    lfoG.gain.linearRampToValueAtTime(19, t0 + 0.3);
    lfo.connect(lfoG); lfoG.connect(o.frequency);

    var bp = this.ctx.createBiquadFilter();           // the mouth opening and closing
    bp.type = 'bandpass';
    bp.Q.value = 2.6;
    bp.frequency.setValueAtTime(330, t0);
    bp.frequency.exponentialRampToValueAtTime(1550, t0 + 0.21);
    bp.frequency.exponentialRampToValueAtTime(505, t0 + D);
    var lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.055);     // the closed "м"
    g.gain.exponentialRampToValueAtTime(0.155, t0 + 0.21);      // opens out
    g.gain.setValueAtTime(0.155, t0 + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + D + 0.06);

    o.connect(bp); o2.connect(g2); g2.connect(bp);
    bp.connect(lp); lp.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + D + 0.1);
    o2.start(t0); o2.stop(t0 + D + 0.1);
    lfo.start(t0); lfo.stop(t0 + D + 0.1);
    this.noiseBurst(0.18, 0.028, 2400, 900, 0.16);       // breath under the open "я"
  }

  woof(d, f0) {
    if (!this.ctx || this.muted) return;
    f0 *= voicePitch;
    var t0 = this.ctx.currentTime + d;

    var o = this.ctx.createOscillator();              // vocal folds
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * 0.7, t0);
    o.frequency.exponentialRampToValueAtTime(f0 * 1.35, t0 + 0.02);    // the snap
    o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t0 + 0.19);     // the fall
    var o2 = this.ctx.createOscillator();             // chest, an octave-ish below
    o2.type = 'square';
    o2.frequency.setValueAtTime(f0 * 0.4, t0);
    o2.frequency.exponentialRampToValueAtTime(f0 * 0.27, t0 + 0.19);
    var og = this.ctx.createGain();
    og.gain.value = 0.5;

    /* the rasp - a bark is half noise, pushed through the same tract */
    var ns = this.ctx.createBufferSource();
    ns.buffer = this.noise;
    var nf = this.ctx.createBiquadFilter();
    nf.type = 'bandpass'; nf.Q.value = 0.8;
    nf.frequency.setValueAtTime(1400, t0);
    nf.frequency.exponentialRampToValueAtTime(700, t0 + 0.16);
    var ng = this.ctx.createGain();
    ng.gain.value = 0.55;

    var bp = this.ctx.createBiquadFilter();           // vocal tract: "w-o-af"
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(720, t0);
    bp.frequency.exponentialRampToValueAtTime(1700, t0 + 0.04);
    bp.frequency.exponentialRampToValueAtTime(460, t0 + 0.2);

    var g = this.ctx.createGain();                    // near-instant attack, fast decay
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.007);
    g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.23);

    o.connect(bp); o2.connect(og); og.connect(bp);
    ns.connect(nf); nf.connect(ng); ng.connect(bp);
    bp.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + 0.27);
    o2.start(t0); o2.stop(t0 + 0.27);
    ns.start(t0); ns.stop(t0 + 0.22);
    this.noiseBurst(0.05, 0.1, 3000, 650, d);           // the plosive front of the bark
  }

  sndBark() { this.woof(0, 420 + rand(-25, 25)); this.woof(0.205, 480 + rand(-25, 25));
                       this.woof(0.45, 360 + rand(-25, 25)); }

  quack(d, f0) {
    if (!this.ctx || this.muted) return;
    f0 *= voicePitch;
    var t0 = this.ctx.currentTime + d, D = 0.20;

    var o = this.ctx.createOscillator();              // the main reed
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.setValueAtTime(f0 * 1.04, t0 + 0.03);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.78, t0 + D);
    var o2 = this.ctx.createOscillator();             // a second reed, slightly out
    o2.type = 'square';
    o2.frequency.setValueAtTime(f0 * 1.51, t0);
    o2.frequency.exponentialRampToValueAtTime(f0 * 1.16, t0 + D);
    var g2 = this.ctx.createGain();
    g2.gain.value = 0.35;

    var n1 = this.ctx.createBiquadFilter();           // nasal formants
    n1.type = 'bandpass'; n1.Q.value = 5;
    n1.frequency.setValueAtTime(1150, t0);
    n1.frequency.exponentialRampToValueAtTime(900, t0 + D);
    var n2 = this.ctx.createBiquadFilter();
    n2.type = 'bandpass'; n2.Q.value = 6;
    n2.frequency.setValueAtTime(2300, t0);
    n2.frequency.exponentialRampToValueAtTime(1800, t0 + D);

    var vca = this.ctx.createGain();                  // the rattle
    vca.gain.value = 0.75;
    var am = this.ctx.createOscillator();
    am.type = 'square';
    am.frequency.value = 38;
    var amG = this.ctx.createGain();
    amG.gain.value = 0.25;
    am.connect(amG); amG.connect(vca.gain);

    var g = this.ctx.createGain();                    // quick bite, short hold, gone
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.32, t0 + 0.015);
    g.gain.setValueAtTime(0.32, t0 + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + D + 0.03);

    o.connect(n1); o.connect(n2);
    o2.connect(g2); g2.connect(n1); g2.connect(n2);
    n1.connect(vca); n2.connect(vca); vca.connect(g); g.connect(this.master);
    o.start(t0);  o.stop(t0 + D + 0.06);
    o2.start(t0); o2.stop(t0 + D + 0.06);
    am.start(t0); am.stop(t0 + D + 0.06);
    this.noiseBurst(0.05, 0.04, 3200, 1500, d);         // the rasp
  }

  sndQuack() { this.quack(0, 270 + rand(-14, 14)); this.quack(0.24, 250 + rand(-14, 14)); }

  squeak(d, f0) {
    if (!this.ctx || this.muted) return;
    f0 *= voicePitch;
    var t0 = this.ctx.currentTime + d, D = 0.11;

    var o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f0 * 0.9, t0);
    o.frequency.exponentialRampToValueAtTime(f0 * 1.15, t0 + 0.03);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.72, t0 + D);

    var lfo = this.ctx.createOscillator();            // the tremble in a small voice
    lfo.frequency.value = 55;
    var lfoG = this.ctx.createGain();
    lfoG.gain.value = f0 * 0.06;
    lfo.connect(lfoG); lfoG.connect(o.frequency);

    var bp = this.ctx.createBiquadFilter();           // a tiny head's resonance
    bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.value = f0 * 1.3;

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);

    o.connect(bp); bp.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + D + 0.05);
    lfo.start(t0); lfo.stop(t0 + D + 0.05);
    this.noiseBurst(0.05, 0.045, 5200, 2600, d);        // the breathy edge
  }

  sndSqueak() { this.squeak(0, 1750 + rand(-70, 70)); this.squeak(0.17, 1600 + rand(-70, 70)); }

  yip(d, f0) {
    if (!this.ctx || this.muted) return;
    f0 *= voicePitch;
    var t0 = this.ctx.currentTime + d;

    var o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * 0.8, t0);
    o.frequency.exponentialRampToValueAtTime(f0 * 1.45, t0 + 0.018);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t0 + 0.13);

    var bp = this.ctx.createBiquadFilter();           // a tighter, more nasal tract
    bp.type = 'bandpass'; bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(1100, t0);
    bp.frequency.exponentialRampToValueAtTime(2400, t0 + 0.035);
    bp.frequency.exponentialRampToValueAtTime(900, t0 + 0.14);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.007);
    g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);

    o.connect(bp); bp.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + 0.2);
    this.noiseBurst(0.04, 0.09, 3600, 900, d);          // the snap of the yap
  }

  sndYip() { this.yip(0, 560 + rand(-30, 30)); this.yip(0.17, 620 + rand(-30, 30)); }

  murmur(d, f0) {
    if (!this.ctx || this.muted) return;
    f0 *= voicePitch;
    var t0 = this.ctx.currentTime + d, D = 0.09;

    var o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t0 + D);
    var lp = this.ctx.createBiquadFilter();           // muffled, from a fat throat
    lp.type = 'lowpass'; lp.frequency.value = 900;

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);

    o.connect(lp); lp.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + D + 0.04);
    this.noiseBurst(0.02, 0.035, 4200, 1800, d + 0.008); // the click of teeth
  }

  sndChatter() { this.murmur(0, 190 + rand(-12, 12)); this.murmur(0.11, 175 + rand(-12, 12));
                          this.murmur(0.22, 200 + rand(-12, 12)); this.murmur(0.33, 168 + rand(-12, 12)); }

  hoot(d, f0) {
    if (!this.ctx || this.muted) return;
    f0 *= voicePitch;
    var t0 = this.ctx.currentTime + d, D = 0.34;

    var o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0 * 1.08, t0);
    o.frequency.exponentialRampToValueAtTime(f0, t0 + 0.05);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.80, t0 + D);

    var lfo = this.ctx.createOscillator();            // the gentle quaver
    lfo.frequency.value = 7;
    var lfoG = this.ctx.createGain();
    lfoG.gain.value = f0 * 0.02;
    lfo.connect(lfoG); lfoG.connect(o.frequency);

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.11, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);

    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + D + 0.05);
    lfo.start(t0); lfo.stop(t0 + D + 0.05);
  }

  sndHoot() { this.hoot(0, 430); this.hoot(0.44, 380); }

  whinny(d, f0, D) {
    if (!this.ctx || this.muted) return;
    f0 *= voicePitch;
    var t0 = this.ctx.currentTime + d;
    var o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f0 * 1.25, t0);
    o.frequency.exponentialRampToValueAtTime(f0, t0 + D * 0.3);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t0 + D);
    var lfo = this.ctx.createOscillator();            // the flutter that makes it a neigh
    lfo.frequency.value = 18;
    var lfoG = this.ctx.createGain();
    lfoG.gain.value = f0 * 0.06;
    lfo.connect(lfoG); lfoG.connect(o.frequency);
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + D);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + D + 0.05);
    lfo.start(t0); lfo.stop(t0 + D + 0.05);
  }

  sndNeigh() { this.whinny(0, 880, 0.30); this.whinny(0.26, 700, 0.22); this.whinny(0.44, 620, 0.26); }

  sndWhistle() {
    this.tone('sine', 1100 * voicePitch, 1700 * voicePitch, 0.13, 0.10, 0);
    this.tone('sine', 1150 * voicePitch, 1800 * voicePitch, 0.13, 0.10, 0.18);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
    if (m) this.chargeStop();
    elMute.classList.toggle('muted', m);
    elMute.setAttribute('aria-label', m ? i18n.t('ui.soundOn') : i18n.t('ui.soundOff'));
    save(LS_MUTE, m ? '1' : '0');
  }

}

var audio = new AudioEngine();

'use strict';

/* ==========================================================================
   3. Audio - every sound synthesised on the fly, no files
   ========================================================================== */

/* A light switch: a dry click, then the hum of the bulb winding down. */
/* Per-kind wind-down after the click. */
/* A cooling iron: a short steam hiss, then a soft ping as the lamp dies. */
/* A power strip goes quiet: a clack, then its hum winding down. Caught: a zap. */

/* Things left running on the islands. Landing on the island switches it off. */
var GADGETS = {
  lamp:    { sprite: 'island-lamp',    hB: 1.20, label: 'СВЕТ ВЫКЛ!',       snd: null,
             plugX: -0.22, plugY: 0.04 },   // the left edge of the round foot
  tv:      { sprite: 'gadget-tv',      hB: 0.70, label: 'ТЕЛЕВИЗОР ВЫКЛ!',  snd: audio.sndTvOff.bind(audio),
             plugX: -0.25, plugY: 0.02 },   // the left leg
  charger: { sprite: 'gadget-charger', hB: 0.45, label: 'ЗАРЯДКА ВЫКЛ!',    snd: audio.sndChargerOff.bind(audio),
             plugX: -0.14, plugY: 0.06 },   // the post's left side
  fan:     { sprite: 'gadget-fan',     hB: 0.90, label: 'ВЕНТИЛЯТОР ВЫКЛ!', snd: audio.sndFanOff.bind(audio),
             plugX: -0.30, plugY: 0.03 },   // the rim of the base ellipse
  iron:    { sprite: 'gadget-iron',    hB: 0.80, label: 'УТЮГ ВЫКЛ!',       snd: audio.sndIronOff.bind(audio),
             plugX: -0.44, plugY: 0.07 },   // the cord guard's tip at the heel
  garland: { sprite: 'gadget-garland', hB: 0.95, label: 'ГИРЛЯНДА ВЫКЛ!',   snd: audio.sndChargerOff.bind(audio),
             plugX: -0.24, plugY: 0.03 }    // the left pole's foot
};
var GADGET_KINDS = ['lamp', 'lamp', 'tv', 'charger', 'fan'];   // lamps a bit more often

/* One light per gadget, anchored to the sprite's own source - the lamp's
   bulb, the TV screen, the charger's and fan's LEDs. ax/ay are fractions of
   the drawn sprite box from its top-left; halo radii and core r are
   fractions of h. Alphas are pre-daylight: P.day (1 smog -> 0.5 sun) dims
   them all so lights never burn white in the clean world. */
var LIGHT = {
  lamp:    { ax: 0.50, ay: 0.16,
             halo: { rx: 0.45, ry: 0.45, a: 0.45 },
             core: { r: 0.14, a: 0.5 },
             streak: 0.14, col: null },          // null -> warm P.glow
  tv:      { ax: 0.44, ay: 0.475,
             halo: { rx: 0.50, ry: 0.40, a: 0.30 },
             core: null,                         // the screen IS the core
             streak: 0.10, col: '#cfeeff' },
  charger: { ax: 0.50, ay: 0.15,
             halo: null,
             core: { r: 0.07, a: 0.7 },
             streak: 0, col: '#7de06a' },
  fan:     { ax: 0.50, ay: 0.65,
             halo: null,
             core: { r: 0.05, a: 0.6 },
             streak: 0, col: '#7de06a' },
  iron:    { ax: 0.42, ay: 0.866,                // the heat lamp on the heel cap
             halo: null,
             core: { r: 0.05, a: 0.7 },
             streak: 0, col: '#ff8a4c' },
  garland: { ax: 0.50, ay: 0.36,
             halo: { rx: 0.55, ry: 0.35, a: 0.30 },
             core: { r: 0.10, a: 0.5 },
             streak: 0, col: '#ffd873' }
};
/* Landing on the meadow: a rising C-major flourish, a held chord, then chimes. */
/* One chime per celebratory bounce on the meadow. */
/* A warm resolving chord as the result card appears. */
/* ==========================================================================
   3b. Voices. Leave a hopper alone for ten seconds and it starts talking:
       the dog barks, the kitten meows, and everyone else has their own say.
   ========================================================================== */
/**
 * A meow is three shapes in a row - a closed nasal "м", an open bright "я",
 * then a closing "у" - so the formant sweeps up and back down while the
 * pitch arcs over it, with a little vibrato to keep it alive.
 */
/**
 * One bark. A real one is a noisy plosive, then a harmonic-rich voice whose
 * pitch snaps up and drops away, shaped by a moving vocal-tract formant.
 */
/* Three barks, each a little different - a dog never repeats itself exactly.
   Pitched up for the little bulldog. */
/**
 * A real quack is nasal and raspy: two buzzy reeds through tight nasal
 * formants, a fast rattle in the loudness, a droop in pitch at the end,
 * and a breath of noise on top.
 */
/* «Кря-кря»: two quacks, the second a touch lower. */
/**
 * A rabbit's squeak: high and breathy with a tremble in it - two quick
 * syllables, each rising then drooping, with a hiss of breath on top.
 */
/**
 * A fox yip: sharper and higher than a dog's bark, with a nasal whine on
 * the tail - the same plosive-plus-formant trick, compressed and shriller.
 */
/**
 * A beaver's mutter: low warm pulses, more grumble than squeak, each with
 * a faint click of teeth - it sounds like a small animal complaining.
 */
/**
 * An owlet's hoot: two soft round notes, the second lower and longer -
 * a pure sine with a slow vibrato, no rasp at all.
 */

/**
 * v10: a unicorn's whinny - a bright glide down with a fast flutter, three
 * times, each lower: "и-го-го", sweet rather than horsey-loud.
 */
/** v10: a penguin chick's whistle - two quick bright chirps, rising: «фьють-фьють». */

/* Every voice reads this - the menu choir (A2) tunes the whole cast. */
var voicePitch = 1;

var VOICES = {
  kitten: { snd: audio.sndMeow.bind(audio),    say: 'Мяу!' },
  bunny:  { snd: audio.sndSqueak.bind(audio),  say: 'Пи-пи!' },
  duck:   { snd: audio.sndQuack.bind(audio),   say: 'Кря-кря!' },
  fox:    { snd: audio.sndYip.bind(audio),     say: 'Тяв!' },
  beaver: { snd: audio.sndChatter.bind(audio), say: 'Тр-тр!' },
  dog:    { snd: audio.sndBark.bind(audio),    say: 'Гав-гав!' },
  owlet:  { snd: audio.sndHoot.bind(audio),    say: 'Угу-угу!' },
  unicorn: { snd: audio.sndNeigh.bind(audio),  say: 'И-го-го!' },
  penguin: { snd: audio.sndWhistle.bind(audio), say: 'Фьють-фьють!' }
};
