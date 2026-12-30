// 難度順序與存檔對應，新增難度請接在末尾。倍率只取決於模式。
const difficulties = [
  {id:'easy', color:'#51efae', bonus:3000, coins:1, hp:1, bossHp:1, damage:1, bossDamage:1, speed:1, rate:1, density:1},
  {id:'normal', color:'#56bbff', bonus:8000, coins:2, hp:1.2, bossHp:1.4, damage:1.1, bossDamage:1.25, speed:1.1, rate:1.1, density:1},
  {id:'hard', color:'#c78aff', bonus:15000, coins:3.5, hp:1.5, bossHp:1.8, damage:1.3, bossDamage:1.5, speed:1.2, rate:1.2, density:1.15},
  {id:'inferno', color:'#ff704f', bonus:30000, coins:6, hp:1.8, bossHp:2.4, damage:1.5, bossDamage:1.8, speed:1.35, rate:1.35, density:1.3},
  {id:'abyss', color:'#956add', bonus:60000, coins:10, hp:2.2, bossHp:3, damage:1.8, bossDamage:2.2, speed:1.5, rate:1.5, density:1.5},
  {id:'nightmare', color:'#ffcf61', bonus:100000, coins:15, hp:2.6, bossHp:4, damage:2, bossDamage:2.5, speed:1.65, rate:1.7, density:1.8}
];

// 各模式額外攻勢有獨立冷卻，避免高密度招式無限分裂。
const combatLimits={bullets:240, rage:.3, phase:.5, summon:9, special:4, splitDelay:.78};

// 初始化精英與頭目技能，時間以秒計。
function tuneEnemy(g,e){
  e.elite=!e.boss && g.tier>=2 && e.key==='guard';
  e.specialAt=combatLimits.special;
  e.summonAt=combatLimits.summon;
  e.extra=0;
  e.hp=Math.round(e.hp*(e.boss?g.diff.bossHp:g.diff.hp)*(e.elite?1.2:1));
  e.max=e.hp;
  e.fire/=g.diff.rate;
  return e;
}

// 深淵與噩夢的援軍只協助戰鬥，不產生額外金幣或道具。
function summonGuard(g,e){
  if(g.enemies.length>=5) return;
  g.enemies.push(tuneEnemy(g,{boss:false,theme:e.theme,base:e.x,x:e.x,y:e.y+36,
    hp:24,key:'drone',r:17,age:0,fire:1,round:0,phase:e.age,summoned:true}));
}

// 保留各關招式，額外彈量以累積餘數分攤至每輪，龍息掃射也適用。
function enemyVolley(g,e){
  const start=g.bullets.length;
  attack(g,e);
  const end=g.bullets.length;
  const ratio=e.hp/e.max;
  const rage=e.boss && g.tier>=1 && ratio<combatLimits.rage;
  // 保留暴龍完整的預警時間，射擊間隔仍受難度影響。
  if(e.jet!==rules.rex.volley && !e.slam) e.fire/=g.diff.rate*(rage?1.18:1);
  if(e.size>1 && !e.jet && !e.breath && !e.pack) e.fire*=rules.encounter.groupDelay;
  if(!e.boss || end===start) return;
  for(let i=start;i<end;i++){
    const b=g.bullets[i];
    e.extra+=g.diff.density-1;
    if(e.extra>=.99999){
      e.extra-=1;
      shoot(g,e,b.key,Math.atan2(b.dx,b.dy)+.112);
    }
  }
  if(g.tier>=3 && ratio<=combatLimits.phase && e.age>=e.specialAt){
    g.bullets[start].split=true;
    e.specialAt=e.age+combatLimits.special;
  }
  if(g.tier>=4 && e.round%3===1) g.bullets[start].surge=true;
}

// 精英雙射、頭目追擊、變身與噩夢終結技。
function extraAttacks(g,e){
  if(g.tier<2 || e.y<60 || e.y>610) return;
  const angle=Math.atan2(g.x-e.x,g.y-e.y);
  const theme=e.theme??stages[g.stage].theme;
  const key=islandShots[theme]??(theme==='palace'?'drop':theme==='storm'?'blade':
    theme==='dragon' || theme==='rex'?'flame':theme==='hive'?'sting':
    theme==='penguin'?'snowball':theme==='bear' || theme==='wolf'?'icicle':'violet');
  if(e.boss && g.tier>=4 && e.age>=e.summonAt){
    e.summonAt=e.age+combatLimits.summon;
    summonGuard(g,e);
  }
  if(e.boss && g.tier>=3 && e.hp<=e.max*combatLimits.phase && !e.transformed){
    e.transformed=true;
    burst(g,e,g.diff.color);
    for(let i=0;i<12;i++) shoot(g,e,key,i*Math.PI/6);
  }
  if(e.age<(e.patternAt??combatLimits.special)) return;
  e.patternAt=e.age+combatLimits.special;
  if(e.elite && g.tier>=3){
    shoot(g,e,key,angle-.24);
    shoot(g,e,key,angle+.24);
  }
  if(!e.boss) return;
  const ultimate=g.tier===5 && e.hp<e.max*.2;
  const count=ultimate?18:3;
  for(let i=0;i<count;i++){
    const offset=ultimate?Math.PI*2*i/count:(i-1)*.35;
    shoot(g,e,key,angle+offset);
  }
}

// 每發特殊彈只分裂一次，子彈不再繼承特殊標記。
function varyShots(g){
  for(let i=g.bullets.length-1;i>=0;i--){
    const b=g.bullets[i];
    if(b.fragment && b.age>=1.35){
      g.bullets.splice(i,1);
      shatter(g,b);
      continue;
    }
    if(b.surge){
      const factor=b.age<.35?.56:b.age<.72?.42:1.25;
      b.dx=b.baseX*factor;
      b.dy=b.baseY*factor;
    }
    if(!b.split || b.age<combatLimits.splitDelay) continue;
    b.split=false;
    const a=Math.atan2(b.dx,b.dy);
    const v=Math.hypot(b.dx,b.dy);
    for(const delta of [-.32,.32]){
      if(g.bullets.length>=combatLimits.bullets) break;
      g.bullets.push({...b,fragment:null,dx:v*Math.sin(a+delta),dy:v*Math.cos(a+delta),surge:false});
    }
  }
}
