// 裝飾雪花透明且無描邊，與高亮度、有深色外框的敵彈分開。
function snowfall(time){
  if(reducedMotion.matches) return;
  const storm=mode==='play' && game?.group===2;
  const count=storm?rules.polar.storm:rules.polar.snow;
  ctx.save();
  if(storm){
    ctx.fillStyle='#03113140';
    ctx.fillRect(0,0,480,750);
  }
  // 上方極光緩慢移動，沿用已解碼的漸層，不另啟動動畫。
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=.25+.08*Math.sin(time*.8);
  draw('aurora',240+66*Math.sin(time*.46),75,520,176);
  ctx.globalCompositeOperation='source-over';
  const drift=24*Math.sin(time*.68)+9*Math.sin(time*1.7);
  ctx.fillStyle='#ecfdff';
  for(let i=0;i<count;i++){
    const y=(i*173+time*(29+i%6*9))%760-5;
    const x=(i*137+drift+12*Math.cos(i+time)+560)%560-40;
    const size=1+i%3;
    ctx.globalAlpha=.19+.07*(i%4);
    if(i%6===0) draw('flake',x,y,10);
    else ctx.fillRect(x,y,size,size);
  }
  ctx.restore();
}

// 冰彈和雪花只建立一次，整場沿用同一組 SVG。
function polarSprites(){
  sprite('frostAura','#1ddaff','<circle r="50" fill="url(#glow)"/>');
  sprite('aurora','#2dffc5','<path fill="url(#glow)" d="M-50 37Q-25 -18 0 0T50 -32V-50H-50Z"/>');
  sprite('flake','#fff','<path d="M0 -42V42M-36 -21L36 21M-36 21L36 -21" stroke="white" stroke-width="9"/>');
  sprite('icicle','#5afaff','<circle r="50" fill="url(#glow)"/><path d="M0 -43 22 -13 0 44-22 -13Z" stroke="#122499" stroke-width="6"/><path d="M0 -36 15 -12 0 35Z" fill="#fff"/>');
  sprite('snowball','#35caff','<circle r="49" fill="url(#glow)"/><circle r="27" stroke="#153182" stroke-width="6"/><circle r="18" fill="white"/>');
  sprite('hail','#b698ff','<circle r="50" fill="url(#glow)"/><path d="M0 -34 29 -17V17L0 34-29 17V-17Z" stroke="#302698" stroke-width="6"/><path d="M0 -29 23 -13 0 0-23 -13Z" fill="#fff"/><path d="M0 0 23 -13V14L0 28Z" fill="#4a72ff"/>');
}

// 熊王蓄力時抬起雙掌，拍擊產生短促的冰藍衝擊波。
function polarModel(g,e,key){
  const bear=e.theme==='bear';
  const width=e.boss?(bear?302:263)*e.scale:e.r*(bear?3.65:3.15);
  const lift=reducedMotion.matches?0:e.slam?13:Math.sin(e.age*6)*2;
  if(bear && e.boss){
    if(e.hp<=e.max*.5 || e.slam) draw('frostAura',e.x,e.y,width*1.25,width*.8);
    const p=(g.time-e.impact)/.42;
    if(p>=0 && p<1 && !reducedMotion.matches){
      ctx.save();
      ctx.globalAlpha=1-p;
      ctx.strokeStyle='#bafcff';
      ctx.lineWidth=6*(1-p);
      ctx.beginPath();
      ctx.ellipse(e.x,e.y,70+200*p,38+100*p,0,0,Math.PI*2);
      ctx.stroke();
      ctx.restore();
    }
  }
  model(key,e.x,e.y-lift,width);
}

// 每個頭目有獨立血條，預警不洩露後續還有幾組。
function bossBar(e){
  const w=e.size>1?448/e.size-8:280;
  const x=e.size>1?20+e.slot*448/e.size:100;
  const filling=e.egg && !reducedMotion.matches;
  const ratio=filling?rules.rebirth.hp*hatchProgress(e):e.hp/e.max;
  bar(x,96,w,ratio,filling?'#ffbd4a':'#ff629e');
  if(!words[e.theme]) return;
  ctx.save();
  ctx.textAlign='center';
  ctx.font='bold 14px system-ui';
  ctx.fillStyle='#effaff';
  ctx.fillText(t(e.theme),x+w/2,120,w);
  ctx.restore();
}

// 以遊戲時鐘控制下一波警告，暫停或失焦時不另計時。
function incomingWarning(g){
  const left=g.waitUntil-g.time;
  if(left<=0 || left>rules.encounter.warning) return;
  ctx.save();
  ctx.fillStyle='#081329eb';
  ctx.fillRect(0,285,480,64);
  ctx.fillStyle='#ffbc62';
  ctx.fillRect(0,285,480,2);
  ctx.fillRect(0,347,480,2);
  ctx.textAlign='center';
  ctx.font='bold 21px system-ui';
  const group=stages[g.stage].bossGroups?.[g.group];
  ctx.fillText('⚠  '+t(group?.length>1?'doubleBoss':'incoming'),240,324);
  ctx.restore();
}
