// 金色羅馬錶盤和可獨立旋轉的星軌各解碼一次，細刻度用高解析度保留銳利度。
function clockSprites(){
  const gold=`<defs>
    <linearGradient id="gold" x1=".2" y1="0" x2=".7" y2="1">
      <stop stop-color="#fffcd7"/><stop offset=".24" stop-color="#f9b84b"/>
      <stop offset=".48" stop-color="#ffffdc"/><stop offset=".75" stop-color="#ffa837"/>
      <stop offset="1" stop-color="#fff3a1"/>
    </linearGradient>
    <radialGradient id="sky">
      <stop stop-color="#251653" stop-opacity=".14"/><stop offset=".7" stop-color="#8236cc" stop-opacity=".34"/>
      <stop offset="1" stop-color="#331873" stop-opacity=".88"/>
    </radialGradient>
  </defs>`;
  const nums=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  let face=gold+`<circle r="50" fill="url(#glow)" opacity=".32"/>
    <circle r="41" fill="url(#sky)" stroke="url(#gold)" stroke-width="1.25"/>
    <circle r="39.6" fill="none" stroke="#ffecaa" stroke-width=".32"/>
    <circle r="30" fill="none" stroke="url(#gold)" stroke-width=".65"/>
    <circle r="28.8" fill="none" stroke="#ebcaff" stroke-width=".32" stroke-dasharray=".65 1.1"/>`;
  for(let i=0;i<60;i++){
    const hour=i%5===0;
    face+='<path transform="rotate('+i*6+')" stroke="#fff6ba" stroke-width="'+(hour?.66:.32)+'" d="M0-39v'+(hour?2:1)+'"/>';
    if(!hour) continue;
    face+='<g transform="rotate('+i*6+')">'+
      '<text y="-31.6" text-anchor="middle" font-family="Georgia,serif" font-size="6.1" font-weight="bold" fill="#fff5be">'+nums[i/5]+'</text>'+
      '<path fill="none" stroke="#eac4ff" stroke-width=".34" opacity=".8" d="M0-28 Q-10-14 0-6 Q10-14 0-28Z"/>'+
      '<path fill="#ffdc80" d="M0-28L1-25 0-23-1-25Z"/></g>';
  }
  sprite('dial','#a450ff',face,896);
  let orbit=gold;
  for(let i=0;i<8;i++){
    orbit+='<g transform="rotate('+i*45+')">'+
      '<path d="M-16-40Q0-49 16-40M-12-41Q0-43 12-41" fill="none" stroke="url(#gold)" stroke-width=".54"/>'+
      '<path d="M0-50L3-44 0-40-3-44Z" fill="#9548ec" stroke="#ffe7a1" stroke-width=".7"/>'+
      '<path d="M0-48L1-44 0-42-1-44Z" fill="#fffaff"/></g>';
  }
  sprite('clockOrbit','#ffcf62',orbit,768);
  sprite('clockHand','#fff2ab',gold+`
    <path fill="url(#gold)" stroke="#723060" stroke-width=".45" d="M0-48L4-34 1.6-26 1 0 2 8 0 13-2 8-1 0-1.6-26-4-34Z"/>
    <path fill="#a94ecc" d="M0-42 1.8-34 0-29-1.8-34Z"/>`);
  sprite('moonSeal','#ffe18d',gold+`<circle r="44" fill="#371567" stroke="url(#gold)" stroke-width="6"/>
    <path fill="url(#gold)" d="M9-31A32 32 0 1 0 31 9A26 26 0 0 1 9-31Z"/>
    <path fill="white" d="M14-25L17-14 26-11 17-8 14 3 11-8 2-11 11-14Z"/>`);
}

// 短暫擴張的星芒沿錶盤放射；停時解除時再向外釋放一次。
function clockBurst(p,radius){
  if(p<0 || p>=1) return;
  ctx.save();
  ctx.globalAlpha*=Math.sin(p*Math.PI);
  for(let i=0;i<20;i++){
    const angle=i*Math.PI/10;
    const r=radius*(.45+(.85+.2*(i%3))*p);
    const size=16+12*(i%2);
    draw('hatchSpark',Math.cos(angle)*r,Math.sin(angle)*r,size,size*1.32);
  }
  ctx.restore();
}

// 先在場中央展開，再追隨當前機體座標收束。整段使用遊戲時間，暫停不補跑。
function drawClockSpell(g){
  const fx=rules.clockFx;
  const elapsed=g.time-g.spellAt;
  const still=reducedMotion.matches;
  const frozen=g.time<g.freezeUntil;
  const open=still?1:Math.min(1,elapsed/fx.open);
  const u=still?1:Math.max(0,Math.min(1,(elapsed-fx.hold)/fx.travel));
  const follow=u*u*(3-2*u);
  const radius=(fx.large+(fx.small-fx.large)*follow)*(1-.77*(1-open)**3+.085*Math.sin(Math.PI*open));
  const slowAge=Math.max(0,g.time-g.freezeUntil);
  const spin=still?0:Math.max(0,1-elapsed/fx.hold)**3;
  const turn=still?0:slowAge*.84;
  const x=240+(g.x-240)*follow;
  const y=350+(g.y-350)*follow;
  ctx.save();
  ctx.translate(x,y);
  ctx.globalAlpha*=Math.min(1,(g.slowUntil-g.time)/fx.fade);
  if(!still){
    clockBurst(elapsed/.56,fx.large);
    if(g.freezeUntil>g.spellAt) clockBurst((g.time-g.freezeUntil)/.45,fx.small);
  }
  ctx.globalAlpha*=1-follow*(frozen?.09:.28);
  ctx.save();
  ctx.rotate(spin*2-turn*.48);
  draw('clockOrbit',0,0,radius*2);
  ctx.restore();
  draw('dial',0,0,radius*2);
  ctx.save();
  ctx.rotate(-Math.PI/3-spin*3+turn/12);
  draw('clockHand',0,0,radius*1.1);
  ctx.restore();
  ctx.save();
  ctx.rotate(-spin*Math.PI*2+turn);
  draw('clockHand',0,0,radius*1.63);
  ctx.restore();
  draw('moonSeal',0,0,radius*.34);
  // 外圈顯示目前階段剩餘時間，停時金色、減速青色。
  const remaining=frozen?(g.freezeUntil-g.time)/(g.freezeUntil-g.spellAt):(g.slowUntil-g.time)/rules.companions.slowTime;
  ctx.beginPath();
  ctx.arc(0,0,radius*.851,-Math.PI/2,2*Math.PI*remaining-Math.PI/2);
  ctx.strokeStyle=frozen?'#ffdf74':'#77fffc';
  ctx.lineWidth=2.3;
  ctx.stroke();
  if(!still){
    const end=remaining*Math.PI*2;
    draw('hatchSpark',Math.sin(end)*radius*.851,-Math.cos(end)*radius*.851,28);
  }
  ctx.restore();
  if(elapsed<.7 && g.rank>=2) draw('heal',g.x,g.y-66,31);
}
