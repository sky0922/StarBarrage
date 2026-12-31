// 新的一局只繼承機體星級，重置所有臨時加成。
function createGame(id,rank,stage,tier=0) {
  const ship=shipStats(id,rank);
  const diff=difficulties[tier];
  const hp=ship.hp;
  return {
    hitUntil:0,squadUntil:0,helperFire:0,freezeUntil:0,slowUntil:0,gulpUntil:0,energy:0,eaten:0,
    group:0,bossesLeft:1,waitUntil:0,tier,diff,enemySpeed:diff.speed,bossDamage:diff.bossDamage,coinRate:diff.coins,
    overdrive:0,echo:0,stormUntil:0,crystalAt:0,revived:false,
    id,ship,rank,stage,scaling:Math.min(stage,rules.scalingCap),hp,max:hp,x:240,y:584,
    time:0,wave:0,next:1,fire:0,volleys:0,safe:0,fast:0,cool:0,
    shieldStart:null, ripple:0, hitAngle:0,
    cues:new Set(), nextBlockSound:0,
    kills:0,level:ship.level,earned:0,won:false,pickups:0,
    flash:0, enemies:[],lasers:[],bullets:[],drops:[],sparks:[]
  };
}

// 護盾與受傷保護共用剩餘時間，只有主動開盾及補給會展開能量罩。
function raiseShield(g,seconds){
  if(g.shieldStart===null) g.shieldStart=g.time;
  g.safe+=seconds;
}

// 依機體設定查找專屬技能。
const abilities = {
  squad:summonBunnies,clock:castClock,gulp:startFeast,
  // 延長速射時間。
  overdrive(g){ g.overdrive=g.rank>=2?7:6; g.fast+=g.overdrive; },
  // 啟動防護罩。
  barrier(g){ raiseShield(g,g.rank>=2?6:rules.items.shield.value); },
  // 以晶體脈衝清除全場敵彈並傷害敵方。
  pulse(g){
    collect(g,'nova');
    if(g.rank>=2) for(const e of g.enemies) e.hp-=rules.items.nova.value;
    if(g.rank>=4) g.echo=.45;
    if(g.rank===5) g.stormUntil=g.time+4;
  }
};

// 技能冷卻完成才可發動。
function activate(g){
  if(g.cool>0) return;
  abilities[g.ship.skill](g);
  g.cool=g.ship.cooldown;
}

// 普通波次輪替編隊，最後召喚關卡頭目。
function spawn(g){
  if(g.wave===rules.waves){
    startBossGroup(g);
    g.wave++;
    return;
  }
  const stage=stages[g.stage];
  const count=4+g.wave%3;
  for(let i=0;i<count;i++){
    const theme=stage.minions?.[(i+g.wave)%stage.minions.length]??stage.theme;
    const heavy=(i+g.wave)%4===3;
    const hp=(heavy?40:19)+g.scaling*4+(theme==='bear'?19:0);
    const x=48+i*384/(count-1);
    g.enemies.push(tuneEnemy(g,{
      boss:false,theme,hp,base:x,x,y:-40-(i%2)*42,
      key:heavy?'guard':'drone',r:heavy?22:17,
      age:0,fire:1.8+i*.24,round:0,phase:g.wave
    }));
  }
  g.wave++;
  g.next+=rules.interval;
}

// 依敵人嘴部位置修正火焰起點和瞄準角度。
function mouthOffset(g,e){
  const theme=e.theme??stages[g.stage].theme;
  if(theme==='rex') return e.boss?5:0;
  if(theme==='hive') return e.boss?52:11;
  if(theme==='palace') return e.boss?45:12;
  if(theme==='storm') return e.boss?8:10;
  if(theme==='dragon') return e.boss?56:11;
  if(theme==='cave') return e.boss?54:8;
  return 0;
}

// 角度零指向下方，敵彈的外觀和傷害共用設定。
function shoot(g,e,key,angle){
  if(g.bullets.length>=combatLimits.bullets) return;
  const shot=rules.shots[key];
  const speed=(shot.speed+g.scaling*6)*g.enemySpeed;
  const damage=Math.round(shot.damage*(e.boss?g.bossDamage:g.diff.damage));
  const dx=Math.sin(angle)*speed;
  const dy=Math.cos(angle)*speed;
  const mouth=mouthOffset(g,e)*(e.scale??1);
  const shotData={owner:e.boss?e.slot:null,key,x:e.x,y:e.y+mouth,r:shot.radius,damage,age:0,rate:g.enemySpeed,
    dx,dy,baseX:dx,baseY:dy};
  g.bullets.push(shotData);
  return shotData;
}

