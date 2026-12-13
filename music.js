/* Background music for the invitation: SoundCloud player if window.INVITE_SC_URL is set, else music.mp3, else built-in classical music. */
(function(){
  var Music=(function(){
    /* Krishna-bhajan style music made in the browser: flowing bansuri flute in raga Bhoopali, tabla (keherwa), manjira, harmonium drone. */
    var ac,master,bus,playing=false,timer=null,nextT=0,step=0,bar=0,noiseBuf=null,prevF=0;
    var BPM=96, S16=60/BPM/4, KEY=392;                  // flute Sa = G4
    var R={S:1,R:9/8,G:5/4,P:3/2,D:5/3,S2:2,R2:9/4,G2:5/2};
    var BARS=[   // [step, degree, length in 16ths]
      [[0,'S',4],[4,'R',2],[6,'G',2],[8,'P',4],[12,'G',2],[14,'R',2]],
      [[0,'G',3],[3,'P',1],[4,'D',4],[8,'P',2],[10,'G',2],[12,'R',2],[14,'S',2]],
      [[0,'P',2],[2,'D',2],[4,'S2',4],[8,'D',2],[10,'P',2],[12,'G',4]],
      [[0,'R',2],[2,'G',2],[4,'P',2],[6,'D',2],[8,'S2',3],[11,'D',1],[12,'P',4]],
      [[0,'S2',4],[4,'D',2],[6,'P',2],[8,'G',2],[10,'R',2],[12,'S',4]],
      [[0,'G',2],[2,'P',2],[4,'D',2],[6,'S2',2],[8,'R2',4],[12,'S2',2],[14,'D',2]]
    ];
    var ENDINGS=[4,0];
    function build(){
      var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
      ac=new AC(); master=ac.createGain(); master.gain.value=0;
      var comp=ac.createDynamicsCompressor(); comp.threshold.value=-20; comp.knee.value=18; comp.ratio.value=4; comp.attack.value=.003; comp.release.value=.25;
      master.connect(comp); comp.connect(ac.destination);
      var dry=ac.createGain(); dry.gain.value=.85; dry.connect(master);
      var conv=ac.createConvolver(); var sr=ac.sampleRate,n=sr*2.2|0,ib=ac.createBuffer(2,n,sr);
      for(var c=0;c<2;c++){var d=ib.getChannelData(c);for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}
      conv.buffer=ib; var wet=ac.createGain(); wet.gain.value=.4; conv.connect(wet); wet.connect(master);
      master._dry=dry; master._conv=conv;
      var nb=ac.createBuffer(1,sr*2,sr),nd=nb.getChannelData(0); for(var j=0;j<nd.length;j++) nd[j]=Math.random()*2-1; noiseBuf=nb;
      return true;
    }
    function newBus(){bus=ac.createGain(); bus.connect(master._dry); bus.connect(master._conv)}
    function env(g,t,a,peak,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
    function noise(t,dur,type,freq,q,peak,att){
      var n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
      n.buffer=noiseBuf; f.type=type; f.frequency.value=freq; f.Q.value=q;
      env(g,t,att||.002,peak,dur); n.connect(f); f.connect(g); g.connect(bus); n.start(t,Math.random()*1.5); n.stop(t+dur+.05);
    }
    function bayan(t,v){      // tabla bass drum
      var o=ac.createOscillator(),g=ac.createGain(); o.type='sine';
      o.frequency.setValueAtTime(130,t); o.frequency.exponentialRampToValueAtTime(72,t+.18);
      env(g,t,.004,v,.5); o.connect(g); g.connect(bus); o.start(t); o.stop(t+.6);
    }
    function dayan(t,v,ring){ // tabla treble drum
      var o=ac.createOscillator(),g=ac.createGain(); o.type='sine'; o.frequency.setValueAtTime(KEY*1.12,t); o.frequency.exponentialRampToValueAtTime(KEY*1.05,t+.12);
      env(g,t,.002,v*(ring?1:.7),ring?.28:.1); o.connect(g); g.connect(bus); o.start(t); o.stop(t+.35);
      noise(t,.04,'bandpass',2400,1.5,v*.5);
    }
    function manjira(t,v){    // finger cymbals
      [3100,4700].forEach(function(f){var o=ac.createOscillator(),g=ac.createGain(); o.type='sine'; o.frequency.value=f; env(g,t,.001,v,.3); o.connect(g); g.connect(bus); o.start(t); o.stop(t+.35)});
    }
    function flute(f,t,steps,v){
      var dur=Math.max(.12,steps*S16*.98);
      var o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),h=ac.createGain();
      o.type='sine'; o2.type='sine'; h.gain.value=.12;
      if(prevF&&Math.abs(Math.log(f/prevF))<.5){ o.frequency.setValueAtTime(prevF,t); o.frequency.exponentialRampToValueAtTime(f,t+.1); o2.frequency.setValueAtTime(prevF*2,t); o2.frequency.exponentialRampToValueAtTime(f*2,t+.1) }
      else { o.frequency.setValueAtTime(f,t); o2.frequency.setValueAtTime(f*2,t) }
      prevF=f;
      g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.06); g.gain.setValueAtTime(v*.92,t+dur-.08); g.gain.linearRampToValueAtTime(.0001,t+dur+.14);
      if(steps>=3){
        var lfo=ac.createOscillator(),lg=ac.createGain(); lfo.frequency.value=5.2; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(11,t+.4);
        lfo.connect(lg); lg.connect(o.detune); lg.connect(o2.detune); lfo.start(t); lfo.stop(t+dur+.2);
      }
      o.connect(g); o2.connect(h); h.connect(g); g.connect(bus);
      var e=t+dur+.2; o.start(t); o2.start(t); o.stop(e); o2.stop(e);
      noise(t,dur,'bandpass',2800,.8,v*.1,.05);   // breath
    }
    function drone(t,dur){
      var lp=ac.createBiquadFilter(),g=ac.createGain(); lp.type='lowpass'; lp.frequency.value=600;
      g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.09,t+.8); g.gain.setValueAtTime(.09,t+dur); g.gain.linearRampToValueAtTime(.0001,t+dur+.9);
      [KEY/4,KEY/4*1.5,KEY/2].forEach(function(f){var o=ac.createOscillator(); o.type='sawtooth'; o.frequency.value=f; o.detune.value=(Math.random()-.5)*8; o.connect(lp); o.start(t); o.stop(t+dur+1)});
      lp.connect(g); g.connect(bus);
    }
    function plan(){
      while(nextT<ac.currentTime+1.4){
        var s=step%16, t=nextT;
        if(s===0){
          if(bar%4===0){ drone(t,4*16*S16); prevF=0 }
          var pat=(bar%4===3)?ENDINGS[Math.random()*2|0]:(Math.random()*BARS.length|0);
          if(bar<1) pat=0;
          BARS[pat].forEach(function(n){ flute(KEY*R[n[1]],t+n[0]*S16,n[2],.3) });
        }
        /* keherwa: dha ge na ti | na ka dhi na, on eighth notes */
        if(s===0){ bayan(t,.9); dayan(t,.35,true) }
        if(s===2) bayan(t,.4);
        if(s===4) dayan(t,.3);
        if(s===6) dayan(t,.2);
        if(s===8) dayan(t,.3,true);
        if(s===10) dayan(t,.14);
        if(s===12){ bayan(t,.7); dayan(t,.32,true) }
        if(s===14) dayan(t,.24);
        if(s%4===0) manjira(t,.05);
        if(s%4===2) manjira(t,.022);
        nextT+=S16; step++; if(s===15) bar++;
      }
    }
    return {
      get playing(){return playing},
      start:function(){
        if(!ac && !build()) return false;
        try{ac.resume()}catch(e){}
        if(playing) return true;
        playing=true; newBus(); step=0; bar=0; prevF=0; nextT=ac.currentTime+.15; plan(); timer=setInterval(plan,300);
        var n=ac.currentTime; master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value,n); master.gain.linearRampToValueAtTime(1.7,n+1);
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
