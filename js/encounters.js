// 每組共用出場時間，每隻頭目分開計算位置、攻擊、生命與獎勵。
function startBossGroup(g){
  const stage=stages[g.stage];
  const group=stage.bossGroups?.[g.group]??[stage.id];
  g.waitUntil=0;
  g.bossArrival=g.time;
  g.warned=false;
  if(group.length>1) g.cues.add('nova');
  g.bossesLeft=group.length;
  const size=group.length;
  const scale=size===1?1:1.35/size;
  for(const [slot,id] of group.entries()){
    const spec=stage.bossGroups?bossTypes.get(id):stage;
    const base=480*(slot+.5)/size;
    const e=tuneEnemy(g,{boss:true,key:'boss',spec,theme:spec.theme,slot,size,scale,
      x:base,base,y:-40,hp:stage.soloHp??spec.hp,r:61*scale,age:0,fire:1.8,round:0,phase:g.wave});
    const stagger=slot*rules.encounter.stagger;
    e.fire+=stagger;
    e.summonAt+=stagger;
    e.patternAt=combatLimits.special+stagger;
    g.enemies.push(e);
  }
}

// 只在全組擊破後換場，最後一組結束才交給既有的結算流程。
function defeatBoss(g,e){
  const spec=e.spec??stages[g.stage];
  const reward=spec.coins??(rules.victoryCoins+rules.killCoins);
  g.earned+=reward*g.coinRate;
  if(--g.bossesLeft>0) return;
  if(stages[g.stage].bossGroups?.[g.group+1]){
    g.bullets.length=0;
    g.group++;
    g.waitUntil=g.time+rules.encounter.rest;
    // 在下一組出場前抵達戰機附近，仍須移動接取。
    const speed=Math.max(rules.pickup.speed,(g.y-e.y)/(rules.encounter.rest*.84));
    const supplies=stages[g.stage].supplies?.[g.group-1]??['heal'];
    for(const [i,key] of supplies.entries()){
      const x=e.x+(i-(supplies.length-1)/2)*60;
      g.drops.push({base:x,x,y:e.y,dx:0,dy:speed,key});
    }
    return;
  }
  g.finish={x:e.x,y:e.y,elapsed:0,theme:e.theme,scale:e.scale};
  g.won=true;
}

// 頭目沿自己的區域巡航，狼王加速，拍地和蓄力期間停步。
function moveBoss(e,dt){
  if(e.jet || e.slam) return;
  e.y=Math.min(190,e.y+130*dt);
  e.walk=(e.walk??0)+dt;
  const wolf=e.theme==='wolf';
  const radius=e.size>1?22*e.scale:wolf?116:96;
  e.x=e.base+radius*Math.sin(e.walk*(wolf?1.85:.88));
}

// 依種族切換小怪攻勢與三種頭目招式。
function polarAttack(g,e,aim){
  if(!e.boss){
    if(e.theme==='penguin'){
      for(let i=-1;i<=1;i++) shoot(g,e,'snowball',aim+i*.29);
    }else shoot(g,e,e.theme==='wolf'?'icicle':'hail',aim);
    e.fire=e.theme==='penguin'?2.65:2.15;
    return;
  }
  const {count,delay,spin}=e.spec;
  e.fire=delay;
  if(e.theme==='penguin'){
    if(e.round%3===2){
      const center=Math.sin(e.age)*.46;
      for(let i=-4;i<=4;i++) shoot(g,e,'icicle',center+i*.22);
    }else{
      for(let i=0;i<count;i++) shoot(g,e,'snowball',i*2*Math.PI/count+spin*e.round);
    }
  }else if(e.theme==='wolf'){
    if(e.round%2===0){
      e.pack??=count;
      const shot=shoot(g,e,'icicle',aim);
      if(shot) shot.track=rules.polar.tracking;
      if(--e.pack){
        e.fire=rules.polar.burstGap;
        return;
      }
      delete e.pack;
    }else{
      for(const side of [-1,1]){
        for(let i=-3;i<=3;i++){
          const blade=shoot(g,e,'icicle',i*spin-side*.34);
          if(blade) blade.x+=side*78*e.scale;
        }
      }
    }
  }else{
    const rage=e.hp<=e.max*.5;
    if(!e.slam){
      e.slam=true;
      e.fire=rules.polar.slam;
      return;
    }
    e.slam=false;
    e.impact=g.time;
    const n=rage?count+6:count;
    for(let i=0;i<n;i++) shoot(g,e,'icicle',i*2*Math.PI/n+e.round*spin);
    for(let i=-1;i<=1;i++) shoot(g,e,'hail',aim+i*.35);
    if(rage) e.fire*=.72;
  }
  e.round++;
}

// 狼王的冰錐只短暫修正方向，之後直行，保留閃避空間。
function steerIce(g,dt){
  for(const b of g.bullets){
    if(!b.track) continue;
    b.track=Math.max(0,b.track-dt);
    const angle=Math.atan2(b.dx,b.dy);
    const delta=Math.atan2(g.x-b.x,g.y-b.y)-angle;
    const heading=angle+Math.sin(delta)*dt*2.2;
    const speed=Math.hypot(b.dx,b.dy);
    b.dx=speed*Math.sin(heading);
    b.dy=speed*Math.cos(heading);
  }
}
