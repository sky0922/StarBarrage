// 萌星戰隊以蝴蝶結、糖果羽翼、皇冠、星環逐星裝飾，避開角色面部。
function cuteTrim(ship,rank){
  let body='';
  if(rank>=2) body+='<path d="M0 21Q-21 3-14 28L0 23Q21 33 15 11Z" fill="#ff5897" stroke="#ffe7ce"/><circle cy="21" r="4" fill="#fff38a"/>';
  if(rank>=3){
    for(const side of [-1,1]){
      body+='<path transform="scale('+side+' 1)" d="M32 4Q40 -15 49 -16Q50 -8 42 -2L49 -5Q49 3 35 9Z" stroke="white"/>';
    }
  }
  if(rank>=4) body+='<path d="M-13 -41 -6 -37 0 -48 6 -37 13 -41 10 -31H-10Z" fill="#ffd64a" stroke="#fffcbe"/><circle cy="-37" r="3"/>';
  if(rank>=5) body+='<ellipse rx="47" ry="34" fill="none" stroke="#ffeaae" stroke-dasharray="5 3" transform="rotate(-18)"/><path fill="white" d="M-30-35l3 8 8 3-8 2-3 9-3-9-8-2 8-3Z M31 14l3 8 8 3-8 2-3 9-3-9-8-2 8-3Z"/>';
  sprite(ship.art+rank,ship.color,body);
}

// 這些造型已有專屬向量素材，不必再建立通用圓形彈。
let feastGradient;
const islandSpriteKeys=new Set(['feather','thorn','rock','grit']);

// 發光彈芯、冰火素材與魔法陣均在啟動時快取。
function chapterSprites(){
  dragonSprites();
  feastGradient=ctx.createLinearGradient(0,0,80,0);
  feastGradient.addColorStop(0,'#ff81c7');
  feastGradient.addColorStop(.5,'#ffef58');
  feastGradient.addColorStop(1,'#51fcf4');
  const glow='<circle r="49" fill="url(#glow)"/>';
  sprite('candy','#ff6cae',glow+'<path d="M0 30C-70-16-17-46 0-20C17-46 70-16 0 30Z" stroke="white" stroke-width="5"/>');
  sprite('candyStar','#ffcc49',glow+'<path d="M0-39 11-12 40-9 18 9 25 36 0 22-25 36-18 9-40-9-11-12Z" stroke="white" stroke-width="5"/>');
  sprite('magic','#d380ff',glow+'<g stroke="white" stroke-width="4"><ellipse cy="11" rx="23" ry="18"/><circle cx="-24" cy="-12" r="8"/><circle cy="-24" r="9"/><circle cx="24" cy="-12" r="8"/></g>');
  sprite('rainbow','#58ffdf',glow+'<defs><linearGradient id="rain"><stop stop-color="#f78"/><stop offset=".35" stop-color="#fff47c"/><stop offset=".65" stop-color="#64ffcf"/><stop offset="1" stop-color="#9887ff"/></linearGradient></defs><path fill="url(#rain)" stroke="white" stroke-width="4" d="M0 46Q-62-30 0-40Q62-30 0 46Z"/><circle cy="-12" r="13" fill="white"/>');
  sprite('feather','#ff6c23',glow+'<path d="M0 44Q-36-2-22-32L-7-18 0-44 7-18 22-32Q36-2 0 44Z" stroke="#fff0a0" stroke-width="4"/><path d="M0 34L-6-5H6Z" fill="#fff"/>');
  sprite('thorn','#ff2695',glow+'<path d="M0 40Q-58-34-9-34L0-20 9-34Q58-34 0 40Z" stroke="white" stroke-width="4"/>');
  for(const key of ['rock','grit']){
    sprite(key,'#ff9b27',glow+'<path d="M-30-13L-5-36 27-22 35 9 8 34-30 18Z" fill="#98401d" stroke="#ffed9e" stroke-width="5"/><path d="M-30-13L-5-36 27-22 9 2-12 3Z" fill="#ffca63"/><path d="M9 2 35 9 8 34Z" fill="#ed8033"/>');
  }
  sprite('fireEgg','#ffb321',`<defs>
    <radialGradient id="shell" cx=".34" cy=".27" r=".74">
      <stop stop-color="white"/><stop offset=".59" stop-color="#fff5ad"/><stop offset="1" stop-color="#ffa01b"/>
    </radialGradient></defs>
    <path fill="url(#shell)" stroke="#a43814" stroke-width="3" d="M0-32C21-32 43 31 0 31C-43 31-21-32 0-32Z"/>
    <path fill="#e77b0a" d="M-7 1L-5 8 2 10-5 12-7 19-9 12-16 10-9 8Z"/>
    <ellipse cx="-9" cy="-15" rx="4" ry="7" transform="rotate(27 -9 -15)" fill="white"/>`);
  sprite('hatchSpark','#ffb624',glow+'<path fill="#fff8c9" d="M0-42L8-8 36 0 8 8 0 42-8 8-36 0-8-8Z"/>');
  sprite('grass','#7dd569','<path d="M-29 50Q-26 0-49-19Q-18-3-13 26L-8-49Q5-23 3 24Q21-17 42-31Q22 5 20 50Z"/>');
  sprite('claw','#ffb642','<path d="M-34 31Q-35-5-11-38L-23 20ZM-12 38Q-11-6 12-42L0 29ZM11 35Q13-1 35-31L22 25Z" stroke="#fff6ca" stroke-width="4"/>');
  let dial='<circle r="47" fill="#592b89" fill-opacity=".27" stroke="#ffe28b"/><circle r="34" fill="none" stroke="#ffd880"/>';
  const nums=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for(let i=0;i<12;i++) dial+='<text transform="rotate('+i*30+')" y="-37" fill="#ffe7a6" font-size="8" text-anchor="middle">'+nums[i]+'</text>';
  sprite('dial','#ffe495',dial);
}

