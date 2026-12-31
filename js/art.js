const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
ctx.scale(2,2);
const sprites = {};

// 將向量圖快取為共用圖片供機庫及戰場使用。
function sprite(key, color, body, size=256) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="${size}" height="${size}">
  <defs><linearGradient id="metal" x2="1" y2=".35"><stop stop-color="#283460"/><stop offset=".45" stop-color="white"/><stop offset=".6" stop-color="#9aadd9"/><stop offset="1" stop-color="#172042"/></linearGradient>
  <radialGradient id="glow"><stop stop-color="white"/><stop offset=".48" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
  <g fill="${color}">${body}</g></svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  sprites[key] = img;
}

// 預載獨立素材，機庫及戰場共用同一張圖片。
function loadModel(key,file){
  const image=new Image();
  image.src=gameAsset('assets/'+file+'.webp');
  sprites[key]=image;
}

// 升星逐步增加發光翼刃、肩砲及金色翼尖。
function upgrades(ship,rank){
  let parts='';
  for(const side of [-1,1]){
    parts+=`<g transform="scale(${side} 1)" stroke="#fff6cd" stroke-width=".6">
      ${rank>=2?'<path d="M25 8L43 -7 33 9Z"/>':''}
      ${rank>=3?'<path d="M17 -4L22 -29 24 1Z" fill="url(#metal)"/>':''}
      ${rank>=4?'<path d="M28 12L49 1 38 16Z" fill="#f7c155"/>':''}
      ${rank>=5?'<path d="M9 -12L15 -38 16 -11 11 2Z" fill="#ffe098"/>':''}
    </g>`;
  }
  sprite(ship.weapon+rank,ship.color,parts);
}

// 快取三種武器的刃面、彈芯與漸隱尾跡。
function arsenal(){
  const trail=`<defs><linearGradient id="tail" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#52eaff" stop-opacity="0"/></linearGradient></defs>
    <ellipse rx="45" ry="42" cy="-9" fill="url(#glow)" opacity=".58"/>`;
  sprite('dart','#149eff',trail+`<path d="M-12 -23H12L0 50Z" fill="url(#tail)"/>
    <path d="M0 -49L25 -16 0 -23 -25 -16Z" fill="white" stroke="#51ddff" stroke-width="3"/>`);
  sprite('crescent','#18ffc7',trail+`<path d="M-33 -15L-22 45 -18 -24 0 49 18 -24 22 45 33 -15Z" fill="url(#tail)" opacity=".5"/>
    <path d="M-46 7Q0 -94 46 7Q0 -46 -46 7" fill="#ffe075" stroke="#ffffcb" stroke-width="5"/>
    <path d="M-38 4Q0 -42 38 4Q0 -24 -38 4" fill="#62ffba"/>`);
  sprite('lance','#14ffeb',trail+`<path d="M0 -48L24 -6 12 -12 0 48 -12 -12 -24 -6Z" stroke="white" stroke-width="2"/>
    <path d="M0 -45L7 -8 0 29 -7 -8Z" fill="white"/>
    <path d="M-9 -6 Q-38 4 -41 29L-10 4 M9 -6 Q38 4 41 29L10 4" fill="url(#tail)"/>`);
  sprite('exhaust','#32baff','<ellipse rx="42" ry="50" fill="url(#glow)"/><path d="M-13 -28H13L0 39Z" fill="white"/>');
}

const themeCache=[];
// 按需載入關卡，僅保留最近兩組大型素材。
function ensureTheme(stage){
  for(const entry of themeCache) if(entry.stage===stage) return;
  const files=new Map([[stage.theme,stage.theme]]);
  for(const theme of stage.minions??[stage.theme]) files.set(theme+'drone',theme+'-drone');
  for(const group of stage.bossGroups??[[stage.id]]){
    for(const id of group){
      const theme=stage.bossGroups?bossTypes.get(id).theme:stage.theme;
      files.set(theme+'boss',theme+'-boss');
      files.set(theme+'drone',theme+'-drone');
    }
  }
  themeCache.push({stage,files});
  if(themeCache.length>2){
    const old=themeCache.shift();
    for(const key of old.files.keys()){
      if(!files.has(key) && !themeCache[0].files.has(key)) delete sprites[key];
    }
  }
  for(const [key,file] of files) if(!sprites[key]) loadModel(key,file);
}

