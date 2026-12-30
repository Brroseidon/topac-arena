// Topaç Parçaları, Ahşap Başlangıç, Dükkan Kataloğu, Kıyafet Dükkanı ve Dengeli Savaş Formülü

export const ATTACK_RINGS = [
  { id: 'ring_wood', name: 'Ahşap Halka', geom: 'lotus', atk: 6, def: 6, sta: 8, spd: 7, weight: 6, tier: 0, gold: 0, ruh: 0, unlock: 'free', desc: 'Geleneksel kızılçam ahşap başlangıç halkası.' },
  { id: 'ring_wolf', name: 'Kurt Dişi', geom: 'wolf', atk: 16, def: 8, sta: 10, spd: 14, weight: 10, tier: 1, gold: 140, ruh: 40, unlock: 'free', desc: 'Üç keskin kurtsırtı bıçaklı saldırı halkası.' },
  { id: 'ring_wing', name: 'Gök Kanadı', geom: 'wing', atk: 12, def: 7, sta: 13, spd: 20, weight: 9, tier: 1, gold: 140, ruh: 40, unlock: 'free', desc: 'Rüzgarı yaran aerodinamik kanatlı yapı.' },
  { id: 'ring_lotus', name: 'Kutsal Çiçek', geom: 'lotus', atk: 9, def: 13, sta: 20, spd: 10, weight: 11, tier: 1, gold: 160, ruh: 45, unlock: 'free', desc: 'Geniş yapraklarıyla dönüşü uzun süre korur.' },
  { id: 'ring_iron', name: 'Demir Çark', geom: 'iron', atk: 21, def: 12, sta: 11, spd: 12, weight: 13, tier: 2, gold: 240, ruh: 80, unlock: 'quest_iron', desc: 'Usta Demir\'in özel dövdüğü ağır testere çark.' },
  { id: 'ring_emerald', name: 'Zümrüt Sarmal', geom: 'spiral', atk: 17, def: 15, sta: 17, spd: 15, weight: 12, tier: 2, gold: 300, ruh: 120, unlock: 'spirit_sahmeran', desc: 'Denge ustaları için çift sarmallı mistik halka.' },
  { id: 'ring_rock', name: 'Kaya Zırhı', geom: 'fortress', atk: 14, def: 25, sta: 18, spd: 7, weight: 17, tier: 2, gold: 320, ruh: 120, unlock: 'spirit_tepegoz', desc: 'Aşılmaz bazalt kalkanlı savunma halkası.' },
  { id: 'ring_erlik', name: 'Kara Mühür', geom: 'demon', atk: 29, def: 13, sta: 12, spd: 16, weight: 15, tier: 3, gold: 520, ruh: 240, unlock: 'spirit_erlik', desc: 'Obsidyen dikenlerle donatılmış Tamag halkası.' },
  { id: 'ring_sun', name: 'Güneş Tacı', geom: 'sun', atk: 27, def: 22, sta: 22, spd: 21, weight: 16, tier: 3, gold: 680, ruh: 320, unlock: 'tournament_2', desc: 'Altın ışınlı efsanevi Gök Tengri halkası.' },
];

export const WEIGHT_DISKS = [
  { id: 'disk_wood', name: 'Ahşap Gövde', sides: 12, atk: 3, def: 4, sta: 5, spd: 4, weight: 5, gold: 0, ruh: 0, unlock: 'free' },
  { id: 'disk_bal', name: 'Denge Diski', sides: 12, atk: 6, def: 7, sta: 8, spd: 7, weight: 10, gold: 90, ruh: 25, unlock: 'free' },
  { id: 'disk_oct', name: 'Ağır Sekizgen', sides: 8, atk: 11, def: 10, sta: 6, spd: 4, weight: 15, gold: 130, ruh: 40, unlock: 'free' },
  { id: 'disk_wide', name: 'Geniş Çember', sides: 20, atk: 5, def: 9, sta: 14, spd: 5, weight: 12, gold: 140, ruh: 40, unlock: 'free' },
  { id: 'disk_wind', name: 'Rüzgar Halkası', sides: 6, atk: 8, def: 4, sta: 9, spd: 13, weight: 8, gold: 120, ruh: 35, unlock: 'free' },
  { id: 'disk_core', name: 'Demir Çekirdek', sides: 10, atk: 14, def: 15, sta: 9, spd: 6, weight: 18, gold: 260, ruh: 100, unlock: 'quest_iron' },
  { id: 'disk_sky', name: 'Gök Alaşımı', sides: 16, atk: 13, def: 13, sta: 15, spd: 13, weight: 14, gold: 380, ruh: 180, unlock: 'tournament_1' },
];

