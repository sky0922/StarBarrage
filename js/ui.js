const saveKey='starBarrage.v1';

// 依識別碼取得介面元素。
function el(id){
  return document.getElementById(id);
}

// 讀取舊進度並補上新機體的初始星級。
function loadProfile(){
  const data={lang:0,coins:0,open:1,id:Object.keys(fleet)[0],ranks:{}};
  try{
    Object.assign(data,JSON.parse(localStorage.getItem(saveKey)));
  }catch{
    el('warning').textContent=words.warning[0];
  }
  data.open=Math.max(3,data.open);
  if(!fleet[data.id]) data.id=Object.keys(fleet)[0];
  // 舊版免費機體只有升過星才視為已購買。
  for(const id in fleet){
    const rank=data.ranks[id]??0;
    data.ranks[id]=id==='swift'?Math.max(1,rank):rank;
    if(!data.shopVersion && id!=='swift' && rank===1) data.ranks[id]=0;
  }
  data.shopVersion=2;
  if(!data.ranks[data.id]) data.id='swift';
  return data;
}

const profile=loadProfile();
let stage=0;
let shopOpen=false;
let preview=null;
let game=null;
let mode='menu';
let pointer=null;
let dragX=0;
let dragY=0;
let stickX=0;
let stickY=0;
const keys=new Set();

// 依目前語言取得文案。
function t(key){
  return words[key][profile.lang];
}

// 將機庫與進度寫入此瀏覽器。
function save(){
  try{
    localStorage.setItem(saveKey,JSON.stringify(profile));
  }catch{
    el('warning').textContent=t('warning');
  }
}

// 更新金幣數量，戰鬥期間含尚未結算的金額。
function bank(){
  const pending=mode==='play'||mode==='pause'?game.earned:0;
  const amount=String(profile.coins+pending);
  if(el('bank').textContent!==amount) el('bank').textContent=amount;
}

// 在商店與結算文字中插入星形金幣和數量。
function coinLabel(amount){
  const label=document.createElement('span');
  label.className='coin';
  label.textContent=amount;
  return label;
}

// 產生機體選擇按鈕。
function shipCard(id){
  const button=document.createElement('button');
  const n=profile.ranks[id];
  const ship=fleet[id];
  const hp=ship.hp+rules.hpPerStar*Math.max(0,n-1);
  button.classList.toggle('selected',(preview??profile.id)===id);
  button.style.setProperty('--tint',ship.color+'88');
  button.innerHTML=`<span class="model"><img draggable="false" src="${sprites[id].src}"><img draggable="false" src="${sprites[ship.weapon+Math.max(1,n)].src}"></span>${t(id)}
    <b>${n?'★'.repeat(n)+'☆'.repeat(5-n):t('locked')}</b>
    <small>HP ${hp} · ${t(ship.skill)}<br>${t(id+'Info')}</small>`;
  // 切換選用戰機並同步儲存。
  button.onclick=function(){
    preview=null;
    if(!profile.ranks[id]){
      shopOpen=true;
      preview=id;
      menu();
      return;
    }
    profile.id=id;
    save();
    menu();
  };
  return button;
}

// 建立關卡按鈕，未解鎖的關卡暫時停用。
function stageButton(i){
  const button=document.createElement('button');
  button.textContent=String(i+1).padStart(2,'0');
  button.disabled=i>=profile.open;
  button.classList.toggle('selected',stage===i);
  // 切換關卡背景及關名。
  button.onclick=function(){
    stage=i;
    menu();
  };
  return button;
}

// 音效偏好獨立於頁面鎖定，重新開啟遊戲仍保留。
function updateSound(){
  const button=el('sound');
  button.textContent=profile.muted?'🔇':'🔊';
  button.setAttribute('aria-pressed',String(!profile.muted));
  button.setAttribute('aria-label',t('sound'));
  button.title=t('sound');
}

// 切換射擊音效並記住選擇。
el('sound').onclick=function(){
  profile.muted=!profile.muted;
  if(profile.muted) gunSound.stop();
  else if(mode==='play') gunSound.prepare(game.ship.weapon);
  updateSound();
  save();
};

// 換關與切換語言時保留本頁選擇，重新載入後預設鎖定。
function updatePageLock(){
  const locked=document.documentElement.classList.contains('pageLocked');
  const button=el('pageLock');
  button.textContent=locked?'🔒':'🔓';
  button.setAttribute('aria-pressed',String(locked));
  button.setAttribute('aria-label',t('pageLock'));
  button.title=t(locked?'pageUnlock':'pageLock');
}

// 固定外層視窗，保留戰場多指操作。
el('pageLock').onclick=function togglePageLock(){
  if(document.documentElement.classList.toggle('pageLocked')) window.scrollTo(0,0);
  updatePageLock();
};

