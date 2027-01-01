// Le film. La musique est l'horloge : l'image, les textes et le compte à rebours la suivent.
const Film = (() => {
  const MINUIT = 32.3, CARTE = 41.5, $ = id => document.getElementById(id);
  const video = $('video'), photo = $('photo'), audio = new Audio();
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, reseau = navigator.connection || {};
  const PHOTOS = [[0, 1], [9.3, 2], [16.2, 3], [22.3, 2], [27.3, 3], [32.3, 4], [34.6, 5], [38, 3], [41.5, 6]];
  let phase = 'attente', photos = calme || !!reseau.saveData, bloque = null, retenu = false, recale = 0, dernier = {}, surCarte = () => {};
  audio.preload = photos ? 'none' : 'auto'; audio.src = 'audio/minuit.mp3';

  if (!photos) {
    const large = innerWidth > innerHeight, lent = reseau.effectiveType && reseau.effectiveType !== '4g';
    video.preload = 'auto'; video.src = `media/${large ? 'film-large' : lent ? 'film-leger' : 'film-vertical'}.mp4`;
  }
  // ---------- Textes ----------
  const TEXTES = [ // début, fin, texte, style
    [1, 4.5, () => Film.de ? `${Film.de} présente` : 'Un petit film pour toi', 'generique'],
    [5.1, 9.1, () => '2026 s\'en va.', 'titre'],
    [11.8, 16, () => 'On a traversé tout ça ensemble.', 'titre'],
    [16.4, 20, () => 'Et on est encore là.', 'titre'],
    [20.3, 22.2, () => 'Alors maintenant…', 'titre'],
    [MINUIT, 34.55, () => '2027', 'annee'],
    ...['Santé', 'Paix', 'Joie', 'Amour', 'Réussite', 'Bénédictions'].map((m, i) => [34.6 + i * 1.15, 35.7 + i * 1.15, () => m, 'mot'])
  ];
  function lettres(el, texte) {
    let i = 0; const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    texte.split(' ').forEach((m, n) => {
      if (n) vis.append(' ');
      const w = document.createElement('span'); w.className = 'w';
      for (const c of m) { const l = document.createElement('span'); l.className = 'k'; l.textContent = c; l.style.setProperty('--i', i++); w.append(l); }
      vis.append(w);
    });
    el.replaceChildren(Object.assign(document.createElement('span'), { className: 'sr', textContent: texte }), vis);
  }
  function change(cle, valeur) { if (dernier[cle] === valeur) return false; dernier[cle] = valeur; return true; }
  function textes(t) {
    const i = phase === 'film' ? TEXTES.findIndex(([a, b]) => t >= a && t < b) : -1;
    if (change('texte', i)) { $('texte').className = i < 0 ? '' : TEXTES[i][3]; i < 0 ? $('texte').replaceChildren() : lettres($('texte'), TEXTES[i][2]()); }
    const n = phase === 'film' && t >= 22.3 && t < MINUIT - .15 ? 10 - Math.floor(t - 22.3) : 0;
    if (change('compte', n)) $('compte').replaceChildren(...(n > 0 ? [Object.assign(document.createElement('span'), { textContent: n })] : []));
    if (photos) { let k = PHOTOS.length - 1; while (k && t < PHOTOS[k][0]) k--; if (phase === 'carte') k = PHOTOS.length - 1; if (change('photo', k)) montre(PHOTOS[k][1]); }
  }
  function montre(n) { const im = new Image(); im.alt = ''; im.src = `media/plan-${n}.jpg`; photo.replaceChildren(im); }
  function enPhotos() { if (photos) return; photos = true; video.pause(); video.hidden = true; libere(); }

  // ---------- Lecture ----------
  // Si l'image n'est pas prête, on retient la musique. Au bout de 5 s, des photos prennent le relais.
  function retiens() {
    if (retenu || photos || phase !== 'film') return;
    retenu = true; audio.pause(); document.body.classList.add('charge'); bloque = setTimeout(enPhotos, 5000);
  }
  function libere() {
    clearTimeout(bloque); if (!retenu) return; retenu = false; document.body.classList.remove('charge');
    if (phase === 'film' && !Film.pause) audio.play().catch(() => {});
  }
  video.addEventListener('waiting', retiens);
  ['playing', 'canplaythrough'].forEach(e => video.addEventListener(e, () => { if (video.readyState > 2) libere(); }));
  video.addEventListener('error', enPhotos);
  video.addEventListener('ended', () => { video.currentTime = CARTE; video.play().catch(() => {}); });
  audio.addEventListener('ended', () => { audio.currentTime = MINUIT; audio.play().catch(() => {}); });

  function synchro(t) {
    if (photos || retenu || Film.pause || video.seeking || phase !== 'film') return;
    const e = video.currentTime - t;
    if (Math.abs(e) > .5 && performance.now() - recale > 2000) { recale = performance.now(); video.currentTime = t; video.playbackRate = 1; }
    else video.playbackRate = Math.abs(e) > .05 ? (e > 0 ? .94 : 1.06) : 1;
  }
  function carte() {
    phase = 'carte'; textes(CARTE); video.playbackRate = 1; if (!photos && Math.abs(video.currentTime - CARTE) > 1) video.currentTime = CARTE;
    surCarte();
  }
  function boucle() {
    if (phase === 'film') { const t = audio.currentTime; if (t >= CARTE) carte(); else { textes(t); synchro(t); } }
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);
  document.addEventListener('visibilitychange', () => {
    if (phase === 'attente' || Film.pause) return;
    if (document.hidden) { audio.pause(); video.pause(); } else { if (!retenu) audio.play().catch(() => {}); if (!photos) video.play().catch(() => {}); }
  });
  return {
    de: '', pause: false, audio, video,
    get photos() { return photos; }, get phase() { return phase; },
    lance(fin) { // à appeler directement dans le toucher, sinon le téléphone bloque le son
      surCarte = fin; phase = 'film'; Film.pause = false; dernier = {}; audio.currentTime = 0;
      audio.play().catch(() => {});
      if (!photos) { video.hidden = false; video.currentTime = 0; video.play().catch(() => {}); if (video.readyState < 3) retiens(); }
    },
    passe() { if (phase !== 'film') return; if (audio.currentTime < MINUIT) audio.currentTime = MINUIT; carte(); libere(); if (!Film.pause) audio.play().catch(() => {}); },
    bascule() { // pendant le film : image et musique. Sur la carte : la musique seulement.
      Film.pause = !Film.pause;
      if (Film.pause) { audio.pause(); if (phase === 'film') video.pause(); }
      else { if (!retenu) audio.play().catch(() => {}); if (!photos) video.play().catch(() => {}); }
      return Film.pause;
    }
  };
})();
