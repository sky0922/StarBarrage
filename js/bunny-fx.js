// 預先繪製兔耳心門、羽翼與彗星尾，遊戲中只縮放與移動已解碼的圖片。
function bunnySprites(){
  const edge=`<defs>
    <linearGradient id="icing" x2=".2" y2="1">
      <stop stop-color="#fffde7"/><stop offset=".45" stop-color="#fff1f9"/>
      <stop offset=".75" stop-color="#ffa7d9"/><stop offset="1" stop-color="#cf75ff"/>
    </linearGradient>
    <linearGradient id="rim" x2=".3" y2="1">
      <stop stop-color="#fffcc1"/><stop offset=".35" stop-color="#ffb23d"/>
      <stop offset=".58" stop-color="#fffed7"/><stop offset="1" stop-color="#ffad43"/>
    </linearGradient>
    <radialGradient id="heart">
      <stop stop-color="#fff8ce"/><stop offset=".44" stop-color="#ff9ac7"/>
      <stop offset=".82" stop-color="#ee3196"/><stop offset="1" stop-color="#9b2986"/>
    </radialGradient>
  </defs>`;
  sprite('sugarWing','#fff',edge+`
    <g fill="url(#icing)" stroke="url(#rim)" stroke-width="1.6" stroke-linejoin="round">
      <path d="M-47 12C-31-20 9-5 47-37Q45-10 16-5L35-8Q25 10 4 11L19 13Q6 29-20 24L-39 33Z"/>
      <path d="M-45 13Q-29-11 12-10Q-20 0-25 13Q-12 7-2 11L-26 22Z"/>
    </g>
    <path fill="#fff" d="M-6-29L-4-22 3-20-4-18-6-10-8-18-16-20-8-22Z"/>`,384);
  sprite('sugarGate','#ff62be',edge+`
    <circle r="50" fill="url(#glow)" opacity=".76"/>
    <g stroke="#ffda81" stroke-width="1.2" fill="url(#icing)">
      <ellipse cx="-13" cy="-28" rx="7" ry="19" transform="rotate(-17 -13 -28)"/>
      <ellipse cx="13" cy="-28" rx="7" ry="19" transform="rotate(17 13 -28)"/>
    </g>
    <g fill="#ff8cbc">
      <ellipse cx="-14" cy="-30" rx="3.6" ry="12" transform="rotate(-17 -14 -30)"/>
      <ellipse cx="14" cy="-30" rx="3.6" ry="12" transform="rotate(17 14 -30)"/>
    </g>
    <path d="M0 41C-68-2-24-34 0-11C24-34 68-2 0 41Z" fill="url(#heart)" stroke="url(#rim)" stroke-width="3"/>
    <path d="M0 36C-57-2-21-28 0-6C21-28 57-2 0 36Z" fill="none" stroke="#ffe5ed" stroke-width=".9"/>
    <path d="M-25-4Q-21-12-13-10" stroke="#fff" fill="none" stroke-width="3" stroke-linecap="round"/>
    <path d="M-10-20L-6-30 0-24 6-30 10-20 0-13Z" fill="url(#rim)" stroke="#fff6d5"/>
    <path d="M0-4L4 6 16 6 7 14 10 25 0 19-10 25-7 14-16 6-4 6Z" fill="#ffdb5b" stroke="#fffbe4" stroke-width="2"/>
    <path d="M0 1L0 12-10 8-3 8Z" fill="white"/>`,512);
  sprite('sugarComet','#ff85cc',edge+`
    <circle r="50" fill="url(#glow)"/>
    <path fill="url(#rim)" stroke="#fff7ce" stroke-width="3" d="M0-39L10-13 37-10 16 8 22 35 0 21-22 35-16 8-37-10-10-13Z"/>
    <path fill="#ed3c98" d="M0 14C-30-6-10-17 0-6C10-17 30-6 0 14Z"/>
    <path fill="white" d="M-13-16L-10-10-4-8-10-6-13 1-15-6-21-8-15-10Z"/>`);
  sprite('sugarTail','#ff85d6',`<defs>
    <linearGradient id="wake" x2="0" y2="1">
      <stop stop-color="#fff9ac"/><stop offset=".35" stop-color="#ff90cd"/>
      <stop offset="1" stop-color="#b266ff" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="M-34-50Q-24-23 0 50Q24-23 34-50Z" fill="url(#wake)"/>
    <path d="M-11-50H11L0 5Z" fill="#fffadb"/>`);
}

