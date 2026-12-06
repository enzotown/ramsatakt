/* Ramsa i takt — Kotten klappar stavelserna, barnet klappar med på trumman.
   Ett ord i bild i taget. Kotten säger ordet och klappar en stavelse per slag så att
   barnet hör hur ordet delas (katt = ett slag, ka-ka = två). Sedan är det barnets tur:
   samma takt, men nu ska handen träffa slagen. Varje träff blir en stjärna i raden,
   en missad takt säger ingenting alls, och ingen kan förlora.
   Tränar: stavelsesegmentering med kroppen och taktsynkronisering — steget före
   Bygg ordet, som sätter ihop stavelsebrickor med ögat.
   Lgr22: språk och kommunikation (språklig medvetenhet), matematik (mönster i tid).
   Ingen text att läsa, ingen tidspress. Allt i canvas. */
'use strict';

// Skolappar's snippet (kotten.js from skolappar.org) counts rounds for class mode; nothing else is sent
const report = (name, value) => window.skolappar?.event(name, value);

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  sky1: '#bfe3ef', sky2: '#e6f3e4', grass: '#a8cf8e', grassD: '#8bbb74', moss: '#c8e2b0',
  pine: '#5f8f5b', pineD: '#47713f', trunk: '#9a7038',
  wood: '#d8a866', woodD: '#a87b3f', woodL: '#f0d5aa',
  mint: '#7bcbb6', mintD: '#4fae94', coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616', sun: '#ffd75e', sunD: '#f0b62e',
  skin: '#fff4dc', skinD: '#e8d3ad', glow: '#ffe9a3', blush: '#f19a86'
};

/* ---------------- ramsan ---------------- */
/* Sex ord ur ramsan, i tur och ordning. `stav` är ordet delat i stavelser precis som
   rösten säger det; antalet stavelser är antalet slag på trumman. */
const ORD = [
  { ord: 'katt', bild: 'katt', stav: ['katt'] },
  { ord: 'mus', bild: 'mus', stav: ['mus'] },
  { ord: 'kaka', bild: 'kaka', stav: ['ka', 'ka'] },
  { ord: 'kotte', bild: 'kotte', stav: ['kot', 'te'] },
  { ord: 'blomma', bild: 'blomma', stav: ['blom', 'ma'] },
  { ord: 'stjärna', bild: 'stjärna', stav: ['stjär', 'na'] }
];
const RAMSA = 'Katt i hatt, mus i hus, kaka och kotte, blomma och stjärna — alla klappar i takt!';

const ROST = {
  intro: 'Ramsa i takt!',
  lyssna: 'Lyssna först. Klappa sedan!',
  klappa: 'Klappa nu!',
  med: 'Klappa med Kotten!',
  igen: 'En gång till. Klappa nu!',
  perfekt: 'Helt i takt!',
  bra: 'Bra klappat!',
  fest: 'Alla orden är klappade! Bra jobbat!'
};

