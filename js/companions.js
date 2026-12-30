// 六架助手的左右編隊同時提供給繪圖與槍口定位。
const formation=[[-49,16],[49,16],[-72,-20],[72,-20],[-31,-49],[31,-49]];

// 依星級啟動援軍，五星平時保留兩架。
function summonBunnies(g){
  g.squadUntil=g.time+rules.companions.helperTime[g.rank-1];
  g.helperFire=g.time;
  g.cues.add('fast');
}

// 清彈和治療只觸發一次，停時結束才開始計算五秒減速。
function castClock(g){
  const cfg=rules.companions;
  g.freezeUntil=g.time+cfg.freeze[g.rank-1];
  g.slowUntil=g.freezeUntil+cfg.slowTime;
  g.spellAt=g.time;
  if(g.rank>=4) g.bullets.length=0;
  if(g.rank>=2){
    g.hp=Math.min(g.max,g.hp+Math.round(g.max*cfg.repair[g.rank-1]));
    burst(g,g,'#66ffba');
    g.cues.add('pickup');
  }
}

// 每次啟動從零開始，無敵不延長拾取的護盾。
function startFeast(g){
  g.cues.add('shield');
  g.gulpUntil=g.time+rules.companions.duration[g.rank-1];
  g.energy=0;
  g.eaten=0;
}

// 取得本幀在場的援軍數。
function helperCount(g){
  return g.time<g.squadUntil?rules.companions.helpers[g.rank-1]:g.rank===5?2:0;
}

// 選擇距離最近且可受擊的敵人，避免援軍追蹤火焰蛋。
function allyTarget(g,x,y){
  let target=null;
  let best=Infinity;
  for(const e of g.enemies){
    if(e.egg || e.hp<=0 || e.y<0) continue;
    const d=(x-e.x)**2+(y-e.y)**2;
    if(d<best){
      best=d;
      target=e;
    }
  }
  return target;
}

// 援軍於三星起在發射瞬間瞄準。
function fireAllies(g){
  if(g.time<g.helperFire) return;
  const count=helperCount(g);
  if(!count) return;
  g.helperFire=g.time+rules.companions.interval;
  for(let i=0;i<count;i++){
    const x=Math.max(13,Math.min(467,g.x+formation[i][0]));
    const y=g.y+formation[i][1];
    const target=g.rank>=3?allyTarget(g,x,y):null;
    const a=target?Math.atan2(target.x-x,y-target.y):0;
    g.lasers.push({x,y,dx:Math.sin(a)*530,dy:-Math.cos(a)*530,
      damage:g.ship.damage*rules.companions.power,key:'candyStar'});
  }
}

// 吞噬先於碰撞結算，治療用累積差值避免每顆四捨五入突破上限。
function absorb(g){
  const cfg=rules.companions;
  for(let i=g.bullets.length-1;i>=0;i--){
    const b=g.bullets[i];
    if(!near(g,b,cfg.radius[g.rank-1])) continue;
    g.bullets.splice(i,1);
    g.energy+=b.damage;
    if(g.rank>=3 && g.eaten<cfg.healLimit){
      const amount=Math.round(g.max*(g.eaten+1)/100)-Math.round(g.max*g.eaten/100);
      g.hp=Math.min(g.max,g.hp+amount);
    }
    g.eaten++;
    if(g.sparks.length<90){
      g.sparks.push({x:b.x,y:b.y,dx:(g.x-b.x)*5,dy:(g.y-b.y)*5,life:.2,color:'#92ffe5'});
    }
  }
}

// 有蓄能的龍息或龍魂命中小怪即擊破。只有頭目套用傷害上限與斬殺門檻。
function dragonHit(g,e,energy){
  if(!(energy>0) || e.egg || e.hp<=0) return;
  if(!e.boss){
    e.hp=0;
    return;
  }
  const cfg=rules.companions;
  const cap=e.max*cfg.cap;
  if(energy>=cap && e.hp<e.max*cfg.execute){
    e.hp=0;
    g.finishTextUntil=g.time+.85;
    burst(g,e,'#ffda68');
  }else e.hp-=Math.min(cap,energy);
}

// 低星釋放前方龍息，五星把同一次反擊改為每個目標一發追蹤龍魂。
function releaseFeast(g){
  g.gulpUntil=0;
  if(g.energy){
    g.breathUntil=g.time+rules.companions.releaseTime;
    g.breathX=g.x;
    g.breathY=g.y;
    g.cues.add('nova');
  }
  for(const e of g.enemies){
    if(e.hp<=0 || e.egg || !g.energy) continue;
    if(g.rank===5){
      g.lasers.push({x:g.x,y:g.y,dx:0,dy:0,key:'rainbow',soul:e,energy:g.energy,life:2});
    }else if(e.y<g.y && Math.abs(e.x-g.x)<rules.companions.breathWidth+e.r){
      dragonHit(g,e,g.energy);
    }
  }
  g.energy=0;
  g.eaten=0;
}

// 龍魂綁定原目標，不能誤擊別隻或帶入下一組。
function guideSouls(g){
  for(const b of g.lasers){
    if(!b.soul) continue;
    const e=b.soul;
    if(e.hp<=0 || e.egg || e.y>790){
      b.life=0;
      continue;
    }
    const a=Math.atan2(e.y-b.y,e.x-b.x);
    b.dx=860*Math.cos(a);
    b.dy=860*Math.sin(a);
  }
}
