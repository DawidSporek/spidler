// Regions, specializations and abilities for the extended campaign.
const SpWorld=(()=>{
  const regions=[
    ['Równina Popiołów','ash'],['Ruiny Asterionu','ruin'],['Lodowa Otchłań','ice'],
    ['Nekropolia','void'],['Płonąca Cytadela','fire'],['Brama Zaćmienia','eclipse'],
    ['Szkarłatne Mokradła','ash'],['Kryształowe Archiwa','ice'],['Twierdza Echa','ruin'],
    ['Las Umarłych Gwiazd','void'],['Kaldera Feniksa','fire'],['Srebrne Pustkowia','ice'],
    ['Krypta Królów','void'],['Złamany Bastion','ruin'],['Morze Żaru','fire'],
    ['Wybrzeże Mgły','ash'],['Pałac Zimy','ice'],['Ołtarz Nocy','void'],
    ['Tron Płomieni','fire'],['Korona Zaćmienia','eclipse']
  ];
  const sites=['Brama','Szlak','Przełęcz','Ołtarz','Dziedziniec','Krypta','Wieża','Sanktuarium','Most','Bastion','Galeria','Fosa','Taras','Komnata','Archiwum','Zaułek','Forteca','Labirynt','Wrota','Tron'];
  const bosses=['Król Popiołów','Strażnik Ruin','Władca Mrozu','Pan Cieni','Władca Żaru','Władca Zaćmienia'];
  const abilityRows=[
    [['Wir ostrza','spin',1.8,2],['Wstrząs ziemi','quake',2.4,3],['Furia strażnika','fury',2.8,2],['Pęknięcie areny','rupture',3.3,5]],
    [['Fireball','fireball',1.9,1],['Płonący krąg','ringfire',2.2,3],['Deszcz meteorów','meteor',2.9,4],['Erupcja','eruption',3.5,5]],
    [['Multishot','multishot',1.8,3],['Naładowany strzał','charged',2.5,1],['Deszcz strzał','arrowrain',2.8,4],['Salwa światła','volley',3.4,5]],
    [['Lodowe kolce','iceground',1.9,2],['Lodowa nova','icenova',2.3,3],['Zamieć','blizzard',2.9,4],['Lodowiec','glacier',3.5,5]],
    [['Wir furii','spin',1.7,3],['Rozłam','quake',2.4,3],['Gniew wojownika','fury',2.9,2],['Sejsmiczna fala','rupture',3.6,5]],
    [['Piorun z góry','lightning',2,1],['Łańcuch burzy','chain',2.3,3],['Pole elektryczne','electric',2.9,4],['Nawałnica','thunder',3.5,5]],
    [['Znak natury','nature',1.9,2],['Grad liści','multishot',2.4,3],['Deszcz strzał','arrowrain',2.9,4],['Korzenie','roots',3.5,5]],
    [['Młot Światła','quake',1.9,2],['Święta Fala','rupture',2.4,3],['Gniew Paladyna','fury',2.9,2],['Sąd Niebios','quake',3.5,5]],
    [['Salwa Bełtów','multishot',1.9,3],['Przebijający Bełt','charged',2.4,1],['Grad Cieni','arrowrain',2.9,4],['Egzekucja','volley',3.5,5]],
    [['Żniwo Dusz','chain',1.9,2],['Krąg Cieni','electric',2.4,3],['Burza Dusz','thunder',3.0,4],['Klątwa Otchłani','lightning',3.6,5]],
    [['Szarża Walkirii','spin',1.9,3],['Grom Włóczni','quake',2.5,3],['Złota Egida','fury',3.0,2],['Gniew Walhalli','rupture',3.6,5]],
    [['Taniec Ostrzy','spin',1.9,2],['Cięcie Cienia','fury',2.4,2],['Krwawe Ostrza','quake',2.9,3],['Krwawa Burza','rupture',3.5,5]]
  ];
  const unlocks=[5,12,25,40],cooldowns=[10,11.5,13,14.5],manaCosts=[20,25,30,35];
  // Exactly one area ability per hero.
  const areaIndex=[0,1,0,1,3,1,2,1,0,2,0,1];
  const roleTemplates={
    summoner:[['Przyzwanie Cienia','chain',1.8,2],['Krąg Duchów','electric',2.3,3],['Rój Przywołańców','thunder',2.9,4],['Klątwa Otchłani','lightning',3.5,5]],
    buffer:  [['Aura Mocy','nature',1.6,2],['Pieśń Odwagi','ringfire',2.1,3],['Święta Fala','electric',2.7,4],['Błogosławieństwo','volley',3.3,5]],
    fire:    [['Kula Ognia','fireball',1.9,1],['Krąg Płomieni','ringfire',2.3,3],['Deszcz Meteorów','meteor',2.9,4],['Erupcja','eruption',3.5,5]],
    ice:     [['Lodowe Kolce','iceground',1.9,2],['Lodowa Nova','icenova',2.3,3],['Zamieć','blizzard',2.9,4],['Lodowiec','glacier',3.5,5]],
    storm:   [['Piorun','lightning',2.0,1],['Łańcuch Burzy','chain',2.3,3],['Pole Energii','electric',2.9,4],['Nawałnica','thunder',3.5,5]],
    ranged:  [['Wielostrzał','multishot',1.8,3],['Celny Strzał','charged',2.4,1],['Deszcz Strzał','arrowrain',2.9,4],['Salwa Światła','volley',3.4,5]],
    melee:   [['Wir Ostrza','spin',1.8,2],['Wstrząs Ziemi','quake',2.4,3],['Furia Bojowa','fury',2.9,2],['Pęknięcie Areny','rupture',3.5,5]]
  };
  const skills=id=>{
    const h=SP.heroes[id];
    const baseHits=h?.hits||3;
    const row=abilityRows[id]||(roleTemplates[h?.type]||roleTemplates.melee).map((r,i)=>i===0&&h?.skill?[h.skill,r[1],r[2],r[3]]:r);
    const aIdx=areaIndex[id]??(id%3);
    const tierAdd=[1,2,3,5];
    return row.map(([name,fx,mult],i)=>({
      name,fx,mult,targets:i===aIdx?8:1,level:unlocks[i],
      cooldown:cooldowns[i],mana:manaCosts[i],
      hits:Math.min(10,baseHits+tierAdd[i]+((id+i)%2))
    }));
  };
  const regionOf=stage=>Math.floor(stage/20);
  const loc=stage=>{
    const region=regionOf(stage),sub=stage%20,[name,theme]=regions[region];
    const base=SP.locations.find(l=>l.theme===theme)||SP.locations[0];
    return {name:sites[sub]+' · '+name,region,sub,theme,enemy:base.enemy,boss:bosses[SP.locations.indexOf(base)]+' · '+(sub+1)};
  };
  const xpNeed=level=>80+level*25;
  const quests=[
    {key:'kills',name:'Łowca potworów',icon:'†',base:12},
    {key:'waves',name:'Oczyszczanie szlaku',icon:'⚑',base:5},
    {key:'bosses',name:'Pogromca bossów',icon:'♜',base:2},
    {key:'loot',name:'Zbieracz łupów',icon:'◇',base:6},
    {key:'crafts',name:'Mistrz rzemiosła',icon:'⚒',base:2},
    {key:'heals',name:'Wsparcie duchów',icon:'✧',base:5}
  ];
  const goal=(q,tier)=>Math.ceil(q.base*Math.pow(1.35,tier));
  return {regions,loc,regionOf,skills,xpNeed,quests,goal,total:400};
})();
