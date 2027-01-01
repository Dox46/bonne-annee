// node --test tests/
const test = require('node:test'), assert = require('node:assert'), L = require('../liens.js');
const B = 'https://exemple.org/bonne-annee/', h = u => u.slice(B.length);
test('lien universel', () => { assert.equal(L.ecrire(B, {}), B); assert.deepEqual(L.lire(''), { de: '', pour: '', mot: '' }); });
test('prénoms aller-retour', () => { for (const de of ['Awa', 'Aïcha', "N'Guessan", 'Marie-Thérèse', 'Papa & Maman', 'محمد', 'J. Paul']) { assert.equal(L.prenom(de), de); const u = L.ecrire(B, { de }); assert.ok(!/['\s]/.test(u)); assert.equal(L.lire(h(u)).de, de); } });
test('message complet aller-retour', () => { const v = { de: 'Émile', pour: 'Aïcha', mot: 'Santé et paix 🎉 « à toi »' }; assert.deepEqual(L.lire(h(L.ecrire(B, v))), v); });
test('prénoms refusés', () => { for (const s of ['<script>', 'awa.com', 'http://x', '77 123 45 67', '...', 'a'.repeat(25)]) assert.equal(L.prenom(s), null, s); });
test('messages refusés', () => { for (const s of ['va sur https://x.y', 'gagne sur cadeau.com', 'bit.ly/abc', 'ecris a moi@x.fr', 'appelle le 77 123 45 67', 'x'.repeat(241)]) assert.equal(L.message(s), null, s); });
test('messages acceptés', () => { for (const s of ['Bonne année 2027 !', 'Merci.Vraiment merci.', 'À bientôt... bisous', 'On se voit le 15.']) assert.ok(L.message(s), s); });
test('caractères invisibles retirés', () => assert.equal(L.prenom('A\u202Ewa\u200B'), 'Awa'));
test('liens abîmés : film universel', () => { for (const s of ['#de=%E0%A4%A', '#l=@@@', '#l=zzz', '#de=<b>x', '#l=' + Buffer.from('{"a":1}').toString('base64url'), '#autre']) assert.deepEqual(L.lire(s), { de: '', pour: '', mot: '' }, s); });