const BEAT = 0.72;   // sekunder mellan två slag
const LEAD = 1.25;   // innan första slaget
const TOL = 0.36;    // tajmingfönster — vidöppet, det här är ingen trumtävling

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1, T0 = performance.now();
const L = {};
const G = {
  screen: 'intro', wi: 0, phase: 'vila', omprov: 0,
  beats: [], fired: [], hits: [], hitA: [], klara: 0, klart: [],
  t0: 0, drum: 0, mallet: 0, bob: 0, pop: -9, doneAt: 0, until: 0,
  conf: [], t: 0, hits_: [], free: -9, freeSnd: 0,
  forsta: 0   // beats hit at the first try, in this round
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function now() { return (performance.now() - T0) / 1000; }

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.top = Math.max(42, H * (L.portrait ? 0.062 : 0.070));
  L.titleFs = clamp(Math.min(W * 0.036, H * 0.030), 13, 22);

  /* ordkortet */
  L.cardW = L.portrait ? Math.min(W * 0.82, H * 0.36, 470) : Math.min(W * 0.32, H * 0.40, 430);
  L.cardH = L.cardW * 0.90;
  L.cardX = W / 2;
  L.cardTop = L.portrait ? Math.max(H * 0.145, L.top + L.titleFs * 2.4) : Math.max(H * 0.155, L.top + L.titleFs * 2.4);
  L.cardBot = L.cardTop + L.cardH;

  /* stavelseduttarna under kortet */
  L.dotR = clamp(L.cardW * 0.058, 11, 24);
  L.dotsY = L.cardBot + Math.max(26, L.dotR * 1.9);
  L.dotGap = L.dotR * 3.0;

  /* trumman */
  L.drumW = L.portrait ? Math.min(W * 0.78, H * 0.42, 520) : Math.min(W * 0.46, H * 0.46, 540);
  L.drumH = L.drumW * 0.34;
  L.drumCX = W / 2;
  L.drumCY = L.portrait ? H * 0.775 : H * 0.775;
  L.skinCY = L.drumCY - L.drumH * 0.30;
  L.skinRX = L.drumW / 2;
  L.skinRY = L.drumW * 0.125;

  /* Kotten sitter bakom trumman och spelar */
  L.kW = clamp(Math.min(W * 0.42, H * 0.30, 260), 84, 260);
  L.kX = L.drumCX - L.drumW * 0.46;
  L.kFeet = L.drumCY + L.drumH * 0.52;

  /* stjärnraden uppe till höger */
  L.medR = clamp(Math.min(W, H) * 0.021, 7, 14);
  L.medGap = L.medR * 2.35;
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function tri(a, b, c, fill) {
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function fitFont(str, fs, maxW, min) {
  let f = fs;
  while (mw(str, f) > maxW && f > min) f -= 0.5;
  return f;
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tick: () => { tone(1150, 0.045, 'square', 0.022); tone(180, 0.10, 'sine', 0.05); },
  hit: () => { tone(1400, 0.05, 'triangle', 0.05); tone(320, 0.13, 'sine', 0.06); },
  extra: () => { tone(600, 0.05, 'sine', 0.02); },
  tryck: () => { tone(520, 0.06, 'sine', 0.026); },
  pling: () => { tone(784, 0.11, 'triangle', 0.045); tone(1046, 0.13, 'triangle', 0.035, 0.06); },
  stopp: () => { tone(420, 0.12, 'sine', 0.024); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.1)); }
};

/* ---------------- röst ---------------- */

