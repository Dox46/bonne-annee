const $ = id => document.getElementById(id);
const IDEAS = [
  "Que cette année t'apporte la santé, la paix et des portes qui s'ouvrent. Tout ce que tu as semé, tu vas le récolter.",
  "On a traversé l'année ensemble, on entre dans la nouvelle plus forts. Merci d'être là.",
  "Cette année, je te souhaite de bonnes nouvelles, du travail qui paie et des gens qui t'aiment autour de toi.",
  "Nouvelle année, nouvelles bénédictions. Danse, ris, et garde la tête haute. Je t'embrasse !"
];
// Le montage. Minuit tombe à 30 s ; les coupes sont posées sur les temps de la musique (0,575 s).
const BEAT = .575, at = n => 30 - n * BEAT;
const CUES = [
  [0, () => ''],
  [at(42.5), y => `${y - 1} s'en va doucement.`],
  [at(34.5), () => 'La ville retient son souffle.'],
  [at(26.5), () => "Regarde l'heure…"],
  [at(20), () => '']
];
const CREDITS = [[.5, () => `${letter.from} présente`], [3, () => `une lettre pour ${letter.to}`]];
const COUNT = 20, MIDNIGHT = 30, MESSAGE = 36, S = Scene.state;
// D'octobre à décembre on souhaite l'année suivante.
const wishYear = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() > 8 ? 1 : 0); };
let letter = null, start = null, cue = -1, credit = -1, tick = 0, timers = [], idea = 0, finaleAt = null;

// Plans : [début, caméra de départ [x, y, zoom, roulis], caméra d'arrivée, raccord]
const SHOTS = [
  [0, [0, -.8, 1.15, 0], [0, -.35, 1.05, 0], 'noir'],
  [at(43), [-.03, .03, 1, 0], [.03, .03, 1.14, 0], 'fuite'],                    // la ville, large
  [at(35), [-.3, .12, 2.1, -.02], [-.08, .1, 2.2, .01], 'file'],               // les fenêtres
  [at(31), [.3, .16, 2.3, .03], [.12, .14, 2.05, 0], 'file'],                  // la guirlande
  [at(27), [.02, -.08, 2.3, -.05], [0, -.08, 3.3, .03], 'coupe'],              // l'horloge, très gros plan
  [at(23), [-.22, .3, 2, .02], [.02, .29, 1.85, -.01], 'file'],                // les pas de ceux qui arrivent
  [at(20), [0, .14, 1.3, 0], [0, .08, 1.06, 0], 'fuite'],                      // tout le monde est là
  [22, [0, -.08, 2.5, .04], [0, -.08, 2.9, .01], 'coupe'],
  [24, [-.24, .24, 2.1, -.03], [-.16, .23, 2.25, -.01], 'coupe'],
  [26, [.24, .24, 2.1, .03], [.16, .23, 2.25, .01], 'coupe'],
  [28, [0, -.08, 3.2, -.04], [0, -.08, 3.7, 0], 'coupe'],
  [29, [0, .09, 1.1, 0], [0, .12, 1.35, 0], 'coupe'],
  [30, [0, .1, 1.12, 0], [0, .07, 1, 0], 'eclat'],                              // minuit
  [at(-6), [-.25, .24, 2, -.04], [-.1, .23, 2.1, 0], 'file'],                  // la danse
  [at(-8), [.25, .24, 2, .04], [.12, .23, 2.1, 0], 'file'],
  [at(-10), [0, .12, 1.2, 0], [0, .07, 1.02, 0], 'fuite']
];
const STYLES = ['fall', 'grow', 'lueur', 'grow', 'fall'];
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * k * (k * (k * 6 - 15) + 10);
function camera(t, now) {
  let i = SHOTS.length - 1; while (i > 0 && t < SHOTS[i][0]) i--;
  const [t0, a, b, how] = SHOTS[i], next = SHOTS[i + 1], t1 = next ? next[0] : MESSAGE, d = t - t0, left = t1 - t, k = (t - t0) / (t1 - t0), e = mix(k, smooth(k), .35);
  S.cam = { x: mix(a[0], b[0], e) + Math.sin(now * 1.1) * .003, y: mix(a[1], b[1], e) + Math.sin(now * 1.7) * .003, z: mix(a[2], b[2], e), r: mix(a[3], b[3], e) + Math.sin(now * .9) * .003 };
  // Filé : on accélère avant la coupe, on freine après.
  const out = next && next[3] === 'file' && left < .2 ? 1 - left / .2 : 0, into = how === 'file' && d < .32 ? 1 - d / .32 : 0;
  S.whip = out * out || -into * into; S.cam.x += out * out * .35 / S.cam.z - into * into * .35 / S.cam.z;
  S.leak = how === 'fuite' && d < .8 ? .5 + d / 1.6 : next && next[3] === 'fuite' && left < .8 ? .5 - left / 1.6 : null;
  S.white = how === 'coupe' ? Math.exp(-d * 16) * .28 : 0;
  S.black = how === 'noir' ? 1 - ramp(d, .9, 3.2) : t > 29.78 && t < 30 ? 1 : 0; // noir sec juste avant minuit
  if (how === 'eclat') { const q = Math.exp(-d * 2.6) * .022; S.cam.x += Math.sin(now * 61) * q; S.cam.y += Math.cos(now * 53) * q; S.cam.r += Math.sin(now * 47) * q * .6; }
  if (t >= MIDNIGHT) S.cam.z += .035 * Math.exp(-((t - MIDNIGHT) % BEAT) * 9); // coup de zoom sur chaque temps
}
// Typographie animée : chaque lettre a son propre retard ; les lecteurs d'écran lisent la phrase entière.
function kinetic(el, text, style) {
  let i = 0;
  const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
  text.split(' ').forEach((w, n) => {
    if (n) vis.append(' ');
    const word = document.createElement('span'); word.className = 'w';
    [...w].forEach(ch => { const l = document.createElement('span'); l.className = 'k'; l.textContent = ch; l.style.setProperty('--i', i++); word.append(l); });
    vis.append(word);
  });
  el.className = 'kin ' + style; el.replaceChildren(Object.assign(document.createElement('span'), { className: 'sr', textContent: text }), vis);
}

