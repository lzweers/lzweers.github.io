/* Aurora Assault – original SFX and looping music, isolated from the portfolio. No audio until Play Game. */
(() => {
  'use strict';
  const base = new URL('../audio/aurora/', document.currentScript.src);
  const sounds = {
    laser:[.64,.025], 'enemy-laser':[.45,.09], 'glass-hit':[.57,.065],
    'glass-shatter':[.67,.075], 'drone-hit':[.64,.04], crash:[.92,0],
    'drone-explosion':[.87,.045], 'shield-on':[.76,0], 'shield-hit':[.85,0]
  };
  const Context = window.AudioContext || window.webkitAudioContext;
  window.createAuroraAudio = (onStatus = () => {}, onMusicStatus = () => {}) => {
    let ctx=null, master=null, closed=false, muted=false, paused=false, loaded=false, failed=false, serial=0;
    let musicBuffer=null, musicVoice=null, musicBus=null, musicOffset=0, musicStarted=0, musicVolume=.5, musicEnded=false, musicFailed=false;
    function syncMusic() {
      onMusicStatus(musicFailed?'unavailable':!musicBuffer?'loading':musicVolume===0?'muted':'ready');
      if(closed||paused||musicEnded||!musicBuffer||!ctx||ctx.state!=='running'||musicVolume===0){stopMusic();return;}
      if(musicVoice)return;
      try {
        const voice=ctx.createBufferSource(), gain=ctx.createGain();
        voice.buffer=musicBuffer;voice.loop=true;voice.loopStart=0;voice.loopEnd=musicBuffer.duration;
        gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(1,ctx.currentTime+.025);
        voice.connect(gain);gain.connect(musicBus);
        voice.onended=()=>{voice.disconnect();gain.disconnect();};
        musicStarted=ctx.currentTime;voice.start(0,musicOffset);musicVoice={voice,gain};
      } catch {musicFailed=true;onMusicStatus('unavailable');}
    }
    function stopMusic() {
      if(!musicVoice)return;
      const {voice,gain}=musicVoice;musicVoice=null;
      musicOffset=(musicOffset+Math.max(0,ctx.currentTime-musicStarted))%musicBuffer.duration;
      try {gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(gain.gain.value,ctx.currentTime);gain.gain.linearRampToValueAtTime(0,ctx.currentTime+.025);voice.stop(ctx.currentTime+.026);}catch{voice.disconnect();gain.disconnect();}
    }
    function setMusicVolume(value) {
      musicVolume=Math.min(1,Math.max(0,Number(value)||0));
      if(musicBus)musicBus.gain.setTargetAtTime(musicVolume*.18,ctx.currentTime,.025);
      unlock();syncMusic();
    }
    function endMusic(){musicEnded=true;stopMusic();}
    const controller=new AbortController(), buffers=new Map(), voices=new Set(), last=new Map();
    const report=()=>onStatus(failed?'unavailable':muted?'muted':!loaded?'loading':'on');
    function stopAll() {
      for(const voice of voices) {try {voice.stop();} catch {} voice.disconnect();}
      voices.clear();last.clear();
    }
    function unlock() {
      if(closed||!ctx||(muted&&musicVolume===0))return;
      if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().then(()=>{if(!closed)syncMusic();}).catch(()=>{});
    }
    function start() {
      if(closed||ctx||failed)return;
      if(!Context){failed=true;musicFailed=true;report();onMusicStatus('unavailable');return;}
      try {
        ctx=new Context();master=ctx.createGain();master.gain.value=.46;
        const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-16;compressor.knee.value=12;compressor.ratio.value=5;compressor.attack.value=.003;compressor.release.value=.12;
        master.connect(compressor);compressor.connect(ctx.destination);
        musicBus=ctx.createGain();musicBus.gain.value=musicVolume*.18;musicBus.connect(compressor);
        ctx.addEventListener('statechange',()=>{if(!closed)syncMusic();});
        // Independent loading: missing music never disables effects, and vice versa.
        fetch(new URL('aurora-loop.wav?v=2.20.1',base),{signal:controller.signal})
          .then(response=>{if(!response.ok)throw Error('Missing soundtrack');return response.arrayBuffer();})
          .then(bytes=>closed?null:ctx.decodeAudioData(bytes))
          .then(buffer=>{if(!closed&&buffer){musicBuffer=buffer;syncMusic();}})
          .catch(()=>{if(!closed){musicFailed=true;onMusicStatus('unavailable');}});
        unlock(); // synchronous user gesture, before any fetch/await
        Promise.allSettled(Object.keys(sounds).map(async name=>{
          const response=await fetch(new URL(name+'.wav'+(name.startsWith('glass-')?'?v=2.18':''),base),{signal:controller.signal});
          if(!response.ok)throw Error('Missing sound '+name);
          const bytes=await response.arrayBuffer();
          if(closed)return;
          const buffer=await ctx.decodeAudioData(bytes);
          if(!closed)buffers.set(name,buffer);
        })).then(()=>{if(!closed){loaded=true;failed=buffers.size===0;report();}});
      } catch {failed=true;musicFailed=true;report();onMusicStatus('unavailable');}
    }
    function play(name) {
      if(closed||paused||muted||failed||!ctx||ctx.state!=='running'||!buffers.has(name))return;
      const [volume,interval]=sounds[name],now=ctx.currentTime;
      if(now-(last.get(name)??-Infinity)<interval)return;
      // Bound polyphony; reserve space for damage/destruction over repeated lasers.
      const priority=['crash','drone-explosion','glass-shatter','shield-hit','shield-on'].includes(name);
      if(voices.size>=12){if(!priority)return;const oldest=voices.values().next().value;try{oldest.stop();}catch{} oldest.disconnect();voices.delete(oldest);}
      try {
        const voice=ctx.createBufferSource(), gain=ctx.createGain();voice.buffer=buffers.get(name);
        voice.playbackRate.value=[1,.97,1.035,.985,1.02][serial++%5];gain.gain.value=volume;
        voice.connect(gain);gain.connect(master);voices.add(voice);last.set(name,now);
        voice.onended=()=>{voices.delete(voice);voice.disconnect();gain.disconnect();};
        voice.start();
      } catch {} // audio must never interrupt combat
    }
    function setMuted(value) {muted=!!value;if(muted)stopAll();else unlock();report();}
    function setPaused(value) {paused=!!value;if(paused)stopAll();else unlock();syncMusic();}
    function dispose() {if(closed)return;closed=true;controller.abort();stopAll();stopMusic();buffers.clear();musicBuffer=null;if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});}
    return {start,play,setMuted,setPaused,unlock,dispose,setMusicVolume,endMusic};
  };
})();
