// Every task has three sizes: full, small, tiny. Tiny has to be doable on a terrible day.
export const PRESETS = {
  bed: { label: 'Make my bed', steps: ['make your bed', 'pull the blanket flat', 'put both feet on the floor'],
    proof: ['a bed with the blanket or covers pulled up and mostly flat', 'a blanket pulled flat on a bed', 'feet on the floor'] },
  desk: { label: 'Clear my desk', steps: ['clear your desk', 'clear one corner of your desk', 'throw out one piece of trash'],
    proof: ['a desk that is mostly clear', 'a desk with at least one clear area', 'a piece of trash in a hand or a bin'] },
  water: { label: 'Drink water', steps: ['fill a glass of water and drink it', 'fill a glass of water', 'pick up a cup'],
    proof: ['a glass, cup or bottle that is empty or being drunk from', 'a glass, cup or bottle with water in it', 'a cup, glass or bottle'] },
  outside: { label: 'Go outside', steps: ['walk outside for 5 minutes', 'step outside for one minute', 'open a window or a door'],
    proof: ['an outdoor scene', 'an outdoor scene or doorstep', 'an open window or open door'] },
  read: { label: 'Read 2 pages', steps: ['read 2 pages', 'read one paragraph', 'open the book'],
    proof: ['an open book, page or reading screen', 'an open book, page or reading screen', 'a book'] },
  bag: { label: 'Pack my bag', steps: ['pack your bag', 'put one thing in your bag', 'put your bag by the door'],
    proof: ['a packed or closed school bag', 'a bag with something in it', 'a bag'] },
};

export function preset(key) { return PRESETS[key] && { key, ...PRESETS[key] }; }

// A typed-in task, with no AI around to split it up.
export function basicLadder(raw) {
  const label = String(raw || '').trim().replace(/[.!]+$/, '').replace(/\s+/g, ' ').slice(0, 60);
  const t = label.replace(/^(i (want|need|have) to|i'll|i will|to)\s+/i, '').replace(/\bmy\b/gi, 'your').toLowerCase();
  return { key: 'custom', label,
    steps: [t, `do 60 seconds of this: ${t}`, 'put the first thing you need for it in front of you'],
    proof: [`evidence of someone doing or finishing: ${t}`, `evidence of someone starting: ${t}`, `any object someone would use to: ${t}`] };
}

export function validLadder(x) {
  const ok = (a) => Array.isArray(a) && a.length === 3 && a.every((s) => typeof s === 'string' && s.length > 2 && s.length < 110);
  return !!x && ok(x.steps) && ok(x.proof);
}