// La lettre voyage dans le fragment (#…) du lien : il n'est jamais envoyé au serveur.
function encode(l) {
  const bytes = new TextEncoder().encode(JSON.stringify([l.to, l.from, l.msg, l.year]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(s) {
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, x => x.charCodeAt(0))));
    if (!Array.isArray(a) || !a.slice(0, 3).every(x => typeof x === 'string' && x.trim()) || a.length !== 4 || !(a[3] > 2000 && a[3] < 3000)) return null;
    return { to: a[0].slice(0, 40), from: a[1].slice(0, 40), msg: a[2].slice(0, 240), year: Math.floor(a[3]) };
  } catch { return null; }
}
const linkFor = l => location.href.split('#')[0] + '#l=' + encode(l);

function show(id) {
  ['home', 'letter', 'film'].forEach(x => $(x).hidden = x !== id);
  $('sound').hidden = id !== 'film';
  scrollTo(0, 0);
}
function reset() {
  start = finaleAt = null; timers.forEach(clearTimeout); timers = []; $('count').replaceChildren();
  Object.assign(S, { beat: null, tick: null, midnight: null, shoot: null, party: false, whip: 0, leak: null, black: 0, white: 0, film: .5, cam: { x: 0, y: 0, z: 1, r: 0 } });
  document.body.classList.remove('cinema'); $('credit').replaceChildren(); credit = -1;
}
const STILL = { windows: 1, lights: 1, crowd: 1, remain: 0, side: false };
function home() {
  reset(); Music.stop(); Object.assign(S, STILL, { side: true, party: !Scene.calm, year: wishYear() });
  kinetic(document.querySelector('#home h1'), 'Bonne année', 'spring');
  $('form').hidden = false; $('share').hidden = true;
  show('home'); Scene.resize();
}
function envelope() {
  reset(); Music.stop(); Object.assign(S, STILL, { windows: .15, lights: 0, crowd: 0, remain: 12, year: letter.year });
  $('envTo').textContent = letter.to; $('envFrom').textContent = 'De la part de ' + letter.from; $('seal').textContent = letter.year % 100;
  $('letter').classList.remove('open'); show('letter'); Scene.resize();
}
function film() {
  reset(); Object.assign(S, STILL, { windows: .15, lights: 0, crowd: 0, remain: 12 });
  $('finale').hidden = $('after').hidden = true; $('skip').hidden = $('caption').hidden = false;
  $('caption').textContent = ''; cue = -1; tick = 0; show('film'); Scene.resize();
  if (Scene.calm) return finale();
  S.film = 1; S.black = 1; document.body.classList.add('cinema'); start = performance.now() / 1000;
}
Scene.onFrame(now => {
  if (finaleAt !== null) {
    const f = now - finaleAt; S.beat = f; S.leak = f % 18 < 1.6 && f > 9 ? f % 18 / 1.6 : null;
    S.cam = { x: Math.sin(f * .25) * .012, y: .08 + Math.sin(f * .4) * .006, z: 1.03 + Math.sin(f * .3) * .02 + .012 * Math.exp(-(f % BEAT) * 8), r: Math.sin(f * .21) * .006 };
  }
  if (start === null) return;
  const t = now - start;
  S.shoot = t > 2.6 && t < 4.4 ? ramp(t, 2.6, 4.4) : null;
  S.windows = .15 + .85 * ramp(t, 5.5, 12);
  S.lights = ramp(t, 11, 13.6);
  S.crowd = ramp(t, 14, 19.6);
  let n = CREDITS.length - 1; while (n >= 0 && t < CREDITS[n][0]) n--;
  if (n !== credit) { credit = n; $('credit').replaceChildren(Object.assign(document.createElement('span'), { textContent: CREDITS[n][1]() })); }
  S.remain = t < 18.6 ? 12 - 11.8 * ramp(t, 3, 18.6) : .2 * (1 - ramp(t, 18.6, MIDNIGHT)); // minutes avant minuit
  camera(t, now);
  const c = Math.floor(t - COUNT) + 1;
  if (c > 0 && c <= 10) {
    S.tick = (t - COUNT) % 1; S.cam.z += .09 * Math.exp(-S.tick * 7);
    if (c !== tick) { tick = c; $('count').replaceChildren(Object.assign(document.createElement('span'), { textContent: 11 - c })); }
  }
  if (t >= MIDNIGHT) {
    if (S.midnight === null) { $('count').replaceChildren(); S.party = true; S.tick = null; }
    S.midnight = t - MIDNIGHT; S.beat = S.midnight;
  }
  let i = CUES.length - 1; while (i > 0 && t < CUES[i][0]) i--;
  if (i !== cue) {
    cue = i; const el = $('caption'); el.classList.add('out');
    timers.push(setTimeout(() => kinetic(el, CUES[i][1](letter.year), STYLES[i]), i ? 550 : 300));
  }
  if (t >= MESSAGE) finale();
});
function finale() {
  const mid = S.midnight, beat = S.beat || 0;
  reset(); Object.assign(S, STILL, { party: !Scene.calm, midnight: mid === null ? null : 99 });
  if (!Scene.calm) { finaleAt = performance.now() / 1000 - beat; S.film = 1; document.body.classList.add('cinema'); }
  Music.party();
  $('skip').hidden = $('caption').hidden = true;
  kinetic($('wish'), `Bonne année ${letter.year}, ${letter.to}`, 'spring');
  $('sign').textContent = letter.from; $('sign').style.opacity = 0;
  $('reply').textContent = `Répondre à ${letter.from}`;
  const words = letter.msg.split(/(?<=\s)/).map(w => Object.assign(document.createElement('span'), { textContent: w }));
  $('text').replaceChildren(...words); $('finale').hidden = false;
  const step = Scene.calm ? 0 : 170, wait = Scene.calm ? 0 : 1700;
  words.forEach((w, i) => timers.push(setTimeout(() => w.classList.add('on'), wait + i * step)));
  const done = wait + words.length * step;
  timers.push(setTimeout(() => $('sign').style.opacity = 1, done + step * 3));
  timers.push(setTimeout(() => $('after').hidden = false, done + step * 8));
  Scene.redraw();
}

