/* LovNote: prepare on a real gesture, reveal at ground contact, keep one song output. */
class LovNoteMusic {
  constructor(getContext, report, level) {
    this.getContext=getContext;this.report=report;this.level=level;
    this.abort=new AbortController();this.epoch=0;this.wanted=false;this.muted=false;
    this.landed=false;this.armed=false;this.started=false;this.loading=false;
    this.ctx=null;this.buffer=null;this.source=null;this.gain=null;this.silent=null;
    this.media=null;this.mediaNode=null;this.mediaGain=null;this.mediaURL='';this.blobURL='';
    this.pending=null;this.resumePending=null;this.nativeAuthorized=false;this.nativePlaying=false;
    this.ready=Promise.resolve();this.needsSeek=true;this.offset=0;this.startTime=0;this.preflightListeners=new Set();
  }
  get alive(){return !this.abort.signal.aborted}
  async catalog(id){
    const r=await fetch('/api/songs?template=birthday',{signal:this.abort.signal,cache:'no-store'});
    if(!r.ok)throw Error('Song list HTTP '+r.status);
    const j=await r.json(),songs=Array.isArray(j.songs)?j.songs:[];
    const song=id?songs.find(s=>s.id===id):songs.find(s=>s.id===j.defaultSong)||songs[0];
    if(!song?.url)throw Error(id?'Selected song unavailable':'No playable birthday song configured');
    return song.url;
  }
  load(song,id){
    if(id==='none'){this.report('No music selected');return this.ready}
    this.wanted=true;this.loading=true;
    const initial=typeof song==='string'?song:song?.url;
    this.ready=(async()=>{
      let url=initial;
      try{if(!url)url=await this.catalog(id);await this.loadURL(url)}
      catch(first){
        if(!this.alive)return;
        // Refresh a failed signed URL once; never substitute a different selected song.
        try{const fresh=await this.catalog(id);if(fresh===url)throw first;await this.loadURL(fresh)}
        catch(last){if(this.alive&&!this.buffer&&!this.nativeAuthorized)this.report(last.message||'Song unavailable',true)}
      }
    })().finally(()=>{this.loading=false;this.notifyPrepared();if(this.alive&&this.landed&&!this.muted)this.play()});
    return this.ready;
  }
  async loadURL(url){
    const u=new URL(url,location.href);
    if(u.origin!==location.origin&&u.protocol!=='https:')throw Error('Invalid song URL');
    if(!this.alive)return;
    this.prepareMedia(u.href);
    let blob;
    try{
      const r=await fetch(u.href,{signal:this.abort.signal,cache:'no-store'});
      if(!r.ok)throw Error('Audio HTTP '+r.status);
      if(/text\/html|application\/json/i.test(r.headers.get('Content-Type')||''))throw Error('Invalid audio response');
      blob=await r.blob();
      if(!blob.size||blob.size>30*1024*1024)throw Error('Invalid audio size');
    }catch(e){
      // Native playback can still work for an external URL that denies CORS.
      if(u.origin!==location.origin){this.report('External audio: native playback fallback');return}
      throw e;
    }
    if(!this.alive)return;
    try{
      const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      const decoder=O?new O(1,1,44100):this.ctx;
      if(!decoder)throw Error('No decoder');
      const bytes=await blob.arrayBuffer();
      let buffer;
      try{buffer=await decoder.decodeAudioData(bytes.slice(0))}
      catch(e){if(!this.ctx||decoder===this.ctx)throw e;buffer=await this.ctx.decodeAudioData(bytes.slice(0))}
      if(!this.alive)return;
      this.buffer=buffer;this.report('Audio decoded and ready');this.notifyPrepared();
    }catch(e){
      if(!this.alive)return;
      // Keep a working streaming element, but replace a failed/unprepared one with local bytes.
      if(!this.media||this.media.error||(!this.nativeAuthorized&&this.media.readyState<2)){
        if(this.blobURL)URL.revokeObjectURL(this.blobURL);
        this.blobURL=URL.createObjectURL(blob);this.prepareMedia(this.blobURL);
      }
      this.report('Audio prepared for native playback');
    }
    if(this.landed&&!this.muted)this.play();
  }
  prepareMedia(url){
    if(!this.alive||this.started||this.mediaURL===url)return;
    if(!this.media){
      const a=new Audio();a.preload='auto';a.loop=true;a.playsInline=true;a.setAttribute('playsinline','');
      a.muted=true;this.media=a;
      for(const ev of ['loadeddata','canplay','playing'])a.addEventListener(ev,()=>{
        if(!this.alive||this.muted)return;
        if(this.landed)this.play();else if(this.armed)this.prime(false);this.notifyPrepared();
      },{signal:this.abort.signal});
      a.addEventListener('error',()=>{if(this.alive&&!this.buffer)this.report('Audio element error '+(a.error?.code||'unknown'),true)},{signal:this.abort.signal});
      a.addEventListener('pause',()=>{if(this.landed&&this.nativePlaying&&!this.muted&&!this.source){this.nativePlaying=false;this.started=false}},{signal:this.abort.signal});
    }
    const a=this.media;this.epoch++;this.pending=null;this.nativeAuthorized=false;this.nativePlaying=false;
    this.needsSeek=true;this.mediaURL=url;a.pause();a.muted=true;
    if(this.mediaGain)this.mediaGain.gain.value=0;
    a.src=url;a.load();
    if(this.armed&&!this.muted){if(this.landed)this.play();else this.prime(false)}
  }
  connectMedia(){
    if(!this.ctx||!this.media||this.mediaNode)return;
    try{
      const u=new URL(this.mediaURL,location.href);
      if(u.origin!==location.origin&&u.protocol!=='blob:')return;
      const gain=this.ctx.createGain();gain.gain.value=0;
      const node=this.ctx.createMediaElementSource(this.media);
      node.connect(gain);gain.connect(this.ctx.destination);
      this.mediaNode=node;this.mediaGain=gain;
    }catch{}
  }
  arm(gesture=false){
    if(!this.alive||!this.wanted||this.muted)return;
    this.armed=true;
    if(!this.ctx){
      try{this.ctx=this.getContext()||null}catch{}
      if(this.ctx){
        const ctx=this.ctx;
        try{ctx.addEventListener('statechange',()=>{if(ctx.state==='running'&&this.alive){this.notifyPrepared();if(this.landed&&!this.muted)this.play()}},{signal:this.abort.signal})}catch{}
      }
    }
    const ctx=this.ctx;
    if(ctx){
      // Start a genuinely silent looping source inside the gesture to keep iOS audio active.
      if(!this.silent){try{const n=ctx.createBufferSource();n.buffer=ctx.createBuffer(1,128,ctx.sampleRate);n.loop=true;n.connect(ctx.destination);n.start(0);this.silent=n}catch{}}
      if(ctx.state!=='running'&&(!this.resumePending||gesture)){
        try{
          const task=Promise.resolve(ctx.resume()).then(()=>{this.notifyPrepared();if(this.alive&&this.landed&&!this.muted&&ctx.state==='running')this.play()})
            .catch(e=>{if(this.alive&&ctx.state!=='running')this.report('Audio permission: '+e.name,true)})
            .finally(()=>{if(this.resumePending===task)this.resumePending=null});
          this.resumePending=task;
        }catch(e){this.report('Audio permission: '+e.name,true)}
      }
    }
    this.connectMedia();
    if(!this.landed&&!(this.buffer&&ctx?.state==='running'))this.prime(gesture);
  }
  prime(gesture){
    const a=this.media;
    if(!a||!this.alive||this.muted||this.landed||!this.armed)return;
    this.connectMedia();
    // The song must be inaudible until the heart lands.
    if(this.mediaGain){this.mediaGain.gain.value=0;a.muted=false}else a.muted=true;
    if(this.nativeAuthorized&&!a.paused)return;
    if(!gesture&&(this.pending||!a.paused))return;
    this.requestNative(gesture);
  }
  requestNative(gesture=false){
    const a=this.media;if(!a||!this.alive||this.muted||(!gesture&&this.pending))return;
    const epoch=this.epoch;let result;
    try{result=a.play()}catch(e){this.report('Audio playback: '+e.name,true);return}
    const task=Promise.resolve(result).then(()=>{
      if(!this.alive||this.epoch!==epoch||this.muted||this.source||a.paused)return;
      this.nativeAuthorized=true;this.notifyPrepared();
      if(this.landed){
        if(!this.mediaGain&&!a.muted&&a.readyState>=2){this.nativePlaying=true;this.started=true;this.report('Playing native audio');return}
        if(this.pending===task)this.pending=null;this.play()
      }
    }).catch(e=>{if(this.alive&&this.epoch===epoch&&!this.nativeAuthorized&&!this.source)this.report('Audio playback: '+e.name,true)})
      .finally(()=>{if(this.pending===task)this.pending=null});
    this.pending=task;
  }
  get prepared(){
    if(!this.wanted||this.muted)return true;
    // Prefer decoded samples or a native element connected to a silent gain. A muted
    // external stream is only a best-effort fallback on iOS, not proof of readiness.
    return !!(this.buffer&&this.ctx?.state==='running'||this.nativeAuthorized&&this.media&&!this.media.paused&&this.media.readyState>=2&&this.mediaGain&&this.ctx?.state==='running');
  }
  notifyPrepared(){for(const fn of [...this.preflightListeners])fn()}
  waitUntilPrepared(maxMs=3500){
    if(!this.alive||this.prepared)return Promise.resolve(this.prepared);
    return new Promise(resolve=>{
      let timer;
      const done=()=>{clearTimeout(timer);this.preflightListeners.delete(check);resolve(this.prepared)};
      const check=()=>{if(!this.alive||this.prepared||(!this.loading&&!this.buffer&&(!this.media||this.media.error)))done()};
      this.preflightListeners.add(check);timer=setTimeout(done,maxMs);check();
    });
  }
  get running(){
    return !!(this.landed&&!this.muted&&(this.source?this.ctx?.state==='running'&&this.gain?.gain.value>0:
      this.nativePlaying&&this.media&&!this.media.paused&&!this.media.muted&&(!this.mediaGain||this.ctx?.state==='running')));
  }
  land(){
    if(!this.alive||this.landed)return;
    this.landed=true;this.needsSeek=true;this.play();
  }
  finishLanding(){if(this.landed&&!this.started&&!this.muted)this.play()}
  play(gesture=false){
    if(!this.alive||!this.wanted||!this.landed||this.muted)return;
    if(gesture)this.arm(true);
    const ctx=this.ctx,a=this.media,level=this.level();
    // Never switch a running song to another backend or restart on page changes.
    if(this.source){this.gain.gain.value=level;return}
    if(this.nativePlaying&&a&&!a.paused){
      if(this.mediaGain)this.mediaGain.gain.value=level;else a.volume=level;
      return;
    }
    if(this.buffer&&ctx?.state==='running'){
      try{
        const n=ctx.createBufferSource(),g=ctx.createGain();
        n.buffer=this.buffer;n.loop=true;g.gain.value=level;n.connect(g);g.connect(ctx.destination);
        if(a){if(this.mediaGain)this.mediaGain.gain.value=0;a.muted=true;a.pause()}
        this.epoch++;this.pending=null;
        n.start(0,this.offset%this.buffer.duration||0);this.startTime=ctx.currentTime;
        this.source=n;this.gain=g;this.started=true;this.nativePlaying=false;this.needsSeek=false;
        this.report('Playing decoded audio');return;
      }catch(e){this.report('Decoded playback: '+e.message,true)}
    }
    if(!a)return;
    if(this.mediaGain&&ctx?.state!=='running')return; // statechange/resume is the only retry, no recursive promise loop.
    if(this.needsSeek&&a.readyState>=1){try{a.currentTime=0;this.needsSeek=false}catch{}}
    if(a.readyState<2&&!gesture)return;
    if(this.mediaGain){this.mediaGain.gain.value=level;a.muted=false;a.volume=1}else{a.volume=level;a.muted=false}
    if(this.nativeAuthorized&&!a.paused&&a.readyState>=2&&this.mediaGain){
      this.nativePlaying=true;this.started=true;this.report('Playing native audio');return;
    }
    if(!this.pending||gesture)this.requestNative(gesture);
  }
  stopDecoded(preserve=false){
    if(!this.source)return;
    if(preserve&&this.buffer&&this.ctx)this.offset=(this.offset+Math.max(0,this.ctx.currentTime-this.startTime))%this.buffer.duration;
    try{this.source.stop();this.source.disconnect();this.gain.disconnect()}catch{}
    this.source=null;this.gain=null;
  }
  setMuted(value){
    if(this.muted===value)return;
    this.muted=value;this.notifyPrepared();
    if(value){
      this.epoch++;this.pending=null;this.stopDecoded(true);
      this.nativePlaying=false;
      if(this.mediaGain)this.mediaGain.gain.value=0;
      if(this.media){this.media.muted=true;this.media.pause()}
    }else if(this.landed)this.play(true);else this.arm(true);
  }
  reset(){
    this.epoch++;this.pending=null;this.landed=false;this.armed=false;this.started=false;
    this.nativePlaying=false;this.needsSeek=true;this.offset=0;this.stopDecoded();
    if(this.mediaGain)this.mediaGain.gain.value=0;
    if(this.media){this.media.muted=true;this.media.pause();try{this.media.currentTime=0}catch{}}
  }
  dispose(){
    this.reset();this.abort.abort();this.notifyPrepared();
    if(this.silent){try{this.silent.stop();this.silent.disconnect()}catch{}this.silent=null}
    if(this.media){this.media.removeAttribute('src');this.media.load()}
    try{this.mediaNode?.disconnect();this.mediaGain?.disconnect()}catch{}
    if(this.blobURL)URL.revokeObjectURL(this.blobURL);
  }
}
window.LovNoteMusic=LovNoteMusic;
