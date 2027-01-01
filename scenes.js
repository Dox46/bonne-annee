// Les scènes : chaque section reçoit --p (0 → 1) selon le défilement, le CSS fait le reste.
const Scenes = (() => {
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const eco = calme || !!navigator.connection?.saveData;
  const large = matchMedia('(min-aspect-ratio:1/1)').matches;
  const FIGE = { accueil: 0, adieu: 0, ensemble: .32, encore: 1, minuit: .1 };
  const source = nom => `clips/${nom}-${large ? 'l' : 'v'}`;
  const borne = x => Math.max(0, Math.min(1, x));
  const scenes = [...document.querySelectorAll('.scene')];
  const langues = document.getElementById('langues'), chiffre = document.getElementById('chiffre');
  const trou = document.getElementById('trou'), ctx = trou.getContext('2d');
  let foyer, prevu = false, dernier = '';

  // Clips : l'image d'attente un peu avant, la vidéo seulement quand elle est visible.
  function joue(v, nom) { v.style.backgroundImage = `url(${source(nom)}.jpg)`; v.poster = source(nom) + '.jpg'; if (eco) return; if (!v.src) v.src = source(nom) + '.mp4'; v.muted = true; v.play()?.catch(() => {}); }
  const pres = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; const v = e.target; v.poster = source(v.dataset.clip) + '.jpg'; v.style.backgroundImage = `url(${v.poster})`; if (!eco && !v.src) { v.preload = 'auto'; v.src = source(v.dataset.clip) + '.mp4'; } pres.unobserve(v); }), { rootMargin: '120% 0px' });
  const vus = new IntersectionObserver(l => l.forEach(e => e.isIntersecting ? joue(e.target, e.target.dataset.clip) : e.target.pause()));
  document.querySelectorAll('.clip').forEach(v => { pres.observe(v); vus.observe(v); });

  // Le point le plus épais des chiffres : c'est par là qu'on entre dans 2027.
  function cherche() {
    const c = document.createElement('canvas'); c.width = 720; c.height = 300; const x = c.getContext('2d', { willReadFrequently: true });
    x.font = '200px Shrikhand'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('2027', 360, 150);
    const d = x.getImageData(0, 0, 720, 300).data, plein = (a, b) => d[((b | 0) * 720 + (a | 0)) * 4 + 3] > 128; let r = 0, p = [0, 0];
    for (let b = 30; b < 270; b += 3) for (let a = 150; a < 570; a += 3) { let k = 0; while (k < 60 && [0, 1, 2, 3, 4, 5, 6, 7].every(n => plein(a + k * Math.cos(n * Math.PI / 4), b + k * Math.sin(n * Math.PI / 4)))) k++; if (k > r) { r = k; p = [(a - 360) / 200, (b - 150) / 200]; } }
    return { x: p[0], y: p[1], r: r / 200 };
  }
  function perce(p) {
    const e = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(trou.clientWidth * e), H = Math.round(trou.clientHeight * e);
    const cle = [W, H, p.toFixed(4)].join(); if (cle === dernier || !foyer) return; dernier = cle;
    if (trou.width !== W || trou.height !== H) { trou.width = W; trou.height = H; }
    const t = borne((p - .12) / .55), base = Math.min(W * .3, H * .5), fin = Math.hypot(W, H) / 2 / foyer.r * 1.15, taille = base * (fin / base) ** (t * t * (3 - 2 * t));
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H); if (t >= 1) return;
    ctx.fillStyle = '#ffc13d'; ctx.fillRect(0, 0, W, H);
    // Le foyer glisse vers le centre à mesure qu'on grossit.
    const g = borne(t * 3), X = W / 2 - foyer.x * taille * g, Y = H / 2 - foyer.y * taille * g;
    ctx.font = `${taille}px Shrikhand`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fillText('2027', X, Y);
    const teinte = 1 - borne((p - .02) / .16); if (teinte) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = teinte; ctx.fillStyle = '#7a1420'; ctx.fillText('2027', X, Y); ctx.globalAlpha = 1; }
  }
  function peint() {
    prevu = false; const vh = innerHeight;
    for (const s of scenes) {
      const r = s.getBoundingClientRect(); if (r.bottom < -vh || r.top > 2 * vh) continue;
      const p = calme ? FIGE[s.id] ?? 0 : borne(-r.top / Math.max(1, r.height - s.firstElementChild.offsetHeight));
      s.style.setProperty('--p', p.toFixed(4));
      if (s.id === 'compte') { const n = Math.min(9.999, p * 10), i = Math.floor(n); if (chiffre.textContent !== String(10 - i)) { chiffre.textContent = 10 - i; if (!calme && r.top <= 0 && p < 1) navigator.vibrate?.(12); } chiffre.style.setProperty('--f', (n - i).toFixed(3)); }
      if (s.id === 'minuit') perce(p);
    }
    const r = langues.getBoundingClientRect(); langues.style.setProperty('--p', calme ? 0 : borne((vh - r.top) / (vh + r.height)).toFixed(4));
  }
  function demande() { if (!prevu) { prevu = true; requestAnimationFrame(peint); } }
  addEventListener('scroll', demande, { passive: true }); addEventListener('resize', demande);
  (document.fonts?.load('200px Shrikhand', '2027') ?? Promise.resolve()).catch(() => {}).then(() => { foyer = cherche(); dernier = ''; demande(); });
  peint();
  return { joue, calme };
})();
