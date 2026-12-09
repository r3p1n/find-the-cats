export class Camera {
  constructor(viewportEl, wrapperEl, sceneWidth, sceneHeight) {
    this.viewport = viewportEl;
    this.wrapper = wrapperEl;
    this.sceneWidth = sceneWidth;
    this.sceneHeight = sceneHeight;

    this.scale = 1;
    this.minScale = 0.5;
    this.maxScale = 2.6;
    this.x = 0;
    this.y = 0;

    this.isDragging = false;
    this.dragMoved = false;
    this.startX = 0;
    this.startY = 0;

    this.onSceneClick = null;

    this._bindEvents();
    this.fitToScreen();
  }

  fitToScreen() {
    const vw = this.viewport.clientWidth;
    const vh = this.viewport.clientHeight;
    const scaleX = vw / this.sceneWidth;
    const scaleY = vh / this.sceneHeight;
    this.scale = Math.min(scaleX, scaleY) * 0.94;
    this.minScale = Math.min(0.45, this.scale * 0.8);

    this.x = (vw - this.sceneWidth * this.scale) / 2;
    this.y = (vh - this.sceneHeight * this.scale) / 2;
    this._applyTransform();
  }

  zoomAt(factor, centerX, centerY) {
    const newScale = Math.min(this.maxScale, Math.max(this.minScale, this.scale * factor));
    const ratio = newScale / this.scale;

    this.x = centerX - (centerX - this.x) * ratio;
    this.y = centerY - (centerY - this.y) * ratio;
    this.scale = newScale;
    this._clamp();
    this._applyTransform();
  }

  zoomCenter(factor) {
    const rect = this.viewport.getBoundingClientRect();
    this.zoomAt(factor, rect.width / 2, rect.height / 2);
  }

  focusOn(normX, normY) {
    const vw = this.viewport.clientWidth;
    const vh = this.viewport.clientHeight;
    const targetScale = Math.max(this.scale, 1.15);
    this.scale = Math.min(this.maxScale, targetScale);
    this.x = vw / 2 - normX * this.sceneWidth * this.scale;
    this.y = vh / 2 - normY * this.sceneHeight * this.scale;
    this._clamp();
    this._applyTransform();
  }

  _clamp() {
    const vw = this.viewport.clientWidth;
    const vh = this.viewport.clientHeight;
    const sw = this.sceneWidth * this.scale;
    const sh = this.sceneHeight * this.scale;
    const margin = 120;

    if (sw <= vw) {
      this.x = (vw - sw) / 2;
    } else {
      this.x = Math.min(margin, Math.max(vw - sw - margin, this.x));
    }

    if (sh <= vh) {
      this.y = (vh - sh) / 2;
    } else {
      this.y = Math.min(margin, Math.max(vh - sh - margin, this.y));
    }
  }

  _applyTransform() {
    this.wrapper.style.transform = `translate(${this.x}px, ${this.y}px) scale(${this.scale})`;
  }

  _bindEvents() {
    this.viewport.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target instanceof Element && e.target.closest('button, .btn-zoom, .controls, .zoom-controls')) {
        return;
      }

      this.isDragging = true;
      this.dragMoved = false;
      this.startX = e.clientX - this.x;
      this.startY = e.clientY - this.y;
      this.viewport.setPointerCapture(e.pointerId);
    });

    this.viewport.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const nextX = e.clientX - this.startX;
      const nextY = e.clientY - this.startY;
      if (Math.hypot(nextX - this.x, nextY - this.y) > 4) {
        this.dragMoved = true;
      }
      this.x = nextX;
      this.y = nextY;
      this._clamp();
      this._applyTransform();
    });

    this.viewport.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.viewport.releasePointerCapture(e.pointerId);

      if (!this.dragMoved && typeof this.onSceneClick === 'function') {
        const rect = this.viewport.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        const normX = (clickX - this.x) / (this.sceneWidth * this.scale);
        const normY = (clickY - this.y) / (this.sceneHeight * this.scale);

        if (normX >= 0 && normX <= 1 && normY >= 0 && normY <= 1) {
          this.onSceneClick(normX, normY);
        }
      }
    });

    this.viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = this.viewport.getBoundingClientRect();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      this.zoomAt(factor, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    window.addEventListener('resize', () => {
      this._clamp();
      this._applyTransform();
    });
  }
}