// 沼澤氣泡、飛沙及草浪只在對應地圖前景逐幀繪製。
function islandWeather(theme,time){
  if(reducedMotion.matches) return;
  ctx.save();
  for(let i=0;i<36;i++){
    const y=i*71%775;
    const x=i%2?459-i*13%60:15+i*13%60;
    if(theme==='scorpion'){
      const drift=(i*79+time*(88+i%5*24))%650-85;
      ctx.fillStyle='#ffdc9350';
      ctx.fillRect(drift,y+Math.sin(time+i)*15,9+i%15,1.6);
    }else if(theme==='cobra'){
      const phase=(time*.29+i*.177)%1;
      ctx.globalAlpha=.38*Math.sin(phase*Math.PI);
      ctx.strokeStyle='#acffca';
      ctx.beginPath();
      ctx.arc(x,y-32*phase,2+phase*7,0,Math.PI*2);
      ctx.stroke();
    }else{
      ctx.save();
      ctx.translate(x,y);
      ctx.globalAlpha=.56;
      ctx.rotate(.38*Math.sin(time*2-y*.018)+.2);
      draw('grass',0,-17,30,43);
      ctx.restore();
    }
  }
  ctx.restore();
}

// 破殼後的進度同步用於頭目現身與血條回填。
function hatchProgress(e){
  const cfg=rules.rebirth;
  return Math.max(0,1-e.egg/(cfg.time*(1-cfg.hatch)));
}

// 沿用小蛇果果島的交錯焰尖，內層金焰隨外焰一起擺動。
function hatchFlames(p){
  for(let i=-2;i<=2;i++){
    const sway=Math.sin(p*17+i*2);
    const h=76-Math.abs(i)*13+9*sway;
    ctx.save();
    ctx.translate(i*13,22);
    for(let layer=0;layer<2;layer++){
      ctx.fillStyle=layer?'#ffdf45':'#ff5824';
      ctx.beginPath();
      ctx.moveTo(-13,0);
      ctx.bezierCurveTo(-26,-25,5,-h+24,sway*12,-h);
      ctx.bezierCurveTo(4,-h+27,25,-22,13,0);
      ctx.quadraticCurveTo(0,15,-13,0);
      ctx.fill();
      ctx.scale(.63,.72);
    }
    ctx.restore();
  }
}

// 金蛋先輕晃，裂紋從頂端沿著蛋殼逐段展開。
function crackingEgg(p){
  ctx.save();
  ctx.rotate(Math.sin(p*42)*Math.max(0,p-.25)*.36);
  draw('fireEgg',0,0,100);
  if(p>.4){
    ctx.beginPath();
    ctx.moveTo(1,-31);
    ctx.lineTo(-5,-18);
    ctx.lineTo(6,-12);
    if(p>.52) ctx.lineTo(1,0);
    if(p>.61){
      ctx.lineTo(15,8);
      ctx.lineTo(8,17);
      ctx.lineTo(12,27);
    }
    ctx.lineJoin='round';
    ctx.strokeStyle='#a43814';
    ctx.lineWidth=3.4;
    ctx.stroke();
    ctx.strokeStyle='#fff7c2';
    ctx.lineWidth=1;
    ctx.stroke();
  }
  ctx.restore();
}

