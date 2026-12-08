export class UIManager {
  constructor() {
    this.titleEl = document.getElementById('level-title');
    this.foundCountEl = document.getElementById('found-count');
    this.totalCountEl = document.getElementById('total-count');
    this.catsListEl = document.getElementById('cats-list');
    this.markersLayerEl = document.getElementById('markers-layer');
    this.hintRingEl = document.getElementById('hint-ring');
    this.winModalEl = document.getElementById('win-modal');
    this.soundBtnEl = document.getElementById('btn-sound');
  }

  initLevel(level) {
    this.titleEl.textContent = level.title;
    this.foundCountEl.textContent = '0';
    this.totalCountEl.textContent = String(level.cats.length);
    this.markersLayerEl.innerHTML = '';
    this.winModalEl.classList.add('hidden');
    this.hintRingEl.classList.remove('active');

    this.catsListEl.innerHTML = level.cats
      .map(
        (cat) => `
        <div class="cat-chip" data-cat-id="${cat.id}">
          <span>🐾</span>
          <span>${cat.name}</span>
        </div>`
      )
      .join('');
  }

  markCatFound(cat, foundTotal) {
    this.foundCountEl.textContent = String(foundTotal);

    const chip = this.catsListEl.querySelector(`[data-cat-id="${cat.id}"]`);
    if (chip) chip.classList.add('found');

    const marker = document.createElement('div');
    marker.className = 'found-marker';
    marker.style.left = `${cat.x * 100}%`;
    marker.style.top = `${cat.y * 100}%`;
    const size = cat.radius * 2.1;
    marker.style.width = `${size}px`;
    marker.style.height = `${size}px`;
    this.markersLayerEl.appendChild(marker);

    const heart = document.createElement('div');
    heart.className = 'floating-heart';
    heart.textContent = '💛';
    heart.style.left = `${cat.x * 100}%`;
    heart.style.top = `${cat.y * 100}%`;
    this.markersLayerEl.appendChild(heart);
    setTimeout(() => heart.remove(), 1000);
  }

  showHint(cat) {
    this.hintRingEl.style.left = `${cat.x * 100}%`;
    this.hintRingEl.style.top = `${cat.y * 100}%`;
    this.hintRingEl.classList.remove('active');
    void this.hintRingEl.offsetWidth; // перезапуск CSS-анімації
    this.hintRingEl.classList.add('active');
  }

  showWinModal() {
    setTimeout(() => {
      this.winModalEl.classList.remove('hidden');
    }, 550);
  }

  updateSoundIcon(enabled) {
    this.soundBtnEl.textContent = enabled ? '🔊' : '🔇';
  }
}
