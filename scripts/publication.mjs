import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
import { isListed } from '../src/lib/content/policy.ts';
import { contentRoutes, indexRoutes, sections } from '../src/lib/content/routes.ts';

export function parseFrontmatter(source) {
  const match = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(source);
  if (!match) throw new Error('Missing front matter');
  return parse(match[1]);
}

// Node-side checks run before Astro and must also catch files a loader might deduplicate.
export function publication(root = resolve(import.meta.dirname, '..')) {
  const entries = [];
  for (const collection of sections) {
    const dir = join(root, 'src/content', collection);
    for (const file of readdirSync(dir, { recursive: true })) {
      if (!/\.mdx?$/.test(file)) continue;
      try {
        const data = parseFrontmatter(readFileSync(join(dir, file), 'utf8'));
        entries.push({ collection, data });
      } catch (error) {
        throw new Error(`${collection}/${file}: ${error.message}`);
      }
    }
  }
  const routes = contentRoutes(entries);
  const listed = new Set(indexRoutes);
  for (const [url, entry] of routes) {
    if (existsSync(join(root, 'public', url, 'index.html'))) {
      throw new Error(`Content conflicts with a static page: ${url}`);
    }
    if (isListed(entry)) listed.add(url);
  }
  return { routes, listed };
}
