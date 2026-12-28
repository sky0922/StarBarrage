const rules = {
  sound: {volume:.38, pickupVolume:.68, limit:3},
  victorySeconds:1.85,
  dragScale: 1, // 戰場滑動距離倍率，搖桿仍依機體速度。
  // 護盾展開、到期提示與擋彈光波時間（秒）。
  shieldFx: {open: .24, warning: 1, ripple: .26, radius: 55},
  // 道具共用節奏（秒）及戰場尺寸。
  pickup: {period: .8, duration: .4, size: 54, starCount: 20, colors: ["#fff7ab","#ffffff","#ffbadd"], speed: 88, drift: 14},
  prices: [1000, 10000, 20000, 40000, 100000],
  cave: {drain: 45, lightningInterval: 4.3, lightningDuration: .56},
  hpPerStar: 12, damagePerStar: .1,
  bossArmor: .35, waves: 9, interval: 3.4, killCoins: 4, victoryCoins: 50,
  killsPerLevel: 4, maxLevel: 6, invulnerability: .85,
  shots: {
    pink: {damage: 10, radius: 5, speed: 128, color: '#ff2680'},
    gold: {damage: 18, radius: 8, speed: 105, color: '#ff9a18'},
    flame: {damage: 12, radius: 6, speed: 137, color: '#ff6215'},
    blood: {damage: 16, radius: 7, speed: 150, color: '#ed0745'},
    violet: {damage: 14, radius: 6, speed: 162, color: '#ae50ff'}
  },
  items: {
    heal: {color: '#37ff99', value: 32},
    heart: {color: '#ff5588', value: 20},
    fast: {color: '#ffbe22', value: 8},
    shield: {color: '#31dfff', value: 5},
    nova: {color: '#d484ff', value: 45}
  }
};
const fleet = {
  swift: {color:'#12dcff', hp:100, speed:300, delay:.15, damage:6, skill:'overdrive', cooldown:14, theme:'orbit', weapon:'dart', width:76},
  titan: {color:'#6dffbf', hp:150, speed:235, delay:.22, damage:8, skill:'barrier', cooldown:16, theme:'temple', weapon:'crescent', width:88},
  prism: {color:'#81ffff', hp:120, speed:270, delay:.18, damage:7, skill:'pulse', cooldown:15, theme:'ring', weapon:'lance', width:86}
};
// 依序為色相、頭目生命、環形彈數、發射間隔秒數、旋轉角度（弧度）
const themes=['orbit','temple','ring','cave','orbit'];
const stages = [
  [195, 2700, 14, 1.2, .16],
  [280, 3200, 16, 1, -.21],
  [350, 3700, 18, .94, .32],
  [155, 4100, 21, .84, -.12],
  [32, 4700, 24, .76, .24]
];




