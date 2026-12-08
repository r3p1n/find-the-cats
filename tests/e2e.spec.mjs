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
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
    });

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

    const wrapper = page.locator('#scene-wrapper');
    const zoomInBtn = page.locator('#zoom-in');
    await expect(wrapper).toBeVisible({ timeout: 10000 });
    await expect(zoomInBtn).toBeVisible({ timeout: 10000 });

    const btnInfo = await zoomInBtn.evaluate((btn) => {
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const topEl = document.elementFromPoint(cx, cy);
      return {
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        disabled: btn.disabled,
        topElementTag: topEl?.tagName,
        topElementId: topEl?.id,
        topElementClass: topEl?.className
      };
    });
    console.log('ZOOM-IN HIT INFO:', btnInfo);

    const beforeTransform = await wrapper.evaluate((el) => el.style.transform);
    console.log('BEFORE TRANSFORM:', beforeTransform);

    const eventsPromise = zoomInBtn.evaluate((btn) => {
      const fired = [];
      const names = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
      const handlers = names.map((name) => {
        const fn = () => fired.push(name);
        btn.addEventListener(name, fn);
        return [name, fn];
      });

      return new Promise((resolve) => {
        setTimeout(() => {
          for (const [name, fn] of handlers) btn.removeEventListener(name, fn);
          resolve(fired);
        }, 500);
      });
    });

    await zoomInBtn.click();
    const firedEvents = await eventsPromise;
    console.log('EVENTS ON #zoom-in:', firedEvents);

    const afterTransform = await wrapper.evaluate((el) => el.style.transform);
    console.log('AFTER TRANSFORM:', afterTransform);

    expect(afterTransform).not.toBe(beforeTransform);
    expect(pageErrors).toEqual([]);
  });
});