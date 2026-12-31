const rules = {
  stagesPerPage:5,
  // 一般敵人的基礎數值最多成長到第五關，後續以招式增加難度。
  scalingCap:4,
  weather:{gusts:19, rain:82, flashPeriod:5.4, petals:26},
  awardSeconds:5,
  // 時間單位為秒，機庫降低更新頻率，戰鬥長時間無輸入則暫停。
  power: {menuFps:30, idleFps:15, slowAfter:30, sleepAfter:60},
  // 時鐘展開、開始收束、飛行與淡出以秒計，半徑為戰場座標。
  clockFx:{open:.23,hold:.42,travel:.48,fade:.32,large:204,small:88},
  // 援軍傳送門、每對兔兔的出發間隔與飛行時間，單位為秒。
  bunnyFx:{open:.22,gate:.82,close:.32,launch:.27,stagger:.085,flight:.55},
  // 援軍星彈速度（像素／秒）、低星起飛延遲、最大轉向角速度及壽命（秒）。
  sugarShot:{speed:530,delay:.12,turn:10,life:2.2,fan:.46},
  companions:{
    helpers:[2,2,2,4,6],helperTime:[6,8,8,8,8],interval:.36,power:1.4,
    slow:.6,slowTime:5,freeze:[0,0,0,1,2],repair:[0,.1,.4,.4,.4],
    radius:[105,157.5,157.5,157.5,Infinity],duration:[4,4,4,6,6],
    healLimit:30,cap:.08,execute:.1,breathWidth:88,releaseTime:.52
  },
  rebirth:{time:1.65,hp:.3,hatch:.68},
  encounter:{rest:3,warning:1.6,stagger:1.45,groupDelay:1.38},
  polar:{snow:55,storm:96,tracking:.55,slam:.62,burstGap:.21},
  rex: {charge:.9, volley:6, gap:.105, spread:.19, recovery:1.35},
  dragon: {charge:.55, breathCount:12, breathGap:.085, rest:1.15, spread:.76},
  sound: {
    volume:.38, limit:3, blockGap:.65, duckSeconds:.7, duckScale:.16,
    effects:{award:.55,coins:.44,pickup:.68,heart:.62,fast:.48,shield:.52,nova:.79,block:.24,expire:.38}
  },
  victorySeconds:1.85,
  dragScale: 1, // 戰場滑動距離倍率，搖桿仍依機體速度。
  // 護盾展開、到期提示與擋彈光波時間（秒）。
  shieldFx: {open: .24, warning: 1, ripple: .26, radius: 55},
  // 道具共用節奏（秒）及戰場尺寸。
  pickup: {period: .8, duration: .4, size: 54, starCount: 20, colors: ["#fff7ab","#ffffff","#ffbadd"], speed: 88, drift: 14},
  prices: [1000, 10000, 20000, 40000, 100000],
  cave: {drain: 45, lightningInterval: 4.3, lightningDuration: .56},
  bossArmor: .35, waves: 9, interval: 3.4, killCoins: 4, victoryCoins: 50,
  killsPerLevel: 4, maxLevel: 6, invulnerability: .85,
  shots: {
    feather:{damage:14,radius:7,speed:160,color:'#ff5931'},
    rock:{damage:21,radius:12,speed:113,color:'#ffa441'},
    grit:{damage:12,radius:6,speed:171,color:'#ffae53'},
    thorn:{damage:15,radius:7,speed:152,color:'#fa237d'},
    snowball:{damage:11,radius:7,speed:129,color:'#409bff'},
    icicle:{damage:14,radius:6,speed:174,color:'#31cfff'},
    hail:{damage:19,radius:11,speed:108,color:'#9c78ff'},
    sting:{damage:11, radius:6, speed:134, color:'#ff6613'},
    blade:{damage:13, radius:8, speed:147, color:'#51ffc8'},
    tornado:{damage:20, radius:15, speed:69, color:'#b99aff'},
    drop:{damage:12, radius:6, speed:133, color:'#008bff'},
    pearl:{damage:19, radius:10, speed:91, color:'#476bff'},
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
  prism: {color:'#81ffff', hp:120, speed:270, delay:.18, damage:7, skill:'pulse', cooldown:15, theme:'ring', weapon:'lance', width:86},
  bunny:{color:'#ff87c2',hp:110,speed:285,delay:.17,damage:6,skill:'squad',cooldown:20,theme:'bunny',weapon:'dart',art:'candy',width:86},
  kitty:{color:'#c59bff',hp:105,speed:293,delay:.17,damage:7,skill:'clock',cooldown:25,theme:'kitty',weapon:'lance',art:'magic',width:86},
  pudding:{color:'#86ffd3',hp:135,speed:260,delay:.19,damage:8,skill:'gulp',cooldown:30,theme:'pudding',weapon:'crescent',art:'rainbow',width:90}
};

// 每頁三架，順序也決定機庫與商店的顯示順序。
const hangars=[['swift','titan','prism'],['bunny','kitty','pudding']];
