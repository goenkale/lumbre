'use strict';
(() => {
  const E=Lumbre, I=pictogram;
  const $=selector=>document.querySelector(selector);
  const dlg=$('#modal');
  const slots={valle:'lumbre.valle.v1',aurora:'lumbre.aurora.v1'};
  const activeKey='lumbre.active', recordsKey='lumbre.honores.v1';
  const saves={}, honors={}, undoStack=[];
  const selected=new URLSearchParams(location.search).get('aventura');
  let activeChapter='valle';
  const labels={f:'Comida',w:'Leña',s:'Sílex',h:'Salud',shield:'Protección'};
  const names={plan:'Explorar',event:'Ver encuentro',camp:'Campamento',won:'Victoria',lost:'Fin del viaje'};
  const $seed=()=>Math.random().toString(36).slice(2,8).toUpperCase();
  let persistent=true, modalName='', lastFocus, timer, dragId=null, pending=null;
  let modeDraft, seedDraft;
  function getStorage(key){
    try {return localStorage.getItem(key)}
    catch {persistent=false;return null}
  }
  function putStorage(key,value){
    try {localStorage.setItem(key,value)}catch {persistent=false}
  }
  function storedChapter(id){
    if(saves[id])return saves[id];
    const g=E.restore(getStorage(slots[id]));
    if(g?.chapter===id)return saves[id]=g;
  }
  const wanted=selected||getStorage(activeKey);
  if(wanted==='aurora')activeChapter='aurora';
  let game=storedChapter(activeChapter)||E.create(1,$seed(),activeChapter);
  const winter=()=>E.winter(game);
  const goalLabel=()=>winter()?'Los tres rescates':'Las tres hogueras';
  const goalIcon=()=>winter()?'tent':'fire';
  function save() {
    saves[game.chapter]=game;
    putStorage(slots[game.chapter],E.snapshot(game));
    putStorage(activeKey,game.chapter);
  }
  function changeChapter(key){
    if(!Object.hasOwn(slots,key))return;
    if(key===game.chapter){close();if(game.phase!=='plan')embark();return}
    save();
    game=storedChapter(key)||E.create(1,$seed(),key);
    undoStack.length=0;
    close();render();score.changeScene();score.play('explore');
    window.scrollTo({top:0,behavior:'instant'});
    try{
      const url=new URL(location.href);
      url.searchParams.set('aventura',key);
      window.history.replaceState(null,'',url);
    }catch{}
    if(game.phase!=='plan')embark();
  }
  const stat=(key,n,sign=false,withLabel=false)=>`<span class="stat stat-${key} ${n<0?'negative':''}">${I(key)}<b>${n<0?'−':sign?'+':''}${Math.abs(n)}</b><span class="${withLabel?'stat-label':'sr'}">${labels[key]}</span></span>`;
  function amounts(obj,sign=false,label=false,all=false) {
    return `<span class="amounts">${Object.entries(obj).filter(([,n])=>all||n!==0).map(([k,n])=>stat(k,n,sign,label)).join('')}</span>`;
  }
  function nightStats(obj) {
    return amounts({f:-obj.f,w:-obj.w},false,false,true);
  }
  function purse() {
    return `<div class="purse" aria-label="Reservas actuales">${amounts(game.bag,false,false,true)}</div>`;
  }
  const iconButton=(key,action,title)=>`<button class="iconbtn" data-act="${action}" title="${title}" aria-label="${title}">${I(key)}</button>`;
  const avatar=(i,extra='')=>`<span class="face face${i} ${extra}" aria-hidden="true"></span>`;
  const art=(i,extra='')=>`<div class="painting land${i} ${extra}" aria-hidden="true"></div>`;
  const dayLabel=()=>`Día ${game.day} de ${E.lastDay(game)}`;
  const completed=()=>game.phase==='won'||game.phase==='lost';
  function header() {
    $('#top').innerHTML=`<div class="wrap toolbar">
      <div class="brand">${I('logo')}<span>Lumbre</span></div>
      <button class="inventory" data-act="stock" title="Reservas del clan">
        ${Object.entries(game.bag).map(([k,n])=>`<span class="stockpiece">${I(k)}<span class="total">${n}${k==='h'?'<small>/5</small>':''}</span><span class="resname">${labels[k]}</span></span>`).join('')}
      </button>
      <nav aria-label="Opciones de partida">
        ${iconButton(score.on()?'sound':'mute','sound',score.on()?'Silenciar':'Activar sonido')}
        ${iconButton('book','guide','Cómo jugar')}
        ${iconButton('menu','menu','Menú de partida')}
      </nav></div>`;
  }
  function story() {
    const sky=E.weather[game.sky],chapter=E.chapters[game.chapter];
    document.body.dataset.chapter=game.chapter;
    document.title='Lumbre · '+chapter.title;
    $('.vista').dataset.sky=sky.icon;
    $('#weather').innerHTML=['snow','rain'].includes(sky.icon)?Array.from({length:44},(_,i)=>
      `<i style="left:${i*37%100}%;animation-delay:-${(i*.31)%5}s;animation-duration:${sky.icon==='rain'?(.56+i%6*.09):(4+i%4)}s"></i>`).join(''):'';
    $('#story').innerHTML=`<button class="eyebrow date" data-act="stock">${I(sky.icon)} ${dayLabel()}<i></i><span>${sky.name}</span></button>
      <h1 id="title">${chapter.title}</h1>
      <p>${chapter.goal}</p>
      <div class="journey-row">
        <button class="path" data-act="goal" title="${goalLabel()}">
          <span class="beacons">${E.goals(game).map((f,i)=>`<span class="beacon ${i<game.lit?'lit':''}">${I(goalIcon())}</span>`).join('')}</span>
          <span><b>${game.lit} / 3</b> ${winter()?'familias':'hogueras'}</span>${I('chevron')}
        </button>
      </div>
      <button class="travel" data-act="journeys">${I('compass')}Aventuras${I('chevron')}</button>`;
  }
  function trail(amount,label=''){
    return `<span class="track-stat">${I('tracks')}<b>${amount}</b>${label}</span>`;
  }
  function territory(c,i) {
    const {gain,ids,hit}=E.yieldAt(game,i);
    const safe=ids.length && !hit;
    const desc=Object.entries(gain).map(([k,n])=>n+' de '+labels[k]).join(', ');
    const target=game.current>=0?E.members[game.current].name:null;
    const label=(target?'Asignar a '+target+' · ':'')+c.name+' · '+desc+(c.risk?' · Peligro '+c.risk:'');
    const trailCard=game.marked.includes(i);
    const risk=c.risk?`<span class="danger ${safe?'safe':''}">${safe?I('check')+'Cubierto':I('claw')+'−'+c.risk+I('h')}</span>`:'';
    const bonus=c.bonus?`<span class="bonus">Reserva +${c.bonus}</span>`:'';
    return `<article class="card ${ids.length?'occupied':''}" data-land="${i}">
      <button class="assign" data-act="place" data-index="${i}" aria-label="${label}${trailCard?' · Huella':''}">
        <span class="landpic"><span class="painting land${c.art}"></span></span>
        <span class="tagset">${risk}${bonus}</span>
        ${trailCard?`<span class="print ${ids.length?'collected':''}">${I('tracks')}${ids.length?I('check'):'Huella'}</span>`:''}
        <span class="paper">
          <span class="landname">${c.name}</span>
          ${amounts(gain,true,Object.keys(gain).length===1)}
        </span>
      </button>
      <button class="details" aria-label="Detalles de ${c.name}" data-act="card" data-index="${i}">${I('info')}</button>
      <div class="tokens">
        ${ids.length?ids.map(id=>`<button class="token" data-act="remove" data-index="${id}" aria-label="Retirar a ${E.members[id].name}">${avatar(id)}<span>${I('close')}</span></button>`).join(''):''}
      </div>
    </article>`;
  }
  function roster(m,i) {
    const where=game.plan[i];
    return `<button type="button" class="member ${where>=0?'away':''} ${game.current===i?'selected':''}" data-act="member" data-index="${i}" draggable="${game.phase==='plan'}" aria-pressed="${game.current===i}" aria-label="${m.name}, ${m.job}. ${m.tip} ${where>=0?'En '+game.cards[where].name:''}">
      <span class="portrait">${avatar(i)}${where>=0?`<span class="sent">${I('check')}</span>`:''}</span>
      <span class="bio"><strong>${m.name}</strong><span>${m.talent==='shield'?I('shield')+'Protege':I(m.talent)+'+1 '+labels[m.talent].toLowerCase()}</span></span>
    </button>`;
  }
  function board() {
    const n=game.plan.filter(k=>k!==-1).length;
    const ready=n===4;
    const planning=game.phase==='plan';
    const {delta,tracks}=E.expedition(game);
    const family=E.goal(game);
    const trailCount=game.clues+(planning?tracks:0);
    const trackLabel=winter()&&family?`<button class="track-total ${trailCount>=family.tracks?'complete':''}" data-act="goal" aria-label="Huellas de ${family.name} · ${trailCount} de ${family.tracks}">${trail(trailCount+'/'+family.tracks)}<span>huellas</span></button>`:'';
    const projection=planning?E.afterNight(game,delta):null;
    const warning=ready&&planning&&projection.loss>0;
    const undoVisible=planning&&undoStack.length>0;
    const prompt=game.current>=0?`Elige un territorio para <b>${E.members[game.current].name}</b>`:
       planning?`<button class="projection" data-act="stock" aria-label="Ver previsión tras la noche">Botín previsto ${amounts(delta,true)}${I('chevron')}</button>`:'Expedición completada';
    $('#lands').innerHTML=`<div class="heading">
      <h2 id="land-title">${I('mountain')}Territorios</h2>${trackLabel}
      <span class="line"></span>
      <button class="nightcost ${warning?'shortage':''}" data-act="stock" aria-label="Consumo y previsión de esta noche">${I('moon')}<span>Esta noche</span> ${nightStats(E.nightCost(game))}${warning?stat('h',-projection.loss):''}</button>
    </div>
    <div class="grid">${game.cards.map(territory).join('')}</div>`;
    $('#crew').innerHTML=`<div class="heading crew-head">
      <h2 id="crew-title">${I('clan')}Tu clan</h2>
      <span class="prompt" aria-live="polite">${prompt}</span>
      <span class="line"></span>
      ${undoVisible||n&&planning?`<span class="plan-controls">
        ${undoVisible?`<button class="clear" aria-label="Deshacer último movimiento" data-act="undo">${I('undo')}<span>Deshacer</span></button>`:''}
        ${n?`<button class="clear" data-act="reset" aria-label="Retirar a todo el clan">${I('clear')}<span>Retirar a todos</span></button>`:''}
      </span>`:''}
      <span class="count">${n}/4 <span>asignados</span></span>
    </div>
    <div class="party">
      <div class="members">${E.members.map(roster).join('')}</div>
      <button class="primary embark ${ready?'go':''}" data-act="embark">${names[game.phase]} ${I('arrow')}</button>
    </div>`;
    save();
  }
  function render() { header();story();board(); }
  function toast(msg) {
    const el=$('#notice');
    el.innerHTML=msg;
    el.classList.add('visible');
    clearTimeout(timer);
    timer=setTimeout(()=>el.classList.remove('visible'),2700);
  }
  function rememberPlan() {
    if(undoStack.length>=32)undoStack.shift();
    undoStack.push({plan:[...game.plan],current:game.current});
  }
  function undo() {
    if(!undoStack.length||game.phase!=='plan')return;
    Object.assign(game,undoStack.pop());board();
  }
  function close() {
    modalName='';
    if(dlg.open) dlg.close();
    dlg.innerHTML='';
    if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  }
  function open(type,body) {
    if(!dlg.open)lastFocus=document.activeElement;
    $('#notice').classList.remove('visible');
    modalName=type;
    dlg.dataset.view=type;
    dlg.innerHTML=`<button class="x" data-act="close" aria-label="Cerrar">${I('close')}</button>${body}`;
    if(!dlg.open) dlg.showModal();
    dlg.scrollTop=0;
    (dlg.querySelector('h2')||dlg.querySelector('button')).focus({preventScroll:true});
  }
  const title=(text,kicker='')=>`${kicker?`<div class="eyebrow">${kicker}</div>`:''}<h2 tabindex="-1" id="dialog-title">${text}</h2>`;
  const action=(act,text,cls='primary',more='')=>`<button class="${cls}" data-act="${act}" ${more}>${text}</button>`;
  const menuItem=(act,icon,text,end='')=>action(act,`${I(icon)}<span>${text}</span>${end||I('chevron')}`,'menurow');
  const distinctions=[
    {name:'Pies ligeros',tip:'Acaba con un día de margen.',icon:'tracks',ok:g=>g.day<E.lastDay(g)},
    {name:'Manos hábiles',tip:'Fabrica dos o más mejoras.',icon:'s',ok:g=>g.gear.length>=2},
    {name:'La vuelta a casa',tip:'Termina con 5 de salud.',icon:'h',ok:g=>g.bag.h===5}
  ];
  function record(key){
    if(honors[key])return honors[key];
    try{
      const data=JSON.parse(getStorage(recordsKey+'.'+key));
      const times=E.levels.map((level,i)=>{
        const n=data?.times?.[i];
        return Number.isInteger(n)&&n>=3&&n<=level.days?n:null;
      });
      return {times,marks:distinctions.map((_,i)=>data?.marks?.[i]===true)};
    }catch{return {times:[],marks:[]}}
  }
  function recordWin(){
    const log=record(game.chapter);
    log.times[game.mode]=Math.min(game.day,log.times[game.mode]||Infinity);
    log.marks=distinctions.map((d,i)=>!!log.marks[i]||d.ok(game));
    honors[game.chapter]=log;
    putStorage(recordsKey+'.'+game.chapter,JSON.stringify(log));
  }
  function awards(){
    const log=record(game.chapter);
    return `<h3>Insignias de esta aventura</h3>
      <p class="fine">Gana una partida cumpliendo cada reto. Puedes hacerlo en viajes distintos.</p>
      <div class="trophies">${distinctions.map((d,i)=>`<div class="trophy ${log.marks[i]?'earned':''}">
        ${I(d.icon)}<span><b>${d.name}</b><small>${d.tip}</small></span>${log.marks[i]?I('check'):''}</div>`).join('')}</div>
      ${log.times.some(Boolean)?`<p class="fine">Mejor tiempo · ${log.times.map((t,i)=>t?E.levels[i].name+' en '+t+' días':'').filter(Boolean).join(' · ')}</p>`:''}`;
  }
  function journeys(){
    open('journeys',`<div class="pad">
      ${title('Aventuras','Lumbre')}
      <p>Cada aventura conserva su propia partida${persistent?' en este navegador':' mientras mantengas esta página abierta'}.</p>
      <div class="options">${Object.entries(E.chapters).map(([key,c])=>{
        const current=key===game.chapter, slot=storedChapter(key);
        const line=!slot?'Empezar':slot.phase==='won'?'Victoria':slot.phase==='lost'?'Viaje terminado':'Día '+slot.day+' de '+E.lastDay(slot);
        return action('travel',`<span class="opt-copy">
          <small>${current?'En juego · ':''}${line}</small>
          <strong>${c.title}</strong><span>${c.goal}</span></span>${I(current?'check':'chevron')}`,
            'route '+key+(current?' active':''),'data-key="'+key+'"')
      }).join('')}</div>
      ${awards()}
    </div>`);
  }
  function rescueGoals(){
    const current=E.goal(game);
    open('goal',`${art(5,'banner')}<div class="pad">
      ${title('Los tres rescates',dayLabel())}
      <p>Visitad los territorios con el símbolo ${I('tracks')} para conseguir <b>una huella por lugar</b>. Podéis recoger hasta dos por día. Se guardan hasta el rescate.</p>
      <div class="milestones">${E.goals(game).map((family,i)=>{
        const reached=i<game.lit;
        return `<div class="milestone family ${game.lit===i?'next':''}">
          ${I(reached?'check':'tent')}<span>${family.name}<small>${reached?'A salvo':trail((game.lit===i?game.clues:0)+'/'+family.tracks,' huellas')}</small></span>
          ${reached?`<em>${E.gifts[game.allies[i]]?.name||'En casa'}</em>`:amounts(family.cost)}</div>`;
      }).join('')}</div>
      ${current?`<p>${current.story}</p>`:''}
      <p>Con las huellas y los recursos reunidos, dedica la noche al rescate. Cada familia consume <b>1 de comida más</b> desde la noche siguiente. Las dos primeras os enseñan un oficio.</p>
      ${purse()}
      ${action(game.phase==='camp'?'embark':'close',game.phase==='camp'?'Volver al campamento':'Entendido')}
    </div>`);
  }
  function rescue(){
    const family=E.goal(game);
    if(!family||!winter()||!E.canCamp(game,family.gifts[0]))return;
    const final=game.lit===2;
    open('rescue',`${art([5,2,3][game.lit],'banner')}<div class="pad">
      ${title(family.name,'Rescate '+(game.lit+1)+' de 3')}
      <p>${family.story}</p>
      <div class="milestone next"><span>Coste del rescate</span>${amounts(family.cost)}</div>
      ${final?action('camp','Traerlos a casa '+I('arrow'),'primary','data-key="rescue"'):`
      <p>A partir de mañana, el clan consumirá <b>1 de comida más</b> por noche. Elige un oficio para confirmar el rescate.</p>
      <div class="options">${family.gifts.map(id=>{
        const v=E.gifts[id];
        return action('camp',`${I(v.icon)}<span class="opt-copy"><strong>${v.name}</strong><small>${v.tip}</small></span>${I('chevron')}`,'option','data-key="'+id+'"');
      }).join('')}</div>`}
      ${action('embark',I('back')+' Volver al campamento','ghost')}
    </div>`);
  }
  function forecast(){
    if(game.phase!=='plan'||!game.plan.some(x=>x>=0))return '';
    const p=E.expedition(game),night=E.afterNight(game,p.delta),target=E.goal(game);
    const missing=Object.entries(target.cost).filter(([k,n])=>n>night.bag[k])
      .map(([k,n])=>(n-night.bag[k])+' de '+labels[k].toLowerCase());
    const left=(target.tracks||0)-game.clues-p.tracks;
    if(left>0)missing.push(left+(left===1?' huella':' huellas'));
    const goalName=winter()?'rescatar a '+target.name.toLowerCase():'encender la hoguera de '+target.name;
    return `<section class="forecast"><h3>Con este reparto</h3>
      <div class="summary"><span>Exploración</span>${amounts(p.delta,true)}${p.tracks?trail('+'+p.tracks):''}</div>
      <div class="summary"><span>Noche</span>${nightStats(night.cost)}${night.loss?stat('h',-night.loss):''}</div>
      <div class="summary"><b>Quedaría</b>${amounts(night.bag,false,false,true)}</div>
      <p class="${!night.bag.h?'warn':''}">${!night.bag.h?'El clan agotaría su salud.':missing.length?'Para '+goalName+' aún habría que reunir '+missing.join(' y ')+'.':'Tendríais todo lo necesario para '+goalName+'.'}</p>
      <small>Estimación antes de conocer el encuentro del día.</small></section>`;
  }
  function campGoal(){
    const target=E.goal(game);
    const missing=Object.entries(target.cost).filter(([k,n])=>n>game.bag[k])
      .map(([k,n])=>(n-game.bag[k])+' de '+labels[k].toLowerCase());
    const left=(target.tracks||0)-game.clues;
    if(left>0)missing.push(left+(left===1?' huella':' huellas'));
    const info=winter()?trail(game.clues+'/'+target.tracks,' huellas'):'Hoguera '+(game.lit+1)+' de 3';
    const name=winter()?'Rescatar':'Encender';
    return action(winter()?'rescue':'camp',`${I(goalIcon())}
      <span class="opt-copy"><strong>${name} · ${target.name}</strong>
      <small>${info}${missing.length?'<br>Por reunir · '+missing.join(' y '):''}</small></span>
      ${amounts(target.cost)}`,'option special objective',(winter()?'':'data-key="fire" ')+(missing.length?'disabled':''));
  }
  function timing(){
    if(!E.urgent(game)||completed())return '';
    if(!winter())return '<p class="warn">Necesitáis una hoguera por noche para ganar.</p>';
    const available=E.canCamp(game,E.goal(game).gifts[0]);
    const msg=available?'Es la última noche para este rescate.':'Ya no quedan suficientes días para completar los rescates. La partida terminará al cerrar la jornada.';
    return '<p class="warn">'+msg+'</p>';
  }

  function guide() {
    open('guide',`<div class="pad">
      ${title('Cómo jugar','En solitario o de 2 a 4 en la misma pantalla')}
      <p>${winter()?'El hielo encierra a tres familias en el fiordo. Seguid las huellas de cada grupo y llevadlo al campamento.':'Llega la nieve. Tres hogueras señalarán el camino a las familias que aún cruzan el valle.'} Tenéis <b>${E.lastDay(game)} días</b> y compartís todas las reservas.</p>
      <h3>1. Repartid el clan</h3>
      <p>Elegid quién dirige a cada miembro. Tocad un retrato y luego un territorio, o arrastrad el retrato. Se selecciona automáticamente el siguiente. Para retirar a alguien, tocad su ficha en la carta. La flecha curva deshace un movimiento. Tocad las reservas para ver cuánto os quedaría al anochecer.</p>
      <div class="people-list">${E.members.map((m,i)=>`<div>${avatar(i)}<span><b>${m.name}</b> · ${m.job}<br>${m.tip}</span></div>`).join('')}</div>
      <h3>2. Explorad juntos</h3>
      <p>Cada lugar da sus recursos <b>una sola vez</b>. Los números incluyen los talentos asignados. Las garras rojas indican cuánta salud perdería una persona sola. Una pareja o Kian evitan ese daño. Las curas de la expedición se compensan con las heridas antes de comprobar la salud.</p>
      <p>Cada carta admite dos personas. Si nadie va, se queda para mañana y suma 1 a su primer recurso, hasta 2 extra. Las demás cambian. Tocad la <b>i</b> para ver detalles.</p>
      <h3>3. Sobrevivid a la noche</h3>
      <p>Tras explorar elegís cómo responder a un encuentro. Luego el clan consume la comida y la leña indicadas en «Esta noche». Cada unidad que falte cuesta 1 de salud. Si la salud llega a cero, perdéis.</p>
      <h3>4. ${winter()?'Rescatad a las familias':'Encended las hogueras'}</h3>
      <p>Cada noche elegís una acción. Podéis fabricar una mejora permanente, descansar para recuperar 1 de salud o ${winter()?'rescatar a una familia. Ganáis al reunir a las tres.':'encender la siguiente hoguera. Ganáis al encender la tercera, incluso la última noche.'}</p>
      ${winter()?`<p>Hay hasta dos territorios marcados con ${I('tracks')} por día. Cada uno que visitéis aporta una huella. Las huellas se conservan hasta el rescate. Cada familia a salvo necesita 1 de comida más cada noche y las dos primeras os enseñan un oficio.</p>`:''}
      ${action('goal',goalLabel()+' '+I('arrow'))}
    </div>`);
  }
  function goal() {
    if(winter())return rescueGoals();
    open('goal',`${art(5,'banner')}<div class="pad">
      ${title('Las tres hogueras',dayLabel())}
      <p>Las señales de fuego guiarán a las familias a través del paso. Encendedlas en orden, como máximo <b>una cada noche</b>, después de comer y calentar el refugio.</p>
      <div class="milestones">${E.fires.map((f,i)=>`<div class="milestone ${game.lit===i?'next':''}">
        ${I(i<game.lit?'check':'fire')}<span>${i+1}. ${f.name}</span>${i<game.lit?'<em>Encendida</em>':amounts(f.cost)}</div>`).join('')}</div>
      <h3>Reservas actuales</h3>${purse()}
      ${E.urgent(game)&&!completed()?'<p class="warn">Necesitáis encender una hoguera cada noche que queda.</p>':''}
      ${action(game.phase==='camp'?'embark':'close',game.phase==='camp'?'Volver al campamento':'Entendido')}
    </div>`);
  }
  function stock() {
    const w=E.weather[game.sky],f=E.weather[game.forecast];
    const next=game.day<E.lastDay(game)&&!completed();
    open('stock',`<div class="pad">
      ${title('Reservas del clan',dayLabel())}
      ${purse()}
      ${forecast()}
      <p>Al anochecer perdéis 1 de salud por cada unidad de comida o leña que falte. La salud máxima del clan es 5.</p>
      <div class="milestones">
        <div class="milestone next">${I(w.icon)}<span>Hoy · ${w.name}</span>${nightStats(E.nightCost(game))}</div>
        ${next?`<div class="milestone">${I(f.icon)}<span>Mañana · ${f.name}</span>${nightStats(E.nightCost(game,game.forecast))}</div>`:''}
      </div>
      ${game.phase==='camp'?'<p>Ya se ha descontado el consumo de esta noche.</p>':''}
      <h3>Mejoras activas</h3>
      ${game.allies.map(id=>`<p><b>${E.gifts[id].name}.</b> ${E.gifts[id].tip}</p>`).join('')}
      ${game.flags.raven?'<p>El cuervo evita una herida por expedición.</p>':''}
      ${!game.gear.length&&!game.flags.wolf&&!game.flags.raven&&!game.allies.length?'<p>Podéis fabricar mejoras por la noche en el campamento.</p>':''}
      ${game.gear.map(key=>`<p><b>${E.crafts[key].name}.</b> ${E.crafts[key].tip}</p>`).join('')}
      ${game.flags.wolf?'<p>La loba evita una herida por expedición.</p>':''}
      ${action('goal',goalLabel()+' '+I('arrow'))}
    </div>`);
  }
  function card(i) {
    const c=game.cards[i], {gain,ids,hit}=E.yieldAt(game,i);
    const canSend=game.current>=0&&!ids.includes(game.current)&&ids.length<2;
    open('card',`${art(c.art,'banner')}<div class="pad">
      ${title(c.name,'Territorio')}
      <p>${c.text}</p>
      ${game.marked.includes(i)?`<p class="track-note">${I('tracks')} <b>Huella.</b> Visitar este territorio aporta una huella para el próximo rescate.</p>`:''}
      <div class="milestone next"><span>Recursos ${ids.length?'previstos':'disponibles'}</span>${amounts(gain,true)}</div>
      ${c.bonus?`<p>La reserva de días anteriores ya suma ${c.bonus} de ${labels[c.primary].toLowerCase()} al total.</p>`:''}
      <p>${c.risk?`<b>${hit||!ids.length?'Peligro':'Peligro cubierto'}.</b> Una persona sola pierde ${c.risk} de salud. Envía a Kian o forma una pareja para evitarlo.`:'<b>Destino seguro.</b> Un solo explorador puede recoger todos los recursos sin sufrir heridas.'}</p>
      <div class="people-list">${E.members.map((m,j)=>`<div>${avatar(j)}<span><b>${m.name}</b> · ${ids.includes(j)?'En este territorio':game.plan[j]===-1?'Disponible':game.cards[game.plan[j]].name}<br>${m.tip}</span></div>`).join('')}</div>
      ${canSend?action('send','Enviar a '+E.members[game.current].name+' '+I('arrow'),'primary','data-index="'+i+'"'):action('close','Volver al tablero')}
    </div>`);
  }
  function encounter() {
    const ev=E.events[game.report.event];
    open('event',`${art(ev.art,'banner')}
      <div class="pad">${title(ev.name,'Encuentro · Día '+game.day)}
        <div class="summary"><span>Expedición</span>${amounts(game.report.delta,true)}${game.report.tracks?trail('+'+game.report.tracks):''}</div>
        ${purse()}
        <p>${ev.body}</p>
        <div class="options">${ev.options.map((o,i)=>{
          const allowed=E.canChoose(game,o);
          const loss=E.afterNight(game,o.delta).loss;
          const fatal=E.afterNight(game,o.delta).bag.h===0;
          const warning=allowed&&fatal?'El clan no sobrevivirá.':allowed&&loss?'Faltarán reservas. Perderéis '+loss+' de salud.':'';
          return action('choose',`<span class="opt-copy"><strong>${o.title}</strong>${o.note?`<small>${o.note}</small>`:''}${warning?`<small class="warn">${warning}</small>`:''}</span>
            ${Object.keys(o.delta).length?amounts(o.delta,true):I('chevron')}`,'option',`data-index="${i}" ${allowed?'':'disabled'}`);
        }).join('')}</div>
        <div class="summary dinner">${I('moon')}<span>Después del encuentro</span>${nightStats(E.nightCost(game))}</div>
      </div>`);
  }
  function camp() {
    const loss=game.report.night.loss;
    const final=game.day===E.lastDay(game);
    open('camp',`${art(5,'banner')}<div class="pad">
      ${title('El campamento','Noche '+game.day+' de '+E.lastDay(game))}
      <div class="summary"><span>Consumo nocturno</span>${nightStats(game.report.night.cost)}${loss?stat('h',-loss):''}</div>
      ${purse()}
      <p>${loss?`<span class="warn">La escasez cuesta ${loss} de salud.</span> `:''}Tras el consumo, queda <b>una acción</b> esta noche.</p>
      ${timing()}
      ${campGoal()}
      <div class="options">
        ${!final&&game.gear.length<Object.keys(E.crafts).length?
          action('crafts',`${I('tent')}<span class="opt-copy"><strong>Fabricar una mejora</strong><small>Herramientas y refugio para el clan.</small></span>${I('chevron')}`,'option'):''}
        ${action('camp',`${I('moon')}<span class="opt-copy"><strong>Descansar</strong><small>${final?'Terminar la travesía':'Conserváis todas las reservas.'}</small></span>${game.bag.h<5?stat('h',1,true):''}`,'option','data-key="rest"')}
      </div>
      ${!final?`<div class="summary dinner">${I(E.weather[game.forecast].icon)}<span>Mañana · ${E.weather[game.forecast].name}</span>${nightStats(E.nightCost(game,game.forecast))}</div>`:''}
    </div>`);
  }
  function workshop() {
    open('crafts',`<div class="pad">
      ${title('Mejoras del clan','Campamento · Noche '+game.day)}
      ${purse()}
      <p>Fabricar una mejora ocupa la noche. Su efecto durará el resto del viaje.</p>
      <div class="options">
        ${Object.entries(E.crafts).filter(([key])=>!game.gear.includes(key)).map(([key,v])=>
          action('camp',`${I(v.icon)}<span class="opt-copy"><strong>${v.name}</strong><small>${v.tip}</small></span>${amounts(v.cost)}`,'option','data-key="'+key+'" '+(E.canCamp(game,key)?'':'disabled'))).join('')}
      </div>
      ${action('embark',I('back')+' Volver al campamento','ghost')}
    </div>`);
  }
  function finish() {
    const win=game.phase==='won';
    if(win)recordWin();
    const descriptions={
      light:'Una a una, las luces aparecen en la montaña. Desde el otro lado del valle llegan voces familiares. El clan ha encontrado el paso.',
      wild:'El clan ha sufrido demasiadas heridas. En la próxima expedición, enviad parejas o a Kian a las zonas con garras.',
      night:'El clan ha agotado sus fuerzas al anochecer. Reservad comida y leña para cada noche y aprovechad los días de buen tiempo.',
      snow:'El paso ha quedado sepultado por la nieve. En el siguiente viaje, reservad las últimas noches para las hogueras.',
      time:'Ya no quedan suficientes noches para las hogueras. Cada señal necesita una noche entera.'
    };
    if(winter())Object.assign(descriptions,{
      light:'Las tres familias se reúnen junto a las brasas. Por primera vez en muchas noches, todos los nombres tienen respuesta. La aurora se refleja en un fiordo helado.',
      snow:'El hielo ha cerrado el fiordo. Las últimas señales se pierden al otro lado de la bahía.',
      time:'Ya no hay suficientes jornadas para seguir las huellas y reunir a todas las familias. En el siguiente viaje, buscad dos huellas al día.'
    });
    open('end',`${win?'<div class="banner panorama"></div>':art(game.reason==='wild'?8:2,'banner')}
      <div class="pad">
        ${title(win?'El clan está a salvo':'Se apagan las brasas',win?'Victoria · Día '+game.day:'Fin de la travesía')}
        <p>${descriptions[game.reason]}</p>
        <div class="summary">${I(goalIcon())}<b>${game.lit} / 3 ${winter()?'familias':'hogueras'}</b><span>${E.levels[game.mode].name} · ${game.seed}</span></div>
        ${purse()}
        ${win?`<div class="won-marks">${distinctions.filter(d=>d.ok(game)).map(d=>`<span>${I(d.icon)} ${d.name}</span>`).join('')}</div>`:''}
      ${action('journeys',I('compass')+' Aventuras e insignias')}
      ${action('new','Nueva partida','ghost')}
        <div class="split">${action('again',I('undo')+' Repetir viaje','ghost')+action('history',I('diary')+' Diario','ghost')}</div>
      </div>`);
  }
  function history() {
    open('history',`<div class="pad">
      ${title('Diario del clan',E.levels[game.mode].name+' · '+game.seed)}
      ${!game.history.length?'<p>La primera página se escribirá al acabar la jornada.</p>':''}
      ${[...game.history].reverse().map(r=>`<details class="record">
        <summary>Día ${r.day} · ${r.action||'Fin del viaje'}</summary>
        <div class="summary"><span>${E.weather[r.sky].name}</span>${amounts(r.delta,true)}</div>
        ${r.tracks?`<div class="summary">${trail('+'+r.tracks,r.tracks===1?' huella':' huellas')}</div>`:''}
        ${E.gifts[r.camp]?`<p>Oficio aprendido · ${E.gifts[r.camp].name}</p>`:''}
        ${r.visits.map(v=>`<div class="logline">${v.ids.map(i=>E.members[i].name).join(' y ')} · ${v.name}</div>`).join('')}
        ${r.event?`<p><b>${E.events[r.event].name}</b><br>${E.events[r.event].options[r.option].title}</p>`:''}
        ${r.night?`<div class="summary"><span>Noche</span>${nightStats(r.night.cost)}${r.night.loss?stat('h',-r.night.loss):''}</div>`:''}
        <div class="summary"><span>Al cierre</span>${amounts(r.bag,false,false,true)}</div>
      </details>`).join('')}
      ${action(completed()?'embark':'menu',I('back')+' Volver','ghost')}
    </div>`);
  }
  function menu() {
    open('menu',`<div class="pad">
      ${title('Partida',E.levels[game.mode].name+' · '+dayLabel())}
      <div class="list">
        ${menuItem('embark','compass','Continuar')}
        ${menuItem('journeys','compass','Aventuras e insignias')}
        ${menuItem('goal',goalIcon(),goalLabel())}
        ${menuItem('stock','tent','Reservas y mejoras')}
        ${menuItem('history','diary','Diario del clan')}
        ${menuItem('guide','book','Cómo jugar')}
        ${menuItem('new','die','Nueva partida')}
      </div>
      <p class="fine">Código ${game.seed} · ${persistent?'Guardado automático en este dispositivo':'El guardado local está desactivado'}</p>
    </div>`);
  }
  function newGame(reset) {
    if(reset){modeDraft=game.mode;seedDraft=$seed()}
    open('new',`<div class="pad">
      ${title('Nueva partida',E.chapters[game.chapter].title)}
      <div class="options">
        ${E.levels.map((m,i)=>action('level',`<span class="opt-copy"><strong>${m.name} · ${m.days} días</strong><small>${m.desc}</small></span>${i===modeDraft?I('check'):''}`,'option '+(i===modeDraft?'special':''),'data-index="'+i+'" aria-pressed="'+(i===modeDraft)+'"')).join('')}
      </div>
      <label for="seed">Código de la partida</label>
      <div class="seedfield"><input spellcheck="false" maxlength="14" id="seed" autocomplete="off" value="${seedDraft}">${iconButton('die','shuffle','Generar otro código')}</div>
      <p class="fine">Usa el mismo código y dificultad para repetir el viaje con las mismas condiciones iniciales. Tu código actual es <b>${game.seed}</b>.</p>
      ${!completed()?'<p class="warn">Solo se sustituirá la partida de esta aventura.</p>':''}
      ${action('start','Empezar el viaje '+I('arrow'))}
    </div>`);
  }
  function confirm(titleText,body,verb,fn) {
    pending=fn;
    open('confirm',`<div class="pad">${title(titleText)}<p>${body}</p>
      <div class="split">${action('embark','Volver','ghost')+action('confirm',verb)}</div></div>`);
  }
  function start(mode,seed) {
    undoStack.length=0;
    game=E.create(mode,seed,game.chapter);
    close();render();score.play('explore');
    window.scrollTo({top:0,behavior:'instant'});
  }
  function place(id,i) {
    if(game.phase!=='plan'){embark();return}
    if(id<0){
      const ids=E.people(game,i);
      if(ids.length)remove(ids.at(-1));
      else toast('Elige primero a quién quieres mover.');
      return;
    }
    if(game.plan[id]===i){remove(id);return}
    rememberPlan();
    if(!E.assign(game,id,i)){
      undoStack.pop();
      toast('Solo caben dos personas. Toca una ficha para retirarla.');
      score.play('danger');return;
    }
    score.play('place',id);
    board();
  }
  function remove(i) {
    if(game.phase!=='plan'){embark();return}
    rememberPlan();E.assign(game,i,-1);
    score.play('tap');board();
  }
  function embark() {
    if(game.phase==='event')return encounter();
    if(game.phase==='camp')return camp();
    if(completed())return finish();
    if(dlg.open){close();return}
    if(game.plan.includes(-1)){
      const id=game.plan.indexOf(-1);
      game.current=id;board();
      toast('Elige un territorio para <b>'+E.members[id].name+'</b>. Asigna a todo el clan para explorar.');
      return;
    }
    const report=E.expedition(game);
    if(winter()&&game.bag.h+report.delta.h>0){
      const after={...game,clues:game.clues+report.tracks};
      if(after.clues<E.goal(game).tracks&&E.daysNeeded(after)>E.lastDay(game)-game.day)
        return confirm('Faltan huellas','Con este reparto no habrá días suficientes para los tres rescates. Buscad los territorios con huellas.','Explorar',go);
    }
    if(game.bag.h+report.delta.h<=0)
      return confirm('Peligro mortal','El daño previsto agotará la salud del clan. Podéis cambiar los destinos o asumir la derrota.','Explorar',go);
    go();
  }
  function go() {
    if(!E.explore(game))return;
    undoStack.length=0;
    score.play(game.phase==='lost'?'lost':'explore');
    render();embark();
  }
  function respond(i) {
    if(!E.choose(game,i))return;
    score.play(game.phase==='lost'?'lost':'camp');
    render();embark();
  }
  function stay(id) {
    if(!E.camp(game,id))return;
    close();render();
    score.play(completed()?game.phase:E.gifts[id]?'rescue':id==='fire'?'fire':'camp');
    if(completed())finish();
    else{
      const text=game.history.at(-1).action;
      toast(id==='fire'?I('fire')+' '+text+' · Encendida':text+' · Día '+game.day);
      window.scrollTo({top:0,behavior:'instant'});
    }
  }
  function click(target){
    $('#notice').classList.remove('visible');
    const act=target.dataset.act, i=Number(target.dataset.index), key=target.dataset.key;
    if(!['place','choose','camp','close','embark','remove','send','sound','confirm'].includes(act))score.play('tap');
    switch(act){
      case 'sound':
        try { const on=score.toggle(); header();toast(on?'Sonido activado':'Sonido desactivado') }
        catch{toast('El audio no está disponible en este navegador.')}
        break;
      case 'close':close();break;
      case 'menu':menu();break;
      case 'guide':guide();break;
      case 'stock':stock();break;
      case 'goal':goal();break;
      case 'history':history();break;
      case 'new':newGame(true);break;
      case 'again':start(game.mode,game.seed);break;
      case 'level':modeDraft=i;newGame(false);break;
      case 'shuffle':$('#seed').value=seedDraft=$seed();break;
      case 'start':start(modeDraft,seedDraft||$seed());break;
      case 'card':card(i);break;
      case 'member':
        if(game.phase!=='plan')return embark();
        if(game.current===i&&game.plan[i]!==-1)remove(i);
        else {game.current=i;board()}
        break;
      case 'send':close();place(game.current,i);break;
      case 'place':place(game.current,i);break;
      case 'remove':remove(i);break;
      case 'reset':if(game.phase==='plan'){rememberPlan();game.plan.fill(-1);game.current=0;board()}break;
      case 'undo':undo();break;
      case 'journeys':journeys();break;
      case 'travel':changeChapter(key);break;
      case 'rescue':rescue();break;
      case 'embark':embark();break;
      case 'choose':
        if(game.phase!=='event')break;
        if(!E.afterNight(game,E.events[game.report.event].options[i].delta).bag.h)
          confirm('Última noche','Con esta decisión el clan perderá toda su salud.','Aceptar',()=>respond(i));
        else respond(i);
        break;
      case 'crafts':workshop();break;
      case 'camp':
        if(game.phase!=='camp')break;
        if(key!=='fire'&&key!=='rescue'&&!E.gifts[key]&&E.urgent(game))
          confirm('Se agota el tiempo',winter()?'Con esta acción ya no quedarán días suficientes para reunir las huellas y completar los rescates. La travesía terminará.':'Sin una hoguera esta noche no habrá tiempo para completar el camino. La travesía terminará.','Terminar',()=>stay(key));
        else stay(key);
        break;
      case 'confirm':{const fn=pending;pending=null;fn?.();break}
    }
  }
  document.addEventListener('click',ev=>{
    const button=ev.target.closest('button[data-act]');
    if(!button||button.disabled)return;
    const focused=ev.detail===0;
    click(button);
    if(focused&&!dlg.open&&!button.isConnected){
      const same=document.querySelector('[data-act="'+button.dataset.act+'"]'+(button.dataset.index?'[data-index="'+button.dataset.index+'"]':''));
      (same||$('.embark')).focus({preventScroll:true});
    }
  });
  dlg.addEventListener('click',ev=>{
    if(ev.target===dlg){
      const b=dlg.getBoundingClientRect();
      if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom) close();
    }
  });
  dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
  dlg.addEventListener('input',e=>{
    if(e.target.id==='seed') e.target.value=seedDraft=e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,14);
  });
  document.addEventListener('keydown',e=>{
    if(!dlg.open&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
      e.preventDefault();undo();return;
    }
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    if(dlg.open){if(modalName==='new'&&e.key==='Enter'&&e.target.id==='seed')start(modeDraft,seedDraft||$seed());return}
    if(e.key==='Escape')menu();
    if(e.key==='?')guide();
    if(game.phase!=='plan')return;
    if(/^[1-4]$/.test(e.key)){game.current=Number(e.key)-1;board()}
    const idx='asdf'.indexOf(e.key.toLowerCase());
    if(idx>=0&&e.key.length===1)place(game.current,idx);
  });
  const unhover=()=>document.querySelectorAll('.drop').forEach(el=>el.classList.remove('drop'));
  document.addEventListener('dragstart',e=>{
    const source=e.target.closest('.member');
    if(!source||game.phase!=='plan')return;
    dragId=Number(source.dataset.index);
    e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('text/plain',E.members[dragId].name);
  });
  document.addEventListener('dragover',e=>{
    if(dragId===null)return;
    const card=e.target.closest('.card');
    unhover();
    if(card){e.preventDefault();card.classList.add('drop')}
  });
  document.addEventListener('drop',e=>{
    if(dragId===null)return;
    e.preventDefault();
    const card=e.target.closest('.card');
    if(card)place(dragId,Number(card.dataset.land));
    dragId=null;unhover();
  });
  document.addEventListener('dragend',()=>{dragId=null;unhover()});
  render();
  if(game.phase!=='plan')embark();
})();
