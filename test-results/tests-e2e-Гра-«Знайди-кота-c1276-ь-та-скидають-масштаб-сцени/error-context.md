# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests/e2e.spec.mjs >> Гра «Знайди кота» — E2E сценарії >> кнопки зуму змінюють та скидають масштаб сцени
- Location: tests/e2e.spec.mjs:90:3

# Error details

```
Error: expect(received).not.toBe(expected) // Object.is equality

Expected: not "translate(186.711px, 18.6px) scale(0.647556)"
```

# Test source

```ts
  46  |     await expect(foundCount).toHaveText('1', { timeout: 10000 });
  47  | 
  48  |     // Повторний клік по тому ж місцю — лічильник має лишатися 1
  49  |     await clickCatCenter(page, firstCat);
  50  |     await expect(foundCount).toHaveText('1', { timeout: 10000 });
  51  | 
  52  |     expect(pageErrors).toEqual([]);
  53  |   });
  54  | 
  55  |   test('кнопка «Нова розстановка» скидає прогрес і рендерить котів наново', async ({ page }) => {
  56  |     const pageErrors = [];
  57  |     page.on('pageerror', (err) => pageErrors.push(err));
  58  | 
  59  |     await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  60  | 
  61  |     const foundCount = page.locator('#found-count');
  62  |     const firstCat = page.locator('#cats-layer .cat-sprite').first();
  63  |     await expect(firstCat).toBeVisible({ timeout: 10000 });
  64  | 
  65  |     await clickCatCenter(page, firstCat);
  66  |     await expect(foundCount).toHaveText('1', { timeout: 10000 });
  67  | 
  68  |     await page.locator('#btn-reset').click();
  69  | 
  70  |     await expect(foundCount).toHaveText('0', { timeout: 10000 });
  71  |     await expect(page.locator('#cats-layer .cat-sprite')).toHaveCount(10, { timeout: 10000 });
  72  | 
  73  |     expect(pageErrors).toEqual([]);
  74  |   });
  75  | 
  76  |   test('кнопка «Підказка» активує індикатор підказки без помилок', async ({ page }) => {
  77  |     const pageErrors = [];
  78  |     page.on('pageerror', (err) => pageErrors.push(err));
  79  | 
  80  |     await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  81  | 
  82  |     await expect(page.locator('#cats-layer .cat-sprite').first()).toBeVisible({ timeout: 10000 });
  83  |     await page.locator('#btn-hint').click();
  84  | 
  85  |     const hintRing = page.locator('#hint-ring');
  86  |     await expect(hintRing).toBeAttached({ timeout: 10000 });
  87  |     expect(pageErrors).toEqual([]);
  88  |   });
  89  | 
  90  |   test('кнопки зуму змінюють та скидають масштаб сцени', async ({ page }) => {
  91  |     const pageErrors = [];
  92  |     page.on('pageerror', (err) => pageErrors.push(err));
  93  |     page.on('console', (msg) => {
  94  |       if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
  95  |     });
  96  | 
  97  |     await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  98  | 
  99  |     const wrapper = page.locator('#scene-wrapper');
  100 |     const zoomInBtn = page.locator('#zoom-in');
  101 |     await expect(wrapper).toBeVisible({ timeout: 10000 });
  102 |     await expect(zoomInBtn).toBeVisible({ timeout: 10000 });
  103 | 
  104 |     const btnInfo = await zoomInBtn.evaluate((btn) => {
  105 |       const r = btn.getBoundingClientRect();
  106 |       const cx = r.left + r.width / 2;
  107 |       const cy = r.top + r.height / 2;
  108 |       const topEl = document.elementFromPoint(cx, cy);
  109 |       return {
  110 |         rect: { left: r.left, top: r.top, width: r.width, height: r.height },
  111 |         disabled: btn.disabled,
  112 |         topElementTag: topEl?.tagName,
  113 |         topElementId: topEl?.id,
  114 |         topElementClass: topEl?.className
  115 |       };
  116 |     });
  117 |     console.log('ZOOM-IN HIT INFO:', btnInfo);
  118 | 
  119 |     const beforeTransform = await wrapper.evaluate((el) => el.style.transform);
  120 |     console.log('BEFORE TRANSFORM:', beforeTransform);
  121 | 
  122 |     const eventsPromise = zoomInBtn.evaluate((btn) => {
  123 |       const fired = [];
  124 |       const names = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
  125 |       const handlers = names.map((name) => {
  126 |         const fn = () => fired.push(name);
  127 |         btn.addEventListener(name, fn);
  128 |         return [name, fn];
  129 |       });
  130 | 
  131 |       return new Promise((resolve) => {
  132 |         setTimeout(() => {
  133 |           for (const [name, fn] of handlers) btn.removeEventListener(name, fn);
  134 |           resolve(fired);
  135 |         }, 500);
  136 |       });
  137 |     });
  138 | 
  139 |     await zoomInBtn.click();
  140 |     const firedEvents = await eventsPromise;
  141 |     console.log('EVENTS ON #zoom-in:', firedEvents);
  142 | 
  143 |     const afterTransform = await wrapper.evaluate((el) => el.style.transform);
  144 |     console.log('AFTER TRANSFORM:', afterTransform);
  145 | 
> 146 |     expect(afterTransform).not.toBe(beforeTransform);
      |                                ^ Error: expect(received).not.toBe(expected) // Object.is equality
  147 |     expect(pageErrors).toEqual([]);
  148 |   });
  149 | });
```