// 建立機庫機體與共用特效。
function buildArt(){
  sprite('emberGlow','#ff6310','<circle r="50" fill="url(#glow)"/>');
  sprite('fireTongue','#ff6115',`<path d="M0 -48 C28 -16 -8 -9 20 5 Q37 45 0 48 Q-36 39 -22 8 L-14 17 Q-18 -5 0 -48"/>
    <path d="M0 -9 Q-9 12 8 23 Q22 39 0 46 Q-23 40 0 -9" fill="#ffdc66"/>`);
  for(const [id,ship] of Object.entries(fleet)){
    loadModel(id,ship.theme+'-ship');
    for(let rank=1;rank<=5;rank++){
      if(ship.art) cuteTrim(ship,rank);
      else upgrades(ship,rank);
    }
  }
  arsenal();
  sprite('dome','#84faff',`<defs>
    <radialGradient id="shell">
      <stop stop-color="#15aaff" stop-opacity="0"/>
      <stop offset=".62" stop-color="#239dff" stop-opacity=".05"/>
      <stop offset=".88" stop-color="#126bff" stop-opacity=".33"/>
      <stop offset=".97" stop-color="#47faff" stop-opacity=".6"/>
      <stop offset="1" stop-color="#e0ffff" stop-opacity=".92"/>
    </radialGradient>
    <pattern id="cells" width="15" height="8.66" patternUnits="userSpaceOnUse">
      <path d="M0 0H5L7.5 4.33 5 8.66H0L-2.5 4.33ZM7.5 4.33H12.5L15 0M12.5 4.33L15 8.66" fill="none" stroke="#9cffff" stroke-width=".55"/>
    </pattern>
    <mask id="edge"><circle r="46" fill="url(#shell)" style="mask-type:alpha"/></mask>
  </defs>
  <circle r="46" fill="url(#shell)"/>
  <circle r="46" fill="url(#cells)" mask="url(#edge)"/>
  <path d="M-39 -15Q-28 -44 6 -41Q-24 -35 -39 -15M40 12Q33 37 7 41Q30 34 40 12" fill="white" opacity=".75"/>`);
  for (const [key,shot] of Object.entries(rules.shots)) {
    if(islandSpriteKeys.has(key)) continue;
    sprite(key,shot.color,'<circle r="50" fill="url(#glow)"/><circle r="23" stroke="white" stroke-width="4"/><circle r="12" fill="white"/>');
  }
  polarSprites();
  chapterSprites();
  sprite('flame','#ff4800',`<circle r="50" fill="url(#glow)"/>
    <path fill="#ff6400" d="M0 -46 Q1 -22 16 -9 L18 -24 Q44 27 0 27 Q-34 24 -18 -18 L-9 -7Z"/>
    <path fill="#ffe771" d="M0 -22Q28 19 0 23Q-26 17 0 -22"/><circle cy="9" r="10" fill="white"/>`);
  sprite('blood','#ed0038',`<circle r="50" fill="url(#glow)"/>
    <path d="M0 -42 Q44 22 0 27 Q-44 22 0 -42" stroke="#ffaeb6" stroke-width="4"/>
    <ellipse cx="-7" cy="6" rx="5" ry="9" fill="#fff"/>`);
  sprite('blade','#51ffc8',`<ellipse rx="50" ry="42" fill="url(#glow)"/>
    <path d="M-48 -21 Q0 21 48 -21 Q0 49 -48 -21" stroke="white" stroke-width="5"/>
    <path d="M-32 -26 Q0 -4 32 -26 Q0 5 -32 -26" fill="white"/>`);
  sprite('tornado','#a88aff',`<circle r="50" fill="url(#glow)" opacity=".6"/>
    <path d="M-38 -28 Q0 -42 38 -28 L-4 37Z" opacity=".74"/>
    <path d="M-40 -27 Q0 -6 40 -26 Q18 -40 -25 -34 M34 -16 Q12 1 -31 -14 M-24 -3 Q-6 10 22 0 M15 13 Q-4 21 -15 10 M-9 23 Q2 29 8 21" fill="none" stroke="#f7ebff" stroke-width="5"/>`);
  sprite('drop','#458fff',`<circle r="50" fill="url(#glow)"/>
    <path d="M0 -42 Q-42 18 0 29 Q42 18 0 -42" stroke="#c5ffff" stroke-width="5"/>
    <ellipse cx="-7" cy="8" rx="5" ry="9" fill="white"/>`);
  sprite('pearl','#265fff',`<circle r="50" fill="url(#glow)"/>
    <circle r="28" stroke="#82faff" stroke-width="4"/>
    <path d="M-22 2Q-16 -24 7 -19M-11 17Q11 25 20 3" fill="none" stroke="white" stroke-width="5"/>`);
  sprite('sting','#ff6818',`<circle r="50" fill="url(#glow)"/>
    <path d="M0 41L-19 -9 -9 -26 0 -18 9 -26 19 -9Z" fill="#ff7010" stroke="#fff5ab" stroke-width="4"/>
    <path d="M0 30L-6 -6 0 -12 6 -6Z" fill="white"/>`);
  sprite('petal','#ffacbf','<path d="M-38 30 Q-42 -28 12 -38 L17 -27 34 -29 Q39 29 -38 30" /><path d="M-34 26 Q-8 1 25 -19 Q-15 -9 -34 26" fill="#ffe4d9"/>');
  const icons={
    heal: `<path d="M-7 -21 H7 V-7 H21 V7 H7 V21 H-7 V7 H-21 V-7 H-7Z"/>
      <path fill="#036549" stroke="none" d="M-5 5H5V18H-5ZM7 0H19V5H7Z"/>`,
    heart: `<path d="M0 22 C-44 -8 -14 -28 0 -13 C14 -28 44 -8 0 22Z"/>
      <path d="M-15 -6 Q-14 -12 -9 -11" fill="none" stroke-width="4"/>`,
    fast: `<path d="M1 -25 L16 -20 5 -4 18 -4 -8 26 -3 6 -17 6Z"/>
      <path d="M-9 0 L4 -18" stroke="#fffac9"/>`,
    shield: `<path d="M0 -23 Q11 -15 19 -14 Q20 10 0 24 Q-20 10 -19 -14 Q-11 -15 0 -23Z"/>
      <path fill="#164bbb" stroke="none" d="M0 -17 L14 -10 Q14 7 0 17Z"/>
      <path d="M-10 0L-3 7 10 -7" fill="none" stroke-width="4"/>`,
    nova: `<path d="M0 -26 L6 -9 19 -16 12 -3 25 2 9 7 14 18 3 12 -3 25 -8 10 -20 14 -13 3 -25 -2 -9 -7 -14 -19 -4 -12Z"/>
      <circle r="6" fill="white"/>`
  };
  for(const [key,{color}] of Object.entries(rules.items)){
    sprite(key,color,`<defs>
      <linearGradient id="rim" x2=".3" y2="1">
        <stop stop-color="#fffce3"/><stop offset=".36" stop-color="#ffd74c"/>
        <stop offset=".73" stop-color="#ed8713"/><stop offset="1" stop-color="#fff590"/>
      </linearGradient>
      <linearGradient id="gem" x2=".25" y2="1">
        <stop stop-color="white"/><stop offset=".46" stop-color="${color}"/>
        <stop offset="1" stop-color="${color}" stop-opacity=".52"/>
      </linearGradient></defs>
      <path d="M0 -46 46 0 0 46 -46 0Z" fill="#101330" stroke="url(#rim)" stroke-width="7" stroke-linejoin="round"/>
      <path d="M0 -38 38 0 0 38 -38 0Z" fill="${color}" fill-opacity=".16" stroke="${color}"/>
      <g fill="url(#gem)" stroke="white" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${icons[key]}</g>`);
  }
}
buildArt();

