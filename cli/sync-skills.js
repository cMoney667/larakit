import { cpSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const src = join(import.meta.dirname, '..', 'skills');
const dest = join(import.meta.dirname, 'skills');

if (!existsSync(src)) {
  console.error(`Source skills directory not found: ${src}`);
  process.exitCode = 1;
} else {
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
  console.log(`Synced skills from ${src} to ${dest}`);
}
