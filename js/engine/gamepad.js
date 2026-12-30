// Standart Xbox / PlayStation Gamepad Desteği (Analog Hareket + Kamera + Titreşim)
export class GamepadManager {
  constructor(onStatusChange) {
    this.deadzone = 0.16;
    this.prevButtons = [];
    this.onStatusChange = onStatusChange || null;
    this._onConn = e => this.onStatusChange?.(true, e.gamepad?.id || 'Oyun Kolu');
    this._onDisc = () => this.onStatusChange?.(false, '');
    window.addEventListener('gamepadconnected', this._onConn);
    window.addEventListener('gamepaddisconnected', this._onDisc);
  }

  _applyDeadzone(v) {
    return Math.abs(v) < this.deadzone ? 0 : v;
  }

  _getActivePad() {
    const pads = navigator.getGamepads?.();
    if (!pads) return null;
    for (const p of pads) {
      if (p && p.connected) return p;
    }
    return null;
  }

  poll() {
    const gp = this._getActivePad();
    if (!gp) {
      this.prevButtons = [];
      return {
        connected: false,
        moveX: 0, moveY: 0, camX: 0,
        dash: false, jump: false, q: false, e: false, r: false, lockOn: false,
      };
    }

    const pressed = idx => {
      const cur = !!gp.buttons[idx]?.pressed;
      const was = !!this.prevButtons[idx];
      return cur && !was;
    };

    const out = {
      connected: true,
      moveX: this._applyDeadzone(gp.axes[0] || 0),
      moveY: -this._applyDeadzone(gp.axes[1] || 0), // Yukarı = +1
      camX: this._applyDeadzone(gp.axes[2] || 0),
      jump: pressed(0),          // A / X
      dash: pressed(1) || pressed(5), // B / O veya RB / R1
      q: pressed(2),             // X / Square
      e: pressed(3),             // Y / Triangle
      r: pressed(6) || pressed(7), // LT / RT
      lockOn: pressed(11),       // R3
    };

    this.prevButtons = gp.buttons.map(b => !!b?.pressed);
    return out;
  }

  rumble(strong = 0.6, weak = 0.4, durationMs = 140) {
    const gp = this._getActivePad();
    if (!gp?.vibrationActuator?.playEffect) return;
    try {
      gp.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: Math.max(0, Math.min(1, weak)),
        strongMagnitude: Math.max(0, Math.min(1, strong)),
      }).catch(() => {});
    } catch (e) {}
  }

  destroy() {
    window.removeEventListener('gamepadconnected', this._onConn);
    window.removeEventListener('gamepaddisconnected', this._onDisc);
  }
}