function speak(str, now2) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- tecknade saker (ruta -50..50, mitten i 0,0) ---------------- */
const RITA = {
  katt() {
    const fur = '#dcae63', furD = '#b6863f';
    tri([-30, -12], [-26, -46], [-4, -24], fur);
    tri([30, -12], [26, -46], [4, -24], fur);
    tri([-25, -16], [-23, -36], [-9, -24], COL.blush);
    tri([25, -16], [23, -36], [9, -24], COL.blush);
    el(0, 0, 33, 30, fur);
    el(0, -6, 27, 22, furD);
    el(0, 6, 21, 18, '#f7e6c6');
    el(-13, -6, 6, 7, COL.ink); el(13, -6, 6, 7, COL.ink);
    el(-11, -8, 2.2, 2.4, '#fff'); el(15, -8, 2.2, 2.4, '#fff');
    tri([-4, 6], [4, 6], [0, 11], COL.coralD);
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 11); ctx.quadraticCurveTo(-5, 18, -10, 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 11); ctx.quadraticCurveTo(5, 18, 10, 15); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(63,58,52,.55)';
    for (const s of [-1, 1]) {
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(s * 17, 5 + k * 4);
        ctx.lineTo(s * 44, 2 + k * 9);
        ctx.stroke();
      }
    }
  },
  mus() {
    ctx.strokeStyle = '#c9a8b4'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(24, 20); ctx.quadraticCurveTo(46, 26, 34, -6); ctx.stroke();
    el(-24, -18, 15, 15, '#cbadba'); el(24, -18, 15, 15, '#cbadba');
    el(-24, -18, 8, 8, '#f0c9cf'); el(24, -18, 8, 8, '#f0c9cf');
    el(0, 8, 34, 27, '#dcc3cc');
    el(-5, 14, 22, 17, '#f2dfe4');
    el(-11, 0, 5.5, 6, COL.ink); el(11, 0, 5.5, 6, COL.ink);
    el(-9, -2, 2, 2, '#fff'); el(13, -2, 2, 2, '#fff');
    el(0, 10, 5, 4, '#e07f92');
    ctx.strokeStyle = 'rgba(63,58,52,.5)'; ctx.lineWidth = 1.4;
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(s * 10, 12 + k * 3); ctx.lineTo(s * 32, 10 + k * 7); ctx.stroke();
    }
  },
  kaka() {
    el(0, 6, 40, 34, '#c98b4b');
    el(0, 0, 38, 31, '#e8b877');
    el(0, -10, 30, 17, '#f6d9a8');
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 5; i++) {
      const a = -2.9 + i * 0.62;
      el(Math.cos(a) * 22, -8 + Math.sin(a) * 9 - Math.abs(i - 2) * 1.5, 7, 5, 'rgba(255,255,255,.5)');
    }
    el(-20, 2, 4.5, 3.6, '#8a5a35'); el(22, -2, 4.5, 3.6, '#8a5a35');
    el(2, -14, 6, 5, COL.coral); el(2, -19, 2, 3, COL.pineD);
  },
  kotte() {
    ctx.strokeStyle = COL.trunk; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, -28); ctx.stroke();
    el(0, 6, 30, 40, '#a9713c');
    for (let row = 0; row < 5; row++) {
      const y = -20 + row * 11;
      const half = 30 - Math.abs(row - 1.6) * 4.2;
      for (let k = -2; k <= 2; k++) {
        const x = k * half * 0.42;
        ctx.beginPath();
        ctx.arc(x, y, half * 0.24, Math.PI * 1.05, Math.PI * 1.95);
        ctx.strokeStyle = '#7d4f26'; ctx.lineWidth = 2.4; ctx.stroke();
      }
    }
    el(0, -20, 11, 8, 'rgba(255,255,255,.18)');
  },
  blomma() {
    ctx.strokeStyle = COL.pineD; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(0, 2); ctx.stroke();
    el(-16, 22, 15, 8, COL.pine); ctx.save(); ctx.translate(-16, 22); ctx.rotate(-0.4); ctx.restore();
    el(16, 32, 14, 7, COL.pine);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      el(Math.cos(a) * 22, -14 + Math.sin(a) * 22, 13, 11, '#f2a2b6');
    }
    el(0, -14, 12, 12, COL.sun);
    el(0, -14, 7, 7, '#f0a93a');
  },
  stjärna() {
    ctx.save(); ctx.translate(0, 0);
    starPath(0, 0, 44);
    ctx.fillStyle = COL.star; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = COL.starD; ctx.stroke();
    starPath(0, -2, 26);
    ctx.fillStyle = 'rgba(255,255,255,.42)'; ctx.fill();
    ctx.restore();
  }
};

/* Nyckel till ritad sak: "stjärna" har prickar, "katt" har morrhår — alla i samma ruta. */
function drawPic(bild, x, y, s) {
  const f = RITA[bild];
  if (!f) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  try { f(); } catch (e) { window.__errs.push('bild ' + bild + ': ' + e.message); }
  ctx.restore();
}

/* ---------------- bakgrund, Kotten, trumma ---------------- */
function drawBg(sol) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.sky2); g.addColorStop(0.55, '#e9f4e1'); g.addColorStop(1, COL.grass);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  if (sol !== false) {
    el(W * 0.88, H * 0.10, Math.min(W, H) * 0.065, Math.min(W, H) * 0.065, 'rgba(255,231,150,.80)');
    el(W * 0.88, H * 0.10, Math.min(W, H) * 0.045, Math.min(W, H) * 0.045, 'rgba(255,244,200,.9)');
  }

  /* grantoppar längs marken */
  const hy = H * 0.70;
  for (let i = 0; i < 7; i++) {
    const x = (i * 0.17 + 0.03) * W;
    const s = 0.05 + ((i * 37) % 13) / 200;
    tri([x, hy - H * s * 1.7], [x - H * s * 0.8, hy], [x + H * s * 0.8, hy], COL.pine);
    tri([x, hy - H * s * 1.7], [x - H * s * 0.45, hy - H * s * 0.6], [x + H * s * 0.45, hy - H * s * 0.6], COL.pineD);
  }
  ctx.fillStyle = COL.grassD;
  ctx.fillRect(0, hy, W, H - hy);
}

function drawKotten(x, feet, size, wave, bob) {
  if (!window.KOTTEN) return;
  ctx.save();
  el(x, feet - size * 0.02, size * 0.24, size * 0.05, 'rgba(60,80,50,.20)');
  KOTTEN.drawAtFeet(ctx, x, feet - (bob || 0), size, { wave: !!wave });
  ctx.restore();
}

