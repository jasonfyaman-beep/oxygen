// Saves everything in one encrypted file. The key lives in .env, away from the data.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

export function openStore(file, hexKey) {
  const key = Buffer.from(hexKey, 'hex');
  if (key.length !== 32) throw new Error('OXYGEN_KEY must be 64 hex characters');
  let data = { offset: 0, users: {}, bonds: {}, friendOf: {}, friendMsgs: {} };
  if (existsSync(file)) {
    const b = readFileSync(file);
    const d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    data = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString());
  }
  return {
    data,
    save() {
      mkdirSync(dirname(file), { recursive: true });
      const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key, iv);
      const body = Buffer.concat([c.update(JSON.stringify(data)), c.final()]);
      writeFileSync(file + '.tmp', Buffer.concat([iv, c.getAuthTag(), body]));
      renameSync(file + '.tmp', file); // swap in one move, so a crash never leaves half a file
    },
  };
}
