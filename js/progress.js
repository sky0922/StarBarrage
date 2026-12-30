// 舊版發布時的固定順序，只供轉檔。日後新增關卡請勿修改此清單。
const legacyRoute=['orbit','temple','ring','cave','dragon','storm','palace','hive'];

// 舊版只保存可選關數。前三關原本免費開放，不能據此認定打過。
// 開到第八關的舊玩家從寬認定已通關，獎勵保留在殿堂等候補領。
function restoreProgress(data){
  const legacy=!data.campaigns;
  data.campaigns??={};
  for(const [i,d] of difficulties.entries()){
    const entry=data.campaigns[d.id]??={
      open:i?1:3,cleared:[],completed:false,claimed:false,completedAt:null
    };
    if(legacy && i===0){
      entry.open=Math.min(legacyRoute.length,Math.max(3,data.open));
      entry.completed=entry.open===legacyRoute.length;
      const count=entry.completed?legacyRoute.length:entry.open>3?entry.open-1:0;
      entry.cleared=legacyRoute.slice(0,count);
    }else{
      // 相容測試版使用數字索引的存檔。
      for(const [j,id] of entry.cleared.entries()){
        if(typeof id==='number') entry.cleared[j]=stages[id].id;
      }
    }
    entry.unlocked=i===0 || data.campaigns[difficulties[i-1].id].completed;
    if(entry.completed) entry.open=Math.min(stages.length,Math.max(entry.open,entry.cleared.length+1));
  }
  if(!data.campaigns[difficulties[data.tier]?.id]?.unlocked) data.tier=0;
  data.open=data.campaigns[difficulties[data.tier].id].open;
}

// 查詢指定難度的獨立進度。
function campaign(i=profile.tier){
  return profile.campaigns[difficulties[i].id];
}

// 尋找第一個未通過的關卡，全部完成回傳 -1。
function missingStage(entry){
  for(let i=0;i<stages.length;i++) if(!entry.cleared.includes(stages[i].id)) return i;
  return -1;
}

// 只在首次集齊所有關卡時解鎖下個模式，補關不重發獎盃。
function recordClear(g){
  const entry=campaign(g.tier);
  const id=stages[g.stage].id;
  if(!entry.cleared.includes(id)) entry.cleared.push(id);
  profile.open=entry.open=Math.max(entry.open,Math.min(g.stage+2,stages.length));
  if(entry.completed || missingStage(entry)>=0) return;
  entry.completed=true;
  entry.completedAt=Date.now();
  if(difficulties[g.tier+1]) campaign(g.tier+1).unlocked=true;
  if(grantBonus(g.tier)) g.award=g.tier;
}

// 自動發放與補領共用同一旗標，和金幣一起寫入單一存檔。
function grantBonus(i){
  const entry=campaign(i);
  if(!entry.completed || entry.claimed) return false;
  entry.claimed=true;
  profile.coins+=difficulties[i].bonus;
  return true;
}
