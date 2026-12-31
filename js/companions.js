// 六架助手的左右編隊同時提供給繪圖與槍口定位。
const formation=[[-49,16],[49,16],[-72,-20],[72,-20],[-31,-49],[31,-49]];

// 依星級啟動援軍，五星平時保留兩架。
function summonBunnies(g){
  g.squadAt=g.time;
  g.gateX=Math.max(190,Math.min(290,g.x));
  g.gateY=Math.max(250,g.y-205);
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
    if(!canTrack(e)) continue;
    const d=(x-e.x)**2+(y-e.y)**2;
    if(d<best){
      best=d;
      target=e;
    }
  }
  return target;
}

// 保留存活且在畫面內的鎖定目標，火焰蛋與離場怪物不接受鎖定。
function canTrack(e){
  return e && !e.egg && e.hp>0 && e.y>=0 && e.y<=750 && e.x>=0 && e.x<=480;
}

// 援軍星彈獨立標記。三星起出膛就鎖定，稍微向左右展開形成弧形齊射。
function fireAllies(g){
  if(g.time<g.helperFire) return;
  const count=helperCount(g);
  if(!count) return;
  g.helperFire=g.time+rules.companions.interval;
  for(let i=0;i<count;i++){
    const x=Math.max(13,Math.min(467,g.x+formation[i][0]));
    const y=g.y+formation[i][1];
    const cfg=rules.sugarShot;
    const target=g.rank>=3?allyTarget(g,x,y):null;
    const side=i%2?1:-1;
    const fan=side*cfg.fan*(1+Math.floor(i/2)*.3);
    const angle=target?Math.atan2(target.x-x,y-target.y)+fan:0;
    g.lasers.push({x,y,dx:Math.sin(angle)*cfg.speed,dy:-Math.cos(angle)*cfg.speed,
      damage:g.ship.damage*rules.companions.power,key:'sugarComet',lock:target,
      life:cfg.life,delay:g.rank>=3?0:cfg.delay,side,trailX:x,trailY:y,tipX:x,tipY:y});
  }
}

// 每顆援軍星彈沿最短角度轉向。以兩個延遲位置描繪彎曲尾跡，不保存整段歷史。
function steerHelpers(g,dt){
  const cfg=rules.sugarShot;
  for(const b of g.lasers){
    if(b.key!=='sugarComet') continue;
    const blend=1-Math.exp(-dt*14);
    b.tipX+=(b.trailX-b.tipX)*blend;
    b.tipY+=(b.trailY-b.tipY)*blend;
    b.trailX+=(b.x-b.trailX)*blend;
    b.trailY+=(b.y-b.trailY)*blend;
    b.delay=Math.max(0,b.delay-dt);
    if(b.delay>0) continue;
    if(!canTrack(b.lock)) b.lock=allyTarget(g,b.x,b.y);
    if(!b.lock) continue;
    const dx=b.lock.x-b.x;
    const dy=b.lock.y-b.y;
    const angle=Math.atan2(b.dy,b.dx);
    const delta=Math.atan2(b.dx*dy-b.dy*dx,b.dx*dx+b.dy*dy);
    // 近身提高轉向率，避免快速小怪被星彈繞圈。
    const limit=Math.max(cfg.turn,cfg.speed/Math.max(12,Math.hypot(dx,dy))*2)*dt;
    const next=angle+Math.max(-limit,Math.min(limit,delta));
    b.dx=Math.cos(next)*cfg.speed;
    b.dy=Math.sin(next)*cfg.speed;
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
