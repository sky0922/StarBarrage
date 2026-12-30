// 依遊玩順序追加。id 永久保留，theme 對應素材檔名前綴與特殊攻勢。
// names 依繁中、英文排列。hp 是基礎頭目生命，count 是彈數，delay 是秒數，spin 是每輪旋轉弧度。
const stages=[
  {id:'orbit',theme:'orbit',names:['藍星軌道','Blue Orbit'],hp:2700,count:14,delay:1.2,spin:.16},
  {id:'temple',theme:'temple',names:['日蝕神殿','Eclipse Temple'],hp:3200,count:16,delay:1,spin:-.21},
  {id:'ring',theme:'ring',names:['碎星天環','Shattered Halo'],hp:3700,count:18,delay:.94,spin:.32},
  {id:'cave',theme:'cave',names:['血月蝠窟','Bloodmoon Cavern'],hp:4100,count:21,delay:.84,spin:-.12},
  {id:'dragon',theme:'dragon',names:['熔岩龍巢','Dragon Caldera'],hp:4700,count:24,delay:.76,spin:.24},
  {id:'storm',theme:'storm',names:['暴風天峽','Tempest Gorge'],hp:5100,count:9,delay:.94,spin:.32},
  {id:'palace',theme:'palace',names:['滄海龍宮','Dragon Palace'],hp:5600,count:20,delay:.85,spin:.24},
  {id:'hive',theme:'hive',names:['百花蜂谷','Blossom Hive'],hp:6100,count:6,delay:.94,spin:.18},
  {id:'rex',theme:'rex',names:['熔岩裂谷','Magma Rift'],hp:6600,count:11,delay:1.12,spin:.09},
  {id:'polar',theme:'polar',names:['極光冰原','Aurora Frostlands'],
    minions:['penguin','wolf','bear'],bossGroups:[['penguin'],['wolf'],['bear']]}
];

// 一般關卡的頭目可由關卡 ID 借用。特殊頭目單獨設定，不依賴背景或關卡順序。
const bossTypes=new Map();
for(const stage of stages) if(!stage.bossGroups) bossTypes.set(stage.id,stage);
bossTypes.set('penguin',{theme:'penguin',hp:2800,coins:50,count:13,delay:.94,spin:.26});
bossTypes.set('wolf',{theme:'wolf',hp:3200,coins:70,count:3,delay:1.08,spin:.18});
bossTypes.set('bear',{theme:'bear',hp:4500,coins:100,count:18,delay:1.25,spin:.15});
