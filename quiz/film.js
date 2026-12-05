// QUIZ · Rhythm Game Show · 1080×1920 · 24 fps · 120 BPM (beat .5 s, bar 2 s). Canvas 2D, flat vector, ink outlines, hard offset shadows.
const W = 1080, H = 1920, DUR = 66, BEAT = .5;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ei = k => Math.pow(clamp(k), 3);
const backE = (k, s = 1.9) => { k = clamp(k) - 1; return 1 + k * k * ((s + 1) * k + s); };
const wob = (t, t0, w = 30, d = 9) => { const x = t - t0; return x <= 0 ? 0 : Math.exp(-d * x) * Math.sin(w * x); };
const INK = '#1B1420', CREAM = '#FFF4DC', WHITE = '#FFFFFF';
const HUE = { yellow: ['#FFD23F', '#FFE27A'], sky: ['#3FB8FF', '#7DD0FF'], tangerine: ['#FF9F45', '#FFB870'], pink: ['#FF6FAE', '#FF9CC8'], navy: ['#24305E', '#34437E'], green: ['#3DDC84', '#7BEAAE'], red: ['#FF5A5A'], lime: ['#B8F04A'] };
const LETTERS = ['A', 'B', 'C', 'D'], LCOL = ['#FF5A5A', '#3FB8FF', '#FFD23F', '#3DDC84'];

// —— the show ——
const ROUNDS = [
  { set: 'sky', card: 0, q: 4.0, opts: 5.0, cd: 8.5, rev: 11.5, end: 22.0, n: 1,
    question: 'Wie schwer ist eine ganz normale Schäfchenwolke?', answers: ['5 Kilogramm', '5 Tonnen', '500 Tonnen', '50.000 Tonnen'], right: 2, prop: 'cloud' },
  { set: 'tangerine', q: 23.0, opts: 24.0, cd: 30.0, rev: 33.0, end: 43.0, n: 2,
    question: 'Ein Blatt Papier 42-mal falten (theoretisch). Wie dick wird es?', answers: ['1 Meter', 'So hoch wie der Eiffelturm', 'Bis zum Mond', 'Bis zur Sonne'], right: 2, prop: 'paper' },
  { set: 'pink', q: 44.0, opts: 45.0, cd: 49.0, rev: 52.0, end: 61.5, n: 3,
    question: 'Mehr Bakterien oder mehr eigene Zellen in deinem Körper?', answers: ['10-mal mehr Bakterien', 'Etwa gleich viele', '100-mal mehr Bakterien', 'Halb so viele Bakterien'], right: 1, prop: 'cells' },
];
ROUNDS.forEach(r => { r.card = r.q - 1.0; });
const VO = [{ id: 'v1', t: .4 }, { id: 'v2', t: 4.0 }, { id: 'v3', t: 12.0 }, { id: 'v4', t: 23.0 }, { id: 'v5', t: 33.5 }, { id: 'v6', t: 44.0 }, { id: 'v7', t: 52.5 }, { id: 'v8', t: 62.0 }];
const CUES = [
  [.4, 2.9, 'Drei Fragen. Schaffst du alle?'],
  [12.0, 14.7, 'Rund 500 Tonnen!'], [14.7, 17.4, 'So viel wie 100 Elefanten.'], [17.4, 21.6, 'Das Wasser ist in winzige Tröpfchen verteilt.'],
  [33.5, 35.8, 'Bis zum Mond!'], [35.8, 38.6, 'Jede Faltung verdoppelt die Dicke.'], [38.6, 42.6, 'Nach 42 Mal: über 400.000 km.'],
  [52.5, 55.0, 'Ungefähr gleich viele!'], [55.0, 58.0, '„10-mal mehr“ ist ein alter Irrtum.'], [58.0, 61.2, 'Forscher haben neu gezählt.'],
  [62.0, 65.4, 'Wie viele hattest du richtig?'],
];

