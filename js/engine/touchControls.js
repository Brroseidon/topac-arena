// Multi-touch virtual joystick & right-side swipe camera controls for mobile / tablet bladers
export class TouchControlsManager {
  constructor(opts = {}) {
    this.onMove = opts.onMove || null;
    this.onCamDelta = opts.onCamDelta || null;
    this.onTapLaunch = opts.onTapLaunch || null;

    this.maxRadius = 46;
    this.deadzone = 0.12;
    this.mode = window.__topacSettings?.touchControls || 'auto';
    this._active = false;

    this.zone = document.getElementById('touch-joystick-zone');
    this.base = document.getElementById('touch-joystick-base');
    this.knob = document.getElementById('touch-joystick-knob');
    this.canvas = document.getElementById('game-canvas');

    this._joyPointerId = null;
    this._camPointerId = null;
    this._camLastX = 0;
    this._camDownTime = 0;
    this._camMovedDist = 0;
    this._camStartX = 0;
    this._camStartY = 0;

    this._onJoyDown = this._handleJoyDown.bind(this);
    this._onJoyMove = this._handleJoyMove.bind(this);
    this._onJoyUp = this._handleJoyUp.bind(this);
    this._onCamDown = this._handleCamDown.bind(this);
    this._onCamMove = this._handleCamMove.bind(this);
    this._onCamUp = this._handleCamUp.bind(this);

    if (this.zone) {
      this.zone.addEventListener('pointerdown', this._onJoyDown);
      this.zone.addEventListener('pointermove', this._onJoyMove);
      this.zone.addEventListener('pointerup', this._onJoyUp);
      this.zone.addEventListener('pointercancel', this._onJoyUp);
      this.zone.addEventListener('lostpointercapture', this._onJoyUp);
    }

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this._onCamDown);
      this.canvas.addEventListener('pointermove', this._onCamMove);
      this.canvas.addEventListener('pointerup', this._onCamUp);
      this.canvas.addEventListener('pointercancel', this._onCamUp);
    }

    this.setMode(this.mode);
  }

  _isTouchDevice() {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      (navigator.maxTouchPoints || 0) > 0 ||
      Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)
    );
  }

  setMode(mode = 'auto') {
    const valid = mode === 'on' || mode === 'off' || mode === 'auto' ? mode : 'auto';
    this.mode = valid;
    const shouldBeActive = valid === 'on' || (valid === 'auto' && this._isTouchDevice());
    this._active = shouldBeActive;

    document.body?.classList.toggle('touch-mode', shouldBeActive);
    this.zone?.classList.toggle('active', shouldBeActive);

    if (!shouldBeActive) {
      this._resetJoystick();
      this._camPointerId = null;
    }
  }

  isActive() {
    return this._active;
  }

  _resetJoystick() {
    this._joyPointerId = null;
    this.zone?.classList.remove('dragging');
    if (this.knob) {
      this.knob.style.transform = 'translate3d(0px, 0px, 0)';
    }
    this.onMove?.(0, 0);
  }

  _updateJoystickFromPointer(clientX, clientY) {
    const refEl = this.base || this.zone;
    if (!refEl) return;
    const rect = refEl.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxR = this.maxRadius;

    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    if (this.knob) {
      this.knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }

    const normMag = Math.min(1, dist / maxR);
    if (normMag < this.deadzone) {
      this.onMove?.(0, 0);
      return;
    }

    const rescaled = (normMag - this.deadzone) / (1 - this.deadzone);
    const dirX = dist > 0.001 ? dx / Math.hypot(dx, dy) : 0;
    const dirY = dist > 0.001 ? dy / Math.hypot(dx, dy) : 0;
    // Match GamepadManager convention: up = +1 moveY, right = +1 moveX
    this.onMove?.(dirX * rescaled, -dirY * rescaled);
  }

  _handleJoyDown(e) {
    if (!this._active || this._joyPointerId !== null) return;
    e.preventDefault();
    e.stopPropagation();
    this._joyPointerId = e.pointerId;
    this.zone?.classList.add('dragging');
    try { this.zone?.setPointerCapture?.(e.pointerId); } catch (_) {}
    this._updateJoystickFromPointer(e.clientX, e.clientY);
  }

  _handleJoyMove(e) {
    if (!this._active || e.pointerId !== this._joyPointerId) return;
    e.preventDefault();
    this._updateJoystickFromPointer(e.clientX, e.clientY);
  }

  _handleJoyUp(e) {
    if (e.pointerId !== this._joyPointerId) return;
    try { this.zone?.releasePointerCapture?.(e.pointerId); } catch (_) {}
    this._resetJoystick();
  }

  _handleCamDown(e) {
    if (!this._active) return;
    // Desktop mouse camera drag is already handled by BattleEngine._onMouseDown/_onMouseMove
    if (e.pointerType === 'mouse') return;
    if (e.pointerId === this._joyPointerId || this._camPointerId !== null) return;

    this._camPointerId = e.pointerId;
    this._camStartX = e.clientX;
    this._camStartY = e.clientY;
    this._camLastX = e.clientX;
    this._camDownTime = performance.now();
    this._camMovedDist = 0;
    try { this.canvas?.setPointerCapture?.(e.pointerId); } catch (_) {}
  }

  _handleCamMove(e) {
    if (!this._active || e.pointerId !== this._camPointerId) return;
    const dx = e.clientX - this._camLastX;
    this._camLastX = e.clientX;
    this._camMovedDist = Math.max(
      this._camMovedDist,
      Math.hypot(e.clientX - this._camStartX, e.clientY - this._camStartY)
    );
    if (Math.abs(dx) > 0) {
      this.onCamDelta?.(dx);
    }
  }

  _handleCamUp(e) {
    if (e.pointerId !== this._camPointerId) return;
    try { this.canvas?.releasePointerCapture?.(e.pointerId); } catch (_) {}
    const elapsed = performance.now() - this._camDownTime;
    const wasTap = this._camMovedDist < 12 && elapsed < 280;
    this._camPointerId = null;
    if (wasTap) {
      this.onTapLaunch?.();
    }
  }

  destroy() {
    if (this.zone) {
      this.zone.removeEventListener('pointerdown', this._onJoyDown);
      this.zone.removeEventListener('pointermove', this._onJoyMove);
      this.zone.removeEventListener('pointerup', this._onJoyUp);
      this.zone.removeEventListener('pointercancel', this._onJoyUp);
      this.zone.removeEventListener('lostpointercapture', this._onJoyUp);
      this.zone.classList.remove('active', 'dragging');
    }
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._onCamDown);
      this.canvas.removeEventListener('pointermove', this._onCamMove);
      this.canvas.removeEventListener('pointerup', this._onCamUp);
      this.canvas.removeEventListener('pointercancel', this._onCamUp);
    }
    this._resetJoystick();
    this._camPointerId = null;
    this._active = false;
  }
}
