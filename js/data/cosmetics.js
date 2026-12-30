// Detaylı Karakter Özelleştirme Seçenekleri + 6 Karakter Seslendirme Paketi
export const SKIN_TONES = ['#f6d5be', '#e8be9e', '#d9a47f', '#c4865a', '#9e623d', '#6e4228'];

export const HAIR_STYLES = [
  { id: 'spiky', name: 'Dikenli' },
  { id: 'ponytail', name: 'At Kuyruğu' },
  { id: 'braid', name: 'Göktürk Örgü' },
  { id: 'short', name: 'Kısa Kesim' },
  { id: 'long', name: 'Uzun Dalgalı' },
  { id: 'topknot', name: 'Savaşçı Topuz' },
];

export const EYEBROW_STYLES = ['Sert Çatık', 'Düz Klasik', 'İnce Kavisli', 'Kalın Savaşçı', 'Yara İzli'];
export const NOSE_STYLES = ['Anime Çizgi', 'Keskin', 'Küçük', 'Geniş', 'Kemerli'];
export const MOUTH_STYLES = ['Sırıtma (Smirk)', 'Kararlı Düz', 'Tebessüm', 'Ciddi', 'Savaş Çığlığı'];
export const BEARD_STYLES = ['Yok (Traşlı)', 'Kirli Sakal', 'Top Sakal', 'Göktürk Bıyığı', 'Kısa Sakal'];
export const FACE_MARKS = ['Yok', 'Savaş Boyası', 'Çiller', 'Yara İzi'];
export const HEADGEAR = ['Yok', 'Ters Şapka', 'Alın Bandı'];
export const LEG_STYLES = ['Kargo Pantolon', 'Dar Eşofman', 'Bozkır Şalvarı', 'Kısa Şort'];
export const FOOT_STYLES = ['2000 Sneaker', 'Bozkır Çizmesi', 'Koşu Ayakkabısı', 'Deri Bot'];
export const HAND_STYLES = ['Parmaksız Eldiven', 'Bileklikli', 'Bandaj Sargılı', 'Çelik Muhafaza'];

export const HAIR_COLORS = ['#151314', '#1e2a4a', '#5d78a6', '#e5c138', '#3b2416', '#6f4222', '#b57c3a', '#d4d4d8', '#7f1d1d', '#0f766e', '#4c1d95'];
export const EYE_COLORS = ['#2b1d12', '#1d4ed8', '#15803d', '#a16207', '#06b6d4', '#b91c1c'];

export const OUTFITS = [
  { id: 'gokturk', name: 'Göktürk Savaşçı', cape: true, shoulder: true },
  { id: 'neokent', name: 'Neokent Siber', cape: false, shoulder: false, neon: true },
  { id: 'altay', name: 'Altay Keşifçi', cape: true, shoulder: false },
  { id: 'champion', name: 'Şampiyon Zırhı', cape: true, shoulder: true, goldTrim: true },
  { id: 'shadow', name: 'Gölge Pelerini', cape: true, shoulder: true },
  { id: 'shaman', name: 'Bozkır Şamanı', cape: false, shoulder: true, goldTrim: true },
];

export const OUTFIT_PRIMARY = ['#1b2a4a', '#1e1b24', '#c81e2b', '#0e7490', '#ea580c', '#1d4ed8', '#164e3e', '#5c1824', '#334155', '#6b4f1d', '#0f3d56', '#3b0764'];
export const OUTFIT_ACCENT = ['#2ee6d6', '#e5b84b', '#e84855', '#38d39f', '#f97316', '#f8fafc', '#a855f7', '#facc15'];

export const VOICE_PACKS = [
  {
    id: 'voice_m_hero', name: 'Genç Kahraman (Erkek)', baseFreq: 215,
    lines: {
      launch: '3... 2... 1... FIRLAT!',
      dash: 'Hızlan!',
      jump: 'Havalan!',
      q: 'İşte başlıyoruz!',
      e: 'Şimdi gücümü gör!',
      r: 'UYAN KUTSAL RUH! Bütün gücünü serbest bırak!'
    }
  },
  {
    id: 'voice_m_calm', name: 'Soğukkanlı Usta (Erkek)', baseFreq: 165,
    lines: {
      launch: 'Dönüş başlasın.',
      dash: 'Geç bakalım.',
      jump: 'Yukarı!',
      q: 'Hamlemi oku.',
      e: 'Savunma açıldı.',
      r: 'Zamanı geldi... Hükmünü ver!'
    }
  },
  {
    id: 'voice_m_deep', name: 'Bozkır Savaşçısı (Tok)', baseFreq: 122,
    lines: {
      launch: 'GÖK TENGRİ ADINA, FIRLAT!',
      dash: 'EZ GEÇ!',
      jump: 'SIÇRA!',
      q: 'Kırılacaksın!',
      e: 'Durdurulamaz!',
      r: 'TAMAG\'IN VE GÖĞÜN GAZABIYLA UYAN!'
    }
  },
  {
    id: 'voice_f_hero', name: 'Cesur Blader (Kadın)', baseFreq: 310,
    lines: {
      launch: 'Hazır mısın? FIRLAT!',
      dash: 'Yakala yakalayabilirsen!',
      jump: 'Yüksel!',
      q: 'Sıra bende!',
      e: 'Hızlanıyoruz!',
      r: 'PARLA KUTSAL RUHUM! Zafer bizim!'
    }
  },
  {
    id: 'voice_f_mystic', name: 'Bilge Şaman (Kadın)', baseFreq: 265,
    lines: {
      launch: 'Ruhların nefesiyle dön.',
      dash: 'Rüzgar gibi!',
      jump: 'Süzül!',
      q: 'Mühür açılıyor.',
      e: 'Kalkan yüksel!',
      r: 'Kadim ışıklar topacımda toplansın!'
    }
  },
  {
    id: 'voice_f_fierce', name: 'Ateşli Rakip (Kadın)', baseFreq: 350,
    lines: {
      launch: 'Geri adım yok, FIRLAT!',
      dash: 'Tam isabet!',
      jump: 'Üstten geliyorum!',
      q: 'Bunu beklemiyordun!',
      e: 'Daha yeni başladık!',
      r: 'BÜTÜN GÜCÜYLE SALDIR! SON HAMLE!'
    }
  }
];

export const VOICE_MAP = Object.fromEntries(VOICE_PACKS.map(v => [v.id, v]));
