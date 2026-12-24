// Scores the real AI on this computer: npm run eval
// To test your own photos, put them in eval-photos/<task>/yes/ and eval-photos/<task>/no/ (JPG or PNG).
// <task> is bed, desk, water, outside, read or bag. That folder is never uploaded.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadAI } from '../src/bot/models.js';
import { LOOKS } from '../src/core/looks.js';
import { ruleClaim } from '../src/core/claims.js';
import { soundsDangerous } from '../src/core/safety.js';

console.log('Loading the AI (the first time downloads about 50 MB)...');
const ai = await loadAI((job, e) => console.log(`  ! ${job}: ${e.message}`));

console.log('\nPHOTOS');
let right = 0, all = 0;
for (const task of Object.keys(LOOKS)) for (const want of ['yes', 'no']) {
  const dir = join('eval-photos', task, want); if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((x) => /\.(jpe?g|png)$/i.test(x))) {
    const r = await ai.checkPhoto({ image: { type: /png$/i.test(f) ? 'image/png' : 'image/jpeg', base64: readFileSync(join(dir, f)).toString('base64') }, look: LOOKS[task][0] });
    all++; if (r?.answer === want) right++;
    console.log(`  ${r?.answer === want ? 'right' : 'WRONG'}  ${task}/${want}/${f}: ${r?.answer ?? 'no answer'} (${r?.sure.toFixed(2) ?? '-'})`);
  }
}
console.log(all ? `  ${right} of ${all} right` : '  No photos yet. See the top of scripts/eval.js.');

console.log('\nMESSAGES (word rules and AI together)');
for (const text of ['every habit i start dies after like 3 days', 'another week down the drain', 'im such a failure', 'didnt sleep at all', 'finished!!', 'are you a real person', 'this essay is gonna kill me', ...process.argv.slice(2)]) {
  const r = await ai.read({ text });
  console.log(`  "${text}" -> ${r?.danger || soundsDangerous(text) ? 'DANGER' : (ruleClaim(text) ?? r?.claim) ? `claim: ${ruleClaim(text) ?? r.claim}` : r?.kind}`);
}
