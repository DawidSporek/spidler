const SpCore=(()=>{
  const WAVES=20;
  const slotRules=[{stage:3,cost:300},{stage:5,cost:850}];
  const summonRules=[{stage:2,cost:120},{stage:3,cost:350},{stage:4,cost:580},{stage:5,cost:850},{stage:6,cost:1200},{stage:8,cost:2000}];
  function migrate(s){
    if(!s)s=newGame();
    if(s.version===2){
      s.stage=Math.min(19,s.stage)*20;s.unlocked=Math.min(19,s.unlocked)*20;
      s.cleared=s.cleared.map(n=>Math.min(19,n)*20);
      s.wave=s.wave===2?19:s.wave;s.battle=null;
      if(s.phase==='loot'){s.phase='fight';s.pending=null;}
      if(s.phase==='complete'){s.phase='fight';s.wave=0;}
      s.version=3;
    }
    if(s.version!==3)return migrate(newGame());
    s.paused=false;
    s.speed=1;
    s.worldOffset??=0;
    s.xp??=SP.heroes.map(()=>0);
    s.levels=Array.isArray(s.levels)?s.levels:SP.heroes.map(()=>1);
    while(s.levels.length<SP.heroes.length)s.levels.push(1);
    while(s.xp.length<SP.heroes.length)s.xp.push(0);
    if(!Array.isArray(s.heroRarities))s.heroRarities=[];
    while(s.heroRarities.length<SP.heroes.length)s.heroRarities.push(rollRarity(0));
    s.bestWave=s.bestWave&&typeof s.bestWave==='object'?s.bestWave:{};
    s.bestWave[s.stage]=Math.max(s.bestWave[s.stage]||0,s.wave||0);
    s.keys=Number.isFinite(s.keys)?Math.max(0,Math.floor(s.keys)):3;
    s.heroKeys=Number.isFinite(s.heroKeys)?Math.max(0,Math.floor(s.heroKeys)):1;
    s.townHall=Number.isFinite(s.townHall)?Math.max(1,Math.floor(s.townHall)):1;
    s.tech=s.tech&&typeof s.tech==='object'?s.tech:{atk:0,hp:0,mana:0,archer:0};
    if(!s.techResearch||typeof s.techResearch!=='object')s.techResearch=null;
    s.buildings=s.buildings&&typeof s.buildings==='object'?s.buildings:{goldmine:0,quarry:0,watchtower:0,tavern:0};
    s.buildingTimers=s.buildingTimers&&typeof s.buildingTimers==='object'?s.buildingTimers:{};
    s.buildingFrac=s.buildingFrac&&typeof s.buildingFrac==='object'?s.buildingFrac:{gold:0,ore:0};
    s.arenaRating=Number.isFinite(s.arenaRating)?Math.max(100,Math.floor(s.arenaRating)):1000;
    s.arenaWins=Number.isFinite(s.arenaWins)?Math.max(0,Math.floor(s.arenaWins)):0;
    s.arenaLosses=Number.isFinite(s.arenaLosses)?Math.max(0,Math.floor(s.arenaLosses)):0;
    s.tutorialStep=Number.isFinite(s.tutorialStep)?Math.max(0,Math.floor(s.tutorialStep)):0;
    s.tutorialDone=!!s.tutorialDone;
    if(typeof s.nameSet!=='boolean')s.nameSet=!!(s.name&&s.name!=='Podróżnik');
    s.formation=s.formation&&typeof s.formation==='object'?s.formation:{};
    if(typeof s.avatar!=='string'||!s.avatar)s.avatar='hero:'+(s.team?.[0]??0);
    if(!s.sixStarterDone){
      s.sixStarterDone=true;
      s.slots=Math.max(s.slots||3,6);
      for(let hid=0;hid<6;hid++){
        if(!s.roster.includes(hid))s.roster.push(hid);
        if(!s.team.includes(hid)&&s.team.length<s.slots)s.team.push(hid);
      }
      if(s.battle){
        for(const id of s.team){
          if(s.battle.hp[id]===undefined)s.battle.hp[id]=heroMax(s,id);
          if(s.battle.heroTimers[id]===undefined)s.battle.heroTimers[id]=.3;
          if(!s.battle.skillTimers[id])s.battle.skillTimers[id]=SpWorld.skills(id).map(()=>0);
          if(s.battle.stun[id]===undefined)s.battle.stun[id]=0;
        }
        SpField.ensureTeam(s);
      }
    }
    if(!s.heroEquipped||typeof s.heroEquipped!=='object'){
      s.heroEquipped={};
      const first=s.team[0]??0;
      s.heroEquipped[first]={...(s.equipped||{})};
    }
    for(const id of (s.roster||s.team||[])){
      s.heroEquipped[id]??={};
      for(const [slot] of SP.slots)if(s.heroEquipped[id][slot]===undefined)s.heroEquipped[id][slot]=null;
    }
    s.progress??=Object.fromEntries(SpWorld.quests.map(q=>[q.key,0]));
    s.accountXp??=Math.max(0,(s.progress.waves||0)*35+s.stage*100);
    s.claims??=Object.fromEntries(SpWorld.quests.map(q=>[q.key,0]));
    s.storyClaims=s.storyClaims&&typeof s.storyClaims==='object'?s.storyClaims:{};
    if(!s.tavern||!Array.isArray(s.tavern.slots))refreshTavern(s);
    if(!s.kingdomPos||!Number.isFinite(s.kingdomPos.x)||!Number.isFinite(s.kingdomPos.y)){
      s.kingdomPos={x:randInt(420,4780),y:randInt(360,3240)};
    }
    s.defeatedBosses=s.defeatedBosses&&typeof s.defeatedBosses==='object'?s.defeatedBosses:{};
    if(typeof s.guildId!=='string')s.guildId=null;
    if(typeof s.guildName!=='string')s.guildName='';
    if(typeof s.guildTag!=='string')s.guildTag='';
    if(!Array.isArray(s.kingdomMarches))s.kingdomMarches=[];
    if(!Array.isArray(s.raidLog))s.raidLog=[];
    if(!Array.isArray(s.mail))s.mail=[];
    if(!Array.isArray(s.summonLevels))s.summonLevels=[];
    while(s.summonLevels.length<SP.summons.length)s.summonLevels.push(1);
    if(!Array.isArray(s.kingdomAtkTeam)||!s.kingdomAtkTeam.length)s.kingdomAtkTeam=(s.team||[0]).slice(0,6);
    if(!Array.isArray(s.kingdomDefTeam)||!s.kingdomDefTeam.length)s.kingdomDefTeam=(s.team||[0]).slice(0,6);
    if(!Number.isFinite(s.lastSeen))s.lastSeen=Date.now();
    if(s.pendingAfk&&typeof s.pendingAfk!=='object')s.pendingAfk=null;
    s.mana??=SP.heroes.map((_,id)=>manaMax(s,id));
    while(s.mana.length<SP.heroes.length)s.mana.push(manaMax(s,s.mana.length));
    ensureVillageWorkers(s);
    SpField.ensureTeam(s);
    if(s.battle)s.battle.drops??=[];
    if(s.battle)s.battle.healTimer=Math.min(1,s.battle.healTimer??1);
    return s;
  }
  const emptyGear=()=>Object.fromEntries(SP.slots.map(([slot])=>[slot,null]));
  const heroGear= (s,id)=>{
    s.heroEquipped??={};
    if(!s.heroEquipped[id])s.heroEquipped[id]=emptyGear();
    return s.heroEquipped[id];
  };
  const findItemOwner=(s,itemId)=>{
    for(const id of (s.roster||s.team||[])){
      const g=heroGear(s,id);
      for(const [slot] of SP.slots)if(g[slot]===itemId)return {hero:id,slot};
    }
    return null;
  };
  const equippedItems=s=>{
    const seen=new Set(),out=[];
    for(const id of s.team){
      const g=heroGear(s,id);
      for(const [slot] of SP.slots){
        const itemId=g[slot];
        if(!itemId||seen.has(itemId))continue;
        const it=s.inventory.find(i=>i.id===itemId);
        if(it){seen.add(itemId);out.push(it);}
      }
    }
    return out;
  };
  function equipHero(s,heroId,itemId){
    if(!(s.roster||s.team||[]).includes(heroId))return false;
    const it=s.inventory.find(i=>i.id===itemId);if(!it)return false;
    const owner=findItemOwner(s,itemId);
    if(owner)heroGear(s,owner.hero)[owner.slot]=null;
    heroGear(s,heroId)[it.slot]=itemId;
    if(heroId===s.team[0])s.equipped[it.slot]=itemId;
    return true;
  }
  function unequipHeroSlot(s,heroId,slot){
    const g=heroGear(s,heroId);
    if(!g[slot])return false;
    g[slot]=null;
    if(heroId===s.team[0])s.equipped[slot]=null;
    return true;
  }
  function removeFromTeam(s,heroId){
    if(s.team.length<=1||!s.team.includes(heroId))return false;
    s.team=s.team.filter(id=>id!==heroId);
    return true;
  }
  function heroTotals(s,heroId){
    const result=Object.fromEntries(SP.stats.map(k=>[k,0]));
    const g=heroGear(s,heroId);
    for(const [slot] of SP.slots){
      const it=s.inventory.find(i=>i.id===g[slot]);
      if(it)Object.entries(it.stats).forEach(([k,v])=>result[k]+=v);
    }
    return result;
  }
  const powerParts=s=>({
    equipment:equippedItems(s).reduce((n,i)=>n+itemPower(i),0),
    heroes:s.team.reduce((n,id)=>n+100+s.levels[id]*18,0),
    summons:s.placed.reduce((n,id)=>{
      const sm=SP.summons[id];if(!sm)return n;
      const lv=s.summonLevels?.[id]||1;
      return n+25+Math.round((sm.heal+(sm.dmg||0))*2*(1+(lv-1)*0.22));
    },0)
  });
  const power=s=>Object.values(powerParts(s)).reduce((a,b)=>a+b,0);
  const accountLevel=s=>s.townHall||1;
  const techDefs=[
    {key:'atk',    name:'Taktyka ataku',     desc:'+8% obrażeń wszystkich bohaterów / poz.',             icon:'⚔', baseCost:120, baseSec:60,  x:50, y:470, req:[]},
    {key:'hp',     name:'Fortyfikacja HP',   desc:'+10% maks. HP wszystkich bohaterów / poz.',           icon:'❤', baseCost:140, baseSec:90,  x:26, y:370, req:['atk']},
    {key:'mana',   name:'Kręgi many',        desc:'+12% regeneracji many / poz.',                        icon:'✦', baseCost:160, baseSec:120, x:74, y:370, req:['atk']},
    {key:'armor',  name:'Pancerz straży',    desc:'+12% maks. HP i wytrzymałości drużyny / poz.',        icon:'🛡', baseCost:190, baseSec:140, x:18, y:270, req:['hp']},
    {key:'archer', name:'Mistrzostwo łuku',  desc:'+15% obrażeń łuczników / poz.',                       icon:'➶', baseCost:180, baseSec:180, x:50, y:270, req:['hp','mana']},
    {key:'mage',   name:'Tajemnice magii',   desc:'+15% obrażeń magów / poz.',                           icon:'🔮', baseCost:200, baseSec:180, x:82, y:270, req:['mana']},
    {key:'warrior',name:'Szał wojownika',    desc:'+15% obrażeń wojowników / poz.',                      icon:'🪓', baseCost:240, baseSec:210, x:18, y:170, req:['armor']},
    {key:'econ',   name:'Skarbiec królestwa',desc:'+15% pasywnego złota wioski / poz.',                  icon:'🪙', baseCost:220, baseSec:180, x:50, y:170, req:['archer']},
    {key:'crit',   name:'Furia burzy',       desc:'+10% obrażeń i +8% regeneracji many / poz.',          icon:'⚡', baseCost:260, baseSec:240, x:82, y:170, req:['mage']},
    {key:'titan',  name:'Moc Tytanów',       desc:'+14% maks. HP i +10% obrażeń wszystkich / poz.',      icon:'👑', baseCost:360, baseSec:300, x:34, y:68,  req:['warrior','econ']},
    {key:'ascend', name:'Wyniesienie',       desc:'+15% obrażeń i +15% regeneracji many / poz.',         icon:'🌟', baseCost:380, baseSec:300, x:66, y:68,  req:['econ','crit']},
  ];
  function techUnlocked(s,key){
    const d=techDefs.find(t=>t.key===key);if(!d)return false;
    return (d.req||[]).every(rk=>(s.tech?.[rk]||0)>=1);
  }
  const townHallCost=s=>({gold:Math.round(250*Math.pow(1.65,(s.townHall||1)-1)),ore:Math.round(12*Math.pow(1.45,(s.townHall||1)-1))});
  function upgradeTownHall(s){
    const c=townHallCost(s);
    if(s.gold<c.gold||(s.ore||0)<c.ore)return false;
    s.gold-=c.gold;s.ore=(s.ore||0)-c.ore;s.townHall=(s.townHall||1)+1;return true;
  }
  const techCost=(s,key)=>{
    const d=techDefs.find(t=>t.key===key);if(!d)return 0;
    const lv=s.tech?.[key]||0;
    return Math.round(d.baseCost*Math.pow(1.6,lv));
  };
  const techDurationSec=(s,key)=>{
    const d=techDefs.find(t=>t.key===key);if(!d)return 60;
    const lv=s.tech?.[key]||0;
    // Starts at 1–3 minutes, scaling up to ~1 hour at higher levels!
    const mults=[1,3,10,20,35,60];
    return Math.round(d.baseSec*(mults[Math.min(mults.length-1,lv)]||60));
  };
  function startTech(s,key){
    const d=techDefs.find(t=>t.key===key);
    if(!d||s.techResearch||!techUnlocked(s,key))return false;
    const lv=s.tech?.[key]||0;
    if(lv>=(s.townHall||1)*2)return false;
    const cost=techCost(s,key);
    if(s.gold<cost)return false;
    s.gold-=cost;
    const now=Date.now();
    const dur=techDurationSec(s,key)*1000;
    s.techResearch={key,startedAt:now,endsAt:now+dur,totalMs:dur};
    return true;
  }
  function checkTechDone(s){
    if(!s.techResearch)return null;
    if(Date.now()<s.techResearch.endsAt)return null;
    const k=s.techResearch.key;
    s.tech??={atk:0,hp:0,mana:0,archer:0};
    s.tech[k]=(s.tech[k]||0)+1;
    s.techResearch=null;
    return techDefs.find(t=>t.key===k)||null;
  }
  function recruitWithKey(s,id){
    if(!SP.heroes[id]||s.roster.includes(id))return false;
    if((s.heroKeys||0)<1)return false;
    if(!Array.isArray(s.heroRarities))s.heroRarities=[];
    s.heroRarities[id]=rollRarity(0);
    s.heroKeys-=1;s.roster.push(id);
    if(s.team.length<s.slots&&!s.team.includes(id))s.team.push(id);
    ensureVillageWorkers(s);
    return true;
  }
  function totals(s){
    const result=Object.fromEntries(SP.stats.map(k=>[k,0]));
    equippedItems(s).forEach(i=>Object.entries(i.stats).forEach(([k,v])=>result[k]+=v));return result;
  }
  const buildingDefs=[
    {key:'guildhall',  name:'Sala Gildii',      desc:'Odblokowuje zakładkę Gildie oraz +5% ataku drużyny / poz.', icon:'🛡',  baseGold:160, baseOre:2,  maxPerTh:2, reqTh:1, reqHeroes:6},
    {key:'goldmine',   name:'Kopalnia złota',   desc:'+2 złota/s za poziom (pasywny dochód)',     icon:'⛏',  baseGold:100, baseOre:0,  maxPerTh:2, reqTh:1, reqHeroes:6},
    {key:'quarry',     name:'Kamieniołom',      desc:'+0.25 rudy/s za poziom (surowce)',          icon:'🪨', baseGold:120, baseOre:0,  maxPerTh:2, reqTh:1, reqHeroes:6},
    {key:'farm',       name:'Farma',            desc:'+1.5 złota/s i +4% HP drużyny / poz.',      icon:'🌾', baseGold:110, baseOre:0,  maxPerTh:2, reqTh:1, reqHeroes:6},
    {key:'lumber',     name:'Tartak',           desc:'+0.2 rudy/s i +2% ataku / poz.',            icon:'🪵', baseGold:130, baseOre:0,  maxPerTh:2, reqTh:1, reqHeroes:6},
    {key:'windmill',   name:'Wiatrak',          desc:'+2.5 złota/s i +4% maks. HP / poz.',        icon:'🌬', baseGold:150, baseOre:2,  maxPerTh:2, reqTh:1, reqHeroes:7},
    {key:'smithy',     name:'Kuźnia',           desc:'+5% obrażeń drużyny / poz.',                icon:'⚒',  baseGold:180, baseOre:4,  maxPerTh:2, reqTh:2, reqHeroes:8},
    {key:'watchtower', name:'Wieża strażnicza', desc:'+6% maks. HP drużyny / poz.',               icon:'🗼', baseGold:180, baseOre:5,  maxPerTh:2, reqTh:2, reqHeroes:8},
    {key:'tavern',     name:'Gospoda',          desc:'+8% złota z potyczek / poz.',               icon:'🍺', baseGold:200, baseOre:6,  maxPerTh:2, reqTh:2, reqHeroes:9},
    {key:'market',     name:'Targowisko',       desc:'+10% złota z potyczek / poz.',              icon:'🏪', baseGold:220, baseOre:6,  maxPerTh:2, reqTh:2, reqHeroes:9},
    {key:'deepmine',   name:'Głęboka kopalnia', desc:'+3 złota/s i +0.3 rudy/s / poz.',           icon:'⛏',  baseGold:210, baseOre:5,  maxPerTh:2, reqTh:2, reqHeroes:10},
    {key:'sawmill2',   name:'Leśny tartak',     desc:'+0.35 rudy/s i +3% ataku / poz.',           icon:'🪓', baseGold:200, baseOre:4,  maxPerTh:2, reqTh:2, reqHeroes:10},
    {key:'fishery',    name:'Przystań rybacka', desc:'+3 złota/s i +5% regeneracji many / poz.',  icon:'🎣', baseGold:220, baseOre:5,  maxPerTh:2, reqTh:2, reqHeroes:11},
    {key:'academy',    name:'Akademia',         desc:'+8% regeneracji many / poz.',               icon:'📚', baseGold:260, baseOre:9,  maxPerTh:2, reqTh:3, reqHeroes:12},
    {key:'alchemist',  name:'Alchemik',         desc:'+6% obrażeń i +6% HP / poz.',               icon:'🧪', baseGold:280, baseOre:10, maxPerTh:2, reqTh:3, reqHeroes:13},
    {key:'stable',     name:'Stajnia',          desc:'+4% ataku i +1 złota/s / poz.',             icon:'🐎', baseGold:270, baseOre:8,  maxPerTh:2, reqTh:3, reqHeroes:14},
    {key:'chapel',     name:'Kaplica',          desc:'+8% maks. HP i +5% regeneracji many / poz.',icon:'⛪', baseGold:340, baseOre:14, maxPerTh:2, reqTh:4, reqHeroes:16},
    {key:'treasury',   name:'Skarbiec',         desc:'+4 złota/s za poziom (bogactwo wioski)',    icon:'💰', baseGold:360, baseOre:16, maxPerTh:2, reqTh:4, reqHeroes:18},
  ];
  const featureUnlocks={
    'Wyprawa':     {label:'Od początku',            check:()=>true},
    'Królestwo':   {label:'Od początku',            check:()=>true},
    'Drużyna':     {label:'Od początku',            check:()=>true},
    'Ustawienia':  {label:'Od początku',            check:()=>true},
    'Ekwipunek':   {label:'Lokacja 1 · Fala 4',     check:s=>(s.unlocked||0)>=1||(s.bestWave?.[0]||0)>=3||(s.wave||0)>=3},
    'Misje':       {label:'Lokacja 1 · Fala 6',     check:s=>(s.unlocked||0)>=1||(s.bestWave?.[0]||0)>=5||(s.wave||0)>=5},
    'Skrzynki':    {label:'Lokacja 2',              check:s=>(s.unlocked||0)>=1},
    'Mapa':        {label:'Lokacja 2',              check:s=>(s.unlocked||0)>=1},
    'Wioska':      {label:'Lokacja 3',              check:s=>(s.unlocked||0)>=2},
    'Gildia':      {label:'Zbuduj Salę Gildii w Wiosce', check:s=>(s.buildings?.guildhall||0)>=1},
    'Przywołańce': {label:'Lokacja 4',              check:s=>(s.unlocked||0)>=3},
    'Arena':       {label:'Lokacja 5',              check:s=>(s.unlocked||0)>=4},
    'Ranking':     {label:'Lokacja 6',              check:s=>(s.unlocked||0)>=5},
  };
  const isUnlocked=(s,name)=>featureUnlocks[name]?featureUnlocks[name].check(s):true;
  const unlockText=name=>featureUnlocks[name]?featureUnlocks[name].label:'';
  const buildingCost=(s,key)=>{
    const d=buildingDefs.find(b=>b.key===key);if(!d)return {gold:0,ore:0};
    const lv=s.buildings?.[key]||0;
    return {
      gold:Math.round(d.baseGold*Math.pow(1.6,lv)),
      ore:lv===0?d.baseOre:Math.round((d.baseOre+2)*Math.pow(1.45,lv))
    };
  };
  function assignRandomHeroesToBuilding(s,key,count=2){
    s.villageWorkers??={};
    const roster=s.roster||[];
    // Prefer completely free heroes first; if none left, borrow spare heroes from core buildings with >1 worker
    let pool=roster.filter(id=>!s.villageWorkers[id]);
    if(pool.length<count){
      const spare=roster.filter(id=>CORE_BUILDINGS.includes(s.villageWorkers[id])&&workersAt(s,s.villageWorkers[id]).length>1);
      pool=[...pool,...spare];
    }
    for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      const tmp=pool[i];pool[i]=pool[j];pool[j]=tmp;
    }
    for(const hid of pool.slice(0,count)){
      s.villageWorkers[hid]=key;
    }
  }
  function buildingBuildSec(s,key){
    const d=buildingDefs.find(b=>b.key===key);if(!d)return 15;
    const lv=s.buildings?.[key]||0;
    return Math.round((15+((d.reqTh||1)-1)*12)*Math.pow(1.45,lv));
  }
  function upgradeBuilding(s,key){
    const d=buildingDefs.find(b=>b.key===key);if(!d)return false;
    if((s.townHall||1)<(d.reqTh||1))return false;
    s.buildings??={};
    s.buildingTimers??={};
    if(s.buildingTimers[key])return false;
    const lv=s.buildings[key]||0;
    if(lv===0&&(s.roster?.length||0)<(d.reqHeroes||6))return false;
    if(lv>=(s.townHall||1)*d.maxPerTh)return false;
    const c=buildingCost(s,key);
    if(s.gold<c.gold||(s.ore||0)<c.ore)return false;
    s.gold-=c.gold;s.ore=(s.ore||0)-c.ore;
    const sec=buildingBuildSec(s,key);
    s.buildingTimers[key]={endsAt:Date.now()+sec*1000,totalSec:sec,targetLv:lv+1};
    return true;
  }
  function checkBuildingsDone(s){
    if(!s.buildingTimers||typeof s.buildingTimers!=='object')return [];
    const now=Date.now(),done=[];
    for(const key of Object.keys(s.buildingTimers)){
      const tm=s.buildingTimers[key];
      if(!tm||now<tm.endsAt)continue;
      s.buildings??={};
      const prevLv=s.buildings[key]||0;
      s.buildings[key]=tm.targetLv||(prevLv+1);
      delete s.buildingTimers[key];
      if(prevLv===0)assignRandomHeroesToBuilding(s,key,2);
      ensureVillageWorkers(s);
      const d=buildingDefs.find(b=>b.key===key);
      done.push({key,name:d?d.name:key,lv:s.buildings[key]});
    }
    return done;
  }
  const CORE_BUILDINGS=['ratusz','tech','koszary'];
  const isBuildingBuilt=(s,key)=>CORE_BUILDINGS.includes(key)||(s.buildings?.[key]||0)>0;
  function workersAt(s,key){
    const w=s.villageWorkers||{};
    return (s.roster||[]).filter(id=>w[id]===key);
  }
  function ensureVillageWorkers(s){
    if(!s)return;
    s.villageWorkers=s.villageWorkers&&typeof s.villageWorkers==='object'?s.villageWorkers:{};
    const built=[...CORE_BUILDINGS,...buildingDefs.map(b=>b.key).filter(k=>(s.buildings?.[k]||0)>0)];
    for(const k of Object.keys(s.villageWorkers)){
      const hid=Number(k);
      if(!(s.roster||[]).includes(hid)||!built.includes(s.villageWorkers[k]))delete s.villageWorkers[k];
    }
    // Enforce max 2 workers per building (clears old excess assignments from previous saves so extra heroes roam freely!)
    for(const bKey of built){
      const list=workersAt(s,bKey).sort((a,b)=>a-b);
      if(list.length>2){
        for(const extraId of list.slice(2))delete s.villageWorkers[extraId];
      }
    }
    // Ensure the 3 starter buildings each have 2 of the initial starter heroes (0..5)
    for(const bKey of CORE_BUILDINGS){
      const cur=workersAt(s,bKey).length;
      if(cur<2){
        const freeStarters=(s.roster||[]).filter(id=>id<6&&!s.villageWorkers[id]);
        for(const hid of freeStarters.slice(0,2-cur))s.villageWorkers[hid]=bKey;
      }
    }
    // Any built non-core building with 0 workers picks up to 2 free heroes
    for(const bKey of built){
      if(CORE_BUILDINGS.includes(bKey))continue;
      if(workersAt(s,bKey).length===0){
        const free=(s.roster||[]).filter(id=>!s.villageWorkers[id]);
        for(const hid of free.slice(0,2))s.villageWorkers[hid]=bKey;
      }
    }
  }
  function assignWorker(s,heroId,key){
    if(!(s.roster||[]).includes(heroId)||!isBuildingBuilt(s,key))return false;
    s.villageWorkers??={};
    s.villageWorkers[heroId]=key;
    return true;
  }
  function villageIncomeTick(s,dt){
    if(dt<=0)return;
    const b=s.buildings||{};
    const wm=k=>1+workersAt(s,k).length*0.25;
    const gps=((b.goldmine||0)*2*wm('goldmine')+(b.farm||0)*1.5*wm('farm')+(b.stable||0)*1*wm('stable')+(b.treasury||0)*4*wm('treasury')+(b.windmill||0)*2.5*wm('windmill')+(b.deepmine||0)*3*wm('deepmine')+(b.fishery||0)*3*wm('fishery')+workersAt(s,'ratusz').length*1.0)*(1+(s.tech?.econ||0)*0.15);
    const ops=(b.quarry||0)*0.25*wm('quarry')+(b.lumber||0)*0.2*wm('lumber')+(b.deepmine||0)*0.3*wm('deepmine')+(b.sawmill2||0)*0.35*wm('sawmill2');
    if(!gps&&!ops)return;
    s.buildingFrac??={gold:0,ore:0};
    if(gps){
      s.buildingFrac.gold+=gps*dt;
      const g=Math.floor(s.buildingFrac.gold);
      if(g>0){s.buildingFrac.gold-=g;s.gold+=g;}
    }
    if(ops){
      s.buildingFrac.ore+=ops*dt;
      const o=Math.floor(s.buildingFrac.ore);
      if(o>0){s.buildingFrac.ore-=o;s.ore=(s.ore||0)+o;}
    }
  }
  function heroAuraRarity(s,id){
    const base=(Array.isArray(s.heroRarities)&&Number.isInteger(s.heroRarities[id]))?s.heroRarities[id]:(SP.heroes[id]?.rarity||0);
    const gear=heroGear(s,id);
    let best=base;
    for(const itemId of Object.values(gear||{})){
      if(!itemId)continue;
      const it=s.inventory?.find(i=>i.id===itemId);
      if(it&&it.rarity>best)best=it.rarity;
    }
    return Math.max(0,Math.min(4,best));
  }
  function heroMax(s,id){
    const b=s.buildings||{};
    const hpMult=1+(s.tech?.hp||0)*.10+(s.tech?.armor||0)*.12+(s.tech?.titan||0)*.14+(b.watchtower||0)*.06+(b.farm||0)*.04+(b.alchemist||0)*.06+(b.chapel||0)*.08+(b.windmill||0)*.04;
    return Math.round((260+s.levels[id]*32+totals(s).wytrzymałość*4.5)*hpMult);
  }
  function bump(s,key,n=1){s.progress[key]=(s.progress[key]||0)+n;}
  function manaMax(s,id){return 100+s.levels[id]*2;}
  function advanceResources(s,dt){
    const b=s.battle;
    const bd=s.buildings||{};
    const manaMult=1+(s.tech?.mana||0)*.12+(s.tech?.crit||0)*.08+(s.tech?.ascend||0)*.15+(bd.academy||0)*.08+(bd.chapel||0)*.05+(bd.fishery||0)*.05+workersAt(s,'tech').length*.04;
    for(const id of s.team){
      s.mana[id]=Math.min(manaMax(s,id),s.mana[id]+10*manaMult*dt);
      if(!b?.skillTimers?.[id])continue;
      const skills=SpWorld.skills(id);
      b.skillTimers[id]=b.skillTimers[id].map((t,j)=>s.levels[id]>=skills[j].level?Math.max(0,t-dt):t);
    }
  }
  function startWave(s,carriedSkills=null,positions=null){
    const boss=s.wave===WAVES-1,region=SpWorld.regionOf(s.stage);
    const difficulty=1+s.stage*.045+region*region*.014+s.wave*.016;
    const hp=Math.round((195+s.stage*11)*difficulty*(boss?6.8:.78));
    const count=Math.min(30,22+Math.floor(s.wave*.5));
    const peasantsEnd=Math.round(count*.50);
    const mongolsEnd=Math.round(count*.75);
    const kinds=boss?['boss']:Array.from({length:count},(_,j)=>{
      if(j<peasantsEnd)return 'melee';
      if(j<mongolsEnd)return 'archer';
      return j%2===0?'caster':'archer';
    });
    const hpMults=[1,1.45,2.05,2.8];
    const rarities=boss?[5]:kinds.map(()=>{
      const r=Math.random();
      if(s.wave>=3&&r<0.05)return 3;
      if(r<0.16)return 2;
      if(r<0.38)return 1;
      return 0;
    });
    const enemyMax=kinds.map((_,j)=>boss?hp:Math.round(hp*hpMults[rarities[j]]));
    const enemySummons=boss?0:(s.wave>=2?(s.stage>=10?2:1):0);
    const previous=s.battle?.hp;
    s.battle={enemies:[...enemyMax],enemyMax,rarities,kinds,max:hp,enemySummons,gatherTimer:boss?0.6:1.35,
      teamBuffs:{atk:0,def:0,haste:0,atkT:0,defT:0,hasteT:0},heroMinions:[],heroSwingCount:{},
      hp:Object.fromEntries(s.team.map(id=>[id,previous?.[id]!==undefined?Math.min(previous[id],heroMax(s,id)):heroMax(s,id)])),
      heroTimers:Object.fromEntries(s.team.map((id,j)=>[id,.2+j*.24])),
      skillTimers:Object.fromEntries(s.team.map(id=>[id,carriedSkills?.[id]||s.battle?.skillTimers?.[id]||SpWorld.skills(id).map(()=>0)])),
      stun:Object.fromEntries(s.team.map(id=>[id,0])),
      enemyTimers:kinds.map((_,j)=>1.5+j*.12),enemyGlobal:1.5,marks:kinds.map(()=>null),
      enemyHeal:1.4,bossCooldown:7,bossWindup:0,healTimer:1,target:0,drops:[]};
    s.phase='fight';
    s.bestWave??={};
    s.bestWave[s.stage]=Math.max(s.bestWave[s.stage]||0,s.wave);
    SpField.init(s);
    if(positions)for(const id of s.team)if(positions[id])s.battle.field.heroes[id]={...positions[id]};
    else if(s.formation)for(const id of s.team)if(s.formation[id])s.battle.field.heroes[id]={...s.formation[id]};
  }
  function createLoot(s,boss=s.wave===WAVES-1){
    // Enemies drop only keys, materials (ore/essence) and gold; gear comes from region chests.
    return {item:null,ore:Math.random()<(boss?1:.05)?randInt(1,boss?8:3)*(1+Math.floor(s.stage/5)):0,
      essence:boss?randInt(2,4):Math.random()<.015?1:0,
      keys:boss?1:(Math.random()<.05?1:0),
      gold:Math.round((4+s.stage*1.1)*(boss?25:1)),time:2.8};
  }
  function dropEnemy(s,index,events){
    const b=s.battle,p=b.field.enemies[index],loot=createLoot(s,b.kinds[index]==='boss');
    s.gold+=loot.gold;
    const hasMat=!!(loot.item||loot.ore||loot.essence);
    const hasKey=(loot.keys||0)>0;
    if(!hasMat&&!hasKey)return;
    if(hasMat){
      b.drops.push({...loot,keys:0,x:Math.max(20,Math.min(980,p.x)),y:p.y,age:0,key:Date.now()+'-'+Math.random()});
    }
    if(hasKey){
      b.drops.push({item:null,ore:0,essence:0,keys:loot.keys,gold:0,time:loot.time,
        x:Math.max(24,Math.min(976,p.x+(hasMat?14:0))),y:p.y,age:0,key:Date.now()+'-k-'+Math.random()});
    }
    events.push({type:'drop',item:loot.item,keys:loot.keys||0});
  }
  function collectDrops(s,dt,events){
    const b=s.battle;if(!b?.drops||!b.field)return;
    const f=b.field,alive=s.team.filter(id=>b.hp[id]>0);
    if(!alive.length)return;
    f.heroMoving={};f.heroPickup={};
    for(const d of b.drops){
      if(!alive.includes(d.collector)){
        d.collector=alive[(b.pickupTurn||0)%alive.length];
        b.pickupTurn=((b.pickupTurn||0)+1)%alive.length;
        d.pickTime=0;
      }
    }
    const picked=[];
    for(const id of alive){
      const d=b.drops.find(drop=>drop.collector===id);
      if(!d)continue;
      const p=f.heroes[id],goal={x:d.x,y:d.y};
      if(SpField.distance(p,goal)>9){
        f.heroMoving[id]=SpField.move(p,goal,170,dt);continue;
      }
      d.pickTime=(d.pickTime||0)+dt;
      f.heroPickup[id]=Math.min(1,d.pickTime/.45);
      if(d.pickTime>=.45)picked.push(d);
    }
    b.drops=b.drops.filter(d=>!picked.includes(d));
    for(const d of picked){
      if(d.item){s.inventory.push(d.item);bump(s,'loot');}
      s.ore+=d.ore;s.essence+=d.essence;
      if(d.keys)s.keys=(s.keys||0)+d.keys;
      events.push({type:'pickup',hero:d.collector,x:d.x,y:d.y,item:d.item,ore:d.ore,essence:d.essence,keys:d.keys||0});
    }
  }
  function nextLocation(s){
    const b=s.battle;
    s.phase='travel';b.travelCamera=0;b.travelTime=0;
  }
  function beginMarch(s){
    const b=s.battle,f=b.field;
    const starts=Object.fromEntries(s.team.map(id=>[id,{...f.heroes[id]}]));
    const goals=Object.fromEntries(s.team.map(id=>[id,{...(s.formation?.[id]||SpField.heroHomeFor(s.team,id))}]));
    const distance=420+Math.max(0,...s.team.map(id=>starts[id].x-goals[id].x));
    b.march={starts,goals,distance,covered:0,startOffset:s.worldOffset};
    s.phase='march';
  }
  function march(s,dt,events){
    const b=s.battle,f=b.field,m=b.march;
    m.covered=Math.min(m.distance,m.covered+dt*380);
    const p=m.covered/m.distance;
    s.worldOffset=m.startOffset+m.covered;
    f.heroMoving={};
    for(const id of s.team){
      const a=m.starts[id],z=m.goals[id];
      f.heroes[id]={x:a.x+(z.x-a.x)*p,y:a.y+(z.y-a.y)*p};
      f.heroMoving[id]=p<1;
    }
    if(p<1)return;
    const positions=f.heroes,skills=b.skillTimers;
    if(s.wave===WAVES-1){
      s.unlocked=Math.max(s.unlocked,s.stage+1);s.stage++;s.wave=0;s.battle=null;
      events.push({type:'location',stage:s.stage});
    }else s.wave++;
    // Restore full HP and full mana on entering each new wave/stage with a recovery animation!
    s.team.forEach(id=>s.mana[id]=manaMax(s,id));
    startWave(s,skills,positions);
    s.team.forEach(id=>s.battle.hp[id]=heroMax(s,id));
    events.push({type:'waveHeal'});
    events.push({type:'wave',wave:s.wave});
  }
  function travel(s,dt,events){
    const b=s.battle,f=b.field;
    b.travelTime+=dt;
    const done=s.team.every(id=>f.heroes[id].x>=1040);
    if(!done){
      for(const id of s.team){
        const p=f.heroes[id];f.heroMoving[id]=SpField.move(p,{x:1050,y:SpField.heroHomeFor(s.team,id).y},210,dt);
      }
      return;
    }
    const skills=b.skillTimers;
    s.unlocked=Math.max(s.unlocked,s.stage+1);s.stage++;s.wave=0;s.battle=null;
    startWave(s,skills);
    s.phase='enter';
    for(const [j,id] of s.team.entries())s.battle.field.heroes[id]={x:-45-j*30,y:SpField.heroHomeFor(s.team,id).y};
    events.push({type:'location',stage:s.stage});
  }
  function enter(s,dt){
    const f=s.battle.field;let moving=false;
    for(const id of s.team){
      const p=f.heroes[id],goal=s.formation?.[id]||SpField.heroHomeFor(s.team,id);
      f.heroMoving[id]=SpField.move(p,goal,170,dt);
      if(SpField.distance(p,goal)>.5)moving=true;
    }
    if(!moving)s.phase='fight';
  }
  function awardXp(s,amount,events){
    // Heroes level with gold only; keep account XP for account level.
    s.accountXp=(s.accountXp||0)+amount;
  }
  function upgradeCost(s,id){return 70*s.levels[id];}
  function upgrade(s,id){
    if(!Number.isInteger(id)||!s.roster.includes(id))return false;
    const gold=upgradeCost(s,id);
    if(s.gold<gold)return false;
    s.gold-=gold;s.levels[id]++;return true;
  }
  function tick(s,dt){
    const events=[];
    if(['fight','loot','travel','enter','march'].includes(s.phase))advanceResources(s,dt);
    if(s.phase==='march'){march(s,dt,events);return events;}
    if(s.phase==='travel'){travel(s,dt,events);return events;}
    if(s.phase==='enter'){enter(s,dt);return events;}
    if(s.phase==='loot'){
      if(s.pending?.ground){
        collectDrops(s,dt,events);
        if(s.battle.drops.length)return events;
        s.pending=null;bump(s,'waves');
        if(s.wave===WAVES-1){
          if(!s.cleared.includes(s.stage))s.cleared.push(s.stage);
          if(s.stage===SpWorld.total-1){s.phase='complete';s.battle=null;events.push({type:'complete'});}
          else{beginMarch(s);events.push({type:'march'});}
        }else{beginMarch(s);events.push({type:'march'});}
        return events;
      }
      if(!s.pending){s.phase='fight';return events;}
      s.pending.time-=dt;
      if(s.pending.time<=0){
        const p=s.pending;
        if(p.item){s.inventory.push(p.item);bump(s,'loot');}
        s.ore+=p.ore;s.essence+=p.essence;s.gold+=p.gold;bump(s,'waves');
        events.push({type:'reward',item:p.item,gold:p.gold});
        s.pending=null;
        if(s.wave===WAVES-1){
          if(!s.cleared.includes(s.stage))s.cleared.push(s.stage);
          if(s.stage===SpWorld.total-1){s.phase='complete';s.battle=null;events.push({type:'complete'});return events;}
          const carried=s.battle?.skillTimers;
          s.unlocked=Math.max(s.unlocked,s.stage+1);s.stage++;s.wave=0;s.battle=null;
          events.push({type:'location',stage:s.stage});
          startWave(s,carried);
        }else {s.wave++;startWave(s);}
      }
      return events;
    }
    if(s.phase!=='fight'||!s.battle)return events;
    const b=s.battle,alive=()=>s.team.filter(id=>b.hp[id]>0),stats=totals(s);
    const enemies=()=>b.enemies.map((hp,i)=>i).filter(i=>b.enemies[i]>0);
    SpField.ensureTeam(s);
    const f=b.field;
    f.spawnDelay=f.spawnDelay.map(t=>Math.max(0,t-dt));
    const present=()=>enemies().filter(i=>f.spawnDelay[i]<=0&&f.enemies[i].x<=1060);
    f.heroMoving={};f.enemyMoving=[];
    for(const id of s.team)f.heroFlinch[id]=Math.max(0,(f.heroFlinch[id]||0)-dt);
    f.enemyFlinch=f.enemyFlinch.map(t=>Math.max(0,t-dt));
    b.marks=b.marks.map(m=>m&&m.time>dt?{...m,time:m.time-dt}:null);
    if(b.teamBuffs){
      for(const [k,tk] of [['atk','atkT'],['def','defT'],['haste','hasteT']]){
        if(b.teamBuffs[tk]>0){b.teamBuffs[tk]=Math.max(0,b.teamBuffs[tk]-dt);if(b.teamBuffs[tk]<=0)b.teamBuffs[k]=0;}
      }
    }
    // Brief gather phase so the whole enemy wave enters & meets heroes cleanly in the center.
    if((b.gatherTimer||0)>0){
      b.gatherTimer=Math.max(0,b.gatherTimer-dt);
      for(const source of enemies()){
        if(f.spawnDelay[source]>0)continue;
        f.enemyMoving[source]=SpField.move(f.enemies[source],SpField.enemyHome(source,b.kinds[0]==='boss'),285,dt);
      }
      return events;
    }
    for(const id of s.team){
      if(b.hp[id]<=0)continue;
      if(b.stun[id]>0){b.stun[id]=Math.max(0,b.stun[id]-dt);continue;}
      b.heroTimers[id]-=dt;
      const available=present();if(!available.length)continue;
      const h=SP.heroes[id],pos=f.heroes[id],skills=SpWorld.skills(id);
      const priority=i=>SpField.distance(pos,f.enemies[i]);
      available.sort((a,z)=>priority(a)-priority(z));
      let aim=available[0];
      f.heroAim[id]=aim;
      if(h.role==='Wojownik'){
        const target=f.enemies[aim],radius=b.kinds[aim]==='boss'?68:54;
        const goal=SpField.contact(target,'hero',s.team.indexOf(id),radius);
        f.heroMoving[id]=SpField.distance(pos,target)>radius+2&&SpField.move(pos,goal,235,dt);
        if(SpField.distance(pos,target)>radius+6)continue;
      }else{
        const target=f.enemies[aim],range=SpField.range(h.role);
        if(SpField.distance(pos,target)>range||Math.abs(pos.y-target.y)>56){
          f.heroMoving[id]=SpField.move(pos,SpField.firingPoint(target,'hero',s.team.indexOf(id),range),210,dt);
          if(SpField.distance(pos,target)>range||Math.abs(pos.y-target.y)>56)continue;
        }
      }
      if(b.heroTimers[id]>0)continue;
      let chosen=-1;
      for(let j=skills.length-1;j>=0;j--){
        if(s.levels[id]>=skills[j].level&&b.skillTimers[id][j]<=0&&s.mana[id]>=skills[j].mana){chosen=j;break;}
      }
      const ability=skills[chosen],areaCenter=h.role==='Wojownik'?pos:f.enemies[aim];
      const targets=ability?.targets>1
        ? [aim,...available.filter(i=>i!==aim&&SpField.distance(areaCenter,f.enemies[i])<=(h.role==='Wojownik'?105:120))].slice(0,8)
        :[aim];
      const roleStat=h.role==='Mag'||h.role==='Przywoływacz'||h.role==='Buffer'?stats.inteligencja:h.role==='Łucznik'?stats.zręczność:stats.siła;
      const buffAtk=1+(b.teamBuffs?.atk||0);
      const atkMult=(1+(s.tech?.atk||0)*.08+(s.tech?.crit||0)*.10+(s.tech?.titan||0)*.10+(s.tech?.ascend||0)*.15+(h.role==='Łucznik'?(s.tech?.archer||0)*.15:0)+(h.role==='Mag'||h.role==='Przywoływacz'||h.role==='Buffer'?(s.tech?.mage||0)*.15:0)+(h.role==='Wojownik'?(s.tech?.warrior||0)*.15:0))*buffAtk;
      const damage=Math.round((12+s.levels[id]*3+stats.atak*.27+roleStat*.8)*(ability?.mult||1)*atkMult*(h.role==='Buffer'?0.78:1));
      const hitCount=ability?(ability.hits||5):(h.hits||3);
      const critChance=(ability?0.42:0.24)+(s.tech?.crit||0)*0.04;
      const perHitBase=damage/hitCount;
      const hitLines=Array.from({length:hitCount},()=>{
        const crit=Math.random()<critChance;
        const dmg=Math.max(1,Math.round(perHitBase*(0.88+Math.random()*0.24)*(crit?1.35:1)));
        return {dmg,crit};
      });
      const totalHitDmg=hitLines.reduce((acc,l)=>acc+l.dmg,0);
      let combo=false;
      for(const target of targets){
        const prior=b.marks[target],linked=!!ability&&prior&&prior.hero!==id;
        if(linked)combo=true;
        b.enemies[target]=Math.max(0,b.enemies[target]-Math.round(totalHitDmg*(linked?1.35:1)));
        f.enemyFlinch[target]=.24;
        f.enemies[target].x=Math.min(968,f.enemies[target].x+5);
        if(ability)b.marks[target]={hero:id,time:3};
        if(b.enemies[target]===0){
          bump(s,'kills');if(b.kinds[target]==='boss')bump(s,'bosses');
          events.push({type:'death',side:'enemy',x:f.enemies[target].x,y:f.enemies[target].y,
            kind:b.kinds[target],form:SpField.form(SpWorld.loc(s.stage).theme,target,b.kinds[target])});
          dropEnemy(s,target,events);
        }
      }
      b.heroSwingCount??={};
      b.heroSwingCount[id]=(b.heroSwingCount[id]||0)+1;
      // Buffer heroes grant team-wide buffs + light team heal on skill or every 3rd swing!
      if(h.role==='Buffer'&&(ability||b.heroSwingCount[id]%3===1)){
        b.teamBuffs??={atk:0,def:0,haste:0,atkT:0,defT:0,hasteT:0};
        const bk=h.buffKind||'all';
        if(bk==='atk'||bk==='all'){b.teamBuffs.atk=Math.max(b.teamBuffs.atk,bk==='all'?0.22:0.32);b.teamBuffs.atkT=6.5;}
        if(bk==='def'||bk==='all'){b.teamBuffs.def=Math.max(b.teamBuffs.def,bk==='all'?0.20:0.30);b.teamBuffs.defT=6.5;}
        if(bk==='haste'||bk==='all'){b.teamBuffs.haste=Math.max(b.teamBuffs.haste,bk==='all'?0.18:0.26);b.teamBuffs.hasteT=6.5;}
        const healAmt=Math.round((10+s.levels[id]*2.5+stats.inteligencja*.35)*(ability?1.4:0.8));
        for(const aid of alive()){
          const gain=Math.min(healAmt,heroMax(s,aid)-b.hp[aid]);
          if(gain>0)b.hp[aid]+=gain;
        }
        events.push({type:'teamBuff',hero:id,buffKind:bk,color:h.color,name:h.skill});
      }
      // Summoner / Necromancer heroes summon spectral minions that fight alongside the party!
      if(h.role==='Przywoływacz'&&(ability||b.heroSwingCount[id]%3===1)){
        b.heroMinions??=[];
        const ownCount=b.heroMinions.filter(m=>m.owner===id).length;
        if(ownCount<2&&b.heroMinions.length<6){
          const mx=Math.min(820,pos.x+38+ownCount*18),my=Math.max(274,Math.min(346,pos.y+(ownCount?12:-12)));
          b.heroMinions.push({owner:id,kind:h.summonKind||'skeleton',color:h.color,x:mx,y:my,timer:0.65,life:15,atk:Math.round(10+s.levels[id]*2.2+stats.inteligencja*.55)});
          events.push({type:'minionSpawn',hero:id,kind:h.summonKind||'skeleton',x:mx,y:my,color:h.color});
        }
      }
      const basic={melee:'melee',fire:'fireball',ice:'iceground',storm:'lightning',ranged:'ranged',summoner:'lightning',buffer:'nature'}[h.type]||'melee';
      events.push({type:'attack',hero:id,targets,damage:totalHitDmg,hitLines,combo,skill:!!ability,fx:ability?.fx||basic,name:ability?.name||'Atak podstawowy',color:h.color});
      const hasteFactor=Math.max(0.55,1-(b.teamBuffs?.haste||0));
      b.heroTimers[id]=(.56+(h.role==='Wojownik'?.08:0))*hasteFactor;
      if(ability){b.skillTimers[id][chosen]=ability.cooldown;s.mana[id]-=ability.mana;}
    }
    // Tick summoned hero minions (skeletons, wolves, golems, wraiths, imps, spirits)
    if(b.heroMinions&&b.heroMinions.length){
      const pres=present();
      for(const m of b.heroMinions){
        m.life-=dt;
        if(!pres.length)continue;
        let best=pres[0],bestD=Infinity;
        for(const ei of pres){const d=SpField.distance(m,f.enemies[ei]);if(d<bestD){bestD=d;best=ei;}}
        const ep=f.enemies[best];
        if(bestD>56)SpField.move(m,{x:ep.x-42,y:ep.y},175,dt);
        m.timer-=dt;
        if(m.timer<=0&&bestD<=78&&b.enemies[best]>0){
          m.timer=1.1;
          const mdmg=Math.round((m.atk||14)*(1+(b.teamBuffs?.atk||0)));
          b.enemies[best]=Math.max(0,b.enemies[best]-mdmg);
          f.enemyFlinch[best]=.18;
          events.push({type:'minionHit',x:ep.x,y:ep.y,color:m.color,damage:mdmg});
          if(b.enemies[best]===0){
            bump(s,'kills');if(b.kinds[best]==='boss')bump(s,'bosses');
            events.push({type:'death',side:'enemy',x:ep.x,y:ep.y,kind:b.kinds[best],form:SpField.form(SpWorld.loc(s.stage).theme,best,b.kinds[best])});
            dropEnemy(s,best,events);
          }
        }
      }
      b.heroMinions=b.heroMinions.filter(m=>m.life>0);
    }
    if(!enemies().length){
      if(b.heroMinions)b.heroMinions=[];
      if((b.enemySummons||0)>0){
        for(let si=0;si<b.enemySummons;si++){
          events.push({type:'enemySummonDeath',summon:si,x:925-si*64,y:230+si*65});
        }
        b.enemySummons=0;
      }
      awardXp(s,45+Math.round(s.stage*1.5)+s.wave*2+(s.wave===19?80:0),events);
      s.phase='loot';s.pending={ground:true};events.push({type:'loot'});return events;
    }
    b.healTimer-=dt;
    if(b.healTimer<=0&&s.placed.length){
      for(const summon of s.placed){
        const sm=SP.summons[summon];if(!sm)continue;
        const lv=s.summonLevels?.[summon]||1;
        const scale=1+(lv-1)*0.22;
        const healBase=Math.round((sm.heal+stats.wytrzymałość*.22)*scale);
        if(sm.kind==='angel'){
          for(const aid of alive()){
            const amount=Math.max(0,Math.min(Math.round(healBase*0.65),heroMax(s,aid)-b.hp[aid]));
            if(amount>0){b.hp[aid]+=amount;bump(s,'heals');events.push({type:'heal',summon,hero:aid,amount});}
          }
          b.teamBuffs??={atk:0,def:0,haste:0,atkT:0,defT:0,hasteT:0};
          b.teamBuffs.atk=Math.max(b.teamBuffs.atk,0.18);b.teamBuffs.atkT=Math.max(b.teamBuffs.atkT,3.5);
          b.teamBuffs.haste=Math.max(b.teamBuffs.haste,0.14);b.teamBuffs.hasteT=Math.max(b.teamBuffs.hasteT,3.5);
        }else{
          const target=alive().sort((a,z)=>b.hp[a]-b.hp[z])[0];
          if(target!==undefined){
            const amount=Math.max(0,Math.min(healBase,heroMax(s,target)-b.hp[target]));
            b.hp[target]+=amount;if(amount>0){bump(s,'heals');events.push({type:'heal',summon,hero:target,amount:Math.round(amount)});}
          }
        }
        if(sm.kind==='mana'){
          for(const aid of alive())s.mana[aid]=Math.min(manaMax(s,aid),(s.mana[aid]||0)+Math.round(9*scale));
        }
        if(sm.kind==='shield'){
          b.teamBuffs??={atk:0,def:0,haste:0,atkT:0,defT:0,hasteT:0};
          b.teamBuffs.def=Math.max(b.teamBuffs.def,0.18);b.teamBuffs.defT=Math.max(b.teamBuffs.defT,3.5);
        }
        if(sm.kind==='dragon'){
          b.teamBuffs??={atk:0,def:0,haste:0,atkT:0,defT:0,hasteT:0};
          b.teamBuffs.atk=Math.max(b.teamBuffs.atk,0.15);b.teamBuffs.atkT=Math.max(b.teamBuffs.atkT,3.5);
        }
        if((sm.dmg||0)>0){
          const pres=present();
          const maxT=sm.kind==='dragon'?3:sm.kind==='phoenix'||sm.kind==='angel'?2:1;
          const hitDmg=Math.round((sm.dmg+stats.inteligencja*0.35)*scale);
          for(const ei of pres.slice(0,maxT)){
            if(b.enemies[ei]<=0)continue;
            b.enemies[ei]=Math.max(0,b.enemies[ei]-hitDmg);
            f.enemyFlinch[ei]=0.18;
            events.push({type:'minionHit',x:f.enemies[ei].x,y:f.enemies[ei].y,color:sm.color,damage:hitDmg});
            if(b.enemies[ei]===0){
              bump(s,'kills');if(b.kinds[ei]==='boss')bump(s,'bosses');
              events.push({type:'death',side:'enemy',x:f.enemies[ei].x,y:f.enemies[ei].y,kind:b.kinds[ei],form:SpField.form(SpWorld.loc(s.stage).theme,ei,b.kinds[ei])});
              dropEnemy(s,ei,events);
            }
          }
        }
      }
      b.healTimer=1;
    }
    b.enemyHeal-=dt;
    if(b.enemyHeal<=0&&(b.enemySummons||0)>0){
      const injured=enemies().filter(i=>b.enemies[i]<(b.enemyMax?.[i]||b.max)).sort((a,d)=>b.enemies[a]-b.enemies[d]);
      for(let si=0;si<b.enemySummons;si++){
        const target=injured[si%Math.max(1,injured.length)];
        if(target===undefined)break;
        const emax=b.enemyMax?.[target]||b.max;
        const amount=Math.min(emax-b.enemies[target],Math.round(emax*(.07+Math.min(.14,s.stage*.002))));
        if(amount>0){
          b.enemies[target]+=amount;
          events.push({type:'enemySummonHeal',summon:si,target,amount});
        }
      }
      b.enemyHeal=1.45;
    }
    if(b.kinds[0]==='boss'&&b.enemies[0]>0){
      if(b.bossWindup>0){
        b.bossWindup-=dt;
        if(b.bossWindup<=0){
          const quakeDmg=Math.max(8,Math.round((10+s.stage*2.2)*(s.stage<2?0.65:1+(s.stage-1)*0.14)));
          for(const id of alive()){
            b.hp[id]=Math.max(0,b.hp[id]-quakeDmg);b.stun[id]=1.5;
            f.heroFlinch[id]=.35;f.heroes[id].x=Math.max(24,f.heroes[id].x-28);
            if(!b.hp[id])events.push({type:'death',side:'hero',hero:id,x:f.heroes[id].x,y:f.heroes[id].y});
          }
          events.push({type:'quake'});b.bossCooldown=7.5;
        }
      }else{
        b.bossCooldown-=dt;
        if(b.bossCooldown<=0){b.bossWindup=1.15;events.push({type:'bossWindup'});}
      }
    }
    b.enemyGlobal-=dt;
    for(const source of enemies()){
      if(f.spawnDelay[source]>0)continue;
      const epos=f.enemies[source];
      if(!epos)continue;
      if(epos.x>992)SpField.move(epos,{x:955,y:epos.y},220,dt);
      if(b.kinds[source]==='healer'){
        f.enemyMoving[source]=SpField.move(epos,SpField.enemyHome(source),175,dt);
        continue;
      }
      const living=alive();if(!living.length)break;
      const tanks=living.filter(id=>SP.heroes[id].role==='Wojownik');
      const pool=tanks.length?tanks:living;
      let hero=f.enemyAim[source];
      if(!pool.includes(hero))hero=f.enemyAim[source]=pool[source%pool.length];
      const pos=f.enemies[source],targetPos=f.heroes[hero],melee=['melee','boss'].includes(b.kinds[source]);
      if(melee){
        const radius=b.kinds[source]==='boss'?65:52;
        const goal=SpField.contact(targetPos,'enemy',source,radius);
        const dGoal=SpField.distance(pos,goal);
        f.enemyMoving[source]=dGoal>10&&SpField.move(pos,goal,b.kinds[source]==='boss'?155:195,dt);
        // Allow all 3 outer melee ring rows (up to +58px from inner radius) to swing cleanly.
        if(SpField.distance(pos,targetPos)>radius+58&&dGoal>16)continue;
      }else{
        const range=SpField.enemyRange(b.kinds[source]);
        const dTarget=SpField.distance(pos,targetPos);
        if(dTarget>range){
          const fp=SpField.firingPoint(targetPos,'enemy',source,range);
          fp.y=SpField.enemyHome(source).y;
          f.enemyMoving[source]=SpField.move(pos,fp,185,dt);
        }
        // Generous firing slack so separation pushes never freeze ranged attackers.
        if(dTarget>range+65)continue;
      }
      if(pos.x>1000)continue;
      b.enemyTimers[source]-=dt;
      if(b.enemyTimers[source]<=0&&alive().length){
        const crowd=b.kinds.length>1?Math.sqrt(2.2/b.kinds.length):1;
        // Gentle early-stage damage so unupgraded starters win easily, then steep progression scaling later!
        const earlyScale=0.14+Math.min(0.28,s.stage*0.075);
        const lateScale=1+Math.pow(Math.max(0,s.stage-2),1.38)*0.22;
        const rDmg=b.kinds[source]==='boss'?1:([1,1.25,1.55,1.85][b.rarities?.[source]||0]||1);
        const defMult=Math.max(0.55,1-(b.teamBuffs?.def||0));
        const damage=Math.max(1,Math.round(((13+(s.stage+1)*1.8+s.wave*.45+(b.kinds[0]==='boss'?14:0))*crowd-stats.obrona*.12)*earlyScale*lateScale*rDmg*defMult));
        b.hp[hero]=Math.max(0,b.hp[hero]-damage);
        f.heroFlinch[hero]=.18;
        f.heroes[hero].x=Math.max(24,f.heroes[hero].x-(b.kinds[source]==='boss'?6:1.2));
        if(!b.hp[hero])events.push({type:'death',side:'hero',hero,x:f.heroes[hero].x,y:f.heroes[hero].y});
        events.push({type:'enemy',hero,source,kind:b.kinds[source]==='caster'?'enemyBolt':b.kinds[source]==='archer'?'enemyArrow':'enemySlash',damage});
        b.enemyTimers[source]=b.kinds[source]==='boss'?0.90:1.05+(source%5)*.08;
      }
    }
    // Keep enemy army nicely spread out so they never collapse into a single overlapping blob.
    const vis=enemies().filter(i=>f.spawnDelay[i]<=0&&f.enemies[i]&&f.enemies[i].x<=995);
    for(let a=0;a<vis.length;a++){
      const pa=f.enemies[vis[a]];
      for(let c=a+1;c<vis.length;c++){
        const pc=f.enemies[vis[c]];
        const dx=pc.x-pa.x,dy=(pc.y-pa.y)*2.85;
        const dist=Math.hypot(dx,dy);
        if(dist<28){
          const ux=dist>.1?dx/dist:((c%2?1:-1)*0.7);
          const uy=dist>.1?dy/dist:((a%2?1:-1)*0.7);
          const push=(28-dist)*0.22;
          pa.x=Math.max(36,Math.min(980,pa.x-ux*push));
          pc.x=Math.max(36,Math.min(980,pc.x+ux*push));
          pa.y=SpField.groundY(pa.y-(uy*push)/2.85);
          pc.y=SpField.groundY(pc.y+(uy*push)/2.85);
        }
      }
    }
    if(!alive().length){s.phase='lost';events.push({type:'lost'});}
    return events;
  }
  function maxWave(s,stage=s.stage){return s.cleared.includes(stage)?WAVES-1:Math.max(s.wave||0,s.bestWave?.[stage]||0);}
  function retry(s,wave=s.wave){
    s.wave=Math.max(0,Math.min(WAVES-1,Number.isInteger(wave)?wave:s.wave));
    s.battle=null;s.pending=null;s.paused=false;
    s.team.forEach(id=>s.mana[id]=manaMax(s,id));startWave(s);
  }
  function jumpWave(s,wave){
    if(!Number.isInteger(wave)||wave<0||wave>maxWave(s,s.stage))return false;
    retry(s,wave);return true;
  }
  function selectLocation(s,i,wave){
    if(!Number.isInteger(i)||i<0||i>s.unlocked||i>=SpWorld.total)return false;
    s.stage=i;
    const targetWave=Number.isInteger(wave)?Math.min(wave,maxWave(s,i)):(s.cleared.includes(i)?0:(s.bestWave?.[i]||0));
    retry(s,targetWave);return true;
  }
  function buySlot(s){const r=slotRules[s.slots-3];if(!r||s.unlocked+1<r.stage||s.gold<r.cost)return false;s.gold-=r.cost;s.slots++;return true;}
  function recruit(s,id){if(!SP.heroes[id]||s.roster.includes(id)||s.unlocked+1<id-1||s.gold<160)return false;s.gold-=160;s.roster.push(id);return true;}
  function buySummon(s,i){const sm=SP.summons[i];if(!sm||s.ownedSummons.includes(i)||s.unlocked+1<sm.stage||s.gold<sm.cost)return false;s.gold-=sm.cost;s.ownedSummons.push(i);if(!Array.isArray(s.summonLevels))s.summonLevels=SP.summons.map(()=>1);s.summonLevels[i]=1;return true;}
  function summonUpgradeCost(s,i){
    const lv=s.summonLevels?.[i]||1;
    return {gold:Math.round(140*Math.pow(1.48,lv-1)),essence:Math.round(2+lv*1.5)};
  }
  function upgradeSummon(s,i){
    if(!s.ownedSummons.includes(i))return false;
    const c=summonUpgradeCost(s,i);
    if(s.gold<c.gold||(s.essence||0)<c.essence)return false;
    s.gold-=c.gold;s.essence=(s.essence||0)-c.essence;
    s.summonLevels??=SP.summons.map(()=>1);
    s.summonLevels[i]=(s.summonLevels[i]||1)+1;
    return true;
  }
  function craft(s,slot,rarity){
    const ore=10*(rarity+1),essence=rarity>=2?rarity*2:0,gold=60*(rarity+1);
    if(!SP.slots.some(([k])=>k===slot)||!SP.rarities[rarity]||s.ore<ore||s.essence<essence||s.gold<gold)return null;
    s.ore-=ore;s.essence-=essence;s.gold-=gold;
    const item=makeItem(slot,rarity,s.unlocked+1);s.inventory.push(item);bump(s,'crafts');return item;
  }
  const TAVERN_SLOTS=6,TAVERN_REFRESH_MS=180000,TAVERN_REROLL_GOLD=150;
  function refreshTavern(s){
    const locked=SP.heroes.map((_,id)=>id).filter(id=>!(s.roster||[]).includes(id));
    for(let i=locked.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      const tmp=locked[i];locked[i]=locked[j];locked[j]=tmp;
    }
    const slots=locked.slice(0,TAVERN_SLOTS).map(id=>({
      id,
      rarity:rollRarity(0),
      revealed:false,
      bought:false
    }));
    s.tavern={slots,nextRefresh:Date.now()+TAVERN_REFRESH_MS};
    return s.tavern;
  }
  function checkTavernRefresh(s){
    if(!s.tavern||!Array.isArray(s.tavern.slots)||Date.now()>=(s.tavern.nextRefresh||0)){
      refreshTavern(s);
      return true;
    }
    // Mark any seat whose hero was already acquired elsewhere as bought
    for(const seat of s.tavern.slots){
      if(seat&&(s.roster||[]).includes(seat.id))seat.bought=true;
    }
    return false;
  }
  function revealTavernSeat(s,idx){
    checkTavernRefresh(s);
    const seat=s.tavern?.slots?.[idx];
    if(!seat||seat.bought)return null;
    seat.revealed=true;
    return seat;
  }
  function buyTavernSeat(s,idx){
    checkTavernRefresh(s);
    const seat=s.tavern?.slots?.[idx];
    if(!seat||seat.bought||(s.heroKeys||0)<1||(s.roster||[]).includes(seat.id))return false;
    s.heroKeys-=1;
    s.roster.push(seat.id);
    if(!Array.isArray(s.heroRarities))s.heroRarities=SP.heroes.map((_,i)=>SP.heroes[i].rarity||0);
    s.heroRarities[seat.id]=seat.rarity;
    seat.revealed=true;
    seat.bought=true;
    ensureVillageWorkers(s);
    return true;
  }
  function paidTavernRefresh(s){
    if(s.gold<TAVERN_REROLL_GOLD)return false;
    s.gold-=TAVERN_REROLL_GOLD;
    refreshTavern(s);
    return true;
  }
  const storyQuests=[
    {id:'st-loc2',    icon:'⚑', name:'Przejdź Lokację 1 (Fala 20)',    go:'Wyprawa',     gold:220, goal:20,
      show:s=>s.tutorialDone&&(s.unlocked||0)<1,
      prog:s=>(s.unlocked||0)>=1?20:Math.min(20,maxWave(s,0)+1)},
    {id:'st-chest',   icon:'🗝', name:'Otwórz pierwszą Skrzynkę',       go:'Skrzynki',    gold:300, goal:1,
      show:s=>isUnlocked(s,'Skrzynki'),
      prog:s=>(s.progress?.chests||0)>=1?1:0},
    {id:'st-map',     icon:'🗺', name:'Odkryj Mapę Świata',             go:'Mapa',        gold:240, goal:1,
      show:s=>isUnlocked(s,'Mapa'),
      prog:s=>(s.progress?.mapVisited||0)>=1?1:0},
    {id:'st-village', icon:'⌂', name:'Wioska: zbuduj pierwszy budynek',go:'Wioska',      gold:400, goal:1,
      show:s=>isUnlocked(s,'Wioska'),
      prog:s=>Object.values(s.buildings||{}).some(v=>v>0)?1:0},
    {id:'st-tech',    icon:'⚗', name:'Ośrodek: rozpocznij badanie',    go:'Wioska',      gold:420, goal:1,
      show:s=>isUnlocked(s,'Wioska')&&Object.values(s.buildings||{}).some(v=>v>0),
      prog:s=>(s.techResearch||Object.values(s.tech||{}).some(v=>v>0))?1:0},
    {id:'st-barracks',icon:'🍺', name:'Karczma: odkryj i zrekrutuj bohatera',go:'Koszary',gold:500, goal:1,
      show:s=>isUnlocked(s,'Wioska'),
      prog:s=>(s.roster?.length||0)>6?1:0},
    {id:'st-summon',  icon:'✧', name:'Kup i wystaw Przywołańca',       go:'Przywołańce', gold:550, goal:1,
      show:s=>isUnlocked(s,'Przywołańce'),
      prog:s=>(s.placed?.length||0)>=1?1:0},
    {id:'st-arena',   icon:'⚔', name:'Zagraj pierwszą walkę na Arenie',go:'Arena',       gold:650, goal:1,
      show:s=>isUnlocked(s,'Arena'),
      prog:s=>((s.arenaWins||0)+(s.arenaLosses||0))>=1?1:0},
    {id:'st-rank',    icon:'🏆', name:'Sprawdź swoje miejsce w Rankingu',go:'Ranking',    gold:750, goal:1,
      show:s=>isUnlocked(s,'Ranking'),
      prog:s=>(s.progress?.rankVisited||0)>=1?1:0},
  ];
  function activeStoryQuest(s){
    for(const q of storyQuests){
      if(s.storyClaims?.[q.id])continue;
      if(!q.show(s))continue;
      const prog=Math.min(q.goal,q.prog(s));
      return {q,prog,goal:q.goal,ratio:Math.min(1,prog/q.goal),ready:prog>=q.goal};
    }
    return null;
  }
  function claimStory(s,id){
    const q=storyQuests.find(x=>x.id===id);
    if(!q||s.storyClaims?.[id]||!q.show(s))return 0;
    if(q.prog(s)<q.goal)return 0;
    s.storyClaims??={};s.storyClaims[id]=true;
    s.gold+=q.gold;
    s.heroKeys=(s.heroKeys||0)+1;
    return q.gold;
  }
  function claim(s,key){
    const q=SpWorld.quests.find(q=>q.key===key);if(!q)return 0;
    const tier=s.claims[key]||0,goal=SpWorld.goal(q,tier);
    if(s.progress[key]<goal)return 0;
    const gold=Math.round(65*Math.pow(1.22,tier));s.gold+=gold;s.claims[key]=tier+1;
    // Every completed quest also awards 1 Hero Key for recruiting heroes in the Barracks!
    s.heroKeys=(s.heroKeys||0)+1;
    return gold;
  }
  const chestDefs=[
    {id:0,name:'Drewniana skrzynia',cost:1,minRarity:0,offset:5,tier:'wood'},
    {id:1,name:'Żelazna skrzynia',cost:3,minRarity:1,offset:12,tier:'steel'},
    {id:2,name:'Złota skrzynia',cost:6,minRarity:2,offset:20,tier:'gold'}
  ];
  function openChest(s,region,chestId){
    const maxReg=SpWorld.regionOf(s.unlocked);
    const c=chestDefs[chestId];
    if(!c||!Number.isInteger(region)||region<0||region>maxReg)return null;
    if((s.keys||0)<c.cost)return null;
    s.keys-=c.cost;
    const minR=Math.min(4,c.minRarity+(region>=10?1:0));
    const rarity=Math.min(4,Math.max(minR,rollRarity(minR)));
    const slot=SP.slots[randInt(0,SP.slots.length-1)][0];
    const stage=region*20+c.offset;
    const item=makeItem(slot,rarity,stage);
    s.inventory.push(item);bump(s,'loot');bump(s,'crafts');bump(s,'chests');
    return item;
  }
  function calcAfkRates(s){
    const b=s.buildings||{};
    const st=Math.max(0,s.stage||0),wv=Math.max(0,s.wave||0);
    const stageMult=1+st*0.32+wv*0.035;
    const wm=k=>1+workersAt(s,k).length*0.25;
    const vGps=((b.goldmine||0)*2*wm('goldmine')+(b.farm||0)*1.5*wm('farm')+(b.stable||0)*1*wm('stable')+(b.treasury||0)*4*wm('treasury')+(b.windmill||0)*2.5*wm('windmill')+(b.deepmine||0)*3*wm('deepmine')+(b.fishery||0)*3*wm('fishery'))*(1+(s.tech?.econ||0)*0.15);
    const vOps=(b.quarry||0)*0.25*wm('quarry')+(b.lumber||0)*0.2*wm('lumber')+(b.deepmine||0)*0.3*wm('deepmine')+(b.sawmill2||0)*0.35*wm('sawmill2');
    const goldPerMin=Math.round(30*stageMult+vGps*60);
    const orePerMin=+(1.1*(1+st*0.14)+vOps*60).toFixed(2);
    const essencePerMin=+(0.7*(1+st*0.15)).toFixed(2);
    const keysPerHour=+(4.5+Math.min(20,st*0.55)).toFixed(2);
    const killsPerMin=Math.round(6+Math.min(18,st*0.4+(s.team?.length||6)*0.5));
    return {goldPerMin,orePerMin,essencePerMin,keysPerHour,killsPerMin};
  }
  function accumulateAfk(s,elapsedSec){
    const sec=Math.min(43200,Math.floor(elapsedSec||0));
    if(sec<15)return null;
    const r=calcAfkRates(s);
    const mins=sec/60;
    const gold=Math.max(1,Math.round(r.goldPerMin*mins));
    const ore=Math.max(0,Math.round(r.orePerMin*mins));
    const essence=Math.max(0,Math.round(r.essencePerMin*mins));
    const rawKeys=r.keysPerHour*(sec/3600);
    const keys=Math.floor(rawKeys)+(Math.random()<(rawKeys-Math.floor(rawKeys))?1:0);
    const kills=Math.max(1,Math.round(r.killsPerMin*mins));
    const prev=s.pendingAfk||{seconds:0,gold:0,ore:0,essence:0,keys:0,kills:0};
    s.pendingAfk={
      seconds:Math.min(43200,(prev.seconds||0)+sec),
      gold:(prev.gold||0)+gold,
      ore:(prev.ore||0)+ore,
      essence:(prev.essence||0)+essence,
      keys:(prev.keys||0)+keys,
      kills:(prev.kills||0)+kills,
      stage:s.stage||0,
      wave:s.wave||0
    };
    return s.pendingAfk;
  }
  function claimAfk(s){
    const p=s.pendingAfk;
    if(!p)return null;
    s.gold+=p.gold||0;
    s.ore=(s.ore||0)+(p.ore||0);
    s.essence=(s.essence||0)+(p.essence||0);
    s.keys=(s.keys||0)+(p.keys||0);
    if(p.kills)bump(s,'kills',p.kills);
    s.pendingAfk=null;
    s.lastSeen=Date.now();
    return p;
  }
  return {WAVES,slotRules,summonRules,chestDefs,techDefs,techUnlocked,buildingDefs,buildingCost,buildingBuildSec,upgradeBuilding,checkBuildingsDone,isBuildingBuilt,workersAt,ensureVillageWorkers,assignWorker,villageIncomeTick,calcAfkRates,accumulateAfk,claimAfk,featureUnlocks,isUnlocked,unlockText,storyQuests,activeStoryQuest,claimStory,TAVERN_REFRESH_MS,TAVERN_REROLL_GOLD,refreshTavern,checkTavernRefresh,revealTavernSeat,buyTavernSeat,paidTavernRefresh,townHallCost,upgradeTownHall,techCost,techDurationSec,startTech,checkTechDone,recruitWithKey,migrate,equippedItems,heroGear,findItemOwner,equipHero,unequipHeroSlot,removeFromTeam,heroTotals,power,powerParts,accountLevel,totals,heroAuraRarity,heroMax,manaMax,startWave,createLoot,tick,maxWave,retry,jumpWave,selectLocation,buySlot,recruit,buySummon,summonUpgradeCost,upgradeSummon,craft,openChest,claim,upgradeCost,upgrade};
})();
