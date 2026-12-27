// What the on-device vision model compares each photo to.
// It scores the photo against every line below and asks: do the "yes" lines win?
const OTHER = {
  'a photo of a living room': 'a living room', 'a photo of a kitchen': 'a kitchen', 'a photo of a cat or dog': 'a pet',
  "a photo of a person's face": 'a person', 'a photo of a building': 'a building', 'a photo of a street outside': 'a street',
  'a photo of a tree or plants': 'plants', 'a photo of a laptop': 'a laptop', 'a photo of a phone screen': 'a screen',
  'a photo of a pile of clothes on the floor': 'clothes on the floor', 'a blurry dark photo': 'something dark and blurry',
  'a photo of a wall': 'a wall', 'a photo of food': 'food', 'a photo of text on paper': 'paper',
};
const MADE = { yes: ['a photo of a neatly made bed', 'a photo of a tidy bed with a smooth blanket', 'a photo of a hotel bed'], sees: 'a made bed',
  no: { 'a photo of an unmade bed': 'an unmade bed', 'a photo of a messy bed with crumpled sheets': 'an unmade bed', 'a photo of wrinkled blankets': 'messy blankets' } };
const FEET = { yes: ['a photo of feet on the floor', "a photo of someone's shoes or socks while standing", 'looking down at my feet'], sees: 'feet on the floor', no: { 'a photo of hands': 'hands' } };
const WATER = { yes: ['a photo of a glass of water', 'a photo of a hand holding a glass of water', 'a photo of a cup or bottle'], sees: 'a drink', no: {} };
const DESK = { yes: ['a photo of a clean tidy desk', 'a photo of an empty desk', 'a photo of a neat desk with a laptop'], sees: 'a clear desk', skip: /laptop/,
  no: { 'a photo of a messy cluttered desk': 'a messy desk', 'a photo of a desk covered in papers and junk': 'a messy desk' } };
const READ = { yes: ['a photo of an open book', 'a photo of a person reading a book', 'a photo of a book page'], sees: 'a book', no: {} };
const BAG = { yes: ['a photo of a backpack', 'a photo of a school bag'], sees: 'a bag', no: { 'a photo of clothes': 'clothes' } };
const OUT = { yes: ['a photo of a sidewalk', 'a photo of a street outside', 'a photo taken outdoors'], sees: 'outside', skip: /building|street|tree/, no: {} };
// "soft": we have no test photos for these yet, so the model may say yes or "can't tell", but never "no".
const TRASH = { yes: ['a photo of a trash can', 'a photo of a hand holding trash', 'a photo of garbage'], sees: 'trash', no: {}, soft: true };
const WINDOW = { yes: ['a photo of an open window', 'a photo of an open door', 'a view out of a window'], sees: 'a window or door', skip: /building|street|tree|wall/, no: {}, soft: true };
const ANYDESK = { yes: ['a photo of a desk', 'a photo of a clean tidy desk', 'a photo of a neat desk with a laptop'], sees: 'a desk', skip: /laptop/, no: {}, soft: true };

export const LOOKS = {
  bed: [MADE, { ...MADE, soft: true }, FEET], desk: [DESK, ANYDESK, TRASH], water: [WATER, WATER, WATER],
  outside: [OUT, OUT, WINDOW], read: [READ, READ, READ], bag: [BAG, BAG, BAG],
};
export function lookFor(ladder, rung) {
  const known = LOOKS[ladder.key]?.[rung];
  if (known) return known;
  const t = ladder.steps[0]; // a typed-in habit: be generous, never refuse
  return { yes: [`a photo of ${t}`, `a photo of someone doing this: ${t}`, `a photo of things used to ${t}`], sees: '', no: {}, soft: true };
}
export function promptsFor(look) {
  const no = { ...look.no, ...Object.fromEntries(Object.entries(OTHER).filter(([k]) => !look.skip?.test(k))) };
  return { yes: look.yes, no: Object.keys(no), names: Object.values(no) };
}