// 岩壁火舌與餘燼共享遊戲時鐘，限制在兩側，避免和攻擊火球混淆。
function lavaEdges(time){
  if(reducedMotion.matches) return;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){
    const side=i%2?1:-1;
    const x=240+side*222;
    const y=155+i*106;
    ctx.globalAlpha=.31+.08*Math.sin(time*5+i);
    draw('emberGlow',x,y,125,148);
    for(let j=0;j<5;j++){
      const phase=(time*.91+j*.21+i*.37)%1;
      const sway=Math.sin(time*4+i+j)*phase*12;
      ctx.globalAlpha=.73*Math.sin(phase*Math.PI);
      draw('fireTongue',x+side*(j*7-14)+sway,y-phase*46,22-11*phase,32+56*phase);
      ctx.fillStyle='#ffb749';
      ctx.fillRect(x+sway*2,y-42-phase*99,1.6,3);
    }
  }
  ctx.restore();
}

// 風痕與雨絲共用一次描邊，天氣只在遠景出現，不參與碰撞。
function weather(time,rain){
  if(reducedMotion.matches) return;
  const cfg=rules.weather;
  ctx.save();
  ctx.strokeStyle=rain?'#a9d9ff55':'#c7fff948';
  ctx.lineWidth=rain?1:1.5;
  ctx.beginPath();
  const count=rain?cfg.rain:cfg.gusts;
  for(let i=0;i<count;i++){
    if(rain){
      const travel=(time*(460+i%4*50)+i*139)%800;
      const x=(i*197+770-travel*.31)%520;
      ctx.moveTo(x,travel-25);
      ctx.lineTo(x-5,travel-9);
    }else{
      const x=(time*(310+i%3*72)+i*229)%740-230;
      const y=i*137%800+32*Math.sin(time*2+i);
      ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+53,y-37,x+108,y+12,x+190,y-52);
    }
  }
  ctx.stroke();
  const flash=time%cfg.flashPeriod;
  if(rain && flash<.32){
    ctx.globalAlpha=.75*(1-flash/.32);
    if(Math.floor(time/cfg.flashPeriod)%2){
      ctx.translate(480,0);
      ctx.scale(-1,1);
    }
    ctx.strokeStyle='#d8faff';
    ctx.shadowColor='#61bcff';
    ctx.shadowBlur=10;
    ctx.lineWidth=1.6;
    ctx.beginPath();
    ctx.moveTo(84,0);
    ctx.lineTo(48,67);
    ctx.lineTo(69,59);
    ctx.lineTo(24,140);
    ctx.moveTo(52,88);
    ctx.lineTo(88,116);
    ctx.lineTo(87,133);
    ctx.stroke();
  }
  ctx.restore();
}