export const SPIN_TIPS = [
  { id: 'tip_wood', name: 'Ahşap Uç', shape: 'cone', atk: 2, def: 3, sta: 4, spd: 5, moveMult: 0.94, friction: 0.955, jumpMult: 0.92, rpmDecay: 1.05, gold: 0, ruh: 0, unlock: 'free', desc: 'Klasik ahşap başlangıç ucu.' },
  { id: 'tip_flat', name: 'Hız Düzlüğü', shape: 'flat', atk: 6, def: 3, sta: 5, spd: 15, moveMult: 1.25, friction: 0.92, jumpMult: 1.0, rpmDecay: 1.15, gold: 110, ruh: 30, unlock: 'free', desc: 'Agresif ve çok hızlı sürüş sağlar.' },
  { id: 'tip_ball', name: 'Dayanıklılık Küresi', shape: 'ball', atk: 3, def: 7, sta: 15, spd: 6, moveMult: 0.94, friction: 0.975, jumpMult: 0.95, rpmDecay: 0.72, gold: 120, ruh: 35, unlock: 'free', desc: 'En düşük sürtünme ile uzun süre döner.' },
  { id: 'tip_spring', name: 'Yaylı Zıplama Ucu', shape: 'spring', atk: 7, def: 5, sta: 8, spd: 11, moveMult: 1.08, friction: 0.95, jumpMult: 1.38, rpmDecay: 0.98, gold: 140, ruh: 45, unlock: 'free', desc: 'Yüksek zıplama ve sert Meteor İnişi sağlar.' },
  { id: 'tip_cone', name: 'Savunma Konisi', shape: 'cone', atk: 4, def: 14, sta: 11, spd: 6, moveMult: 0.88, friction: 0.96, jumpMult: 0.9, rpmDecay: 0.84, gold: 150, ruh: 45, unlock: 'free', desc: 'Darbeleri emer, merkezde sabit kalır.' },
  { id: 'tip_spike', name: 'Keskin Çivi', shape: 'spike', atk: 10, def: 6, sta: 13, spd: 9, moveMult: 1.0, friction: 0.97, jumpMult: 1.05, rpmDecay: 0.8, gold: 260, ruh: 90, unlock: 'tournament_1', desc: 'Yüksek RPM dengesi ve delici güç.' },
  { id: 'tip_mag', name: 'Manyetik Uç', shape: 'mag', atk: 9, def: 11, sta: 14, spd: 13, moveMult: 1.18, friction: 0.965, jumpMult: 1.2, rpmDecay: 0.78, gold: 420, ruh: 170, unlock: 'tournament_2', desc: 'Merkez çekimiyle üstün kontrol.' },
];

export const TOPAC_SHOP = [
  { id: 'topac_wood', name: 'Ahşap Topaç (Kızılçam)', gold: 0, ruh: 0, ring: 'ring_wood', disk: 'disk_wood', tip: 'tip_wood', spirit: 'none', finish: 'obsidian', primaryColor: '#b37e42', secondaryColor: '#6b4721' },
  { id: 'topac_bronze', name: 'Tunç Bozkır Topacı', gold: 200, ruh: 50, ring: 'ring_wolf', disk: 'disk_bal', tip: 'tip_flat', spirit: 'bozkurt', finish: 'steel', primaryColor: '#2ee6d6', secondaryColor: '#cbd5e1' },
  { id: 'topac_iron', name: 'Çelik Rüzgar Topacı', gold: 340, ruh: 110, ring: 'ring_wing', disk: 'disk_wind', tip: 'tip_spring', spirit: 'tulpar', finish: 'chrome', primaryColor: '#38bdf8', secondaryColor: '#f8fafc' },
  { id: 'topac_gokturk', name: 'Göktürk Şifa Topacı', gold: 480, ruh: 180, ring: 'ring_lotus', disk: 'disk_wide', tip: 'tip_ball', spirit: 'umay', finish: 'gold', primaryColor: '#38d39f', secondaryColor: '#f4d27d' },
  { id: 'topac_shadow', name: 'Tamag Demir Topacı', gold: 880, ruh: 380, ring: 'ring_erlik', disk: 'disk_core', tip: 'tip_spike', spirit: 'erlik', finish: 'obsidian', primaryColor: '#e84855', secondaryColor: '#1e1b24' },
  { id: 'topac_tengri', name: 'Gök Tengri Efsanesi', gold: 1400, ruh: 600, ring: 'ring_sun', disk: 'disk_sky', tip: 'tip_mag', spirit: 'kayra', finish: 'gold', primaryColor: '#fef08a', secondaryColor: '#2ee6d6' },
];