// 重繪機庫或商店。
function menu(){
  updateSound();
  updatePageLock();
  mode='menu';
  document.documentElement.lang=profile.lang?'en':'zh-Hant';
  document.title=t('title');
  el('menu').hidden=false;
  el('controls').hidden=el('dialog').hidden=el('pause').hidden=true;
  el('shop').hidden=el('language').hidden=false;
  el('shop').textContent=t(shopOpen?'back':'shop');
  el('language').textContent=profile.lang?'中文':'EN';
  el('title').textContent=t(shopOpen?'shop':'title');
  el('choose').textContent=t('choose');
  el('ships').replaceChildren();
  for(const id in fleet) el('ships').append(shipCard(id));
  el('routes').hidden=shopOpen;
  el('stage').textContent=t('stage')+'　/　'+t('names')[stage];
  el('levels').replaceChildren();
  for(let i=0;i<stages.length;i++) el('levels').append(stageButton(i));
  const rank=profile.ranks[preview??profile.id];
  const cost=rules.prices[rank];
  const action=el('action');
  action.disabled=shopOpen && (!cost || cost>profile.coins);
  action.textContent='▶　'+t('launch');
  if(shopOpen){
    action.textContent=cost?t(rank?'upgrade':'unlock')+'　':t('max');
    if(cost) action.append(coinLabel(cost));
    if(cost>profile.coins) action.append('　('+t('short')+' '+(cost-profile.coins)+')');
  }
  el('guide').textContent=t(shopOpen?'bonus':'guide');
  el('items').replaceChildren();
  for(const [key,{color}] of Object.entries(rules.items)){
    const label=document.createElement('span');
    label.style.color=color;
    const icon=sprites[key].cloneNode();
    icon.alt='';
    label.append(icon,t(key));
    el('items').append(label);
  }
  bank();
}

// 檢查餘額後才扣款及升星。
function upgrade(){
  const rank=profile.ranks[preview??profile.id];
  const cost=rules.prices[rank];
  if(!cost || profile.coins<cost) return;
  profile.coins-=cost;
  profile.id=preview??profile.id;
  preview=null;
  profile.ranks[profile.id]++;
  save();
  menu();
}

// 清除搖桿與鍵盤輸入。
function resetInput(){
  pointer=null;
  dragX=dragY=0;
  stickX=stickY=0;
  keys.clear();
  document.querySelector('i').style.transform='';
}

// 開始新一局或繼續暫停中的任務。
function play(resume=false){
  if(!profile.ranks[profile.id] || preview) return;
  if(!resume) game=createGame(profile.id,profile.ranks[profile.id],stage);
  mode='play';
  gunSound.prepare(game.ship.weapon);
  resetInput();
  for(const key of ['menu','language','shop','dialog']) el(key).hidden=true;
  el('pause').hidden=el('controls').hidden=false;
  bank();
}

// 每局只結算一次，失敗或返回機庫也保留擊殺獎勵。
function settle(){
  profile.coins+=game.earned;
  if(game.won) profile.open=Math.max(profile.open,Math.min(stage+2,stages.length));
  save();
}

// 擊破當下即入帳，避免離開動畫時遺失金幣或重複領獎。
function beginVictory(){
  mode='victory';
  resetInput();
  gunSound.stop();
  settle();
  bank();
  el('controls').hidden=el('pause').hidden=true;
}

// 顯示暫停或結算視窗，過場期間忽略失焦暫停。
function dialog(state){
  const afterVictory=mode==='victory' && state==='win';
  if(mode!=='play' && !afterVictory) return;
  mode=state;
  gunSound.stop();
  resetInput();
  if(state!=='pause' && !afterVictory) settle();
  el('controls').hidden=el('pause').hidden=true;
  el('dialog').hidden=false;
  document.querySelector('h2').textContent=t(state);
  document.querySelector('p').replaceChildren(t('names')[stage]+'　',coinLabel('+'+game.earned));
  el('again').textContent=t(state==='pause'?'resume':game.won && stage<stages.length-1?'next':'retry');
  el('home').textContent=t('back');
  bank();
}

// 以起點決定控制方式，滑過搖桿邊界時不切換。
function startMove(event){
  const pad=el('pad').getBoundingClientRect();
  const x=event.clientX;
  const y=event.clientY;
  const joystick=Math.hypot(x-pad.left-pad.width/2,y-pad.top-pad.height/2)<=pad.width/2;
  pointer={id:event.pointerId,x,y,joystick};
}