const petals=[];
// 首次進入花谷時建立固定數量的花瓣，以遊戲時間控制飄移與翻面。
function blossomWind(time){
  if(reducedMotion.matches) return;
  while(petals.length<rules.weather.petals){
    petals.push({x:Math.random()*480,y:Math.random()*800,speed:36+Math.random()*46,
      phase:Math.random()*6.28,size:9+Math.random()*11});
  }
  ctx.save();
  ctx.globalAlpha=.56;
  for(const p of petals){
    const angle=p.phase+time*1.4;
    const x=(p.x+time*23+32*Math.sin(angle*.5)+540)%540-30;
    ctx.save();
    ctx.translate(x,(p.y+time*p.speed)%800-25);
    ctx.rotate(angle);
    draw('petal',0,0,p.size,p.size*(.2+.7*Math.abs(Math.sin(angle))));
    ctx.restore();
  }
  ctx.restore();
}

// 依關卡繪製遠景與專屬天氣。
function space(time,stage){
  ensureTheme(stages[stage]);
  ctx.fillStyle='#050b17';
  ctx.fillRect(0,0,480,750);
  draw(stages[stage].theme,240,375+20*Math.sin(time*.13),532,798);
  ctx.fillStyle=mode==='menu'?'#03091970':'#02061240';
  ctx.fillRect(0,0,480,750);
  const theme=stages[stage].theme;
  if(theme==='polar' || theme==='snowman' || theme==='fox') return snowfall(time);
  if(theme==='phoenix') return lavaEdges(time);
  if(theme==='cobra' || theme==='scorpion' || theme==='bloom'){
    islandWeather(theme,time);
    if(theme==='bloom') blossomWind(time);
    return;
  }
  if(stages[stage].theme==='dragon' || stages[stage].theme==='rex') return lavaEdges(time);
  if(stages[stage].theme==='storm') return weather(time,false);
  if(stages[stage].theme==='palace') return weather(time,true);
  if(stages[stage].theme==='hive') return blossomWind(time);
  ctx.globalAlpha=.45;
  for(let i=1;i<86;i++){
    ctx.fillStyle=i%3?'#ccedff':'#a48cff';
    const size=1+i%3*.45;
    ctx.fillRect(i*i*13.77%480,(i*137.4+time*size*25)%750,size,size);
  }
  ctx.globalAlpha=1;
}

// 以中心座標繪製快取素材。
function draw(key,x,y,w,h=w) {
  const img=sprites[key];
  if(img.naturalWidth) ctx.drawImage(img,x-w/2,y-h/2,w,h);
}

// 繪製生命及經驗進度。
function bar(x,y,w,ratio,color) {
  ctx.fillStyle='#263452';
  ctx.fillRect(x,y,w,6);
  ctx.fillStyle=color;
  ctx.fillRect(x,y,w*Math.max(0,Math.min(1,ratio)),6);
}

// 保留原圖比例繪製機體。
function model(key,x,y,width){
  const image=sprites[key];
  if(image.naturalWidth) draw(key,x,y,width,width*image.naturalHeight/image.naturalWidth);
}

// 機翼配件與機庫共用，推進器依機型配置。
function airframe(g,x,y){
  const w=g.ship.width;
  const flame=30+5*Math.sin(g.time*43);
  if(g.ship.weapon==='crescent'){
    draw('exhaust',x,y+34,13,flame);
  }else{
    const offset=g.ship.weapon==='dart'?7:11;
    for(const side of [-1,1]) draw('exhaust',x+offset*side,y+(offset===7?44:27),12,flame);
  }
  const size=g.gulpUntil?1+Math.min(.28,g.eaten*.012):1;
  if(g.ship.art && g.rank===5) draw('frostAura',x,y+19,w*1.3,62);
  model(g.id,x,y,w*size);
  if(g.ship.art) cuteFace(g,x,y,w*size);
  draw((g.ship.art??g.ship.weapon)+g.rank,x,y,w*size);
}