function drawDrum() {
  const cx = L.drumCX, w = L.drumW, h = L.drumH;
  const cy = L.skinCY;
  const rx = L.skinRX, ry = L.skinRY;
  const bot = cy + h;

  el(cx, bot + h * 0.10, w * 0.52, h * 0.16, 'rgba(60,80,50,.16)');

  /* trumkroppen */
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx - rx, bot - h * 0.22);
  ctx.quadraticCurveTo(cx - rx, bot, cx, bot);
  ctx.quadraticCurveTo(cx + rx, bot, cx + rx, bot - h * 0.22);
  ctx.lineTo(cx + rx, cy);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, COL.woodD); g.addColorStop(0.35, COL.wood); g.addColorStop(0.72, COL.woodL); g.addColorStop(1, COL.woodD);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(120,82,36,.55)'; ctx.stroke();

  /* ribbor */
  ctx.strokeStyle = 'rgba(120,82,36,.28)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const x = cx - rx + (2 * rx) * (i / 6);
    ctx.beginPath(); ctx.moveTo(x, cy + ry * 0.5); ctx.lineTo(x, bot - h * 0.16); ctx.stroke();
  }
  /* band */
  ctx.strokeStyle = 'rgba(120,82,36,.5)'; ctx.lineWidth = Math.max(3, h * 0.07);
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy + h * 0.34); ctx.quadraticCurveTo(cx, cy + h * 0.46, cx + rx, cy + h * 0.34);
  ctx.stroke();

  /* skinnet */
  el(cx, cy, rx, ry, COL.skinD);
  el(cx, cy - ry * 0.10, rx * 0.97, ry * 0.86, COL.skin);
  ctx.strokeStyle = 'rgba(168,123,63,.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

  /* ringen som krymper in mot nästa slag */
  if (G.screen === 'spel' && G.phase === 'klappa') {
    const i = nastaOslag();
    if (i >= 0) {
      const dt = G.beats[i] - now();
      if (dt > 0 && dt < BEAT) {
        const p = 1 - dt / BEAT;
        const k = 1.18 - 0.82 * Math.min(1, p * 1.5);
        ctx.strokeStyle = 'rgba(79,174,148,' + (0.25 + 0.55 * p).toFixed(2) + ')';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * k, ry * k, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  /* slaget: ring som vidgar sig */
  if (G.drum > 0) {
    const p = 1 - G.drum;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.65 * G.drum).toFixed(2) + ')';
    ctx.lineWidth = 6 * G.drum + 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * (0.3 + 0.6 * p), ry * (0.3 + 0.6 * p), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  /* trumpinnarna */
  const sw = G.mallet;                 // 1 = precis slagit, 0 = uppe
  const handY = cy - h * 0.42;
  const tipY = cy - ry * 0.15 + (1 - sw) * -h * 0.26;
  for (const s of [-1, 1]) {
    const hx = cx + s * (rx * 1.02), hy = handY - (1 - sw) * h * 0.12;
    const tx2 = cx + s * rx * 0.42, ty2 = tipY;
    ctx.strokeStyle = COL.woodD; ctx.lineWidth = Math.max(5, w * 0.012); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx2, ty2); ctx.stroke();
    el(tx2, ty2, Math.max(5, w * 0.016), Math.max(5, w * 0.016), '#c9553f');
  }
}

/* ---------------- stjärnrad ---------------- */
function drawMedaljer() {
  const n = ORD.length;
  const totalW = (n - 1) * L.medGap;
  const x0 = W - 14 - L.medR - totalW;
  const y = L.top;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * L.medGap;
    const klar = !!G.klart[i];
    starPath(x, y, L.medR * (klar ? 1 : 0.86));
    ctx.fillStyle = klar ? COL.star : 'rgba(120,110,95,.16)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = klar ? COL.starD : 'rgba(95,85,70,.30)';
    ctx.stroke();
  }
}