// 幼龍瞄準吐火，巨龍先鎖定方向再橫掃，半血後增加兩側火球。
function breatheFire(g,e,aim){
  const cfg=rules.dragon;
  if(!e.boss){
    shoot(g,e,'flame',aim);
    if(e.key==='guard'){
      shoot(g,e,'flame',aim-.29);
      shoot(g,e,'flame',aim+.29);
    }
    e.fire=1.85;
    return;
  }
  if(!e.breath){
    e.breath=cfg.breathCount;
    e.aim=Math.max(-.72,Math.min(.72,aim));
    e.fire=cfg.charge;
    return;
  }
  const progress=(cfg.breathCount-e.breath)/(cfg.breathCount-1);
  const sweep=(progress*2-1)*cfg.spread*(e.round%2?-1:1);
  shoot(g,e,'flame',e.aim+sweep);
  if(e.hp<e.max/2 && e.breath%3===0){
    shoot(g,e,'flame',e.aim+sweep-.45);
    shoot(g,e,'flame',e.aim+sweep+.45);
  }
  e.breath--;
  e.fire=e.breath?cfg.breathGap:cfg.rest;
  if(!e.breath){
    for(let i=-4;i<=4;i++) shoot(g,e,'flame',i*.29);
    e.round++;
  }
}

// 風刃扇面左右擺動，每三輪放出兩道慢速龍捲。
function windAttack(g,e,aim){
  if(!e.boss){
    shoot(g,e,e.key==='guard'?'tornado':'blade',aim);
    e.fire=2.2;
    return;
  }
  const {count,delay,spin}=e.spec??stages[g.stage];
  const center=Math.sin(e.round*1.3)*spin;
  for(let i=0;i<count;i++) shoot(g,e,'blade',center+(i-(count-1)/2)*.28);
  if(e.round%3===1){
    shoot(g,e,'tornado',aim-.36);
    shoot(g,e,'tornado',aim+.36);
  }
  e.round++;
  e.fire=delay;
}

// 飛天魚吐水滴或重水珠，神龍交替發射旋轉水環與交錯水波。
function tideAttack(g,e,aim){
  if(!e.boss){
    shoot(g,e,e.key==='guard'?'pearl':'drop',aim);
    e.fire=1.9;
    return;
  }
  const {count,delay,spin}=e.spec??stages[g.stage];
  if(e.round%2===0){
    for(let i=0;i<count;i++) shoot(g,e,'drop',i*2*Math.PI/count+spin*e.round);
  }else{
    for(let i=-3;i<=3;i++) shoot(g,e,'pearl',aim+i*.32);
  }
  e.round++;
  e.fire=delay;
}

// 蜜蜂瞄準射擊，虎頭蜂交替使用六角蜂巢彈幕與扇形毒針。
function hiveAttack(g,e,aim){
  if(!e.boss){
    shoot(g,e,e.key==='guard'?'gold':'sting',aim);
    e.fire=2;
    return;
  }
  const {count:sides,delay,spin}=e.spec??stages[g.stage];
  if(e.round%3===2){
    for(let i=-3;i<=3;i++) shoot(g,e,'sting',aim+i*.21);
  }else{
    for(let i=0;i<sides;i++){
      const angle=i*2*Math.PI/sides+spin*e.round;
      shoot(g,e,'gold',angle);
      shoot(g,e,'sting',angle-.17);
      shoot(g,e,'sting',angle+.17);
    }
  }
  e.round++;
  e.fire=delay;
}

// 迅猛龍吐火。暴龍先打兩波交錯火扇，再停步鎖定方向連噴，半血後加兩側火線。
function rexAttack(g,e,aim){
  const cfg=rules.rex;
  if(!e.boss){
    shoot(g,e,'flame',aim);
    if(e.key==='guard'){
      shoot(g,e,'flame',aim-.32);
      shoot(g,e,'flame',aim+.32);
    }
    e.fire=2.15;
    return;
  }
  const {count,delay,spin}=e.spec??stages[g.stage];
  if(e.round%3!==2){
    const shift=e.round%3===0?0:spin;
    for(let i=0;i<count;i++) shoot(g,e,'flame',(i-(count-1)/2)*cfg.spread+shift);
    e.fire=delay;
    e.round++;
    return;
  }
  if(!e.jet){
    e.jet=cfg.volley;
    e.aim=aim;
    e.fire=cfg.charge;
    return;
  }
  shoot(g,e,'flame',e.aim);
  if(e.hp<e.max*.5){
    shoot(g,e,'flame',e.aim-.42);
    shoot(g,e,'flame',e.aim+.42);
  }
  e.jet--;
  e.fire=e.jet?cfg.gap:cfg.recovery;
  if(!e.jet) e.round++;
}

