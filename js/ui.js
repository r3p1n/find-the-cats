export class UIManager {
  constructor() {
    this.titleEl = document.getElementById('level-title');
    this.foundCountEl = document.getElementById('found-count');
    this.totalCountEl = document.getElementById('total-count');
    this.catsListEl = document.getElementById('cats-list');
    this.catsLayerEl = document.getElementById('cats-layer');
    this.markersLayerEl = document.getElementById('markers-layer');
    this.hintRingEl = document.getElementById('hint-ring');
    this.winModalEl = document.getElementById('win-modal');
    this.soundBtnEl = document.getElementById('btn-sound');
    this.levelSelectEl = document.getElementById('level-select');
  }

  setLevels(levels, activeIndex = 0) {
    if (!this.levelSelectEl) return;

    this.levelSelectEl.innerHTML = levels
      .map((level, index) => `<option value="${index}">${index + 1}. ${level.title}</option>`)
      .join('');
    this.setActiveLevelIndex(activeIndex);
  }

  setActiveLevelIndex(index) {
    if (!this.levelSelectEl) return;
    this.levelSelectEl.value = String(index);
  }

  initLevel(title, cats) {
    this.titleEl.textContent = title;
    this.foundCountEl.textContent = '0';
    this.totalCountEl.textContent = String(cats.length);
    this.markersLayerEl.innerHTML = '';
    this.hideWinModal();
    this.hintRingEl.classList.remove('active');

    this._renderCatsOnScene(cats);

    this.catsListEl.innerHTML = cats
      .map(
        (cat) => `
        <div class="cat-chip" data-cat-id="${cat.id}">
          <span>🐾</span>
          <span>${cat.name}</span>
        </div>`
      )
      .join('');
  }

  _renderCatsOnScene(cats) {
    this.catsLayerEl.innerHTML = cats
      .map((cat) => {
        const scale = cat.scale ?? 0.64;
        const rotation = cat.rotation ?? 0;
        const opacity = cat.opacity ?? 0.82;
        const body = cat.bodyColor ?? '#4a5568';
        const ear = cat.earColor ?? '#a0aec0';
        const stripe = cat.stripeColor ?? '#1a202c';

        return `
          <div
            class="cat-sprite"
            data-sprite-id="${cat.id}"
            style="
              left: ${cat.x * 100}%;
              top: ${cat.y * 100}%;
              opacity: ${opacity};
              transform: translate(-50%, -50%) rotate(${rotation}deg) scale(${scale});
            "
          >
            <svg viewBox="-32 -32 64 64" width="64" height="64" overflow="visible">
              <path d="M13,13 Q25,6 22,-5" fill="none" stroke="${body}" stroke-width="5.5" stroke-linecap="round"/>
              <ellipse cx="0" cy="10" rx="17" ry="13" fill="${body}"/>
              <polygon points="-15,-9 -10,-24 -2,-13" fill="${body}"/>
              <polygon points="15,-9 10,-24 2,-13" fill="${body}"/>
              <polygon points="-12,-11 -9,-20 -4,-13" fill="${ear}" opacity="0.6"/>
              <polygon points="12,-11 9,-20 4,-13" fill="${ear}" opacity="0.6"/>
              <circle cx="0" cy="-3" r="15" fill="${body}"/>
              <path d="M-7,-13 L-3.5,-7 M0,-15 L0,-8 M7,-13 L3.5,-7" stroke="${stripe}" stroke-width="2" stroke-linecap="round"/>
              <path d="M-9,-3 Q-6,-1 -3,-3 M3,-3 Q6,-1 9,-3" fill="none" stroke="${stripe}" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>
              <polygon points="-2,1 2,1 0,3.2" fill="${ear}" opacity="0.75"/>
            </svg>
          </div>
        `;
      })
      .join('');
  }

  markCatFound(cat, foundTotal) {
    this.foundCountEl.textContent = String(foundTotal);

    const chip = this.catsListEl.querySelector(`[data-cat-id="${cat.id}"]`);
    if (chip) chip.classList.add('found');

    const sprite = this.catsLayerEl.querySelector(`[data-sprite-id="${cat.id}"]`);
    if (sprite) sprite.classList.add('revealed');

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
    void this.hintRingEl.offsetWidth;
    this.hintRingEl.classList.add('active');
  }

  showWinModal() {
    setTimeout(() => {
      this.winModalEl.classList.remove('hidden');
    }, 550);
  }

  hideWinModal() {
    this.winModalEl.classList.add('hidden');
  }

  updateSoundIcon(enabled) {
    this.soundBtnEl.textContent = enabled ? '🔊' : '🔇';
  }
}