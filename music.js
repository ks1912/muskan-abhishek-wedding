/* Background music for the invitation: SoundCloud player if window.INVITE_SC_URL is set, else music.mp3, else built-in classical music. */
(function(){
  var Music=(function(){
    /* Festive baraat-style wedding music made in the browser: dhol and tabla rhythm, shehnai and bansuri lead, harmonium drone. */
    var ac,master,bus,playing=false,timer=null,nextT=0,step=0,bar=0,noiseBuf=null;
    var BPM=112, S16=60/BPM/4, KEY=392;               // lead Sa = G4
    var R={S:1,R:9/8,G:5/4,M:4/3,P:3/2,D:5/3,N:15/8,S2:2,R2:9/4,G2:5/2};
    var BARS=[   // [step, degree, length in 16ths]
      [[0,'S',2],[2,'G',2],[4,'P',3],[7,'G',1],[8,'R',2],[10,'G',2],[12,'S',4]],
      [[0,'P',2],[2,'D',2],[4,'P',2],[6,'G',2],[8,'P',3],[11,'G',1],[12,'R',2],[14,'G',2]],
      [[0,'G',2],[2,'P',2],[4,'D',2],[6,'S2',2],[8,'D',2],[10,'P',2],[12,'G',2],[14,'R',2]],
      [[0,'S2',3],[3,'N',1],[4,'D',2],[6,'P',2],[8,'G',3],[11,'R',1],[12,'S',4]],
      [[0,'S',1],[1,'R',1],[2,'G',2],[4,'G',1],[5,'P',1],[6,'D',2],[8,'P',2],[10,'G',2],[12,'R',1],[13,'G',1],[14,'S',2]],
      [[0,'D',2],[2,'S2',2],[4,'R2',3],[7,'S2',1],[8,'D',2],[10,'P',2],[12,'G',2],[14,'P',2]]
    ];
    var ENDINGS=[0,3];
    function build(){
      var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
      ac=new AC(); master=ac.createGain(); master.gain.value=0;
      var comp=ac.createDynamicsCompressor(); comp.threshold.value=-20; comp.knee.value=18; comp.ratio.value=5; comp.attack.value=.003; comp.release.value=.2;
      master.connect(comp); comp.connect(ac.destination);
      var dry=ac.createGain(); dry.gain.value=.9; dry.connect(master);
      var conv=ac.createConvolver(); var sr=ac.sampleRate,n=sr*1.6|0,ib=ac.createBuffer(2,n,sr);
      for(var c=0;c<2;c++){var d=ib.getChannelData(c);for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.8)}
      conv.buffer=ib; var wet=ac.createGain(); wet.gain.value=.28; conv.connect(wet); wet.connect(master);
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
    function bass(t,v){
      var o=ac.createOscillator(),g=ac.createGain(); o.type='sine';
      o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(58,t+.14);
      env(g,t,.004,v,.42); o.connect(g); g.connect(bus); o.start(t); o.stop(t+.5);
      noise(t,.05,'lowpass',900,.7,v*.5);
    }
    function treble(t,v,sharp){
      noise(t,.09,'bandpass',sharp?2700:1700,1.2,v);
      var o=ac.createOscillator(),g=ac.createGain(); o.type='triangle';
      o.frequency.setValueAtTime(sharp?360:300,t); o.frequency.exponentialRampToValueAtTime(220,t+.07);
      env(g,t,.002,v*.45,.1); o.connect(g); g.connect(bus); o.start(t); o.stop(t+.14);
    }
    function tin(t,v){ var o=ac.createOscillator(),g=ac.createGain(); o.type='sine'; o.frequency.value=KEY*1.5; env(g,t,.002,v,.16); o.connect(g); g.connect(bus); o.start(t); o.stop(t+.2) }
    function shake(t,v){ noise(t,.045,'highpass',7000,.5,v) }
    function lead(f,t,steps,v){
      var dur=Math.max(.1,steps*S16*.94);
      var o=ac.createOscillator(),o2=ac.createOscillator(),o3=ac.createOscillator();
      var bp=ac.createBiquadFilter(),lp=ac.createBiquadFilter(),g=ac.createGain(),g3=ac.createGain();
      o.type='sawtooth'; o2.type='sawtooth'; o3.type='sine'; o2.detune.value=9;
      [o,o2].forEach(function(x){x.frequency.setValueAtTime(f*.975,t);x.frequency.exponentialRampToValueAtTime(f,t+.05)});
      o3.frequency.value=f;
      bp.type='bandpass'; bp.frequency.value=1700; bp.Q.value=1; lp.type='lowpass'; lp.frequency.value=4200;
      g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.025); g.gain.setValueAtTime(v*.85,t+dur-.05); g.gain.linearRampToValueAtTime(.0001,t+dur+.06);
      g3.gain.setValueAtTime(.0001,t); g3.gain.linearRampToValueAtTime(v*.7,t+.06); g3.gain.setValueAtTime(v*.6,t+dur-.05); g3.gain.linearRampToValueAtTime(.0001,t+dur+.08);
      if(steps>=3){
        var lfo=ac.createOscillator(),lg=ac.createGain(); lfo.frequency.value=5.6; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(14,t+.3);
        lfo.connect(lg); lg.connect(o.detune); lg.connect(o3.detune); lfo.start(t); lfo.stop(t+dur+.2);
      }
      o.connect(bp); o2.connect(bp); bp.connect(lp); lp.connect(g); g.connect(bus); o3.connect(g3); g3.connect(bus);
      var e=t+dur+.2; o.start(t);o2.start(t);o3.start(t); o.stop(e);o2.stop(e);o3.stop(e);
    }
    function drone(t,dur){
      var lp=ac.createBiquadFilter(),g=ac.createGain(); lp.type='lowpass'; lp.frequency.value=650;
      g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(.07,t+.6); g.gain.setValueAtTime(.07,t+dur); g.gain.linearRampToValueAtTime(.0001,t+dur+.7);
      [KEY/4,KEY/4*1.5,KEY/2].forEach(function(f){var o=ac.createOscillator(); o.type='sawtooth'; o.frequency.value=f; o.detune.value=(Math.random()-.5)*8; o.connect(lp); o.start(t); o.stop(t+dur+.8)});
      lp.connect(g); g.connect(bus);
    }
    var BASS={0:1,3:.5,6:.6,8:1,11:.5,14:.6}, TREB={2:.7,4:.95,7:.5,10:.7,12:.95,15:.5};
    function plan(){
      while(nextT<ac.currentTime+1.4){
        var s=step%16, t=nextT, fill=(bar%4===3);
        if(s===0){
          if(bar%4===0) drone(t,4*16*S16);
          var pat= (bar%4===3)? ENDINGS[Math.random()*2|0] : (bar%4===2? 4 : (Math.random()*BARS.length|0));
          if(bar<1) pat=0;
          BARS[pat].forEach(function(n){ lead(KEY*R[n[1]],t+n[0]*S16,n[2],.17) });
        }
        if(BASS[s]) bass(t,.95*BASS[s]);
        if(TREB[s]) treble(t,.5*TREB[s],s===4||s===12);
        if(s===5||s===13) tin(t,.12);
        if(s%2===0) shake(t,s%4===2?.16:.09);
        if(fill&&s>=12){ treble(t,.55,true); if(s===12) bass(t,1) }
        nextT+=S16; step++; if(s===15) bar++;
      }
    }
    return {
      get playing(){return playing},
      start:function(){
        if(!ac && !build()) return false;
        try{ac.resume()}catch(e){}
        if(playing) return true;
        playing=true; newBus(); step=0; bar=0; nextT=ac.currentTime+.15; plan(); timer=setInterval(plan,300);
        var n=ac.currentTime; master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value,n); master.gain.linearRampToValueAtTime(1.6,n+.8);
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
