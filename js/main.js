import { loadLevels } from './levelLoader.js';
import { Camera } from './camera.js';
import { findCatAtPoint } from './hitDetection.js';
import { UIManager } from './ui.js';
import { SoundManager } from './sound.js';
import { createBackgroundColorSampler } from './colorSampler.js';

const SCENE_WIDTH = 1400;
const SCENE_HEIGHT = 900;

function pickRandomCats(spots, count, jitter = 0.035, colorSampler = null) {
  const pool = [...spots];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, Math.min(count, pool.length)).map((spot, index) => {
    const offsetX = (Math.random() - 0.5) * 2 * jitter;
    const offsetY = (Math.random() - 0.5) * 2 * jitter;
    const x = Math.min(0.96, Math.max(0.04, Number((spot.x + offsetX).toFixed(4))));
    const y = Math.min(0.95, Math.max(0.06, Number((spot.y + offsetY).toFixed(4))));

    const autoColors = colorSampler ? colorSampler(x, y) : null;

    return {
      ...spot,
      id: `round-${Date.now()}-${index}-${spot.id}`,
      x,
      y,
      bodyColor: autoColors?.bodyColor ?? spot.bodyColor ?? '#4a5568',
      earColor: autoColors?.earColor ?? spot.earColor ?? '#718096',
      stripeColor: autoColors?.stripeColor ?? spot.stripeColor ?? '#2d3748'
    };
  });
}

function ensureImageLoaded(imgEl, src) {
  return new Promise((resolve) => {
    if (imgEl.getAttribute('src') === src && imgEl.complete && imgEl.naturalWidth > 0) {
      resolve();
      return;
    }
    const onLoad = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      imgEl.removeEventListener('load', onLoad);
      imgEl.removeEventListener('error', onError);
    };
    imgEl.addEventListener('load', onLoad);
    imgEl.addEventListener('error', onError);
    imgEl.src = src;
  });
}

async function initGame() {
  const levels = await loadLevels('./data/levels.json?v=' + Date.now());
  if (!Array.isArray(levels) || levels.length === 0) {
    throw new Error('Не вдалося завантажити рівні з data/levels.json');
  }

  let currentLevelIndex = 0;

  const viewportEl = document.getElementById('viewport');
  const wrapperEl = document.getElementById('scene-wrapper');
  const sceneImgEl = document.getElementById('scene-image');

  const ui = new UIManager();
  const sound = new SoundManager();
  const camera = new Camera(viewportEl, wrapperEl, SCENE_WIDTH, SCENE_HEIGHT);

  const foundIds = new Set();
  let activeCats = [];
  let colorSampler = null;

  ui.setLevels(levels, currentLevelIndex);

  async function startLevel(index = currentLevelIndex) {
    const safeIndex = ((index % levels.length) + levels.length) % levels.length;
    currentLevelIndex = safeIndex;
    const level = levels[currentLevelIndex];

    foundIds.clear();
    await ensureImageLoaded(sceneImgEl, level.image);
    colorSampler = createBackgroundColorSampler(sceneImgEl);

    const spots = level.spawnSpots || level.cats || [];
    const count = level.catsPerRound || 10;
    const jitter = level.jitter ?? 0.035;
    activeCats = pickRandomCats(spots, count, jitter, colorSampler);

    ui.setActiveLevelIndex(currentLevelIndex);
    ui.initLevel(level.title, activeCats);
    camera.fitToScreen();
  }

  camera.onSceneClick = (normX, normY) => {
    const cat = findCatAtPoint(
      normX,
      normY,
      activeCats,
      foundIds,
      SCENE_WIDTH,
      SCENE_HEIGHT
    );

    if (cat) {
      foundIds.add(cat.id);
      sound.playFound();
      ui.markCatFound(cat, foundIds.size);

      if (foundIds.size === activeCats.length) {
        sound.playWin();
        ui.showWinModal();
      }
    }
  };

  const levelSelectEl = document.getElementById('level-select');
  if (levelSelectEl) {
    levelSelectEl.addEventListener('change', (e) => {
      const nextIndex = Number(e.target.value);
      if (!Number.isNaN(nextIndex)) {
        startLevel(nextIndex);
      }
    });
  }

  const nextLevelBtn = document.getElementById('btn-next-level');
  if (nextLevelBtn) {
    nextLevelBtn.addEventListener('click', () => {
      startLevel(currentLevelIndex + 1);
    });
  }

  document.getElementById('btn-hint').addEventListener('click', () => {
    const remaining = activeCats.filter((c) => !foundIds.has(c.id));
    if (remaining.length === 0) return;
    const target = remaining[Math.floor(Math.random() * remaining.length)];
    sound.playHint();
    camera.focusOn(target.x, target.y);
    ui.showHint(target);
  });

  document.getElementById('btn-sound').addEventListener('click', () => {
    const isEnabled = sound.toggle();
    ui.updateSoundIcon(isEnabled);
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    startLevel(currentLevelIndex);
  });

  document.getElementById('btn-play-again').addEventListener('click', () => {
    startLevel(currentLevelIndex + 1);
  });

  document.getElementById('zoom-in').addEventListener('click', () => camera.zoomCenter(1.25));
  document.getElementById('zoom-out').addEventListener('click', () => camera.zoomCenter(0.8));
  document.getElementById('zoom-reset').addEventListener('click', () => camera.fitToScreen());

  await startLevel(currentLevelIndex);
}

initGame().catch(console.error);