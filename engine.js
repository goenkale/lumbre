/* Lumbre · Reglas sin DOM. El navegador y las pruebas usan el mismo motor. */
'use strict';
const Lumbre = (() => {
  const north=typeof module!=='undefined'&&module.exports?require('./north.js'):North;
  const chapters={
    valle:{title:'El paso de los mamuts',goal:'Enciende las tres hogueras antes de la gran nevada.'},
    aurora:{title:'Bajo la aurora',goal:'Sigue las huellas y rescata a tres familias antes de que se hiele el fiordo.'}
  };
  const winter=g=>g.chapter==='aurora';
  const members = [
    {name:'Aira', job:'Cazadora', talent:'f', tip:'Consigue 1 de comida extra en los lugares que dan comida.'},
    {name:'Boro', job:'Leñador', talent:'w', tip:'Recoge 1 de leña extra en los lugares que dan leña.'},
    {name:'Ena', job:'Talladora', talent:'s', tip:'Extrae 1 de sílex extra en los lugares que dan sílex.'},
    {name:'Kian', job:'Guardián', talent:'shield', tip:'Evita todas las heridas de su territorio, incluso si va solo.'}
  ];
  const levels = [
    {name:'Sendero', days:9, start:{f:6,w:3,s:2,h:5}, desc:'Un día más y reservas abundantes.'},
    {name:'Travesía', days:8, start:{f:4,w:2,s:1,h:5}, desc:'El viaje clásico, con reservas ajustadas.'},
    {name:'Ventisca', days:7, start:{f:3,w:1,s:1,h:5}, desc:'Más peligros y noches más frías.'}
  ];
  const fires = [
    {name:'El vado', cost:{w:4,s:4}},
    {name:'La garganta', cost:{w:9,s:8}},
    {name:'La cumbre', cost:{w:11,s:10}}
  ];
  const crafts = {
    shelter:{name:'Cortavientos', cost:{w:2,s:2}, tip:'Consume 1 de leña menos cada noche.', icon:'tent'},
    dryer:{name:'Secadero', cost:{w:1,s:2}, tip:'Consume 1 de comida menos cada noche.', icon:'f'},
    pick:{name:'Percutor', cost:{w:2,s:1}, tip:'Gana 1 de sílex si la expedición obtiene sílex.', icon:'s'},
    axe:{name:'Hacha de mano', cost:{s:3}, tip:'Gana 1 de leña si la expedición consigue leña.', icon:'w'}
  };
  const weather = [
    {name:'Despejado', icon:'sun', f:4,w:1},
    {name:'Lluvia', icon:'rain', f:4,w:2},
    {name:'Viento frío', icon:'wind', f:5,w:1},
    {name:'Helada', icon:'snow', f:4,w:3},
    {name:'Niebla', icon:'fog', f:5,w:2}
  ];

  // Each column has a reliable resource. Its terrain and danger change with the day.
  const pools = [
    [
      [0,'Valle del ciervo',{f:3},0,'Los ciervos bajan a beber cuando el sol asoma por la cresta.'],
      [4,'Gran estampida',{f:5},2,'La manada avanza en oleadas. Un mal paso y no habrá escapatoria.'],
      [7,'Bayas silvestres',{f:2,h:1},0,'Entre las hojas rojizas aún quedan frutos y hierbas para curar.'],
      [3,'Rápidos del norte',{f:4},1,'Los peces remontan el cauce. Las orillas resbalan bajo los pies.'],
      [0,'Rastro de astas',{f:3,w:1},1,'Las ramas rotas señalan el camino de un viejo macho.']
    ],[
      [1,'Pinar antiguo',{w:2},0,'El viento de la noche ha dejado el suelo cubierto de ramas secas.'],
      [1,'Troncos caídos',{w:4},2,'Un pino se sostiene en el aire entre otros dos. Cruje con el viento.'],
      [5,'Refugio vacío',{w:2,s:1},0,'Han quedado postes de abedul y una punta sin terminar.'],
      [6,'Cueva del eco',{w:3},1,'Un estruendo lejano recorre la gruta. La madera de la entrada está seca.'],
      [8,'Linde del bosque',{w:3,f:1},2,'Los lobos custodian un claro de pinos jóvenes junto a una vieja presa.']
    ],[
      [2,'Agujas de sílex',{s:2},1,'Los mejores filos se esconden al pie de las paredes de roca.'],
      [6,'Gruta de pedernal',{s:3},2,'Una veta negra se adentra en las sombras. El suelo cede a cada paso.'],
      [2,'Collado gris',{s:1,w:1},0,'En el sendero de grava hay lascas y raíces arrastradas por el río.'],
      [6,'Galería seca',{s:2},0,'Se ven marcas de antiguos talladores en la pared de piedra.'],
      [2,'Pared quebrada',{s:3},1,'Una franja oscura brilla sobre el talud. Caen piedrecillas desde lo alto.']
    ],[
      [3,'Río de deshielo',{f:2,w:1},1,'En un remanso saltan salmones entre troncos a la deriva.'],
      [5,'Tienda de pieles',{w:2,h:1},0,'Unas pieles junto a las brasas aún guardan el calor de la noche.'],
      [8,'Cubiles del este',{s:2,f:2},2,'Huesos roídos y piedras afiladas cubren el suelo de las madrigueras.'],
      [7,'Senda de moras',{f:2,w:1},0,'Un viejo sendero desaparece entre zarzas y ramas bajas.'],
      [4,'Paso del bisonte',{f:3,s:1},1,'Las pezuñas han dejado al descubierto nódulos de piedra.'],
      [3,'Banco de grava',{s:1,w:2},1,'El río ha depositado ramas y lascas en la orilla opuesta.'],
      [8,'Bosque del lobo',{w:3,h:1},2,'En la espesura, los lobos dan vueltas alrededor de un sauce medicinal.']
    ]
  ];

  // A choice specifies the complete exchange up front. Some encounters leave a trace.
  const choice = (title, delta={}, note='', mark='') => ({title,delta,note,mark});
  const events = {
    cub:{name:'Un aullido entre los pinos', art:8,
      body:'Una loba flaca os sigue hasta el río. Se detiene a unos pasos de las provisiones. ¿Le dejáis algo de comer?',
      options:[choice('Compartir la caza',{f:-2},'La loba recordará vuestro olor.','friend'),
        choice('Seguir sin deteneros',{},'Conserváis las provisiones.')]},
    ally:{name:'La loba vuelve', art:8,
      body:'La loba aparta la nieve con el hocico. Bajo ella asoma una presa fresca. Después echa a andar a vuestro lado.',
      options:[choice('Caminar con ella',{},'Cada día evitará 1 herida de exploración.','wolf'),
        choice('Recoger la presa',{f:4,h:1},'La loba se pierde en la espesura.')]},
    tracks:{name:'Huellas en la nieve',art:0,
      body:'Dos rastros se cruzan en el valle. Uno baja hacia el agua y otro se interna entre los abetos. Queda luz para seguir uno.',
      options:[choice('Seguir a los ciervos',{f:3}),choice('Entrar en el pinar',{w:2})]},
    trade:{name:'Los talladores del sur',art:5,
      body:'Un grupo de viajeros está dispuesto a cambiar piedras de filo fino por comida o leña para su viaje.',
      options:[choice('Ofrecer provisiones',{f:-3,s:3}),choice('Intercambiar leña',{w:-2,s:2}),choice('Despedirse',{},'Seguís sin hacer trueques.')]},
    raft:{name:'El paso inundado',art:3,
      body:'El agua ha borrado el sendero. En la otra orilla hay un alijo de sílex. El viejo vado todavía parece transitable.',
      options:[choice('Montar una balsa',{w:-2,s:3}),choice('Cruzar a pie',{h:-1,s:2}),choice('Rodear el río',{},'Llegáis sin el alijo.')]},
    cache:{name:'Bajo las raíces',art:1,
      body:'Boro reconoce el nudo que ataba las reservas de otro clan. Dos postes sujetan la cubierta de ramas.',
      options:[choice('Dejar comida y tomar madera',{f:-2,w:3}),choice('Reparar el escondite',{w:-1},'Dejáis una señal para sus dueños.','kin'),choice('Pasar de largo',{},'Nadie toca las reservas.')]},
    kinship:{name:'Humo en la colina',art:5,
      body:'Quienes encontraron el escondite reparado reconocen vuestra señal. Traen un regalo envuelto en piel de ciervo.',
      options:[choice('Aceptar unos haces de leña',{w:5}),choice('Aceptar puntas de lanza',{s:4,h:1})]},
    berry:{name:'La última cosecha',art:7,
      body:'Ena encuentra un arbusto cargado de frutos. Las raíces sirven para aliviar el dolor, pero arrancarlas echaría a perder las bayas.',
      options:[choice('Llenar las bolsas',{f:3}),choice('Preparar un bálsamo',{h:2})]},
    cave:{name:'Una grieta en la roca',art:6,
      body:'El resplandor de la antorcha descubre un camino muy estrecho. En el fondo asoma una veta de piedra oscura.',
      options:[choice('Gastar otra antorcha',{w:-1,s:2}),choice('Buscar la salida',{f:1},'Encontráis unos huevos cerca de la entrada.')]},
    steppe:{name:'El bisonte herido',art:4,
      body:'Una pieza enorme ha quedado aislada de la manada. Podéis acercaros desde la ladera o guardar las fuerzas.',
      options:[choice('Preparar dos lanzas',{s:-2,f:5}),choice('Correr el riesgo',{h:-1,f:4}),choice('Seguir la marcha',{},'El bisonte regresa a la manada.')]},
    gale:{name:'Ramas en el viento',art:1,
      body:'Una ráfaga derriba un abeto. El tronco es demasiado pesado para arrastrarlo entero.',
      options:[choice('Partirlo con una cuña',{s:-1,w:3}),choice('Llevarse solo las ramas',{w:1})]},
    den:{name:'Dos ojos en la noche',art:8,
      body:'Un lobo ronda las bolsas de carne. Unas piedras se desprenden del barranco y el animal vuelve la cabeza.',
      options:[choice('Ahuyentarlo con fuego',{w:-1}),choice('Arrojarle unas sobras',{f:-2}),choice('Defender las bolsas',{h:-1})]},
    tree:{name:'Una brasa en la corteza',art:5,
      body:'Un rayo ha prendido un abedul. Hay que elegir qué llevar antes de que el humo os alcance.',
      options:[choice('Salvar unos tizones',{w:2}),choice('Recoger resina curativa',{h:1,f:1})]},
    storm:{name:'El alud',art:2,
      body:'La nieve se desprende en la cumbre. El clan llega a un saliente desde el que ya se ve el fuego del campamento.',
      options:[choice('Soltar una de las bolsas',{f:-2}),choice('Anclar la carga',{s:-1}),choice('Aguantar el peso',{h:-1})]}
  };
  const deck=Object.keys(events).filter(id=>!['cub','ally','kinship'].includes(id));
  // Keep the original order of the valley deck for v1 saved journeys.
  Object.assign(events,north.events);
  const goals=g=>winter(g)?north.families:fires;
  const goal=g=>goals(g)[g.lit];

  function seedNumber(word) {
    let n=7;
    for(const c of word) n=(Math.imul(n,31)+c.codePointAt(0))>>>0;
    return n;
  }
  function random(g,n) {
    g.rng=(Math.imul(1664525,g.rng)+1013904223)>>>0;
    return Math.floor(g.rng*n/4294967296);
  }
  const pick=(g,items)=>items[random(g,items.length)];
  const canPay=(bag,price)=>Object.entries(price).every(([k,n])=>bag[k]>=n);
  function add(target,delta,dir=1) {
    for(const [k,n] of Object.entries(delta)) target[k]=(target[k]||0)+n*dir;
    return target;
  }
  function change(g,delta,dir=1) {
    add(g.bag,delta,dir);
    g.bag.h=Math.min(5,Math.max(0,g.bag.h));
  }
  function people(g,i) {
    return g.plan.map((where,id)=>where===i?id:-1).filter(id=>id>=0);
  }
  function drawDay(g) {
    const old=g.cards;
    const kept=old.map((card,i)=>people(g,i).length===0);
    const used=new Set(old.filter((card,i)=>kept[i]).map(c=>c.art));
    const cards=[];
    (winter(g)?north.pools:pools).forEach((pool,i)=>{
      if(kept[i]){
        const prev=old[i], bonus=Math.min(2,prev.bonus+1);
        const gain=add({...prev.gain},{[prev.primary]:bonus-prev.bonus});
        cards.push({...prev,gain,bonus});
        return;
      }
      const free=pool.filter(x=>!used.has(x[0]));
      const other=free.filter(x=>x[1]!==old[i]?.name);
      const [art,name,gain,risk,text]=g.day===1 ? pool[0] : pick(g,other.length?other:free.length?free:pool);
      const threat=g.mode===2 && random(g,3)===0?Math.min(2,risk+1):risk;
      cards.push({art,name,gain:{...gain},risk:threat,text,primary:Object.keys(gain)[0],bonus:0});
      used.add(art);
    });
    g.cards=cards;
    if(winter(g))north.mark(g,pick);
    g.sky=g.forecast;
    g.forecast=pick(g,g.mode===2?[1,2,3,3,4]:[0,0,1,1,2,3,4]);
    g.phase='plan';
    g.plan=[-1,-1,-1,-1];
    g.current=0;
    g.report=null;
  }
  function create(mode=1,seed='LUMBRE',chapter='valle') {
    const g={v:1,mode,seed,chapter,day:1,lit:0,bag:{...levels[mode].start},rng:seedNumber(seed),
      clues:0,marked:[],allies:[],
      cards:[],forecast:0,gear:[],history:[],seen:[],flags:{},reason:''};
    drawDay(g);
    return g;
  }
  function assign(g,who,where) {
    if(g.phase!=='plan'||!Number.isInteger(who)||!members[who]||
       (where!==-1&&(!Number.isInteger(where)||!g.cards[where]))) return false;
    if(where>=0&&g.plan[who]!==where&&people(g,where).length>=2) return false;
    g.plan[who]=where;
    g.current=where===-1?who:g.plan.indexOf(-1);
    return true;
  }
  function yieldAt(g,i) {
    const c=g.cards[i], ids=people(g,i);
    const gain={...c.gain};
    for(const id of ids) {
      const t=members[id].talent;
      if(gain[t]) gain[t]++;
    }
    const hit=ids.length===1 && !ids.includes(3) ? c.risk : 0;
    return {gain,hit,ids};
  }
  function expedition(g) {
    const delta={f:0,w:0,s:0,h:0};
    let harm=0;
    const visits=[];
    g.cards.forEach((c,i)=>{
      const {gain,hit,ids}=yieldAt(g,i);
      if(!ids.length) return;
      add(delta,gain);
      harm+=hit;
      visits.push({name:c.name,ids,gain,hit});
    });
    const shield=winter(g)?north.extras(g,delta,visits):Number(!!g.flags.wolf);
    if(delta.w>0 && g.gear.includes('axe')) delta.w++;
    if(delta.s>0 && g.gear.includes('pick')) delta.s++;
    harm=Math.max(0,harm-shield);
    delta.h=Math.min(5-g.bag.h,delta.h-harm);
    const tracks=g.marked.filter(i=>g.plan.includes(i)).length;
    return {delta,harm,visits,tracks};
  }
  function nightCost(g,sky=g.sky) {
    return {f:weather[sky].f-Number(g.gear.includes('dryer'))+(winter(g)?g.lit:0),
      w:weather[sky].w-Number(g.gear.includes('shelter'))};
  }
  function afterNight(g,delta={}) {
    const bag=add({...g.bag},delta);
    bag.h=Math.min(5,Math.max(0,bag.h));
    const cost=nightCost(g);
    let loss=0;
    for(const k of ['f','w']){
      loss+=Math.max(0,cost[k]-bag[k]);
      bag[k]=Math.max(0,bag[k]-cost[k]);
    }
    bag.h=Math.max(0,bag.h-loss);
    return {cost,loss,bag};
  }
  const lastDay=g=>levels[g.mode].days;
  const daysNeeded=g=>winter(g)?north.daysNeeded(g):fires.length-g.lit;
  const urgent=g=>lastDay(g)-g.day+1<=daysNeeded(g);
  function end(g,reason){
    g.reason=reason;
    g.phase=reason==='light'?'won':'lost';
    g.history.push({...g.report,bag:{...g.bag}});
  }
  function explore(g) {
    if(g.phase!=='plan'||g.plan.includes(-1)) return false;
    g.current=-1;
    g.report={day:g.day,sky:g.sky,plan:[...g.plan],...expedition(g)};
    g.clues+=g.report.tracks;
    change(g,g.report.delta);
    if(!g.bag.h) { end(g,'wild'); return true; }
    let id;
    if(winter(g)) id=north.encounter(g,pick);
    else if(g.day===1) id='cub';
    else if(g.flags.friend && g.day>=3 && !g.seen.includes('ally')) id='ally';
    else if(g.flags.kin && !g.seen.includes('kinship')) id='kinship';
    else id=pick(g,deck.filter(key=>!g.seen.includes(key)));
    g.seen.push(id);
    g.report.event=id;
    g.phase='event';
    return true;
  }
  function canChoose(g,option) {
    return !!option && Object.entries(option.delta).every(([k,n])=>g.bag[k]+n>=0);
  }
  function choose(g,index) {
    if(g.phase!=='event'||!Number.isInteger(index)) return false;
    const option=events[g.report.event].options[index];
    if(!canChoose(g,option)) return false;
    if(option.mark) g.flags[option.mark]=true;
    g.report.option=index;
    const result=afterNight(g,option.delta);
    g.report.night=result;
    g.bag={...result.bag};
    if(!g.bag.h) end(g,'night');
    else g.phase='camp';
    return true;
  }
  function canCamp(g,id) {
    if(g.phase!=='camp'||typeof id!=='string') return false;
    const objective=goal(g);
    if(id==='fire') return !winter(g)&&canPay(g.bag,objective.cost);
    if(winter(g)&&objective.gifts.includes(id))
      return g.clues>=objective.tracks&&canPay(g.bag,objective.cost);
    if(id==='rest') return true;
    return Object.hasOwn(crafts,id) && !g.gear.includes(id) && canPay(g.bag,crafts[id].cost);
  }
  function camp(g,id) {
    if(!canCamp(g,id)) return false;
    g.report.camp=id;
    if(id==='fire') {
      change(g,fires[g.lit].cost,-1);
      g.report.action='Hoguera · '+fires[g.lit].name;
      g.lit++;
    } else if(winter(g)&&goal(g).gifts.includes(id)){
      const family=goal(g);
      change(g,family.cost,-1);
      g.report.action='Rescate · '+family.name;
      if(id!=='rescue')g.allies.push(id);
      g.clues=0;
      g.lit++;
    } else if(id==='rest'){
      change(g,{h:1});
      g.report.action='Descanso';
    } else {
      g.gear.push(id);
      change(g,crafts[id].cost,-1);
      g.report.action=crafts[id].name;
    }
    if(g.lit===goals(g).length) end(g,'light');
    else if(g.day>=lastDay(g)) end(g,'snow');
    else if(lastDay(g)-g.day<daysNeeded(g)) end(g,'time');
    else {
      g.history.push({...g.report,bag:{...g.bag}});
      g.day++;
      drawDay(g);
    }
    return true;
  }
  // Persist only the players' decisions. Replay keeps derived costs and assets out of storage.
  function snapshot(g) {
    const turns=g.history.map(({plan,option,camp})=>({plan,option,camp}));
    if(g.phase!=='lost'&&g.phase!=='won') turns.push({plan:g.plan,option:g.report?.option});
    return JSON.stringify({v:g.v,seed:g.seed,mode:g.mode,chapter:g.chapter,phase:g.phase,current:g.current,turns});
  }
  function restore(text) {
    try {
      const data=JSON.parse(text);
      if(!data||data.v!==1||typeof data.seed!=='string'||!/^[A-Z0-9-]{1,14}$/.test(data.seed)||
         !Number.isInteger(data.mode)||!levels[data.mode]||!Array.isArray(data.turns)||
         data.turns.length<1||data.turns.length>levels[data.mode].days) return null;
      if(data.chapter!==undefined&&(typeof data.chapter!=='string'||!Object.hasOwn(chapters,data.chapter)))return null;
      const g=create(data.mode,data.seed,data.chapter);
      for(const [index,turn] of data.turns.entries()){
        const last=index===data.turns.length-1;
        if(!Array.isArray(turn.plan)||turn.plan.length!==4||
           !turn.plan.every((i,id)=>assign(g,id,i))) return null;
        if(last&&data.phase==='plan'){
          if(!Number.isInteger(data.current)||data.current < -1||data.current>3||
             (data.current===-1&&turn.plan.includes(-1))) return null;
          g.current=data.current;
          break;
        }
        if(!explore(g)) return null;
        if(turn.option!==undefined&&!choose(g,turn.option)) return null;
        if(turn.camp!==undefined&&(typeof turn.camp!=='string'||!camp(g,turn.camp))) return null;
      }
      return g.phase===data.phase?g:null;
    } catch {return null}
  }
  return {snapshot,restore,members,levels,fires,chapters,winter,goals,goal,gifts:north.gifts,daysNeeded,
    crafts,weather,events,create,people,assign,yieldAt,expedition,nightCost,
    afterNight,lastDay,urgent,explore,canChoose,choose,canCamp,camp,canPay};
})();
if (typeof module!=='undefined' && module.exports) module.exports=Lumbre;

