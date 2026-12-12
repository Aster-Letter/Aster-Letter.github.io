import { rm } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const removable = ['dist', '.astro', '.playwright-cli', 'output', '_site'];

for (const relativePath of removable) {
  const target = resolve(repositoryRoot, relativePath);
  if (!target.startsWith(`${repositoryRoot}${sep}`)) {
    throw new Error(`Refusing to clean path outside repository: ${target}`);
  }

  await rm(target, { recursive: true, force: true });
  console.log(`cleaned ${relativePath}`);
}
