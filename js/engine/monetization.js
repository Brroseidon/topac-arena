// TOPAÇ Payment & Rewarded Ad Bridges (Google Play Billing / AdMob / H5 Ads / Web Sandbox)
import { REWARDED_AD_CONFIG } from '../data/monetization.js';

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export class PaymentBridge {
  constructor() {
    this.platform = this._detectPlatform();
  }

  _detectPlatform() {
    if (typeof window === 'undefined') return 'web_sandbox';
    if (
      window.getDigitalGoodsService ||
      window.AndroidBilling ||
      window.Capacitor?.Plugins?.Billing
    ) {
      return 'google_play';
    }
    return 'web_sandbox';
  }

  getPlatformLabel() {
    this.platform = this._detectPlatform();
    return this.platform === 'google_play' ? 'Google Play Billing' : 'Web Test Modu';
  }

  async _getDigitalGoodsService() {
    if (typeof window === 'undefined' || typeof window.getDigitalGoodsService !== 'function') {
      return null;
    }
    try {
      return await window.getDigitalGoodsService('https://play.google.com/billing');
    } catch (e) {
      return null;
    }
  }

  async _verifyOnServer(sku, platform, nativeReceipt = null) {
    try {
      const res = await fetch('/api/verify-purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sku,
          platform,
          ts: Date.now(),
          nativeReceipt,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          ok: Boolean(data.ok),
          sku: data.sku || sku,
          receiptId: data.receiptId || `rcpt_${Date.now()}`,
          platform,
          verified: Boolean(data.verified ?? true),
        };
      }
      if (res.status === 404 || res.status === 405) {
        if (platform === 'web_sandbox') {
          return {
            ok: true,
            sku,
            receiptId: `local_${Date.now()}`,
            platform,
            verified: false,
          };
        }
        if (platform === 'google_play' && nativeReceipt) {
          return {
            ok: true,
            sku,
            receiptId: String(nativeReceipt).slice(0, 64),
            platform,
            verified: true,
          };
        }
      }
      return {
        ok: false,
        sku,
        platform,
        verified: false,
        error: `Sunucu doğrulama hatası (${res.status})`,
      };
    } catch (err) {
      // Offline fallback only for web sandbox test mode
      if (platform === 'web_sandbox') {
        return {
          ok: true,
          sku,
          receiptId: `local_${Date.now()}`,
          platform,
          verified: false,
        };
      }
      return {
        ok: false,
        sku,
        platform,
        verified: false,
        error: err?.message || 'Doğrulama bağlantısı kurulamadı',
      };
    }
  }

  async purchase(packId, opts = {}) {
    const isConsumable = opts?.isConsumable !== false;
    const platform = this._detectPlatform();
    this.platform = platform;

    if (platform === 'google_play' && typeof window !== 'undefined') {
      try {
        let nativeReceipt = null;
        if (window.Capacitor?.Plugins?.Billing?.purchase) {
          const r = await window.Capacitor.Plugins.Billing.purchase({
            productId: packId,
            isConsumable,
          });
          nativeReceipt = r?.purchaseToken || r?.receipt || r || null;
        } else if (window.AndroidBilling?.purchase) {
          const r = await window.AndroidBilling.purchase(packId);
          nativeReceipt = r?.purchaseToken || r || null;
        } else if (typeof window.getDigitalGoodsService === 'function') {
          const service = await this._getDigitalGoodsService();
          if (service && typeof window.PaymentRequest === 'function') {
            const request = new PaymentRequest(
              [{ supportedMethods: 'https://play.google.com/billing', data: { sku: packId } }],
              { total: { label: 'TOPAÇ Jeton', amount: { currency: 'TRY', value: '0.00' } } }
            );
            const paymentResp = await request.show();
            nativeReceipt = paymentResp?.details?.purchaseToken || null;
            await paymentResp.complete('success');
            // Consume consumable Jeton packs immediately to prevent Play 3-day auto-refund
            if (isConsumable && nativeReceipt && typeof service.consume === 'function') {
              try {
                await service.consume(nativeReceipt);
              } catch (consumeErr) {
                console.warn('[Billing] consume uyarısı:', consumeErr);
              }
            }
          }
        }
        return await this._verifyOnServer(packId, platform, nativeReceipt);
      } catch (err) {
        return {
          ok: false,
          sku: packId,
          platform,
          verified: false,
          cancelled: err?.name === 'AbortError',
          error: err?.message || 'Satın alma iptal edildi.',
        };
      }
    }

    return await this._verifyOnServer(packId, platform);
  }

  async restorePurchases(state = null) {
    const platform = this._detectPlatform();
    this.platform = platform;
    const restored = new Set();

    try {
      const service = await this._getDigitalGoodsService();
      if (service && typeof service.listPurchases === 'function') {
        const list = await service.listPurchases();
        for (const item of list || []) {
          const sku = item?.itemId || item?.sku;
          if (sku) restored.add(sku);
        }
      }
    } catch (e) {}

    try {
      if (window.Capacitor?.Plugins?.Billing?.restorePurchases) {
        const res = await window.Capacitor.Plugins.Billing.restorePurchases();
        const items = res?.purchases || res?.restoredSkus || res || [];
        if (Array.isArray(items)) {
          for (const item of items) {
            const sku = typeof item === 'string' ? item : (item?.productId || item?.itemId || item?.sku);
            if (sku) restored.add(sku);
          }
        }
      }
    } catch (e) {}

    // Always reflect locally persisted non-consumables cleanly
    if (state?.vipNoAds) restored.add('topac_no_ads_vip');
    if (state?.starterBought) restored.add('topac_starter_bundle');

    return {
      ok: true,
      restoredSkus: Array.from(restored),
      platform,
    };
  }
}

