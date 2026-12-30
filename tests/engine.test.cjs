const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../engine.js');
const journey=require('./journey.json');

function assign(g,plan) {
  plan.forEach((v,i)=>assert.ok(E.assign(g,i,v)));
}
function roundTrip(g){
  assert.deepEqual(E.restore(E.snapshot(g)),g);
}
function visitCamp(g,plan=[0,1,2,2],option=0) {
  assign(g,plan);
  assert.ok(E.explore(g));
  assert.ok(E.choose(g,option));
  assert.equal(g.phase,'camp');
}

test('territorios únicos, máximo de dos y decisiones reversibles',()=>{
  const g=E.create();
  assert.equal(E.assign(g,2,4),false);
  assert.equal(E.assign(g,-1,0),false);
  assign(g,[0,0]);
  assert.equal(E.assign(g,2,0),false);
  assert.equal(E.explore(g),false);
  assert.equal(E.assign(g,1,-1),true);
  assert.equal(g.current,1);
  assign(g,[0,1,2,2]);
  assert.deepEqual(E.expedition(g).delta,{f:4,w:3,s:3,h:0});
  assert.equal(E.assign(g,3,3),true);
  assert.deepEqual(E.expedition(g).delta,{f:6,w:4,s:3,h:-1});
  assert.equal(E.expedition(g).visits.length,4);
});
test('el guardián cubre cualquier peligro y cada territorio paga una sola vez',()=>{
  const g=E.create();
  g.cards[2].risk=2;
  assign(g,[0,1,3,2]);
  assert.equal(E.yieldAt(g,2).hit,0);
  assert.equal(E.yieldAt(g,3).hit,1);
  E.assign(g,3,3);
  assert.equal(E.yieldAt(g,3).hit,0);
  assert.deepEqual(E.yieldAt(g,3).gain,{f:2,w:1});
});
test('no se puede cobrar dos veces ni saltar de fase',()=>{
  const g=E.create();
  assert.ok(!E.choose(g,0)&&!E.camp(g,'fire'));
  assign(g,[0,1,2,3]); E.explore(g);
  assert.ok(!E.assign(g,1,2)&&!E.explore(g)&&!E.choose(g,7));
  const funds={...g.bag};
  assert.ok(E.choose(g,1));
  assert.deepEqual(g.bag,{...funds,f:funds.f-4,w:funds.w-1});
  assert.ok(!E.choose(g,0)&&!E.camp(g,'inexistente'));
  assert.ok(E.camp(g,'fire'));
  assert.equal(g.lit,1);
  assert.ok(!E.camp(g,'rest'));
});
test('el territorio en reserva incrementa solo el recurso principal, hasta dos',()=>{
  const g=E.create(0);
  for(let i=1;i<=3;i++){
    g.bag.h=5;g.bag.f=30;g.bag.w=30;
    visitCamp(g,[0,1,2,2],1);
    E.camp(g,'rest');
    assert.equal(g.cards[3].art,3);
    assert.deepEqual(g.cards[3].gain,{f:2+Math.min(i,2),w:1});
  }
});
test('escasez nocturna, curación y límite de salud',()=>{
  const g=E.create();
  g.bag={f:3,w:0,s:0,h:4};
  assert.deepEqual(E.afterNight(g),{bag:{f:0,w:0,s:0,h:2},loss:2,cost:{f:4,w:1}});
  assert.equal(E.afterNight(g,{h:5}).bag.h,3);
  assert.equal(g.bag.h,4);
  g.gear=['shelter','dryer'];
  assert.deepEqual(E.nightCost(g),{f:3,w:0});
  assert.equal(E.afterNight(g).loss,0);
});
test('mejoras permanentes y límites de construcción',()=>{
  const g=E.create();
  visitCamp(g);
  assert.ok(E.camp(g,'axe'));
  assign(g,[0,1,2,3]);
  const w=E.expedition(g).delta.w;
  g.gear=[];
  assert.equal(E.expedition(g).delta.w,w-1);
  g.gear=['axe'];
  g.bag={h:5,f:20,w:20,s:20};
  g.cards.forEach(c=>c.risk=0);
  E.explore(g); E.choose(g,0);
  assert.equal(E.canCamp(g,'axe'),false);
  g.bag.s=0;
  assert.equal(E.camp(g,'fire'),false);
  assert.equal(E.camp(g,'rest'),true);
  assert.ok(g.bag.h<=5);
});
test('victoria reproducible, encuentros encadenados y restauración en todas las fases',()=>{
  const g=E.create(1,'LUMBRE');
  for(const [plan,index,camp] of journey){
    roundTrip(g);
    assign(g,plan);
    roundTrip(g);
    assert.ok(E.explore(g)); roundTrip(g);
    assert.ok(E.choose(g,index)); roundTrip(g);
    assert.ok(E.camp(g,camp)); roundTrip(g);
  }
  assert.ok(g.flags.wolf);
  assert.ok(g.seen.includes('kinship'));
  assert.equal(g.phase,'won');
  assert.equal(g.day,7);
  assert.equal(g.lit,3);
  assert.equal(g.history.length,7);
  assert.equal(E.camp(g,'rest'),false);
});
test('un viaje se pierde por heridas, escasez o tiempo agotado',()=>{
  const g=E.create();
  g.bag.h=1;assign(g,[0,1,2,3]);E.explore(g);
  assert.equal(g.reason,'wild');
  const g2=E.create();
  assign(g2,[0,1,2,2]);E.explore(g2);
  g2.bag={f:0,w:0,h:1,s:0};
  assert.equal(E.choose(g2,0),false);
  E.choose(g2,1);
  assert.equal(g2.reason,'night');
  const g3=E.create();
  visitCamp(g3);
  g3.day=6;
  assert.ok(E.urgent(g3));
  E.camp(g3,'rest');
  assert.equal(g3.reason,'time');
});
test('es posible ganar la última noche y no se gana sin encender la última señal',()=>{
  for(const id of ['fire','rest']){
    const g=E.create();
    visitCamp(g);
    g.day=E.lastDay(g);
    g.lit=2;g.bag.s=g.bag.w=15;
    E.camp(g,id);
    assert.equal(g.reason,id==='fire'?'light':'snow');
  }
});
test('un guardado dañado o manipulado se descarta',()=>{
  for(const text of ['','{}',null,'[',JSON.stringify({seed:'<b>',mode:1,v:1,turns:[{}]})])
    assert.equal(E.restore(text),null);
  const data=JSON.parse(E.snapshot(E.create()));
  data.turns[0].plan=[0,0,0,0];
  assert.equal(E.restore(JSON.stringify(data)),null);
});
test('900 travesías con distintos repartos, sin bloqueos ni recursos negativos',()=>{
  for(let i=0;i<900;i++){
    const g=E.create(i%3,'V'+i);
    for(let d=0;d<9&&g.phase==='plan';d++){
      const plans=[[0,1,2,3],[0,1,2,2],[0,1,1,2],[3,1,2,0],[3,3,1,2],[2,1,2,1]];
      assign(g,plans[(i*7+d)%plans.length]);
      const forecast=g.forecast;
      assert.ok(E.explore(g));
      if(g.phase==='event'){
        const ev=E.events[g.report.event];
        const k=ev.options.findIndex(o=>E.canChoose(g,o));
        assert.ok(k>=0);assert.ok(E.choose(g,k));
      }
      if(g.phase==='camp'){
        E.camp(g,E.canCamp(g,'fire')?'fire':'rest');
        if(g.phase==='plan')assert.equal(g.sky,forecast);
      }
      assert.ok(Object.values(g.bag).every(n=>Number.isInteger(n)&&n>=0));
      assert.ok(g.bag.h<=5);
      assert.equal(new Set(g.seen).size,g.seen.length);
    }
    assert.ok(['won','lost'].includes(g.phase));
    assert.ok(g.day<=E.lastDay(g));
    roundTrip(g);
  }
});