// 武器沿行進方向旋轉，升級時放大刃面。
function projectile(b,level){
  if(b.key==='sugarComet'){
    drawSugarComet(b);
    return;
  }
  ctx.save();
  ctx.translate(b.x,b.y);
  ctx.rotate(Math.atan2(b.dx,-b.dy));
  if(b.soul){
    draw('soulTrail',0,43,56,110);
    draw('soulHead',0,0,60);
    ctx.restore();
    return;
  }
  const scale=.84+.045*level;
  if(b.key==='candy' || b.key==='candyStar' || b.key==='magic' || b.key==='rainbow'){
    const size=23*scale;
    draw(b.key,0,0,size);
    ctx.restore();
    return;
  }
  const width=b.key==='dart'?16:b.key==='crescent'?33:25;
  draw(b.key,0,7,width*scale,(b.key==='dart'?72:48)*scale);
  ctx.restore();
}
// 所有補給共用遊戲時間，四角星芒同步伸縮，中心圖示保持清晰。
function drawPickup(item,time){
  const {period,size}=rules.pickup;
  const pulse=.5-.5*Math.cos(time*2*Math.PI/period);
  ctx.save();
  ctx.translate(item.x,item.y);
  ctx.shadowColor='#ffc021';
  ctx.shadowBlur=7+12*pulse;
  draw(item.key,0,0,size);
  ctx.fillStyle='#fffde0';
  const tip=size*.46;
  const length=9*(1+.6*pulse);
  for(let i=0;i<4;i++){
    ctx.beginPath();
    ctx.moveTo(tip+length,0);
    ctx.lineTo(tip,3);
    ctx.lineTo(tip-5,0);
    ctx.lineTo(tip,-3);
    ctx.fill();
    ctx.rotate(Math.PI/2);
  }
  ctx.restore();
}