// —— canvas helpers ——
const out = document.getElementById('c'), g = out.getContext('2d');
const F = (px, w = 700) => `${w} ${px}px Fredoka`;
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function shadowed(draw, dx = 12, dy = 12) { g.save(); g.translate(dx, dy); draw(INK, true); g.restore(); draw(null, false); }
function telop(str, x, y, size, fill = WHITE, align = 'center', strokeK = .16) {
  g.save(); g.font = F(size); g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * strokeK * 2; g.strokeStyle = INK; g.strokeText(str, x, y); g.fillStyle = fill; g.fillText(str, x, y); g.restore();
}
function wrap(str, size, maxW) { g.font = F(size, 600); const words = str.split(' '), lines = []; let cur = ''; for (const w of words) { const tr = cur ? cur + ' ' + w : w; if (g.measureText(tr).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; } if (cur) lines.push(cur); return lines; }
// sets: one saturated hue with a rotating sunburst, scrolling stripes or dots
function set(name, t, kind) {
  const [a, b] = HUE[name]; g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b;
  if (kind === 'burst') { g.save(); g.translate(W / 2, 760); g.rotate(t * .15); for (let k = 0; k < 18; k++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 2000, k * Math.PI / 9, k * Math.PI / 9 + Math.PI / 18); g.closePath(); g.fill(); } g.restore(); }
  else if (kind === 'stripes') { g.save(); g.translate((t * 40) % 160, 0); for (let x = -2400; x < W + 400; x += 160) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 80, 0); g.lineTo(x + 80 + 900, H); g.lineTo(x + 900, H); g.closePath(); g.fill(); } g.restore(); }
  else { for (let y = 0; y < H + 120; y += 120) for (let x = (y / 120 % 2) * 60; x < W + 120; x += 120) { g.beginPath(); g.arc(x, y + (t * 30) % 120, 22, 0, 7); g.fill(); } }
}
// the host: a toy bean with mitten hands; pose: idle hop, think (hand to chin), shout (arms up)
function host(x, y, s, t, pose = 'idle', col = '#B8F04A') {
  const hop = pose === 'idle' ? Math.abs(Math.sin(t * Math.PI / BEAT)) * 18 : pose === 'shout' ? 10 : 4 * Math.abs(Math.sin(t * Math.PI));
  const sq = 1 + .05 * Math.sin(t * Math.PI * 2 / BEAT);
  g.save(); g.translate(x, y - hop); g.scale(s * sq, s / sq);
  const arm = (side, up) => { g.save(); g.lineCap = 'round'; g.lineWidth = 34; g.strokeStyle = INK; const ex = side * (up ? 120 : 95), ey = up ? -170 : -10;
    g.beginPath(); g.moveTo(side * 70, -60); g.quadraticCurveTo(side * 115, up ? -110 : -40, ex, ey); g.stroke(); g.lineWidth = 22; g.strokeStyle = col; g.stroke();
    g.fillStyle = WHITE; g.beginPath(); g.arc(ex, ey, 24, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.restore(); };
  if (pose !== 'think') arm(-1, pose === 'shout'); arm(1, pose === 'shout');
  // body
  g.fillStyle = INK; rr(-88 + 10, -190 + 10, 176, 250, 88); g.fill();
  g.fillStyle = col; rr(-88, -190, 176, 250, 88); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.fillStyle = CREAM; g.beginPath(); g.ellipse(0, 0, 52, 44, 0, 0, 7); g.fill(); g.lineWidth = 6; g.stroke();   // belly patch
  // eyes and mouth
  for (const ex of [-30, 30]) { g.fillStyle = INK; g.beginPath(); g.ellipse(ex, -110, 13, 19, 0, 0, 7); g.fill(); g.fillStyle = WHITE; g.beginPath(); g.arc(ex - 4, -117, 5, 0, 7); g.fill(); }
  g.fillStyle = INK; if (pose === 'shout') { g.beginPath(); g.ellipse(0, -66, 24, 20, 0, 0, 7); g.fill(); g.fillStyle = '#FF6F91'; g.beginPath(); g.ellipse(0, -60, 12, 8, 0, 0, 7); g.fill(); }
  else { g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.arc(0, -78, 20, .2, Math.PI - .2); g.stroke(); }
  // a little quiz cap
  g.fillStyle = INK; g.beginPath(); g.moveTo(-40 + 8, -182 + 8); g.lineTo(8, -265 + 8); g.lineTo(48, -182 + 8); g.fill();
  g.fillStyle = '#FF5A5A'; g.beginPath(); g.moveTo(-40, -182); g.lineTo(0, -265); g.lineTo(40, -182); g.closePath(); g.fill(); g.lineWidth = 7; g.stroke();
  g.fillStyle = '#FFD23F'; g.beginPath(); g.arc(0, -268, 14, 0, 7); g.fill(); g.stroke();
  if (pose === 'think') { g.save(); g.lineCap = 'round'; g.lineWidth = 34; g.strokeStyle = INK; g.beginPath(); g.moveTo(-70, -60); g.quadraticCurveTo(-90, -20, -40, -45); g.stroke(); g.lineWidth = 22; g.strokeStyle = col; g.stroke(); g.fillStyle = WHITE; g.beginPath(); g.arc(-40, -50, 24, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.restore(); }
  g.restore();
}
function card(r, t) {   // the round card: drops on the bar line, holds, flies off
  const k = backE(seg(t, r.card, r.card + .35)), o = ei(seg(t, r.q - .25, r.q));
  if (k <= 0 || o >= 1) return; const y = lerp(-400, 760, k) - o * 1600;
  g.save(); g.translate(W / 2, y); g.rotate(-.04 + .04 * wob(t, r.card + .35, 18, 6));
  g.fillStyle = INK; rr(-380 + 14, -170 + 14, 760, 340, 40); g.fill(); g.fillStyle = CREAM; rr(-380, -170, 760, 340, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  telop(`RUNDE ${r.n}`, 0, -40, 130, HUE[r.set][0]); telop(`von 3`, 0, 90, 56, WHITE); g.restore();
}
function questionPlate(r, t) {
  const k = backE(seg(t, r.q, r.q + .3)); if (k <= 0) return;
  const lines = wrap(r.question, 56, 840), h = 90 + lines.length * 70, y = 250;
  g.save(); g.translate(W / 2, y + h / 2); g.scale(k, k); g.translate(-W / 2, -(y + h / 2));
  g.fillStyle = INK; rr(70 + 12, y + 12, W - 140, h, 34); g.fill(); g.fillStyle = CREAM; rr(70, y, W - 140, h, 34); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.font = F(56, 600); g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, W / 2, y + 45 + 35 + i * 70));
  g.restore();
  // round banner sticker, top-left
  g.save(); g.translate(150, 150); g.rotate(-.08); g.fillStyle = INK; rr(-110 + 8, -40 + 8, 220, 80, 20); g.fill(); g.fillStyle = '#FFD23F'; rr(-110, -40, 220, 80, 20); g.fill(); g.lineWidth = 7; g.stroke(); telop(`${r.n}/3`, 0, 2, 48, WHITE); g.restore();
}
function answers(r, t) {
  const y0 = 1010, hB = 128, gap = 26, rev = t >= r.rev;
  r.answers.forEach((txt, i) => {
    const td = r.opts + i * BEAT, k = seg(t, td - .3, td); if (k <= 0) return;
    const y = lerp(-200, y0 + i * (hB + gap), ei(k)) + 10 * wob(t, td, 30, 9);
    const right = i === r.right, dim = rev && !right, pulse = rev && right ? 1 + .05 * Math.max(0, Math.sin((t - r.rev) * Math.PI * 4)) * Math.exp(-(t - r.rev) * 1.2) + .02 : 1;
    g.save(); g.translate(W / 2, y + hB / 2); g.scale(pulse, pulse); g.translate(-W / 2, -(y + hB / 2));
    g.globalAlpha = dim ? .45 : 1;
    g.fillStyle = INK; rr(90 + 12, y + 12, W - 180, hB, 64); g.fill();
    g.fillStyle = rev && right ? '#3DDC84' : WHITE; rr(90, y, W - 180, hB, 64); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    g.fillStyle = LCOL[i]; g.beginPath(); g.arc(90 + 70, y + hB / 2, 46, 0, 7); g.fill(); g.lineWidth = 8; g.stroke();
    telop(LETTERS[i], 160, y + hB / 2 + 2, 60, WHITE);
    g.fillStyle = INK; g.font = F(txt.length > 18 ? 46 : 54, 600); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, 240, y + hB / 2 + 2);
    g.restore();
  });
}
function countdown(r, t) {
  if (t < r.cd || t >= r.rev) return;
  const n = 3 - Math.floor(t - r.cd), ph = (t - r.cd) % 1, k = backE(seg(ph, 0, .25));
  g.save(); g.translate(W - 170, 780); g.scale(k * (1 + .08 * wob(t, r.cd + 3 - n, 30, 8)), k);
  g.fillStyle = INK; g.beginPath(); g.arc(10, 10, 110, 0, 7); g.fill(); g.fillStyle = '#FF5A5A'; g.beginPath(); g.arc(0, 0, 110, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  // the remaining time as a white arc
  g.lineWidth = 16; g.strokeStyle = WHITE; g.beginPath(); g.arc(0, 0, 84, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - (t - r.cd) / 3)); g.stroke();
  telop(String(n), 0, 6, 120, WHITE); g.restore();
  // banner: comment your answer
  const bk = backE(seg(t, r.cd, r.cd + .3)); g.save(); g.translate(W / 2 - 120, 900); g.scale(bk, bk); g.rotate(-.03);
  g.fillStyle = INK; rr(-330 + 9, -44 + 9, 660, 88, 26); g.fill(); g.fillStyle = '#FFD23F'; rr(-330, -44, 660, 88, 26); g.fill(); g.lineWidth = 7; g.stroke();
  telop('Antwort in die Kommentare!', 0, 2, 44, WHITE); g.restore();
}
function reveal(r, t) {
  if (t < r.rev) return;
  // the judgement stamp: the right letter, big, then it settles into the corner
  const k = backE(seg(t, r.rev, r.rev + .25)), settle = seg(t, r.rev + 1.2, r.rev + 1.7);
  const x = lerp(W / 2, W - 125, ei(settle)), y = lerp(760, 690, ei(settle)), s = lerp(1.6, .68, ei(settle)) * k;
  g.save(); g.translate(x, y); g.rotate(-.12 + .1 * wob(t, r.rev + .25)); g.scale(s, s);
  // burst
  g.fillStyle = '#FFD23F'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr2 = i % 2 ? 90 : 150; g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } g.closePath(); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  telop(LETTERS[r.right] + '!', 0, 8, 130, LCOL[r.right]); g.restore();
  // the fact graphic, between the plate and the buttons
  const fk = backE(seg(t, r.rev + 1.0, r.rev + 1.4)); if (fk <= 0) return;
  g.save(); g.translate(450, 770); g.scale(fk * .92, fk * .92);
  if (r.prop === 'cloud') {   // cloud = 100 elephants
    cloud(-140, 0, .9); telop('=', 20, 0, 90, WHITE);
    for (let i = 0; i < 10; i++) elephant(120 + (i % 5) * 62, -45 + Math.floor(i / 5) * 80, .55);
    telop('× 10', 250, 125, 60, WHITE);
  } else if (r.prop === 'paper') {   // Earth → Moon, a dotted line, the stack of paper reaching
    const ex = -250, mx = 330; g.fillStyle = '#3FB8FF'; g.beginPath(); g.arc(ex, 0, 70, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#3DDC84'; g.beginPath(); g.ellipse(ex - 15, -15, 30, 22, .4, 0, 7); g.fill();
    g.fillStyle = CREAM; g.beginPath(); g.arc(mx, 0, 34, 0, 7); g.fill(); g.stroke();
    const prog = clamp((t - r.rev - 1.2) / 2.5); g.lineWidth = 14; g.strokeStyle = WHITE; g.setLineDash([2, 22]); g.lineCap = 'round'; g.beginPath(); g.moveTo(ex + 75, 0); g.lineTo(lerp(ex + 75, mx + 40, prog), 0); g.stroke(); g.setLineDash([]);
    telop(`${Math.round(prog * 439805).toLocaleString('de-DE')} km`, 40, -90, 60, WHITE); telop('Mond: 384.400 km', 40, 90, 40, CREAM);
  } else {   // bacteria vs own cells: two bars, 38 vs 30 trillion (Sender et al. 2016)
    const bars = [['Bakterien', 38, '#FF6FAE'], ['Körperzellen', 30, '#3DDC84']];
    bars.forEach(([name, v, c], i) => { const w = v * 14 * clamp((t - r.rev - 1.1) / .8), y = -60 + i * 110;
      g.fillStyle = INK; rr(-280 + 8, y + 8, w, 70, 20); g.fill(); g.fillStyle = c; rr(-280, y, w, 70, 20); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      g.font = F(36, 700); g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; if (w > 160) g.fillText(name, -260, y + 37); telop(`${v} Bio.`, -280 + w + 80, y + 36, 40, WHITE); });
  }
  g.restore();
}
function cloud(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); const blobs = [[-70, 20, 60], [0, -10, 80], [80, 20, 60], [30, 40, 60], [-30, 45, 55]];
  g.fillStyle = INK; for (const [bx, by, br] of blobs) { g.beginPath(); g.arc(bx + 8, by + 8, br + 4, 0, 7); g.fill(); }
  g.fillStyle = WHITE; for (const [bx, by, br] of blobs) { g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); } g.restore(); }
