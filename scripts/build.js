// Copies the page and the engine into public/. There is nothing to compile.
import { cpSync, rmSync } from 'node:fs';
rmSync('public', { recursive: true, force: true });
cpSync('web', 'public', { recursive: true });
cpSync('src/core', 'public/core', { recursive: true });
console.log('Built public/');
