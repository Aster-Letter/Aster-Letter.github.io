import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { parse } from 'parse5';
import { indexRoutes, redirects } from '../src/lib/content/routes.ts';

function* elements(node) {
  if (node.tagName) yield [node.tagName, Object.fromEntries(node.attrs.map(a => [a.name, a.value]))];
  for (const child of node.childNodes ?? []) yield* elements(child);
}

export async function checkOutput(root, { routes, listed }) {
  const failures = [];
  const files = new Set((await readdir(root, { recursive: true })).map(p => p.split(sep).join('/')));
  const html = url => url.slice(1) + (url.endsWith('/') ? 'index.html' : '');
  const required = new Set([...indexRoutes, ...routes.keys(), ...Object.keys(redirects), '/404.html']);
  for (const { data } of routes.values()) {
    if (data.presentation) required.add(data.presentation.url);
  }
  for (const url of required) {
    if (!files.has(html(url))) failures.push(`Missing page: ${url}`);
  }

  if (!files.has('sitemap-index.xml')) failures.push('Missing sitemap index');
  const sitemap = new Set();
  for (const file of files) {
    if (/^sitemap-\d+\.xml$/.test(file)) {
      const xml = await readFile(join(root, file), 'utf8');
      for (const [, url] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) sitemap.add(new URL(url).pathname);
    }
    if (!file.endsWith('.html')) continue;
    const url = '/' + file.replace(/index\.html$/, '');
    const doc = parse(await readFile(join(root, file), 'utf8'), { scriptingEnabled: false });
    let noindex = false;
    let canonical;
    for (const [tag, a] of elements(doc)) {
      if (tag === 'meta' && a.name === 'robots' && /\bnoindex\b/i.test(a.content)) noindex = true;
      if (tag === 'link' && a.rel === 'canonical') canonical = new URL(a.href).pathname;
      const targets = [a.href, a.src, a.poster, a['data-src']];
      if (a.srcset) targets.push(...a.srcset.split(',').map(s => s.trim().split(/\s+/)[0]));
      for (const target of targets) {
        if (!target || /^(?:[a-z]+:|\/\/|#)/i.test(target)) continue;
        const dest = decodeURIComponent(new URL(target, 'https://local.invalid' + url).pathname);
        if (!files.has(html(dest))) failures.push(`Broken reference: ${url} → ${dest}`);
        if (indexRoutes.includes(url) && routes.has(dest) && !listed.has(dest)) {
          failures.push(`Unlisted entry linked by ${url}: ${dest}`);
        }
      }
    }
    const shouldHide = (routes.has(url) && !listed.has(url)) || url in redirects;
    if (shouldHide !== noindex && (shouldHide || listed.has(url))) failures.push(`Incorrect robots setting: ${url}`);
    if ((routes.has(url) || indexRoutes.includes(url) || url in redirects) && canonical !== (redirects[url] ?? url)) {
      failures.push(`Incorrect canonical URL: ${url}`);
    }
  }
  for (const url of listed) if (!sitemap.has(url)) failures.push(`Missing from sitemap: ${url}`);
  for (const url of sitemap) if (!listed.has(url)) failures.push(`Unexpected sitemap entry: ${url}`);
  return failures;
}
