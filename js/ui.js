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
  restoreProgress(data);
  // 首次導入時只預設初代十關及三架戰機已讀，後續追加內容一律依 ID 判斷。
  data.seenStages??=[...legacyRoute,'rex','polar'];
  data.seenShips??=['swift','titan','prism'];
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
let remainingStages=null;
let shopOpen=false;
let preview=null;

// 各難度共用已讀紀錄，換頁和自動預選都不清除提示。
function markSeen(list,id){
  if(list.includes(id)) return;
  list.push(id);
  save();
}

// 查詢戰機是否仍需提示。
function newShip(id){
  return !profile.seenShips.includes(id);
}

// 保留按鈕原有文字與關卡編號，讓角標不占用排版空間。
function newBadge(button){
  const badge=document.createElement('span');
  badge.className='newBadge';
  badge.setAttribute('aria-hidden','true');
  button.append(badge);
  const label=button.getAttribute('aria-label')??button.textContent.trim();
  button.setAttribute('aria-label',label+' · New!');
}

// 以戰機識別碼決定機庫分頁，商店共用相同選擇。
function showSquads(){
  const id=preview??profile.id;
  const tabs=el('squads');
  tabs.setAttribute('aria-label',t('choose'));
  tabs.replaceChildren();
  for(const [index,ids] of hangars.entries()){
    const tab=document.createElement('button');
    const selected=ids.includes(id);
    tab.textContent=t('squads')[index];
    tab.classList.toggle('selected',selected);
    tab.classList.toggle('hasNew',ids.some(newShip));
    tab.setAttribute('aria-pressed',String(selected));
    // 未解鎖的分頁先預覽，不會扣款或覆寫已選機體。
    tab.onclick=function(){
      if(selected) return;
      preview=ids[0];
      for(const candidate of ids){
        if(!profile.ranks[candidate]) continue;
        profile.id=candidate;
        preview=null;
        save();
        break;
      }
      menu();
    };
    tabs.append(tab);
    if(selected) for(const candidate of ids) el('ships').append(shipCard(candidate));
  }
}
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
  const hp=shipStats(id,n).hp;
  button.classList.toggle('selected',(preview??profile.id)===id);
  button.classList.toggle('cute',!!ship.art);
  button.style.setProperty('--tint',ship.color+'88');
  button.innerHTML=`<span class="model"><img draggable="false" src="${sprites[id].src}"><img draggable="false" src="${sprites[(ship.art??ship.weapon)+Math.max(1,n)].src}"></span>${t(id)}
    <b>${n?'★'.repeat(n)+'☆'.repeat(5-n):t('locked')}</b>
    <small>HP ${hp} · ${t(ship.skill)}<br>${t(id+'Info')}</small>`;
  if(newShip(id)) newBadge(button);
  // 切換選用戰機並同步儲存。
  button.onclick=function(){
    preview=null;
    if(!profile.ranks[id]){
      markSeen(profile.seenShips,id);
      shopOpen=true;
      preview=id;
      menu();
      return;
    }
    profile.id=id;
    if(newShip(id)) profile.seenShips.push(id);
    save();
    menu();
  };
  return button;
}

// 未解鎖關卡可預覽背景，出擊時仍須驗證進度。
function stageButton(i){
  const button=document.createElement('button');
  button.textContent=String(i+1).padStart(2,'0');
  button.classList.toggle('cleared',campaign().cleared.includes(stages[i].id));
  button.classList.toggle('locked',i>=profile.open);
  button.title=stages[i].names[profile.lang]+(i>=profile.open?' · '+t('locked'):'');
  button.setAttribute('aria-label',button.textContent+' '+button.title);
  button.classList.toggle('selected',stage===i);
  if(!profile.seenStages.includes(stages[i].id)) newBadge(button);
  // 切換關卡背景及關名。
  button.onclick=function(){
    stage=i;
    markSeen(profile.seenStages,stages[i].id);
    menu();
  };
  return button;
}

// 以選取關卡計算頁碼，跨頁返回時優先定位到已解鎖關卡。
function showRoutes(){
  const size=rules.stagesPerPage;
  const page=Math.floor(stage/size);
  const pages=Math.ceil(stages.length/size);
  const start=page*size;
  el('stage').textContent=t('stage')+'　'+stages[stage].names[profile.lang]+'　·　'+(page+1)+' / '+pages;
  el('levels').replaceChildren();
  for(let i=start;i<Math.min(start+size,stages.length);i++) el('levels').append(stageButton(i));
  // 箭頭指向該方向的所有未讀頁面，即使中間一頁已經看完也能找到。
  let before=false;
  let after=false;
  for(const [i,item] of stages.entries()){
    if(profile.seenStages.includes(item.id)) continue;
    if(i<start) before=true;
    if(i>=start+size) after=true;
  }
  el('prevPage').classList.toggle('hasNew',before);
  el('nextPage').classList.toggle('hasNew',after);
  el('prevPage').disabled=page===0;
  el('nextPage').disabled=page+1===pages;
  for(const id of ['prevPage','nextPage']) el(id).setAttribute('aria-label',t(id));
}

