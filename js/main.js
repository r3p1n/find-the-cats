import { loadLevels } from './levelLoader.js';
import { Camera } from './camera.js';
import { findCatAtPoint } from './hitDetection.js';
import { UIManager } from './ui.js';
import { SoundManager } from './sound.js';

const SCENE_WIDTH = 1400;
const SCENE_HEIGHT = 900;

/**
 * Перемішує пул схованок (Фішер — Єйтс), обирає потрібну кількість
 * і додає помітне випадкове зміщення координат для кожної нової партії.
 */
function pickRandomCats(spots, count, jitter = 0.035) {
  const pool = [...spots];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, Math.min(count, pool.length)).map((spot, index) => {
    const offsetX = (Math.random() - 0.5) * 2 * jitter;
    const offsetY = (Math.random() - 0.5) * 2 * jitter;

    return {
      ...spot,
      id: `round-${Date.now()}-${index}-${spot.id}`,
      x: Math.min(0.96, Math.max(0.04, Number((spot.x + offsetX).toFixed(4)))),
      y: Math.min(0.95, Math.max(0.06, Number((spot.y + offsetY).toFixed(4))))
    };
  });
}

async function initGame() {
  const levels = await loadLevels('./data/levels.json?v=' + Date.now());
  const currentLevel = levels[0];

  const viewportEl = document.getElementById('viewport');
  const wrapperEl = document.getElementById('scene-wrapper');
  const sceneImgEl = document.getElementById('scene-image');

  const ui = new UIManager();
  const sound = new SoundManager();
  const camera = new Camera(viewportEl, wrapperEl, SCENE_WIDTH, SCENE_HEIGHT);

  const foundIds = new Set();
  let activeCats = [];

  function startLevel(level) {
    foundIds.clear();
    const spots = level.spawnSpots || level.cats || [];
    const count = level.catsPerRound || 10;
    const jitter = level.jitter ?? 0.035;
    activeCats = pickRandomCats(spots, count, jitter);

    sceneImgEl.src = level.image;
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
    startLevel(currentLevel);
  });

  document.getElementById('btn-play-again').addEventListener('click', () => {
    startLevel(currentLevel);
  });

  document.getElementById('zoom-in').addEventListener('click', () => camera.zoomCenter(1.25));
  document.getElementById('zoom-out').addEventListener('click', () => camera.zoomCenter(0.8));
  document.getElementById('zoom-reset').addEventListener('click', () => camera.fitToScreen());

  startLevel(currentLevel);
}

initGame().catch(console.error);