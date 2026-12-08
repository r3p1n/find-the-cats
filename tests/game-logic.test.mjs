import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { findCatAtPoint } from '../js/hitDetection.js';
import { pickRandomCats } from '../js/randomSelector.js';
import { buildCamouflagePalette, rgbToHsl, hslToHex } from '../js/colorPalette.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const levelsPath = path.join(__dirname, '..', 'data', 'levels.json');
const levelsData = JSON.parse(fs.readFileSync(levelsPath, 'utf-8'));

test('hitDetection: знаходить кота при кліку всередині радіуса та точно на межі', () => {
  const cats = [{ id: 'cat-1', x: 0.5, y: 0.5, radius: 30 }];
  const foundIds = new Set();

  const hitCenter = findCatAtPoint(0.5, 0.5, cats, foundIds, 1400, 900);
  assert.equal(hitCenter?.id, 'cat-1');

  const hitInside = findCatAtPoint((700 + 20) / 1400, 450 / 900, cats, foundIds, 1400, 900);
  assert.equal(hitInside?.id, 'cat-1');

  // Клік рівно на відстані radius (dx = 30, dy = 0)
  const hitEdge = findCatAtPoint((700 + 30) / 1400, 450 / 900, cats, foundIds, 1400, 900);
  assert.equal(hitEdge?.id, 'cat-1');
});

test('hitDetection: ігнорує кліки поза радіусом та вже знайдених котів', () => {
  const cats = [{ id: 'cat-1', x: 0.5, y: 0.5, radius: 30 }];

  const miss = findCatAtPoint((700 + 35) / 1400, 450 / 900, cats, new Set(), 1400, 900);
  assert.equal(miss, null);

  const alreadyFound = new Set(['cat-1']);
  const duplicate = findCatAtPoint(0.5, 0.5, cats, alreadyFound, 1400, 900);
  assert.equal(duplicate, null);
});

test('hitDetection: при перетині котів повертає першого не знайденого', () => {
  const cats = [
    { id: 'cat-first', x: 0.5, y: 0.5, radius: 35 },
    { id: 'cat-second', x: 0.51, y: 0.5, radius: 35 }
  ];
  const foundIds = new Set();

  const firstHit = findCatAtPoint(0.505, 0.5, cats, foundIds, 1400, 900);
  assert.equal(firstHit?.id, 'cat-first');

  foundIds.add('cat-first');
  const secondHit = findCatAtPoint(0.505, 0.5, cats, foundIds, 1400, 900);
  assert.equal(secondHit?.id, 'cat-second');
});

test('colorPalette: формує коректну hex-палітру та застосовує теплий тон на сірому фоні', () => {
  const hexRegex = /^#[0-9a-f]{6}$/;

  const grayPalette = buildCamouflagePalette(120, 120, 120);
  assert.match(grayPalette.bodyColor, hexRegex);
  assert.match(grayPalette.earColor, hexRegex);
  assert.match(grayPalette.stripeColor, hexRegex);

  // На майже сірому фоні насиченість має підніматися до теплого тону кімнати (hue ~ 28, sat ~ 28)
  const [h, s] = rgbToHsl(
    parseInt(grayPalette.bodyColor.slice(1, 3), 16),
    parseInt(grayPalette.bodyColor.slice(3, 5), 16),
    parseInt(grayPalette.bodyColor.slice(5, 7), 16)
  );
  assert.ok(Math.abs(h - 28) < 2, `Очікувався теплий hue ~28, отримано ${h}`);
  assert.ok(s >= 20, `Очікувалася підвищена насиченість, отримано ${s}`);

  // Перевірка зворотного перетворення HSL -> HEX
  assert.equal(hslToHex(0, 100, 50), '#ff0000');
});

test('pickRandomCats: обирає потрібну кількість, тримає межі 0..1 і генерує унікальні id', () => {
  const spots = levelsData.levels[0].spawnSpots;
  const picked = pickRandomCats(spots, 10, 0.04, 1700000000000);

  assert.equal(picked.length, 10);

  const uniqueIds = new Set(picked.map((c) => c.id));
  assert.equal(uniqueIds.size, 10);

  for (const cat of picked) {
    assert.ok(cat.x >= 0.04 && cat.x <= 0.96, `x поза межами: ${cat.x}`);
    assert.ok(cat.y >= 0.06 && cat.y <= 0.95, `y поза межами: ${cat.y}`);
  }
});

test('levels.json: містить валідний рівень і 50 коректних точок появи', () => {
  assert.ok(Array.isArray(levelsData.levels) && levelsData.levels.length >= 1);
  const level = levelsData.levels[0];

  assert.equal(typeof level.title, 'string');
  assert.equal(typeof level.image, 'string');
  assert.equal(level.catsPerRound, 10);
  assert.ok(Array.isArray(level.spawnSpots));
  assert.equal(level.spawnSpots.length, 50);

  for (const spot of level.spawnSpots) {
    assert.ok(spot.id && spot.name);
    assert.ok(spot.x >= 0 && spot.x <= 1, `Некоректний x у ${spot.id}`);
    assert.ok(spot.y >= 0 && spot.y <= 1, `Некоректний y у ${spot.id}`);
    assert.ok(spot.radius > 0, `Некоректний radius у ${spot.id}`);
  }
});