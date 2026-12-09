// Fails when any tracked source or doc file contains an em dash (U+2014).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const EM_DASH = String.fromCharCode(0x2014);
const SKIP = new Set([
  'node_modules',
  'dist',
  'dev-dist',
  '.git',
  'playwright-report',
  'test-results',
]);
const EXT = /\.(ts|tsx|js|json|css|html|md|svg)$/;
const hits = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name === 'package-lock.json' || name === 'BUILD_SPEC.md') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (EXT.test(name) && readFileSync(full, 'utf8').includes(EM_DASH)) hits.push(full);
  }
}

walk(process.cwd());
if (hits.length) {
  console.error('Em dash found in:\n' + hits.join('\n'));
  process.exit(1);
}
