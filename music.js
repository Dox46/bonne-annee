// Lecteur audio. Pour changer de morceau : remplacer le fichier et mettre `drop` à null
// (drop = seconde où tombe minuit ; ensuite le morceau boucle à partir de là).
const TRACK = { src: 'audio/minuit.mp3', drop: 32.3 };
const Music = (() => {
  const btn = document.getElementById('sound'), el = new Audio(TRACK.src);
  el.preload = 'auto'; let held = false; // held : mis en pause par la personne, on respecte son choix.
  const paint = () => {
    btn.classList.toggle('paused', el.paused);
    btn.setAttribute('aria-label', el.paused ? 'Reprendre la musique' : 'Mettre la musique en pause');
  };
  const go = () => el.play().catch(() => {}).then(paint);
  ['play', 'pause'].forEach(e => el.addEventListener(e, paint));
  el.addEventListener('ended', () => { el.currentTime = TRACK.drop || 0; go(); });
  document.addEventListener('visibilitychange', () => { if (btn.hidden || held) return; document.hidden ? el.pause() : go(); });
  btn.onclick = () => { held = !el.paused; held ? el.pause() : go(); };
  paint();
  return {
    play() { held = false; el.currentTime = 0; go(); },
    party() { if (TRACK.drop && el.currentTime < TRACK.drop - 1) el.currentTime = TRACK.drop; }, // « Passer » mène droit à la fête
    stop() { el.pause(); }
  };
})();
