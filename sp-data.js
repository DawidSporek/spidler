const SP = {
  slots:[
    ['weapon','Broń'],['offhand','Offhand'],['helmet','Hełm'],['chest','Napierśnik'],
    ['boots','Buty'],['shoulders','Naramienniki'],['legs','Spodnie'],['cape','Peleryna'],['wings','Skrzydła']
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
    // 0-11: Klasyczni bohaterowie (zachowane ID dla zgodności zapisów)
    {name:'Kael',role:'Wojownik',sub:'Obrońca',skill:'Fala stali',type:'melee',color:'#e4b26e',hair:'#98704f',style:0,rarity:0},
    {name:'Lyra',role:'Mag',sub:'Mag Ognia',skill:'Rozbłysk ognia',type:'fire',color:'#ff7042',hair:'#e48265',style:1,rarity:1},
    {name:'Elynn',role:'Łucznik',sub:'Łowca',skill:'Deszcz światła',type:'ranged',color:'#75e6b0',hair:'#dfba78',style:2,rarity:0},
    {name:'Neris',role:'Mag',sub:'Mag Lodu',skill:'Pęknięcie lodu',type:'ice',color:'#65caff',hair:'#a6d9ec',style:1,rarity:1},
    {name:'Vor',role:'Wojownik',sub:'Berserker',skill:'Gniew wojownika',type:'melee',color:'#f4826a',hair:'#443346',style:2,rarity:2},
    {name:'Iris',role:'Mag',sub:'Mag Błyskawic',skill:'Łańcuch burzy',type:'storm',color:'#bd8bff',hair:'#9679c5',style:0,rarity:3},
    {name:'Sera',role:'Łucznik',sub:'Strażnik Lasu',skill:'Znak natury',type:'ranged',color:'#a5dc75',hair:'#f0d7b1',style:1,rarity:4},
    {name:'Doran',role:'Wojownik',sub:'Paladyn Młota',skill:'Młot Światła',type:'melee',color:'#f5cf5e',hair:'#d9b26f',style:0,rarity:2},
    {name:'Vex',role:'Łucznik',sub:'Kusznik Cienia',skill:'Salwa Bełtów',type:'ranged',color:'#70d6ff',hair:'#2f3545',style:2,rarity:1},
    {name:'Malakor',role:'Przywoływacz',sub:'Nekromanta',skill:'Żniwo Dusz',type:'summoner',summonKind:'skeleton',color:'#c96bff',hair:'#dce3f0',style:1,rarity:3},
    {name:'Astrid',role:'Wojownik',sub:'Walkiria Włóczni',skill:'Szarża Walkirii',type:'melee',color:'#ff9654',hair:'#ffe27a',style:1,rarity:4},
    {name:'Nyx',role:'Wojownik',sub:'Skrytobójca',skill:'Taniec Ostrzy',type:'melee',color:'#ff5c7a',hair:'#252033',style:2,rarity:3},

    // 12-19: Nekromanci i Przywoływacze (Przywołują sojusznicze istoty w walce!)
    {name:'Mordecai',role:'Przywoływacz',sub:'Władca Kości',skill:'Armia Szkieletów',type:'summoner',summonKind:'skeleton',color:'#9b7bff',hair:'#c8d4e3',style:0,rarity:2,weapon:'scythe',anim:'reap',hat:'mage'},
    {name:'Sylvara',role:'Przywoływacz',sub:'Druidka Wilków',skill:'Zew Watahy',type:'summoner',summonKind:'wolf',color:'#6be89c',hair:'#50a868',style:1,rarity:2,weapon:'fireStaff',anim:'pillar',elf:true,leaf:true},
    {name:'Zoltan',role:'Przywoływacz',sub:'Kowal Golemów',skill:'Przebudzenie Golema',type:'summoner',summonKind:'golem',color:'#e0a85c',hair:'#7a5a3a',style:0,rarity:3,weapon:'hammer',anim:'smash',beard:true},
    {name:'Vespera',role:'Przywoływacz',sub:'Wiedźma Widm',skill:'Chór Zjaw',type:'summoner',summonKind:'wraith',color:'#b86bff',hair:'#302048',style:1,rarity:3,weapon:'stormOrb',anim:'levitate',hat:'mage'},
    {name:'Ignatius',role:'Przywoływacz',sub:'Demonolog',skill:'Brama Chochlików',type:'summoner',summonKind:'imp',color:'#ff6242',hair:'#381b1b',style:2,rarity:4,weapon:'fireStaff',anim:'pillar',wild:true},
    {name:'Korrath',role:'Przywoływacz',sub:'Szaman Duchów',skill:'Totem Przodków',type:'summoner',summonKind:'spirit',color:'#5ce6d0',hair:'#d9e8e5',style:0,rarity:1,weapon:'iceWand',anim:'frostspin',beard:true},
    {name:'Lilith',role:'Przywoływacz',sub:'Królowa Cieni',skill:'Legion Cieni',type:'summoner',summonKind:'wraith',color:'#e052b8',hair:'#22152b',style:1,rarity:4,weapon:'scythe',anim:'reap',hat:'mage'},
    {name:'Bramwell',role:'Przywoływacz',sub:'Zaklinacz Kruków',skill:'Stado Kruków',type:'summoner',summonKind:'spirit',color:'#7098c9',hair:'#2d3847',style:2,rarity:1,weapon:'stormOrb',anim:'levitate'},

    // 20-28: Bufferzy, Bardowie, Kapłani i Paladyni Aur (Wzmacniają całą drużynę!)
    {name:'Aurelia',role:'Buffer',sub:'Arcykapłanka',skill:'Błogosławieństwo Światła',type:'buffer',buffKind:'all',color:'#ffe270',hair:'#fff2b8',style:1,rarity:4,weapon:'stormOrb',anim:'levitate',hat:'mage'},
    {name:'Luteo',role:'Buffer',sub:'Bard Bitewny',skill:'Pieśń Furii',type:'buffer',buffKind:'atk',color:'#ff9d5c',hair:'#c96a38',style:2,rarity:1,weapon:'bow',anim:'bowdraw',band:'#ff9d5c'},
    {name:'Seraphin',role:'Buffer',sub:'Paladyn Aury',skill:'Tarcza Wiary',type:'buffer',buffKind:'def',color:'#6ecbff',hair:'#e8d595',style:0,rarity:3,weapon:'hammer',anim:'smash',band:'#6ecbff'},
    {name:'Thalia',role:'Buffer',sub:'Tancerka Wiatru',skill:'Rytm Przyspieszenia',type:'buffer',buffKind:'haste',color:'#70f0b5',hair:'#9ef7d0',style:1,rarity:2,weapon:'iceWand',anim:'frostspin',elf:true},
    {name:'Orik',role:'Buffer',sub:'Chorąży Króla',skill:'Sztandar Chwały',type:'buffer',buffKind:'atk',color:'#f0b84a',hair:'#8a522b',style:0,rarity:2,weapon:'spear',anim:'thrust',beard:true},
    {name:'Elowen',role:'Buffer',sub:'Wyrocznia Gwiazd',skill:'Astralna Harmonia',type:'buffer',buffKind:'all',color:'#a88eff',hair:'#dce6ff',style:1,rarity:3,weapon:'stormOrb',anim:'levitate',hat:'mage'},
    {name:'Gideon',role:'Buffer',sub:'Kapelan Stalowy',skill:'Mur Żelaza',type:'buffer',buffKind:'def',color:'#8cb4d9',hair:'#c4ced9',style:0,rarity:1,weapon:'hammer',anim:'smash',beard:true},
    {name:'Mirella',role:'Buffer',sub:'Alchemiczka',skill:'Eliksir Mocy',type:'buffer',buffKind:'haste',color:'#9ef05c',hair:'#e88446',style:1,rarity:2,weapon:'fireStaff',anim:'pillar'},
    {name:'Solarius',role:'Buffer',sub:'Prorok Słońca',skill:'Korona Świtu',type:'buffer',buffKind:'all',color:'#ffcf42',hair:'#ffe88a',style:0,rarity:4,weapon:'fireStaff',anim:'pillar',hat:'mage'},

    // 29-36: Paladyni, Rycerze, Tanki i Skrytobójcy
    {name:'Ragnar',role:'Wojownik',sub:'Wiking Topora',skill:'Cios Północy',type:'melee',color:'#d96b43',hair:'#c97a36',style:2,rarity:1,weapon:'axe',anim:'whirl',beard:true,wild:true},
    {name:'Valeria',role:'Wojownik',sub:'Paladynka Świtu',skill:'Święty Bastion',type:'melee',color:'#ffe06e',hair:'#f5cf78',style:1,rarity:3,weapon:'sword',anim:'slash',band:'#ffe06e'},
    {name:'Kuro',role:'Wojownik',sub:'Samuraj Cienia',skill:'Błysk Katany',type:'melee',color:'#e84a5f',hair:'#1e222e',style:2,rarity:3,weapon:'sword',anim:'slash',band:'#e84a5f'},
    {name:'Brutus',role:'Wojownik',sub:'Żelazny Goliat',skill:'Taran Bastionu',type:'melee',color:'#8d9cb0',hair:'#4b5361',style:0,rarity:1,weapon:'hammer',anim:'smash',beard:true},
    {name:'Zara',role:'Wojownik',sub:'Ostrze Pustyni',skill:'Wir Piasku',type:'melee',color:'#f0a442',hair:'#2e221e',style:1,rarity:2,weapon:'daggers',anim:'flurry'},
    {name:'Thane',role:'Wojownik',sub:'Rycerz Smoka',skill:'Smocze Uderzenie',type:'melee',color:'#ff5938',hair:'#3b2424',style:0,rarity:4,weapon:'spear',anim:'thrust',band:'#ff5938'},
    {name:'Fenris',role:'Wojownik',sub:'Łowca Wilków',skill:'Kły Furii',type:'melee',color:'#70a8cc',hair:'#b8c8d8',style:2,rarity:2,weapon:'axe',anim:'whirl',wild:true},
    {name:'Shade',role:'Wojownik',sub:'Widmowy Ninja',skill:'Krok Cienia',type:'melee',color:'#8a66e8',hair:'#1c1829',style:2,rarity:2,weapon:'daggers',anim:'flurry',wild:true},

    // 37-43: Magowie Żywiołów, Czasu i Arkanów
    {name:'Pyra',role:'Mag',sub:'Piromantka',skill:'Piekielna Kula',type:'fire',color:'#ff542e',hair:'#ff9842',style:1,rarity:2,weapon:'fireStaff',anim:'pillar',hat:'mage'},
    {name:'Glacius',role:'Mag',sub:'Arcymag Zimy',skill:'Wieczna Zima',type:'ice',color:'#5ce1ff',hair:'#e6f7ff',style:0,rarity:3,weapon:'iceWand',anim:'frostspin',hat:'mage',beard:true},
    {name:'Zephyr',role:'Mag',sub:'Mag Huraganu',skill:'Oko Cyklonu',type:'storm',color:'#7ef0c8',hair:'#c7fff0',style:2,rarity:2,weapon:'stormOrb',anim:'levitate',elf:true},
    {name:'Chronos',role:'Mag',sub:'Mag Czasu',skill:'Pęknięcie Czasu',type:'storm',color:'#ffd15c',hair:'#e3e8f0',style:0,rarity:4,weapon:'stormOrb',anim:'levitate',hat:'mage',beard:true},
    {name:'Ember',role:'Mag',sub:'Czarodziejka Popiołu',skill:'Fala Żaru',type:'fire',color:'#ff884d',hair:'#b83e2a',style:1,rarity:0,weapon:'fireStaff',anim:'pillar'},
    {name:'Freyja',role:'Mag',sub:'Runiczna Czarodziejka',skill:'Runa Mrozu',type:'ice',color:'#7aa6ff',hair:'#ffe6a3',style:1,rarity:2,weapon:'iceWand',anim:'frostspin',elf:true},
    {name:'Aether',role:'Mag',sub:'Mag Kosmosu',skill:'Supernowa',type:'storm',color:'#d470ff',hair:'#f0d9ff',style:0,rarity:4,weapon:'stormOrb',anim:'levitate',hat:'mage'},

    // 44-49: Łucznicy, Kusznicy i Tropiciele
    {name:'Robin',role:'Łucznik',sub:'Zwiadowca',skill:'Celny Strzał',type:'ranged',color:'#6ec95a',hair:'#8a5430',style:0,rarity:0,weapon:'bow',anim:'bowdraw'},
    {name:'Kestrel',role:'Łucznik',sub:'Sokoli Strzelec',skill:'Deszcz Strzał',type:'ranged',color:'#e8b854',hair:'#523824',style:2,rarity:1,weapon:'longbow',anim:'leapbow'},
    {name:'Sylas',role:'Łucznik',sub:'Łowca Demonów',skill:'Przebijający Bełt',type:'ranged',color:'#ff5c78',hair:'#2a202b',style:2,rarity:3,weapon:'crossbow',anim:'snipe',band:'#ff5c78'},
    {name:'Lyanna',role:'Łucznik',sub:'Łuczniczka Mrozu',skill:'Lodowa Strzała',type:'ranged',color:'#75d9ff',hair:'#dceeff',style:1,rarity:2,weapon:'longbow',anim:'leapbow',elf:true},
    {name:'Hawke',role:'Łucznik',sub:'Mistrz Kuszy',skill:'Ciężka Salwa',type:'ranged',color:'#94a8bd',hair:'#423934',style:0,rarity:2,weapon:'crossbow',anim:'snipe',beard:true},
    {name:'Artemis',role:'Łucznik',sub:'Bogini Łowów',skill:'Księżycowa Salwa',type:'ranged',color:'#e0c2ff',hair:'#fff5d6',style:1,rarity:4,weapon:'longbow',anim:'leapbow',elf:true}
  ],
  summons:[
    {name:'Iskra Życia',       role:'Leczenie',           kind:'heal',    color:'#6ef0a8',heal:16,dmg:0,  cost:120,  stage:2, rarity:1, desc:'Leczy najciężej rannego bohatera co 1 s.'},
    {name:'Duch Rosy',         role:'Mana + Leczenie',    kind:'mana',    color:'#63d8ff',heal:22,dmg:0,  cost:350,  stage:3, rarity:1, desc:'Leczy drużynę i odnawia +10 many każdemu.'},
    {name:'Kryształowy Golem', role:'Obrona + Leczenie',  kind:'shield',  color:'#70e6ff',heal:26,dmg:14, cost:580,  stage:4, rarity:2, desc:'Daje +18% obrony drużynie i wspiera tanków.'},
    {name:'Feniks Świtu',      role:'Ogień + Leczenie',   kind:'phoenix', color:'#ffae42',heal:34,dmg:38, cost:850,  stage:5, rarity:3, desc:'Leczy sojuszników i razi wrogów kulą ognia.'},
    {name:'Smoczek Burzy',     role:'Atak Błyskawic',     kind:'dragon',  color:'#c57dff',heal:14,dmg:54, cost:1200, stage:6, rarity:3, desc:'Razi do 3 wrogów piorunem i zwiększa +15% ATK.'},
    {name:'Anioł Zaćmienia',   role:'Legendarna Aura',    kind:'angel',   color:'#ff6e9c',heal:44,dmg:46, cost:2000, stage:8, rarity:4, desc:'Leczy całą drużynę, przyspiesza ataki i gromi wrogów.'}
  ],
  stats:['atak','siła','zręczność','inteligencja','wytrzymałość','obrona'],
  statLabels:{atak:'Atak',siła:'Siła',zręczność:'Zręczność',inteligencja:'Inteligencja',wytrzymałość:'Wytrzymałość',obrona:'Obrona'}
};
SP.heroes.forEach((h,i)=>{
  const eyes=['#63a9bd','#e89d45','#72aa70','#88d8ee','#b45861','#ab86e1','#d5a548','#4fa3ff','#6ee8ff','#e27aff','#ff9a42','#ff4d73'];
  h.eye=h.eye||eyes[i%eyes.length];
  if(!h.hits){
    const w=h.weapon||'';
    h.hits=w==='daggers'?5:w==='crossbow'||w==='longbow'||h.type==='ranged'?4:w==='hammer'||w==='axe'?2:h.type==='storm'||h.type==='fire'?3+(i%2):h.role==='Buffer'||h.role==='Przywoływacz'?2+(i%2):3+(i%2);
  }
});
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
  const offensive=slot==='weapon'||slot==='offhand'||slot==='wings';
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
  const noun={weapon:'Ostrza',offhand:'Pieczęci',helmet:'Korony',chest:'Pancerza',boots:'Kroku',shoulders:'Bastionu',legs:'Hartowania',cape:'Cienia',wings:'Skrzydeł'}[item.slot];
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
