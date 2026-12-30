/* A short original score performed with Web Audio. No network or samples. */
'use strict';
const score = (() => {
  let ctx, bus, echo, timer, enabled=false, step=0;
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
  function note(hz,when,length,level=.2,type='sine',drop=1,soft=.015) {
    const t=ctx.currentTime+when;
    const osc=ctx.createOscillator(), amp=ctx.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(hz*drop,t+Math.min(length*.6,.22));
    amp.gain.setValueAtTime(.0001,t);
    amp.gain.exponentialRampToValueAtTime(level,t+soft);
    amp.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(amp);
    amp.connect(bus);
    amp.connect(echo);
    osc.start(t);
    osc.stop(t+length+.04);
    osc.onended=()=>{osc.disconnect();amp.disconnect()};
  }
  function strike(hz,delay=0,level=.18){
    note(hz,delay,1.8,level);
    note(hz*2.016,delay,.64,level*.18,'triangle');
    note(hz*3.93,delay,.25,level*.08);
  }
  const phrases=[[0,7,12,10],[3,7,5],[0,-5,0,3,7],[5,3,-2],[7,10,12],[0,3,5,7,3],[0,-5,0],[-2,3,0]];
  function ambient(){
    if(!enabled || document.hidden) return;
    const phrase=phrases[step++%phrases.length];
    const base=step%3?146.83:110;
    note(base/2,0,10,.09,'sine',1,1.2);
    note(base*.75,0,8,.046,'sine',1,.89);
    phrase.forEach((v,i)=>strike(293.66*2**(v/12),[0,1.25,2.1,3.8,4.7][i],.047));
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
      ambient();
    }else ctx.suspend().catch(()=>{});
    return enabled;
  }
  document.addEventListener('visibilitychange',()=>{
    if(!enabled)return;
    clearTimeout(timer);
    if(document.hidden)ctx.suspend().catch(()=>{});
    else {ctx.resume().catch(()=>{});ambient()}
  });
  return {toggle,play,on:()=>enabled};
})();