// 光帶從機尾向上盤旋，尾端逐漸變細。
function ribbon(progress){
  ctx.save();
  ctx.shadowColor='#ff91ca';
  ctx.shadowBlur=10;
  ctx.lineCap='round';
  for(let i=0;i<=24;i++){
    const u=progress*1.25-i*.01;
    if(u<0 || u>1) continue;
    const angle=u*10;
    const x=39*Math.cos(angle);
    const y=32-72*u+8*Math.sin(angle);
    if(i>0){
      ctx.globalAlpha=(1-i/25)*Math.sin(Math.PI*u);
      ctx.strokeStyle='#fff6db';
      ctx.lineWidth=3-i*.1;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(39*Math.cos(angle+.1),y-.72+8*(Math.sin(angle+.1)-Math.sin(angle)));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 沿用娃娃換裝的交錯星光，每顆星旋轉、外飄後淡出。
function pickupStars(progress){
  const {colors,starCount}=rules.pickup;
  for(let i=0;i<starCount;i++){
    const u=(progress-(i*97%400)/1000)/.6;
    if(u<=0 || u>=1) continue;
    const angle=i*2.4;
    const radius=24+i*17%18+18*u;
    const opacity=Math.sin(Math.PI*u);
    const size=(4+i%5*1.6)*opacity;
    ctx.save();
    ctx.translate(Math.cos(angle)*radius,Math.sin(angle)*radius-13*u);
    ctx.rotate(u*1.5);
    ctx.globalAlpha=opacity;
    ctx.shadowBlur=12;
    ctx.shadowColor='#ffbe62';
    ctx.fillStyle=colors[i%colors.length];
    ctx.beginPath();
    ctx.moveTo(0,-size);
    for(let k=0;k<4;k++){
      ctx.quadraticCurveTo(0,0,size,0);
      ctx.rotate(Math.PI/2);
    }
    ctx.fill();
    ctx.restore();
  }
}

// 機體先亮起，光帶和星光在敵彈下方消散。
function drawFighter(g){

  if(!g.flash){
    airframe(g,g.x,g.y);
    return;
  }
  const progress=1-g.flash/rules.pickup.duration;
  ctx.save();
  ctx.translate(g.x,g.y);
  ctx.save();
  ctx.shadowColor='#ffe499';
  ctx.shadowBlur=22*(1-progress);
  ctx.filter='brightness('+(1+1.4*(1-progress)**2)+')';
  airframe(g,0,0);
  ctx.restore();
  ribbon(progress);
  pickupStars(progress);
  ctx.restore();
}
// 以透明球殼包住戰機，外緣光弧沿相反方向流動，最後一秒柔和明滅。
function drawShield(g){
  const fx=rules.shieldFx;
  const age=g.time-g.shieldStart;
  const opening=Math.min(1,age/fx.open);
  const radius=fx.radius*(1-.55*(1-opening)**3);
  ctx.save();
  ctx.translate(g.x,g.y);
  ctx.globalAlpha=g.safe<fx.warning?.65+.3*Math.cos(g.safe*13):1;
  draw('dome',0,0,radius*2.17);
  ctx.lineCap='round';
  ctx.shadowColor='#25dfff';
  ctx.shadowBlur=9;
  for(const side of [-1,1]){
    const angle=side*age*1.85+side;
    ctx.strokeStyle=side>0?'#bbffff':'#77baff';
    ctx.lineWidth=1.6;
    ctx.beginPath();
    ctx.arc(0,0,radius+side*2,angle,angle+1.15);
    ctx.stroke();
  }
  if(g.ripple>0){
    const fade=g.ripple/fx.ripple;
    const spread=.15+.85*(1-fade);
    ctx.globalAlpha=fade;
    ctx.strokeStyle='white';
    ctx.lineWidth=4*fade;
    ctx.beginPath();
    ctx.arc(0,0,radius+8*(1-fade),g.hitAngle-spread,g.hitAngle+spread);
    ctx.stroke();
  }
  ctx.restore();
}

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');

// 以遊戲時鐘決定閃電形狀，暫停時光弧保持原狀。
function caveStorm(g){
  if(reducedMotion.matches) return;
  const {lightningInterval,lightningDuration}=rules.cave;
  const arrival=g.time-g.bossArrival;
  const red=arrival>=0 && arrival<lightningDuration;
  const clock=g.time+1.4;
  const cycle=Math.floor(clock/lightningInterval);
  const phase=(red?arrival:clock%lightningInterval)/lightningDuration;
  if(phase>=1) return;
  ctx.save();
  if(cycle%2){
    ctx.translate(480,0);
    ctx.scale(-1,1);
  }
  const color=red?'#ff315e':'#73ccff';
  const top=70+Math.abs(Math.sin(cycle*13))*215;
  const light=ctx.createRadialGradient(0,top+100,5,0,top+100,245);
  light.addColorStop(0,color);
  light.addColorStop(1,color+'00');
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=.34*Math.sin(Math.PI*phase);
  ctx.fillStyle=light;
  ctx.fillRect(0,0,250,750);
  ctx.globalAlpha=Math.min(1,phase*12)*(1-phase);
  ctx.shadowBlur=14;
  ctx.shadowColor=color;
  ctx.strokeStyle=red?'#ffb4ba':'#ddfaff';
  ctx.lineWidth=1.45;
  ctx.beginPath();
  ctx.moveTo(0,top);
  for(let i=1;i<=Math.min(22,phase*115);i++){
    const x=5*i+17*Math.sin(i*9.7+cycle*5)+5*Math.sin(phase*12+i);
    const y=top+13*i;
    ctx.lineTo(x,y);
    if(i%5===0){
      const side=i%2?1:-1;
      ctx.lineTo(x+side*25,y+10);
      ctx.lineTo(x+side*17,y+19);
      ctx.lineTo(x+side*48,y+35);
      ctx.moveTo(x,y);
    }
  }
  ctx.stroke();
  ctx.restore();
}

// 洞穴火球和血滴沿飛行方向拉出尾焰。
function enemyShot(b){
  if(b.key==='feather' || b.key==='thorn' || b.key==='icicle' || b.key==='blade' || b.key==='drop' || b.key==='sting'){
    ctx.save();
    ctx.translate(b.x,b.y);
    ctx.rotate(Math.atan2(-b.dx,b.dy));
    draw(b.key,0,0,b.r*4,b.r*4);
    ctx.restore();
    return;
  }
  if(b.key==='tornado'){
    const tilt=reducedMotion.matches?0:Math.sin(b.age*17)*.22;
    ctx.save();
    ctx.translate(b.x,b.y);
    ctx.rotate(tilt);
    draw('tornado',0,0,48,55);
    ctx.restore();
    return;
  }
  if(b.key!=='flame' && b.key!=='blood'){
    draw(b.key,b.x,b.y,b.r*4);
    return;
  }
  ctx.save();
  ctx.translate(b.x,b.y);
  ctx.rotate(Math.atan2(-b.dx,b.dy));
  draw(b.key,0,-3,b.r*4,b.r*5);
  ctx.restore();
}

// 金色衝擊波由頭目中心向外擴散，兩翼的碎光依序散開。
function victoryBurst(finish,p){
  ctx.save();
  ctx.translate(finish.x,finish.y);
  ctx.globalCompositeOperation='lighter';
  const wave=Math.min(1,p*2);
  ctx.globalAlpha=(1-wave)**2;
  ctx.strokeStyle='#ffeaa8';
  ctx.lineWidth=5;
  ctx.beginPath();
  ctx.arc(0,0,12+420*wave,0,Math.PI*2);
  ctx.stroke();
  for(const side of [0,-1,1]){
    const t=(p-(side===0?0:side<0?.06:.11))*2.1;
    if(t<0 || t>=1) continue;
    ctx.save();
    ctx.translate(side*83,0);
    ctx.globalAlpha=1-t;
    const glow=ctx.createRadialGradient(0,0,0,0,0,110);
    glow.addColorStop(0,'#fffbe8');
    glow.addColorStop(.3,'#ffac49');
    glow.addColorStop(1,'#ff502000');
    ctx.fillStyle=glow;
    ctx.fillRect(-110,-110,220,220);
    for(let i=0;i<28;i++){
      ctx.rotate(2.4);
      const distance=(45+i*37%124)*(1-(1-t)**3);
      ctx.fillStyle=i%2?'#fff7cb':'#ff9933';
      ctx.fillRect(distance,0,2+18*(1-t),1+i%3);
    }
    ctx.restore();
  }
  ctx.restore();
}

// 過場只繪製最後一幀的物件，不再進行傷害與碰撞判定。
function drawVictory(g,p){
  ensureTheme(stages[g.stage]);
  ctx.save();
  if(reducedMotion.matches){
    ctx.globalAlpha=1-p;
    render(g);
    ctx.restore();
    return;
  }
  const fade=Math.max(0,1-p*3);
  ctx.globalAlpha=fade;
  model((g.finish.theme??stages[g.stage].theme)+'boss',g.finish.x,g.finish.y,288*(g.finish.scale??1));
  for(const enemy of g.enemies) model((enemy.theme??stages[g.stage].theme)+'drone',enemy.x,enemy.y,enemy.r*2.8);
  for(const b of g.bullets){
    const size=b.r*4*fade;
    if(size>0) draw(b.key,b.x+b.dx*p*.25,b.y+b.dy*p*.25,size);
  }
  for(const item of g.drops) drawPickup(item,g.time);
  drawWeapons(g);
  ctx.globalAlpha=1;
  victoryBurst(g.finish,p);
  const align=Math.min(1,p/.55);
  const launch=Math.max(0,(p-.55)/.4);
  const x=g.x+(240-g.x)*align*align*(3-2*align);
  const y=g.y+(540-g.y)*align*align*(3-2*align)-710*launch**2;
  const trail=40+launch*235;
  ctx.globalAlpha=Math.min(1,p*3);
  draw('exhaust',x,y+trail/2+14,25,trail);
  ctx.globalAlpha=1;
  airframe(g,x,y);
  ctx.restore();
}

// 足下投影與步伐讓恐龍貼近地面。蓄力時標出實際火線，減少動態時仍保留預警。
function drawDinosaur(g,e,key){
  const w=e.boss?262*e.scale:e.r*2.55;
  const stride=reducedMotion.matches || e.jet?0:Math.sin(e.age*(e.boss?7:14)+e.phase);
  ctx.save();
  ctx.fillStyle='#09041299';
  ctx.beginPath();
  ctx.ellipse(e.x,e.y+w*(e.boss?.31:.55),w*.48,w*.09,0,0,Math.PI*2);
  ctx.fill();
  model(key,e.x,e.y-3*Math.abs(stride),w);
  if(e.jet){
    const y=e.y+mouthOffset(g,e)*e.scale;
    const charging=e.jet===rules.rex.volley;
    const size=charging?28+66*(1-e.fire/rules.rex.charge):98;
    draw('emberGlow',e.x,y,size,size);
    if(charging){
      ctx.strokeStyle='#ffb453aa';
      ctx.lineWidth=2;
      ctx.setLineDash([9,9]);
      const sides=e.hp<e.max*.5?1:0;
      for(let i=-sides;i<=sides;i++){
        const angle=e.aim+i*.42;
        ctx.beginPath();
        ctx.moveTo(e.x,y);
        ctx.lineTo(e.x+950*Math.sin(angle),y+950*Math.cos(angle));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// 顯示戰場物件和即時狀態。
function render(g) {
  ensureTheme(stages[g.stage]);
  const cave=stages[g.stage].theme==='cave';
  if(cave) caveStorm(g);
  for(const e of g.enemies){
    if(e.elite || e.transformed){
      ctx.save();
      ctx.strokeStyle=ctx.shadowColor=g.diff.color;
      ctx.shadowBlur=15;
      ctx.lineWidth=3;
      ctx.beginPath();
      ctx.ellipse(e.x,e.y,e.r*1.45,e.r*1.35,0,0,Math.PI*2);
      ctx.stroke();
      ctx.restore();
    }
    const theme=e.theme??stages[g.stage].theme;
    const key=theme+(e.boss?"boss":"drone");
    if(islandShots[theme]){
      islandModel(g,e,key);
    }else if(theme==='penguin' || theme==='wolf' || theme==='bear'){
      polarModel(g,e,key);
    }else if(theme==='rex'){
      drawDinosaur(g,e,key);
    }else if(theme==='hive'){
      const width=e.boss?288*e.scale:e.r*3.5;
      const beat=reducedMotion.matches?0:Math.sin(e.age*(e.boss?15:26));
      draw(key,e.x,e.y,width*(1+.05*beat),width*.53);
    }else if(theme==='storm' || theme==='palace'){
      const width=e.boss?288*e.scale:e.r*3.6;
      const beat=reducedMotion.matches?0:Math.sin(e.age*(e.boss?3:9));
      draw(key,e.x,e.y,width*(1+beat*.05),width*.5);
    }else if(theme==='dragon'){
      const width=e.boss?288*e.scale:e.r*3.9;
      const beat=reducedMotion.matches?0:Math.sin(e.age*(e.boss?4:10));
      draw(key,e.x,e.y,width*(1+.045*beat),width*(e.boss?.48:.43));
      if(e.breath){
        const charge=e.breath===rules.dragon.breathCount?1-e.fire/rules.dragon.charge:1;
        const size=18+charge*43;
        draw('emberGlow',e.x,e.y+mouthOffset(g,e)*e.scale,size,size);
      }
    }else if(theme==='cave'){
      const beat=Math.sin(e.age*(e.boss?4:12));
      const width=e.boss?288*e.scale:e.r*3.7;
      ctx.save();
      if(e.drainUntil>g.time){
        ctx.shadowColor='#ff1245';
        ctx.shadowBlur=26;
      }
      draw(key,e.x,e.y,width*(1+.055*beat),width*(e.boss?.50:.38));
      ctx.restore();
    }else{
      model(key,e.x,e.y,e.boss?288*e.scale:e.r*2.8);
    }
    if(e.boss) bossBar(e);
  }
  drawWeapons(g);
  for(const item of g.drops) drawPickup(item,g.time);
  for(const p of g.sparks){
    ctx.fillStyle=p.color;
    ctx.fillRect(p.x,p.y,p.life*10,p.life*10);
  }
  ctx.save();
  if(g.safe>0 && g.shieldStart===null) ctx.globalAlpha=.7+.25*Math.cos(g.time*24);
  drawFighter(g);
  ctx.restore();
  if(g.shieldStart!==null) drawShield(g);
  ctx.globalAlpha=.34;
  for(const b of g.bullets) draw(b.key,b.x-b.dx*.065,b.y-b.dy*.065,b.r*3);
  ctx.globalAlpha=1;
  for(const b of g.bullets) enemyShot(b);
  ctx.fillStyle='white';
  ctx.font='bold 15px system-ui';
  ctx.fillText(`HP ${g.hp}/${g.max}     LV ${g.level}      ${g.stage+1} · ${stages[g.stage].names[profile.lang]} · ${t('modes')[g.tier]}`,20,70);
  bar(20,78,210,g.hp/g.max,'#41ffbc');
  bar(240,78,220,g.level===rules.maxLevel?1:g.kills%rules.killsPerLevel/rules.killsPerLevel,'#50dfff');
  if(g.fast>0) ctx.fillText(t('fast')+' '+Math.ceil(g.fast),20,110);
  ctx.fillRect(g.x-3,g.y-3,6,6);
  if(g.waitUntil) incomingWarning(g);
}





// 戰鬥和勝利淡出共用技能與武器圖層。
function drawWeapons(g){
  if(g.ship.art) companionEffects(g);
  if(g.id==='swift' && g.rank===5 && g.overdrive>0){
    ctx.save();
    ctx.shadowColor=g.ship.color;
    ctx.shadowBlur=20;
    for(const offset of [-27,27]){
      ctx.fillStyle=g.ship.color;
      ctx.fillRect(g.x+offset-5,0,10,g.y);
      ctx.fillStyle='white';
      ctx.fillRect(g.x+offset-2,0,4,g.y);
    }
    ctx.restore();
  }
  for(const b of g.lasers) projectile(b,g.level);
}
