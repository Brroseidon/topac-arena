@echo off
chcp 65001 >nul
setlocal EnableExtensions

echo ========================================================
echo   TOPAÇ — Android / Google Play Paketleme Yardımcısı
echo ========================================================
echo.

where python >nul 2>nul
if errorlevel 1 (
    echo [HATA] Python bulunamadı. Lütfen Python 3.10+ kurun: https://www.python.org/downloads/
    exit /b 1
)

echo [1/4] Web paket klasörü (www\) oluşturuluyor...
python build_www.py
if errorlevel 1 (
    echo [HATA] build_www.py başarısız oldu.
    exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
    echo.
    echo [BİLGİ] Node.js / npm kurulu değil.
    echo Lokal Android Studio derlemesi için:
    echo   1. Node.js LTS kurun: https://nodejs.org/
    echo   2. JDK 17 ve Android Studio kurun: https://developer.android.com/studio
    echo.
    echo SIFIR KURULUMLU ALTERNATİF (ÖNERİLEN):
    echo   Bu projeyi GitHub'a yükleyip Actions sekmesinden
    echo   "Android Google Play Build (.aab)" iş akışını çalıştırarak
    echo   bulutta hazır imzalanabilir .aab ve .apk indirebilirsiniz!
    echo   Ayrıntılar: GOOGLE_PLAY_YAYIN_REHBERI.md
    exit /b 0
)

where java >nul 2>nul
if errorlevel 1 (
    echo.
    echo [UYARI] Java (JDK 17) bulunamadı. Gradle derlemesi için JDK 17 gereklidir.
    echo   GitHub Actions bulut derlemesini kullanabilir veya Temurin JDK 17 kurabilirsiniz.
)

echo [2/4] npm paketleri kuruluyor...
call npm install
if errorlevel 1 (
    echo [HATA] npm install başarısız oldu.
    exit /b 1
)

if not exist "android\" (
    echo [3/4] Capacitor Android projesi ekleniyor...
    call npx cap add android
    if errorlevel 1 (
        echo [HATA] npx cap add android başarısız oldu.
        exit /b 1
    )
) else (
    echo [3/4] Mevcut android\ klasörü bulundu, senkronize ediliyor...
)

echo [4/4] Web dosyaları Android projesine senkronize ediliyor...
call npx cap sync android
if errorlevel 1 (
    echo [HATA] npx cap sync android başarısız oldu.
    exit /b 1
)

echo.
echo [HAZIR] Android Studio'da açmak için:
echo   npx cap open android
echo veya bulutta otomatik .aab üretmek için:
echo   GitHub Actions -> "Android Google Play Build (.aab)"
echo.
endlocal
