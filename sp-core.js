const SpCore=(()=>{
  const WAVES=20;
  const slotRules=[{stage:3,cost:300},{stage:5,cost:850}];
  const summonRules=[{stage:2,cost:120},{stage:4,cost:350},{stage:6,cost:750}];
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
    s.buildingFrac=s.buildingFrac&&typeof s.buildingFrac==='object'?s.buildingFrac:{gold:0,ore:0};
    s.arenaRating=Number.isFinite(s.arenaRating)?Math.max(100,Math.floor(s.arenaRating)):1000;
    s.arenaWins=Number.isFinite(s.arenaWins)?Math.max(0,Math.floor(s.arenaWins)):0;
    s.arenaLosses=Number.isFinite(s.arenaLosses)?Math.max(0,Math.floor(s.arenaLosses)):0;
    s.tutorialStep=Number.isFinite(s.tutorialStep)?Math.max(0,Math.floor(s.tutorialStep)):0;
    s.tutorialDone=!!s.tutorialDone;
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
    for(const id of s.team){
      s.heroEquipped[id]??={};
      for(const [slot] of SP.slots)if(s.heroEquipped[id][slot]===undefined)s.heroEquipped[id][slot]=null;
    }
    s.progress??=Object.fromEntries(SpWorld.quests.map(q=>[q.key,0]));
    s.accountXp??=Math.max(0,(s.progress.waves||0)*35+s.stage*100);
    s.claims??=Object.fromEntries(SpWorld.quests.map(q=>[q.key,0]));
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
    for(const id of s.team){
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
    if(!s.team.includes(heroId))return false;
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
    // Unequip all gear from removed hero back to the shared stash.
    s.heroEquipped[heroId]=emptyGear();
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
    summons:s.placed.reduce((n,id)=>n+15+SP.summons[id].heal*2,0)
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
    {key:'goldmine',   name:'Kopalnia złota',   desc:'+2 złota/s za poziom (pasywny dochód)',     icon:'⛏',  baseGold:100, baseOre:0,  maxPerTh:2, reqTh:1},
    {key:'quarry',     name:'Kamieniołom',      desc:'+0.25 rudy/s za poziom (surowce)',          icon:'🪨', baseGold:120, baseOre:0,  maxPerTh:2, reqTh:1},
    {key:'farm',       name:'Farma',            desc:'+1.5 złota/s i +4% HP drużyny / poz.',      icon:'🌾', baseGold:110, baseOre:0,  maxPerTh:2, reqTh:1},
    {key:'lumber',     name:'Tartak',           desc:'+0.2 rudy/s i +2% ataku / poz.',            icon:'🪵', baseGold:130, baseOre:0,  maxPerTh:2, reqTh:1},
    {key:'smithy',     name:'Kuźnia',           desc:'+5% obrażeń drużyny / poz.',                icon:'⚒',  baseGold:180, baseOre:4,  maxPerTh:2, reqTh:2},
    {key:'watchtower', name:'Wieża strażnicza', desc:'+6% maks. HP drużyny / poz.',               icon:'🗼', baseGold:180, baseOre:5,  maxPerTh:2, reqTh:2},
    {key:'tavern',     name:'Karczma',          desc:'+8% złota z potyczek / poz.',               icon:'🍺', baseGold:200, baseOre:6,  maxPerTh:2, reqTh:2},
    {key:'market',     name:'Targowisko',       desc:'+10% złota z potyczek / poz.',              icon:'🏪', baseGold:220, baseOre:6,  maxPerTh:2, reqTh:2},
    {key:'academy',    name:'Akademia',         desc:'+8% regeneracji many / poz.',               icon:'📚', baseGold:260, baseOre:9,  maxPerTh:2, reqTh:3},
    {key:'alchemist',  name:'Alchemik',         desc:'+6% obrażeń i +6% HP / poz.',               icon:'🧪', baseGold:280, baseOre:10, maxPerTh:2, reqTh:3},
    {key:'stable',     name:'Stajnia',          desc:'+4% ataku i +1 złota/s / poz.',             icon:'🐎', baseGold:270, baseOre:8,  maxPerTh:2, reqTh:3},
    {key:'chapel',     name:'Kaplica',          desc:'+8% maks. HP i +5% regeneracji many / poz.',icon:'⛪', baseGold:340, baseOre:14, maxPerTh:2, reqTh:4},
    {key:'treasury',   name:'Skarbiec',         desc:'+4 złota/s za poziom (bogactwo wioski)',    icon:'💰', baseGold:360, baseOre:16, maxPerTh:2, reqTh:4},
    {key:'windmill',   name:'Wiatrak',          desc:'+2.5 złota/s i +4% maks. HP / poz.',        icon:'🌬', baseGold:150, baseOre:2,  maxPerTh:2, reqTh:1},
    {key:'deepmine',   name:'Głęboka kopalnia', desc:'+3 złota/s i +0.3 rudy/s / poz.',           icon:'⛏',  baseGold:210, baseOre:5,  maxPerTh:2, reqTh:2},
    {key:'sawmill2',   name:'Leśny tartak',     desc:'+0.35 rudy/s i +3% ataku / poz.',           icon:'🪓', baseGold:200, baseOre:4,  maxPerTh:2, reqTh:2},
    {key:'fishery',    name:'Przystań rybacka', desc:'+3 złota/s i +5% regeneracji many / poz.',  icon:'🎣', baseGold:220, baseOre:5,  maxPerTh:2, reqTh:2},
  ];
  const featureUnlocks={
    'Wyprawa':     {label:'Od początku',            check:()=>true},
    'Drużyna':     {label:'Od początku',            check:()=>true},
    'Ustawienia':  {label:'Od początku',            check:()=>true},
    'Ekwipunek':   {label:'Lokacja 1 · Fala 4',     check:s=>(s.unlocked||0)>=1||(s.bestWave?.[0]||0)>=3||(s.wave||0)>=3},
    'Misje':       {label:'Lokacja 1 · Fala 6',     check:s=>(s.unlocked||0)>=1||(s.bestWave?.[0]||0)>=5||(s.wave||0)>=5},
    'Skrzynki':    {label:'Lokacja 2',              check:s=>(s.unlocked||0)>=1},
    'Mapa':        {label:'Lokacja 2',              check:s=>(s.unlocked||0)>=1},
    'Wioska':      {label:'Lokacja 3',              check:s=>(s.unlocked||0)>=2},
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
  function upgradeBuilding(s,key){
    const d=buildingDefs.find(b=>b.key===key);if(!d)return false;
    if((s.townHall||1)<(d.reqTh||1))return false;
    s.buildings??={};
    const lv=s.buildings[key]||0;
    if(lv>=(s.townHall||1)*d.maxPerTh)return false;
    const c=buildingCost(s,key);
    if(s.gold<c.gold||(s.ore||0)<c.ore)return false;
    s.gold-=c.gold;s.ore=(s.ore||0)-c.ore;
    s.buildings[key]=lv+1;
    return true;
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
    for(const id of (s.roster||[])){
      if(!s.villageWorkers[id]){
        let best=built[0],bestCount=Infinity;
        for(const bKey of built){
          const cnt=workersAt(s,bKey).length;
          if(cnt<bestCount){bestCount=cnt;best=bKey;}
        }
        s.villageWorkers[id]=best;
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
    return Math.round((120+s.levels[id]*15+totals(s).wytrzymałość*2)*hpMult);
  }
  function bump(s,key,n=1){s.progress[key]=(s.progress[key]||0)+n;}
  function manaMax(s,id){return 100+s.levels[id]*2;}
  function advanceResources(s,dt){
    const b=s.battle;
    const bd=s.buildings||{};
    const manaMult=1+(s.tech?.mana||0)*.12+(s.tech?.crit||0)*.08+(s.tech?.ascend||0)*.15+(bd.academy||0)*.08+(bd.chapel||0)*.05+(bd.fishery||0)*.05+workersAt(s,'tech').length*.04;
    for(const id of s.team){
      s.mana[id]=Math.min(manaMax(s,id),s.mana[id]+7*manaMult*dt);
      if(!b?.skillTimers?.[id])continue;
      const skills=SpWorld.skills(id);
      b.skillTimers[id]=b.skillTimers[id].map((t,j)=>s.levels[id]>=skills[j].level?Math.max(0,t-dt):t);
    }
  }
  function startWave(s,carriedSkills=null,positions=null){
    const boss=s.wave===WAVES-1,region=SpWorld.regionOf(s.stage);
    const difficulty=1+s.stage*.035+region*region*.012+s.wave*.012;
    const hp=Math.round((97+s.stage*3)*difficulty*(boss?5.2:.36));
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
    // Brief gather phase so the whole enemy wave enters & meets heroes cleanly in the center.
    if((b.gatherTimer||0)>0){
      b.gatherTimer=Math.max(0,b.gatherTimer-dt);
      for(const source of enemies()){
        if(f.spawnDelay[source]>0)continue;
        f.enemyMoving[source]=SpField.move(f.enemies[source],SpField.enemyHome(source,b.kinds[0]==='boss'),210,dt);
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
        f.heroMoving[id]=SpField.distance(pos,target)>radius+2&&SpField.move(pos,goal,165,dt);
        if(SpField.distance(pos,target)>radius+6)continue;
      }else{
        const target=f.enemies[aim],range=SpField.range(h.role);
        if(SpField.distance(pos,target)>range||Math.abs(pos.y-target.y)>56){
          f.heroMoving[id]=SpField.move(pos,SpField.firingPoint(target,'hero',s.team.indexOf(id),range),145,dt);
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
      const roleStat=h.role==='Mag'?stats.inteligencja:h.role==='Łucznik'?stats.zręczność:stats.siła;
      const atkMult=1+(s.tech?.atk||0)*.08+(s.tech?.crit||0)*.10+(s.tech?.titan||0)*.10+(s.tech?.ascend||0)*.15+(h.role==='Łucznik'?(s.tech?.archer||0)*.15:0)+(h.role==='Mag'?(s.tech?.mage||0)*.15:0)+(h.role==='Wojownik'?(s.tech?.warrior||0)*.15:0);
      const damage=Math.round((12+s.levels[id]*3+stats.atak*.27+roleStat*.8)*(ability?.mult||1)*atkMult);
      let combo=false;
      for(const target of targets){
        const prior=b.marks[target],linked=!!ability&&prior&&prior.hero!==id;
        if(linked)combo=true;
        b.enemies[target]=Math.max(0,b.enemies[target]-Math.round(damage*(linked?1.35:1)));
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
      const basic={melee:'melee',fire:'fireball',ice:'iceground',storm:'lightning',ranged:'ranged'}[h.type];
      events.push({type:'attack',hero:id,targets,damage,combo,skill:!!ability,fx:ability?.fx||basic,name:ability?.name||'Atak podstawowy',color:h.color});
      b.heroTimers[id]=.95+(h.role==='Wojownik'?.15:0);
      if(ability){b.skillTimers[id][chosen]=ability.cooldown;s.mana[id]-=ability.mana;}
    }
    if(!enemies().length){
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
        const target=alive().sort((a,z)=>b.hp[a]-b.hp[z])[0];
        if(target===undefined)break;
        const amount=Math.max(0,Math.min(SP.summons[summon].heal+stats.wytrzymałość*.2,heroMax(s,target)-b.hp[target]));
        b.hp[target]+=amount;if(amount>0){bump(s,'heals');events.push({type:'heal',summon,hero:target,amount:Math.round(amount)});}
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
          for(const id of alive()){
            b.hp[id]=Math.max(0,b.hp[id]-Math.max(10,Math.round(15+s.stage*.7)));b.stun[id]=1.8;
            f.heroFlinch[id]=.35;f.heroes[id].x=Math.max(24,f.heroes[id].x-28);
            if(!b.hp[id])events.push({type:'death',side:'hero',hero:id,x:f.heroes[id].x,y:f.heroes[id].y});
          }
          events.push({type:'quake'});b.bossCooldown=8;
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
      if(epos.x>992)SpField.move(epos,{x:955,y:epos.y},160,dt);
      if(b.kinds[source]==='healer'){
        f.enemyMoving[source]=SpField.move(epos,SpField.enemyHome(source),125,dt);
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
        f.enemyMoving[source]=dGoal>10&&SpField.move(pos,goal,b.kinds[source]==='boss'?110:142,dt);
        // Allow all 3 outer melee ring rows (up to +58px from inner radius) to swing cleanly.
        if(SpField.distance(pos,targetPos)>radius+58&&dGoal>16)continue;
      }else{
        const range=SpField.enemyRange(b.kinds[source]);
        const dTarget=SpField.distance(pos,targetPos);
        if(dTarget>range){
          const fp=SpField.firingPoint(targetPos,'enemy',source,range);
          fp.y=SpField.enemyHome(source).y;
          f.enemyMoving[source]=SpField.move(pos,fp,134,dt);
        }
        // Generous firing slack so separation pushes never freeze ranged attackers.
        if(dTarget>range+65)continue;
      }
      if(pos.x>1000)continue;
      b.enemyTimers[source]-=dt;
      if(b.enemyTimers[source]<=0&&alive().length){
        const crowd=b.kinds.length>1?Math.sqrt(2.2/b.kinds.length):1;
        const earlyScale=.28+Math.min(.72,s.stage*.045);
        const rDmg=b.kinds[source]==='boss'?1:([1,1.25,1.55,1.85][b.rarities?.[source]||0]||1);
        const damage=Math.max(1,Math.round(((13+(s.stage+1)*1.4+s.wave*.32+(b.kinds[0]==='boss'?12:0))*crowd-stats.obrona*.1)*earlyScale*rDmg));
        b.hp[hero]=Math.max(0,b.hp[hero]-damage);
        f.heroFlinch[hero]=.18;
        f.heroes[hero].x=Math.max(24,f.heroes[hero].x-(b.kinds[source]==='boss'?6:1.2));
        if(!b.hp[hero])events.push({type:'death',side:'hero',hero,x:f.heroes[hero].x,y:f.heroes[hero].y});
        events.push({type:'enemy',hero,source,kind:b.kinds[source]==='caster'?'enemyBolt':b.kinds[source]==='archer'?'enemyArrow':'enemySlash',damage});
        b.enemyTimers[source]=b.kinds[source]==='boss'?1.5:1.9+(source%5)*.14;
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
  function buySummon(s,i){const r=summonRules[i];if(!r||s.ownedSummons.includes(i)||s.unlocked+1<r.stage||s.gold<r.cost)return false;s.gold-=r.cost;s.ownedSummons.push(i);return true;}
  function craft(s,slot,rarity){
    const ore=10*(rarity+1),essence=rarity>=2?rarity*2:0,gold=60*(rarity+1);
    if(!SP.slots.some(([k])=>k===slot)||!SP.rarities[rarity]||s.ore<ore||s.essence<essence||s.gold<gold)return null;
    s.ore-=ore;s.essence-=essence;s.gold-=gold;
    const item=makeItem(slot,rarity,s.unlocked+1);s.inventory.push(item);bump(s,'crafts');return item;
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
    s.inventory.push(item);bump(s,'loot');bump(s,'crafts');
    return item;
  }
  return {WAVES,slotRules,summonRules,chestDefs,techDefs,techUnlocked,buildingDefs,buildingCost,upgradeBuilding,isBuildingBuilt,workersAt,ensureVillageWorkers,assignWorker,villageIncomeTick,featureUnlocks,isUnlocked,unlockText,townHallCost,upgradeTownHall,techCost,techDurationSec,startTech,checkTechDone,recruitWithKey,migrate,equippedItems,heroGear,findItemOwner,equipHero,unequipHeroSlot,removeFromTeam,heroTotals,power,powerParts,accountLevel,totals,heroAuraRarity,heroMax,manaMax,startWave,createLoot,tick,maxWave,retry,jumpWave,selectLocation,buySlot,recruit,buySummon,craft,openChest,claim,upgradeCost,upgrade};
})();
