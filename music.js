/* Background music for the invitation: SoundCloud player if window.INVITE_SC_URL is set, else music.mp3, else built-in classical music. */
(function(){
  var Music=(function(){
    var ac,master,bus,playing=false,timer=null,tanT=0,melT=0,mode='sitar',tanI=0,cache={};
    var SA=146.83;                                   // D3
    var SEQ=[15/16,1,9/8,5/4,45/32,3/2,5/3,15/8,2,9/4,5/2,45/16,3]; // Ni(low) Sa Re Ga Ma# Pa Dha Ni Sa' ...
    function impulse(sec){var sr=ac.sampleRate,n=sr*sec|0,b=ac.createBuffer(2,n,sr);for(var c=0;c<2;c++){var d=b.getChannelData(c);for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}return b}
    function build(){
      var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
      ac=new AC(); master=ac.createGain(); master.gain.value=0; master.connect(ac.destination);
      var dry=ac.createGain(); dry.gain.value=.75; dry.connect(master);
      var conv=ac.createConvolver(); conv.buffer=impulse(2.8);
      var wet=ac.createGain(); wet.gain.value=.55; conv.connect(wet); wet.connect(master);
      master._dry=dry; master._conv=conv; return true;
    }
    function newBus(){bus=ac.createGain(); bus.connect(master._dry); bus.connect(master._conv)}
    function pluck(f,dur,decay){
      var key=f.toFixed(1)+'|'+dur+'|'+decay; if(cache[key]) return cache[key];
      var sr=ac.sampleRate,N=sr*dur|0,L=Math.max(2,Math.round(sr/f)),line=new Float32Array(L),buf=ac.createBuffer(1,N,sr),d=buf.getChannelData(0);
      for(var i=0;i<L;i++) line[i]=Math.random()*2-1;
      for(var j=0;j<N;j++){var a=j%L,b=(a+1)%L,v=line[a];d[j]=v;line[a]=(v+line[b])*.5*decay}
      buf._f=sr/L; cache[key]=buf; return buf;
    }
    function play(buf,f,t,vol){
      var s=ac.createBufferSource(); s.buffer=buf; s.playbackRate.value=buf._f/f;
      var g=ac.createGain(); g.gain.value=vol; s.connect(g); g.connect(bus); s.start(t);
    }
    function sitar(f,t,vol){
      play(pluck(f,2.4,.9965),f,t,vol);
      play(pluck(f*1.0025,2.4,.9955),f*1.0025,t,vol*.45);     // sympathetic shimmer
    }
    var noiseBuf=null;
    function breath(){ if(noiseBuf) return noiseBuf; var sr=ac.sampleRate,n=sr*3|0,b=ac.createBuffer(1,n,sr),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1; return noiseBuf=b }
    /* One bansuri voice per phrase: a breathy flute tone that glides between notes (meend) with a slow vibrato. */
    function bansuri(notes,t,vol){
      var o=ac.createOscillator(),o2=ac.createOscillator(),h=ac.createGain(),g=ac.createGain(),lfo=ac.createOscillator(),lg=ac.createGain();
      var nz=ac.createBufferSource(),bp=ac.createBiquadFilter(),ng=ac.createGain();
      o.type='sine'; o2.type='sine'; h.gain.value=.13;
      var total=0; notes.forEach(function(n){total+=n.d});
      var tt=t;
      notes.forEach(function(n,i){
        if(i===0){ o.frequency.setValueAtTime(n.f,tt); o2.frequency.setValueAtTime(n.f*2,tt) }
        else{
          var p=notes[i-1].f;
          o.frequency.setValueAtTime(p,tt-.03); o.frequency.exponentialRampToValueAtTime(n.f,tt+.14);
          o2.frequency.setValueAtTime(p*2,tt-.03); o2.frequency.exponentialRampToValueAtTime(n.f*2,tt+.14);
          g.gain.setValueAtTime(vol,tt-.05); g.gain.linearRampToValueAtTime(vol*.7,tt+.02); g.gain.linearRampToValueAtTime(vol,tt+.16);
        }
        tt+=n.d;
      });
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.16);
      g.gain.setValueAtTime(vol,t+total-.15); g.gain.linearRampToValueAtTime(0,t+total+.5);
      lfo.frequency.value=5; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(9,t+1.2);
      lfo.connect(lg); lg.connect(o.detune); lg.connect(o2.detune);
      o.connect(g); o2.connect(h); h.connect(g);
      nz.buffer=breath(); nz.loop=true; bp.type='bandpass'; bp.frequency.value=2600; bp.Q.value=.8; ng.gain.value=vol*.22;
      nz.connect(bp); bp.connect(ng); ng.connect(g);
      g.connect(bus);
      var e=t+total+.7; o.start(t);o2.start(t);lfo.start(t);nz.start(t); o.stop(e);o2.stop(e);lfo.stop(e);nz.stop(e);
    }
    var FL=[[3,2,1],[5,4,3,2,1],[1,2,3,5,4,3],[4,3,4,2,1],[2,3,5,7,5,4,3],[3,4,5,4,3,2,1],[1,3,2,4,3,5]];
    function plan(){
      var now=ac.currentTime;
      while(tanT<now+2.5){
        var fr=[SA*.75,SA,SA,SA/2][tanI%4]; tanI++;
        play(pluck(fr,4.5,.9992),fr,tanT,.42); tanT+=1.2;
      }
      while(melT<now+2.5){
        if(mode==='sitar'){
          var starts=[1,2,3,5], idx=starts[Math.random()*4|0], n=5+(Math.random()*3|0), t=melT;
          for(var i=0;i<n;i++){
            sitar(SA*2*SEQ[idx],t,.3);
            t+=Math.random()<.3?.23:.5;
            var tail=i>=n-3, steps=tail?[-2,-1,-1,0]:[-2,-1,1,1,2,1];
            idx=Math.max(0,Math.min(11,idx+steps[Math.random()*steps.length|0]));
          }
          sitar(SA*2,t,.35); t+=1.6;
          melT=t+Math.random()*.8; mode='flute';
        } else {
          var ph=FL[Math.random()*FL.length|0], tt=melT, notes=ph.map(function(ix){return {f:SA*4*SEQ[ix],d:1.5+Math.random()*1.3}});
          bansuri(notes,tt,.13);
          var tot=0; notes.forEach(function(n){tot+=n.d});
          melT=tt+tot+1+Math.random()*1.5; mode=Math.random()<.22?'sitar':'flute';
        }
      }
    }
    return {
      get playing(){return playing},
      start:function(){
        if(!ac && !build()) return false;
        try{ac.resume()}catch(e){}
        if(playing) return true;
        playing=true; newBus(); var n=ac.currentTime;
        tanT=n+.2; melT=n+3; mode='flute'; tanI=0; plan(); timer=setInterval(plan,500);
        master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value,n); master.gain.linearRampToValueAtTime(.95,n+3);
        return true;
      },
      stop:function(){
        if(!playing) return; playing=false; clearInterval(timer);
        var n=ac.currentTime; master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value,n); master.gain.linearRampToValueAtTime(0,n+.5);
        var old=bus; setTimeout(function(){try{old.disconnect()}catch(e){} if(!playing) ac.suspend()},650);
      },
      pauseHidden:function(){ if(playing&&ac) ac.suspend() },
      resumeVisible:function(){ if(playing&&ac) ac.resume() }
    };
  })();
  /* Music source, in order: SoundCloud player (SC_URL), a music.mp3 next to this page, then the built-in music. */
  var SC_URL=window.INVITE_SC_URL||'';
  var Cloud={w:null,ready:false,on:false,frame:null,synth:false,
    init:function(){
      if(this.frame) return; var self=this;
      var f=document.createElement('iframe'); f.id='sc'; f.allow='autoplay'; f.title='Chanakya, Rishab Rikhiram Sharma, on SoundCloud';
      f.src='https://w.soundcloud.com/player/?url='+encodeURIComponent(SC_URL)+'&auto_play=true&hide_related=true&show_comments=false&show_teaser=false&visual=false';
      document.body.appendChild(f); this.frame=f;
      var sc=document.createElement('script'); sc.src='https://w.soundcloud.com/player/api.js';
      sc.onload=function(){
        try{
          self.w=window.SC.Widget(f);
          self.w.bind(window.SC.Widget.Events.READY,function(){ self.ready=true; if(self.synth){Music.stop();self.synth=false} if(self.on) self.w.play() });
          self.w.bind(window.SC.Widget.Events.FINISH,function(){ if(self.on){self.w.seek(0);self.w.play()} });
        }catch(e){}
      };
      document.head.appendChild(sc);
      setTimeout(function(){ if(!self.ready && self.on){ self.synth=true; Music.start() } },9000);
    }};
  var Player=(function(){
    var el=null,on=false;
    if(!SC_URL){ try{ fetch('music.mp3',{method:'HEAD'}).then(function(r){
      if(r.ok){ el=new Audio('music.mp3'); el.loop=true; el.volume=.85; if(on){Music.stop(); el.play().catch(function(){})} }
    }).catch(function(){}) }catch(e){} }
    return {
      get playing(){return on},
      start:function(){
        on=true;
        if(SC_URL){ Cloud.on=true; Cloud.init(); if(Cloud.ready) Cloud.w.play(); return true }
        if(el){ el.play().catch(function(){}); return true } return Music.start() },
      stop:function(){ on=false; if(SC_URL){ Cloud.on=false; if(Cloud.ready) Cloud.w.pause() } if(el) el.pause(); Music.stop() },
      hidden:function(){ Music.pauseHidden() },
      visible:function(){ if(el&&on) el.play().catch(function(){}); Music.resumeVisible() }
    };
  })();

  document.addEventListener('visibilitychange',function(){ document.hidden?Player.hidden():Player.visible() });
  window.InviteMusic=Player;
})();
