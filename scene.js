// La fête sur le toit : tout est dessiné sur un canvas à partir de l'état `Scene.state`.
const Scene = (() => {
  const cv = document.getElementById('scene'), c = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // windows, lights, crowd : 0 à 1. remain : minutes avant minuit. tick : fraction de la seconde du compte à rebours.
  // midnight, beat : secondes depuis minuit / depuis le début de la danse.
  const state = { windows: 1, lights: 1, crowd: 1, remain: 0, tick: null, midnight: null, beat: null, party: false, shoot: null, year: 2027, side: false, cam: { x: 0, y: 0, z: 1, r: 0 },
    // Finition cinéma. whip : flou de filé (-1 à 1). leak : passage d'une fuite de lumière. black, white : fondus. film : intensité de l'étalonnage.
    whip: 0, leak: null, black: 0, white: 0, film: .5 };
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v);
  const back = v => { v = clamp(v) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const TAU = Math.PI * 2, FIRE = ['#ffc13d', '#ff6a3d', '#39c6b0', '#fff3df'];
  const stars = Array.from({ length: 120 }, () => [rnd(), rnd() * .7, .5 + rnd() * 1.1, rnd() * 9]);
  const city = (n, lo, hi) => Array.from({ length: n }, (_, i) => {
    const w = 1.5 / n * (.8 + rnd() * .5), cols = 3 + (rnd() * 3 | 0), rows = 7 + (rnd() * 6 | 0);
    return { x: -.25 + i * 1.5 / n, w, h: lo + rnd() * (hi - lo), top: rnd() * 4 | 0, cols, rows, win: Array.from({ length: cols * rows }, () => rnd() < .3 ? 9 : rnd() * .95), ph: rnd() * 9 };
  });
  const far = city(17, .2, .44), near = city(11, .1, .27);
  const confetti = Array.from({ length: 150 }, () => [rnd(), rnd(), 4 + rnd() * 5, rnd() * TAU, rnd() * 4 | 0, .6 + rnd() * .8]);
  const lanterns = Array.from({ length: 14 }, () => [rnd(), rnd(), .5 + rnd() * .8, rnd() * 9]);
  const PEOPLE = [['#e8452c', '#ffc13d', '#6b3f2a', 0], ['#14a08c', '#fff3df', '#8d5a3b', 1], ['#ffc13d', '#14665c', '#4a2a1c', 2], ['#f3e3c8', '#e8452c', '#c98f66', 1], ['#c2345f', '#ffc13d', '#5a3826', 0], ['#3a78c9', '#fff3df', '#7a4a30', 2], ['#ff8a3d', '#2b0f1a', '#e2b48c', 0]];
  // Qualité de 2 à 0 : baisse d'elle-même si l'appareil ne suit pas.
  let quality = 2, slow = 0, prev = 0, W, H, bursts = [], nextBurst = 0, digits = { key: '', pts: [] };
  function resize() {
    const d = Math.min(devicePixelRatio || 1, [.75, 1, 2][quality]);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    if (calm && state.ready) { draw(0); finish(0); }
  }
  const halos = {};
  const glow = (x, y, r, col, a) => {
    if (!halos[col]) {
      const k = halos[col] = document.createElement('canvas'); k.width = k.height = 128;
      const q = k.getContext('2d'), g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, col); g.addColorStop(1, col + '00'); q.fillStyle = g; q.fillRect(0, 0, 128, 128);
    }
    c.globalAlpha = clamp(a); c.drawImage(halos[col], x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
  };

  // Reflet anamorphique : une traînée horizontale bleutée, signature des optiques de cinéma.
  const flare = (x, y, w, a) => {
    if (a < .02) return; glow(x, y, 4, '#8fe3ff', 0);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(a); c.drawImage(halos['#8fe3ff'], x - w, y - w * .013, w * 2, w * .026); c.globalAlpha = clamp(a * .5); c.drawImage(halos['#8fe3ff'], x - w * .5, y - w * .035, w, w * .07); c.restore();
  };
  // Un plan du décor : plus la profondeur est grande, plus il suit la caméra (parallaxe).
  function layer(depth, fn) {
    const k = state.cam, z = 1 + (k.z - 1) * depth, x = (k.x + ptr.sx * .035) * W * depth, y = (k.y + ptr.sy * .02) * H * depth;
    c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.rotate((k.r || 0) * depth); c.translate(-W / 2 - x, -H / 2 - y); fn(); c.restore();
  }

  function skyline(list, base, col, win, t, hop) {
    list.forEach((b, n) => {
      const x = b.x * W * 1.02, w = Math.max(b.w * W, 46) , h = b.h * H, k = 1 + hop * (n % 2 ? .035 : .015), y = H * base - h * k;
      c.fillStyle = col; c.fillRect(x, y, w, H * 1.8 - y);
      if (b.top === 1) { c.fillRect(x + w * .2, y - h * .08, w * .6, h * .1); c.fillRect(x + w * .48, y - h * .24, Math.max(2, w * .03), h * .2); glow(x + w * .5, y - h * .24, 12, '#ff5a3d', .5 + .5 * Math.sin(t * 2.5 + b.ph)); }
      if (b.top === 2) { c.beginPath(); c.moveTo(x, y + 1); c.lineTo(x + w * .5, y - h * .13); c.lineTo(x + w, y + 1); c.fill(); }
      if (b.top === 3) { c.beginPath(); c.arc(x + w * .5, y + 1, w * .3, Math.PI, 0); c.fill(); }
      const cw = w / (b.cols + .6), rh = H * .034;
      b.win.forEach((at, i) => {
        const a = clamp((state.windows - at) * 9), wy = y + rh * (.6 + (i / b.cols | 0)); if (!a || wy > H * .84) return;
        c.globalAlpha = a * (.75 + .25 * Math.sin(t * .7 + i * 3 + b.ph)); c.fillStyle = win[i % win.length]; c.fillRect(x + cw * (.5 + i % b.cols), wy, cw * .55, rh * .5);
      });
      c.globalAlpha = 1;
    });
  }
  function clock(x, t) {
    const r = Math.min(W * .12, H * .085), y = H * .42, w = r * 2.5;
    c.fillStyle = '#3a1220'; c.fillRect(x - w / 2, y - r * 1.35, w, H * 1.5);
    c.beginPath(); c.moveTo(x - w * .58, y - r * 1.3); c.lineTo(x, y - r * 3); c.lineTo(x + w * .58, y - r * 1.3); c.fill(); c.fillRect(x - 1.5, y - r * 3.6, 3, r * .8);
    c.fillStyle = '#541b2a'; c.fillRect(x - w * .58, y - r * 1.4, w * 1.16, r * .16); c.fillRect(x - w * .54, y + r * 1.25, w * 1.08, r * .14);
    for (let i = 0; i < 3; i++) { c.fillStyle = '#ffc13d'; c.globalAlpha = .75 * state.windows; c.fillRect(x - r * .75 + i * r * .6, y + r * 1.8, r * .3, r * .9); } c.globalAlpha = 1;
    glow(x, y, r * 2.3, '#ffc13d', .45 + (state.tick === null ? 0 : (1 - state.tick) * .5));
    flare(x, y, r * 7, (state.tick === null ? .28 : .3 + (1 - state.tick) * .6) * state.film);
    c.fillStyle = '#ffc13d'; c.beginPath(); c.arc(x, y, r * 1.1, 0, TAU); c.fill(); c.fillStyle = '#fff3df'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = c.fillStyle = '#2b0f1a'; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12, l = i % 3 ? .88 : .78; c.lineWidth = r * (i % 3 ? .03 : .07); c.beginPath(); c.moveTo(x + Math.sin(a) * r * l, y - Math.cos(a) * r * l); c.lineTo(x + Math.sin(a) * r * .94, y - Math.cos(a) * r * .94); c.stroke(); }
    const hand = (a, l, lw, col) => { c.strokeStyle = col; c.lineWidth = r * lw; c.beginPath(); c.moveTo(x - Math.sin(a) * r * .12, y + Math.cos(a) * r * .12); c.lineTo(x + Math.sin(a) * r * l, y - Math.cos(a) * r * l); c.stroke(); };
    const m = state.remain; hand(-m / 60 * TAU / 12, .5, .1, '#2b0f1a'); hand(-m / 60 * TAU, .78, .065, '#2b0f1a');
    const sec = Math.ceil(m / .2 * 11.4 - .001); if (!calm && m > 0) hand(state.tick === null ? t * TAU / 6 : -sec / 60 * TAU, .84, .03, '#e8452c');
    c.beginPath(); c.arc(x, y, r * .07, 0, TAU); c.fill();
  }
  // Membre articulé : deux segments (épaule/coude ou hanche/genou), angles depuis la verticale basse.
  function limb(x, y, a, b, l1, l2) {
    const kx = x + Math.sin(a) * l1, ky = y + Math.cos(a) * l1, ex = kx + Math.sin(a + b) * l2, ey = ky + Math.cos(a + b) * l2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.lineTo(ex, ey); c.stroke(); return [ex, ey];
  }

  // Une personne articulée, trois façons de danser.
  function person(x, y, s, t, i, dir, walk) {
    const [top, legs, skin, move] = PEOPLE[i % PEOPLE.length], dance = state.beat !== null, count = state.tick !== null;
    const ph = dance ? state.beat * TAU / 1.15 + i * .5 : t * 8 + i, sw = Math.sin(ph), hitUp = count ? Math.sin(Math.min(1, state.tick * 2.2) * Math.PI) : 0;
    const jump = s * (dance ? (move === 0 ? Math.abs(sw) * .14 : Math.abs(sw) * .045) : count ? hitUp * .12 : walk ? Math.abs(sw) * .03 : 0);
    const side = dance && move === 1 ? sw * s * .1 : 0, lean = dance ? sw * (move === 2 ? .16 : .08) : calm ? 0 : Math.sin(t * 1.6 + i) * .02;
    c.globalAlpha = .35; c.fillStyle = '#0a0306'; c.beginPath(); c.ellipse(x + side, y, s * .17 * (1 - jump / s * 2), s * .025, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.save(); c.translate(x + side, y - jump); c.scale(dir, 1); c.lineCap = c.lineJoin = 'round';
    const hip = -s * .42; c.strokeStyle = legs; c.lineWidth = s * .075;
    if (walk && !dance) { limb(-s * .03, hip, sw * .55, Math.min(0, -Math.cos(ph)) * .8, s * .2, s * .2); limb(s * .03, hip, -sw * .55, Math.min(0, Math.cos(ph)) * .8, s * .2, s * .2); }
    else { const k = dance ? .28 + (move === 2 ? .25 * (sw + 1) / 2 : jump / s) : .08 + hitUp * .2, q = dance && move === 2 ? .28 + .25 * (1 - sw) / 2 : k; limb(-s * .045, hip, -k, k * 1.5, s * .2, s * .2); limb(s * .045, hip, q, -q * 1.5, s * .2, s * .2); }
    c.translate(0, hip); c.rotate(lean); c.translate(0, -hip);
    c.fillStyle = top; c.beginPath(); c.moveTo(-s * .11, -s * .74); c.quadraticCurveTo(0, -s * .79, s * .11, -s * .74); c.lineTo(s * .09, -s * .4); c.quadraticCurveTo(0, -s * .36, -s * .09, -s * .4); c.fill();
    const arm = (sd, a, b) => { c.strokeStyle = top; c.lineWidth = s * .065; const px = sd * s * .1, e = limb(px, -s * .71, a, 0, s * .15, 0); c.strokeStyle = skin; c.lineWidth = s * .05; const f = limb(e[0], e[1], a + b, 0, s * .15, 0); c.fillStyle = skin; c.beginPath(); c.arc(f[0], f[1], s * .033, 0, TAU); c.fill(); return f; };
    let hand;
    if (dance && move === 0) { arm(-1, -2.5 + sw * .3, .3 * sw); hand = arm(1, 2.5 + sw * .3, .3 * sw); }
    else if (dance && move === 1) { arm(-1, -1.1 - sw * .5, -1.2 + sw * .7); hand = arm(1, 1.1 - sw * .5, 1.2 + sw * .7); }
    else if (dance) { arm(-1, -.5 + sw * .8, 1.5 + sw * .4); hand = arm(1, 2.6 + Math.sin(ph * 2) * .25, -.3); }
    else if (count) { arm(-1, -.3, .5); hand = arm(1, 1.2 + hitUp * 1.5, .9 - hitUp * .7); }
    else { arm(-1, -.2 - (walk ? sw * .5 : 0), .35); hand = arm(1, walk ? .2 + sw * .5 : .5, walk ? .35 : 1.5); }
    if (i % 3 === 0 && !walk) { c.fillStyle = '#ffe9ae'; c.save(); c.translate(hand[0], hand[1]); c.beginPath(); c.moveTo(-s * .012, 0); c.lineTo(-s * .03, -s * .11); c.lineTo(s * .03, -s * .11); c.lineTo(s * .012, 0); c.fill(); c.restore(); }
    else if (i % 3 === 1 && !walk && (dance || count)) { // cierge magique
      glow(hand[0], hand[1] - s * .12, s * .16, '#ffc13d', .8); c.strokeStyle = '#fff3df'; c.lineWidth = 1.3; c.beginPath();
      for (let k = 0; k < 9; k++) { const a = k * 2.4 + t * 17, l = s * (.03 + .05 * Math.abs(Math.sin(t * 23 + k * 5))); c.moveTo(hand[0], hand[1] - s * .12); c.lineTo(hand[0] + Math.cos(a) * l, hand[1] - s * .12 + Math.sin(a) * l); } c.stroke();
    }
    c.fillStyle = skin; c.fillRect(-s * .025, -s * .81, s * .05, s * .08);
    const hx = dance ? sw * s * .015 : 0, hy = -s * .88; c.fillStyle = '#1d0b12';
    if (i % 4 === 0) { c.beginPath(); c.arc(hx, hy - s * .025, s * .115, 0, TAU); c.fill(); } // afro
    if (i % 4 === 1) { c.beginPath(); c.arc(hx - s * .02, hy - s * .1, s * .045, 0, TAU); c.arc(hx - s * .06, hy, s * .05, 0, TAU); c.fill(); }
    c.fillStyle = skin; c.beginPath(); c.arc(hx, hy, s * .08, 0, TAU); c.fill();
    c.fillStyle = i % 4 === 2 ? '#e8452c' : '#1d0b12'; c.beginPath(); c.arc(hx, hy - s * .012, s * .084, Math.PI * 1.02, -.06); c.fill(); if (i % 4 === 2) c.fillRect(hx, hy - s * .035, s * .13, s * .022);
    c.fillStyle = '#1d0b12'; [.005, .05].forEach(a => { c.beginPath(); c.arc(hx + s * a, hy + s * .005, s * .009, 0, TAU); c.fill(); });
    c.fillStyle = '#fff3df'; c.beginPath(); c.arc(hx + s * .027, hy + s * .028, s * (dance || count ? .026 : .018), 0, Math.PI); c.fill();
    c.restore();
  }
  function speaker(x, y, s, t) {
    const k = state.beat === null ? 0 : Math.abs(Math.sin(state.beat * TAU / 1.15)) ** 3;
    c.save(); c.translate(x, y); c.scale(1 + k * .05, 1 - k * .04); c.fillStyle = '#12060b'; c.fillRect(-s * .22, -s * .7, s * .44, s * .7);
    [[-.5, .1], [-.2, .15]].forEach(([b, r]) => { c.fillStyle = '#541b2a'; c.beginPath(); c.arc(0, s * b, s * r * (1 + k * .12), 0, TAU); c.fill(); c.fillStyle = '#ffc13d'; c.beginPath(); c.arc(0, s * b, s * r * .35 * (1 + k * .5), 0, TAU); c.fill(); });
    c.restore();
  }
  function garland(x0, x1, y, sag, n, t, off) {
    const pt = q => [x0 + (x1 - x0) * q, y + Math.sin(q * Math.PI) * sag + (calm ? 0 : Math.sin(t * 1.2 + q * 5) * 2.5)];
    c.strokeStyle = '#12060b'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(...pt(i / 24)); c.stroke();
    for (let i = 1; i < n; i++) {
      const [x, py] = pt(i / n), on = clamp(state.lights * 9 - i / n * 8), col = FIRE[(i + off) % 4], tw = calm ? 1 : .7 + .3 * Math.sin(t * 5 - i * .9);
      if (on) glow(x, py + 6, 20, col, on * tw * .75); c.fillStyle = on ? col : '#541b2a'; c.beginPath(); c.arc(x, py + 6, 3.6 * (on ? back(on) : 1), 0, TAU); c.fill();
    }
  }
  // L'année écrite en étincelles : on échantillonne le texte puis chaque point vole jusqu'à sa place.
  function yearPoints() {
    const key = state.year + '|' + W + '|' + H; if (digits.key === key) return digits.pts;
    const k = document.createElement('canvas'), q = k.getContext('2d', { willReadFrequently: true }), fs = Math.min(W * .36, H * .5); k.width = W; k.height = Math.ceil(fs * 1.3);
    q.font = `${fs}px Shrikhand, serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(state.year, W / 2, k.height / 2);
    const px = q.getImageData(0, 0, k.width, k.height).data, step = Math.max(4, fs / 30), pts = [];
    for (let y = 0; y < k.height; y += step) for (let x = 0; x < W; x += step) if (px[((y | 0) * k.width + (x | 0)) * 4 + 3] > 120) pts.push([x, y + H * .3 - k.height / 2, rnd(), rnd() * TAU, rnd()]);
    digits = { key, pts }; return pts;
  }
  function yearFire(t) {
    const m = state.midnight; if (m === null || m > 8) return;
    const fall = clamp((m - 5) / 2.2), cy = H * .3;
    if (m < 5.4) glow(W / 2, cy, W * .5, '#ff6a3d', .35 * clamp(m) * (1 - fall));
    yearPoints().forEach(([x, y, d, a, r], i) => {
      const q = clamp((m - .25 - d * .5) / 1.1), e = 1 - (1 - q) ** 4; if (!q) return;
      const sx = W / 2 + Math.cos(a) * W * .6 * r * Math.sin(Math.min(1, q * 1.3) * Math.PI), sy = cy + Math.sin(a) * H * .35 * r * Math.sin(Math.min(1, q * 1.3) * Math.PI);
      const px = sx + (x - W / 2) * e + (calm ? 0 : Math.sin(t * 3 + a) * 1.2) + Math.cos(a) * fall * 30, py = sy + (y - cy) * e + fall * fall * H * (.3 + r * .4);
      c.globalAlpha = (1 - fall) * (.65 + .35 * Math.sin(t * 9 + a * 3)); c.fillStyle = i % 9 ? '#ffc13d' : '#fff3df'; c.beginPath(); c.arc(px, py, (W < 600 ? 1.9 : 2.7) * (1 + .5 * (1 - e)), 0, TAU); c.fill();
    });
    c.globalAlpha = 1;
  }
  function fireworks(t) {
    if (state.party && t > nextBurst) {
      const big = state.midnight !== null && state.midnight < 6; nextBurst = t + (big ? .22 : .65) + rnd() * (big ? .3 : .8);
      bursts.push({ t, x: W * (.05 + rnd() * .9), y: H * (.07 + rnd() * .36), r: Math.min(W, H) * (.13 + rnd() * .14), col: FIRE[rnd() * 4 | 0], a0: rnd() });
    }
    bursts = bursts.filter(b => t - b.t < 3);
    c.lineCap = 'round';
    bursts.forEach(b => {
      const rise = b.tap ? 0 : .7, age = t - b.t;
      if (age < rise) { // la fusée monte
        const q = 1 - (1 - age / rise) ** 2, y = H * .7 + (b.y - H * .7) * q;
        c.strokeStyle = b.col; c.globalAlpha = .8; c.lineWidth = 2.2; c.beginPath(); c.moveTo(b.x + Math.sin(age * 20) * 2, y); c.lineTo(b.x, y + 46 * (1 - age / rise)); c.stroke(); c.globalAlpha = 1; return;
      }
      const k = clamp((age - rise) / 2.2), at = v => 1 - (1 - clamp(v)) ** 4;
      if (k < .2) { glow(b.x, b.y, b.r * 1.5, b.col, (1 - k / .2) * .7); flare(b.x, b.y, b.r * 4, (1 - k / .2) * .8); }
      c.strokeStyle = b.col; c.lineWidth = 2.4 * (1 - k) + .3; c.globalAlpha = (1 - k) * .9;
      for (let i = 0; i < 36; i++) {
        const a = b.a0 + i * TAU / 18, m = b.r * (i < 18 ? 1 : .58), r = m * at(k), r2 = m * at(k - .09), g = k * k * 60;
        c.beginPath(); c.moveTo(b.x + Math.cos(a) * r2, b.y + Math.sin(a) * r2 + g * .8); c.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r + g); c.stroke();
      }
      c.globalAlpha = 1;
    });
  }

  function draw(t) {
    const g = c.createLinearGradient(0, 0, 0, H * .85), flash = state.midnight === null ? 0 : Math.exp(-state.midnight * 1.8);
    g.addColorStop(0, '#16080f'); g.addColorStop(.5, '#4a1526'); g.addColorStop(.82, '#a8402a'); g.addColorStop(1, '#e0813c');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    ptr.sx += (ptr.x - ptr.sx) * .06; ptr.sy += (ptr.y - ptr.sy) * .06;
    const wide = W > 860, cx = state.side && wide ? W * .72 : W / 2, hop = state.beat === null ? 0 : Math.abs(Math.sin(state.beat * TAU / 1.15));
    layer(.12, () => {
      c.fillStyle = '#fff3df';
      stars.forEach(([x, y, r, p]) => { c.globalAlpha = .3 + (calm ? .3 : .3 * Math.sin(t * 1.3 + p)); c.beginPath(); c.arc((x * 1.2 - .1) * W, (y - .18) * H, r, 0, TAU); c.fill(); }); c.globalAlpha = 1;
      if (state.shoot !== null) {
        const q = state.shoot, hx = W * (.12 + q * .8), hy = H * (.1 + q * q * .25), l = W * .2 * Math.sin(q * Math.PI), sg = c.createLinearGradient(hx, hy, hx - l, hy - l * .3);
        sg.addColorStop(0, '#fff3df'); sg.addColorStop(1, '#fff3df00'); c.strokeStyle = sg; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - l, hy - l * .3); c.stroke(); glow(hx, hy, 24, '#ffe9ae', Math.sin(q * Math.PI));
      }
    });
    layer(.3, () => { fireworks(t); yearFire(t); });
    layer(.5, () => skyline(far, .86, '#5c1d2b', ['#ffb13d', '#e8743a'], t, hop));
    layer(.75, () => clock(cx, t));
    layer(.75, () => skyline(near, .86, '#2c0e19', ['#ffc13d', '#fff3df', '#ff8a3d'], t, hop));
    if (state.party && !calm) layer(.85, () => lanterns.forEach(([x, y, r, p]) => {
      const ly = H * .9 - ((y * H + t * 20 * r) % (H * 1.1)), lx = x * W + Math.sin(t * .5 + p) * 20, s = 13 * r + 4; glow(lx, ly, s * 2.6, '#ff8a3d', .55);
      c.fillStyle = '#ff9a3d'; c.beginPath(); c.moveTo(lx - s * .5, ly + s * .6); c.lineTo(lx - s * .65, ly - s * .5); c.quadraticCurveTo(lx, ly - s * 1.1, lx + s * .65, ly - s * .5); c.lineTo(lx + s * .5, ly + s * .6); c.fill(); c.fillStyle = '#ffe9ae'; c.fillRect(lx - s * .25, ly + s * .2, s * .5, s * .35);
    }));
    layer(1, () => {
      const y = H * .8, feet = H * .895, s = Math.min(H * .2, W * .27), n = W < 600 ? 4 : 7, gap = Math.min(s * .95, W / (n + .6));
      c.strokeStyle = '#12060b'; c.lineWidth = 5; c.lineCap = 'round'; const gw = Math.max(W * .5, gap * n * .62);
      [-gw, 0, gw].forEach(o => { if (!o) return; c.beginPath(); c.moveTo(cx + o, feet); c.lineTo(cx + o, H * .6); c.stroke(); });
      garland(cx - gw, cx, H * .6, H * .06, 12, t, 0); garland(cx, cx + gw, H * .6, H * .06, 12, t, 2);
      c.beginPath(); c.moveTo(cx, feet); c.lineTo(cx, H * .6); c.stroke();
      c.fillStyle = '#1d0911'; c.fillRect(-W * .5, y, W * 2, H); c.fillStyle = '#7a2a2c'; c.fillRect(-W * .5, y - H * .012, W * 2, H * .022); c.fillStyle = '#3a1420'; c.fillRect(-W * .5, H * .855, W * 2, H);
      if (wide) { speaker(cx - gap * n * .5 - s * .25, feet, s, t); speaker(cx + gap * n * .5 + s * .25, feet, s, t); }
      if (state.crowd) for (let i = 0; i < n; i++) {
        const o = i - (n - 1) / 2, sd = o < 0 ? -1 : 1, q = clamp(state.crowd * 1.35 - Math.abs(o) * .1), x1 = cx + o * gap, x0 = x1 + sd * W * .85;
        person(x0 + (x1 - x0) * q, feet + (i % 2) * H * .018, s, t, i, -sd, q < 1);
      }
    });
    if (state.tick !== null) { const q = state.tick; c.strokeStyle = '#ffc13d'; c.globalAlpha = (1 - q) * .7; c.lineWidth = 10 * (1 - q) + 1; c.beginPath(); c.arc(W / 2, H / 2, Math.min(W, H) * (.25 + .55 * (1 - (1 - q) ** 3)), 0, TAU); c.stroke(); c.globalAlpha = 1; }
    if (state.party) confetti.slice(0, W < 600 ? 80 : 150).forEach(([x, y, r, p, k, v]) => {
      const since = state.midnight === null ? 99 : state.midnight, fy = (y * H + t * 75 * v) % (H + 20) - 10; if (since * H * .9 < fy) return;
      c.save(); c.translate(x * W + Math.sin(t * v * 1.6 + p) * 26, fy); c.rotate(t * 2 * v + p); c.scale(1, Math.cos(t * 5 * v + p)); c.globalAlpha = .85; c.fillStyle = FIRE[k]; c.fillRect(-r / 2, -r * .3, r, r * .6); c.restore();
    });
    if (flash > .01) { c.globalAlpha = flash * .9; c.fillStyle = '#fff3df'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  // ---------- Finition : halation, filé, étalonnage, bokeh, grain, vignettage ----------
  const buf = document.createElement('canvas'), bq = buf.getContext('2d'), vig = document.createElement('canvas');
  const grain = Array.from({ length: 4 }, () => {
    const k = document.createElement('canvas'); k.width = k.height = 220; const q = k.getContext('2d'), d = q.createImageData(220, 220);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); return k;
  });
  vig.width = vig.height = 256;
  { const q = vig.getContext('2d'), g = q.createRadialGradient(128, 128, 70, 128, 128, 180); g.addColorStop(0, '#0a030600'); g.addColorStop(1, '#0a0306'); q.fillStyle = g; q.fillRect(0, 0, 256, 256); }
  const bokeh = Array.from({ length: 11 }, () => [rnd(), rnd(), .04 + rnd() * .06, rnd() * 4 | 0, rnd() * 9]);
  function finish(t) {
    const f = state.film, bw = Math.max(1, W / 4 | 0), bh = Math.max(1, H / 4 | 0);
    if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
    bq.drawImage(cv, 0, 0, bw, bh);
    if (Math.abs(state.whip) > .02) { // filé : copies décalées dans le sens du mouvement
      const n = 9, v = Math.abs(state.whip); for (let i = 1; i <= n; i++) { c.globalAlpha = .34 * Math.min(1, v * 2); c.drawImage(buf, (i - n / 2) / n * W * .5 * state.whip, 0, W, H); } c.globalAlpha = 1;
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .13 * f; c.imageSmoothingQuality = 'high';
    [[1.012, 0], [1, 5], [1, -5]].forEach(([z, d]) => c.drawImage(buf, W / 2 - W * z / 2 + d, H / 2 - H * z / 2 + d * .6, W * z, H * z)); c.restore();
    if (quality) { c.save(); c.globalCompositeOperation = 'soft-light'; const g = c.createLinearGradient(0, 0, W * .3, H); // ombres froides, hautes lumières chaudes
    g.addColorStop(0, '#0d5f6e'); g.addColorStop(.55, '#a8653a'); g.addColorStop(1, '#0b3f4c'); c.globalAlpha = .36 * f; c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
    const close = clamp((state.cam.z - 1.45) / .6) * f;
    if (close) { c.save(); c.globalCompositeOperation = 'lighter'; bokeh.forEach(([x, y, r, k, p]) => { const px = ((x - state.cam.x * 1.6 + Math.sin(t * .2 + p) * .04) % 1 + 1) % 1 * W, py = (y * .9 + .05 - state.cam.y * .4) * H, R = r * Math.max(W, H) * .8; c.globalAlpha = close * (.1 + .05 * Math.sin(t + p)); c.fillStyle = FIRE[k]; c.beginPath(); c.arc(px, py, R, 0, TAU); c.fill(); c.globalAlpha *= .8; c.lineWidth = 2; c.strokeStyle = FIRE[k]; c.stroke(); }); c.restore(); }
    if (state.leak !== null) { const q = state.leak, a = Math.sin(q * Math.PI); c.save(); c.globalCompositeOperation = 'lighter'; glow(W * (-.3 + q * 1.6), H * .35, Math.max(W, H) * .6, '#ff6a3d', a * .75); c.globalCompositeOperation = 'lighter'; glow(W * (-.1 + q * 1.5), H * .75, Math.max(W, H) * .4, '#ffc13d', a * .5); c.restore(); }
    c.globalAlpha = .8 * f; c.drawImage(vig, 0, 0, W, H);
    const fr = Math.floor(t * 24), gr = grain[fr % 4], ox = fr * 73 % 220, oy = fr * 131 % 220; // 24 images/s, comme la pellicule
    c.save(); if (quality) c.globalCompositeOperation = 'overlay'; c.globalAlpha = (quality ? .15 : .045) * f; for (let x = -ox; x < W; x += 220) for (let y = -oy; y < H; y += 220) c.drawImage(gr, x, y); c.restore();
    if (state.white > .01) { c.globalAlpha = clamp(state.white); c.fillStyle = '#fff3df'; c.fillRect(0, 0, W, H); }
    if (state.black > .01) { c.globalAlpha = clamp(state.black); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
    c.globalAlpha = 1;
  }
  const hooks = [];
  function loop(ms) {
    const t = ms / 1000, dt = ms - prev; prev = ms;
    if (dt < 250) slow = slow * .96 + dt * .04; // moyenne glissante, en ignorant les retours d'onglet
    if (slow > 27 && quality) { quality--; slow = 12; resize(); }
    hooks.forEach(f => f(t)); draw(t); finish(t); requestAnimationFrame(loop);
  }
  if (!calm) {
    addEventListener('pointermove', e => { ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; });
    addEventListener('pointerdown', e => { if (!e.target.closest('button,a,input,textarea,label,.paper')) bursts.push({ t: performance.now() / 1000, tap: true, x: e.clientX, y: e.clientY, r: 70 + Math.random() * 50, col: FIRE[Math.random() * 4 | 0], a0: Math.random() }); });
  }
  addEventListener('resize', resize); resize(); state.ready = true;
  document.fonts.load('40px Shrikhand').then(() => { digits.key = ''; }).catch(() => {});
  if (!calm) requestAnimationFrame(loop);
  return { state, calm, resize, onFrame: f => hooks.push(f), redraw: () => { if (calm) { draw(0); finish(0); } } };
})();
