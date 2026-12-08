import { loadLevels } from './levelLoader.js';
import { Camera } from './camera.js';
import { findCatAtPoint } from './hitDetection.js';
import { UIManager } from './ui.js';
import { SoundManager } from './sound.js';

const SCENE_WIDTH = 1400;
const SCENE_HEIGHT = 900;

async function initGame() {
  const levels = await loadLevels();
  const currentLevel = levels[0];

  const viewportEl = document.getElementById('viewport');
  const wrapperEl = document.getElementById('scene-wrapper');
  const sceneImgEl = document.getElementById('scene-image');

  const ui = new UIManager();
  const sound = new SoundManager();
  const camera = new Camera(viewportEl, wrapperEl, SCENE_WIDTH, SCENE_HEIGHT);

  const foundIds = new Set();

  function startLevel(level) {
    foundIds.clear();
    sceneImgEl.src = level.image;
    ui.initLevel(level);
    camera.fitToScreen();
  }

  camera.onSceneClick = (normX, normY) => {
    const cat = findCatAtPoint(
      normX,
      normY,
      currentLevel.cats,
      foundIds,
      SCENE_WIDTH,
      SCENE_HEIGHT
    );

    if (cat) {
      foundIds.add(cat.id);
      sound.playFound();
      ui.markCatFound(cat, foundIds.size);

      if (foundIds.size === currentLevel.cats.length) {
        sound.playWin();
        ui.showWinModal();
      }
    }
  };

  document.getElementById('btn-hint').addEventListener('click', () => {
    const remaining = currentLevel.cats.filter((c) => !foundIds.has(c.id));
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