// 搖桿保持方向，戰場拖曳只累計手指實際移動的距離。
function move(event){
  if(pointer?.id!==event.pointerId) return;
  const radius=canvas.clientWidth*.075;
  const x=event.clientX-pointer.x;
  const y=event.clientY-pointer.y;
  if(!pointer.joystick){
    const scale=480/canvas.getBoundingClientRect().width*rules.dragScale;
    dragX+=x*scale;
    dragY+=y*scale;
    pointer.x=event.clientX;
    pointer.y=event.clientY;
    return;
  }
  const length=Math.max(radius,Math.hypot(x,y));
  stickX=x/length;
  stickY=y/length;
  document.querySelector('i').style.transform=`translate(${stickX*radius}px,${stickY*radius}px)`;
}

// 第一指控制方向，保留第二指施放技能。
canvas.onpointerdown=function(event){
  if(mode!=='play'||pointer) return;
  canvas.setPointerCapture(event.pointerId);
  startMove(event);
};
canvas.onpointermove=move;

// 放手時回中，保留尚未繪製的最後一段滑動。
canvas.onlostpointercapture=function(event){
  if(pointer?.id!==event.pointerId) return;
  pointer=null;
  stickX=stickY=0;
  document.querySelector('i').style.transform='';
};

// 避免長按搖桿開啟選單。
canvas.oncontextmenu=function(event){ event.preventDefault(); };

// 切換語系並保留設定。
el('language').onclick=function(){
  profile.lang=1-profile.lang;
  save();
  menu();
};
// 在商店與機庫之間切換。
el('shop').onclick=function(){
  preview=null;
  shopOpen=!shopOpen;
  menu();
};
// 依目前畫面執行升級或出擊。
el('action').onclick=function(){
  if(shopOpen) upgrade();
  else play();
};
// 點擊技能時不干擾移動指標。
el('skill').onpointerdown=function(){
  if(mode==='play') activate(game);
};
// 暫停戰鬥。
el('pause').onclick=function(){ dialog('pause'); };
// 繼續遊戲、前往下一關或重玩。
el('again').onclick=function(){
  if(game.won && stage<stages.length-1) stage++;
  play(mode==='pause');
};
// 離場時保留尚未結算的獎勵。
el('home').onclick=function(){
  if(mode==='pause') settle();
  menu();
};
// 處理方向、技能及暫停快捷鍵。
window.onkeydown=function(event){
  if(mode==='menu') return;
  const code=event.code;
  if(code==='Space'||code.startsWith('Arrow')) event.preventDefault();
  if(event.repeat) return;
  if(code==='Escape'){
    if(mode==='play') dialog('pause');
    else if(mode==='pause') play(true);
  }else if(mode==='play'){
    if(code==='Space') activate(game);
    keys.add(code);
  }
};
// 放開方向鍵就停止該方向。
window.onkeyup=function(event){ keys.delete(event.code); };
// 離開視窗時自動暫停。
window.onblur=function(){ dialog('pause'); };

let last=0;
// 限制單步時間，避免低畫格時子彈穿過碰撞區。
function frame(now){
  let dt=Math.min(.08,(now-last)/1000);
  last=now;
  if(mode==='play'){
    const x=stickX+keys.has('ArrowRight')-keys.has('ArrowLeft');
    const y=stickY+keys.has('ArrowDown')-keys.has('ArrowUp');
    const length=Math.max(1,Math.hypot(x,y));
    // 長距離滑動拆成小步，沿途仍檢查敵彈與補給。
    const before=game.volleys;
    const pickups=game.pickups;
    const steps=Math.max(1,Math.ceil(dt*60),Math.ceil(Math.hypot(dragX,dragY)/5));
    for(let i=0;i<steps;i++){
      step(game,dt/steps,x/length,y/length,dragX/steps,dragY/steps);
      if(game.won || !game.hp){
        if(game.won) beginVictory();
        else dialog('lose');
        break;
      }
    }
    if(mode==='play' && game.volleys!==before) gunSound.fire(game.ship.weapon);
    if(game.pickups!==pickups && mode!=='lose') gunSound.fire('pickup');
    dragX=dragY=0;
    bank();
    el('skill').textContent=game.cool?Math.ceil(game.cool)+'s':t(game.ship.skill);
  }
  space(mode==='menu'?now/1000:game.time,stage);
  if(mode==='victory'){
    game.finish.elapsed+=dt;
    const duration=reducedMotion.matches?.3:rules.victorySeconds;
    const progress=Math.min(1,game.finish.elapsed/duration);
    drawVictory(game,progress);
    if(progress===1) dialog('win');
  }else if(mode!=='menu' && mode!=='win'){
    render(game);
  }
  requestAnimationFrame(frame);
}
menu();
requestAnimationFrame(frame);