export const CLOTHING_SHOP = [
  { id: 'gokturk', name: 'Göktürk Zırhlı Ceket', gold: 0, slot: 'outfit' },
  { id: 'altay', name: 'Altay Keşifçi Yeleği', gold: 120, slot: 'outfit' },
  { id: 'neokent', name: 'Neokent Kızıl Mont', gold: 190, slot: 'outfit' },
  { id: 'shaman', name: 'Bozkır Şaman Kaftanı', gold: 280, slot: 'outfit' },
  { id: 'champion', name: 'Şampiyon Zırhı', gold: 360, slot: 'outfit' },
  { id: 'shadow', name: 'Tamag Gölge Pelerini', gold: 420, slot: 'outfit' },
];

export const METAL_FINISHES = [
  { id: 'steel', name: 'Fırçalanmış Çelik', color: '#cbd5e1', metalness: 0.9, roughness: 0.28, tex: 'brushedMetal' },
  { id: 'chrome', name: 'Parlak Krom', color: '#e2e8f0', metalness: 1.0, roughness: 0.12, tex: 'brushedMetal' },
  { id: 'obsidian', name: 'Mat Obsidyen', color: '#6b4d2e', metalness: 0.4, roughness: 0.65, tex: 'wood' },
  { id: 'gold', name: 'Altın Kaplama', color: '#e5b84b', metalness: 0.95, roughness: 0.2, tex: 'brushedMetal' },
  { id: 'damascus', name: 'Şam Çeliği', color: '#94a3b8', metalness: 0.92, roughness: 0.24, tex: 'damascus' },
  { id: 'turquoise', name: 'Gök Turkuazı', color: '#2ee6d6', metalness: 0.85, roughness: 0.22, tex: 'damascus' },
];

export const RING_MAP = Object.fromEntries(ATTACK_RINGS.map(r => [r.id, r]));
export const DISK_MAP = Object.fromEntries(WEIGHT_DISKS.map(d => [d.id, d]));
export const TIP_MAP = Object.fromEntries(SPIN_TIPS.map(t => [t.id, t]));
export const FINISH_MAP = Object.fromEntries(METAL_FINISHES.map(f => [f.id, f]));

export function getUpgradeCost(currentLevel) {
  const lvl = Math.max(1, currentLevel);
  return {
    gold: Math.round(85 * Math.pow(1.38, lvl - 1)),
    ruh: Math.round(20 + lvl * 18),
    ore: Math.round(3 + lvl * 2),
    shards: Math.round(1 + Math.floor(lvl / 2)),
  };
}

// Dengeli Uzun Savaş (45-90 sn) Topaç İstatistik Formülü — 2-3 darbede bitmez!
export function computeTopacStats(config, spiritMap) {
  const ring = RING_MAP[config.ring] || ATTACK_RINGS[0];
  const disk = DISK_MAP[config.disk] || WEIGHT_DISKS[0];
  const tip = TIP_MAP[config.tip] || SPIN_TIPS[0];
  const spirit = spiritMap[config.spirit] || spiritMap.none || spiritMap.bozkurt;
  const lvl = Math.max(1, Math.min(10, config.upgradeLevel || 1));
  const mult = 1 + (lvl - 1) * 0.08;

  return {
    atk: Math.round((ring.atk + disk.atk + tip.atk + spirit.stats.atk) * mult),
    def: Math.round((ring.def + disk.def + tip.def + spirit.stats.def) * mult),
    sta: Math.round((ring.sta + disk.sta + tip.sta + spirit.stats.sta) * mult),
    spd: Math.round((ring.spd + disk.spd + tip.spd + spirit.stats.spd) * (1 + (lvl - 1) * 0.04)),
    spi: Math.round((spirit.stats.spi + 10) * mult),
    weight: +(ring.weight + disk.weight + (lvl - 1) * 0.4).toFixed(1),
    moveMult: tip.moveMult,
    friction: tip.friction,
    jumpMult: tip.jumpMult,
    rpmDecay: tip.rpmDecay,
    maxHp: Math.round(260 + (ring.def + disk.def + lvl * 8) * 2.4),
    maxRpm: Math.round(140 + (ring.sta + disk.sta + tip.sta + lvl * 7) * 1.1),
  };
}
