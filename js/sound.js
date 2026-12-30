// 射擊與道具分流播放，模擬戰鬥只記錄音效事件。
const gunSound = {
  context:null,
  buffers:new Map(),
  voices:[],
  local:new Map(),
  effects:new Map(),
  gunGain:null,
  quietUntil:0,

  // 從出擊或解除靜音的手勢啟動音訊，支援 iPad 的播放限制。
  async prepare(weapon){
    const tasks=[this.load(weapon)];
    for(const key of Object.keys(rules.sound.effects)) tasks.push(this.load(key));
    await Promise.all(tasks);
  },

  // 射擊與拾取分開載入，避免速射截斷拾取提示。
  async load(weapon){
    if(profile.muted) return;
    const file=gameAsset('assets/'+weapon+'.wav'+(weapon==='nova'?'?v=boom1':''));
    try{
      if(location.protocol==='file:' || !window.AudioContext){
        if(this.local.has(weapon)) return;
        const clip=new Audio(file);
        clip.volume=rules.sound.effects[weapon]??rules.sound.volume;
        this.local.set(weapon,clip);
        return;
      }
      this.context??=new AudioContext();
      const ctx=this.context;
      if(!this.gunGain){
        this.gunGain=ctx.createGain();
        this.gunGain.connect(ctx.destination);
      }
      await ctx.resume();
      if(this.buffers.has(weapon)) return;
      const response=await fetch(file);
      if(!response.ok) throw Error('音效載入失敗');
      this.buffers.set(weapon,await ctx.decodeAudioData(await response.arrayBuffer()));
    }catch(error){
      console.warn('音效暫時無法播放',error);
    }
  },

  // 爆破時壓低射擊聲，以音訊時鐘平滑回復，不額外啟動計時器。
  duck(){
    const cfg=rules.sound;
    this.quietUntil=performance.now()+cfg.duckSeconds*1000;
    for(const [key,clip] of this.local){
      if(!(key in cfg.effects)) clip.volume=cfg.volume*cfg.duckScale;
    }
    if(!this.gunGain) return;
    const now=this.context.currentTime;
    const gain=this.gunGain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(cfg.duckScale,now);
    gain.setValueAtTime(cfg.duckScale,now+cfg.duckSeconds*.65);
    gain.linearRampToValueAtTime(1,now+cfg.duckSeconds);
  },

  // 每種提示保留一個聲源，避免擋彈截斷拾取聲。射擊聲另設上限。
  fire(weapon){
    if(profile.muted) return;
    const cfg=rules.sound;
    const effect=weapon in cfg.effects;
    if(weapon==='nova') this.duck();
    const clip=this.local.get(weapon);
    if(clip){
      if(!effect) clip.volume=cfg.volume*(performance.now()<this.quietUntil?cfg.duckScale:1);
      clip.currentTime=0;
      clip.play().catch(ignoreBlockedSound);
      return;
    }
    const ctx=this.context;
    const buffer=this.buffers.get(weapon);
    if(!buffer || ctx.state!=='running') return;
    if(effect) this.effects.get(weapon)?.stop();
    else while(this.voices.length>=rules.sound.limit) this.voices.shift().stop();
    const source=ctx.createBufferSource();
    const gain=ctx.createGain();
    source.buffer=buffer;
    gain.gain.value=effect?cfg.effects[weapon]:cfg.volume;
    source.connect(gain).connect(effect?ctx.destination:this.gunGain);
    source.start();
    if(effect) this.effects.set(weapon,source);
    else this.voices.push(source);
  },

  // 暫停、結算與靜音時立即停止所有尾音。
  stop(){
    for(const clip of this.local.values()) clip.pause();
    for(const source of this.effects.values()) source.stop();
    this.effects.clear();
    this.quietUntil=0;
    if(this.gunGain){
      this.gunGain.gain.cancelScheduledValues(this.context.currentTime);
      this.gunGain.gain.value=1;
    }
    for(const voice of this.voices) voice.stop();
    this.voices.length=0;
  }
};

// 瀏覽器阻擋播放或快速暫停時，遊戲照常運作。
function ignoreBlockedSound(){}
