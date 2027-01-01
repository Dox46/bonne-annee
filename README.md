# Bonne année 2027

Un lien universel : on l'ouvre, on fait défiler des scènes animées avec « This Year (Blessings) », on touche une bénédiction, on signe et on l'envoie à son tour. Personne n'a besoin de passer par l'auteur du site.

## Les liens

| Lien | Effet |
|---|---|
| `…/` | vœux universels |
| `…/#de=Awa` | vœux signés « Awa » |
| `…/#l=…` | avec destinataire et message |

Tout est après le `#` : rien n'est envoyé au serveur, mais rien n'est chiffré non plus. Les prénoms et messages sont filtrés par `liens.js` (ni lien, ni numéro, ni balise).

## Organisation

- `scenes.js` : chaque section reçoit `--p` (0 à 1) selon le défilement ; `style.css` en fait le mouvement. Les clips ne jouent que lorsqu'ils sont visibles.
- `chanson.js` : lecteur officiel Spotify. Sans compte connecté, Spotify ne donne qu'un extrait.
- `app.js` : bénédictions et partage. `liens.js` : création et lecture des liens.
- `outils/clips.py` : découpe des clips avec ffmpeg.
- Tests : `node --test tests/liens.test.js`

## Mise en ligne (GitHub Pages)

Settings → Pages → Deploy from a branch → `main`, dossier `/ (root)` → Save.

Adresse : https://dox46.github.io/bonne-annee/. Si elle change, mettre à jour `og:url` et `og:image` dans `index.html`, sinon l'aperçu WhatsApp n'aura plus d'image.
