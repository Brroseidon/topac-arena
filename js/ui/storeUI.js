import { JETON_PACKS, JETON_EXCLUSIVES, REWARDED_AD_CONFIG } from '../data/monetization.js';
import { PaymentBridge, AdBridge } from '../engine/monetization.js';
import { ATTACK_RINGS, WEIGHT_DISKS, SPIN_TIPS } from '../data/parts.js';

export class StoreController {
  constructor(state, callbacks = {}) {
    this.state = state;
    this.cb = callbacks; // { onSave, onUpdateHub, onToast, audio }
    this.payment = new PaymentBridge();
    this.ads = new AdBridge();
    this.activeTab = 'packs';
    this.modal = document.getElementById('store-ui');
    this.body = document.getElementById('store-body');
    this.adOverlay = document.getElementById('ad-overlay');
    this._cdInterval = null;
    this._busy = false;
    this._adCancelFn = null;

    this._bindChrome();
  }

  _bindChrome() {
    document.querySelectorAll('#store-tabs .ws-tab').forEach(btn => {
      btn.onclick = () => {
        this.activeTab = btn.dataset.sttab;
        this.render();
      };
    });

    const cancelBtn = document.getElementById('ad-cancel-btn');
    if (cancelBtn) {
      cancelBtn.onclick = () => {
        if (this._adCancelFn) {
          this._adCancelFn();
          this._adCancelFn = null;
        }
        this.ads.cancelActive?.();
        this._hideAdOverlay();
      };
    }

    const restoreBtn = document.getElementById('btn-restore-purchases');
    if (restoreBtn) {
      restoreBtn.onclick = () => this.restorePurchases();
    }
  }

  getDailyRemaining() {
    if (typeof this.ads.getDailyRemaining === 'function') {
      return this.ads.getDailyRemaining(this.state);
    }
    const today = new Date().toISOString().slice(0, 10);
    const watched = this.state.dailyAdsDate === today ? (this.state.dailyAdsWatched || 0) : 0;
    return Math.max(0, REWARDED_AD_CONFIG.dailyLimit - watched);
  }

  getCooldownRemaining() {
    if (this.state.vipNoAds) return 0;
    if (typeof this.ads.getCooldownRemaining === 'function') {
      return this.ads.getCooldownRemaining(this.state);
    }
    const elapsed = (Date.now() - (this.state.lastAdTime || 0)) / 1000;
    return Math.max(0, Math.ceil(REWARDED_AD_CONFIG.cooldownSec - elapsed));
  }

  open(tab = 'packs') {
    this.activeTab = tab;
    this.modal?.classList.remove('hidden');
    this.render();
    this._startCooldownTicker();
  }

  close() {
    this.modal?.classList.add('hidden');
    this._stopCooldownTicker();
  }

  _startCooldownTicker() {
    this._stopCooldownTicker();
    this._cdInterval = setInterval(() => {
      if (this.modal?.classList.contains('hidden')) {
        this._stopCooldownTicker();
        return;
      }
      if (this.activeTab === 'ads') {
        const cdEl = document.getElementById('ad-cd-badge');
        const rem = this.getCooldownRemaining();
        if (cdEl) {
          cdEl.textContent = rem > 0 ? `Bekleme: ${rem}s` : 'İzlemeye Hazır!';
        }
        this.body?.querySelectorAll('[data-watch-ad]').forEach(btn => {
          btn.disabled = this._busy || this.getDailyRemaining() <= 0 || rem > 0;
        });
      }
    }, 500);
  }

  _stopCooldownTicker() {
    if (this._cdInterval) {
      clearInterval(this._cdInterval);
      this._cdInterval = null;
    }
  }

  _updateHeaderBalances() {
    const set = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    set('store-jeton', String(this.state.jeton || 0));
    set('store-gold', String(this.state.gold || 0));
    set('store-ruh', String(this.state.ruhPoints || 0));
    set('store-platform', this.payment.getPlatformLabel?.() || 'Web Test Modu');
    const vipBadge = document.getElementById('store-vip-badge');
    if (vipBadge) vipBadge.classList.toggle('hidden', !this.state.vipNoAds);
    const boostBadge = document.getElementById('store-boost-badge');
    if (boostBadge) {
      const bm = this.state.boost2xMatches || 0;
      boostBadge.classList.toggle('hidden', bm <= 0);
      boostBadge.textContent = `2x XP & Ruh: ${bm} Maç`;
    }
  }

  render() {
    if (!this.body) return;
    document.querySelectorAll('#store-tabs .ws-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.sttab === this.activeTab);
    });
    this._updateHeaderBalances();

