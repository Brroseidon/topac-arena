import { VOICE_PACKS, VOICE_MAP } from '../data/cosmetics.js';
import {
  DEFAULT_SETTINGS,
  QUALITY_PRESETS,
  formatKeyCode,
  resetSettings,
} from '../data/settings.js';

const KEYBIND_LABELS = [
  ['dash', 'Dash / Meteor İnişi', 'Savaşta ileri atılım veya havadayken yere çarpma'],
  ['jump', 'Zıpla / Fırlatış', 'Savaşta zıplama ve başlangıç fırlatma zamanlaması'],
  ['skillQ', 'Kutsal Ruh Yeteneği 1', 'Birinci aktif yetenek'],
  ['skillE', 'Kutsal Ruh Yeteneği 2', 'İkinci aktif yetenek'],
  ['skillR', 'Kutsal Ruh Ultimate', '%100 dolunca kutsal canavarı çağırır'],
  ['lockOn', 'Kamera Kilidi', 'TPS kamerayı rakibe kilitler / serbest bırakır'],
];

export class SettingsController {
  constructor(settings, gameState, callbacks) {
    this.settings = settings;
    this.state = gameState;
    this.cb = callbacks; // { onApply, onSaveState, onResetSave, onImportSave, onTestVoice, onToast }
    this.activeTab = 'graphics';
    this.listeningKey = null;
    this._keyCaptureHandler = null;

    this.modal = document.getElementById('settings-ui');
    this.body = document.getElementById('settings-body');
    this._bindChrome();
  }

  _bindChrome() {
    document.querySelectorAll('#settings-tabs .ws-tab').forEach(btn => {
      btn.onclick = () => {
        this._stopKeyCapture();
        this.activeTab = btn.dataset.stab;
        this.render();
      };
    });

    document.getElementById('settings-reset-all').onclick = () => {
      this._stopKeyCapture();
      if (!confirm('Tüm oyun ayarları varsayılan değerlere döndürülsün mü?')) return;
      const fresh = resetSettings();
      Object.assign(this.settings, fresh);
      this.settings.keybinds = { ...fresh.keybinds };
      this.cb.onApply?.(this.settings);
      this.cb.onToast?.('Ayarlar varsayılana sıfırlandı.');
      this.render();
    };

    document.getElementById('settings-done').onclick = () => this.close();
  }

  open(tab) {
    this._stopKeyCapture();
    if (tab) this.activeTab = tab;
    this.modal.classList.remove('hidden');
    this.render();
  }

  close() {
    this._stopKeyCapture();
    this.modal.classList.add('hidden');
    this.cb.onApply?.(this.settings);
  }

  _stopKeyCapture() {
    if (this._keyCaptureHandler) {
      window.removeEventListener('keydown', this._keyCaptureHandler, true);
      this._keyCaptureHandler = null;
    }
    this.listeningKey = null;
  }

