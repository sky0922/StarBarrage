// 主題彈種也套用到高難度追擊與精英攻擊。
const islandShots={phoenix:'feather',snowman:'snowball',cobra:'drop',scorpion:'grit',bloom:'thorn',fox:'icicle'};

// 均勻展開一組扇形攻擊。
function spray(g,e,key,center,n,gap){
  for(let i=0;i<n;i++) shoot(g,e,key,center+(i-(n-1)/2)*gap);
}

// 火羽、滾雪球、水蛇、碎岩、花瓣與九尾扇射共用關卡設定。
function islandAttack(g,e,aim){
  const type=e.theme;
  const key=islandShots[type];
  if(!e.boss){
    spray(g,e,key,aim,e.key==='guard'?3:1,.26);
    e.fire=2.25;
    e.bite=.26;
    return;
  }
  const {count,delay,spin}=e.spec;
  const phase=e.round*spin;
  const alternate=e.round%2;
  e.bite=.35;
  e.fire=delay;
  switch(type){
    case 'phoenix':
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count;
        shoot(g,e,'feather',a+phase+.13*Math.sin(a*4));
      }
      if(alternate || e.reborn) spray(g,e,'flame',aim,e.reborn?7:3,.23);
      if(e.reborn) e.fire*=.75;
      break;
    case 'snowman':
      spray(g,e,'snowball',Math.sin(phase)*.34,count,.17);
      if(alternate) spray(g,e,'hail',aim,3,.37);
      else spray(g,e,'icicle',aim,4,.29);
      break;
    case 'cobra':
      for(let i=0;i<count;i++){
        const b=shoot(g,e,'drop',(i-count/2)*spin);
        if(b) b.weave=phase+i*.33;
      }
      launchCluster(g,e,'pearl',aim,'drop');
      break;
    case 'scorpion':
      for(const side of [-1,1]){
        for(let i=0;i<count;i++){
          const b=shoot(g,e,'grit',side*(i*spin-.56));
          if(b) b.x+=side*87*e.scale;
        }
      }
      launchCluster(g,e,'rock',aim,'grit');
      break;
    case 'bloom':
      for(let i=0;i<count;i++){
        const angle=i*2*Math.PI/count+phase;
        spray(g,e,'thorn',angle,3,.14);
      }
      if(alternate) spray(g,e,'thorn',aim,3,.28);
      break;
    case 'fox':
      for(let i=0;i<count;i++){
        const arc=(i-4)*spin;
        const b=shoot(g,e,'icicle',arc+Math.sin(phase)*.32);
        if(!b) continue;
        b.x+=Math.sin(arc)*160*e.scale;
        b.y-=Math.cos(arc)*48*e.scale;
      }
      if(alternate) spray(g,e,'hail',aim,5,.38);
      break;
  }
  e.round++;
}

// 以實際飛行時間引爆大型水球與岩石，碎片不再分裂。
function launchCluster(g,e,key,aim,fragment){
  const b=shoot(g,e,key,aim);
  if(b) b.fragment=fragment;
}

// 只保留碎片所需數值，不讓子彈持有已離場的敵人。
function shatter(g,b){
  const origin={x:b.x,y:b.y,boss:true,theme:'cluster',slot:b.owner};
  for(let i=0;i<8;i++) shoot(g,origin,b.fragment,i*Math.PI/4+b.age);
}

// 處理鳳凰首次歸零與火焰蛋期。重生不計擊殺、不發獎，不切換組別。
function rebirth(g,e){
  if(!e.boss || e.theme!=='phoenix' || e.reborn) return false;
  e.reborn=true;
  e.egg=rules.rebirth.time;
  e.hp=0;
  e.fire=.85;
  burst(g,e,'#ffbc40');
  g.cues.add('shield');
  return true;
}