// 星彈以雙色弧線描出實際轉彎方向，低動態模式只保留星芯與短尾。
function drawSugarComet(b){
  ctx.save();
  if(!reducedMotion.matches){
    const px=-b.dy/rules.sugarShot.speed*b.side;
    const py=b.dx/rules.sugarShot.speed*b.side;
    ctx.lineCap='round';
    for(let i=0;i<3;i++){
      const offset=i===0?7:i===1?-7:0;
      ctx.strokeStyle=i===0?'#ff69bdcc':i===1?'#74f9ffe0':'#fff6c3';
      ctx.lineWidth=i===2?2:3.5;
      ctx.beginPath();
      ctx.moveTo(b.x,b.y);
      ctx.quadraticCurveTo(b.trailX+px*offset,b.trailY+py*offset,b.tipX,b.tipY);
      ctx.stroke();
    }
    draw('hatchSpark',b.tipX,b.tipY,11);
    draw('hatchSpark',b.trailX+px*9,b.trailY+py*9,13);
  }
  ctx.translate(b.x,b.y);
  ctx.rotate(Math.atan2(b.dx,-b.dy));
  draw('sugarTail',0,14,19,32);
  draw('sugarComet',0,0,31);
  ctx.restore();
}

// 兩側羽翼以根部為軸開合，中央保留給兔耳寶石或玩家機體。
function sugarWings(x,y,width,angle){
  for(let side=-1;side<=1;side+=2){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(side,1);
    ctx.rotate(angle);
    draw('sugarWing',width*.75,0,width);
    ctx.restore();
  }
}

// 心門展開時向兩側撒出金星與粉紅愛心，最後縮回發射點。
function sugarGate(g,elapsed){
  const fx=rules.bunnyFx;
  if(elapsed>=fx.gate) return;
  const rise=Math.min(1,elapsed/fx.open);
  const fade=Math.min(1,(fx.gate-elapsed)/fx.close);
  const size=(1-.83*(1-rise)**3+.12*Math.sin(Math.PI*rise))*fade;
  ctx.save();
  ctx.translate(g.gateX,g.gateY);
  ctx.globalAlpha*=fade;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8+elapsed*.53;
    const r=65+105*Math.min(1,elapsed*2.3)+10*Math.sin(a*5);
    const w=15+9*Math.cos(a*4);
    draw(i%2?'hatchSpark':'candy',Math.cos(a)*r,Math.sin(a)*r*.76,w);
  }
  ctx.scale(size,size);
  sugarWings(0,0,144,.11*Math.sin(elapsed*14));
  draw('sugarGate',0,0,193);
  ctx.restore();
}

// 左右成對依序沿弧線飛入編隊，航跡末端追隨玩家，不改變實際射擊節奏。
function bunnyFlight(g,i,elapsed,x,y){
  const fx=rules.bunnyFx;
  const p=(elapsed-fx.launch-Math.floor(i/2)*fx.stagger)/fx.flight;
  if(p<0 || p>1) return;
  const side=i%2?1:-1;
  const bend=side*(108+Math.floor(i/2)*34);
  for(let j=8;j>=0;j--){
    const u=p-j*.045;
    if(u<0) continue;
    const arc=4*u*(1-u);
    const px=g.gateX+(x-g.gateX)*u+bend*arc;
    const py=g.gateY+(y-g.gateY)*u-58*arc;
    if(j){
      draw(j%3?'hatchSpark':'candy',px,py,22-j*2);
    }else{
      ctx.save();
      ctx.translate(px,py);
      ctx.rotate(side*.4*Math.sin(u*Math.PI*2));
      draw('sugarTail',0,20,28,38);
      model('bunny',0,0,39+12*arc);
      ctx.restore();
    }
  }
}

// 短暫登場後保留羽翼與星糖尾焰，平時常駐的兩架不播放召喚動畫。
function drawBunnySquad(g){
  const count=helperCount(g);
  if(!count) return;
  const active=g.time<g.squadUntil;
  const motion=active && !reducedMotion.matches;
  const elapsed=g.time-g.squadAt;
  const fx=rules.bunnyFx;
  if(motion) sugarGate(g,elapsed);
  if(active) sugarWings(g.x,g.y,58,motion?.12*Math.sin(elapsed*9):0);
  for(let i=0;i<count;i++){
    const x=Math.max(13,Math.min(467,g.x+formation[i][0]));
    const y=g.y+formation[i][1];
    const arrival=fx.launch+Math.floor(i/2)*fx.stagger+fx.flight;
    const waiting=motion && elapsed<arrival;
    const permanent=g.rank===5 && i<2;
    if(waiting) bunnyFlight(g,i,elapsed,x,y);
    if(waiting && !permanent){
      draw('candyStar',x,y,26);
      continue;
    }
    if(active){
      const length=motion?24+5*Math.sin(elapsed*16+i):24;
      draw('sugarTail',x,y+length*.65,17,length);
      if(motion && elapsed>=arrival && elapsed<arrival+.25){
        draw('hatchSpark',x,y,76*(1-(elapsed-arrival)/.25));
      }
    }
    model('bunny',x,y,active?39:32);
  }
}
