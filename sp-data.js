const SP = {
  slots:[
    ['weapon','Broń'],['offhand','Offhand'],['helmet','Hełm'],['chest','Napierśnik'],
    ['boots','Buty'],['shoulders','Naramienniki'],['legs','Spodnie'],['cape','Peleryna']
  ],
  rarities:[
    {name:'Common',label:'Zwykły',color:'#a7adb7',weight:58},
    {name:'Rare',label:'Rzadki',color:'#52aaff',weight:26},
    {name:'Epic',label:'Epicki',color:'#bd75ff',weight:11},
    {name:'Legendary',label:'Legendarny',color:'#f5d16b',weight:4},
    {name:'Unique',label:'Unikatowy',color:'#ff8536',weight:1}
  ],
  locations:[
    {name:'Równina Popiołów',theme:'ash',enemy:'Widmo popiołu',boss:'Król Popiołów',level:1},
    {name:'Ruiny Asterionu',theme:'ruin',enemy:'Kamienny upiór',boss:'Strażnik Ruin',level:2},
    {name:'Lodowa Otchłań',theme:'ice',enemy:'Lodowe widmo',boss:'Władca Mrozu',level:3},
    {name:'Nekropolia',theme:'void',enemy:'Cień nekropolii',boss:'Pan Cieni',level:4},
    {name:'Płonąca Cytadela',theme:'fire',enemy:'Żar ognia',boss:'Władca Żaru',level:5},
    {name:'Brama Zaćmienia',theme:'eclipse',enemy:'Widmo zaćmienia',boss:'Władca Zaćmienia',level:6}
  ],
  heroes:[
    {name:'Kael',role:'Wojownik',sub:'Obrońca',skill:'Fala stali',type:'melee',color:'#e4b26e',hair:'#98704f',style:0,rarity:0},
    {name:'Lyra',role:'Mag',sub:'Mag Ognia',skill:'Rozbłysk ognia',type:'fire',color:'#ff7042',hair:'#e48265',style:1,rarity:1},
    {name:'Elynn',role:'Łucznik',sub:'Łowca',skill:'Deszcz światła',type:'ranged',color:'#75e6b0',hair:'#dfba78',style:2,rarity:0},
    {name:'Neris',role:'Mag',sub:'Mag Lodu',skill:'Pęknięcie lodu',type:'ice',color:'#65caff',hair:'#a6d9ec',style:1,rarity:1},
    {name:'Vor',role:'Wojownik',sub:'Berserker',skill:'Gniew wojownika',type:'melee',color:'#f4826a',hair:'#443346',style:2,rarity:2},
    {name:'Iris',role:'Mag',sub:'Mag Błyskawic',skill:'Łańcuch burzy',type:'storm',color:'#bd8bff',hair:'#9679c5',style:0,rarity:3},
    {name:'Sera',role:'Łucznik',sub:'Strażnik Lasu',skill:'Znak natury',type:'ranged',color:'#a5dc75',hair:'#f0d7b1',style:1,rarity:4},
    {name:'Doran',role:'Wojownik',sub:'Paladyn Młota',skill:'Młot Światła',type:'melee',color:'#f5cf5e',hair:'#d9b26f',style:0,rarity:2},
    {name:'Vex',role:'Łucznik',sub:'Kusznik Cienia',skill:'Salwa Bełtów',type:'ranged',color:'#70d6ff',hair:'#2f3545',style:2,rarity:1},
    {name:'Malakor',role:'Mag',sub:'Nekromanta',skill:'Żniwo Dusz',type:'storm',color:'#c96bff',hair:'#dce3f0',style:1,rarity:3},
    {name:'Astrid',role:'Wojownik',sub:'Walkiria Włóczni',skill:'Szarża Walkirii',type:'melee',color:'#ff9654',hair:'#ffe27a',style:1,rarity:4},
    {name:'Nyx',role:'Wojownik',sub:'Skrytobójca',skill:'Taniec Ostrzy',type:'melee',color:'#ff5c7a',hair:'#252033',style:2,rarity:3}
  ],
  summons:[
    {name:'Iskra Życia',color:'#72efac',heal:12,cost:120,stage:2},
    {name:'Duch Rosy',color:'#6bd8ff',heal:20,cost:350,stage:4},
    {name:'Feniks Świtu',color:'#ffc36c',heal:30,cost:750,stage:6}
  ],
  stats:['atak','siła','zręczność','inteligencja','wytrzymałość','obrona'],
  statLabels:{atak:'Atak',siła:'Siła',zręczność:'Zręczność',inteligencja:'Inteligencja',wytrzymałość:'Wytrzymałość',obrona:'Obrona'}
};
SP.heroes.forEach((h,i)=>h.eye=['#63a9bd','#e89d45','#72aa70','#88d8ee','#b45861','#ab86e1','#d5a548','#4fa3ff','#6ee8ff','#e27aff','#ff9a42','#ff4d73'][i]);
const randInt=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function rollRarity(min=0){
  const pool=SP.rarities.map((r,i)=>i>=min?r.weight:0);
  let n=Math.random()*pool.reduce((a,b)=>a+b,0);
  for(let i=0;i<pool.length;i++){n-=pool[i];if(n<0)return i;}
  return min;
}
function makeItem(slot,rarity,stage){
  const base=(8+stage*5)*(1+rarity*.48);
  const stats={};
  const offensive=slot==='weapon'||slot==='offhand';
  stats[offensive?'atak':'obrona']=Math.round(base* (0.9+Math.random()*.2));
  const pool=SP.stats.filter(v=>v!==(offensive?'atak':'obrona'));
  for(let i=0;i<rarity+1;i++){
    const index=randInt(0,pool.length-1), key=pool.splice(index,1)[0];
    stats[key]=Math.max(1,Math.round((stage+2)*(1+rarity*.65)*(0.8+Math.random()*.5)));
  }
  return {id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),slot,rarity,stage,stats,seed:randInt(0,9999)};
}
function itemPower(item){
  const weights={atak:4,obrona:3,siła:2.5,zręczność:2.3,inteligencja:2.5,wytrzymałość:2};
  return Math.round(Object.entries(item.stats).reduce((n,[k,v])=>n+v*(weights[k]||1),0));
}
function itemName(item){
  const noun={weapon:'Ostrza',offhand:'Pieczęci',helmet:'Korony',chest:'Pancerza',boots:'Kroku',shoulders:'Bastionu',legs:'Hartowania',cape:'Cienia'}[item.slot];
  const suffix=['Mgły','Zmierzchu','Burzy','Żaru','Północy','Echa','Księżyca','Zorzy','Popiołu','Gwiezdny'];
  return ['Szlak','Szafir','Ametyst','Słońce','Płomień'][item.rarity]+' '+noun+' · '+suffix[item.seed%suffix.length];
}
function newGame(){
  const inventory=SP.slots.map(([slot])=>makeItem(slot,0,1));
  return {version:2,id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2),
    name:'Podróżnik',gold:180,gems:30,stage:0,wave:0,unlocked:0,cleared:[],inventory,
    equipped:Object.fromEntries(inventory.map(i=>[i.slot,i.id])),ore:0,essence:0,
    roster:[0,1,2,3,4,5],team:[0,1,2,3,4,5],levels:SP.heroes.map(()=>1),slots:6,summonSlots:0,
    ownedSummons:[],placed:[],phase:'fight',pending:null,battle:null,paused:false,speed:1};
}
