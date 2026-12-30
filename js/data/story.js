// 2 Saatlik Hikaye Modu ("Göklerin Mirası"), Yan Görevler, Turnuvalar, Rakipler ve Kadim Yazıtlar

export const RIVALS = {
  kagan_jr: {
    name: 'Kaya', title: 'Altay Çırağı', personality: 'aggressive', arena: 'forest',
    topac: { ring: 'ring_wolf', disk: 'disk_bal', tip: 'tip_flat', spirit: 'bozkurt', finish: 'steel', primaryColor: '#ef4444', secondaryColor: '#f59e0b', upgradeLevel: 1 },
    avatar: { gender: 'male', skin: '#e8be9e', hairStyle: 'spiky', hairColor: '#3b2416', eyeColor: '#2b1d12', outfit: 'altay', primary: '#5c1824', accent: '#f59e0b' }
  },
  selin: {
    name: 'Selin', title: 'Rüzgar Dansçısı', personality: 'agile', arena: 'forest',
    topac: { ring: 'ring_wing', disk: 'disk_wind', tip: 'tip_spring', spirit: 'tulpar', finish: 'chrome', primaryColor: '#38bdf8', secondaryColor: '#ffffff', upgradeLevel: 2 },
    avatar: { gender: 'female', skin: '#f6d5be', hairStyle: 'ponytail', hairColor: '#6f4222', eyeColor: '#1d4ed8', outfit: 'altay', primary: '#0f3d56', accent: '#2ee6d6' }
  },
  demir_usta: {
    name: 'Usta Demir', title: 'Altay Topaç Demircisi', personality: 'defensive', arena: 'ruins',
    topac: { ring: 'ring_iron', disk: 'disk_core', tip: 'tip_cone', spirit: 'tepegoz', finish: 'damascus', primaryColor: '#f59e0b', secondaryColor: '#94a3b8', upgradeLevel: 3 },
    avatar: { gender: 'male', skin: '#d9a47f', hairStyle: 'short', hairColor: '#d4d4d8', eyeColor: '#a16207', outfit: 'gokturk', primary: '#334155', accent: '#e5b84b' }
  },
  batur: {
    name: 'Batur', title: 'Bozkır Akıncısı', personality: 'aggressive', arena: 'desert',
    topac: { ring: 'ring_iron', disk: 'disk_oct', tip: 'tip_flat', spirit: 'bozkurt', finish: 'gold', primaryColor: '#f97316', secondaryColor: '#fde047', upgradeLevel: 3 },
    avatar: { gender: 'male', skin: '#c4865a', hairStyle: 'braid', hairColor: '#151314', eyeColor: '#2b1d12', outfit: 'gokturk', primary: '#6b4f1d', accent: '#f97316' }
  },
  aylin: {
    name: 'Aylin', title: 'Sazlık Kahini', personality: 'tactical', arena: 'swamp',
    topac: { ring: 'ring_emerald', disk: 'disk_wide', tip: 'tip_ball', spirit: 'sahmeran', finish: 'turquoise', primaryColor: '#a855f7', secondaryColor: '#10b981', upgradeLevel: 4 },
    avatar: { gender: 'female', skin: '#e8be9e', hairStyle: 'long', hairColor: '#151314', eyeColor: '#15803d', outfit: 'shaman', primary: '#164e3e', accent: '#a855f7' }
  },
  yagiz: {
    name: 'Yağız', title: 'Yeraltı Gölgesi', personality: 'agile', arena: 'sewer',
    topac: { ring: 'ring_wolf', disk: 'disk_wind', tip: 'tip_spring', spirit: 'sahmeran', finish: 'obsidian', primaryColor: '#84cc16', secondaryColor: '#a855f7', upgradeLevel: 4 },
    avatar: { gender: 'male', skin: '#d9a47f', hairStyle: 'topknot', hairColor: '#151314', eyeColor: '#15803d', outfit: 'shadow', primary: '#1e1b24', accent: '#38d39f' }
  },
  melis: {
    name: 'Melis', title: 'Neokent Kraliçesi', personality: 'agile', arena: 'city',
    topac: { ring: 'ring_wing', disk: 'disk_sky', tip: 'tip_flat', spirit: 'ulgen', finish: 'chrome', primaryColor: '#ec4899', secondaryColor: '#2ee6d6', upgradeLevel: 5 },
    avatar: { gender: 'female', skin: '#f6d5be', hairStyle: 'spiky', hairColor: '#4c1d95', eyeColor: '#06b6d4', outfit: 'neokent', primary: '#1e1b24', accent: '#ec4899' }
  },
  alp: {
    name: 'Alp', title: 'Liman Kaptanı', personality: 'defensive', arena: 'harbor',
    topac: { ring: 'ring_rock', disk: 'disk_core', tip: 'tip_cone', spirit: 'tepegoz', finish: 'steel', primaryColor: '#38bdf8', secondaryColor: '#f59e0b', upgradeLevel: 5 },
    avatar: { gender: 'male', skin: '#c4865a', hairStyle: 'short', hairColor: '#3b2416', eyeColor: '#2b1d12', outfit: 'gokturk', primary: '#0f3d56', accent: '#f59e0b' }
  },
  zeynep: {
    name: 'Zeynep', title: 'Buzul Çiçeği', personality: 'tactical', arena: 'glacier',
    topac: { ring: 'ring_lotus', disk: 'disk_wide', tip: 'tip_spike', spirit: 'umay', finish: 'chrome', primaryColor: '#38bdf8', secondaryColor: '#f8fafc', upgradeLevel: 6 },
    avatar: { gender: 'female', skin: '#f6d5be', hairStyle: 'long', hairColor: '#d4d4d8', eyeColor: '#06b6d4', outfit: 'champion', primary: '#1b2a4a', accent: '#f8fafc' }
  },
  kuzey: {
    name: 'Kuzey', title: 'Şimşek Elçisi', personality: 'tactical', arena: 'glacier',
    topac: { ring: 'ring_sun', disk: 'disk_sky', tip: 'tip_mag', spirit: 'ulgen', finish: 'gold', primaryColor: '#fde047', secondaryColor: '#60a5fa', upgradeLevel: 7 },
    avatar: { gender: 'male', skin: '#e8be9e', hairStyle: 'spiky', hairColor: '#b57c3a', eyeColor: '#1d4ed8', outfit: 'champion', primary: '#1b2a4a', accent: '#facc15' }
  },
  tarkan: {
    name: 'Tarkan', title: 'Krater Yargıcı', personality: 'aggressive', arena: 'volcano',
    topac: { ring: 'ring_erlik', disk: 'disk_core', tip: 'tip_flat', spirit: 'erlik', finish: 'obsidian', primaryColor: '#e84855', secondaryColor: '#f97316', upgradeLevel: 7 },
    avatar: { gender: 'male', skin: '#9e623d', hairStyle: 'braid', hairColor: '#151314', eyeColor: '#b91c1c', outfit: 'shadow', primary: '#1e1b24', accent: '#e84855' }
  },
  umut_usta: {
    name: 'Bilge Umay', title: 'Altay Baş Şamanı', personality: 'defensive', arena: 'forest',
    topac: { ring: 'ring_lotus', disk: 'disk_sky', tip: 'tip_ball', spirit: 'umay', finish: 'gold', primaryColor: '#38d39f', secondaryColor: '#fef08a', upgradeLevel: 6 },
    avatar: { gender: 'female', skin: '#d9a47f', hairStyle: 'braid', hairColor: '#d4d4d8', eyeColor: '#15803d', outfit: 'shaman', primary: '#164e3e', accent: '#e5b84b' }
  },
  karahan: {
    name: 'Kara Han', title: 'Gölge İmparatoru', personality: 'boss', arena: 'volcano',
    topac: { ring: 'ring_erlik', disk: 'disk_core', tip: 'tip_mag', spirit: 'erlik', finish: 'obsidian', primaryColor: '#dc2626', secondaryColor: '#1e1b24', upgradeLevel: 9 },
    avatar: { gender: 'male', skin: '#c4865a', hairStyle: 'topknot', hairColor: '#151314', eyeColor: '#b91c1c', outfit: 'shadow', primary: '#1e1b24', accent: '#e84855' }
  },
  tengri_champion: {
    name: 'Kayra Elçisi', title: 'Göklerin Muhafızı', personality: 'boss', arena: 'celestial',
    topac: { ring: 'ring_sun', disk: 'disk_sky', tip: 'tip_mag', spirit: 'kayra', finish: 'gold', primaryColor: '#fef08a', secondaryColor: '#2ee6d6', upgradeLevel: 10 },
    avatar: { gender: 'male', skin: '#e8be9e', hairStyle: 'long', hairColor: '#d4d4d8', eyeColor: '#06b6d4', outfit: 'champion', primary: '#1b2a4a', accent: '#facc15' }
  },
  gok_bori: {
    name: 'GökBörü', title: 'Eski Dünya Şampiyonu', personality: 'tactical', arena: 'ruins',
    topac: { ring: 'ring_wolf', disk: 'disk_sky', tip: 'tip_spike', spirit: 'bozkurt', finish: 'turquoise', primaryColor: '#2ee6d6', secondaryColor: '#e5b84b', upgradeLevel: 8 },
    avatar: { gender: 'male', skin: '#d9a47f', hairStyle: 'braid', hairColor: '#3b2416', eyeColor: '#06b6d4', outfit: 'champion', primary: '#0f3d56', accent: '#2ee6d6' }
  },
  almila: {
    name: 'Almila', title: 'Gök Tengri Finalisti', personality: 'agile', arena: 'city',
    topac: { ring: 'ring_sun', disk: 'disk_sky', tip: 'tip_spring', spirit: 'tulpar', finish: 'chrome', primaryColor: '#38bdf8', secondaryColor: '#f4d27d', upgradeLevel: 8 },
    avatar: { gender: 'female', skin: '#f6d5be', hairStyle: 'ponytail', hairColor: '#7f1d1d', eyeColor: '#a16207', outfit: 'neokent', primary: '#5c1824', accent: '#e5b84b' }
  }
};

