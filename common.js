/* Shared invitation details: schedule, calendar links, countdown, guest greeting. */
(function(){
  var WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var LOC1={name:'Varahi Farm Stay',area:'Moinabad',map:'https://maps.app.goo.gl/55dwmwPLMApL9hwa9?g_st=ic'};
  var LOC2={name:'Shubham Palace',area:'Narsingi',map:'https://maps.app.goo.gl/9onUYwdqpF9smVzV6?g_st=ic'};
  var GROUPS=[
    {label:'13',loc:LOC1,events:[
      {name:'Mehendi',time:'1 pm onwards',quote:'Hands painted with love, hearts full of joy!',slots:[{d:13,s:'130000',e:'180000'}]},
      {name:'Starry Night',time:'7 pm onwards',quote:'Let the music play, the lights shine!',slots:[{d:13,s:'190000',e:'230000'}]}]},
    {label:'14',loc:LOC1,events:[
      {name:'Haldi Ceremony',time:'11 am onwards',quote:'A little haldi, a lot of love!',slots:[{d:14,s:'110000',e:'140000'}]}]},
    {label:'15',loc:LOC2,events:[
      {name:'Wedding Ceremony',time:'8 pm onwards',quote:'Two hearts, seven sacred vows!',slots:[{d:15,s:'200000',ed:16,e:'060000'}]}]}
  ];
  function dstr(d){return '202702'+(d<10?'0'+d:d)}
  function gcal(title,dates,details,loc,tz){
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(title)+'&dates='+dates
      +(tz?'&ctz=Asia%2FKolkata':'')+'&details='+encodeURIComponent(details)+'&location='+encodeURIComponent(loc);
  }
  function slotUrl(ev,sl,loc){
    return gcal(ev.name+' · Muskan & Abhishek',dstr(sl.d)+'T'+sl.s+'/'+dstr(sl.ed||sl.d)+'T'+sl.e,
      ev.quote+' With love, Sharma Family. Directions: '+loc.map,loc.name+', '+loc.area,true);
  }
  var allUrl=gcal('Muskan & Abhishek’s Wedding Celebrations','20270213/20270216',
    'Mehendi and Starry Night on 13 Feb, Haldi on 14 Feb, Wedding Ceremony on 15 Feb. With love, Sharma Family.',
    'Varahi Farm Stay, Moinabad and Shubham Palace, Narsingi',false);
  function countdown(cb){
    var target=new Date('2027-02-13T00:00:00+05:30').getTime();
    function t(){
      var ms=target-Date.now();
      if(ms<=0){cb({d:0,h:0,m:0,s:0,done:true});return}
      var s=Math.floor(ms/1000);
      cb({d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60,done:false});
    }
    t(); setInterval(t,1000);
  }
  function guest(){
    var h=''; try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}
    if(!/^[A-Za-z][A-Za-z-]{0,40}$/.test(h)) return '';
    return h.split('-').filter(Boolean).map(function(w){return w[0].toUpperCase()+w.slice(1).toLowerCase()}).join(' ');
  }
  function pad(n){return n<10?'0'+n:''+n}
  function shareLink(){
    return 'https://wa.me/?text='+encodeURIComponent('You are invited to Muskan & Abhishek’s wedding celebrations, 13 to 15 February 2027. With love, Sharma Family. '+location.href.split('#')[0]);
  }
  function copy(t,el,done){
    function fb(){try{var ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();var ok=document.execCommand('copy');document.body.removeChild(ta);el.textContent=ok?done:'Copy the link from your address bar.'}catch(e){el.textContent='Copy the link from your address bar.'}}
    try{ if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){el.textContent=done},fb)} else fb() }catch(e){fb()}
  }
  window.Invite={WD:WD,GROUPS:GROUPS,slotUrl:slotUrl,allUrl:allUrl,countdown:countdown,guest:guest,pad:pad,shareLink:shareLink,copy:copy,
    weekday:function(d){return WD[new Date(Date.UTC(2027,1,d)).getUTCDay()]}};
})();
