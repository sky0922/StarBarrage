// 射擊音效只由實際遊戲畫面觸發，模擬戰鬥不播放。
const gunSound = {
  context:null,
  buffers:new Map(),
  voices:[],
  local:new Map(),
  pickupVoice:null,

  // 從出擊或解除靜音的手勢啟動音訊，支援 iPad 的播放限制。
  async prepare(weapon){
    await Promise.all([this.load(weapon),this.load('pickup')]);
  },

  // 射擊與拾取分開載入，避免速射截斷拾取提示。
  async load(weapon){
    if(profile.muted) return;
    const file='assets/'+weapon+'.wav';
    try{
      if(location.protocol==='file:' || !window.AudioContext){
        const clip=new Audio(file);
        clip.volume=weapon==='pickup'?rules.sound.pickupVolume:rules.sound.volume;
        this.local.set(weapon,clip);
        return;
      }
      this.context??=new AudioContext();
      const ctx=this.context;
      await ctx.resume();
      if(this.buffers.has(weapon)) return;
      const response=await fetch(file);
      if(!response.ok) throw Error('音效載入失敗');
      this.buffers.set(weapon,await ctx.decodeAudioData(await response.arrayBuffer()));
    }catch(error){
      console.warn('音效暫時無法播放',error);
    }
  },

  // 每輪只播一次。本機直接開啟時以音訊元素播放，避免本機檔案讀取限制。
  fire(weapon){
    if(profile.muted) return;
    const clip=this.local.get(weapon);
    if(clip){
      clip.currentTime=0;
      clip.play().catch(ignoreBlockedSound);
      return;
    }
    const ctx=this.context;
    const buffer=this.buffers.get(weapon);
    if(!buffer || ctx.state!=='running') return;
    const pickup=weapon==='pickup';
    if(pickup) this.pickupVoice?.stop();
    else while(this.voices.length>=rules.sound.limit) this.voices.shift().stop();
    const source=ctx.createBufferSource();
    const gain=ctx.createGain();
    source.buffer=buffer;
    gain.gain.value=pickup?rules.sound.pickupVolume:rules.sound.volume;
    source.connect(gain).connect(ctx.destination);
    source.start();
    if(pickup) this.pickupVoice=source;
    else this.voices.push(source);
  },

  // 暫停、結算與靜音時立即停止所有尾音。
  stop(){
    for(const clip of this.local.values()) clip.pause();
    this.pickupVoice?.stop();
    this.pickupVoice=null;
    for(const voice of this.voices) voice.stop();
    this.voices.length=0;
  }
};

// 瀏覽器阻擋播放或快速暫停時，遊戲照常運作。
function ignoreBlockedSound(){}
