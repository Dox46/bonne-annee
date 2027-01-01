# Bonne année 2027

Un lien universel : on l'ouvre, on regarde un film de 40 secondes en musique, on ajoute son prénom et on l'envoie à son tour. Personne n'a besoin de passer par l'auteur du site.

## Les liens

| Lien | Effet |
|---|---|
| `…/` | film universel |
| `…/#de=Awa` | film signé « Awa » |
| `…/#l=…` | avec destinataire et message |

Tout est après le `#` : rien n'est envoyé au serveur, mais rien n'est chiffré non plus. Les prénoms et messages sont filtrés par `liens.js` (ni lien, ni numéro, ni balise).

## Organisation

- `film.js` : la musique est l'horloge, l'image et les textes la suivent. Sans vidéo (réseau faible, économie de données), des photos prennent le relais.
- `app.js` : écrans et partage. `liens.js` : création et lecture des liens.
- `outils/monter.py` : montage du film avec ffmpeg. `outils/composer.py` : musique originale.
- Tests : `node --test tests/liens.test.js`

Crédits des images, de la musique et des polices : `CREDITS.txt`.

## Mise en ligne (GitHub Pages)

Settings → Pages → Deploy from a branch → `main`, dossier `/ (root)` → Save.

Adresse : https://dox46.github.io/bonne-annee/. Si elle change, mettre à jour `og:url` et `og:image` dans `index.html`, sinon l'aperçu WhatsApp n'aura plus d'image.
