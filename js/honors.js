let award=null;
const goldImage=new Image();
goldImage.src=gameAsset('gold.svg');

// 比較目前與下一星的實戰數值，滿星時只列現值。
function previewStats(id,rank){
  const next=Math.min(5,rank+1);
  const lines=[];
  for(let n=Math.max(rank,1);n<=next;n++){
    const s=shipStats(id,n);
    lines.push('★'+n+'  HP '+s.hp+' · '+t('damage')+' '+Number(s.damage.toFixed(1))+
      ' · '+t('rate')+' '+(1/s.delay).toFixed(1)+' · '+t('cooldown')+' '+Number(s.cooldown.toFixed(2))+'s');
    lines.push('Level '+s.level+' · '+t('reach')+' ×'+growth[n-1].reach+' · '+t(id+'Stars')[n-1]);
  }
  return lines.join('\n');
}

// 顯示模式、進度與待領提示。
function showCampaign(){
  el('campaign').hidden=shopOpen;
  const d=difficulties[profile.tier];
  el('difficulty').style.color=d.color;
  el('difficulty').textContent=t('modes')[profile.tier]+'  '+campaign().cleared.length+'/'+stages.length+'  ▾';
  el('hall').textContent='♛  '+t('hall');
  el('hall').classList.toggle('pending',difficulties.some(pendingAward));
  const legendary=campaign(difficulties.length-1).completed;
  const brand=document.querySelector('.brand');
  brand.classList.toggle('legend',legendary);
  brand.textContent=legendary?'♛　'+t('legend')+'　♛':'✦　 S T A R　 B A R R A G E　 ✦';
}

// 找出待補領的通關紀錄。
function pendingAward(d){
  const entry=profile.campaigns[d.id];
  return entry.completed && !entry.claimed;
}

// 共用一張六格向量圖，背景位置對應各難度的獎盃輪廓。
function cup(i,dim=false){
  const icon=document.createElement('span');
  icon.className=dim?'cup dim':'cup';
  icon.style.setProperty('--cup-x',i*20+'%');
  icon.setAttribute('role','img');
  icon.setAttribute('aria-label',t('cups')[i]);
  icon.style.setProperty('--color',difficulties[i].color);
  return icon;
}

// 切換難度後優先定位第一個未完成關卡。
function chooseMode(i){
  if(!campaign(i).unlocked) return;
  profile.tier=i;
  profile.open=campaign().open;
  stage=Math.max(0,missingStage(campaign()));
  save();
  menu();
}

// 殿堂與選單共用模式卡，未解鎖也能預覽。
function showPanel(hall,i=profile.tier){
  mode='panel';
  stopFrames();
  gunSound.stop();
  el('ceremony').hidden=el('menu').hidden=el('shop').hidden=el('language').hidden=true;
  el('panel').hidden=false;
  el('heading').textContent=hall?t('hall')+' · '+t('cups')[i]:t('difficulty');
  el('tiers').replaceChildren();
  for(const [j,d] of difficulties.entries()){
    const entry=campaign(j);
    const button=document.createElement('button');
    button.classList.toggle('selected',j===i);
    button.style.setProperty('--color',d.color);
    const status=document.createElement('small');
    status.textContent=pendingAward(d)?t('claim'):!entry.unlocked?t('locked'):
      entry.cleared.length+'/'+stages.length+' · ×'+d.coins;
    button.append(cup(j,hall?!entry.completed:!entry.unlocked),t('modes')[j],status);
    // 點選卡片只切換預覽，確認後才套用。
    button.onclick=function(){ showPanel(hall,j); };
    el('tiers').append(button);
  }
  const entry=campaign(i);
  const d=difficulties[i];
  const detail=el('detail');
  detail.replaceChildren(t('traits')[i]+'\n'+t('stats')+'\n×'+d.bossHp+' / ×'+d.bossDamage+' / ×'+d.speed+
    '\n'+t('first')+' ',coinLabel(d.bonus.toLocaleString()));
  if(entry.claimed) detail.append(' ✓ '+t('earned'));
  if(entry.completedAt) detail.append('\n'+new Date(entry.completedAt).toLocaleDateString(profile.lang?'en-US':'zh-TW'));
  const action=el('confirm');
  action.disabled=hall?!entry.completed:!entry.unlocked;
  action.textContent=!entry.unlocked?t('unlockMode'):!hall?t('select')+' · '+t('modes')[i]:
    !entry.completed?t('full')+' '+entry.cleared.length+'/'+stages.length:t(entry.claimed?'replay':'claim');
  // 補領先寫入，重播永遠只播放動畫。
  action.onclick=function(){
    if(mode!=='panel' || action.disabled) return;
    if(!hall) return chooseMode(i);
    const paid=grantBonus(i);
    if(paid) save();
    startAward(i,!paid);
  };
  el('return').textContent=t('back');
}

// 開啟難度列表。
el('difficulty').onclick=function(){ showPanel(false); };
// 優先顯示可領獎的難度。
el('hall').onclick=function(){
  const i=difficulties.findIndex(pendingAward);
  showPanel(true,i<0?profile.tier:i);
};
// 返回機庫。
el('return').onclick=function(){ menu(); };