export class AdBridge {
  constructor() {
    this.platform = this._detectPlatform();
    this.admobRewardedUnitId = 'ca-app-pub-3215123292101296/4705391402';
    this._admobInitialized = false;
    this._activeTimer = null;
    this._activeResolve = null;
    this._loadConfig();
  }

  async _loadConfig() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    try {
      const res = await fetch('/api/config', { cache: 'no-store' });
      if (!res.ok) return;
      const cfg = await res.json();
      if (cfg?.admobRewardedUnitId) {
        this.admobRewardedUnitId = String(cfg.admobRewardedUnitId);
      }
    } catch (e) {}
  }

  _detectPlatform() {
    if (typeof window === 'undefined') return 'web_sim';
    if (window.AdMob || window.Capacitor?.Plugins?.AdMob) return 'admob';
    if (typeof window.adBreak === 'function') return 'h5_ads';
    return 'web_sim';
  }

  _ensureDailyReset(state) {
    if (!state) return;
    const today = todayKey();
    if (state.dailyAdsDate !== today) {
      state.dailyAdsDate = today;
      state.dailyAdsWatched = 0;
    }
  }

  getDailyRemaining(state) {
    if (!state) return REWARDED_AD_CONFIG.dailyLimit;
    this._ensureDailyReset(state);
    const watched = Number(state.dailyAdsWatched || 0);
    return Math.max(0, REWARDED_AD_CONFIG.dailyLimit - watched);
  }

  getCooldownRemaining(state) {
    if (!state) return 0;
    if (state.vipNoAds) return 0;
    const last = Number(state.lastAdTime || 0);
    if (!last) return 0;
    const elapsedSec = (Date.now() - last) / 1000;
    return Math.max(0, Math.ceil(REWARDED_AD_CONFIG.cooldownSec - elapsedSec));
  }

  cancelActive() {
    if (this._activeTimer) {
      clearInterval(this._activeTimer);
      this._activeTimer = null;
    }
    if (this._activeResolve) {
      const done = this._activeResolve;
      this._activeResolve = null;
      done({ ok: false, cancelled: true });
    }
  }

  async _recordOnServer(placement) {
    try {
      const res = await fetch('/api/reward-ad', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placement, platform: this.platform, ts: Date.now() }),
      });
      if (res.ok) {
        const data = await res.json();
        return data.receiptId || `ad_${Date.now()}`;
      }
    } catch (e) {}
    return `ad_local_${Date.now()}`;
  }

  async showRewardedAd({ state, placement = 'jeton', onTick, onComplete, onCancel } = {}) {
    this.platform = this._detectPlatform();
    if (state) this._ensureDailyReset(state);

    const remaining = this.getDailyRemaining(state);
    if (remaining <= 0) {
      return { ok: false, placement, reason: 'daily_limit' };
    }
    const cd = this.getCooldownRemaining(state);
    if (cd > 0) {
      return { ok: false, placement, reason: 'cooldown', cooldownSec: cd };
    }

    const finalize = async () => {
      const receiptId = await this._recordOnServer(placement);
      if (state) {
        this._ensureDailyReset(state);
        state.dailyAdsWatched = Number(state.dailyAdsWatched || 0) + 1;
        state.lastAdTime = Date.now();
      }
      const result = { ok: true, placement, receiptId, platform: this.platform };
      if (typeof onComplete === 'function') onComplete(result);
      return result;
    };

    // VIP No-Ads instant reward claim
    if (state?.vipNoAds) {
      if (typeof onTick === 'function') onTick(0, 1);
      return await finalize();
    }

    // Native AdMob bridge (Capacitor / Android wrapper)
    if (this.platform === 'admob') {
      try {
        const admob = window.Capacitor?.Plugins?.AdMob || window.AdMob;
        const adId = this.admobRewardedUnitId;
        if (!this._admobInitialized && typeof admob?.initialize === 'function') {
          await admob.initialize({});
          this._admobInitialized = true;
        }
        if (admob?.prepareRewardVideoAd && admob?.showRewardVideoAd) {
          await admob.prepareRewardVideoAd({ adId });
          await admob.showRewardVideoAd();
          return await finalize();
        }
        if (admob?.showRewardVideoAd) {
          await admob.showRewardVideoAd({ adId });
          return await finalize();
        }
        if (admob?.showRewarded) {
          await admob.showRewarded({ adId });
          return await finalize();
        }
      } catch (err) {
        if (typeof onCancel === 'function') onCancel(err);
        return { ok: false, placement, cancelled: true, error: err?.message };
      }
    }

    // Google H5 Games Ads Placement API
    if (this.platform === 'h5_ads') {
      return await new Promise((resolve) => {
        let settled = false;
        window.adBreak({
          type: 'reward',
          name: placement,
          beforeReward: (showAdFn) => showAdFn(),
          adViewed: async () => {
            if (settled) return;
            settled = true;
            resolve(await finalize());
          },
          adDismissed: () => {
            if (settled) return;
            settled = true;
            if (typeof onCancel === 'function') onCancel();
            resolve({ ok: false, placement, cancelled: true });
          },
        });
      });
    }

    // Web simulation countdown (5 seconds)
    const duration = REWARDED_AD_CONFIG.simDurationSec;
    this.cancelActive();
    return await new Promise((resolve) => {
      let elapsed = 0;
      const stepMs = 100;
      if (typeof onTick === 'function') onTick(duration, 0);

      const finishCancelled = (res) => {
        if (this._activeTimer) {
          clearInterval(this._activeTimer);
          this._activeTimer = null;
        }
        this._activeResolve = null;
        if (typeof onCancel === 'function') onCancel();
        resolve({ ...res, placement });
      };

      this._activeResolve = finishCancelled;
      this._activeTimer = setInterval(async () => {
        elapsed += stepMs / 1000;
        const left = Math.max(0, duration - elapsed);
        const pct = Math.min(1, elapsed / duration);
        if (typeof onTick === 'function') onTick(left, pct);
        if (elapsed >= duration) {
          clearInterval(this._activeTimer);
          this._activeTimer = null;
          this._activeResolve = null;
          resolve(await finalize());
        }
      }, stepMs);
    });
  }
}