// 跳至相鄰頁面並預覽該頁可玩的最新地圖。
function turnPage(direction){
  const size=rules.stagesPerPage;
  const start=(Math.floor(stage/size)+direction)*size;
  if(start<0 || start>=stages.length) return;
  stage=Math.max(start,Math.min(profile.open-1,start+size-1,stages.length-1));
  menu();
}

// 往前瀏覽地圖。
el('prevPage').onclick=function(){ turnPage(-1); };
// 往後瀏覽地圖。
el('nextPage').onclick=function(){ turnPage(1); };

// 主動刷新時保留其他網址參數和存檔，取代當前歷史項目。
el('refresh').onclick=function(){
  if(mode==='play' || mode==='pause'){
    if(!window.confirm(t('refreshConfirm'))) return;
    settle();
  }
  stopFrames();
  gunSound.stop();
  if(location.protocol==='file:'){
    location.reload();
    return;
  }
  const url=new URL(location.href);
  url.searchParams.set('refresh',Date.now().toString());
  location.replace(url.href);
};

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
  el('panel').hidden=el('ceremony').hidden=true;
  remainingStages=null;
  el('refresh').title=t('refresh');
  el('refresh').setAttribute('aria-label',t('refresh'));
  updateSound();
  updatePageLock();
  mode='menu';
  wake();
  document.documentElement.lang=profile.lang?'en':'zh-Hant';
  document.title=t('title');
  el('menu').hidden=false;
  el('controls').hidden=el('dialog').hidden=el('pause').hidden=true;
  el('shop').hidden=el('language').hidden=false;
  el('shop').textContent=t(shopOpen?'back':'shop');
  el('shop').classList.toggle('hasNew',!shopOpen && Object.keys(fleet).some(newShip));
  el('language').textContent=profile.lang?'中文':'EN';
  el('title').textContent=t(shopOpen?'shop':'title');
  el('ships').replaceChildren();
  showSquads();
  el('routes').hidden=shopOpen;
  showRoutes();
  showCampaign();
  const rank=profile.ranks[preview??profile.id];
  const cost=rules.prices[rank];
  const action=el('action');
  action.disabled=shopOpen?(!cost || cost>profile.coins):stage>=profile.open;
  action.textContent=stage>=profile.open?t('clearFirst').replace('{n}',stage):'▶　'+t('launch');
  if(preview && !shopOpen){
    action.disabled=false;
    action.textContent=t('shop')+' · '+t(preview);
  }
  if(shopOpen){
    action.textContent=cost?t(rank?'upgrade':'unlock')+'　':t('max');
    if(cost) action.append(coinLabel(cost));
    if(cost>profile.coins) action.append('　('+t('short')+' '+(cost-profile.coins)+')');
  }
  el('guide').textContent=shopOpen?previewStats(preview??profile.id,rank):t('guide');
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
  if(newShip(profile.id)) profile.seenShips.push(profile.id);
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
  if(!profile.ranks[profile.id] || preview || stage>=profile.open) return;
  if(!resume){
    game=createGame(profile.id,profile.ranks[profile.id],stage,profile.tier);
    markSeen(profile.seenStages,stages[stage].id);
  }
  mode='play';
  wake();
  gunSound.prepare(game.ship.weapon);
  resetInput();
  for(const key of ['menu','language','shop','dialog','panel','ceremony']) el(key).hidden=true;
  el('pause').hidden=el('controls').hidden=false;
  bank();
}

// 每局只結算一次，失敗或返回機庫也保留擊殺獎勵。
function settle(){
  if(game.settled) return;
  game.settled=true;
  profile.coins+=game.earned;
  if(game.won) recordClear(game);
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
  stopFrames();
  gunSound.stop();
  resetInput();
  if(state!=='pause' && !afterVictory) settle();
  el('controls').hidden=el('pause').hidden=true;
  if(state==='win' && game.award!==undefined){
    startAward(game.award,false,game.earned);
    return;
  }
  el('dialog').hidden=false;
  document.querySelector('h2').textContent=t(state);
  document.querySelector('p').replaceChildren(stages[stage].names[profile.lang]+'　',coinLabel('+'+game.earned));
  const finalStage=stage===stages.length-1;
  game.missing=game.won && finalStage?missingStage(campaign()):-1;
  el('randomStage').hidden=game.missing>=0 || state!=='win' || stages.length<2 || (!finalStage && !remainingStages);
  el('randomStage').textContent='⚄　'+t('randomStage');
  const next=game.won && !finalStage && !remainingStages;
  el('again').textContent=game.missing>=0?t('missing').replace('{n}',game.missing+1):t(state==='pause'?'resume':next?'next':'retry');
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
  shopOpen=!shopOpen;
  menu();
};
// 依目前畫面執行升級或出擊。
el('action').onclick=function(){
  if(shopOpen) upgrade();
  else if(preview){
    shopOpen=true;
    menu();
  }else play();
};
// 點擊技能時不干擾移動指標。
el('skill').onpointerdown=function(){
  if(mode==='play') activate(game);
};
// 暫停戰鬥。
el('pause').onclick=function(){ dialog('pause'); };
// 最終關過關後將其他地圖逐一抽完，再開始下一輪，避免連續重複。
el('randomStage').onclick=function(){
  if(mode!=='win' || el('randomStage').hidden) return;
  randomMission();
};