// 授勳與重播共用五秒演出。入帳與播放完全分離。
function startAward(i,replay,earned=0){
  stopFrames();
  mode='award';
  const d=difficulties[i];
  const lastTier=i===difficulties.length-1;
  award={i,replay,earned,time:0,paidSound:false};
  const current=award;
  el('panel').hidden=true;
  el('ceremony').hidden=el('skip').hidden=false;
  el('results').hidden=true;
  el('medal').replaceChildren(cup(i));
  el('medal').classList.toggle('legend',lastTier);
  el('trophies').replaceChildren();
  if(lastTier) for(let j=0;j<=i;j++) el('trophies').append(cup(j));
  el('honor').textContent=t('modes')[i]+' · '+t(lastTier?'legend':'full');
  el('honor').style.color=d.color;
  el('skip').textContent=t('skip');
  el('promotion').textContent=(earned?t('win')+' +'+earned+'\n':'')+
    (replay?t('earned'):lastTier?t('legend'):t('promote')+' · '+t('modes')[i+1]);
  el('challenge').hidden=lastTier;
  if(!lastTier) el('challenge').textContent=t('challenge')+' · '+t('modes')[i+1];
  el('shuffle').hidden=replay || !earned || stages.length<2;
  el('shuffle').textContent='⚄ '+t('randomStage');
  el('records').textContent=t('hall');
  el('hangar').textContent=t('back');
  if(!reducedMotion.matches){
    gunSound.load('coins');
    // 等待手勢解鎖音訊，略過或離頁後不補播。
    gunSound.load('award').then(function(){
      if(current===award && active && mode==='award') gunSound.fire('award');
    });
  }
  advanceAward(reducedMotion.matches?rules.awardSeconds:0);
  wake();
}

// 星芒向外展開，金幣落下後沿弧線飛往左上錢包。
function drawAwardSky(p,color){
  const sky=ctx.createRadialGradient(240,305,0,240,305,520);
  sky.addColorStop(0,color+'99');
  sky.addColorStop(.54,'#102142');
  sky.addColorStop(1,'#02091a');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,480,750);
  ctx.save();
  ctx.translate(240,305);
  ctx.rotate(p*.6);
  ctx.fillStyle='#ffffff10';
  for(let k=0;k<22;k++){
    ctx.rotate(Math.PI/11);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.lineTo(310,-11);
    ctx.lineTo(310,11);
    ctx.fill();
  }
  ctx.restore();
  for(let k=0;k<48;k++){
    const angle=k*2.4;
    const radius=80+(k*31+p*160)%300;
    ctx.fillStyle=k%2?color:'#fff6d2';
    ctx.fillRect(240+Math.sin(angle)*radius,305+Math.cos(angle)*radius,2,2);
    const f=(p-.18-k*.008)/.4;
    if(f<=0 || f>=1 || !goldImage.naturalWidth) continue;
    const x=18+(k*73)%444;
    const u=Math.max(0,(f-.55)/.45);
    const y=f<.55?f*f*1800:545-515*u*u;
    const w=7+16*Math.abs(Math.cos(f*12));
    ctx.drawImage(goldImage,128,0,128,128,x+(32-x)*u-w/2,y-12,w,24);
  }
}

// 使用主畫格的時間，失焦凍結，抵達結算後停止繪製。
function advanceAward(dt){
  award.time+=dt;
  const p=Math.min(1,award.time/rules.awardSeconds);
  const d=difficulties[award.i];
  drawAwardSky(p,d.color);
  const rise=Math.min(1,p*4);
  el('medal').style.transform='scale('+(1-Math.pow(1-rise,3))+')';
  el('honor').style.opacity=rise;
  el('promotion').style.opacity=Math.max(0,Math.min(1,(p-.72)*6));
  const count=Math.floor(d.bonus*Math.max(0,Math.min(1,(p-.25)*1.6)));
  el('prize').textContent=(award.replay?t('earned')+' ':'+')+count.toLocaleString();
  el('bank').textContent=award.replay?profile.coins:profile.coins-d.bonus+count;
  if(p===1){
    mode='summary';
    stopFrames();
    gunSound.stop();
    bank();
    el('skip').hidden=true;
    el('results').hidden=false;
  }else if(p>.25 && !award.paidSound){
    award.paidSound=true;
    gunSound.fire('coins');
  }
}

// 略過動畫保留結算畫面。
el('skip').onclick=function(){ advanceAward(rules.awardSeconds); };
// 切換至下一難度的機庫。
el('challenge').onclick=function(){ chooseMode(award.i+1); };
// 首通結算也能直接隨機出擊。
el('shuffle').onclick=function(){
  if(mode==='summary' && !el('shuffle').hidden) randomMission();
};
// 查看本次取得的獎盃。
el('records').onclick=function(){ showPanel(true,award.i); };
// 結束授勳。
el('hangar').onclick=function(){ menu(); };

// 所有介面事件就緒後才開啟機庫。
menu();