function elephant(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#9AA7C7'; g.strokeStyle = INK; g.lineWidth = 9;
  rr(-50, -30, 100, 60, 30); g.fill(); g.stroke(); g.beginPath(); g.arc(-55, -25, 30, 0, 7); g.fill(); g.stroke(); g.lineCap = 'round'; g.lineWidth = 14; g.beginPath(); g.moveTo(-80, -15); g.quadraticCurveTo(-95, 20, -80, 35); g.stroke();
  for (const lx of [-30, 30]) { g.fillStyle = '#9AA7C7'; rr(lx - 12, 20, 24, 30, 8); g.fill(); g.lineWidth = 7; g.stroke(); } g.restore(); }
function subtitle(t) {
  const c = CUES.find(c => t >= c[0] && t < c[1]); if (!c) return;
  const k = backE(seg(t, c[0], c[0] + .2)); let size = 54; g.font = F(size); while (g.measureText(c[2]).width > 900) { size -= 2; g.font = F(size); }
  g.save(); g.translate(W / 2, 1745); g.scale(k, k); telop(c[2], 0, 0, size, '#FFE27A'); g.restore();
}

function frame(t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  // camera punch on every downbeat of a hit
  const hits = [...ROUNDS.flatMap(r => [r.card, r.q, r.rev, r.cd, r.cd + 1, r.cd + 2]), 0, 61.5];
  let pz = 0; for (const h of hits) if (t >= h && t - h < .2) pz = Math.max(pz, .035 * (1 - (t - h) / .2));
  g.translate(W / 2, H / 2); g.scale(1 + pz, 1 + pz); g.translate(-W / 2, -H / 2);
  const r = ROUNDS.find(r => t >= r.card && t < r.end);
  if (t < ROUNDS[0].card) {   // intro: title pops on the yellow sunburst
    set('yellow', t, 'burst'); host(W / 2, 1450, 1.6, t, t > 1.0 ? 'shout' : 'idle', '#B8F04A');
    const k = backE(seg(t, .1, .45)); g.save(); g.translate(W / 2, 520); g.scale(k, k); g.rotate(-.05);
    telop('QUIZ', 0, -80, 220, '#FF5A5A'); telop('3 FRAGEN', 0, 110, 110, WHITE); g.restore();
  } else if (r) {
    set(r.set, t, r.n === 1 ? 'burst' : r.n === 2 ? 'stripes' : 'dots');
    // floor band
    g.fillStyle = INK; g.fillRect(0, 1640, W, 8); g.fillStyle = 'rgba(27,20,32,.25)'; g.fillRect(0, 1648, W, H - 1648);
    const pose = t >= r.rev && t < r.rev + 1.2 ? 'shout' : t >= r.cd && t < r.rev ? 'think' : 'idle';
    if (t >= r.q) { const gone = r.rev ? ei(seg(t, r.rev + .85, r.rev + 1.15)) : 0; if (gone < 1) host(170 - 420 * gone, 860 - 120 * Math.sin(Math.PI * Math.min(gone * 1.4, 1)), .9, t, pose); }
    card(r, t); if (t >= r.q) { questionPlate(r, t); answers(r, t); countdown(r, t); reveal(r, t); }
  } else {   // outro: scoreboard 0 1 2 3 on navy with a gold burst
    set('navy', t, 'burst');
    const k = backE(seg(t, 61.6, 62.0)); g.save(); g.translate(W / 2, 520); g.scale(k, k); telop('DEIN SCORE?', 0, 0, 120, '#FFD23F'); g.restore();
    [0, 1, 2, 3].forEach((n, i) => { const kk = backE(seg(t, 62.0 + i * BEAT, 62.3 + i * BEAT)); if (kk <= 0) return; const x = 210 + i * 220;
      g.save(); g.translate(x, 860); g.scale(kk, kk); g.fillStyle = INK; g.beginPath(); g.arc(8, 8, 88, 0, 7); g.fill(); g.fillStyle = LCOL[i]; g.beginPath(); g.arc(0, 0, 88, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); telop(String(n), 0, 6, 110, WHITE); g.restore(); });
    host(W / 2, 1530, 1.4, t, 'shout', '#B8F04A');
    const fk = backE(seg(t, 64.0, 64.3)); g.save(); g.translate(W / 2, 1090); g.scale(fk, fk); g.rotate(-.04); telop('Folge für Runde 2!', 0, 0, 80, WHITE); g.restore();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  subtitle(t);
  if (r && t >= r.end - .1 && t < r.end) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(0, 0, W, H); }   // white flash on the cut
  if (t > DUR - .5) { g.fillStyle = `rgba(0,0,0,${seg(t, DUR - .5, DUR)})`; g.fillRect(0, 0, W, H); }
}
window.render = frame;
window.DUR = DUR;
window.EV = [
  { t: .1, type: 'stamp' }, { t: 1.0, type: 'shout' },
  ...ROUNDS.flatMap(r => [
    { t: r.card, type: 'whoosh' }, { t: r.card + .35, type: 'stamp' }, { t: r.q, type: 'pop' },
    ...[0, 1, 2, 3].map(i => ({ t: r.opts + i * BEAT, type: 'drop', i })),
    ...[0, 1, 2].map(i => ({ t: r.cd + i, type: 'tick', i })), { t: r.cd + 2.5, type: 'roll' },
    { t: r.rev, type: 'ding' }, { t: r.rev + 1.0, type: 'pop' },
  ]),
  ...[0, 1, 2, 3].map(i => ({ t: 62.0 + i * BEAT, type: 'drop', i })), { t: 64.0, type: 'stamp' },
  ...VO.map(v => ({ t: v.t, type: 'vo', id: v.id })),
];
window.SUBS = CUES.map(c => ({ t0: c[0], t1: c[1], text: c[2] }));
window.ROUNDS = ROUNDS;
Promise.all([document.fonts.load('700 60px Fredoka'), document.fonts.load('600 56px Fredoka')]).then(() => { frame(0); window.READY = true; });