// 小怪瞄準玩家，頭目依關卡切換螺旋、交錯環及扇射。
function attack(g,e){
  const theme=e.theme??stages[g.stage].theme;
  const cave=theme==='cave';
  const aim=Math.atan2(g.x-e.x,g.y-e.y-mouthOffset(g,e)*(e.scale??1));
  if(islandShots[theme]) return islandAttack(g,e,aim);
  if(theme==='penguin' || theme==='wolf' || theme==='bear') return polarAttack(g,e,aim);
  if(theme==='rex') return rexAttack(g,e,aim);
  if(theme==='dragon') return breatheFire(g,e,aim);
  if(theme==='storm') return windAttack(g,e,aim);
  if(theme==='palace') return tideAttack(g,e,aim);
  if(theme==='hive') return hiveAttack(g,e,aim);
  if(cave && !e.boss){
    shoot(g,e,'flame',aim);
    if(e.key==='guard'){
      shoot(g,e,'flame',aim-.23);
      shoot(g,e,'flame',aim+.23);
    }
    e.fire=2.1;
    return;
  }
  if(!e.boss){
    shoot(g,e,e.key==='guard'?'gold':'pink',aim);
    e.fire=2.6-g.scaling*.18;
    return;
  }
  const {count,delay,spin}=e.spec??stages[g.stage];
  for(let i=0;i<count;i++){
    let angle=i*Math.PI*2/count+e.round*spin;
    if(theme==='temple') angle+=.22*Math.sin(4*angle);
    if(theme==='ring') angle+=.17*Math.sin(i*2+e.round);
    if(cave && e.round%2) angle*=-1;
    shoot(g,e,cave?(i%3?'flame':'blood'):(i%4?'pink':'violet'),angle);
  }
  if(e.round%3===2){
    for(let i=-1;i<=1;i++) shoot(g,e,cave?'blood':'gold',aim+i*.27);
  }
  e.round++;
  e.fire=delay;
}

// 升級增加射線、威力並改變彈色。
function volley(g){
  g.volleys++;
  const n=g.level;
  const damage=g.ship.damage*(1+.17*(n-1));
  const pierce=g.id==='swift' && g.rank>=3 && (g.volleys%4===0 || (g.rank>=4 && g.overdrive>0));
  for(let i=0;i<n;i++){
    const offset=i-(n-1)/2;
    const mount=offset*2/Math.max(1,n-1);
    const spread=g.ship.weapon==='dart'?19:34;
    g.lasers.push({x:g.x+mount*g.ship.width*.26,y:g.y-20,dx:offset*spread,dy:-590,
      key:g.ship.art==='candy' && (i+g.volleys)%2?'candyStar':g.ship.art??g.ship.weapon,damage,hits:pierce?new Set():null});
  }
  g.fire=g.ship.delay*(g.fast>0?.48:1);
}

// 碰撞以中心距離判斷。
function near(a,b,r){
  return Math.hypot(a.x-b.x,a.y-b.y)<r;
}

// 製造短暫爆破粒子。
function burst(g,obj,color){
  for(let i=0;i<18;i++){
    const speed=50+Math.random()*140;
    g.sparks.push({x:obj.x,y:obj.y,dx:Math.sin(i)*speed,dy:Math.cos(i)*speed,life:.4,color});
  }
}

// 套用單局補給，爆破傷害交由統一擊殺流程結算。
function collect(g,key){
  const value=rules.items[key].value;
  switch(key){
    case 'heart': g.max+=value; g.hp+=value; break;
    case 'heal': g.hp=Math.min(g.max,g.hp+value); break;
    case 'fast': g.fast+=value; break;
    case 'shield': raiseShield(g,value); break;
    case 'nova':
      g.bullets.length=0;
      for(const e of g.enemies) e.hp-=value;
      break;
  }
  g.flash=rules.pickup.duration;
}