// 由戰鬥結算或授勳畫面進入同一套不重複抽關流程。
function randomMission(){
  if(!remainingStages?.length){
    remainingStages=[];
    for(let i=0;i<Math.min(profile.open,stages.length);i++){
      if(i!==stage) remainingStages.push(i);
    }
  }
  if(!remainingStages.length) return;
  const index=Math.floor(Math.random()*remainingStages.length);
  stage=remainingStages.splice(index,1)[0];
  play();
}

// 繼續遊戲、前往下一關或重玩。隨機模式重玩保留目前地圖。
el('again').onclick=function(){
  if(game.missing>=0) stage=game.missing;
  else if(game.won && !remainingStages && stage<stages.length-1) stage++;
  play(mode==='pause');
};
// 離場時保留尚未結算的獎勵。
el('home').onclick=function(){
  if(mode==='pause') settle();
  menu();
};
// 處理方向、技能及暫停快捷鍵。
window.onkeydown=function(event){
  if(mode!=='play' && mode!=='pause') return;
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
let last=0;
let lastInput=0;
let frameId=0;
let waitId=0;
let active=document.hasFocus() && !document.hidden;

// 取消唯一的畫格或降頻等待，重新喚醒時不補跑過期時間。
function stopFrames(){
  cancelAnimationFrame(frameId);
  clearTimeout(waitId);
  frameId=waitId=last=0;
}

// 只有前景動態畫面才排入下一幀。
function queueFrame(){
  waitId=0;
  if(active && !frameId && (mode==='menu'||mode==='play'||mode==='victory'||mode==='award')){
    frameId=requestAnimationFrame(frame);
  }
}

// 重設閒置起點，連續輸入不會建立多個繪圖迴圈。
function wake(){
  lastInput=performance.now();
  if(waitId) clearTimeout(waitId);
  queueFrame();
}

// 背景停繪並保留戰鬥，過關演出則停在原本進度。
function sleepPage(){
  active=false;
  stopFrames();
  if(mode==='play') dialog('pause');
  else gunSound.stop();
}

// 回到前景才恢復機庫或過場，戰鬥仍需手動繼續。
function checkFocus(){
  if(document.hidden || !document.hasFocus()){
    sleepPage();
    return;
  }
  active=true;
  wake();
}

window.addEventListener('blur',sleepPage);
window.addEventListener('pagehide',sleepPage);
window.addEventListener('focus',checkFocus);
window.addEventListener('pageshow',checkFocus);
document.addEventListener('visibilitychange',checkFocus);
document.addEventListener('freeze',sleepPage);
document.addEventListener('resume',checkFocus);
for(const type of ['pointerdown','pointermove','keydown','wheel']){
  window.addEventListener(type,wake,{passive:true});
}

// 限制單步時間，避免低畫格時子彈穿過碰撞區。
function frame(now){
  frameId=0;
  if(!active) return;
  const power=rules.power;
  if(mode==='play' && (pointer || keys.size)) lastInput=now;
  const idle=(now-lastInput)/1000;
  if(idle>=power.sleepAfter && mode!=='victory'){
    if(mode==='play') dialog('pause');
    last=0;
    return;
  }
  let dt=last?Math.min(.08,(now-last)/1000):0;
  last=now;
  if(mode==='award'){
    advanceAward(dt);
    queueFrame();
    return;
  }
  if(mode==='play'){
    const x=stickX+keys.has('ArrowRight')-keys.has('ArrowLeft');
    const y=stickY+keys.has('ArrowDown')-keys.has('ArrowUp');
    const length=Math.max(1,Math.hypot(x,y));
    // 長距離滑動拆成小步，沿途仍檢查敵彈與補給。
    const before=game.volleys;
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
    if(game.cues.size){
      if(mode!=='lose') for(const key of game.cues) gunSound.fire(key);
      game.cues.clear();
    }
    dragX=dragY=0;
    bank();
    const caption=game.cool?Math.ceil(game.cool)+'s':t(game.ship.skill);
    if(el('skill').textContent!==caption) el('skill').textContent=caption;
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
  if(mode==='menu'){
    const fps=idle>=power.slowAfter?power.idleFps:power.menuFps;
    waitId=setTimeout(queueFrame,1000/fps);
  }else queueFrame();
}



