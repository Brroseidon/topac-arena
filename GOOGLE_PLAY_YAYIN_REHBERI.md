# TOPAÇ — Google Play Yayın Rehberi

Bu rehber, **TOPAÇ — Kutsal Ruhlar Arenası** (`com.topac.arena`) oyununu Google Play Console'a yüklemek, `.aab` paketi üretmek ve ödeme/reklam sistemlerini bağlamak için gereken tüm adımları içerir.

> [!NOTE]
> Bu bilgisayarda Node.js / JDK / Android Studio kurulu olmasa bile **Seçenek A (GitHub Actions Bulut Derleme)** ile tek tıkla hazır `.aab` ve `.apk` üretebilirsiniz.

---

## Seçenek A: Bulut Üzerinden Sıfır Kurulumla `.aab` Üretme (Önerilen)

Depoda hazır bulunan iş akışı: [`.github/workflows/android-play-build.yml`](.github/workflows/android-play-build.yml)

1. Proje klasörünü bir GitHub deposuna yükleyin (`git push`).
2. İsteğe bağlı olarak GitHub deposunda **Settings → Secrets and variables → Actions** altına şu gizli değişkenleri ekleyin:
   - `ADMOB_APP_ID`: Gerçek AdMob Uygulama Kimliğiniz (`ca-app-pub-3215123292101296~5131310545`).
   - `ANDROID_KEYSTORE_BASE64`: Release keystore dosyasının base64 çıktısı.
   - `ANDROID_KEYSTORE_PASSWORD`: Keystore şifresi.
   - `ANDROID_KEY_ALIAS`: Anahtar takma adı (ör. `topac-release`).
   - `ANDROID_KEY_PASSWORD`: Anahtar şifresi.
3. GitHub'da **Actions → Android Google Play Build (.aab) → Run workflow** düğmesine basın (veya `v1.0.0` şeklinde git etiketi pushlayın).
4. İşlem bitince **Artifacts → `topac-android-release`** altından:
   - `app-release.aab` (Google Play Console yükleme dosyası)
   - `app-release.apk` (cihazda hızlı test dosyası)
   indirin.

---

## Seçenek B: Lokal `build_android.bat` + Android Studio / Capacitor

1. **Ön gereksinimler**: Python 3.10+, Node.js LTS (20+), Temurin JDK 17 ve Android Studio.
2. Proje kökünde [`build_android.bat`](build_android.bat) dosyasını çalıştırın:
   - `python build_www.py` ile temiz `www/` klasörünü oluşturur.
   - `npm install` ile Capacitor ve AdMob eklentilerini kurar.
   - `android/` yoksa `npx cap add android` çalıştırır, ardından `npx cap sync android` yapar.
3. Android Studio'yu açın:
   ```bash
   npx cap open android
   ```
4. **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)** adımıyla imzalı paket üretin.
5. Önerilen ayarlar (`capacitor.config.json`): `appId: "com.topac.arena"`, `webDir: "www"`, `androidScheme: "https"`.

---

## Seçenek C: Bubblewrap (TWA — Trusted Web Activity)

Oyunu HTTPS alan adında barındırıyorsanız Chrome TWA ile de paketleyebilirsiniz:

1. Canlı HTTPS adresleri:
   - **Ana Site (Cloudflare Workers):** https://topac-arena.sd-artstudio07.workers.dev/
   - **Yedek Site (GitHub Pages):** https://brroseidon.github.io/topac-arena/
   - **Gizlilik Politikası:** https://topac-arena.sd-artstudio07.workers.dev/privacy
2. Play Console'daki SHA-256 uygulama imzalama parmak izini `.well-known/assetlinks.json` dosyasına yazın ve şu adreste erişilebilir kılın:
   ```
   https://topac-arena.sd-artstudio07.workers.dev/.well-known/assetlinks.json
   ```
3. Bubblewrap ile paketi üretin:
   ```bash
   npm i -g @bubblewrap/cli
   npx @bubblewrap/cli build
   ```
4. `PaymentBridge`, TWA ortamında `window.getDigitalGoodsService` üzerinden Google Play Billing'i otomatik algılar ve tüketilebilir Jeton paketlerinde `service.consume(purchaseToken)` çağırır.

---

## D. Google Play Console Varlık ve Ürün Yükleme Adımları

Projede mağaza yayını için hazırlanmış hazır dosyalar:

1. **Mağaza Görselleri**:
   - Uygulama simgesi: `assets/icons/icon-512.png` (`512x512`)
   - Özellik grafiği (Feature Graphic): `google_play/feature_graphic_1024x500.png` (`1024x500`)
   - Ekran görüntüleri: `google_play/screenshots/` klasöründeki `1280x720` görseller
2. **Mağaza Metinleri (TR & EN)**:
   - `google_play/store_listing_tr_en.md` içindeki başlık, kısa/uzun açıklama, kategori, etiket, IARC içerik derecelendirmesi ve Data Safety yanıtlarını Play Console'a yapıştırın.
3. **Uygulama İçi Ürünler (SKUs)**:
   - Play Console → **Monetize → Products → In-app products → Import** üzerinden `google_play/play_products.csv` dosyasını içe aktarın.
   - 6 SKU: `topac_jeton_100`, `topac_jeton_350`, `topac_jeton_900`, `topac_jeton_2500`, `topac_starter_bundle`, `topac_no_ads_vip`.
4. **Gizlilik Politikası & Veri Silme URL'si**:
   - Play Console → **App content → Privacy policy** alanına canlı URL'yi girin:
     `https://topac-arena.sd-artstudio07.workers.dev/privacy`
   - Destek e-postası: `sd.artstudio07@gmail.com`
5. **Canlı Sunucu Yapılandırması (`server.py`)**:
   - Ortam değişkenleri ile yapılandırılabilir:
     - `GOOGLE_PLAY_PACKAGE_NAME` (varsayılan: `com.topac.arena`)
     - `TOPAC_BILLING_MODE` (ör. `google_play` / `web_sandbox`)
     - `ADMOB_REWARDED_UNIT_ID` (varsayılan test ödüllü reklam birimi)
   - `GET /api/config` istemciye çalışma zamanı yapılandırmasını döndürür.
   - `POST /api/verify-purchase` canlı ortamda Google Play Developer API (`purchases.products.get`) veya web için Stripe/iyzico token doğrulamasıyla genişletilmelidir.