export const TOURNAMENTS = [
  {
    id: 'trn_altay',
    name: 'Altay Köyü Turnuvası',
    arena: 'forest',
    chapterReq: 1,
    reward: { gold: 300, ore: 14, shards: 5, unlockPart: 'disk_sky' },
    participants: ['PLAYER', 'kagan_jr', 'selin', 'batur', 'alp', 'yagiz', 'zeynep', 'aylin']
  },
  {
    id: 'trn_steppe',
    name: 'Bozkır Kadim Kupası',
    arena: 'ruins',
    chapterReq: 2,
    reward: { gold: 520, ore: 22, shards: 8, unlockPart: 'tip_spike' },
    participants: ['PLAYER', 'batur', 'demir_usta', 'aylin', 'yagiz', 'alp', 'selin', 'tarkan']
  },
  {
    id: 'trn_neokent',
    name: 'Neokent Grand Prix',
    arena: 'city',
    chapterReq: 4,
    reward: { gold: 800, ore: 30, shards: 12, unlockPart: 'ring_sun' },
    participants: ['PLAYER', 'melis', 'alp', 'kuzey', 'zeynep', 'almila', 'yagiz', 'tarkan']
  },
  {
    id: 'trn_tengri',
    name: 'Gök Tengri Dünya Şampiyonası',
    arena: 'celestial',
    chapterReq: 6,
    reward: { gold: 1500, ore: 50, shards: 25, unlockSpirit: 'kayra' },
    participants: ['PLAYER', 'gok_bori', 'almila', 'kuzey', 'melis', 'karahan', 'umut_usta', 'tengri_champion']
  }
];

