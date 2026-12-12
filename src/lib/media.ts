import { readdirSync, existsSync } from 'node:fs';
import { dirname, extname, join, basename } from 'node:path';

// Public URLs stay stable. Only siblings actually present in public are offered to the browser.
export function variantsFor(src: string): { avif?: string; webp?: string } {
  if (!/^\/(assets|projects)\/[\w./-]+$/i.test(src) || src.includes('..')) return {};
  const directory = join(process.cwd(), 'public', dirname(src));
  if (!existsSync(directory)) return {};
  const stem = basename(src, extname(src));
  const names = readdirSync(directory);
  function source(format: string) {
    const variants = names.flatMap(name => {
      if (!name.startsWith(stem + '-') || !name.endsWith('.' + format)) return [];
      const width = name.slice(stem.length + 1, -format.length - 1);
      return /^[1-9]\d*$/.test(width) ? [{ name, width: Number(width) }] : [];
    });
    const prefix = src.slice(0, src.lastIndexOf('/') + 1);
    if (variants.length) return variants.sort((a, b) => a.width - b.width)
      .map(({ name, width }) => `${prefix}${name} ${width}w`).join(', ');
    const name = stem + '.' + format;
    return names.includes(name) && src !== prefix + name ? prefix + name : undefined;
  }
  return { avif: source('avif'), webp: source('webp') };
}
