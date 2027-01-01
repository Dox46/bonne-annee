const $ = id => document.getElementById(id);
const BASE = location.href.split(/[?#]/)[0];
const VOEU = "Que cette année t'apporte la santé, la paix et des portes qui s'ouvrent. Tout ce que tu as semé, tu vas le récolter.";
const IDEES = [
  'Merci d\'avoir été là cette année. Que la nouvelle te rende tout le bien que tu fais.',
  'Cette année, je te souhaite de bonnes nouvelles, du travail qui paie et des gens qui t\'aiment autour de toi.',
  'Nouvelle année, nouvelles bénédictions. Garde la tête haute, le meilleur arrive.'
];
let recu, idee = 0;

function ouvre() {
  recu = Liens.lire(location.hash);
  $('appel').textContent = recu.de ? (recu.pour ? `${recu.pour}, ${recu.de} te souhaite une` : `${recu.de} te souhaite une`) : 'On te souhaite une';
  $('voeu').textContent = recu.pour ? `Bonne année, ${recu.pour}` : 'Bonne année';
  $('mot').textContent = recu.mot || VOEU;
  $('signe').textContent = recu.de; $('signe').hidden = !recu.de;
  $('origine').hidden = !recu.mot;
}
const doux = Scenes.calme ? 'auto' : 'smooth';
$('ouvrir').onclick = () => { Chanson.lance(); $('adieu').scrollIntoView({ behavior: doux }); };
$('revoir').onclick = () => scrollTo({ top: 0, behavior: doux });

// ---------- Bénédictions : la tuile touchée s'ouvre en plein écran ----------
const VOEUX = {
  'Santé': "Que ton corps soit fort, que ton esprit soit léger, et que les tiens se portent bien toute l'année.",
  'Paix': 'Que ta maison soit calme, que ton sommeil soit profond, et que rien ne trouble ton cœur cette année.',
  'Joie': "Que tu ries fort, que tu danses souvent, et que chaque mois t'apporte une bonne nouvelle.",
  'Amour': "Que tu sois entouré de gens vrais, qui t'aiment bien et qui restent.",
  'Réussite': 'Que ton travail paie, que les portes s\'ouvrent, et que tu finisses ce que tu as commencé.',
  'Bénédictions': 'Que cette année te rende au centuple tout le bien que tu as fait.'
};
const plein = $('plein'); let tuile;
function bord() { const r = tuile.getBoundingClientRect(); return `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 6px)`; }
function ferme(rendre = true) {
  plein.style.clipPath = bord(); document.documentElement.style.overflow = ''; document.querySelector('main').inert = false;
  setTimeout(() => { plein.hidden = true; plein.querySelector('video').pause(); }, Scenes.calme ? 0 : 650);
  if (rendre) tuile.focus({ preventScroll: true });
}
document.querySelectorAll('.tuile').forEach(t => t.onclick = () => {
  tuile = t; const v = plein.querySelector('video'); v.removeAttribute('src');
  $('plein-mot').textContent = t.dataset.mot; $('plein-voeu').textContent = VOEUX[t.dataset.mot];
  plein.style.clipPath = bord(); plein.hidden = false; Scenes.joue(v, t.querySelector('.clip').dataset.clip);
  plein.offsetWidth; plein.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
  document.documentElement.style.overflow = 'hidden'; document.querySelector('main').inert = true; $('plein-mot').focus({ preventScroll: true });
});
$('fermer').onclick = () => ferme();
addEventListener('keydown', e => { if (e.key === 'Escape' && !plein.hidden) ferme(); });
$('offrir').onclick = () => {
  $('message').value = VOEUX[tuile.dataset.mot]; document.querySelector('#tour details').open = true; prepare(false); ferme(false);
  $('tour').scrollIntoView({ behavior: doux });
};

// ---------- À ton tour ----------
const champs = { de: [$('de'), Liens.prenom], pour: [$('pour'), Liens.prenom], mot: [$('message'), Liens.message] };
function prepare(montrer) {
  const v = {}; let faux = null;
  for (const k in champs) {
    const [el, regle] = champs[k]; v[k] = regle(el.value); const non = v[k] === null; faux = non ? faux || el : faux;
    if (montrer || !non) { el.setAttribute('aria-invalid', non); $('err-' + k).hidden = !non; }
  }
  if (faux) { if (montrer) faux.focus(); return null; }
  const url = Liens.ecrire(BASE, v);
  const texte = `${v.pour ? v.pour + ', b' : 'B'}onne année 2027 ! J'ai préparé quelque chose pour toi. Ouvre et monte le son.${v.de ? ' — ' + v.de : ''}`;
  $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(texte + '\n' + url);
  return { url, texte };
}
$('tour').addEventListener('input', () => prepare(false));
$('tour').addEventListener('submit', e => { e.preventDefault(); if (prepare(true)) $('whatsapp').click(); });
$('whatsapp').onclick = e => { if (!prepare(true)) e.preventDefault(); };
$('partager').hidden = !navigator.share;
$('partager').onclick = () => { const p = prepare(true); if (p) navigator.share({ text: p.texte, url: p.url }).catch(() => {}); };
$('copier').onclick = async () => {
  const p = prepare(true); if (!p) return;
  try { await navigator.clipboard.writeText(p.url); $('copier').textContent = 'Lien copié'; }
  catch { $('lien').hidden = false; $('lien').value = p.url; $('lien').select(); $('copier').textContent = 'Copie le lien ci-dessous'; }
  setTimeout(() => $('copier').textContent = 'Copier le lien', 3000);
};
$('idee').onclick = () => { $('message').value = IDEES[idee++ % IDEES.length]; prepare(false); };
addEventListener('hashchange', () => location.reload());
ouvre(); prepare(false);