export const CHAPTERS = [
  {
    num: 1, roman: 'BÖLÜM I', title: 'KÜLLERDEN UYANIŞ',
    subtitle: 'Altay Ormanı\'nın kadim topaçları yüzyıllık uykusundan uyanıyor.',
    steps: [
      {
        id: 'c1_talk_demir', type: 'talk_npc', target: 'demir_usta',
        title: 'Usta Demir ile konuş', obj: 'Hikaye düğmesine tıklayıp Usta Demir\'i dinle',
        dialogue: [
          { speaker: 'USTA DEMİR', title: 'Altay Topaç Demircisi', text: 'Geldin sonunda! Gökyüzündeki kuzey ışıkları dün gece kızardı. Bu, Kara Han\'ın Erlik mührünü kırmaya çalıştığının işaretidir.' },
          { speaker: 'USTA DEMİR', title: 'Altay Topaç Demircisi', text: 'İlk topacını dövdüm ama ruhu henüz aç. Altay Ormanı Turnuvası başlamadan önce çırak Kaya ile ısınma maçına çık.' },
        ],
        reward: { xp: 60, gold: 80, ore: 5 }
      },
      {
        id: 'c1_duel_kaya', type: 'win_duel', target: 'kagan_jr', arena: 'forest',
        title: 'Kaya ile ısınma düellosu', obj: 'Altay Ormanı\'nda Kaya\'yı yen',
        dialogue: [
          { speaker: 'KAYA', title: 'Altay Çırağı', text: 'Demek Usta Demir\'in yeni umudu sensin! Bakalım WASD kontrolün ve Shift dash\'in benim hızıma yetişecek mi!' }
        ],
        reward: { xp: 90, gold: 120, shards: 2 }
      },
      {
        id: 'c1_win_altay', type: 'win_tournament', target: 'trn_altay',
        title: 'Altay Köyü Turnuvası\'nı kazan', obj: 'Turnuvalar menüsünden ilk kupayı kaldır',
        dialogue: [
          { speaker: 'USTA DEMİR', title: 'Altay Topaç Demircisi', text: 'Muazzam bir dönüş! Şimdi artık bozkırın kadim harabelerine ve Kızılkum Çölü\'ne açılmaya hazırsın.' }
        ],
        reward: { xp: 160, gold: 200, ore: 10, unlockPart: 'ring_iron' }
      }
    ]
  },
  {
    num: 2, roman: 'BÖLÜM II', title: 'BOZKIRIN YANKISI',
    subtitle: 'Kızılkum Çölü ve Göktürk Harabeleri\'nde Tepegöz\'ün izini sür.',
    steps: [
      {
        id: 'c2_duel_batur', type: 'win_duel', target: 'batur', arena: 'desert',
        title: 'Çöl Akıncısı Batur\'u yen', obj: 'Kızılkum Çölü\'nde Batur ile çarpış',
        dialogue: [
          { speaker: 'BATUR', title: 'Bozkır Akıncısı', text: 'Kızılkum\'un rüzgarları zayıf topaçları kenarlara fırlatır! Hazırsan fırtına başlasın!' }
        ],
        reward: { xp: 140, gold: 180, ore: 8 }
      },
      {
        id: 'c2_bond_tepegoz', type: 'capture_spirit', target: 'tepegoz',
        title: 'Tepegöz ruhu ile bağ kur', obj: 'Göktürk Harabeleri\'nde Tepegöz ile yüzleş',
        dialogue: [
          { speaker: 'TEPEGÖZ', title: 'Kaya Muhafızı', text: 'Yüzyıllardır bu sütunları korurum. Sarsılmaz dönüşünü kanıtla, yoksa taşa dönersin!' }
        ],
        reward: { xp: 180, gold: 220, shards: 4 }
      },
      {
        id: 'c2_win_steppe', type: 'win_tournament', target: 'trn_steppe',
        title: 'Bozkır Kadim Kupası\'nı kazan', obj: 'Turnuva menüsünden Bozkır Kupası\'nı tamamla',
        dialogue: [
          { speaker: 'USTA DEMİR', title: 'Altay Topaç Demircisi', text: 'Harabelerin yankısı seni seçti! Bir sonraki durağın zümrüt sislerin ardındaki Karanlık Sazlık.' }
        ],
        reward: { xp: 240, gold: 320, shards: 5 }
      }
    ]
  },
  {
    num: 3, roman: 'BÖLÜM III', title: 'ZÜMRÜT GÖLGELER',
    subtitle: 'Karanlık Sazlık ve Yeraltı Kanalı\'nda Şahmeran\'ın sırrını çöz.',
    steps: [
      {
        id: 'c3_duel_aylin', type: 'win_duel', target: 'aylin', arena: 'swamp',
        title: 'Sazlık Kahini Aylin\'i yen', obj: 'Karanlık Sazlık\'ta Aylin\'e meydan oku',
        dialogue: [
          { speaker: 'AYLİN', title: 'Sazlık Kahini', text: 'Çamurun içine düşersen zıpla [SPACE]! Şahmeran\'ın zümrüt zehrine dayanabilecek misin?' }
        ],
        reward: { xp: 190, gold: 250, shards: 3 }
      },
      {
        id: 'c3_duel_yagiz', type: 'win_duel', target: 'yagiz', arena: 'sewer',
        title: 'Yağız\'ı Yeraltı Kanalı\'nda yen', obj: 'Su birikintileri ve buhar mazgallarında zafer kazan',
        dialogue: [
          { speaker: 'YAĞIZ', title: 'Yeraltı Gölgesi', text: 'Bu karanlık tüneller benim evim. Buhar mazgallarına dikkat et, gökyüzüne uçabilirsin!' }
        ],
        reward: { xp: 220, gold: 280, ore: 12 }
      },
      {
        id: 'c3_bond_sahmeran', type: 'capture_spirit', target: 'sahmeran',
        title: 'Şahmeran ile bağ kur', obj: 'Karanlık Sazlık\'ta Şahmeran\'ın sınavını geç',
        dialogue: [
          { speaker: 'ŞAHMERAN', title: 'Zümrüt Bilgesi', text: 'Gerçek güç öfke değil bilgeliktir. Zehirli dalgalarımı aşarsan ruhumu paylaşırım!' }
        ],
        reward: { xp: 240, gold: 300, shards: 5 }
      }
    ]
  },
  {
    num: 4, roman: 'BÖLÜM IV', title: 'NEON ÇELİK',
    subtitle: 'Neokent\'in dev gökdelenleri ve Boğaz Limanı\'nda teknoloji ile gelenek çarpışıyor.',
    steps: [
      {
        id: 'c4_duel_melis', type: 'win_duel', target: 'melis', arena: 'city',
        title: 'Neokent Kraliçesi Melis\'i yen', obj: 'Neokent Meydanı\'nda Melis ile yarış',
        dialogue: [
          { speaker: 'MELİS', title: 'Neokent Kraliçesi', text: 'Bozkır masalları burada sökmüyor! Hız bantlarımda kimse bana yetişemez!' }
        ],
        reward: { xp: 260, gold: 360, ore: 15 }
      },
      {
        id: 'c4_duel_alp', type: 'win_duel', target: 'alp', arena: 'harbor',
        title: 'Kaptan Alp\'i Boğaz Limanı\'nda yen', obj: 'Dalgalı güvertede dengeni koru',
        dialogue: [
          { speaker: 'ALP', title: 'Liman Kaptanı', text: 'Fırtına rüzgarı topacını savururken ayakta kalabilen gerçek bir kaptandır!' }
        ],
        reward: { xp: 270, gold: 380, shards: 5 }
      },
      {
        id: 'c4_win_neokent', type: 'win_tournament', target: 'trn_neokent',
        title: 'Neokent Grand Prix\'i kazan', obj: 'Turnuva menüsünden Grand Prix kupasını kaldır',
        dialogue: [
          { speaker: 'USTA DEMİR', title: 'Altay Topaç Demircisi', text: 'Neokent şampiyonu oldun! Artık Erciyes buzulları ve Nemrut\'un kızıl ateşi seni bekliyor.' }
        ],
        reward: { xp: 340, gold: 520, shards: 8, unlockPart: 'tip_mag' }
      }
    ]
  },
  {
    num: 5, roman: 'BÖLÜM V', title: 'ATEŞ VE BUZ',
    subtitle: 'Erciyes\'in buzullarında Ülgen\'i, Nemrut Krateri\'nde Kara Han\'ı karşıla.',
    steps: [
      {
        id: 'c5_bond_ulgen', type: 'capture_spirit', target: 'ulgen',
        title: 'Ülgen ile bağ kur', obj: 'Erciyes Zirvesi\'nde şimşek sınavını geç',
        dialogue: [
          { speaker: 'ÜLGEN', title: 'Işığın Efendisi', text: 'Gökyüzünün yıldırımları cesur yürekleri selamlar. Şimşeğime dayanabilecek misin?' }
        ],
        reward: { xp: 300, gold: 400, shards: 6 }
      },
      {
        id: 'c5_duel_tarkan', type: 'win_duel', target: 'tarkan', arena: 'volcano',
        title: 'Krater Yargıcı Tarkan\'ı yen', obj: 'Nemrut Krateri\'nin lavlarından sakın',
        dialogue: [
          { speaker: 'TARKAN', title: 'Krater Yargıcı', text: 'Kara Han\'a ulaşmak için önce benim kor alevlerimi aşmalısın!' }
        ],
        reward: { xp: 320, gold: 450, ore: 20 }
      },
      {
        id: 'c5_boss_karahan', type: 'win_duel', target: 'karahan', arena: 'volcano',
        title: 'Gölge İmparatoru Kara Han\'ı yen', obj: 'Erlik\'in kara mührünü durdur!',
        dialogue: [
          { speaker: 'KARA HAN', title: 'Gölge İmparatoru', text: 'Erlik Han\'ın demir gazabı tüm arenaları küle çevirecek! Tamag\'ın gücünü tat!' }
        ],
        reward: { xp: 450, gold: 700, shards: 12, unlockSpirit: 'erlik' }
      }
    ]
  },
  {
    num: 6, roman: 'BÖLÜM VI', title: 'GÖKLERİN HÜKMÜ',
    subtitle: 'Gök Tengri Tapınağı\'nda efsanelerin en büyüğüyle yüzleş!',
    steps: [
      {
        id: 'c6_bond_kayra', type: 'capture_spirit', target: 'kayra',
        title: 'Kayra Han\'ın sınavını geç', obj: 'Gök Tengri Tapınağı\'nda efsanevi ruhla savaş',
        dialogue: [
          { speaker: 'KAYRA ELÇİSİ', title: 'Göklerin Muhafızı', text: 'Sekiz ruhun ışığını taşıyan savaşçı... Göklerin hükmü bu arenada verilecek!' }
        ],
        reward: { xp: 500, gold: 800, shards: 15 }
      },
      {
        id: 'c6_win_tengri', type: 'win_tournament', target: 'trn_tengri',
        title: 'Gök Tengri Dünya Şampiyonası\'nı kazan', obj: 'Final kupasını kaldır ve efsane ol!',
        dialogue: [
          { speaker: 'USTA DEMİR', title: 'Altay Topaç Demircisi', text: 'Gökler senin adını yazacak! Ahşap bir topaçla başladın, şimdi Gök Tengri\'nin şampiyonusun!' }
        ],
        reward: { xp: 900, gold: 2000, shards: 30 }
      }
    ]
  }
];

