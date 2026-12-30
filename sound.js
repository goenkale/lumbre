/* A short original score performed with Web Audio. No network or samples. */
'use strict';
const score = (() => {
  let ctx, bus, echo, music, timer, enabled=false, step=0, polarStep=0;
  function setup() {
    ctx=new AudioContext();
    bus=ctx.createGain();
    bus.gain.value=0.36;
    bus.connect(ctx.destination);
    echo=ctx.createDelay();
    echo.delayTime.value=.34;
    const tail=ctx.createGain();
    tail.gain.value=.18;
    echo.connect(tail);
    tail.connect(echo);
    tail.connect(bus);
  }
  function note(hz,when,length,level=.2,type='sine',drop=1,soft=.015,out) {
    const t=ctx.currentTime+when;
    const osc=ctx.createOscillator(), amp=ctx.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(hz*drop,t+Math.min(length*.6,.22));
    amp.gain.setValueAtTime(.0001,t);
    amp.gain.exponentialRampToValueAtTime(level,t+soft);
    amp.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(amp);
    amp.connect(out||bus);
    if(!out)amp.connect(echo);
    osc.start(t);
    osc.stop(t+length+.04);
    osc.onended=()=>{osc.disconnect();amp.disconnect()};
  }
  function strike(hz,delay=0,level=.18,out){
    note(hz,delay,1.8,level,'sine',1,.015,out);
    note(hz*2.016,delay,.64,level*.18,'triangle',1,.015,out);
    note(hz*3.93,delay,.25,level*.08,'sine',1,.015,out);
  }
  const phrases=[[0,7,12,10],[3,7,5],[0,-5,0,3,7],[5,3,-2],[7,10,12],[0,3,5,7,3],[0,-5,0],[-2,3,0]];
  // The fjord alternates long, slightly detuned tones and a distant plucked reply.
  const aurora=[
    [0,7,12,14,9],[5,12,9,7],[0,7,2,0],[9,9,7,2],
    [5,0,7,9,12],[0,14,12,7],[7,9,14,19,14],[0,12,7,0]
  ];
  function fjord(){
    const [root,...melody]=aurora[polarStep++%aurora.length];
    const hz=n=>146.83*2**(n/12);
    note(hz(root-12),0,13,.078,'sine',1,1.8,music);
    note(hz(root-5),.55,11,.037,'sine',1,2.1,music);
    melody.forEach((v,i)=>{
      const t=[.2,2.45,3.8,6.1][i], pitch=hz(v);
      note(pitch,t,5,.048,'sine',1,.63,music);
      note(pitch*1.003,t+.1,4.8,.019,'sine',1,.88,music);
      if(i===melody.length-1)strike(pitch*2,t+1.4,.03,music);
    });
    timer=setTimeout(ambient,12600+Math.random()*4900);
  }
  function changeScene(){
    if(!enabled)return;
    clearTimeout(timer);
    if(music)music.gain.setTargetAtTime(0,ctx.currentTime,.2);
    music=ctx.createGain();
    music.connect(bus);
    music.connect(echo);
    ambient();
  }
  function ambient(){
    if(!enabled || document.hidden) return;
    if(document.body.dataset.chapter==='aurora')return fjord();
    const phrase=phrases[step++%phrases.length];
    const base=step%3?146.83:110;
    note(base/2,0,10,.09,'sine',1,1.2,music);
    note(base*.75,0,8,.046,'sine',1,.89,music);
    phrase.forEach((v,i)=>strike(293.66*2**(v/12),[0,1.25,2.1,3.8,4.7][i],.047,music));
    timer=setTimeout(ambient,8500+Math.random()*4900);
  }
  function play(action,i=0) {
    if(!enabled||document.hidden) return;
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
    if(action==='place'){
      note(280,0,.2,.3,'sine',.37);
      strike([293.66,349.23,440,523.25][i],.04,.12);
    }else if(action==='tap') note(510,0,.115,.12,'sine',.46);
    else if(action==='danger') note(130,0,.5,.36,'sine',.48);
    else{
      const tones={explore:[146.83,220,293.66],camp:[196,293.66,392],fire:[220,293.66,349.23,440],
        rescue:[146.83,220,329.63,440,587.33],
        won:[146.83,220,293.66,349.23,440,587.33,880],lost:[293.66,220,174.61,146.83]};
      (tones[action]||[220]).forEach((hz,j)=>strike(hz,j*.19));
    }
  }
  function toggle() {
    if(!ctx) setup();
    enabled=!enabled;
    clearTimeout(timer);
    if(enabled){
      ctx.resume().catch(()=>{});
      changeScene();
    }else ctx.suspend().catch(()=>{});
    return enabled;
  }
  document.addEventListener('visibilitychange',()=>{
    if(!enabled)return;
    clearTimeout(timer);
    if(document.hidden)ctx.suspend().catch(()=>{});
    else {ctx.resume().catch(()=>{});changeScene()}
  });
  return {toggle,play,changeScene,on:()=>enabled};
})();