$('envelope').onclick = () => {
  if ($('letter').classList.contains('open')) return;
  Music.play(); // Pendant le toucher, sinon le téléphone bloque le son.
  $('letter').classList.add('open'); timers.push(setTimeout(film, Scene.calm ? 0 : 2300));
};
$('skip').onclick = finale;
$('replay').onclick = () => { Music.play(); film(); };
$('reply').onclick = () => {
  const l = letter; try { history.pushState(null, '', location.pathname + location.search); } catch {} home();
  $('to').value = l.from; $('from').value = l.to;
};
$('idea').onclick = () => $('msg').value = IDEAS[++idea % IDEAS.length];

let made = null;
$('form').onsubmit = e => {
  e.preventDefault();
  const l = { to: $('to').value.trim(), from: $('from').value.trim(), msg: $('msg').value.trim(), year: wishYear() };
  const empty = ['to', 'msg', 'from'].find(k => !l[k]);
  if (empty) { $(empty).value = ''; $(empty).reportValidity(); return; }
  const url = linkFor(l), text = `${l.to}, une lettre t'attend pour la nouvelle année 🎆`;
  $('shareTitle').textContent = `La lettre pour ${l.to} est prête`;
  $('url').value = url; $('copy').textContent = 'Copier le lien';
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + url);
  $('native').hidden = !navigator.share;
  $('native').onclick = () => navigator.share({ text, url }).catch(() => {});
  made = l; $('form').classList.add('fold');
  setTimeout(() => { $('form').classList.remove('fold'); $('form').hidden = true; $('share').hidden = false; $('shareTitle').focus(); }, Scene.calm ? 0 : 480);
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('url').value); $('copy').textContent = 'Lien copié'; }
  catch { $('url').select(); $('copy').textContent = 'Lien sélectionné : copie-le'; }
};
$('preview').onclick = () => { letter = made; try { history.pushState(null, '', $('url').value); } catch {} envelope(); };
$('edit').onclick = () => { $('share').hidden = true; $('form').hidden = false; };
$('another').onclick = () => { $('edit').click(); $('to').value = ''; $('to').focus(); };

function route() {
  const m = location.hash.match(/^#l=([\w-]+)$/); letter = m && decode(m[1]);
  letter ? envelope() : home();
}
addEventListener('hashchange', route); addEventListener('popstate', route);
$('msg').value = IDEAS[0]; route();