export const SIDE_QUESTS = [
  { id: 'sq_desert', name: 'Çölün Kayıp Yazıtı', desc: 'Görevler & Lore arşivinde 1 Kadim Yazıt incele.', type: 'lore', targetCount: 1, reward: { gold: 160, ore: 8 } },
  { id: 'sq_swamp', name: 'Sazlıkta Av', desc: 'Herhangi bir kutsal ruh sınavını kazanıp bağ kur.', type: 'capture_any', targetCount: 1, reward: { gold: 200, shards: 3 } },
  { id: 'sq_upgrade', name: 'Usta Ocağı', desc: 'Topaç Atölyesi\'nde topacını en az Sv. 3 yap.', type: 'upgrade_lvl', targetCount: 3, reward: { gold: 240, ore: 10 } },
  { id: 'sq_lore_5', name: 'Tarihçi', desc: 'Lore arşivinden 5 Kadim Yazıt incele.', type: 'lore', targetCount: 5, reward: { gold: 400, shards: 6 } },
  { id: 'sq_arenas_3', name: 'Gezgin Savaşçı', desc: 'Hızlı veya hikaye maçlarında 3 zafer al.', type: 'wins', targetCount: 3, reward: { gold: 260, ore: 12 } },
  { id: 'sq_arenas_10', name: 'Arena Efsanesi', desc: 'Toplam 10 arena maçı kazan.', type: 'wins', targetCount: 10, reward: { gold: 700, shards: 10 } },
  { id: 'sq_spirits_4', name: 'Ruh Koleksiyoneri', desc: '4 Kutsal Canavar ile bağ kur.', type: 'spirit_count', targetCount: 4, reward: { gold: 450, shards: 8 } },
  { id: 'sq_spirits_8', name: 'Bozkırın Efendisi', desc: '8 Kutsal Canavarın tamamını topla.', type: 'spirit_count', targetCount: 8, reward: { gold: 1200, shards: 20 } },
  { id: 'sq_shop', name: 'Çarşı Ustasının Müşterisi', desc: 'Dükkandan 2 Topaç, parça veya kıyafet satın al.', type: 'shop_buy', targetCount: 2, reward: { gold: 220, ore: 12 } },
  { id: 'sq_online', name: 'Dünya Arenası', desc: 'Çevrimiçi veya Sıralamalı AI maçına çık.', type: 'online_match', targetCount: 1, reward: { gold: 350, shards: 5 } },
];