// 擊破敵機時取得經驗、金幣及輪替補給。
function destroy(g,e){
  burst(g,e,'#ffb245');
  if(e.summoned) return;
  if(!e.boss) g.earned+=rules.killCoins*g.coinRate;
  g.kills++;
  g.level=Math.min(rules.maxLevel,g.ship.level+Math.floor(g.kills/rules.killsPerLevel));
  if(e.boss){
    defeatBoss(g,e);
  }else if(g.kills%3===0){
    const keys=Object.keys(rules.items);
    g.drops.push({base:e.x,x:e.x,y:e.y,dx:0,dy:rules.pickup.speed,key:keys[(g.kills/3-1)%keys.length]});
  }
}

// 移動並移除離場物件。
function advance(list,dt){
  for(let i=list.length-1;i>=0;i--){
    const obj=list[i];
    obj.x+=obj.dx*dt;
    if(obj.rate) obj.age+=dt*obj.rate;
    if(obj.weave!==undefined) obj.x+=Math.cos(obj.age*5+obj.weave)*dt*obj.rate*86;
    if(obj.key==='tornado' || obj.key==='pearl'){
      const tornado=obj.key==='tornado';
      const travel=dt*obj.rate;
      obj.x+=Math.cos(obj.age*(tornado?4:6))*(tornado?94:48)*travel;
    }
    obj.y+=obj.dy*dt;
    if(obj.life!==undefined) obj.life-=dt;
    if(obj.life<=0 || obj.y>800 || obj.y< -100 || obj.x< -40 || obj.x>520) list.splice(i,1);
  }
}

// 受擊後提供短暫保護。
function hurt(g,damage){
  if(g.safe>0 || (g.gulpUntil && g.rank>=4)) return;
  g.hitUntil=g.time+.28;
  g.hp=Math.max(0,g.hp-damage);
  if(!g.hp && g.id==='titan' && g.rank===5 && !g.revived){
    g.revived=true;
    g.hp=Math.ceil(g.max*.3);
    raiseShield(g,3);
    g.cues.add('shield');
    return;
  }
  g.safe=rules.invulnerability;
  burst(g,g,'#ff4065');
}

// 頭目機翼採用橢圓判定，保留翼尖周圍的閃躲空間。
function hitsEnemy(e,obj,padding){
  if(near(e,obj,e.r+padding)) return true;
  if(!e.boss) return false;
  return Math.hypot((obj.x-e.x)/128,(obj.y-e.y)/31)<(e.scale??1);
}

// 在彈著位置短暫迸出與武器同色的碎光。
function impact(g,b){
  for(let side=-1;side<=1;side++){
    g.sparks.push({x:b.x,y:b.y,dx:side*95,dy:side?75:-105,
      life:.19,color:side?g.ship.color:'#fff'});
  }
}

// 處理敵機移動、攻擊與玩家彈命中。
function enemiesStep(g,dt){
  for(let i=g.enemies.length-1;i>=0;i--){
    const e=g.enemies[i];
    if(e.egg>0){
      e.egg=Math.max(0,e.egg-dt);
      e.hp=e.egg?0:Math.ceil(e.max*rules.rebirth.hp);
      if(!e.egg) burst(g,e,'#ff9529');
      continue;
    }
    if(e.bite) e.bite=Math.max(0,e.bite-dt);
    e.age+=dt;
    if(e.boss){
      if(dt>0) moveBoss(e,dt);
    }else if(dt>0){
      e.y+=(64+g.scaling*5)*(e.theme==='wolf'?1.36:1)*dt;
      e.x=e.base+33*Math.sin(e.age*1.7+e.phase);
    }
    for(let j=g.lasers.length-1;j>=0 && e.hp>0;j--){
      const b=g.lasers[j];
      if(b.soul && b.soul!==e) continue;
      if(!b.hits?.has(e) && hitsEnemy(e,b,5)){
        impact(g,b);
        if(b.soul) dragonHit(g,e,b.energy);
        else e.hp-=b.damage*(e.boss?1-rules.bossArmor:1);
        if(b.hits) b.hits.add(e);
        else g.lasers.splice(j,1);
      }
    }
    if(e.hp<=0 || e.y>790){
      if(e.hp<=0 && rebirth(g,e)) continue;
      if(e.hp<=0) destroy(g,e);
      g.enemies.splice(i,1);
      continue;
    }
    if(hitsEnemy(e,g,4)) hurt(g,Math.round(20*(e.boss?g.bossDamage:g.diff.damage)));
    if(g.freezeUntil>g.time) continue;
    extraAttacks(g,e);
    e.fire-=dt;
    if(e.fire<=0 && e.y<670 && e.y>30) enemyVolley(g,e);
  }
}

