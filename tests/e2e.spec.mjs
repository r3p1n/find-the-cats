import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer, stopStaticServer } from './helpers/static-server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function clickCatCenter(page, locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

test.describe('Гра «Знайди кота» — E2E сценарії', () => {
  let server;
  let baseUrl;

  test.beforeAll(async () => {
    const started = await startStaticServer(rootDir);
    server = started.server;
    baseUrl = started.url;
  });

  test.afterAll(async () => {
    await stopStaticServer(server);
  });

  test('клік по спрайту кота збільшує лічильник і не зараховується двічі', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

    const foundCount = page.locator('#found-count');
    const totalCount = page.locator('#total-count');

    await expect(foundCount).toHaveText('0', { timeout: 10000 });
    await expect(totalCount).toHaveText('10', { timeout: 10000 });

    const firstCat = page.locator('#cats-layer .cat-sprite').first();
    await expect(firstCat).toBeVisible({ timeout: 10000 });

    // Перший клік — зараховує кота
    await clickCatCenter(page, firstCat);
    await expect(foundCount).toHaveText('1', { timeout: 10000 });

    // Повторний клік по тому ж місцю — лічильник має лишатися 1
    await clickCatCenter(page, firstCat);
    await expect(foundCount).toHaveText('1', { timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });

  test('кнопка «Нова розстановка» скидає прогрес і рендерить котів наново', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

    const foundCount = page.locator('#found-count');
    const firstCat = page.locator('#cats-layer .cat-sprite').first();
    await expect(firstCat).toBeVisible({ timeout: 10000 });

    await clickCatCenter(page, firstCat);
    await expect(foundCount).toHaveText('1', { timeout: 10000 });

    await page.locator('#btn-reset').click();

    await expect(foundCount).toHaveText('0', { timeout: 10000 });
    await expect(page.locator('#cats-layer .cat-sprite')).toHaveCount(10, { timeout: 10000 });

    expect(pageErrors).toEqual([]);
  });

  test('кнопка «Підказка» активує індикатор підказки без помилок', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#cats-layer .cat-sprite').first()).toBeVisible({ timeout: 10000 });
    await page.locator('#btn-hint').click();

    const hintRing = page.locator('#hint-ring');
    await expect(hintRing).toBeAttached({ timeout: 10000 });
    expect(pageErrors).toEqual([]);
  });

  test('кнопки зуму змінюють та скидають масштаб сцени', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

    const wrapper = page.locator('#scene-wrapper');
    await expect(wrapper).toBeVisible({ timeout: 10000 });

    const readTransform = () => wrapper.evaluate((el) => el.style.transform);
    const parseScale = (transformStr) => {
      const match = transformStr.match(/scale\(([^)]+)\)/);
      return match ? Number(match[1]) : null;
    };

    await expect.poll(async () => parseScale(await readTransform()), { timeout: 5000 }).not.toBeNull();
    const initialTransform = await readTransform();
    const initialScale = parseScale(initialTransform);

    await page.locator('#zoom-in').click();
    await expect
      .poll(async () => {
        const currentScale = parseScale(await readTransform());
        return currentScale !== null && currentScale > initialScale;
      }, { timeout: 5000 })
      .toBe(true);
    const zoomedInScale = parseScale(await readTransform());

    await page.locator('#zoom-out').click();
    await expect
      .poll(async () => {
        const currentScale = parseScale(await readTransform());
        return currentScale !== null && currentScale < zoomedInScale;
      }, { timeout: 5000 })
      .toBe(true);

    await page.locator('#zoom-reset').click();
    await expect
      .poll(async () => await readTransform(), { timeout: 5000 })
      .toBe(initialTransform);

    expect(pageErrors).toEqual([]);
  });
});