export const LORE_TABLETS = [
  { id: 'lore_1', title: 'Gök ve Yer\'in Yaratılışı', pos: { x: -16, z: -7.8 }, text: 'Kayra Han henüz göğü ve yeri ayırmadan önce, her şey uçsuz bucaksız bir dönüşün içinde sakinlikle salınırdı. İlk topaç bu ezeli dönüşün yankısıdır.' },
  { id: 'lore_2', title: 'Asena\'nın Yolu', pos: { x: 8, z: -32 }, text: 'Karanlık vadiyi aydınlatan gök yeleli Bozkurt, kırık demirden bile yenilmez bir dönüş ucu doğabileceğini öğretti.' },
  { id: 'lore_3', title: 'Tulpar\'ın Rüzgarı', pos: { x: 38, z: 2 }, text: 'Kızılkum\'un üstünde uçan kanatlı atın ayak sesleri, ilk Hız Düzlüğü uçlarını şekillendirdi.' },
  { id: 'lore_4', title: 'Umay\'ın Nefesi', pos: { x: -7, z: -56 }, text: 'Kaleiçi\'nin kadim avlusunda Umay Ana\'nın dokunduğu her ağaç, topaçların dayanıklılığını besleyen özsuyu taşır.' },
  { id: 'lore_5', title: 'Şahmeran\'ın Aynası', pos: { x: -42, z: -48 }, text: 'Sazlıkların derininde Şahmeran, zehrin de bilgelikle kullanıldığında kalkan olabileceğini yazdırdı.' },
  { id: 'lore_6', title: 'Tepegöz\'ün Kayası', pos: { x: -58, z: 68 }, text: 'Dört Orhun sütununun gölgesinde Tepegöz, en ağır darbenin bile sarsamadığı denge taşını bıraktı.' },
  { id: 'lore_7', title: 'Demirci Ocağı', pos: { x: 11, z: 12 }, text: 'Antalya\'nın modern bulvarları bile köklerini kadim demircilerin çeliğe vurduğu ilk çekiçten alır.' },
  { id: 'lore_8', title: 'Ülgen\'in Işığı', pos: { x: -24, z: -96 }, text: 'Erciyes\'in karlı zirvesinde şimşekler taşa işlendi; gökyüzünün aydınlık yüzü topaçlara hız verdi.' },
  { id: 'lore_9', title: 'Erlik\'in Mührü', pos: { x: 42, z: 68 }, text: 'Nemrut Krateri\'nin kızıl lavları arasında Erlik Han\'ın gücü yalnızca iradesi çelikten sağlam olanlara itaat eder.' },
  { id: 'lore_10', title: 'Göklerin Hükmü', pos: { x: 0, z: -98 }, text: 'Sekiz kutsal ruh tek bir yürekte birleştiğinde, Gök Tengri Tapınağı\'nın kapıları ebediyen açılır.' },
  { id: 'lore_11', title: 'Ahşap Topaçtan Efsaneye', pos: { x: 0, z: 0 }, text: 'Her büyük usta önce kızılçamdan yontulmuş sessiz bir topaçla başlar. Ruh parçasını yalnızca sabır ve çarpışma uyandırır.' },
  { id: 'lore_12', title: 'Kutsal Ruhların Çağrısı', pos: { x: 0, z: 0 }, text: 'Arenada her kıvılcım dönüşün hafızasına yazılır. Ruh barı dolduğunda bladerın iradesi gökle birleşir ve efsanevi çağrı yankılanır.' },
];

