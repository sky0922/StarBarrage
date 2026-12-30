// 預先建立彩虹羽翼、吸入氣流及龍魂，戰鬥中只調整位置與透明度。
function dragonSprites(){
  const prism=`<defs><linearGradient id="prism">
    <stop stop-color="#ff59b3"/><stop offset=".22" stop-color="#ffac4c"/>
    <stop offset=".39" stop-color="#fff58e"/><stop offset=".52" stop-color="#faffff"/>
    <stop offset=".68" stop-color="#66ffcc"/><stop offset=".85" stop-color="#48baff"/>
    <stop offset="1" stop-color="#c481ff"/></linearGradient></defs>`;
  sprite('feastWing','#69ffda',prism+`
    <path fill="url(#prism)" stroke="#fffad8" stroke-width="2" d="M-46 20 Q-14-28 48-45 Q22-22 17 4 Q-2-3-8 23 Q-24 14-34 39Z"/>
    <path d="M-44 22Q-6-13 48-45 M-42 23Q-7-8 17 4 M-41 25Q-17 8-8 23" fill="none" stroke="#fff" stroke-width="2"/>
    <path fill="#fff5a1" d="M-3-44 1-31 12-28 1-24-3-11-7-24-18-28-7-31Z"/>`);
  sprite('vortex','#65ffd0',prism+`
    <circle r="49" fill="url(#glow)" opacity=".47"/>
    <circle r="48" fill="none" stroke="url(#prism)" stroke-width="1.4"/>
    <circle r="45" fill="none" stroke="white" stroke-width=".8" stroke-dasharray="1 4"/>
    <g fill="url(#prism)">`+
    [0,120,240].map(vortexArc).join('')+'</g>');
  sprite('soulTrail','#55ffc8',prism+`
    <path fill="url(#prism)" d="M-40-48Q30-18 0 49Q55-21 40-48Z"/>
    <path fill="white" d="M-15-48Q24-17 0 37Q35-15 13-48Z"/>`);
  sprite('soulHead','#68ffdc',prism+`
    <circle r="50" fill="url(#glow)"/>
    <path fill="url(#prism)" stroke="white" stroke-width="2" d="M0-42 15-29 23-10 43-32 36-3 47 9 22 6 28 34 0 17-28 34-22 6-47 9-36-3-43-32-23-10-15-29Z"/>
    <path fill="#0b4748" d="M-21-13-4-4-13 2ZM21-13 4-4 13 2Z"/>
    <path fill="#fff" d="M0-35 5-21 0-14-5-21Z"/>`);
  sprite('prismBeam','#fff',prism+`
    <path fill="url(#prism)" d="M-50-50H50V30Q39 49 0 50Q-39 49-50 30Z"/>
    <path fill="#fff" opacity=".55" d="M-18-50H18L0 50Z"/>`);
}

// 三道彎曲的吸入光帶共用同一條曲線。
function vortexArc(angle){
  return '<path transform="rotate('+angle+')" d="M0-44Q41-35 20 3Q34-32 0-44Z"/>';
}

// 能量條以在場最大頭目的門檻為準。小怪只需吸收一顆就能擊破。
function drawFeast(g){
  const cfg=rules.companions;
  let cap=1;
  for(const e of g.enemies){
    if(!e.boss || e.egg || e.hp<=0) continue;
    cap=Math.max(cap,e.max*cfg.cap);
    if(e.hp<e.max*cfg.execute && g.energy>=e.max*cfg.cap) draw('claw',e.x,e.y-57,42);
  }
  const ratio=Math.min(1,g.energy/cap);
  const t=reducedMotion.matches?0:g.time;
  const radius=Math.min(186,cfg.radius[g.rank-1]);
  ctx.save();
  ctx.translate(g.x,g.y);
  ctx.save();
  ctx.rotate(-t*1.65);
  draw('vortex',0,0,radius*2.06);
  ctx.restore();
  if(!reducedMotion.matches){
    for(let i=0;i<18;i++){
      const phase=(t*1.3+i*.277)%1;
      const a=i*2.4-phase*1.9;
      const r=34+(1-phase)*(radius-34);
      const size=9+14*Math.sin(phase*Math.PI);
      draw('hatchSpark',Math.cos(a)*r,Math.sin(a)*r,size);
    }
  }
  if(ratio===1) draw('frostAura',0,0,180);
  for(const side of [-1,1]){
    ctx.save();
    ctx.scale(side,1);
    ctx.translate(30,4);
    ctx.rotate(Math.sin(t*8)*.11);
    const width=ratio===1?92:65;
    draw('feastWing',width*.4,-13,width,width*.86);
    ctx.restore();
  }
  ctx.translate(-40,-58);
  ctx.fillStyle=ratio===1?'#fff9a3':'#e4fffa';
  ctx.fillRect(-2,-2,84,10);
  bar(0,0,80,ratio,feastGradient);
  ctx.restore();
}

// 在施放位置向外爆發。低星光柱對齊實際龍息寬度，五星由追蹤龍魂接續。
function drawRelease(g){
  const fade=(g.breathUntil-g.time)/rules.companions.releaseTime;
  const radius=reducedMotion.matches?90:45+155*(1-fade*fade);
  ctx.save();
  ctx.translate(g.breathX,g.breathY);
  ctx.globalAlpha=Math.min(1,fade*1.8);
  if(g.rank<5){
    draw('prismBeam',0,-g.breathY/2,rules.companions.breathWidth*2,g.breathY);
  }
  draw('vortex',0,0,radius*2);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    draw('hatchSpark',Math.cos(a)*radius,Math.sin(a)*radius,34);
  }
  ctx.restore();
}