/* ---------------- ordkortet ---------------- */
function drawKort() {
  const o = ORD[Math.min(G.wi, ORD.length - 1)];
  const cw = L.cardW, ch = L.cardH;
  const x = L.cardX, y = L.cardTop;
  const pop = G.pop > -8 ? Math.sin(clamp(G.pop, 0, 1) * Math.PI) : 0;
  const s = 1 + pop * 0.05;

  ctx.save();
  ctx.translate(x, y + ch / 2);
  ctx.scale(s, s);
  ctx.translate(-x, -(y + ch / 2));

  ctx.shadowColor = 'rgba(60,50,40,.16)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  rr(x - cw / 2, y, cw, ch, cw * 0.08);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.35)'; ctx.stroke();

  drawPic(o.bild, x, y + ch * 0.40, Math.min(cw * 0.62, ch * 0.60));

  /* ordet under bilden */
  const fs = fitFont(o.ord, ch * 0.19, cw - 30, 16);
  text(o.ord, x, y + ch * 0.845, fs, COL.ink, 'center');
  ctx.restore();

  /* stavelseduttar */
  const n = o.stav.length;
  const totalW = (n - 1) * L.dotGap;
  const x0 = W / 2 - totalW / 2;
  for (let i = 0; i < n; i++) {
    const dx = x0 + i * L.dotGap;
    const hit = !!G.hits[i];
    const lyser = G.phase !== 'klappa' && G.fired[i];
    const a = G.hitA[i] || 0;
    el(dx, L.dotsY, L.dotR * (1 + a * 0.25), L.dotR * (1 + a * 0.25),
      hit ? COL.mintD : (lyser ? COL.star : 'rgba(120,110,95,.18)'));
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = hit ? '#3d8b76' : 'rgba(95,85,70,.30)';
    ctx.beginPath(); ctx.arc(dx, L.dotsY, L.dotR * (1 + a * 0.25), 0, Math.PI * 2); ctx.stroke();
    if (hit) {
      starPath(dx, L.dotsY, L.dotR * 0.56);
      ctx.fillStyle = '#fffaf3'; ctx.fill();
    }
  }
}

/* ---------------- vidare-knapp ---------------- */
function drawVidare(cx, cy, r, typ, tint) {
  const p = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.10, r * 1.02, r * 0.98, 'rgba(60,80,50,.16)');
  el(cx, cy, r * p, r * p, tint || COL.mint);
  el(cx, cy, r * p * 0.88, r * p * 0.88, 'rgba(255,255,255,.22)');
  if (typ === 'play') {
    tri([cx - r * 0.22, cy - r * 0.34], [cx - r * 0.22, cy + r * 0.34], [cx + r * 0.40, cy], '#fffaf3');
  } else {
    const r0 = r * 0.44, a0 = 0.95, a1 = Math.PI * 2 - 0.10;
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = r * 0.15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r0, a0, a1); ctx.stroke();
    const ex = cx + Math.cos(a1) * r0, ey = cy + Math.sin(a1) * r0;
    const tx2 = -Math.sin(a1), ty2 = Math.cos(a1);
    const nx = Math.cos(a1), ny = Math.sin(a1);
    const hs = r * 0.30;
    tri([ex + tx2 * hs * 1.05, ey + ty2 * hs * 1.05],
      [ex - nx * hs * 0.85, ey - ny * hs * 0.85],
      [ex + nx * hs * 0.85, ey + ny * hs * 0.85], '#fffaf3');
  }
  return { id: typ === 'play' ? 'start' : 'igen', x: cx, y: cy, r: r * p + 10 };
}

/* ---------------- skärmar ---------------- */
function drawIntro() {
  drawBg();
  const titleFs = clamp(Math.min(W * 0.070, H * 0.070), 22, 44);
  text('Ramsa i takt', W / 2, H * (L.portrait ? 0.085 : 0.095), titleFs, COL.ink, 'center');
  text('Klappa stavelserna med Kotten', W / 2, H * (L.portrait ? 0.085 : 0.095) + titleFs * 0.95,
    clamp(titleFs * 0.34, 12, 18), COL.dim, 'center');

  /* en liten förhandstitt: katt + två slag */
  const cw = L.portrait ? Math.min(W * 0.44, H * 0.20) : Math.min(W * 0.22, H * 0.30);
  const cyy = H * (L.portrait ? 0.34 : 0.40);
  rr(W / 2 - cw / 2, cyy - cw * 0.45, cw, cw * 0.90, cw * 0.08);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.35)'; ctx.stroke();
  drawPic('katt', W / 2, cyy - cw * 0.10, cw * 0.50);
  text('katt', W / 2, cyy + cw * 0.26, cw * 0.19, COL.ink, 'center');
  el(W / 2, cyy + cw * 0.52, cw * 0.065, cw * 0.065, COL.star);

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.075 : 0.082), 32, 62);
  const by = L.portrait ? H * 0.72 : H * 0.76;
  G.hits_ = [];
  G.hits_.push(drawVidare(W / 2, by, r, 'play', COL.mint));
  text('Tryck för att börja', W / 2, by + r + clamp(H * 0.028, 12, 22),
    clamp(Math.min(W, H) * 0.026, 11, 17), COL.dim, 'center');

  drawKotten(W * 0.155, H * 0.985, clamp(Math.min(W * 0.26, H * 0.26), 90, 210), true, 0);
}

