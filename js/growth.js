// 星級屬性從基礎值換算，避免重複乘算。
const growth=[
  {hp:1,damage:1,rate:1,cool:1,level:1,reach:1},
  {hp:1.25,damage:1.3,rate:1.05,cool:.95,level:1,reach:1.1},
  {hp:1.55,damage:1.7,rate:1.1,cool:.90,level:2,reach:1.25},
  {hp:1.95,damage:2.2,rate:1.2,cool:.80,level:2,reach:1.4},
  {hp:2.5,damage:3,rate:1.3,cool:.70,level:3,reach:1.6}
];

// 商店預覽與實戰共用換算。
function shipStats(id,rank){
  const base=fleet[id];
  const star=growth[Math.max(1,rank)-1];
  return {...base,hp:Math.round(base.hp*star.hp),damage:base.damage*star.damage,
    delay:base.delay/star.rate,cooldown:base.cooldown*star.cool,level:star.level,reach:38*star.reach};
}

// 星翼發射追蹤水晶，依距離鎖定存活目標。
function crystal(g,x,y,damage){
  let target=null;
  let distance=Infinity;
  for(const e of g.enemies){
    const d=Math.hypot(e.x-x,e.y-y);
    if(e.hp>0 && d<distance){
      distance=d;
      target=e;
    }
  }
  if(target) g.lasers.push({x,y,dx:0,dy:-480,damage,key:'lance',target,life:1.7});
}

// 蒼隼雷射、星翼脈衝與水晶風暴共用戰鬥時鐘。
function starEffects(g,dt){
  if(g.rank<3) return;
  if(g.id==='swift' && g.rank===5 && g.overdrive>0){
    for(const e of g.enemies){
      if(e.y<g.y && Math.abs(Math.abs(e.x-g.x)-27)<e.r+9) e.hp-=dt*240;
    }
  }
  if(g.id!=='prism') return;
  if(g.echo>0){
    g.echo-=dt;
    if(g.echo<=0){
      for(const e of g.enemies) e.hp-=rules.items.nova.value*2;
      burst(g,g,g.ship.color);
    }
  }
  if(g.time>=g.crystalAt && g.enemies.length){
    const storm=g.time<g.stormUntil;
    g.crystalAt=g.time+(storm?.16:1.25);
    crystal(g,g.x+Math.sin(g.time*12)*40,g.y-20,g.ship.damage*3);
  }
  for(const b of g.lasers){
    if(!b.target || b.target.hp<=0) continue;
    const a=Math.atan2(b.target.y-b.y,b.target.x-b.x);
    b.dx=480*Math.cos(a);
    b.dy=480*Math.sin(a);
  }
}
