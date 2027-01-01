// Les liens. Tout est dans le fragment (#…) : le navigateur ne l'envoie jamais au serveur.
//   …/                universel
//   …/#de=Awa         signé
//   …/#l=<base64url>  avec destinataire et message
// Un lien peut être fabriqué à la main : on valide à la création ET à la lecture.
const Liens = (() => {
  const INVISIBLE = /[\p{Cc}\p{Cf}]/gu;
  const LIEN = /https?:|www\.|\S@\S|[\p{L}\d-]\.(?:com|net|org|info|biz|xyz|top|site|online|shop|store|club|link|click|live|app|dev|page|win|vip|fr|be|ch|ca|uk|de|eu|us|io|me|co|cc|ly|gl|gg|to|tv|in|ru|cn|tk|ml|ga|cf|gq|sn|ci|cm|bj|tg|bf|ne|gn|cd|cg|ng|gh|ma|dz|tn|za|ke)(?![\p{L}\d])/iu, NUMERO = /(?:\d[\s.-]?){6,}/;
  const propre = s => typeof s === 'string' ? s.normalize('NFC').replace(/[\r\n\t]+/g, ' ').replace(INVISIBLE, '').replace(/ {2,}/g, ' ').trim() : '';
  // Renvoie le texte nettoyé, '' s'il est vide, null s'il est refusé.
  function prenom(s) {
    s = propre(s); if (!s) return '';
    return [...s].length <= 24 && /^[\p{L}\p{M}'’ .&-]+$/u.test(s) && /\p{L}/u.test(s) && !/\.\S/.test(s) ? s : null;
  }
  function message(s) {
    s = propre(s); if (!s) return '';
    return [...s].length <= 240 && !LIEN.test(s) && !NUMERO.test(s) ? s : null;
  }
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  function ecrire(base, { de = '', pour = '', mot = '' }) {
    if (pour || mot) return base + '#l=' + b64(JSON.stringify([pour, de, mot]));
    return de ? base + '#de=' + encodeURIComponent(de).replace(/'/g, '%27') : base;
  }
  const RIEN = { de: '', pour: '', mot: '' };
  function lire(hash) {
    try {
      if (hash.startsWith('#de=')) return { ...RIEN, de: prenom(decodeURIComponent(hash.slice(4).replace(/\+/g, ' '))) || '' };
      if (/^#l=[\w-]{1,2000}$/.test(hash)) {
        const a = JSON.parse(unb64(hash.slice(3))); if (!Array.isArray(a)) return RIEN;
        return { pour: prenom(a[0]) || '', de: prenom(a[1]) || '', mot: message(a[2]) || '' };
      }
    } catch { /* lien abîmé : on montre les vœux universels */ }
    return RIEN;
  }
  return { prenom, message, ecrire, lire };
})();
if (typeof module !== 'undefined') module.exports = Liens;