function drawSpel() {
  drawBg(false);
  text('Ramsa i takt', Math.max(W * 0.045, 76), L.top, L.titleFs, COL.dim, 'left');
  drawMedaljer();
  drawKort();

  /* meddelandepill */
  const msg = G.phase === 'lyssna' ? 'Lyssna…' : (G.phase === 'klappa' ? 'Klappa!' : '');
  if (msg) {
    const fs = clamp(Math.min(W, H) * 0.037, 14, 26);
    const pw = mw(msg, fs) + fs * 1.7;
    const py = L.dotsY + Math.max(30, L.dotR * 2.3);
    rr(W / 2 - pw / 2, py - fs * 0.85, pw, fs * 1.7, fs * 0.85);
    ctx.fillStyle = G.phase === 'klappa' ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.72)';
    ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(95,85,70,.22)'; ctx.stroke();
    text(msg, W / 2, py + 1, fs, G.phase === 'klappa' ? COL.mintD : COL.dim, 'center');
  }

  drawDrum();
  drawKotten(L.kX, L.kFeet, L.kW, false, G.bob * 6);
}

function drawFest() {
  drawBg();
  text('Alla orden!', W / 2, H * 0.075, clamp(Math.min(W * 0.058, H * 0.055), 20, 36), COL.ink, 'center');

  const cols = L.portrait ? 3 : 6;
  const rows = Math.ceil(ORD.length / cols);
  const availW = W * 0.90, availH = H * 0.52;
  const cw = Math.min(availW / cols - 12, availH / rows - 12, 180);
  const chh = cw * 0.98;
  const gapX = 12, gapY = 12;
  const totalW = cols * cw + (cols - 1) * gapX;
  const totalH = rows * chh + (rows - 1) * gapY;
  const x0 = W / 2 - totalW / 2 + cw / 2;
  const y0 = Math.max(H * 0.14, H * 0.44 - totalH / 2 + chh / 2);

  G.hits_ = [];
  ORD.forEach((o, i) => {
    const c = i % cols, r2 = Math.floor(i / cols);
    const x = x0 + c * (cw + gapX), y = y0 + r2 * (chh + gapY);
    const bob = Math.sin(G.t * 2.2 + i) * 2;
    rr(x - cw / 2, y - chh / 2 + bob, cw, chh, cw * 0.10);
    ctx.fillStyle = COL.paper; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = G.free === i ? COL.mintD : 'rgba(150,113,70,.35)'; ctx.stroke();
    drawPic(o.bild, x, y - chh * 0.14 + bob, Math.min(cw * 0.46, chh * 0.50));
    text(o.ord, x, y + chh * 0.22 + bob, fitFont(o.ord, cw * 0.17, cw - 14, 10), COL.ink, 'center');
    /* antal slag som små prickar */
    const n = o.stav.length;
    const dr = cw * 0.045;
    const tw = (n - 1) * dr * 2.6;
    for (let k = 0; k < n; k++) {
      el(x - tw / 2 + k * dr * 2.6, y + chh * 0.40 + bob, dr, dr, COL.mintD);
    }
    G.hits_.push({ id: 'fest:' + i, x: x, y: y, w: cw * 1.04, h: chh * 1.04 });
  });

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.068 : 0.075), 28, 54);
  const by = H - r - 22;
  G.hits_.push(drawVidare(W * (L.portrait ? 0.5 : 0.86), by, r, 'igen', COL.coral));
  if (L.portrait) drawKotten(W * 0.17, H * 0.985, clamp(Math.min(W * 0.26, H * 0.24), 90, 210), true, 0);
  else drawKotten(W * 0.075, H * 0.985, L.kW * 0.85, true, 0);
}