export const NPC_SPAWNS = [
  { id: 'demir_usta', name: 'Usta Demir', role: 'workshop', badge: '⚒', pos: { x: -9.5, z: -7.8 }, rivalId: 'demir_usta', label: 'Topaç Atölyesi & Hikaye' },
  { id: 'kagan_jr', name: 'Kaya', role: 'duel', badge: '⚔', pos: { x: 5.5, z: -7.8 }, rivalId: 'kagan_jr', label: 'Altay Çırağı (Düello)' },
  { id: 'trn_master', name: 'Turnuva Hakemi', role: 'tournament', badge: '🏆', pos: { x: 0, z: -38 }, rivalId: 'gok_bori', label: 'Turnuvalar' },
  { id: 'online_gate', name: 'Portal Muhafızı', role: 'online', badge: '◈', pos: { x: 13.5, z: -7.8 }, rivalId: 'almila', label: 'Çevrimiçi Arena Portalı' },
  { id: 'batur', name: 'Batur', role: 'duel', badge: '⚔', pos: { x: 42, z: 2 }, rivalId: 'batur', label: 'Çöl Akıncısı (Düello)' },
  { id: 'aylin', name: 'Aylin', role: 'duel', badge: '⚔', pos: { x: -46, z: 2 }, rivalId: 'aylin', label: 'Sazlık Kahini (Düello)' },
  { id: 'yagiz', name: 'Yağız', role: 'duel', badge: '⚔', pos: { x: -68, z: 42 }, rivalId: 'yagiz', label: 'Yeraltı Gölgesi (Düello)' },
  { id: 'melis', name: 'Melis', role: 'duel', badge: '⚔', pos: { x: 0, z: 42 }, rivalId: 'melis', label: 'Neokent Kraliçesi (Düello)' },
  { id: 'alp', name: 'Alp', role: 'duel', badge: '⚔', pos: { x: 68, z: 42 }, rivalId: 'alp', label: 'Liman Kaptanı (Düello)' },
  { id: 'tarkan', name: 'Tarkan', role: 'duel', badge: '⚔', pos: { x: 26, z: 68 }, rivalId: 'tarkan', label: 'Krater Yargıcı (Düello)' },
  { id: 'karahan', name: 'Kara Han', role: 'duel', badge: '☠', pos: { x: 0, z: 96 }, rivalId: 'karahan', label: 'Gölge İmparatoru (BOSS)' },
];

export const WILD_SPIRIT_SPAWNS = [
  { spiritId: 'bozkurt', pos: { x: -6, z: -26 }, arena: 'forest' },
  { spiritId: 'umay', pos: { x: 6, z: -68 }, arena: 'forest' },
  { spiritId: 'tulpar', pos: { x: 56, z: 2 }, arena: 'desert' },
  { spiritId: 'tepegoz', pos: { x: -30, z: -48 }, arena: 'ruins' },
  { spiritId: 'sahmeran', pos: { x: -56, z: 2 }, arena: 'swamp' },
  { spiritId: 'ulgen', pos: { x: 30, z: -48 }, arena: 'glacier' },
  { spiritId: 'erlik', pos: { x: -28, z: 68 }, arena: 'volcano' },
  { spiritId: 'kayra', pos: { x: 0, z: -96 }, arena: 'celestial' },
];