  _startKeyCapture(actionKey) {
    this._stopKeyCapture();
    this.listeningKey = actionKey;
    this.render();
    this._keyCaptureHandler = e => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        this._stopKeyCapture();
        this.render();
        return;
      }
      this.settings.keybinds[actionKey] = e.code;
      this._stopKeyCapture();
      this.cb.onApply?.(this.settings);
      this.cb.onToast?.(`Tuş atandı: ${formatKeyCode(e.code)}`);
      this.render();
    };
    window.addEventListener('keydown', this._keyCaptureHandler, true);
  }

  _emit() {
    this.cb.onApply?.(this.settings);
  }

  render() {
    document.querySelectorAll('#settings-tabs .ws-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.stab === this.activeTab);
    });

    if (this.activeTab === 'graphics') this._renderGraphics();
    else if (this.activeTab === 'audio') this._renderAudio();
    else if (this.activeTab === 'gameplay') this._renderGameplay();
    else if (this.activeTab === 'controls') this._renderControls();
    else if (this.activeTab === 'account') this._renderAccount();
  }

  _toggleRow(id, label, desc, checked) {
    return `
      <div class="setting-row">
        <div class="setting-meta"><label>${label}</label><small>${desc}</small></div>
        <div class="setting-ctrl">
          <button type="button" id="${id}" class="toggle-switch${checked ? ' on' : ''}" aria-pressed="${checked}"></button>
        </div>
      </div>`;
  }

  _sliderRow(id, label, desc, value, min, max, step, display) {
    return `
      <div class="setting-row">
        <div class="setting-meta"><label>${label}</label><small>${desc}</small></div>
        <div class="setting-ctrl">
          <input type="range" id="${id}" class="range-slider" min="${min}" max="${max}" step="${step}" value="${value}" />
          <span id="${id}-val" class="setting-val">${display}</span>
        </div>
      </div>`;
  }

  _bindToggle(id, get, set) {
    const el = document.getElementById(id);
    if (!el) return;
    el.onclick = () => {
      const next = !get();
      set(next);
      el.classList.toggle('on', next);
      el.setAttribute('aria-pressed', String(next));
      this._emit();
    };
  }

  _bindSlider(id, set, fmt) {
    const el = document.getElementById(id);
    const valEl = document.getElementById(`${id}-val`);
    if (!el) return;
    el.oninput = () => {
      const v = Number(el.value);
      set(v);
      if (valEl) valEl.textContent = fmt(v);
      this._emit();
    };
  }

  _renderGraphics() {
    const s = this.settings;
    const isFull = !!document.fullscreenElement;
    this.body.innerHTML = `
      <div class="setting-section-title">Hazır Grafik Kalitesi</div>
      <div class="seg-buttons">
        <button type="button" class="seg-btn${s.quality === 'cinematic' ? ' active' : ''}" data-preset="cinematic">Sinematik</button>
        <button type="button" class="seg-btn${s.quality === 'high' ? ' active' : ''}" data-preset="high">Yüksek</button>
        <button type="button" class="seg-btn${s.quality === 'performance' ? ' active' : ''}" data-preset="performance">Hızlı (FPS)</button>
      </div>
      <div class="setting-row">
        <div class="setting-meta"><label>Çözünürlük Ölçeği</label><small>Yüksek değer daha keskin görüntü, düşük değer daha yüksek FPS verir</small></div>
        <div class="setting-ctrl">
          <select id="st-pixel-ratio" class="input-select">
            <option value="0.75"${s.pixelRatio === 0.75 ? ' selected' : ''}>0.75x (Hızlı)</option>
            <option value="1"${s.pixelRatio === 1 ? ' selected' : ''}>1.0x (Standart)</option>
            <option value="1.5"${s.pixelRatio === 1.5 ? ' selected' : ''}>1.5x (Net)</option>
            <option value="2"${s.pixelRatio === 2 ? ' selected' : ''}>2.0x (Retina)</option>
          </select>
        </div>
      </div>
      ${this._sliderRow('st-exposure', 'Parlaklık / Pozlama', 'Sahne genel aydınlık seviyesi', s.exposure, 0.70, 1.45, 0.01, s.exposure.toFixed(2))}
      ${this._sliderRow('st-bloom-str', 'Bloom Yoğunluğu', 'Işık ve enerji parlamalarının gücü', s.bloomStrength, 0, 0.8, 0.02, Math.round(s.bloomStrength * 100) + '%')}
      <div class="settings-grid">
        ${this._toggleRow('st-shadows', 'Gölgeler', 'Gerçek zamanlı yumuşak gölgeler', s.shadows)}
        ${this._toggleRow('st-bloom', 'Bloom Işıltısı', 'Kutsal ruh ve vitrin parlaması', s.bloom)}
        ${this._toggleRow('st-smaa', 'SMAA Kenar Yumuşatma', 'Post-processing sonrası keskin kenar kalitesi', s.smaa !== false)}
        ${this._toggleRow('st-vignette', 'Vinyet & Sıcak Ton', 'Akdeniz sinematik kenar efekti', s.vignette)}
        ${this._toggleRow('st-speedlines', 'Anime Hız Çizgileri', 'Dash ve ultide hız çizgisi efekti', s.speedlines)}
        ${this._toggleRow('st-fps', 'FPS Göstergesi', 'Ekranın üstünde canlı FPS sayacı', s.showFps)}
        <div class="setting-row">
          <div class="setting-meta"><label>Ekran Modu</label><small>${isFull ? 'Tam ekran açık' : 'Pencere modu'}</small></div>
          <div class="setting-ctrl">
            <button type="button" id="st-fullscreen" class="btn-chip">${isFull ? 'Çık' : 'Tam Ekran'}</button>
          </div>
        </div>
      </div>`;

    this.body.querySelectorAll('[data-preset]').forEach(btn => {
      btn.onclick = () => {
        Object.assign(this.settings, QUALITY_PRESETS[btn.dataset.preset]);
        this._emit();
        this.render();
      };
    });
    document.getElementById('st-pixel-ratio').onchange = e => { this.settings.pixelRatio = Number(e.target.value); this._emit(); };
    this._bindSlider('st-exposure', v => { this.settings.exposure = v; }, v => v.toFixed(2));
    this._bindSlider('st-bloom-str', v => { this.settings.bloomStrength = v; }, v => Math.round(v * 100) + '%');
    this._bindToggle('st-shadows', () => this.settings.shadows, v => { this.settings.shadows = v; });
    this._bindToggle('st-bloom', () => this.settings.bloom, v => { this.settings.bloom = v; });
    this._bindToggle('st-smaa', () => this.settings.smaa !== false, v => { this.settings.smaa = v; });
    this._bindToggle('st-vignette', () => this.settings.vignette, v => { this.settings.vignette = v; });
    this._bindToggle('st-speedlines', () => this.settings.speedlines, v => { this.settings.speedlines = v; });
    this._bindToggle('st-fps', () => this.settings.showFps, v => { this.settings.showFps = v; });
    document.getElementById('st-fullscreen').onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
      setTimeout(() => this.render(), 180);
    };
  }

  _renderAudio() {
    const s = this.settings;
    const pct = v => `${Math.round(v * 100)}%`;
    this.body.innerHTML = `
      ${this._toggleRow('st-audio-on', 'Tüm Sesler', 'Müzik, efektler, topaç uğultusu ve karakter sesleri', s.masterEnabled)}
      ${this._sliderRow('st-master-vol', 'Genel Ses Seviyesi', 'Tüm oyun seslerini ölçekler', s.masterVolume, 0, 1, 0.05, pct(s.masterVolume))}
      ${this._sliderRow('st-music-vol', 'Müzik Seviyesi', 'Türk mitolojisi menü, şehir ve arena müzikleri', s.musicVolume, 0, 1, 0.05, pct(s.musicVolume))}
      ${this._sliderRow('st-sfx-vol', 'Savaş & Efekt Sesleri', 'Çarpışma, dash, zıplama, kum ve su efektleri', s.sfxVolume, 0, 1, 0.05, pct(s.sfxVolume))}
      ${this._sliderRow('st-spin-vol', 'Topaç Dönüş Sesi (RPM)', 'Hıza göre incelip kalınlaşan dönüş uğultusu', s.spinVolume, 0, 1, 0.05, pct(s.spinVolume))}
      ${this._sliderRow('st-voice-vol', 'Karakter Seslendirmesi', 'Fırlatış ve yetenek çağrısı sesleri', s.voiceVolume, 0, 1, 0.05, pct(s.voiceVolume))}
      ${this._toggleRow('st-speech', 'Türkçe Sesli Konuşma', 'Saldırı komutlarını gerçek Türkçe sesle okur (Web Speech)', s.turkishSpeech !== false)}
      ${this._toggleRow('st-subtitles', 'Savaş Repliği Altyazıları', 'Saldırı komutlarında Türkçe anime replik bandı', s.showSubtitles)}
      <div class="setting-row">
        <div class="setting-meta"><label>Aktif Ses Paketi</label><small>Saldırı komutlarındaki karakter sesi</small></div>
        <div class="setting-ctrl">
          <select id="st-voice-pack" class="input-select">
            ${VOICE_PACKS.map(v => `<option value="${v.id}"${this.state.avatar?.voiceId === v.id ? ' selected' : ''}>${v.name}</option>`).join('')}
          </select>
          <button type="button" id="st-voice-test" class="btn-chip">Dinle</button>
        </div>
      </div>`;

    this._bindToggle('st-audio-on', () => this.settings.masterEnabled, v => { this.settings.masterEnabled = v; });
    this._bindSlider('st-master-vol', v => { this.settings.masterVolume = v; }, pct);
    this._bindSlider('st-music-vol', v => { this.settings.musicVolume = v; }, pct);
    this._bindSlider('st-sfx-vol', v => { this.settings.sfxVolume = v; }, pct);
    this._bindSlider('st-spin-vol', v => { this.settings.spinVolume = v; }, pct);
    this._bindSlider('st-voice-vol', v => { this.settings.voiceVolume = v; }, pct);
    this._bindToggle('st-speech', () => this.settings.turkishSpeech !== false, v => { this.settings.turkishSpeech = v; });
    this._bindToggle('st-subtitles', () => this.settings.showSubtitles, v => { this.settings.showSubtitles = v; });
    document.getElementById('st-voice-pack').onchange = e => {
      this.state.avatar.voiceId = e.target.value;
      this.cb.onSaveState?.();
    };
    document.getElementById('st-voice-test').onclick = () => {
      const vp = VOICE_MAP[this.state.avatar?.voiceId] || VOICE_PACKS[0];
      this.cb.onTestVoice?.(vp);
    };
  }

  _renderGameplay() {
    const s = this.settings;
    this.body.innerHTML = `
      ${this._sliderRow('st-fov', 'Görüş Açısı (FOV)', 'Açık dünya ve TPS kamera görüş genişliği', s.fov, 45, 80, 1, `${s.fov}°`)}
      ${this._sliderRow('st-sens', 'Fare Hassasiyeti', 'Sürükleyerek kamera döndürme hızı', s.mouseSensitivity, 0.3, 2.5, 0.05, `${s.mouseSensitivity.toFixed(2)}x`)}
      ${this._sliderRow('st-shake', 'Kamera Sarsıntısı', 'Çarpışma ve Kutsal Ruh uyanışı sarsıntısı', s.screenShake, 0, 1.5, 0.05, `${Math.round(s.screenShake * 100)}%`)}
      <div class="setting-row">
        <div class="setting-meta"><label>Yapay Zeka Zorluğu</label><small>Hikaye, hızlı maç ve turnuva rakiplerinin hızı & agresifliği</small></div>
        <div class="setting-ctrl">
          <div class="seg-buttons">
            <button type="button" class="seg-btn${s.aiDifficulty === 'easy' ? ' active' : ''}" data-diff="easy">Kolay</button>
            <button type="button" class="seg-btn${s.aiDifficulty === 'normal' ? ' active' : ''}" data-diff="normal">Normal</button>
            <button type="button" class="seg-btn${s.aiDifficulty === 'hard' ? ' active' : ''}" data-diff="hard">Zor</button>
          </div>
        </div>
      </div>
      <div class="settings-grid">
        ${this._toggleRow('st-lockon', 'Varsayılan TPS Kilidi', 'Maç başlarken rakibe otomatik kamera kilitlenmesi', s.defaultLockOn)}
        ${this._toggleRow('st-hints', 'Kontrol İpuçları', 'Savaş ekranı sol alttaki tuş rehberini göster', s.showCtrlHints)}
      </div>
      <div class="setting-row">
        <div class="setting-meta"><label>Dokunmatik Kontroller (Mobil)</label><small>Sanal joystick & dokunmatik kamera (PC\'de test için Açık seçebilirsin)</small></div>
        <div class="setting-ctrl">
          <select id="st-touch-mode" class="input-select">
            <option value="auto"${(s.touchControls || 'auto') === 'auto' ? ' selected' : ''}>Otomatik</option>
            <option value="on"${s.touchControls === 'on' ? ' selected' : ''}>Her Zaman Açık</option>
            <option value="off"${s.touchControls === 'off' ? ' selected' : ''}>Kapalı</option>
          </select>
        </div>
      </div>`;

    this._bindSlider('st-fov', v => { this.settings.fov = v; }, v => `${v}°`);
    this._bindSlider('st-sens', v => { this.settings.mouseSensitivity = v; }, v => `${v.toFixed(2)}x`);
    this._bindSlider('st-shake', v => { this.settings.screenShake = v; }, v => `${Math.round(v * 100)}%`);
    this.body.querySelectorAll('[data-diff]').forEach(btn => {
      btn.onclick = () => {
        this.settings.aiDifficulty = btn.dataset.diff;
        this._emit();
        this.render();
      };
    });
    this._bindToggle('st-lockon', () => this.settings.defaultLockOn, v => { this.settings.defaultLockOn = v; });
    this._bindToggle('st-hints', () => this.settings.showCtrlHints, v => { this.settings.showCtrlHints = v; });
    document.getElementById('st-touch-mode').onchange = e => {
      this.settings.touchControls = e.target.value;
      this._emit();
    };
  }

  _renderControls() {
    const kb = this.settings.keybinds;
    this.body.innerHTML = `
      <div class="setting-section-title">Tuş Atamaları — Değiştirmek istediğin tuşa tıkla, yeni tuşa bas (ESC iptal)</div>
      <div class="settings-grid">
        ${KEYBIND_LABELS.map(([key, label, desc]) => {
          const listening = this.listeningKey === key;
          return `
            <div class="setting-row">
              <div class="setting-meta"><label>${label}</label><small>${desc}</small></div>
              <button type="button" class="keybind-btn${listening ? ' listening' : ''}" data-rebind="${key}">
                ${listening ? 'TUŞA BAS...' : formatKeyCode(kb[key])}
              </button>
            </div>`;
        }).join('')}
      </div>
      <div style="display:flex; justify-content:flex-end;">
        <button type="button" id="st-reset-keys" class="btn-chip">Tuşları Varsayılana Döndür</button>
      </div>
      <div class="setting-section-title" style="margin-top:6px;">Kontrol Rehberi</div>
      <div class="controls-guide-card">
        <div class="controls-grid">
          <div>
            <h4>Arena Savaşı</h4>
            <p><kbd>WASD</kbd> Topaç Yönlendirme</p>
            <p><kbd>SHIFT</kbd> Dash / Havadayken Meteor İnişi</p>
            <p><kbd>SPACE</kbd> Zıpla / Fırlatış Zamanlaması</p>
            <p><kbd>Q</kbd> / <kbd>E</kbd> Kutsal Ruh Yetenekleri</p>
            <p><kbd>R</kbd> Kutsal Ruh Ultimate (%100)</p>
            <p><kbd>TAB</kbd> Kamera Kilidi</p>
            <p>Fare Sürükle / Mobil Joystick &amp; Dokunmatik Kamera</p>
          </div>
          <div>
            <h4>Menü Kısayolları</h4>
            <p><kbd>T</kbd> Topaç Atölyesi</p>
            <p><kbd>B</kbd> Dükkan &amp; Evim</p>
            <p><kbd>H</kbd> Evim: Depo</p>
            <p><kbd>K</kbd> Turnuvalar</p>
            <p><kbd>J</kbd> Görevler &amp; Lore</p>
            <p><kbd>O</kbd> Oda Kur &amp; Çevrimiçi</p>
            <p><kbd>ESC</kbd> Açık Pencereyi Kapat</p>
          </div>
        </div>
      </div>`;

    this.body.querySelectorAll('[data-rebind]').forEach(btn => {
      btn.onclick = () => this._startKeyCapture(btn.dataset.rebind);
    });
    document.getElementById('st-reset-keys').onclick = () => {
      this._stopKeyCapture();
      this.settings.keybinds = { ...DEFAULT_SETTINGS.keybinds };
      this._emit();
      this.cb.onToast?.('Tuş atamaları varsayılana döndürüldü.');
      this.render();
    };
  }

  _renderAccount() {
    const s = this.state;
    this.body.innerHTML = `
      <div class="setting-row">
        <div class="setting-meta"><label>Savaşçı Adı</label><small>Menü, açık dünya ve çevrimiçi maçlarda görünen adın</small></div>
        <div class="setting-ctrl">
          <input id="st-player-name" type="text" maxlength="16" value="${(s.playerName || 'Tuğrul').replace(/"/g, '&quot;')}" style="width:170px; padding:7px 10px; background:rgba(6,9,17,0.85); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; font-size:13px;" />
          <button type="button" id="st-save-name" class="btn-chip">Kaydet</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-meta"><label>Mevcut İlerleme</label><small>Sv. ${s.level} • ${s.gold} Altın • ${s.ruhPoints || 0} Ruh Puanı • ${s.wins || 0} Galibiyet • Bölüm ${(s.storyChapter || 0) + 1}</small></div>
      </div>
      <div class="settings-grid">
        <div class="setting-row">
          <div class="setting-meta"><label>Kaydı Dışa Aktar</label><small>Kayıt verisini JSON olarak panoya kopyala</small></div>
          <button type="button" id="st-export-save" class="btn-chip">Kopyala</button>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><label>Kaydı İçe Aktar</label><small>Önceden kopyaladığın JSON kaydını yükle</small></div>
          <button type="button" id="st-import-save" class="btn-chip">Yükle</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-meta"><label>Gizlilik Politikası &amp; Veri Silme</label><small>Kayıt, çevrimiçi veri, ödeme ve reklam bilgilendirmesi</small></div>
        <a href="./privacy.html" target="_blank" rel="noopener" class="btn-chip">Aç</a>
      </div>
      <div class="setting-row" style="border-color: rgba(232,72,85,0.45);">
        <div class="setting-meta"><label style="color:#fda4af;">Oyun Kaydını Sıfırla</label><small>Hikaye, topaçlar, altın ve ruh puanları sıfırlanır (geri alınamaz)</small></div>
        <button type="button" id="st-wipe-save" class="btn-ghost mini" style="border-color: rgba(232,72,85,0.6); color:#fda4af;">Sıfırla</button>
      </div>`;

    document.getElementById('st-save-name').onclick = () => {
      const nm = document.getElementById('st-player-name').value.trim();
      if (!nm) return;
      this.state.playerName = nm.slice(0, 16);
      this.cb.onSaveState?.();
      this.cb.onToast?.(`Adın güncellendi: ${this.state.playerName}`);
      this.render();
    };
    document.getElementById('st-export-save').onclick = async () => {
      const json = JSON.stringify(this.state);
      try {
        await navigator.clipboard.writeText(json);
        this.cb.onToast?.('Kayıt JSON verisi panoya kopyalandı!');
      } catch (e) {
        prompt('Kayıt JSON verisi (Ctrl+C ile kopyala):', json);
      }
    };
    document.getElementById('st-import-save').onclick = () => {
      const raw = prompt('Yüklenecek kayıt JSON verisini yapıştır:');
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        this.cb.onImportSave?.(parsed);
        this.render();
      } catch (e) {
        this.cb.onToast?.('Geçersiz JSON kayıt verisi!');
      }
    };
    document.getElementById('st-wipe-save').onclick = () => {
      if (!confirm('Tüm hikaye ilerlemen, topaçların ve eşyaların sıfırlanacak. Emin misin?')) return;
      this.cb.onResetSave?.();
      this.close();
    };
  }
}