    if (this.activeTab === 'packs') this._renderPacks();
    else if (this.activeTab === 'ads') this._renderAds();
    else if (this.activeTab === 'exclusives') this._renderExclusives();
  }

  _renderPacks() {
    const s = this.state;
    this.body.innerHTML = `
      <div class="store-grid">
        ${JETON_PACKS.map(p => {
          const boughtOneTime =
            (p.id === 'topac_starter_bundle' && s.starterBought) ||
            (p.id === 'topac_no_ads_vip' && s.vipNoAds);
          const badgeCls =
            p.badge === 'EN POPÜLER' ? 'popular' :
            p.badge === 'VIP' ? 'vip' :
            p.badge === 'EFSANE' ? 'legend' :
            p.badge ? 'bonus' : '';
          return `
            <div class="store-card${p.badge === 'VIP' ? ' vip-card' : ''}${p.badge === 'EFSANE' ? ' legend-card' : ''}${boughtOneTime ? ' owned' : ''}">
              ${p.badge ? `<span class="store-badge ${badgeCls}">${p.badge}</span>` : ''}
              <div class="store-icon">${p.vip ? '👑' : '🪙'}</div>
              <h4>${p.name}</h4>
              <div class="store-jeton-amt">${p.jetons.toLocaleString('tr-TR')} Jeton${p.bonusPct ? ` <small>+${p.bonusPct}%</small>` : ''}</div>
              <p>${p.desc}</p>
              <button class="btn-jeton-buy" data-buy-pack="${p.id}"${boughtOneTime || this._busy ? ' disabled' : ''}>
                ${boughtOneTime ? 'SATIN ALINDI ✓' : p.priceTry}
              </button>
            </div>`;
        }).join('')}
      </div>
      <div class="store-note">
        ${this.payment.getPlatformLabel?.() || 'Web Test Modu'} • Tüm satın alımlar makbuz doğrulama API'si (<code>/api/verify-purchase</code>) ile işlenir.
      </div>`;

    this.body.querySelectorAll('[data-buy-pack]').forEach(btn => {
      btn.onclick = () => {
        const pack = JETON_PACKS.find(x => x.id === btn.dataset.buyPack);
        if (pack) this.buyPack(pack);
      };
    });
  }

  _renderAds() {
    const left = this.getDailyRemaining();
    const limit = REWARDED_AD_CONFIG.dailyLimit;
    const cd = this.getCooldownRemaining();
    const isVip = !!this.state.vipNoAds;
    const disabled = this._busy || left <= 0 || cd > 0;

    this.body.innerHTML = `
      <div class="ad-status-strip">
        <span>🎬 Günlük Hak: <b>${left} / ${limit}</b></span>
        <span id="ad-cd-badge" class="ad-cd-pill">${isVip ? 'VIP: Anında Ödül!' : cd > 0 ? `Bekleme: ${cd}s` : 'İzlemeye Hazır!'}</span>
      </div>
      <div class="store-grid ads-grid">
        <div class="store-card ad-card">
          <span class="store-badge popular">ÜCRETSİZ</span>
          <div class="store-icon">🪙</div>
          <h4>+${REWARDED_AD_CONFIG.jetonReward} Premium Jeton</h4>
          <p>${isVip ? 'VIP kartın sayesinde beklemeden anında Jeton al!' : `${REWARDED_AD_CONFIG.simDurationSec} saniyelik kısa reklam izleyerek anında +${REWARDED_AD_CONFIG.jetonReward} Jeton kazan.`}</p>
          <button class="btn-reward-ad compact full" data-watch-ad="jeton"${disabled ? ' disabled' : ''}>
            ${isVip ? '👑 Anında Al (+25 Jeton)' : '🎬 Reklam İzle (+25 Jeton)'}
          </button>
        </div>
        <div class="store-card ad-card">
          <span class="store-badge bonus">KAYNAK</span>
          <div class="store-icon">◈</div>
          <h4>+${REWARDED_AD_CONFIG.altGoldReward} Altın & +${REWARDED_AD_CONFIG.altRuhReward} Ruh</h4>
          <p>Dükkan ve Topaç yükseltmeleri için hızlı kaynak takviyesi al.</p>
          <button class="btn-reward-ad compact full" data-watch-ad="resources"${disabled ? ' disabled' : ''}>
            ${isVip ? '👑 Anında Al (+Altın/Ruh)' : '🎬 Reklam İzle (+Altın/Ruh)'}
          </button>
        </div>
      </div>`;

    this.body.querySelectorAll('[data-watch-ad]').forEach(btn => {
      btn.onclick = () => this.watchAd(btn.dataset.watchAd);
    });
  }

  _renderExclusives() {
    const jeton = this.state.jeton || 0;
    this.body.innerHTML = `
      <div class="store-grid">
        ${JETON_EXCLUSIVES.map(item => `
          <div class="store-card exclusive-card">
            <div class="store-icon">${item.kind === 'chest' ? '🎁' : item.kind === 'boost2x' ? '⚡' : item.kind === 'gold' ? '◈' : item.kind === 'ruh' ? '✦' : '⬡'}</div>
            <h4>${item.name}</h4>
            <p>${item.desc}</p>
            <button class="btn-jeton-buy" data-buy-ex="${item.id}"${jeton < item.cost || this._busy ? ' disabled' : ''}>
              🪙 ${item.cost} Jeton
            </button>
          </div>
        `).join('')}
      </div>`;

    this.body.querySelectorAll('[data-buy-ex]').forEach(btn => {
      btn.onclick = () => {
        const item = JETON_EXCLUSIVES.find(x => x.id === btn.dataset.buyEx);
        if (item) this.buyExclusive(item);
      };
    });
  }

  async buyPack(pack) {
    if (this._busy) return;
    if (pack.id === 'topac_starter_bundle' && this.state.starterBought) return;
    if (pack.id === 'topac_no_ads_vip' && this.state.vipNoAds) return;

    this._busy = true;
    this.render();
    try {
      const res = await this.payment.purchase(pack.id, { isConsumable: !pack.oneTime });
      if (res?.ok) {
        this.state.jeton = (this.state.jeton || 0) + (pack.jetons || 0);
        if (pack.gold) this.state.gold = (this.state.gold || 0) + pack.gold;
        if (pack.ruh) this.state.ruhPoints = (this.state.ruhPoints || 0) + pack.ruh;
        if (pack.id === 'topac_starter_bundle') this.state.starterBought = true;
        if (pack.vip) this.state.vipNoAds = true;

        this.cb.onSave?.();
        this.cb.onUpdateHub?.();
        this.cb.audio?.playVictory?.();
        this.cb.onToast?.(`🎉 ${pack.name} alındı! +${pack.jetons} Jeton eklendi.`);
      } else {
        this.cb.onToast?.('Satın alma tamamlanamadı.');
      }
    } catch (e) {
      this.cb.onToast?.('Ödeme servisine ulaşılamadı.');
    } finally {
      this._busy = false;
      this.render();
    }
  }

  buyExclusive(item) {
    const s = this.state;
    if ((s.jeton || 0) < item.cost) {
      this.cb.onToast?.('Yetersiz Jeton!');
      return;
    }
    s.jeton -= item.cost;
    let msg = `${item.name} alındı!`;

    if (item.kind === 'chest') {
      const hasPart = id => (s.ownedParts || []).includes(id) || (s.unlockedParts || []).includes(id);
      const locked = [...ATTACK_RINGS, ...WEIGHT_DISKS, ...SPIN_TIPS].filter(p => p.unlock !== 'free' && !hasPart(p.id));
      if (locked.length > 0) {
        const won = locked[Math.floor(Math.random() * locked.length)];
        if (!s.ownedParts.includes(won.id)) s.ownedParts.push(won.id);
        if (!s.unlockedParts.includes(won.id)) s.unlockedParts.push(won.id);
        msg = `🎁 Sandıktan nadir parça çıktı: ${won.name}!`;
      } else {
        s.gold = (s.gold || 0) + 350;
        s.ruhPoints = (s.ruhPoints || 0) + 120;
        msg = '🎁 Tüm parçalar açık! +350 Altın & +120 Ruh kazandın!';
      }
    } else if (item.kind === 'boost2x') {
      s.boost2xMatches = (s.boost2xMatches || 0) + (item.matches || 5);
      msg = `⚡ ${item.matches || 5} maçlık 2x XP & Ruh İksiri aktif!`;
    } else if (item.kind === 'gold') {
      s.gold = (s.gold || 0) + (item.amount || 600);
      msg = `◈ +${item.amount || 600} Altın eklendi!`;
    } else if (item.kind === 'ruh') {
      s.ruhPoints = (s.ruhPoints || 0) + (item.amount || 220);
      msg = `✦ +${item.amount || 220} Ruh Puanı eklendi!`;
    } else if (item.kind === 'materials') {
      s.ore = (s.ore || 0) + (item.ore || 15);
      s.shards = (s.shards || 0) + (item.shards || 8);
      msg = `⬡ +${item.ore || 15} Demir & +${item.shards || 8} Ruh Parçası eklendi!`;
    }

    this.cb.audio?.playUiClick?.();
    this.cb.onSave?.();
    this.cb.onUpdateHub?.();
    this.cb.onToast?.(msg);
    this.render();
  }

  _showAdOverlay(durationSec) {
    if (!this.adOverlay) return;
    this.adOverlay.classList.remove('hidden');
    const fill = document.getElementById('ad-progress-fill');
    const cd = document.getElementById('ad-countdown');
    if (fill) fill.style.width = '0%';
    if (cd) cd.textContent = `${durationSec}s`;
  }

  _hideAdOverlay() {
    this.adOverlay?.classList.add('hidden');
  }

  async watchAd(placement = 'jeton', onCustomReward = null) {
    if (this._busy) return false;
    const left = this.getDailyRemaining();
    if (left <= 0) {
      this.cb.onToast?.('Günlük reklam izleme sınırına ulaştın (10/10).');
      return false;
    }
    const cd = this.getCooldownRemaining();
    if (cd > 0) {
      this.cb.onToast?.(`Yeni reklam için ${cd}s bekle.`);
      return false;
    }

    this._busy = true;
    const dur = REWARDED_AD_CONFIG.simDurationSec || 5;
    let cancelled = false;
    this._adCancelFn = () => { cancelled = true; };

    if (!this.state.vipNoAds) {
      this._showAdOverlay(dur);
    }

    try {
      const res = await this.ads.showRewardedAd({
        state: this.state,
        placement,
        onTick: (left, pct) => {
          if (cancelled) return;
          const fill = document.getElementById('ad-progress-fill');
          const cdEl = document.getElementById('ad-countdown');
          if (fill) fill.style.width = `${Math.min(100, Math.max(0, pct * 100))}%`;
          if (cdEl) cdEl.textContent = `${Math.ceil(left)}s`;
        },
        onCancel: () => {
          cancelled = true;
          this.cb.onToast?.('Reklam iptal edildi. Ödül kazanılmadı.');
        },
      });

      this._adCancelFn = null;
      this._hideAdOverlay();

      if (cancelled || !res?.ok) {
        return false;
      }

      if (typeof onCustomReward === 'function') {
        onCustomReward(res);
      } else if (placement === 'resources') {
        this.state.gold = (this.state.gold || 0) + REWARDED_AD_CONFIG.altGoldReward;
        this.state.ruhPoints = (this.state.ruhPoints || 0) + REWARDED_AD_CONFIG.altRuhReward;
        this.cb.onToast?.(`🎬 Ödül alındı: +${REWARDED_AD_CONFIG.altGoldReward} Altın & +${REWARDED_AD_CONFIG.altRuhReward} Ruh!`);
      } else {
        this.state.jeton = (this.state.jeton || 0) + REWARDED_AD_CONFIG.jetonReward;
        this.cb.onToast?.(
          this.state.vipNoAds
            ? `👑 VIP Hızlı Ödül: +${REWARDED_AD_CONFIG.jetonReward} Jeton!`
            : `🎬 Reklam tamamlandı: +${REWARDED_AD_CONFIG.jetonReward} Jeton!`
        );
      }

      this.cb.audio?.playUiClick?.();
      this.cb.onSave?.();
      this.cb.onUpdateHub?.();
      this.render();
      return true;
    } catch (e) {
      this._adCancelFn = null;
      this._hideAdOverlay();
      this.cb.onToast?.('Reklam oynatılamadı.');
      return false;
    } finally {
      this._busy = false;
      this.render();
    }
  }

  async restorePurchases() {
    if (this._busy) return;
    this._busy = true;
    const btn = document.getElementById('btn-restore-purchases');
    if (btn) btn.disabled = true;
    try {
      const res = await this.payment.restorePurchases?.(this.state);
      const skus = Array.isArray(res?.restoredSkus) ? res.restoredSkus : [];
      if (res?.ok && skus.length > 0) {
        let restoredCount = 0;
        if (skus.includes('topac_no_ads_vip') && !this.state.vipNoAds) {
          this.state.vipNoAds = true;
          restoredCount++;
        }
        if (skus.includes('topac_starter_bundle') && !this.state.starterBought) {
          this.state.starterBought = true;
          restoredCount++;
        }
        this.cb.onSave?.();
        this.cb.onUpdateHub?.();
        this.cb.onToast?.(
          restoredCount > 0
            ? `↻ Satın alımlar geri yüklendi (${restoredCount} öğe aktif).`
            : '↻ Aktif kalıcı satın alımların doğrulandı.'
        );
      } else {
        this.cb.onToast?.('Geri yüklenecek kalıcı satın alım bulunamadı.');
      }
    } catch (e) {
      this.cb.onToast?.('Satın alımlar geri yüklenirken hata oluştu.');
    } finally {
      this._busy = false;
      if (btn) btn.disabled = false;
      this.render();
    }
  }
}
