import type { ContentEntry } from '../content';
import { isListed } from './policy.ts';
import { contentUrl } from './routes.ts';

export function displayDate(entry: ContentEntry) {
  return entry.data.updated ?? entry.data.date;
}

export function listedEntries(entries: ContentEntry[], section?: ContentEntry['collection']) {
  return entries
    .filter(entry => isListed(entry) && (!section || entry.collection === section))
    .sort((a, b) => displayDate(b).getTime() - displayDate(a).getTime()
      || contentUrl(a).localeCompare(contentUrl(b), 'en'));
}

export function homeEntries(entries: ContentEntry[]) {
  return listedEntries(entries).filter(entry => entry.collection !== 'logs');
}
