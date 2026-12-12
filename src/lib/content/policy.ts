// Only states that can appear in the public repository are valid.
export const visibility = ['public', 'unlisted'] as const;
export const statuses = ['seeded', 'in-progress', 'finished', 'archived'] as const;
type Publication = { data: { visibility: string; status: string } };

export function isPublished({ data }: Publication) {
  return visibility.some(value => value === data.visibility)
    && statuses.some(value => value === data.status);
}

export function isListed(entry: Publication) {
  return isPublished(entry) && entry.data.visibility === 'public';
}
