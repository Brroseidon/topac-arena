// 8 Kutsal Türk Mitolojisi Canavarı (+ "none" = Ahşap Ruhsuz Başlangıç)
export const SPIRITS = [
  {
    id: 'none',
    name: 'Ruhsuz (Ahşap)',
    title: 'Geleneksel Kızılçam',
    role: 'Başlangıç',
    starter: false,
    priceRuh: 0,
    element: 'ahşap',
    primaryColor: '#c49052',
    secondaryColor: '#8c6130',
    unlockBiome: 'forest',
    unlockHint: 'Başlangıç Ahşap Topacı',
    stats: { atk: 4, def: 4, sta: 6, spd: 5, spi: 0 },
    lore: 'Henüz kutsal ruh mühürlenmemiş geleneksel kızılçam topacı. Maçlardan Ruh Puanı biriktirip dükkandan yeni ruh ve topaç alabilirsin.',
    skills: {
      q: { name: 'Ahşap Darbe', short: 'Darbe', cd: 6.5, type: 'dash_slash', desc: 'Basit ileri çarpışma darbesi.' },
      e: { name: 'Denge Duruşu', short: 'Denge', cd: 10, type: 'armor_up', duration: 3.0, desc: '3 sn darbelere direnç sağlar.' },
      r: { name: 'Usta Dönüşü', short: 'DÖNÜŞ', type: 'buff_atk', desc: 'Ahşap topacı hızlandırıp güçlendirir.' }
    }
  },
  {
    id: 'bozkurt',
    name: 'Bozkurt',
    title: 'Asena — Bozkırın Rehberi',
    role: 'Saldırı / Hız',
    starter: true,
    element: 'rüzgar-çelik',
    primaryColor: '#2ee6d6',
    secondaryColor: '#cbd5e1',
    unlockBiome: 'forest',
    unlockHint: 'Başlangıç ruhu veya Altay Ormanı',
    stats: { atk: 18, def: 8, sta: 10, spd: 16, spi: 12 },
    lore: 'Ergenekon\'un dar geçitlerinden Türk boylarına yol gösteren gök yeleli kutsal kurt. Topacın ucuna öfkesini değil, yılmaz bir özgürlük ateşini işler.',
    skills: {
      q: { name: 'Kurt Pençesi', short: 'Pençe', cd: 6, type: 'dash_slash', desc: 'Rakibe ileri atılıp yüksek çarpışma ve dayanıklılık hasarı verir.' },
      e: { name: 'Sürü Uluması', short: 'Uluma', cd: 10, type: 'buff_atk', duration: 4.5, desc: '4.5 sn boyunca saldırı gücünü %45 ve hızını %25 artırır.' },
      r: { name: 'Gök Kurt Hücumu', short: 'HÜCUM', type: 'ult_wolf', desc: 'Devasa Bozkurt ruhunu çağırıp arenayı yaran şok dalgalı üçlü hücum yapar.' }
    }
  },
  {
    id: 'tulpar',
    name: 'Tulpar',
    title: 'Gök Kanatlı At',
    role: 'Hız / Hava',
    starter: true,
    element: 'hava',
    primaryColor: '#38bdf8',
    secondaryColor: '#f8fafc',
    unlockBiome: 'desert',
    unlockHint: 'Başlangıç ruhu veya Kızılkum Çölü',
    stats: { atk: 13, def: 7, sta: 12, spd: 22, spi: 14 },
    lore: 'Manas Destanı\'nda gökyüzünü yırtan kanatlı efsanevi at. Süzüldüğü yerde rüzgar keskinleşir, hiçbir tuzak ona değemez.',
    skills: {
      q: { name: 'Fırtına Kanadı', short: 'Kanat', cd: 5.5, type: 'wind_knock', desc: 'İleriye rüzgar patlaması gönderir, rakibi halka dışına iter.' },
      e: { name: 'Rüzgar Girdabı', short: 'Girdap', cd: 9.5, type: 'vortex_lift', desc: 'Etrafında rakibi savuran ve zıplama gücünü artıran hortum açar.' },
      r: { name: 'Gök Süvarisi Dalışı', short: 'DALIŞ', type: 'ult_tulpar', desc: 'Gökyüzüne yükselip ses hızıyla yere çakılır, devasa hava dalgası saçar.' }
    }
  },
  {
    id: 'umay',
    name: 'Umay Ana',
    title: 'Hayat ve Şifa Ruhu',
    role: 'Dayanıklılık / Şifa',
    starter: true,
    element: 'yaşam',
    primaryColor: '#38d39f',
    secondaryColor: '#f4d27d',
    unlockBiome: 'forest',
    unlockHint: 'Başlangıç ruhu veya Altay Ormanı',
    stats: { atk: 9, def: 13, sta: 22, spd: 10, spi: 18 },
    lore: 'Yaşam ağacının koruyucusu, merhamet ve dirilişin kutsal anası. Yıpranan topacı yeniden canlandırır, en sert darbeleri emer.',
    skills: {
      q: { name: 'Hayat Nefesi', short: 'Nefes', cd: 8, type: 'heal_rpm', desc: 'RPM ve dayanıklılığın %18\'ini anında yeniler.' },
      e: { name: 'Kutsal Kökler', short: 'Kökler', cd: 10, type: 'root_slow', desc: 'Rakibi altın köklerle 3 sn yavaşlatır ve dönüşünü çeker.' },
      r: { name: 'Umay\'ın Koruması', short: 'KORUMA', type: 'ult_umay', desc: 'Kutsal yaşam kalkanı açar, can/RPM yeniler ve rakibi geri püskürtür.' }
    }
  },
  {
    id: 'sahmeran',
    name: 'Şahmeran',
    title: 'Yılanların Bilge Kraliçesi',
    role: 'Denge / Zehir',
    starter: false,
    element: 'zümrüt',
    primaryColor: '#a855f7',
    secondaryColor: '#10b981',
    unlockBiome: 'swamp',
    unlockHint: 'Karanlık Sazlık / Yeraltı Kanalı anomalisi',
    stats: { atk: 15, def: 12, sta: 15, spd: 14, spi: 18 },
    lore: 'Yeraltı bahçelerinin bilge ve ölümsüz kraliçesi. Zümrüt nefesi rakibin gücünü sömürürken aynası gelen darbeyi geri yansıtır.',
    skills: {
      q: { name: 'Zümrüt Diş', short: 'Diş', cd: 6, type: 'poison_bolt', desc: 'Rakibi zehirleyerek 4 sn boyunca sürekli RPM emer.' },
      e: { name: 'Bilgelik Aynası', short: 'Ayna', cd: 11, type: 'reflect_shield', duration: 3, desc: '3 sn gelen darbeleri azaltıp rakibe yansıtır.' },
      r: { name: 'Zümrüt Sarmal', short: 'SARMAL', type: 'ult_sahmeran', desc: 'Arenayı zümrüt yılan sarmalına boğar, enerji emer ve patlatır.' }
    }
  },
  {
    id: 'tepegoz',
    name: 'Tepegöz',
    title: 'Dede Korkut\'un Kaya Devi',
    role: 'Savunma / Kaya',
    starter: false,
    element: 'toprak',
    primaryColor: '#f59e0b',
    secondaryColor: '#57534e',
    unlockBiome: 'ruins',
    unlockHint: 'Göktürk Harabeleri anomalisi',
    stats: { atk: 16, def: 24, sta: 16, spd: 6, spi: 12 },
    lore: 'Tek gözünde dağların ağırlığını taşıyan yenilmez dev. Çeliğe bile dayanıklı derisiyle hiçbir saldırıya boyun eğmez.',
    skills: {
      q: { name: 'Kaya Ezici', short: 'Ezici', cd: 6.5, type: 'heavy_slam', desc: 'Zıplayıp yere iner, ağır şok dalgası ile rakibi savurur.' },
      e: { name: 'Granit Zırh', short: 'Zırh', cd: 11, type: 'armor_up', duration: 4.5, desc: '4.5 sn boyunca %60 hasar azaltma ve savrulma direnci sağlar.' },
      r: { name: 'Dev Sarsıntısı', short: 'SARSINTI', type: 'ult_tepegoz', desc: 'Tüm arenayı titreten deprem yaratır ve rakibi havaya fırlatır.' }
    }
  },
  {
    id: 'ulgen',
    name: 'Ülgen',
    title: 'Ak Bulutların Şimşek Hanı',
    role: 'Şimşek / Denge',
    starter: false,
    element: 'yıldırım',
    primaryColor: '#fde047',
    secondaryColor: '#60a5fa',
    unlockBiome: 'harbor',
    unlockHint: 'Boğaz Limanı / Erciyes Zirvesi anomalisi',
    stats: { atk: 19, def: 13, sta: 14, spd: 17, spi: 20 },
    lore: 'Gök katlarının aydınlık hükümdarı. Yıldırımları ne kadar sertse, adaleti de o kadar parlaktır.',
    skills: {
      q: { name: 'Yıldırım Atılımı', short: 'Yıldırım', cd: 5.5, type: 'blink_strike', desc: 'Işık hızında rakibin yanına sıçrayıp şimşek çarpar.' },
      e: { name: 'Ak Bulut Haresi', short: 'Hare', cd: 9.5, type: 'storm_ring', desc: 'Etrafında elektrik halkası oluşturup yaklaşan rakibi yakar.' },
      r: { name: 'Altın Şimşek Fırtınası', short: 'FIRTINA', type: 'ult_ulgen', desc: 'Gökten peş peşe 5 altın yıldırım indirir ve rakibin dengesini bozar.' }
    }
  },
  {
    id: 'erlik',
    name: 'Erlik Han',
    title: 'Tamag\'ın Demir Hükümdarı',
    role: 'Karanlık / Saldırı',
    starter: false,
    element: 'karanlık-demir',
    primaryColor: '#e84855',
    secondaryColor: '#1e1b24',
    unlockBiome: 'volcano',
    unlockHint: 'Nemrut Krateri anomalisi veya Bölüm 5',
    stats: { atk: 27, def: 12, sta: 11, spd: 16, spi: 22 },
    lore: 'Yeraltı aleminin korkulan demir hükümdarı. Obsidyen ve kızıl ateşten doğan gücü, dikkatsiz rakipleri tek darbede parçalar.',
    skills: {
      q: { name: 'Kara Çekim', short: 'Çekim', cd: 6.5, type: 'gravity_pull', desc: 'Rakibi kendine çekip ağır karanlık darbe vurur.' },
      e: { name: 'Demir Dikenler', short: 'Diken', cd: 10, type: 'obsidian_spikes', desc: 'Rakibin altında obsidyen dikenler çıkarıp zıplatır ve hasar verir.' },
      r: { name: 'Tamag\'ın Gazabı', short: 'GAZAP', type: 'ult_erlik', desc: 'Kızıl kara delik açarak rakibi yutar ve büyük bir patlamayla fırlatır.' }
    }
  },
  {
    id: 'kayra',
    name: 'Kayra Han',
    title: 'Göklerin Yüce Yaratıcısı',
    role: 'Efsanevi / Hükümdar',
    starter: false,
    element: 'ilahi-gök',
    primaryColor: '#fef08a',
    secondaryColor: '#2ee6d6',
    unlockBiome: 'celestial',
    unlockHint: 'Gök Tengri Tapınağı / Final Şampiyonluğu',
    stats: { atk: 25, def: 20, sta: 22, spd: 20, spi: 28 },
    lore: 'Tüm alemlerin, güneşin ve yıldızların üstündeki yüce gök kudreti. Onu uyandırabilen tek kişi Gök Tengri Şampiyonu unvanını taşır.',
    skills: {
      q: { name: 'Gök Işını', short: 'Işın', cd: 5.5, type: 'sky_beam', desc: 'Altın gök ışını ile rakibi uzaktan sarsar ve yavaşlatır.' },
      e: { name: 'Yaratılış Kalkanı', short: 'Kalkan', cd: 10.5, type: 'divine_shield', duration: 3.5, desc: '3.5 sn mutlak koruma ve saniyede %5 RPM yenilenmesi.' },
      r: { name: 'Göklerin Hükmü', short: 'HÜKÜM', type: 'ult_kayra', desc: 'Gök kubbeyi aralayıp devasa altın sütun indirerek rakibi ezip savurur.' }
    }
  }
];

export const SPIRIT_MAP = Object.fromEntries(SPIRITS.map(s => [s.id, s]));
export const STARTER_SPIRITS = SPIRITS.filter(s => s.starter);
