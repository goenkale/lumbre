'use strict';
(() => {
  const E=Lumbre, I=pictogram;
  const $=selector=>document.querySelector(selector);
  const dlg=$('#modal');
  const STORE='lumbre.valle.v1';
  const labels={f:'Comida',w:'Leña',s:'Sílex',h:'Salud',shield:'Protección'};
  const names={plan:'Explorar',event:'Ver encuentro',camp:'Campamento',won:'Victoria',lost:'Fin del viaje'};
  const $seed=()=>Math.random().toString(36).slice(2,8).toUpperCase();
  let persistent=true, modalName='', lastFocus, timer, dragId=null, pending=null;
  let modeDraft, seedDraft;
  const load=()=>{
    try{
      const data=E.restore(localStorage.getItem(STORE));
      if(data) return data;
    } catch { persistent=false; }
    return E.create(1,$seed());
  };
  let game=load();
  function save() {
    try{localStorage.setItem(STORE,E.snapshot(game))}
    catch{persistent=false}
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
    const sky=E.weather[game.sky];
    $('.vista').dataset.sky=sky.icon;
    $('#weather').innerHTML=['snow','rain'].includes(sky.icon)?Array.from({length:44},(_,i)=>
      `<i style="left:${i*37%100}%;animation-delay:-${(i*.31)%5}s;animation-duration:${sky.icon==='rain'?(.56+i%6*.09):(4+i%4)}s"></i>`).join(''):'';
    $('#story').innerHTML=`<button class="eyebrow date" data-act="stock">${I(sky.icon)} ${dayLabel()}<i></i><span>${sky.name}</span></button>
      <h1 id="title">El paso de los mamuts</h1>
      <p>Enciende las tres hogueras antes de la gran nevada.</p>
      <button class="path" data-act="goal" title="Consultar el coste de cada hoguera">
        <span class="beacons">${E.fires.map((f,i)=>`<span class="beacon ${i<game.lit?'lit':''}">${I('fire')}</span>`).join('')}</span>
        <span><b>${game.lit} / 3</b> hogueras</span>${I('chevron')}
      </button>`;
  }
  function territory(c,i) {
    const {gain,ids,hit}=E.yieldAt(game,i);
    const safe=ids.length && !hit;
    const desc=Object.entries(gain).map(([k,n])=>n+' de '+labels[k]).join(', ');
    const target=game.current>=0?E.members[game.current].name:null;
    const label=(target?'Asignar a '+target+' · ':'')+c.name+' · '+desc+(c.risk?' · Peligro '+c.risk:'');
    const risk=c.risk?`<span class="danger ${safe?'safe':''}">${safe?I('check')+'Cubierto':I('claw')+'−'+c.risk+I('h')}</span>`:'';
    const bonus=c.bonus?`<span class="bonus">Reserva +${c.bonus}</span>`:'';
    return `<article class="card ${ids.length?'occupied':''}" data-land="${i}">
      <button class="assign" data-act="place" data-index="${i}" aria-label="${label}">
        <span class="landpic"><span class="painting land${c.art}"></span></span>
        <span class="tagset">${risk}${bonus}</span>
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
    const delta=E.expedition(game).delta;
    const prompt=game.current>=0?`Elige un territorio para <b>${E.members[game.current].name}</b>`:
       planning?`<span class="projection">Botín previsto ${amounts(delta,true)}</span>`:'Expedición completada';
    $('#lands').innerHTML=`<div class="heading">
      <h2 id="land-title">${I('mountain')}Territorios</h2>
      <span class="line"></span>
      <button class="nightcost" data-act="stock">${I('moon')}Esta noche ${nightStats(E.nightCost(game))}</button>
    </div>
    <div class="grid">${game.cards.map(territory).join('')}</div>`;
    $('#crew').innerHTML=`<div class="heading crew-head">
      <h2 id="crew-title">${I('clan')}Tu clan</h2>
      <span class="prompt" aria-live="polite">${prompt}</span>
      <span class="line"></span>
      ${n&&planning?`<button class="clear" data-act="reset">${I('undo')}<span>Repartir de nuevo</span></button>`:''}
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
  function guide() {
    open('guide',`<div class="pad">
      ${title('Cómo jugar','En solitario o de 2 a 4 en la misma pantalla')}
      <p>Llega la nieve. Tres hogueras señalarán el camino a las familias que aún cruzan el valle. Tenéis <b>${E.lastDay(game)} días</b> y compartís todas las reservas.</p>
      <h3>1. Repartid el clan</h3>
      <p>Elegid quién dirige a cada miembro. Tocad un retrato y luego un territorio, o arrastrad el retrato. Se selecciona automáticamente el siguiente. Para retirar a alguien, tocad su ficha en la carta.</p>
      <div class="people-list">${E.members.map((m,i)=>`<div>${avatar(i)}<span><b>${m.name}</b> · ${m.job}<br>${m.tip}</span></div>`).join('')}</div>
      <h3>2. Explorad juntos</h3>
      <p>Cada lugar da sus recursos <b>una sola vez</b>. Los números incluyen los talentos asignados. Las garras rojas indican cuánta salud perdería una persona sola. Una pareja o Kian evitan ese daño. Las curas de la expedición se compensan con las heridas antes de comprobar la salud.</p>
      <p>Cada carta admite dos personas. Si nadie va, se queda para mañana y suma 1 a su primer recurso, hasta 2 extra. Las demás cambian. Tocad la <b>i</b> para ver detalles.</p>
      <h3>3. Sobrevivid a la noche</h3>
      <p>Tras explorar elegís cómo responder a un encuentro. Luego el clan consume la comida y la leña indicadas en «Esta noche». Cada unidad que falte cuesta 1 de salud. Si la salud llega a cero, perdéis.</p>
      <h3>4. Encended las hogueras</h3>
      <p>Cada noche elegís una acción. Podéis encender la siguiente hoguera, fabricar una mejora permanente o descansar para recuperar 1 de salud. Ganáis al encender la tercera, incluso la última noche.</p>
      ${action('goal','Ver las hogueras '+I('arrow'))}
    </div>`);
  }
  function goal() {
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
      <p>Al anochecer perdéis 1 de salud por cada unidad de comida o leña que falte. La salud máxima del clan es 5.</p>
      <div class="milestones">
        <div class="milestone next">${I(w.icon)}<span>Hoy · ${w.name}</span>${nightStats(E.nightCost(game))}</div>
        ${next?`<div class="milestone">${I(f.icon)}<span>Mañana · ${f.name}</span>${nightStats(E.nightCost(game,game.forecast))}</div>`:''}
      </div>
      ${game.phase==='camp'?'<p>Ya se ha descontado el consumo de esta noche.</p>':''}
      <h3>Mejoras activas</h3>
      ${!game.gear.length&&!game.flags.wolf?'<p>Podéis fabricar mejoras por la noche en el campamento.</p>':''}
      ${game.gear.map(key=>`<p><b>${E.crafts[key].name}.</b> ${E.crafts[key].tip}</p>`).join('')}
      ${game.flags.wolf?'<p>La loba evita una herida por expedición.</p>':''}
      ${action('goal','Coste de las hogueras '+I('arrow'))}
    </div>`);
  }
  function card(i) {
    const c=game.cards[i], {gain,ids,hit}=E.yieldAt(game,i);
    const canSend=game.current>=0&&!ids.includes(game.current)&&ids.length<2;
    open('card',`${art(c.art,'banner')}<div class="pad">
      ${title(c.name,'Territorio')}
      <p>${c.text}</p>
      <div class="milestone next"><span>Recursos ${ids.length?'previstos':'disponibles'}</span>${amounts(gain,true)}</div>
      ${c.bonus?`<p>La reserva de días anteriores ya suma ${c.bonus} de ${labels[c.primary].toLowerCase()} al total.</p>`:''}
      <p>${c.risk?`<b>${hit||!ids.length?'Peligro':'Peligro cubierto'}.</b> Una persona sola pierde ${c.risk} de salud. Envía a Kian o forma una pareja para evitarlo.`:'<b>Destino seguro.</b> Un solo explorador puede recoger todos los recursos sin sufrir heridas.'}</p>
      <div class="people-list">${E.members.map((m,j)=>`<div>${avatar(j)}<span><b>${m.name}</b> · ${ids.includes(j)?'En este territorio':game.plan[j]===-1?'Disponible':game.cards[game.plan[j]].name}<br>${m.tip}</span></div>`).join('')}</div>
      ${canSend?action('send','Enviar a '+E.members[game.current].name+' '+I('arrow'),'primary','data-index="'+i+'"'):action('close','Volver al valle')}
    </div>`);
  }
  function encounter() {
    const ev=E.events[game.report.event];
    open('event',`${art(ev.art,'banner')}
      <div class="pad">${title(ev.name,'Encuentro · Día '+game.day)}
        <div class="summary"><span>Expedición</span>${amounts(game.report.delta,true)}</div>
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
    const fire=E.fires[game.lit];
    const missing=Object.entries(fire.cost).filter(([k,n])=>n>game.bag[k])
      .map(([k,n])=>(n-game.bag[k])+' de '+labels[k].toLowerCase()).join(' y ');
    const loss=game.report.night.loss;
    const final=game.day===E.lastDay(game);
    open('camp',`${art(5,'banner')}<div class="pad">
      ${title('El campamento','Noche '+game.day+' de '+E.lastDay(game))}
      <div class="summary"><span>Consumo nocturno</span>${nightStats(game.report.night.cost)}${loss?stat('h',-loss):''}</div>
      ${purse()}
      <p>${loss?`<span class="warn">La escasez cuesta ${loss} de salud.</span> `:''}Tras el consumo, queda <b>una acción</b> esta noche.</p>
      ${E.urgent(game)?'<p class="warn">Necesitáis una hoguera por noche para ganar.</p>':''}
      ${action('camp',`${I('fire')}<span class="opt-copy"><strong>Encender · ${fire.name}</strong><small>Hoguera ${game.lit+1} de 3${missing?' · Por reunir · '+missing:''}</small></span>${amounts(fire.cost)}`,
        'option special','data-key="fire" '+(missing?'disabled':''))}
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
    const descriptions={
      light:'Una a una, las luces aparecen en la montaña. Desde el otro lado del valle llegan voces familiares. El clan ha encontrado el paso.',
      wild:'El clan ha sufrido demasiadas heridas. En la próxima expedición, enviad parejas o a Kian a las zonas con garras.',
      night:'El clan ha agotado sus fuerzas al anochecer. Reservad comida y leña para cada noche y aprovechad los días de buen tiempo.',
      snow:'El paso ha quedado sepultado por la nieve. En el siguiente viaje, reservad las últimas noches para las hogueras.',
      time:'Ya no quedan suficientes noches para las hogueras. Cada señal necesita una noche entera.'
    };
    open('end',`${win?'<div class="banner panorama"></div>':art(game.reason==='wild'?8:2,'banner')}
      <div class="pad">
        ${title(win?'El clan está a salvo':'Se apagan las brasas',win?'Victoria · Día '+game.day:'Fin de la travesía')}
        <p>${descriptions[game.reason]}</p>
        <div class="summary">${I('fire')}<b>${game.lit} / 3 hogueras</b><span>${E.levels[game.mode].name} · ${game.seed}</span></div>
        ${purse()}
        ${action('new','Nueva partida '+I('arrow'))}
        <div class="split">${action('again',I('undo')+' Repetir valle','ghost')+action('history',I('diary')+' Diario','ghost')}</div>
      </div>`);
  }
  function history() {
    open('history',`<div class="pad">
      ${title('Diario del clan',E.levels[game.mode].name+' · '+game.seed)}
      ${!game.history.length?'<p>La primera página se escribirá al acabar la jornada.</p>':''}
      ${[...game.history].reverse().map(r=>`<details class="record">
        <summary>Día ${r.day} · ${r.action||'Fin del viaje'}</summary>
        <div class="summary"><span>${E.weather[r.sky].name}</span>${amounts(r.delta,true)}</div>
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
        ${menuItem('goal','fire','Las tres hogueras')}
        ${menuItem('stock','tent','Reservas y mejoras')}
        ${menuItem('history','diary','Diario del clan')}
        ${menuItem('guide','book','Cómo jugar')}
        ${menuItem('new','die','Nueva partida')}
      </div>
      <p class="fine">Valle ${game.seed} · ${persistent?'Guardado automático en este dispositivo':'El guardado local está desactivado'}</p>
    </div>`);
  }
  function newGame(reset) {
    if(reset){modeDraft=game.mode;seedDraft=$seed()}
    open('new',`<div class="pad">
      ${title('Nueva partida','De 1 a 4 jugadores · Cooperativo local')}
      <div class="options">
        ${E.levels.map((m,i)=>action('level',`<span class="opt-copy"><strong>${m.name} · ${m.days} días</strong><small>${m.desc}</small></span>${i===modeDraft?I('check'):''}`,'option '+(i===modeDraft?'special':''),'data-index="'+i+'" aria-pressed="'+(i===modeDraft)+'"')).join('')}
      </div>
      <label for="seed">Código del valle</label>
      <div class="seedfield"><input spellcheck="false" maxlength="14" id="seed" autocomplete="off" value="${seedDraft}">${iconButton('die','shuffle','Generar otro código')}</div>
      <p class="fine">Usa el mismo código y dificultad para repetir el viaje con las mismas condiciones iniciales. Tu valle actual es <b>${game.seed}</b>.</p>
      ${!completed()?'<p class="warn">Empezar sustituirá la partida actual.</p>':''}
      ${action('start','Empezar el viaje '+I('arrow'))}
    </div>`);
  }
  function confirm(titleText,body,verb,fn) {
    pending=fn;
    open('confirm',`<div class="pad">${title(titleText)}<p>${body}</p>
      <div class="split">${action('embark','Volver','ghost')+action('confirm',verb)}</div></div>`);
  }
  function start(mode,seed) {
    game=E.create(mode,seed);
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
    if(!E.assign(game,id,i)){
      toast('Solo caben dos personas. Toca una ficha para retirarla.');
      score.play('danger');return;
    }
    score.play('place',id);
    board();
  }
  function remove(i) {
    if(game.phase!=='plan'){embark();return}
    E.assign(game,i,-1);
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
    if(game.bag.h+E.expedition(game).delta.h<=0)
      return confirm('Peligro mortal','El daño previsto agotará la salud del clan. Podéis cambiar los destinos o asumir la derrota.','Explorar',go);
    go();
  }
  function go() {
    if(!E.explore(game))return;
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
    score.play(completed()?game.phase:id==='fire'?'fire':'camp');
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
      case 'reset':game.plan.fill(-1);game.current=0;board();break;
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
        if(key!=='fire'&&E.urgent(game))
          confirm('Se agota el tiempo','Sin una hoguera esta noche no habrá tiempo para completar el camino. La travesía terminará.','Terminar',()=>stay(key));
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