// 每一步更新秒數、玩家移動、射擊及碰撞。
function step(g,dt,dx,dy,dragX=0,dragY=0){
  g.time+=dt;
  g.flash=Math.max(0,g.flash-dt);
  const previousSafe=g.safe;
  for(const key of ['fire','safe','fast','overdrive','cool','ripple']) g[key]=Math.max(0,g[key]-dt);
  if(!g.safe && g.shieldStart!==null){
    if(g.id==='titan' && g.rank>=3) g.hp=Math.min(g.max,g.hp+Math.ceil(g.max*.05));
    g.shieldStart=null;
  }
  g.x=Math.max(23,Math.min(457,g.x+dx*g.ship.speed*dt+dragX));
  g.y=Math.max(120,Math.min(720,g.y+dy*g.ship.speed*dt+dragY));
  const frozen=g.time<g.freezeUntil;
  const shotDt=frozen?0:g.time<g.slowUntil?dt*rules.companions.slow:dt;
  if(frozen){
    g.next+=dt;
    if(g.waitUntil) g.waitUntil+=dt;
  }else{
    if(g.time>=g.next && g.wave<=rules.waves) spawn(g);
    if(g.waitUntil && g.time>=g.waitUntil) startBossGroup(g);
    else if(g.waitUntil && g.waitUntil-g.time<=rules.encounter.warning && !g.warned){
      g.warned=true;
      if(stages[g.stage].bossGroups[g.group].length>1) g.cues.add('expire');
    }
    if(stages[g.stage].bossGroups) steerIce(g,shotDt);
  }
  if(g.ship.skill==='squad'){
    fireAllies(g);
    steerHelpers(g,dt);
  }
  if(g.ship.skill==='gulp'){
    if(g.gulpUntil && g.time>=g.gulpUntil) releaseFeast(g);
    if(g.rank===5) guideSouls(g);
  }
  if(!g.fire) volley(g);
  starEffects(g,dt);
  for(const list of [g.lasers,g.drops,g.sparks]) advance(list,dt);
  if(!frozen){
    advance(g.bullets,shotDt);
    varyShots(g);
  }
  for(let i=g.drops.length-1;i>=0;i--){
    const item=g.drops[i];
    item.x=Math.max(26,Math.min(454,item.base+rules.pickup.drift*Math.sin(item.y/40)));
    if(near(g,item,g.ship.reach)){
      collect(g,item.key);
      g.cues.add(item.key==='heal'?'pickup':item.key);
      g.drops.splice(i,1);
      g.pickups++;
    }
  }
  if(g.shieldStart!==null && previousSafe>rules.shieldFx.warning && g.safe<=rules.shieldFx.warning){
    g.cues.add('expire');
  }
  enemiesStep(g,frozen?0:dt);
  if(g.gulpUntil) absorb(g);
  if(g.waitUntil){
    g.bullets.length=0;
    g.enemies.length=0;
  }
  if(g.won) return;
  for(let i=g.bullets.length-1;i>=0;i--){
    const b=g.bullets[i];
    if(near(g,b,b.r+4)){
      if(g.shieldStart!==null){
        if(g.id==='titan' && g.rank>=4){
          g.lasers.push({x:g.x,y:g.y,dx:-b.dx,dy:-Math.max(320,Math.abs(b.dy)),damage:b.damage*.6,key:'crescent'});
        }
        g.ripple=rules.shieldFx.ripple;
        if(g.time>=g.nextBlockSound){
          g.cues.add('block');
          g.nextBlockSound=g.time+rules.sound.blockGap;
        }
        g.hitAngle=Math.atan2(-b.dy,-b.dx);
      }
      if(b.key==='blood' && !g.safe){
        for(const boss of g.enemies){
          if(!boss.boss || (b.owner!=null && boss.slot!==b.owner)) continue;
          boss.hp=Math.min(boss.max,boss.hp+rules.cave.drain);
          boss.drainUntil=g.time+.32;
        }
      }
      hurt(g,b.damage);
      g.bullets.splice(i,1);
    }
  }
}





