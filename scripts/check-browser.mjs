import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { publication } from './publication.mjs';
import { homeEntries, listedEntries } from '../src/lib/content/queries.ts';
import { contentUrl } from '../src/lib/content/routes.ts';

const root = resolve(import.meta.dirname, '../dist');
const base = 'https://preview.invalid';
const project = '/projects/pbr-texture-channel-compression/';
const deck = project + 'deck/';
const song = '/posts/unknown-mother-goose/';
const entries = [...publication().routes.values()];
for (const { data } of entries) {
  data.date = new Date(data.date);
  data.updated = new Date(data.updated);
}
const indexes = new Map([
  ['/', homeEntries(entries)], ['/archive/', listedEntries(entries)],
  ['/writing/', listedEntries(entries, 'writing')], ['/projects/', listedEntries(entries, 'projects')],
]);
const issues = [];
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });

// Serve just the build in memory. Third-party embeds cannot make this regression test flaky.
async function openPage(options = {}) {
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
  page.setDefaultTimeout(6000);
  page.on('pageerror', error => issues.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    const file = resolve(root, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(root + sep) || !existsSync(file)) {
      issues.push('Missing file: ' + url.pathname);
      return route.abort();
    }
    return route.fulfill({ path: file });
  });
  return page;
}

async function checkWidth(page, label) {
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 1, `${label} overflows by ${overflow}px`);
}

try {
  const page = await openPage();
  for (const [path, list] of indexes) {
    await page.goto(base + path);
    const links = await page.locator('main .content-card').evaluateAll(nodes => nodes.map(node => node.pathname));
    assert.deepEqual(links, list.map(contentUrl), path);
    assert.equal(new Set(links).size, links.length, path);
  }
  await page.goto(base + '/archive/');
  for (const filter of await page.locator('[data-filter]').all()) {
    const type = await filter.getAttribute('data-filter');
    await filter.click();
    const paths = await page.locator('.year a:visible').evaluateAll(nodes => nodes.map(node => node.pathname));
    assert.deepEqual(paths, listedEntries(entries).filter(e => !type || e.data.type === type).map(contentUrl));
  }
  await page.reload();
  assert.ok(await page.locator('[data-filter][aria-pressed="true"]').count());
  await page.goto(base + '/');
  const rows = page.locator('.works a');
  for (const row of await rows.all()) {
    await row.hover();
    const path = await row.getAttribute('href');
    assert.equal(await page.locator('aside a:visible').getAttribute('href'), path);
  }
  await rows.first().focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('aside a:visible').getAttribute('href'), await rows.nth(1).getAttribute('href'));
  await page.keyboard.press('Enter');
  await page.waitForURL(base + homeEntries(entries).map(contentUrl)[1]);
  await page.goBack();
  assert.equal(new URL(page.url()).pathname, '/');

  await page.goto(base + '/writing/archive-room/');
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.equal(await page.locator('.masthead').getAttribute('lang'), 'zh-CN');
  assert.match(await page.locator('.content-meta-detail').innerText(), /写作/);
  assert.ok(await page.locator('article').evaluate(el => el.clientWidth <= 760));
  assert.ok(!await page.locator('link[href*="/cg."]').count());
  await page.goto(base + project);
  assert.equal(await page.locator('link[href*="/cg."]').count(), 1);
  const bars = await page.locator('.metric-strip-item strong').allTextContents();
  assert.deepEqual(bars, entries.find(entry => contentUrl(entry) === project).data.comparison.values.map(item => '−' + item.percent.toFixed(2) + '%'));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => !!document.activeElement.closest('main')), 'Skip link should bypass navigation');
  const frame = page.locator('.project-deck iframe');
  await frame.scrollIntoViewIfNeeded();
  const slides = page.frameLocator('.project-deck iframe');
  await slides.locator('#slide-1.active').waitFor();
  assert.equal(await slides.locator('#play').textContent(), '播放');
  assert.ok((await frame.getAttribute('src')).endsWith('?mode=preview'));

  const mobile = await openPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await mobile.goto(base + '/');
  assert.ok(await mobile.locator('aside').isHidden());
  await mobile.locator(`.works a[href="${song}"]`).tap();
  await mobile.waitForURL(base + song);
  const cover = await mobile.locator('.content-cover img').evaluate(async img => {
    await img.decode();
    return img.currentSrc;
  });
  assert.match(cover, /\.(avif|webp)$/);
  await mobile.locator('.responsive-media img').first().scrollIntoViewIfNeeded();
  assert.equal(await mobile.locator('.responsive-media img').first().evaluate(img => img.currentSrc), cover);

  const manual = await openPage({ reducedMotion: 'no-preference' });
  await manual.goto(base + deck);
  await manual.locator('#slide-1.active').waitFor();
  assert.equal(await manual.locator('#play').textContent(), '播放');
  assert.equal(await manual.locator('h1').evaluate(el => getComputedStyle(el).opacity), '1');
  await manual.keyboard.press('ArrowRight');
  await manual.locator('#slide-2.active').waitFor();
  await manual.keyboard.press('End');
  await manual.locator('#slide-9.active').waitFor();
  await manual.goto(base + deck + '?mode=preview');
  await manual.locator('#slide-1.active').waitFor();
  assert.equal(await manual.locator('#play').textContent(), '暂停');

  const off = await openPage({ javaScriptEnabled: false });
  await off.goto(base + '/archive/');
  assert.equal(await off.locator('.year a:visible').count(), listedEntries(entries).length);
  await off.goto(base + '/');
  await off.locator(`.works a[href="${project}"]`).click();
  await off.waitForURL(base + project);
  assert.equal(await off.locator('a[href$=".mp4"]').count(), 3);
  await off.goto(base + deck);
  assert.equal(await off.locator('.slide:visible').count(), 9);
  assert.equal(await off.locator('.slide :is(h1,h2):visible').count(), 9);
  assert.equal(await off.locator('.deck-controls:visible').count(), 0);
  assert.equal(await off.locator('a[href$=".mp4"]').count(), 3);

  const widths = [320, 390, 768, 801, 1360];
  const pages = [...indexes.keys(), '/about/', song, project, '/posts/atri-review/'];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 850 });
    await off.setViewportSize({ width, height: 850 });
    await checkWidth(off, 'static deck ' + width);
    for (const path of pages) {
      await page.goto(base + path);
      await checkWidth(page, path + ' ' + width);
    }
  }
  assert.deepEqual(issues, []);
  console.log(`Browser checks passed: ${widths.length * (pages.length + 1)} layouts, navigation, preview, media, keyboard, touch, reduced motion and no JS.`);
} finally {
  await browser.close();
}
