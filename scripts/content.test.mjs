import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontmatter, publication } from './publication.mjs';
import { contentRoutes, contentUrl } from '../src/lib/content/routes.ts';
import { homeEntries, listedEntries } from '../src/lib/content/queries.ts';

const entry = (slug, data = {}, collection = 'posts') => ({
  collection, data: { slug, date: new Date('2026-01-01'), visibility: 'public', status: 'finished', ...data },
});

test('parse YAML, reject draft and private independently of quotes and comments', () => {
  for (const line of ['visibility: "private"', 'visibility: private # local', "status: 'draft'", 'status: draft # early']) {
    const data = parseFrontmatter(`---\r\n${line}\r\n---\r\nvisibility: public`);
    assert.throws(() => contentRoutes([entry('example', data)]), /Unpublishable/);
  }
  assert.equal(parseFrontmatter('---\nslug: sample\n---\nstatus: draft').status, undefined);
});

test('unlisted has a direct URL but is absent from all indexes', () => {
  const entries = [entry('test', { route: '/tests/preview/', visibility: 'unlisted' })];
  assert.ok(contentRoutes(entries).has('/tests/preview/'));
  assert.deepEqual(listedEntries(entries), []);
  assert.deepEqual(homeEntries(entries), []);
});

test('reserve static and legacy paths, and reject duplicate URLs and duplicate collection slugs', () => {
  for (const route of ['/about/', '/projects/site-refactor-v1/', '/projects//bad/']) {
    assert.throws(() => contentRoutes([entry('one', { route })]));
  }
  assert.throws(() => contentRoutes([entry('a'), entry('b', { route: '/posts/a/' })]), /collision/);
  assert.throws(() => contentRoutes([entry('a'), entry('a', { route: '/second/' })]), /Duplicate/);
});

test('sort by meaningful update then stable URL, with no featured duplicates or logs at home', () => {
  const entries = [entry('b'), entry('a', { featured: true }), entry('change', {}, 'logs'),
    entry('later', { updated: new Date('2026-02-01') }, 'projects')];
  assert.deepEqual(homeEntries(entries).map(contentUrl), ['/projects/later/', '/posts/a/', '/posts/b/']);
  assert.equal(listedEntries(entries).length, 4);
  assert.deepEqual(listedEntries(entries, 'projects'), [entries[3]]);
  assert.deepEqual(homeEntries([]), []);
});

test('retain URLs published before the content router migration', () => {
  const { routes } = publication();
  for (const path of [
    'posts/kaf-kakizaki-encounter', 'writing/archive-room', 'posts/ace-combat-7', 'posts/atri-review',
    'posts/chronicle-of-scarlet', 'posts/touhou-mystia-izakaya', 'posts/unknown-mother-goose',
    'logs/jekyll-v1-refactor-start', 'logs/site-refactor-v1', 'projects/pbr-texture-channel-compression',
    'tests/external-link-preview',
  ]) assert.ok(routes.has('/' + path + '/'), path);
});