// 以敵方時鐘控制火焰蛋、破殼星芒與鳳凰展翅。減少動態時保留靜態金蛋。
function drawHatch(e,key,width){
  const p=reducedMotion.matches?0:1-e.egg/rules.rebirth.time;
  const rise=reducedMotion.matches?0:hatchProgress(e);
  const scale=1.55*e.scale;
  ctx.save();
  ctx.translate(e.x,e.y);
  draw('emberGlow',0,0,width*1.1,width*.86);
  ctx.save();
  ctx.scale(scale,scale);
  ctx.globalAlpha=1-rise;
  hatchFlames(p);
  if(!rise) crackingEgg(p);
  ctx.restore();
  if(rise){
    const size=1-.55*(1-rise)**3+.14*Math.sin(Math.PI*rise);
    model(key,0,0,width*size);
    ctx.globalAlpha=1-rise;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const r=(25+68*rise)*scale;
      draw('hatchSpark',r*Math.cos(a),r*.75*Math.sin(a),scale*(24-12*rise));
    }
  }
  ctx.textAlign='center';
  ctx.font='bold 17px system-ui';
  ctx.fillStyle='#fff5b5';
  ctx.shadowColor='#571100';
  ctx.shadowBlur=5;
  ctx.fillText(t('rebirth'),0,69*e.scale);
  ctx.restore();
}

// 火焰蛋、重生火光及小花張嘴攻擊沿用敵人的戰鬥時鐘。
function islandModel(g,e,key){
  const w=e.boss?282*e.scale:e.r*3.08;
  if(e.egg){
    drawHatch(e,key,w);
    return;
  }
  if(e.reborn) draw('emberGlow',e.x,e.y,w*1.25,w*.85);
  const wave=reducedMotion.matches?0:Math.sin(e.age*7);
  const flower=e.theme==='bloom';
  const y=e.y+(flower?6:3)*wave;
  model(key,e.x,y,w*(1+.028*wave));
  if(flower && !e.boss && e.bite){
    ctx.fillStyle='#51102d';
    ctx.beginPath();
    ctx.ellipse(e.x,y+w*.034,w*.105,w*.09,0,0,Math.PI*2);
    ctx.fill();
  }
}

// 眼睛對位使用原圖寬度比例。喵喵施法時閉眼，小龍吞噬時鼓起兩頰。
function cuteFace(g,x,y,w){
  const cat=g.id==='kitty';
  const dragon=g.id==='pudding';
  const h=dragon?-.185:cat?-.073:-.1;
  const closed=cat && g.time-g.spellAt<.65;
  const pain=g.hitUntil>g.time;
  const blink=!reducedMotion.matches && g.time%4.3>4.18;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(w,w);
  for(const side of [-1,1]){
    const cx=side*(cat?.07:.078);
    if(closed || pain || blink){
      ctx.fillStyle=cat?'#eee2ff':dragon?'#b1f6a2':'#fff0e6';
      ctx.beginPath();
      ctx.ellipse(cx,h,.044,.048,0,0,Math.PI*2);
      ctx.fill();
      ctx.strokeStyle='#401f50';
      ctx.lineWidth=.011;
      ctx.beginPath();
      ctx.moveTo(cx-.033,h-.006);
      ctx.quadraticCurveTo(cx,h+(pain?-.043:.036),cx+.033,h-.006);
      ctx.stroke();
    }else if(g.gulpUntil){
      ctx.fillStyle='#fffda1';
      ctx.beginPath();
      ctx.arc(cx,h,.018,0,Math.PI*2);
      ctx.fill();
    }
    if(g.gulpUntil){
      ctx.fillStyle='#fc9b79c9';
      ctx.beginPath();
      ctx.arc(side*.11,h+.05,Math.min(.053,.019+g.eaten*.0015),0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// 顯示角色技能的持續狀態。敵彈在這層之後繪製，保持可讀性。
function companionEffects(g){
  ctx.save();
  if(g.id==='bunny'){
    for(let i=0;i<helperCount(g);i++){
      const x=Math.max(13,Math.min(467,g.x+formation[i][0]));
      model('bunny',x,g.y+formation[i][1],32);
    }
  }
  if(g.time<g.slowUntil){
    const elapsed=g.time-g.spellAt;
    const frozen=g.time<g.freezeUntil;
    const radius=frozen?142:96;
    ctx.globalAlpha=frozen?.9:.65;
    ctx.translate(g.x,g.y);
    draw('dial',0,0,radius*2);
    if(!reducedMotion.matches) ctx.rotate(frozen?0:(g.time-g.freezeUntil)*.8);
    ctx.strokeStyle='#ffe490';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(-radius*.35,-radius*.25);
    ctx.lineTo(0,0);
    ctx.lineTo(0,-radius*.67);
    ctx.stroke();
    if(elapsed<.7 && g.rank>=2) draw('heal',0,-66,31);
  }
  if(g.gulpUntil) drawFeast(g);
  if(g.time<g.breathUntil) drawRelease(g);
  if(g.time<g.finishTextUntil){
    ctx.fillStyle='#ffec8b';
    ctx.font='bold 23px system-ui';
    ctx.textAlign='center';
    ctx.fillText(t('finisher'),240,240);
  }
  ctx.restore();
}
