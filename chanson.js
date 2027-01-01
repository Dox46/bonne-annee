// La chanson passe par le lecteur officiel de Spotify, toujours visible : c'est lui qui a les droits de diffusion.
const Chanson = (() => {
  const URI = 'spotify:track:2VGGQdroduj4dIMGPsBzDG';
  const boite = document.getElementById('lecteur'), son = document.getElementById('son'), aide = document.getElementById('aide');
  let lecteur, voulu = false, joue = false, minuteur;
  function peint() { son.classList.toggle('arret', !joue); son.setAttribute('aria-label', joue ? 'Mettre la chanson en pause' : 'Lancer la chanson'); if (joue) aide.hidden = true; mesure(); }
  function mesure() { document.documentElement.style.setProperty('--dock', boite.classList.contains('la') ? boite.offsetHeight + 'px' : '0px'); }
  function lance() {
    voulu = true; if (!lecteur) return;
    boite.classList.add('la'); son.hidden = false; lecteur.play(); peint();
    clearTimeout(minuteur); minuteur = setTimeout(() => { if (!joue) { aide.hidden = false; mesure(); } }, 3500);
  }
  window.onSpotifyIframeApiReady = api => api.createController(document.getElementById('spotify'), { uri: URI, width: '100%', height: 80, theme: '0' }, c => {
    c.addListener('ready', () => { lecteur = c; if (voulu) lance(); });
    c.addListener('playback_update', e => { joue = !e.data.isPaused && e.data.position > 0; peint(); });
  });
  document.head.append(Object.assign(document.createElement('script'), { src: 'https://open.spotify.com/embed/iframe-api/v1', async: true }));
  son.onclick = () => lecteur && (joue ? lecteur.pause() : lance());
  addEventListener('resize', mesure);
  return { lance, get joue() { return joue; } };
})();