const aurora=require('./aurora.json');
const fjord=()=>E.create(1,'AURORA','aurora');

test('un viaje guardado en la primera versión se retoma en el valle',()=>{
  const g=E.create(1,'LUMBRE');
  for(const [plan,index,camp] of journey.slice(0,4)){
    visitCamp(g,plan,index);assert.ok(E.camp(g,camp));
  }
  assign(g,[2,1]);
  const old=JSON.parse(E.snapshot(g));
  delete old.chapter;
  assert.deepEqual(E.restore(JSON.stringify(old)),g);
  for(const chapter of ['aurora','constructor',null,[],{}]){
    assert.equal(E.restore(JSON.stringify({...old,chapter})),null);
  }
});
test('dos personas en un rastro dan una sola huella y un oficio exige completar el rastro',()=>{
  const g=fjord();
  assert.deepEqual(g.marked,[1,3]);
  assert.equal(E.daysNeeded(g),5);
  assign(g,[0,1,1,2]);
  assert.equal(E.expedition(g).tracks,1);
  assert.equal(g.clues,0);
  E.explore(g); E.choose(g,1);
  assert.equal(g.clues,1);
  assert.ok(E.canPay(g.bag,E.goal(g).cost));
  for(const id of ['nets','sled','knap','salve','rescue','fire'])assert.equal(E.camp(g,id),false);
  assert.ok(E.camp(g,'rest'));
  assert.equal(g.clues,1);
  assert.equal(g.marked.length,1);
  roundTrip(g);
});
test('los rescates cobran el coste una vez y aumentan el consumo desde la siguiente noche',()=>{
  for(const craft of ['nets','sled']){
    const g=fjord();
    visitCamp(g,aurora[0][0]);
    const oldCost=E.nightCost(g),{f,w,s,h}=g.bag;
    for(const id of ['fire','salve','knap','rescue'])assert.equal(E.canCamp(g,id),false);
    assert.ok(E.camp(g,craft));
    assert.deepEqual(g.bag,{f,w:w-4,s:s-3,h});
    assert.equal(g.lit,1);
    assert.deepEqual(g.allies,[craft]);
    assert.equal(g.clues,0);
    assert.equal(E.nightCost(g,0).f,oldCost.f+1);
    assert.equal(E.camp(g,craft),false);
    roundTrip(g);
  }
  const valley=E.create();
  visitCamp(valley);
  assert.equal(E.canCamp(valley,'nets'),false);
});
test('nasas, trineos, talla y bálsamo se combinan con equipo y cuervo',()=>{
  const g=fjord();
  assign(g,[0,1,2,3]);
  const solo=E.expedition(g);
  assert.equal(solo.harm,2);
  g.allies=['nets','salve'];
  const aided=E.expedition(g);
  assert.equal(aided.delta.f,solo.delta.f+2);
  assert.equal(aided.harm,0);
  g.allies=['sled','knap'];
  g.flags.raven=true;
  const trade=E.expedition(g);
  assert.equal(trade.harm,1);
  assert.equal(trade.delta.s,solo.delta.s+2);
  assert.equal(trade.delta.w,solo.delta.w);
  E.assign(g,1,0);E.assign(g,3,2);
  assert.equal(E.expedition(g).delta.w,2);
  g.gear=['axe'];
  assert.equal(E.expedition(g).delta.w,3);
  E.assign(g,0,1);E.assign(g,1,1);
  g.allies=['nets','salve'];
  assert.equal(E.expedition(g).delta.f,0);
});
test('la última ventana de rescate incluye los días necesarios para hallar las huellas',()=>{
  for(const id of ['rest','nets']){
    const g=fjord();
    visitCamp(g,aurora[0][0]);
    g.day=4;
    assert.ok(E.urgent(g));
    assert.ok(E.camp(g,id));
    assert.equal(g.phase,id==='rest'?'lost':'plan');
    if(id==='rest')assert.equal(g.reason,'time');
    else assert.equal(E.daysNeeded(g),4);
  }
});
test('tres rescates en seis jornadas, con regresos del cuervo y del zorro y guardado entre decisiones',()=>{
  const g=fjord();
  for(const [plan,index,camp] of aurora){
    roundTrip(g);assign(g,plan);roundTrip(g);
    assert.ok(E.explore(g));roundTrip(g);
    assert.ok(E.choose(g,index));roundTrip(g);
    assert.ok(E.camp(g,camp));roundTrip(g);
  }
  assert.equal(g.phase,'won');
  assert.equal(g.day,6);assert.equal(g.lit,3);assert.equal(g.bag.h,5);
  assert.equal(g.gear.length,2);
  assert.deepEqual(g.allies,['nets','salve']);
  assert.ok(g.seen.includes('return')&&g.seen.includes('burrow'));
  assert.equal(E.daysNeeded(g),0);
  assert.equal(E.camp(g,'rescue'),false);
  const tampered=JSON.parse(E.snapshot(g));
  tampered.turns[0].camp='rescue';
  assert.equal(E.restore(JSON.stringify(tampered)),null);
});
test('900 viajes al fiordo con rastros, encuentros y guardados reproducibles',()=>{
  for(let i=0;i<900;i++){
    const g=E.create(i%3,'N'+i,'aurora');
    while(g.phase==='plan'){
      assert.ok(g.day<=E.lastDay(g));
      assert.equal(new Set(g.marked).size,g.marked.length);
      assert.equal(g.marked.length,Math.min(2,E.goal(g).tracks-g.clues));
      const routes=[[0,1,2,3],[2,1,2,3],[0,1,2,0],[0,1,2,2],[0,1,2,1]];
      assign(g,routes[(i+g.day)%routes.length]);
      const prev=g.clues;
      assert.ok(E.explore(g));
      assert.equal(g.clues,prev+g.report.tracks);
      assert.ok(g.clues<=E.goal(g).tracks);
      if(g.phase==='event'){
        const options=E.events[g.report.event].options;
        const ix=options.findIndex(o=>E.canChoose(g,o));
        assert.ok(ix>=0&&E.choose(g,ix));
      }
      if(g.phase==='camp'){
        const ids=E.goal(g).gifts;
        const id=ids[i%ids.length];
        assert.ok(E.camp(g,E.canCamp(g,id)?id:'rest'));
      }
      assert.equal(new Set(g.seen).size,g.seen.length);
      assert.ok(Object.values(g.bag).every(n=>Number.isInteger(n)&&n>=0));
    }
    assert.ok(['won','lost'].includes(g.phase));
    roundTrip(g);
  }
});
