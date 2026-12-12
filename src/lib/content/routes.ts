import { isPublished } from './policy.ts';

export const sections = ['posts', 'writing', 'projects', 'logs'] as const;
export const indexRoutes = ['/', '/archive/', '/writing/', '/projects/', '/about/'];
export const redirects = { '/projects/site-refactor-v1/': '/logs/site-refactor-v1/' };
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const routePattern = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)+$/;

type Entry = {
  collection: typeof sections[number];
  data: { slug: string; route?: string; visibility: string; status: string };
};

export function contentUrl({ collection, data }: Entry) {
  return data.route ?? `/${collection}/${data.slug}/`;
}

export function contentRoutes<T extends Entry>(entries: T[]) {
  const reserved = new Set([...indexRoutes, ...Object.keys(redirects), '/404/', '/500/']);
  const urls = new Map<string, T>();
  const ids = new Set<string>();
  for (const entry of entries) {
    const { slug, route } = entry.data;
    const id = `${entry.collection}/${slug}`;
    if (!isPublished(entry)) throw new Error(`Unpublishable content: ${id}`);
    if (typeof slug !== 'string' || !slugPattern.test(slug) ||
        (route !== undefined && (typeof route !== 'string' || !routePattern.test(route)))) {
      throw new Error(`Invalid slug or route: ${id}`);
    }
    if (ids.has(id)) throw new Error(`Duplicate content ID: ${id}`);
    ids.add(id);
    const url = contentUrl(entry);
    if (reserved.has(url) || urls.has(url)) throw new Error(`Route collision: ${url}`);
    urls.set(url, entry);
  }
  return urls;
}
