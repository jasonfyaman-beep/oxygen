// Real stock photos, so a judge can try the app without taking any. Who took them: README.md, Credits.
// `sees` is the preset answer used while the real AI is off. With it on, these go through the real check too.
const at = (k) => new URL(`./photos/${k}.jpg`, import.meta.url).href;
export const PICTURES = {
  made: { label: 'Made bed', sees: 'a made bed', src: at('made') },
  messy: { label: 'Messy room', sees: 'a messy room', src: at('messy') },
  feet: { label: 'Feet on the floor', sees: 'two feet on a floor', src: at('feet') },
  desk: { label: 'Clear desk', sees: 'a clear desk', src: at('desk') },
};
// Sam's past, by day of the month. Sam is made up.
const PAST = { 16: 'made4', 15: 'feet1', 14: 'made3', 12: 'made2', 11: 'made7', 9: 'made8', 8: 'made1', 7: 'made6', 6: 'feet2', 5: 'made5', 3: 'made2', 1: 'made7', 30: 'made3' };
export const pastPhoto = (date, hard) => at(hard ? (PAST[+date.slice(8)]?.startsWith('feet') ? PAST[+date.slice(8)] : 'feet1') : PAST[+date.slice(8)]?.startsWith('made') ? PAST[+date.slice(8)] : 'made4');
