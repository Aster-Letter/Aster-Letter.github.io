import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, relative, resolve, sep } from 'node:path';
import { publication } from './publication.mjs';
import { checkOutput } from './check-output.mjs';

const manifest = publication();
const repoRoot = resolve(import.meta.dirname, '..');
const checkDist = process.argv.includes('--dist');
const roots = checkDist ? ['dist'] : ['.github', 'docs/site', 'src', 'public'];
const standaloneFiles = checkDist ? [] : ['AGENTS.md', 'README.md', 'astro.config.mjs', 'package.json'];
const textExtensions = new Set(['.astro', '.css', '.html', '.js', '.json', '.md', '.mdx', '.mjs', '.ts', '.txt', '.xml']);
const forbiddenFiles = new Set(['.pdf', '.prproj', '.srt', '.vtt', '.wav']);
const forbiddenNames = new Set(['public-project.json']);
const rasterExtensions = new Set(['.avif', '.gif', '.jpg', '.jpeg', '.png', '.webp']);
const maxRasterBytes = 3 * 1024 * 1024;
const forbiddenPatterns = [
  [/\bPB\d{8}\b/giu, 'student identifier'],
  [/(?:学号|院系|student\s*id|department)\s*[:：]/giu, 'identity field'],
  [/[A-Za-z]:[\\/](?:Users|Program-personal|Workplace_Personal|Storage)[\\/]/gu, 'absolute Windows path'],
  [/(?:^|["'\s])\/(?:Users|home)\/[^\s"']+/gmu, 'absolute Unix path'],
  [/(?:^|[\\/])\.private(?:[\\/]|$)/gmu, 'private directory reference'],
];

async function walk(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...await walk(path));
    else found.push(path);
  }
  return found;
}

const failures = [];
for (const root of roots) {
  const absoluteRoot = join(repoRoot, root);
  try {
    if (!(await stat(absoluteRoot)).isDirectory()) continue;
  } catch {
    failures.push(`Missing required check root: ${root}`);
    continue;
  }

  for (const path of await walk(absoluteRoot)) {
    const rel = relative(repoRoot, path).split(sep).join('/');
    const extension = extname(path).toLowerCase();
    if (rasterExtensions.has(extension) && (await stat(path)).size > maxRasterBytes) {
      failures.push(`Published raster exceeds 3 MiB budget: ${rel}`);
    }
    if (forbiddenFiles.has(extension)) failures.push(`Forbidden public file type: ${rel}`);
    if (forbiddenNames.has(rel.split('/').at(-1)?.toLowerCase())) failures.push(`Forbidden migration-input file: ${rel}`);
    if (!textExtensions.has(extension)) continue;
    const text = await readFile(path, 'utf8');
    for (const [pattern, label] of forbiddenPatterns) {
      pattern.lastIndex = 0;
      if (pattern.test(text)) failures.push(`${label} found in ${rel}`);
    }
  }
}

for (const rel of standaloneFiles) {
  const text = await readFile(join(repoRoot, rel), 'utf8');
  for (const [pattern, label] of forbiddenPatterns) {
    pattern.lastIndex = 0;
    if (pattern.test(text)) failures.push(`${label} found in ${rel}`);
  }
}

if (checkDist) failures.push(...await checkOutput(join(repoRoot, 'dist'), manifest));

if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exit(1);
}

console.log(checkDist ? 'Built-site privacy and route checks passed.' : 'Source content and privacy checks passed.');