/* ---------------- spel ---------------- */
function nastaOslag() {
  for (let i = 0; i < G.beats.length; i++) if (!G.fired[i]) return i;
  return -1;
}

function borjaOrd(omprov) {
  const o = ORD[G.wi];
  const n = o.stav.length;
  G.phase = 'lyssna';
  G.hits = new Array(n).fill(false);
  G.hitA = new Array(n).fill(0);
  G.fired = new Array(n).fill(false);
  G.omprov = omprov ? 1 : 0;
  G.pop = 0;
  G.t0 = now() + LEAD;
  G.beats = [];
  for (let i = 0; i < n; i++) G.beats.push(G.t0 + i * BEAT);
  speak(o.ord, true);
  if (!omprov && G.wi === 0) speak(ROST.lyssna);
}

function borjaKlappa() {
  const o = ORD[G.wi];
  const n = o.stav.length;
  G.phase = 'klappa';
  G.hits = new Array(n).fill(false);
  G.fired = new Array(n).fill(false);
  G.t0 = now() + LEAD;
  G.beats = [];
  for (let i = 0; i < n; i++) G.beats.push(G.t0 + i * BEAT);
  speak(G.omprov ? ROST.igen : ROST.klappa);
}

function avslutaOrd() {
  const o = ORD[G.wi];
  const n = o.stav.length;
  const antal = G.hits.filter(Boolean).length;
  if (G.omprov < 1) G.forsta += antal;
  if (antal === 0 && G.omprov < 1) {
    G.omprov = 1;
    report('hint');   // no beat hit: the word is clapped once more
    borjaKlappa();
    return;
  }
  G.phase = 'vila';
  if (antal > 0) G.klart[G.wi] = true;
  G.klara = G.klart.filter(Boolean).length;
  if (antal === n) {
    speak(ROST.perfekt);
    SND.win();
    konfetti(W / 2, L.dotsY, 22);
  } else {
    speak(ROST.bra);
    SND.pling();
    konfetti(W / 2, L.dotsY, 10);
  }
  G.until = now() + 1.5;
}

function nastaOrd() {
  G.wi++;
  if (G.wi >= ORD.length) {
    G.screen = 'fest';
    G.phase = 'vila';
    G.free = -9;
    const slag = ORD.reduce((n, o) => n + o.stav.length, 0);
    report('round_done', Math.round(100 * G.forsta / slag));
    speak(ROST.fest);
    SND.win();
    for (let i = 0; i < 40; i++) setTimeout(() => konfetti(W * Math.random(), H * 0.2 + Math.random() * H * 0.3, 1), i * 60);
    return;
  }
  borjaOrd(false);
}

function start() {
  G.screen = 'spel';
  G.wi = 0; G.klara = 0; G.klart = new Array(ORD.length).fill(false); G.conf = []; G.free = -9;
  G.forsta = 0;
  report('round_start');   // a round = the six words, up to the party
  borjaOrd(false);
}

function konfetti(x, y, n) {
  for (let i = 0; i < n; i++) {
    G.conf.push({
      x: x, y: y, vx: (Math.random() - 0.5) * 320, vy: -120 - Math.random() * 220,
      s: 5 + Math.random() * 7, a: Math.random() * 6.3, va: (Math.random() - 0.5) * 8,
      liv: 1.0 + Math.random() * 0.5,
      col: [COL.star, COL.mint, COL.coral, '#fffaf3', COL.sun][i % 5]
    });
  }
}

/* ---------------- slag och tryck ---------------- */
function slag(i) {
  G.fired[i] = true;
  G.mallet = 1;
  G.bob = 1;
  SND.tick();
}

function klapp() {
  if (G.screen !== 'spel') return;
  if (G.phase === 'lyssna') { G.mallet = 1; SND.extra(); return; }
  if (G.phase !== 'klappa') { G.mallet = 1; SND.stopp(); return; }
  const t = now();
  let best = -1, bd = 1e9;
  for (let i = 0; i < G.beats.length; i++) {
    if (G.hits[i]) continue;
    const d = Math.abs(t - G.beats[i]);
    if (d < bd) { bd = d; best = i; }
  }
  G.mallet = 1;
  if (best >= 0 && bd <= TOL) {
    G.hits[best] = true;
    G.hitA[best] = 1;
    G.drum = 1;
    SND.hit();
    konfetti(W / 2 + (best - (G.beats.length - 1) / 2) * L.dotGap, L.dotsY, 6);
  } else {
    SND.extra();
  }
}

