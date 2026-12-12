import { getCollection, type CollectionEntry } from 'astro:content';
import { sections } from './content/routes';
import { homeEntries, listedEntries } from './content/queries';

export type ContentEntry = CollectionEntry<(typeof sections)[number]>;

export async function loadContent(): Promise<ContentEntry[]> {
  const groups = await Promise.all(sections.map(section => getCollection(section)));
  return groups.flat();
}

export async function getArchive(section?: ContentEntry['collection']) {
  return listedEntries(await loadContent(), section);
}

export async function getWorks() {
  return homeEntries(await loadContent());
}
