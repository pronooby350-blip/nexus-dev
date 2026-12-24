// Usernames that are not allowed. The sign-up refuses them, and one that gets past it is never shown.
// Digits that stand for letters are read as letters. Short words count only on their own, so that Yoshito, Fukuda or Saltwater stay fine.
const ANY = /n+[ij]+[gq]{2,}|fag+ot|fag+y|retard|f+u+c+k|phuck|motherf|bitch|biatch|cunt|whore|slut|porn|penis|vagina|pussy|dildo|hitler|(^|[^e])rapist|hentai|jizz|blowjob|tranny|trannie|chink|beaner|wetback|killyourself|killurself|p[ae]+dophil|molest|gangbang|orgasm|masturbat|as+hole|arsehole|dickhead|suckmy|heilh|wanker|^shit|shit(ty|head|face|ter|lord|bag)|(bull|holy|eat|dog)shit/;
const ALONE = /^(nig+|nig+[ae]r?s?|nig+u?h|fag+s?|kys|rapes?|raper|cum|tits?|dicks?|cocks?|coons?|spics?|kkk|nazis?|pa?edos?|anal|gooks?|dykes?|kikes?|twats?|shits?|fuk|fck|fcku|hoes?)$/;
const DIGIT: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g' }, read = (s: string) => s.toLowerCase().replace(/_/g, '').replace(/\d/g, d => DIGIT[d] || d);
export function badName(name: string) {
  const bare = name.replace(/^[\d_]+|[\d_]+$/g, ''), parts = name.replace(/([a-z])([A-Z])/g, '$1_$2').split('_');
  if ([name, name.replace(/1/g, 'l'), bare].some(x => ANY.test(read(x)))) return true;
  return [name, bare, bare.replace(/^x+|x+$/gi, ''), ...parts, ...parts.map(x => x.replace(/\d+$/, ''))].some(x => ALONE.test(read(x)));
}
const hash = (s: string) => { let h = 0x811c9dc5; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return h; };
// Names the owner replaced by hand. Only a fingerprint of the old name is kept here, not the name.
const NEW: Record<number, string> = { 248351486: 'Lvedx' }; export const reserved = (name: string) => Object.values(NEW).some(x => x.toLowerCase() === name.toLowerCase());
const key = (name: string) => hash(name.toLowerCase().replace(/[^a-z]/g, '').replace(/[il]$/, ''));
export const cleanName = (name: string) => NEW[key(name)] || (badName(name) ? 'Player' + (1000 + hash(name.toLowerCase()) % 9000) : name);