/* ---------------- uppdatering ---------------- */
function update(dt) {
  G.t = now();
  if (G.pop > -8) G.pop += dt;
  G.mallet = Math.max(0, G.mallet - dt * 5.5);
  G.drum = Math.max(0, G.drum - dt * 3.2);
  G.bob = Math.max(0, G.bob - dt * 4.5);
  for (let i = 0; i < G.hitA.length; i++) G.hitA[i] = Math.max(0, (G.hitA[i] || 0) - dt * 3);

  if (G.screen === 'spel' && G.phase !== 'vila') {
    for (let i = 0; i < G.beats.length; i++) {
      if (!G.fired[i] && G.t >= G.beats[i]) slag(i);
    }
    const sista = G.beats.length ? G.beats[G.beats.length - 1] : 0;
    if (G.phase === 'lyssna' && G.t > sista + 0.55) borjaKlappa();
    else if (G.phase === 'klappa' && G.t > sista + 1.0) avslutaOrd();
  }
  if (G.screen === 'spel' && G.phase === 'vila' && G.until && G.t > G.until) {
    G.until = 0;
    nastaOrd();
  }

  for (const c of G.conf) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; c.a += c.va * dt; c.liv -= dt;
  }
  G.conf = G.conf.filter(c => c.liv > 0 && c.y < H + 40);
}

/* ---------------- pek ---------------- */
function hitAt(x, y) {
  const list = G.screen === 'spel' ? [] : G.hits_;
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    if (h.r != null) {
      if ((x - h.x) ** 2 + (y - h.y) ** 2 <= h.r * h.r) return h;
    } else if (Math.abs(x - h.x) <= h.w / 2 && Math.abs(y - h.y) <= h.h / 2) return h;
  }
  return null;
}

function onDown(x, y) {
  audio();
  if (G.screen === 'spel') {
    if (G.phase === 'vila') { if (G.until) { G.until = G.t - 0.01; } return; }
    klapp();
    return;
  }
  const h = hitAt(x, y);
  if (!h) return;
  const id = String(h.id);
  if (id === 'start' || id === 'igen') { SND.tryck(); start(); return; }
  if (id.indexOf('fest:') === 0) {
    const o = ORD[+id.split(':')[1]];
    if (o) { SND.tryck(); G.free = +id.split(':')[1]; speak(o.ord, true); }
  }
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointerup', (e) => { e.preventDefault(); });
cv.addEventListener('pointercancel', (e) => {});
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  try {
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    update(dt);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawFest();

    for (const c of G.conf) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.fillStyle = c.col;
      ctx.globalAlpha = Math.min(1, c.liv);
      ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.6);
      ctx.restore();
    }
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
T0 = performance.now();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__rt = {
  state() {
    const o = ORD[Math.min(G.wi, ORD.length - 1)];
    const nb = nastaOslag();
    return {
      screen: G.screen, wi: G.wi, ord: o.ord, stav: o.stav.length,
      phase: G.phase, hits: G.hits.map(Boolean), klara: G.klara, klart: G.klart.slice(),
      beats: G.beats.map(b => +(b).toFixed(2)), nasta: nb,
      nastaOm: nb >= 0 ? +(G.beats[nb] - now()).toFixed(3) : null,
      omprov: G.omprov, t: +G.t.toFixed(2), errs: window.__errs.slice(), size: [W, H]
    };
  },
  start() { start(); return this.state(); },
  klapp() { klapp(); return this.state(); },
  hit(i) { G.hits[i] = true; G.hitA[i] = 1; return this.state(); },
  nollstall() { G.hits = G.hits.map(() => false); return this.state(); },
  finish() { G.fired = G.fired.map(() => true); G.beats = G.beats.map(() => G.t + 0.01); return this.state(); },
  skip() { if (G.phase === 'vila') { G.until = G.t - 0.01; } else { avslutaOrd(); } return this.state(); },
  fest() { G.screen = 'fest'; G.klart = new Array(ORD.length).fill(true); G.klara = ORD.length; return this.state(); },
  drawAll() { const e = []; ORD.forEach(o => drawPic(o.bild, 100, 100, 80)); return window.__errs.slice(); },
  layout() { return JSON.parse(JSON.stringify(L)); }
};