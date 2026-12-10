#!/usr/bin/env node
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = resolve(root, 'src/data');
mkdirSync(dataDir, { recursive: true });

const sources = [
  ['../agent-roles/dist/roles.json', 'roles.json'],
  ['../ai-theories/dist/theories.json', 'theories.json'],
  ['../ai-ecosystem/dist/projects.json', 'projects.json'],
];

for (const [relSrc, destName] of sources) {
  const src = resolve(root, relSrc);
  const dest = resolve(dataDir, destName);
  copyFileSync(src, dest);
  console.log(`Synced ${destName}`);
}
