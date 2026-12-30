/* Bajo la aurora · contenido y reglas del fiordo. */
'use strict';
const North = (() => {
  const families=[
    {name:'Los del cabo',tracks:2,cost:{w:4,s:3},gifts:['nets','sled'],story:'Al otro lado de la grieta hay una familia con las redes a la espalda. Construid una pasarela para traerla al refugio.'},
    {name:'Los del glaciar',tracks:3,cost:{f:2,w:9,s:7},gifts:['salve','knap'],story:'Un silbido contesta desde la cornisa. Con madera y hojas de sílex podéis tallar una escalera antes de que caiga la noche.'},
    {name:'Los del islote',tracks:4,cost:{f:4,w:12,s:10},gifts:['rescue'],story:'Una hoguera parpadea en el islote. Solo falta construir una balsa para traer al último grupo a tierra firme.'}
  ];
  const gifts={
    nets:{name:'Nasas',icon:'f',tip:'Ganáis 2 de comida extra cuando la expedición consigue comida.'},
    sled:{name:'Trineos',icon:'w',tip:'Ganáis 1 de leña por cada territorio sin visitar.'},
    salve:{name:'Bálsamo',icon:'shield',tip:'Evitáis hasta 2 heridas en cada expedición.'},
    knap:{name:'Talla a presión',icon:'s',tip:'Ganáis 2 de sílex extra cuando la expedición consigue sílex.'}
  };
  const pools=[
    [
      [0,'Paso del buey',{f:4},1,'Las pisadas de los bueyes almizcleros siguen la curva del ventisquero.'],
      [7,'Nidos del risco',{f:3,w:1},0,'En los nidos vacíos quedan ramas. Las aves pescan muy cerca del acantilado.'],
      [3,'Bahía de kril',{f:5},2,'La ballena ha acorralado un banco de peces. Las olas golpean las rocas.'],
      [4,'Senda del zorro',{f:3,h:1},0,'El zorro os lleva hasta un campo de raíces bajo la nieve.'],
      [0,'Manada del sur',{f:5,w:1},2,'La nieve vuela bajo los cascos. Dos personas podrían rodear la manada.']
    ],[
      [1,'Abetos blancos',{w:3},0,'El peso de la nieve ha partido varias ramas de los abetos.'],
      [8,'Árbol del cuervo',{w:3,s:1},1,'Un tronco hueco guarda un filo de piedra. El árbol cruje al tocarlo.'],
      [5,'Campamento vacío',{w:2,f:2},0,'Solo quedan postes y un trozo de carne seca colgado del alero.'],
      [1,'Bosque hundido',{w:4},2,'El hielo se agrieta al cruzar el antiguo bosque inundado.'],
      [4,'Sauce del zorro',{w:2,h:1},0,'Las tiras de corteza de sauce sirven para aliviar el dolor.']
    ],[
      [2,'Lengua de hielo',{s:2},1,'El glaciar arrastra nódulos de piedra hasta el mar.'],
      [6,'Cueva de ámbar',{s:3},2,'Bajo los bloques de roca negra se oye correr el agua.'],
      [7,'Cabo del frailecillo',{s:2,f:1},1,'Las olas dejan marisco y piedras entre los peñascos.'],
      [6,'Taller de piedra',{s:2,w:1},0,'Alguien ha dejado mangos y lascas junto a un percutor de hueso.'],
      [2,'Morrena azul',{s:3},1,'Una franja de roca oscura asoma por la grieta del glaciar.']
    ],[
      [3,'Canto de ballenas',{f:2,w:1},1,'La marea ha traído peces y madera hasta la boca del fiordo.'],
      [4,'Guarida blanca',{f:2,h:1},0,'Un manantial tibio brota junto a la madriguera del zorro.'],
      [8,'Plumas negras',{s:1,w:2},1,'Un cuervo grazna sobre los restos de un viejo trineo.'],
      [7,'Roca de las aves',{f:3,s:2},2,'La roca queda aislada cuando sube la marea. El regreso será difícil.'],
      [5,'Orilla de las luces',{w:2,s:1},0,'Las brasas revelan herramientas melladas y restos de una empalizada.'],
      [3,'Canal del norte',{f:3,w:2},2,'Entre los témpanos flotan troncos. Una ballena asoma al otro lado.']
    ]
  ];
  const opt=(title,delta={},note='',mark='')=>({title,delta,note,mark});
  const events={
    raven:{name:'El cuervo y el hilo rojo',art:8,
      body:'Un cuervo tira de un hilo rojo enredado en la nieve. Es del manto que tejió tu hermana. Si le das pescado, quizá vuelva a buscarte.',
      options:[opt('Dejarle dos peces',{f:-2},'Podría devolveros el favor.','fed'),opt('Guardar el pescado',{},'El cuervo vuela hacia la costa.')]},
    return:{name:'Plumas sobre la nieve',art:8,
      body:'El cuervo vuelve con otra hebra de hilo rojo. Cuando lo seguís, tiembla la superficie de un lago. La familia pasó por aquí.',
      options:[opt('Seguir el vuelo',{},'El cuervo evita 1 herida en cada expedición.','raven'),opt('Romper el hielo',{f:4,s:1},'Hay peces atrapados en el lago.')]},
    drum:{name:'Tres golpes bajo el hielo',art:2,
      body:'Los golpes llegan del fondo de una grieta. Hay una bolsa de herramientas atrapada entre dos placas que se acercan lentamente.',
      options:[opt('Tender una pértiga',{w:-1,s:2}),opt('Bajar por la grieta',{h:-1,s:3}),opt('Marcar el paso',{},'Nadie pisa la placa suelta.')]},
    tide:{name:'El mar se retira',art:3,
      body:'La bajamar deja a la vista unas nasas y un tronco hueco. Solo da tiempo a alcanzar uno de los dos.',
      options:[opt('Recoger las nasas',{f:3}),opt('Arrastrar el tronco',{w:2})]},
    cubs:{name:'Dos colas blancas',art:4,
      body:'Dos zorros se han hecho un nido en la bolsa de las pieles. El pequeño tiene una pata atrapada en el cordel.',
      options:[opt('Cortar el cordel',{s:-1},'Los dos zorros vuelven al bosque.','fox'),opt('Soltar el nudo',{w:-1,h:1}),opt('Dejarles la bolsa',{},'Los zorros se quedan en la orilla.')]},
    burrow:{name:'Una visita al amanecer',art:4,
      body:'Las huellas del cachorro forman un círculo alrededor del refugio y terminan en la entrada de una cueva. Dentro hay un escondite intacto.',
      options:[opt('Tomar las provisiones',{f:5,h:1}),opt('Recoger las herramientas',{w:2,s:2})]},
    nets:{name:'El mercado de las pieles',art:5,
      body:'En la otra orilla, una partida de pesca ofrece provisiones a cambio de filos nuevos.',
      options:[opt('Entregar dos cuchillos',{s:-2,f:5}),opt('Intercambiar una punta',{s:-1,w:2}),opt('Compartir el fuego',{h:1})]},
    spout:{name:'Agua en el horizonte',art:3,
      body:'Un surtidor anuncia una ballena en el estuario. Los peces saltan hasta la orilla, pero la corriente se lleva el equipo.',
      options:[opt('Soltar los remos',{w:-2,f:4}),opt('Sujetar la carga',{f:1})]},
    bones:{name:'La aguja de hueso',art:0,
      body:'Ena encuentra un hueso largo y recto. Una aguja nueva permitiría remendar los abrigos. Un punzón serviría para tallar piedra.',
      options:[opt('Coser las pieles',{h:2}),opt('Tallarlo en punta',{s:2})]},
    red:{name:'El color del fuego',art:6,
      body:'Unas manos pintadas en la pared señalan una salida estrecha. Queda una antorcha encendida.',
      options:[opt('Buscar una veta con la antorcha',{w:-1,s:3}),opt('Volver por el corredor',{w:1})]},
    eggs:{name:'El vuelo del frailecillo',art:7,
      body:'Las aves abandonan la roca a la vez. Aira ve una ola que ya cubre el sendero de regreso.',
      options:[opt('Subir sin la bolsa',{f:-2}),opt('Clavar un asidero',{s:-1}),opt('Saltar hacia la ladera',{h:-1})]},
    poles:{name:'Las ramas que cantan',art:1,
      body:'El viento silba entre dos ramas largas y flexibles. Podéis usar una como palanca para sacar del hielo un tronco entero.',
      options:[opt('Hacer palanca',{h:-1,w:4}),opt('Llevar las ramas',{w:2})]},
    embers:{name:'La brasa viajera',art:5,
      body:'Boro encuentra una brasa dentro de un hongo seco. Alguien la dejó a resguardo para quien viniera detrás.',
      options:[opt('Cocinar a fuego lento',{f:2,h:1}),opt('Secar los troncos húmedos',{w:2})]}
  };
  const deck=Object.keys(events).filter(id=>!['raven','return','burrow'].includes(id));
  function encounter(g,pick){
    if(g.day===1)return 'raven';
    if(g.flags.fed&&g.day>=3&&!g.seen.includes('return'))return 'return';
    if(g.flags.fox&&!g.seen.includes('burrow'))return 'burrow';
    return pick(g,deck.filter(key=>!g.seen.includes(key)));
  }
  function mark(g,pick){
    const indices=[0,1,2,3];
    g.marked=[];
    const free=families[g.lit].tracks-g.clues;
    for(let i=0;i<Math.min(free,2);i++){
      const target=g.day===1?[1,3][i]:pick(g,indices);
      g.marked.push(target);
      indices.splice(indices.indexOf(target),1);
    }
  }
  function extras(g,delta,visits){
    if(g.allies.includes('nets')&&delta.f>0)delta.f+=2;
    if(g.allies.includes('sled')&&visits.length)delta.w+=g.cards.length-visits.length;
    if(g.allies.includes('knap')&&delta.s>0)delta.s+=2;
    return Number(!!g.flags.raven)+(g.allies.includes('salve')?2:0);
  }
  // With two marked territories each day, every rescue has a minimum duration.
  function daysNeeded(g){
    return families.slice(g.lit).reduce((sum,f,i)=>
      sum+Math.max(1,Math.ceil((f.tracks-(i===0?g.clues:0))/2)),0);
  }
  return {families,gifts,pools,events,encounter,mark,extras,daysNeeded};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=North;
