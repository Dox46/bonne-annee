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
  recu = Liens.lire(location.hash); Film.de = recu.de;
  $('appel').textContent = recu.de ? (recu.pour ? `${recu.pour}, ${recu.de} te souhaite une` : `${recu.de} te souhaite une`) : 'On te souhaite une';
  $('voeu').textContent = recu.pour ? `Bonne année, ${recu.pour}` : 'Bonne année';
  $('mot').textContent = recu.mot || VOEU;
  $('signe').textContent = recu.de; $('signe').hidden = !recu.de;
  $('origine').hidden = !recu.mot;
}
function ecran(nom) { document.body.dataset.ecran = nom; ['accueil', 'carte'].forEach(e => $(e).hidden = e !== nom); $('passer').hidden = nom !== 'film'; $('pause').hidden = nom === 'accueil'; scrollTo(0, 0); }
function peintPause() { $('pause').classList.toggle('arret', Film.pause); $('pause').setAttribute('aria-label', Film.pause ? 'Reprendre' : 'Mettre en pause'); }
function lance() { fermeChanson(); Film.lance(() => { ecran('carte'); $('voeu').focus({ preventScroll: true }); }); ecran('film'); peintPause(); }
$('lancer').onclick = lance;
$('revoir').onclick = lance;
$('passer').onclick = () => Film.passe();
$('pause').onclick = () => { if (Film.pause) fermeChanson(); Film.bascule(); peintPause(); };

// La chanson : lecteur officiel de Spotify, chargé seulement si on le demande. La musique du film se tait.
const CHANSON = '2VGGQdroduj4dIMGPsBzDG';
function fermeChanson() { $('lecteur').replaceChildren(); $('lecteur').hidden = true; $('ecouter').hidden = false; }
$('ecouter').onclick = () => {
  if (!Film.pause) { Film.bascule(); peintPause(); }
  const f = Object.assign(document.createElement('iframe'), { src: `https://open.spotify.com/embed/track/${CHANSON}`, title: 'This Year (Blessings), Victor Thompson, sur Spotify', height: 152 });
  f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen';
  const a = Object.assign(document.createElement('a'), { href: `https://open.spotify.com/track/${CHANSON}`, target: '_blank', rel: 'noopener', textContent: 'Ouvrir la chanson entière dans Spotify' });
  $('lecteur').replaceChildren(f, a); $('lecteur').hidden = false; $('ecouter').hidden = true;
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
  const texte = `${v.pour ? v.pour + ', b' : 'B'}onne année 2027 ! J'ai un petit film pour toi (40 secondes, avec musique).${v.de ? ' — ' + v.de : ''}`;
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
ouvre(); ecran('accueil'); prepare(false);
