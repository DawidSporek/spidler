const $=id=>document.getElementById(id);
const SAVE_KEY='spidler-dark-fantasy-v2';
let s;
try{s=JSON.parse(localStorage.getItem(SAVE_KEY));}catch(e){}
if(!s||![2,3].includes(s.version))s=newGame();
s=SpCore.migrate(s);
if(s.phase==='fight'&&!s.battle)SpCore.startWave(s);
const save=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(s));}catch(e){}};
const fmt=n=>Math.floor(n).toLocaleString('pl-PL');
const esc=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const views=[['Wyprawa','✦'],['Wioska','⌂'],['Arena','⚔'],['Ekwipunek','◇'],['Drużyna','♙'],['Przywołańce','✧'],['Skrzynki','▣'],['Mapa','⌖'],['Misje','⚑'],['Ranking','♜'],['Ustawienia','⚙']];
let current='Wyprawa',villageTab='ratusz',villagePlot=null,villageHover=null,arenaSeed=0,arenaOpps=[],arenaMatch=null,selectedSlot='weapon',selectedItem=null,selectedHero=s.team[0],formationHero=s.team[0],chestRegion=SpWorld.regionOf(s.unlocked),chestReveal=null,chestTimer=null,craftSlot='weapon',craftTier=1;
let mapRegion=SpWorld.regionOf(s.stage);
let effects=[],logs=[],last=0,saveTimer=0,hudTimer=0,rankTimer=0,toastTimer,rankData=null,rankLoading=false,rankQueued=false,warned3d=false;
const scene=$('battle'),ctx=scene.getContext('2d');
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300);}
function log(msg){
  logs.unshift({msg,time:new Date().toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})});logs=logs.slice(0,4);
  $('log').innerHTML=logs.map(l=>'<div class="log-row"><time>'+l.time+'</time><span>'+esc(l.msg)+'</span></div>').join('');
}
function paintHeroPortrait(cv,h){
  if(!cv||!h)return;
  if(USE_TOP_HEROES&&typeof SpTopHeroes!=='undefined')SpTopHeroes.drawPortrait(cv,h);
  else SpArt.portrait(cv,h);
}
function portrait(h){
  const cv=document.createElement('canvas');paintHeroPortrait(cv,h);return cv;
}
function portraitHtml(id){return '<canvas data-portrait="'+id+'" width="128" height="128"></canvas>';}
function paintPortraits(root=document){root.querySelectorAll('canvas[data-portrait]').forEach(cv=>paintHeroPortrait(cv,SP.heroes[Number(cv.dataset.portrait)]));}
function navBadges(){
  const betterItem=s.team.some(hid=>{
    const gear=SpCore.heroGear(s,hid);
    return SP.slots.some(([slot])=>{
      const eq=s.inventory.find(i=>i.id===gear[slot]);
      const eqPow=eq?itemPower(eq):0;
      return s.inventory.some(i=>i.slot===slot&&!SpCore.findItemOwner(s,i.id)&&itemPower(i)>eqPow);
    });
  });
  const canLevel=s.roster.some(id=>s.gold>=SpCore.upgradeCost(s,id));
  const canRecruit=SP.heroes.some((_,id)=>!s.roster.includes(id)&&s.unlocked+1>=id-1&&s.gold>=160);
  const nextSlot=SpCore.slotRules[s.slots-3];
  const canSlot=!!nextSlot&&s.unlocked+1>=nextSlot.stage&&s.gold>=nextSlot.cost;
  const canSummonBuy=SP.summons.some((m,i)=>!s.ownedSummons.includes(i)&&s.unlocked+1>=m.stage&&s.gold>=m.cost);
  const canSummonPlace=s.ownedSummons.some(i=>!s.placed.includes(i))&&s.placed.length<s.summonSlots;
  const canTown=s.gold>=SpCore.townHallCost(s).gold&&(s.ore||0)>=SpCore.townHallCost(s).ore;
  const canHeroRecruit=(s.heroKeys||0)>=1&&SP.heroes.some((_,id)=>!s.roster.includes(id));
  const canTech=!s.techResearch&&SpCore.techDefs.some(t=>(s.tech?.[t.key]||0)<(s.townHall||1)*2&&s.gold>=SpCore.techCost(s,t.key));
  const canChest=(s.keys||0)>=1;
  const canQuest=SpWorld.quests.some(q=>s.progress[q.key]>=SpWorld.goal(q,s.claims[q.key]));
  return {
    'Wioska':canTown||canHeroRecruit||canTech,
    'Ekwipunek':betterItem,
    'Drużyna':canLevel||canRecruit||canSlot,
    'Przywołańce':canSummonBuy||canSummonPlace,
    'Skrzynki':canChest,
    'Misje':canQuest
  };
}
let navBadgesKey='';
function updateNavBadges(){
  const b=navBadges();
  const key=Object.entries(b).map(([k,v])=>k+(v?1:0)).join('|');
  if(key===navBadgesKey)return;navBadgesKey=key;
  document.querySelectorAll('#nav .nav-btn').forEach(btn=>{
    const name=views[Number(btn.dataset.view)]?.[0];
    let dot=btn.querySelector('.nav-dot');
    const on=!!b[name];
    if(on&&!dot){dot=document.createElement('em');dot.className='nav-dot';btn.appendChild(dot);}
    else if(!on&&dot){dot.remove();}
  });
}
function navIconSvg(name){
  const ink='#16181f';
  if(name==='Wyprawa')return '<svg viewBox="0 0 64 64"><path d="M16 48 48 16M48 48 16 16" stroke="'+ink+'" stroke-width="11" stroke-linecap="round"/><path d="M16 48 48 16" stroke="#dce8f5" stroke-width="5.5" stroke-linecap="round"/><path d="M48 48 16 16" stroke="#ffe16e" stroke-width="5.5" stroke-linecap="round"/><circle cx="32" cy="32" r="9" fill="#ff664d" stroke="'+ink+'" stroke-width="3.2"/><path d="M32 25 35 30 40 32 35 34 32 39 29 34 24 32 29 30Z" fill="#fff7b8"/></svg>';
  if(name==='Wioska')return '<svg viewBox="0 0 64 64"><path d="M8 31 32 10 56 31Z" fill="#e85846" stroke="'+ink+'" stroke-width="3.4" stroke-linejoin="round"/><path d="M14 29H50V53H14Z" fill="#f5dfb3" stroke="'+ink+'" stroke-width="3.4" stroke-linejoin="round"/><rect x="26" y="36" width="12" height="17" rx="3" fill="#8f542d" stroke="'+ink+'" stroke-width="2.8"/><rect x="19" y="33" width="6" height="6" rx="1" fill="#78d4ff" stroke="'+ink+'" stroke-width="2"/><rect x="39" y="33" width="6" height="6" rx="1" fill="#78d4ff" stroke="'+ink+'" stroke-width="2"/><circle cx="32" cy="21" r="4.5" fill="#ffd959" stroke="'+ink+'" stroke-width="2.2"/></svg>';
  if(name==='Arena')return '<svg viewBox="0 0 64 64"><path d="M32 8 50 18 44 48 32 56 20 48 14 18Z" fill="#c94138" stroke="'+ink+'" stroke-width="3.4" stroke-linejoin="round"/><path d="M22 44 42 18" stroke="#fff3d1" stroke-width="5.5" stroke-linecap="round"/><path d="M22 44 42 18" stroke="'+ink+'" stroke-width="2" stroke-linecap="round"/><path d="M20 34 32 42" stroke="#ffd859" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="18" r="4" fill="#ffe169" stroke="'+ink+'" stroke-width="2"/></svg>';
  if(name==='Ekwipunek')return '<svg viewBox="0 0 64 64"><path d="M22 16C22 7 42 7 42 16" fill="none" stroke="'+ink+'" stroke-width="6"/><rect x="13" y="18" width="38" height="36" rx="11" fill="#a86534" stroke="'+ink+'" stroke-width="3.6"/><path d="M13 28C13 18 22 15 32 15C42 15 51 18 51 28L47 35C38 31 26 31 17 35Z" fill="#c97e42" stroke="'+ink+'" stroke-width="3.2"/><rect x="20" y="34" width="24" height="14" rx="5" fill="#824923" stroke="'+ink+'" stroke-width="2.8"/><rect x="27" y="29" width="10" height="11" rx="2.5" fill="#ffd652" stroke="'+ink+'" stroke-width="2.6"/><circle cx="32" cy="34.5" r="1.8" fill="'+ink+'"/><path d="M19 23 26 21" stroke="#ffe2ad" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>';
  if(name==='Drużyna')return '<svg viewBox="0 0 64 64"><path d="M26 12C30 4 44 4 49 14C42 15 37 18 35 20Z" fill="#ff5547" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/><path d="M14 36C14 16 23 11 32 11C41 11 50 16 50 36L45 50 36 53 36 40 28 40 28 53 19 50Z" fill="#63b5ff" stroke="'+ink+'" stroke-width="3.4" stroke-linejoin="round"/><path d="M18 31 32 35 46 31 44 39 32 42 20 39Z" fill="#232838" stroke="'+ink+'" stroke-width="2.2"/><path d="M14 32 32 36 50 32" fill="none" stroke="#ffd85e" stroke-width="3.4" stroke-linecap="round"/><path d="M20 23C24 16 30 15 34 15" fill="none" stroke="#d9f0ff" stroke-width="3.5" stroke-linecap="round"/></svg>';
  if(name==='Przywołańce')return '<svg viewBox="0 0 64 64"><path d="M24 33C10 18 6 26 8 36C11 45 20 43 26 39Z M40 33C54 18 58 26 56 36C53 45 44 43 38 39Z" fill="#e8fbff" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/><circle cx="32" cy="34" r="15" fill="#6ef0c5" stroke="'+ink+'" stroke-width="3.4"/><circle cx="27" cy="28" r="4" fill="#fff" opacity=".8"/><circle cx="27" cy="35" r="2.6" fill="'+ink+'"/><circle cx="37" cy="35" r="2.6" fill="'+ink+'"/><path d="M32 11 35 18 42 18 36 22 38 29 32 25 26 29 28 22 22 18 29 18Z" fill="#ffe15c" stroke="'+ink+'" stroke-width="2.2" stroke-linejoin="round"/></svg>';
  if(name==='Skrzynki')return chestSvg('gold',false);
  if(name==='Misje')return '<svg viewBox="0 0 64 64"><rect x="13" y="10" width="7" height="46" rx="3" fill="#c98c44" stroke="'+ink+'" stroke-width="3.2"/><path d="M19 14H50L44 26 50 38H19Z" fill="#ff5c4d" stroke="'+ink+'" stroke-width="3.4" stroke-linejoin="round"/><path d="M29 20 31.5 25 37 25.5 33 29 34 34 29 31 24 34 25 29 21 25.5 26.5 25Z" fill="#ffe266" stroke="'+ink+'" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16.5" cy="10" r="4.5" fill="#ffe066" stroke="'+ink+'" stroke-width="2.8"/></svg>';
  if(name==='Ranking')return trophySvg(0);
  if(name==='Ustawienia')return '<svg viewBox="0 0 64 64"><path d="M26 8H38L40 15 47 18 53 14 59 22 54 28 54 36 59 42 53 50 47 46 40 49 38 56H26L24 49 17 46 11 50 5 42 10 36V28L5 22 11 14 17 18 24 15Z" fill="#9fb5cc" stroke="'+ink+'" stroke-width="3.4" stroke-linejoin="round"/><circle cx="32" cy="32" r="11" fill="#e6eff7" stroke="'+ink+'" stroke-width="3.2"/><circle cx="32" cy="32" r="5" fill="#516880" stroke="'+ink+'" stroke-width="2.2"/></svg>';
  return '';
}
function nav(){
  const b=navBadges();
  $('nav').innerHTML=views.map(([name,icon],i)=>{
    if(name==='Mapa')return '';
    const open=SpCore.isUnlocked?SpCore.isUnlocked(s,name):true;
    const tip=open?name:(name+' · 🔒 '+SpCore.unlockText(name));
    return '<button class="nav-btn '+(name===current?'active':'')+(!open?' nav-locked':'')+'" data-view="'+i+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'">'+navIconSvg(name)+(!open?'<em class="nav-lock">🔒</em>':b[name]?'<em class="nav-dot"></em>':'')+'</button>';
  }).join('');
  navBadgesKey=Object.entries(b).map(([k,v])=>k+(v?1:0)).join('|')+'|'+views.map(([n])=>SpCore.isUnlocked(s,n)?1:0).join('');
}
function go(name){
  if(name!=='Wyprawa'&&name!=='ArenaFight'&&name!=='Koszary'&&SpCore.isUnlocked&&!SpCore.isUnlocked(s,name)){
    toast('🔒 '+name+' odblokuje się na: '+SpCore.unlockText(name));
    return;
  }
  current=name;resetPending=false;if(name==='Mapa')mapRegion=SpWorld.regionOf(s.stage);
  const inVillage=name==='Wioska';
  const inArena=name==='ArenaFight';
  const inBarracks=name==='Koszary';
  const open=name!=='Wyprawa'&&!inVillage&&!inArena&&!inBarracks;
  document.body.classList.toggle('view-open',open);
  document.body.classList.toggle('in-village',inVillage);
  document.body.classList.toggle('in-arena',inArena);
  document.body.classList.toggle('in-barracks',inBarracks);
  $('view-shell').hidden=!open;$('view-backdrop').hidden=!open;
  $('view-shell').dataset.modal=name;
  if($('village-bar'))$('village-bar').hidden=!inVillage;
  if($('village-drawer'))$('village-drawer').hidden=!inVillage||!villagePlot;
  if($('arena-hud'))$('arena-hud').hidden=!inArena;
  if($('arena-result'))$('arena-result').hidden=!inArena||!arenaMatch?.done;
  if($('barracks-screen'))$('barracks-screen').hidden=!inBarracks;
  if(!inVillage){villageHover=null;scene.style.cursor='';}
  nav();$('page-title').textContent=inArena?'Arena PvP':inBarracks?'Koszary':name;
  if(inVillage){renderVillageBar();renderVillageDrawer();}
  else if(inBarracks){renderBarracks();}
  else if(inArena){renderArenaHud();renderArenaResult();}
  else if(open){renderView();$('view-shell').scrollTop=0;}
  else renderTeam();
}
let hudQuestsKey='';
function renderHudQuests(){
  const host=$('hud-quests');if(!host)return;
  const rows=SpWorld.quests.map(q=>{
    const tier=s.claims[q.key],goal=SpWorld.goal(q,tier),total=s.progress[q.key];
    return {q,tier,goal,total,ratio:Math.min(1,total/goal),ready:total>=goal};
  }).sort((a,b)=>(b.ready-a.ready)||(b.ratio-a.ratio)).slice(0,1);
  const key=rows.map(r=>r.q.key+':'+r.tier+':'+Math.min(r.total,r.goal)+':'+(r.ready?1:0)).join('|');
  if(key===hudQuestsKey)return;hudQuestsKey=key;
  host.innerHTML=rows.map(({q,tier,goal,total,ratio,ready})=>
    '<button class="hud-quest '+(ready?'ready':'')+'" data-act="'+(ready?'claim':'open-quests')+'" data-id="'+q.key+'" title="'+esc(q.name+' (Poziom '+(tier+1)+')')+'">'+
    '<span class="hud-quest-ico">'+q.icon+'</span>'+
    '<span class="hud-quest-body"><span class="hud-quest-top"><span>'+esc(q.name)+'</span><small>'+(ready?'ODBIERZ!':fmt(Math.min(total,goal))+'/'+fmt(goal))+'</small></span>'+
    '<span class="hud-quest-bar"><i style="width:'+Math.round(ratio*100)+'%"></i></span></span></button>'
  ).join('');
}
function hud(){
  $('gold').textContent=fmt(s.gold);$('gems').textContent=fmt(s.gems);$('power').textContent=fmt(SpCore.power(s));$('profile-name').textContent=s.name;
  $('account-name').textContent=s.name;$('account-level').textContent='Poziom wioski '+SpCore.accountLevel(s);
  paintAvatar($('player-avatar'),s.avatar||('hero:'+(s.team[0]??0)));
  const loc=SpWorld.loc(s.stage);
  $('location-index').textContent='REGION '+(loc.region+1)+' / 20 · PODLOKACJA '+(loc.sub+1)+' / 20';
  $('location-name').textContent=loc.name;
  if($('top-region-name'))$('top-region-name').textContent=loc.name;
  $('wave-tag').textContent='Fala '+(s.wave+1)+' / 20'+(s.wave===19?' · Boss':'');
  $('battle-status').textContent=s.phase==='lost'?'● PORAŻKA':s.phase==='loot'?'● ŁUPY':['travel','enter','march'].includes(s.phase)?'● MARSZ':'● WALKA';
  const reached=SpCore.maxWave?SpCore.maxWave(s,s.stage):(s.cleared.includes(s.stage)?19:Math.max(s.wave||0,s.bestWave?.[s.stage]||0));
  $('wave-dots').innerHTML=Array.from({length:20},(_,i)=>{
    const open=i<=reached,done=i<s.wave||(i<=reached&&i!==s.wave);
    const cls='wave-dot'+(i===s.wave?' current':i<s.wave?' done':open?' reached':' locked')+(i===19?' boss':'');
    return '<button type="button" class="'+cls+'" '+(open?'data-act="jump-wave" data-id="'+i+'"':'disabled')+' title="Fala '+(i+1)+(i===19?' · Boss':'')+(open?' · Kliknij, aby przejść':' · Zablokowana')+'">'+(i===19?'♜':i+1)+'</button>';
  }).join('');
  $('speed').textContent='×'+s.speed;
  $('team-count').textContent=s.team.length+' / '+s.slots;
  renderHudQuests();
  updateNavBadges();
}
function renderTeam(){
  $('team-cards').innerHTML=s.team.map(id=>{
    const h=SP.heroes[id];return '<article class="hero-card">'+portraitHtml(id)+'<div class="hero-info"><b>'+h.name+'</b><small>'+h.sub+' · Lv.'+s.levels[id]+'</small><div class="hp-track"><i data-hp="'+id+'"></i></div><div class="mana-track"><i data-mana="'+id+'"></i></div><small class="mana-label" data-mana-label="'+id+'"></small></div></article>';
  }).join('')+Array.from({length:s.slots-s.team.length},()=>'<div class="locked-card">＋ Wolne miejsce</div>').join('');
  paintPortraits($('team-cards'));updateHp();
}
let lastTutKey='';
function renderTutorial(){
  const host=$('tutorial-bar');if(!host)return;
  if(s.tutorialDone||current==='ArenaFight'){host.hidden=true;return;}
  let step=s.tutorialStep||0;
  if(step===1&&SpCore.isUnlocked(s,'Ekwipunek'))step=2;
  if(step===3&&(s.unlocked||0)>=1)step=4;
  if(step===4&&(s.unlocked||0)>=2)step=5;
  s.tutorialStep=step;
  const msgs=[
    {txt:'Samouczek 1/5: Otwórz <b>Drużynę</b> i ustaw bohatera na zielonej mapie formacji!',btn:'Drużyna ↗',act:'tut-team'},
    {txt:'Samouczek 2/5: Pokonaj przeciwników i osiągnij <b>Falę 4</b>, aby odblokować Ekwipunek!',btn:'',act:''},
    {txt:'Samouczek 3/5: Odblokowano <b>Ekwipunek</b>! Otwórz go i załóż pierwszy przedmiot.',btn:'Ekwipunek ↗',act:'tut-equip'},
    {txt:'Samouczek 4/5: Osiągnij <b>Lokację 2</b>, aby odblokować <b>Skrzynki</b> i <b>Mapę</b>!',btn:'',act:''},
    {txt:'Samouczek 5/5: Osiągnij <b>Lokację 3</b>, aby odblokować swoją warowną <b>Wioskę</b>!',btn:'',act:''},
    {txt:'🎉 Samouczek ukończony! Dalej odblokujesz Przywołańców, Arenę PvP i Ranking.',btn:'Super!',act:'tut-done'},
  ];
  const m=msgs[Math.min(msgs.length-1,step)];
  const key=step+':'+m.txt;
  if(key===lastTutKey&&!host.hidden)return;lastTutKey=key;
  host.hidden=false;
  host.innerHTML='<span class="tut-ico">🧭</span><span class="tut-txt">'+m.txt+'</span>'+
    (m.btn?'<button class="tut-btn" data-act="'+m.act+'">'+m.btn+'</button>':'')+
    '<button class="tut-skip" data-act="tut-done" title="Pomiń samouczek">✕</button>';
}
function updateHp(){document.querySelectorAll('[data-hp]').forEach(el=>{
  const id=Number(el.dataset.hp),hp=s.battle?.hp[id]??SpCore.heroMax(s,id);
  el.style.width=Math.max(0,Math.min(100,hp/SpCore.heroMax(s,id)*100))+'%';
});
  document.querySelectorAll('[data-mana]').forEach(el=>{
    const id=Number(el.dataset.mana);
    el.style.width=(s.mana[id]/SpCore.manaMax(s,id)*100)+'%';
  });
  document.querySelectorAll('[data-mana-label]').forEach(el=>{
    const id=Number(el.dataset.manaLabel);
    el.textContent='Mana '+Math.floor(s.mana[id])+' / '+SpCore.manaMax(s,id);
  });
  document.querySelectorAll('[data-skill-state]').forEach(el=>{
    const [id,index]=el.dataset.skillState.split(':').map(Number),skill=SpWorld.skills(id)[index];
    const remaining=s.battle?.skillTimers?.[id]?.[index]||0;
    el.textContent=s.levels[id]<skill.level?'Zablokowana':remaining>.05?remaining.toFixed(1)+' s':
      s.mana[id]<skill.mana?'Brak many':'Gotowa';
  });
}
let overlayKey='';
function overlay(){
  const el=$('overlay');
  const key=s.phase==='loot'?'loot:'+s.pending?.item?.id+':'+s.wave+':'+s.stage:s.phase;
  if(key===overlayKey)return;overlayKey=key;
  el.hidden=!( ['lost','complete'].includes(s.phase)||(s.phase==='loot'&&!s.pending?.ground));el.className='overlay';el.replaceChildren();el.removeAttribute('style');
  if(s.phase==='loot'&&s.pending?.ground)return;
  if(s.phase==='loot'){
    const p=s.pending,it=p.item,col=it?SP.rarities[it.rarity].color:'#e4c283';
    el.classList.add('loot','tier-'+(it?it.rarity:0));el.style.setProperty('--rarity',col);
    el.innerHTML='<div class="loot-rays"></div><div class="loot-content">'+
      (it?'<div class="loot-icon">'+SpArt.itemIcon(it)+'</div><h3>'+itemName(it)+'</h3><p>'+SP.rarities[it.rarity].label+' · '+SP.slots.find(([k])=>k===it.slot)[1]+'</p>':'<h3>Łupy zebrane</h3>')+
      '<p>◈ '+fmt(p.gold)+' złota · Rudy '+p.ore+' · Esencji '+p.essence+'</p></div>';
  }else if(s.phase==='lost'){
    el.innerHTML='<div class="overlay-content"><h2>Drużyna poległa</h2><p>Postęp fali jest zapisany. Możesz od razu ponowić falę '+(s.wave+1)+(s.wave===19?' (Boss)':'')+' albo kliknąć inną odblokowaną falę u góry.</p><button class="primary" data-act="retry">Ponów falę '+(s.wave+1)+(s.wave===19?' · Boss':'')+'</button></div>';
  }else if(s.phase==='complete'){
    el.innerHTML='<div class="overlay-content"><h2>Korona Zaćmienia zdobyta</h2><p>Wszystkie podlokacje ukończone.</p><button class="primary" data-act="map">Wybierz lokację</button></div>';
  }
}
const heroX=j=>s.battle?.field?.heroes[s.team[j]]?.x??SpField.heroHomeFor(s.team,s.team[j]).x;
const heroPos=id=>s.battle?.field?.heroes[id]||SpField.heroHomeFor(s.team,id);
function enemyPos(j,boss=false){
  const home=SpField.enemyHome(j,boss),p=s.battle?.field?.enemies[j]||home;
  return {x:p.x,y:p.y,scale:SpField.scaleAt(p.y)};
}
let viewHeight=420;
const USE_TOP_HEROES=true;
function drawScrollingScene(theme,offset,stage=s.stage){
  if(USE_TOP_HEROES&&typeof SpTopHeroes!=='undefined'){
    SpTopHeroes.drawBackground(ctx,theme,offset,viewHeight,stage);
    return;
  }
  const first=Math.floor(offset/1000);
  for(let tile=first;tile<=first+1;tile++){
    const x=tile*1000-offset;
    if(tile%2===0)ctx.drawImage(SpArt.background(theme),x,0,1000,viewHeight);
    else{ctx.save();ctx.translate(x+1000,0);ctx.scale(-1,1);ctx.drawImage(SpArt.background(theme),0,0,1000,viewHeight);ctx.restore();}
  }
}
function draw(){
  const width=window.innerWidth||1000,height=window.innerHeight||420;
  viewHeight=Math.max(420,Math.round(1000*height/width));
  const dpr=Math.min(2,window.devicePixelRatio||1),pw=Math.round(width*dpr),ph=Math.round(height*dpr);
  if(scene.width!==pw||scene.height!==ph){scene.width=pw;scene.height=ph;}
  ctx.setTransform(pw/1000,0,0,ph/viewHeight,0,0);
  const loc=SpWorld.loc(s.stage),b=s.battle,theme=loc.theme;
  const active=effects.filter(e=>e.life>0),shake=active.find(e=>e.type==='quake'||(e.type==='attack'&&e.skill&&(1-e.life/e.duration)>.58&&(1-e.life/e.duration)<.82));
  const topHeroes=USE_TOP_HEROES&&typeof SpTopHeroes!=='undefined';
  if(current==='Wioska'&&typeof SpVillage!=='undefined'){
    $('world3d').hidden=true;
    ctx.clearRect(0,0,1000,viewHeight);
    SpVillage.render(ctx,s,viewHeight,performance.now()/1000,villagePlot,villageHover);
    return;
  }
  if(current==='ArenaFight'&&typeof SpArena!=='undefined'&&arenaMatch){
    $('world3d').hidden=true;
    ctx.clearRect(0,0,1000,viewHeight);
    SpArena.renderMatch(ctx,arenaMatch,viewHeight);
    return;
  }
  const is3d=topHeroes?false:SpScene3D.render($('world3d'),s,active,viewHeight,performance.now()/1000,pw,ph);
  if(!topHeroes&&!is3d&&!warned3d){warned3d=true;toast('WebGL 2 niedostępne. Włączono widok 2D.');}
  $('world3d').hidden=!is3d;
  ctx.clearRect(0,0,1000,viewHeight);ctx.save();
  if(shake){const a=shake.life*8;ctx.translate(Math.sin(performance.now()*.09)*a-3,Math.cos(performance.now()*.1)*a-2);ctx.scale(1.015,1.015);}
  if(!is3d)drawScrollingScene(theme,s.worldOffset||0,s.stage);
  if(!is3d&&s.phase==='march'&&s.wave===19&&s.stage+1<SpWorld.total&&b?.march){
    const next=SpWorld.loc(s.stage+1).theme;
    if(next!==theme){
      ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,(b.march.covered/b.march.distance-.15)/.85));
      drawScrollingScene(next,s.worldOffset||0,s.stage+1);ctx.restore();
    }
  }
  const t=performance.now()/1000;
  for(let i=0;i<16;i++){
    const x=theme==='ice'?((i*83+t*14)%1000):((i*83+t*9)%1000);
    const y=theme==='ice'?((i*47+t*26)%viewHeight):theme==='fire'?(viewHeight-((i*53+t*24)%viewHeight)):(45+(i*47)%180)*viewHeight/420+Math.sin(t+i)*7;
    ctx.fillStyle=topHeroes?(
      theme==='ice'?(i%2?'rgba(235,248,255,0.85)':'rgba(170,226,255,0.7)'):
      theme==='fire'?(i%2?'rgba(255,168,62,0.85)':'rgba(255,96,42,0.75)'):
      theme==='void'?(i%2?'rgba(205,140,255,0.72)':'rgba(140,105,235,0.58)'):
      theme==='eclipse'?(i%2?'rgba(255,96,120,0.75)':'rgba(255,195,90,0.6)'):
      (i%2?'rgba(255,250,180,0.65)':'rgba(255,255,255,0.48)')
    ):(i%2?'#e7c68c88':'#c69cdb66');
    ctx.beginPath();ctx.arc(x,y,topHeroes?(theme==='ice'?2.4:2.0):1.4,0,Math.PI*2);ctx.fill();
  }
  ctx.save();ctx.translate(0,topHeroes?viewHeight*262/420-319:viewHeight*319/420-319);
  const boss=s.wave===19;
  const spreadY=y=>topHeroes?310+(y-310)*2.85:y;
  const vHeroPos=id=>{const p=heroPos(id);return {x:p.x,y:spreadY(p.y)};};
  const vEnemyPos=(j,isBoss)=>{const p=enemyPos(j,isBoss);return {x:p.x,y:spreadY(p.y),scale:p.scale};};
  if(topHeroes){
    const livingHeroes=s.team.filter(id=>!b||b.hp[id]>0).map(id=>vHeroPos(id));
    SpTopHeroes.drawTeamRing(ctx,livingHeroes,t);
    if(boss&&b&&b.enemies[0]>0&&(b.field?.spawnDelay?.[0]||0)<=0){
      const bp=vEnemyPos(0,true);
      SpTopHeroes.drawBossRing(ctx,bp.x,bp.y,t,b.bossWindup||0);
    }
  }
  for(const d of b?.drops||[]){
    if(topHeroes){SpTopHeroes.drawDrop(ctx,{...d,y:spreadY(d.y)},t,theme);continue;}
    const col=d.item?SP.rarities[d.item.rarity].color:'#a7e8d1',y=d.y-3;
    ctx.fillStyle='#17121b88';ctx.beginPath();ctx.ellipse(d.x,y,15,4,0,0,Math.PI*2);ctx.fill();
    const high=d.item&&d.item.rarity>=2;
    if(high){
      const beam=ctx.createLinearGradient(d.x,y-85,d.x,y);
      beam.addColorStop(0,col+'00');beam.addColorStop(1,col+'88');ctx.fillStyle=beam;ctx.fillRect(d.x-7,y-85,14,85);
    }
    SpArt.glow(ctx,d.x,y-10,15,col+'66');
    if(d.item)SpArt.groundItem(ctx,d.x,y-11-Math.sin(t*5+d.x)*2,d.item);
    else SpArt.gem(ctx,d.x,y-10-Math.sin(t*5+d.x)*2,8,col);
    if(high){ctx.font='bold 11px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#211523';ctx.strokeText(itemName(d.item),d.x,y-30);ctx.fillStyle=col;ctx.fillText(itemName(d.item),d.x,y-30);}
  }
  const actors=[];
  s.team.forEach((id,j)=>{
    if(b&&b.hp[id]<=0)return;
    const pos=vHeroPos(id);actors.push({y:pos.y,draw:()=>{
      const x=pos.x,y=pos.y,scale=SpField.scaleAt(heroPos(id).y);
      const motion=active.find(e=>e.type==='attack'&&e.hero===id);
      const stun=b?.stun?.[id]>0,pose=motion?Math.max(0,1-motion.life/motion.duration):0;
      const impact=active.find(e=>e.type==='enemy'&&e.hero===id&&1-e.life/e.duration>.5);
      const flinch=Math.max(b?.field?.heroFlinch[id]||0,impact?impact.life/impact.duration*.35:0);
      const pickup=s.phase==='loot'?(b?.field?.heroPickup?.[id]||0):0;
      if(topHeroes){
        ctx.save();
        if(motion&&['spin','fury'].includes(motion.fx)&&pose>=.25){ctx.translate(x,y);ctx.scale(Math.cos((pose-.25)*Math.PI*4),1);ctx.translate(-x,-y);}
        const hRar=SpCore.heroAuraRarity?SpCore.heroAuraRarity(s,id):(SP.heroes[id]?.rarity||0);
        SpTopHeroes.drawHero(ctx,x,y,SP.heroes[id],t+j,theme,scale,pose,b?.field?.heroMoving[id]?1:0,flinch>0,pickup,!!(motion&&motion.skill),motion?.fx||'',hRar);
        ctx.restore();
        const hp=b?.hp[id]??SpCore.heroMax(s,id),ratio=hp/SpCore.heroMax(s,id);
        SpTopHeroes.drawHeroBars(ctx,x,y,ratio,s.mana[id]/SpCore.manaMax(s,id),stun);
        if(stun)SpTopHeroes.drawDamageText(ctx,x,y-82*scale,'✦','#ffe066');
        return;
      }
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      if(pickup>0){const bend=Math.sin(pickup*Math.PI);ctx.translate(0,5*bend);ctx.rotate(.55*bend);ctx.scale(1,1-.28*bend);}
      if(flinch>0)ctx.rotate(-flinch*1.1);
      if(motion&&['spin','fury'].includes(motion.fx))ctx.scale(Math.cos(pose*Math.PI*4),1);
      SpArt.hero(ctx,0,0,SP.heroes[id],t+j,1,pose,b?.field?.heroMoving[id]?1:0,flinch>0);
      ctx.restore();
      if(flinch>0){ctx.strokeStyle='#ff998caa';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-42*scale,24*scale,39*scale,0,0,Math.PI*2);ctx.stroke();}
      const hp=b?.hp[id]??SpCore.heroMax(s,id),ratio=hp/SpCore.heroMax(s,id);
      ctx.fillStyle='#171322';ctx.fillRect(x-25,y+4,50,5);ctx.fillStyle=stun?'#edb75c':'#83dba0';ctx.fillRect(x-24,y+5,48*ratio,3);
      ctx.fillStyle='#171322';ctx.fillRect(x-25,y+10,50,5);
      ctx.fillStyle='#70bfff';ctx.fillRect(x-24,y+11,48*s.mana[id]/SpCore.manaMax(s,id),3);
      if(stun){ctx.fillStyle='#ffdc86';ctx.font='bold 14px Georgia';ctx.fillText('✦',x-4,y-116*scale);}
    }});
  });
  if(b)b.enemies.forEach((hp,j)=>{
    const pendingKill=topHeroes&&hp<=0&&active.some(e=>e.type==='attack'&&e.targets?.includes(j)&&(1-e.life/e.duration)<.58);
    if((hp<=0&&!pendingKill)||(b.field?.spawnDelay?.[j]||0)>0)return;
    const p=vEnemyPos(j,boss),kind=b.kinds?.[j];
    actors.push({y:p.y,draw:()=>{
      const impact=active.find(e=>e.type==='attack'&&e.targets?.includes(j)&&(1-e.life/e.duration)>=.58);
      const atkEvt=active.find(e=>e.type==='enemy'&&e.source===j);
      const atkPose=atkEvt?Math.max(0,1-atkEvt.life/atkEvt.duration):0;
      const flinch=Math.max(b.field?.enemyFlinch[j]||0,impact?impact.life/impact.duration*.35:0);
      if(topHeroes){
        const form=SpField.form(theme,j,kind);
        const eRar=boss?5:(b.rarities?.[j]||0);
        SpTopHeroes.drawEnemy(ctx,p.x,p.y,boss,t+j,theme,p.scale,form,b.field?.enemyMoving[j]?1:0,kind,flinch,atkPose,s.stage,j,eRar);
        const maxHp=b.enemyMax?.[j]||(kind==='healer'?b.max*.65:b.max);
        SpTopHeroes.drawEnemyBar(ctx,p.x,p.y-(boss?104*p.scale:58*p.scale),boss?64:22,Math.max(0,hp)/maxHp,kind==='healer');
        return;
      }
      ctx.save();ctx.translate(p.x,p.y);if(flinch>0)ctx.rotate(flinch*.85);
      SpArt.monster(ctx,0,0,boss,t+j,theme,p.scale,SpField.form(theme,j,kind),b.field?.enemyMoving[j]?1:0);
      ctx.restore();
      if(kind==='healer'){SpArt.glow(ctx,p.x,p.y-78*p.scale,15,'#76eaa499');SpArt.gem(ctx,p.x,p.y-83*p.scale,5,'#8ef5b5');}
      const w=boss?76:27,y=p.y-(boss?153*p.scale:105*p.scale);
      ctx.fillStyle='#211523';ctx.fillRect(p.x-w/2,y,w,5);
      ctx.fillStyle=kind==='healer'?'#7ce4a2':'#d57587';ctx.fillRect(p.x-w/2+1,y+1,(w-2)*hp/(kind==='healer'?b.max*.65:b.max),3);
    }});
  });
  if(!is3d)actors.sort((a,z)=>a.y-z.y).forEach(a=>a.draw());
  if(!topHeroes&&b?.bossWindup>0){
    const p=enemyPos(0,true);
    ctx.strokeStyle='#ff745e';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y,45+(1.15-b.bossWindup)*120,10+(1.15-b.bossWindup)*20,0,0,Math.PI*2);ctx.stroke();
  }
  if(!is3d)s.placed.forEach((id,j)=>topHeroes?SpTopHeroes.drawSummon(ctx,65+j*120,374,id,t):SpArt.summon(ctx,65+j*120,374,id,t));
  if(topHeroes&&b?.enemySummons){
    for(let si=0;si<b.enemySummons;si++){
      SpTopHeroes.drawEnemySummon(ctx,925-si*64,230+si*65,si,t);
    }
  }
  active.forEach(e=>{
    const p=Math.max(0,1-e.life/e.duration);
    if(e.type==='attack'){
      const source=vHeroPos(e.hero),x=source.x,targets=e.targets||[0];
      const points=targets.map(j=>vEnemyPos(j,boss)),pos=points[0];
      const center=points.length>1?{x:points.reduce((n,q)=>n+q.x,0)/points.length,y:points.reduce((n,q)=>n+q.y,0)/points.length}:pos;
      const local=['melee','spin','fury','quake','rupture'].includes(e.fx);
      const effectPos=local?{x:source.x,y:source.y-(e.fx==='spin'||e.fx==='fury'?15:0)}:{x:center.x,y:center.y-18};
      if(topHeroes){
        SpTopHeroes.drawSkillFx(ctx,e,p,source,points);
      }else{
        SpArt.spell(ctx,effectPos.x,effectPos.y,p,e.fx,e.color,x+22,source.y-46);
        if(targets.length>1&&p>.35){
          SpArt.impacts(ctx,points.map(q=>[q.x,q.y]),(p-.35)/.65,e.fx,e.color);
        }
      }
      if(e.combo&&p>.55){topHeroes?SpTopHeroes.drawDamageText(ctx,pos.x,pos.y-62,'COMBO!','#ffe04d'):(ctx.fillStyle='#ffe2a0',ctx.font='bold 13px Georgia',ctx.fillText('COMBO',pos.x-22,pos.y-65));}
      if(e.skill&&p>.35&&p<.65){topHeroes?SpTopHeroes.drawDamageText(ctx,x,source.y-88-p*14,e.name,e.color):(ctx.fillStyle=e.color,ctx.font='bold 12px Georgia',ctx.fillText(e.name,x-18,195-p*8));}
    }else if(e.type==='enemy'){
      const source=vEnemyPos(e.source,boss),target=vHeroPos(e.hero);
      if(topHeroes){
        const q=Math.min(1,p*1.6),px=source.x+(target.x-source.x)*q,py=source.y-22+(target.y-22-(source.y-22))*q;
        if(e.kind==='enemyArrow'){
          const dx=target.x-source.x,dy=target.y-source.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
          ctx.strokeStyle='#16181f';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(px-ux*16,py-uy*16);ctx.lineTo(px,py);ctx.stroke();
          ctx.strokeStyle='#ffdf70';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px-ux*16,py-uy*16);ctx.lineTo(px,py);ctx.stroke();
        }else if(e.kind==='enemyBolt'){
          ctx.fillStyle='#ff66f5';ctx.strokeStyle='#16181f';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py,5,0,Math.PI*2);ctx.fill();ctx.stroke();
        }
      }else{
        SpArt.spell(ctx,target.x,target.y-21,p,e.kind,'#e4788a',source.x,source.y-25);
      }
    }else if(e.type==='heal'){
      const j=s.placed.indexOf(e.summon),target=vHeroPos(e.hero);
      SpArt.beam(ctx,65+Math.max(0,j)*120,374,target.x,target.y-43,p,SP.summons[e.summon].color);
    }else if(e.type==='enemySummonHeal'){
      const sx=925-e.summon*64,sy=230+e.summon*65,z=vEnemyPos(e.target,boss);
      ctx.save();ctx.globalAlpha=Math.max(0,1-p);
      ctx.strokeStyle='#16181f';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(z.x,z.y-24);ctx.stroke();
      ctx.strokeStyle='#6eff9e';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(z.x,z.y-24);ctx.stroke();
      ctx.restore();
    }else if(e.type==='enemySummonDeath'){
      ctx.save();
      const a=Math.max(0,1-p);
      // Expanding violet-emerald shockwave ring
      ctx.globalAlpha=a;
      ctx.strokeStyle='#c96bff';ctx.lineWidth=4.5*a+1;
      ctx.beginPath();ctx.arc(e.x,e.y,12+p*44,0,Math.PI*2);ctx.stroke();
      // Shrinking fading spirit core
      ctx.fillStyle='#70ff9e';ctx.strokeStyle='#16181f';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(e.x,e.y,Math.max(1,16*(1-p)),0,Math.PI*2);ctx.fill();ctx.stroke();
      // 6 scattering spirit sparks
      for(let i=0;i<6;i++){
        const ang=i*(Math.PI/3)+p*0.8,dist=10+p*48;
        const sx=e.x+Math.cos(ang)*dist,sy=e.y+Math.sin(ang)*dist;
        ctx.fillStyle=i%2===0?'#e08cff':'#70ff9e';
        ctx.beginPath();ctx.arc(sx,sy,Math.max(0.8,5.5*(1-p)),0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }else if(e.type==='waveHeal'){
      s.team.forEach(id=>{
        const hp=vHeroPos(id);
        ctx.save();ctx.globalAlpha=Math.max(0,1-p);
        ctx.strokeStyle='#6eff9e';ctx.lineWidth=4*(1-p)+1;
        ctx.beginPath();ctx.ellipse(hp.x,hp.y-6,22+p*32,8+p*12,0,0,Math.PI*2);ctx.stroke();
        SpTopHeroes.drawDamageText(ctx,hp.x,hp.y-42-p*26,'+FULL HP','#8cff9e');
        ctx.restore();
      });
    }else if(e.type==='enemyHeal'){
      const a=vEnemyPos(e.source,boss),z=vEnemyPos(e.target,boss);
      SpArt.beam(ctx,a.x,a.y-30,z.x,z.y-30,p,'#8cf1a8');
    }else if(e.type==='pickup'){
      if(e.keys>0){
        const ky=spreadY(e.y)-12-p*20;
        SpArt.glow(ctx,e.x,ky,26*(1-p)+5,'#ffd84dbb');
        SpArt.gem(ctx,e.x,spreadY(e.y)-12-p*28,6*(1-p),'#ffd84d');
        const label='+'+e.keys+' Klucz!';
        if(topHeroes){
          SpTopHeroes.drawDamageText(ctx,e.x,spreadY(e.y)-26-p*26,label,'#ffe36e');
        }else{
          ctx.font='bold 15px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#21192b';
          ctx.strokeText(label,e.x,spreadY(e.y)-26-p*26);ctx.fillStyle='#ffe36e';ctx.fillText(label,e.x,spreadY(e.y)-26-p*26);
        }
      }else{
        const color=e.item?SP.rarities[e.item.rarity].color:'#a7e8d1';
        SpArt.glow(ctx,e.x,spreadY(e.y)-12-p*20,22*(1-p)+3,color+'aa');
        SpArt.gem(ctx,e.x,spreadY(e.y)-12-p*28,5*(1-p),color);
      }
    }else if(e.type==='quake'){
      SpArt.spell(ctx,480,320,p,'rupture','#ff9d63',780,300);
    }
    if((topHeroes&&e.type==='attack'?p>.58:p>.45)&&['attack','enemy','heal'].includes(e.type)){
      const pos=e.type==='attack'?vEnemyPos((e.targets||[0])[0],boss):vHeroPos(e.hero);
      const text=(e.type==='heal'?'+':topHeroes?'':'−')+(e.amount??e.damage);
      if(topHeroes){
        SpTopHeroes.drawDamageText(ctx,pos.x,pos.y-44-p*20,text,e.type==='heal'?'#7dff8a':e.type==='enemy'?'#ff7878':'#fff394');
      }else{
        ctx.font='bold 15px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#21192b';
        ctx.strokeText(text,pos.x,pos.y-38-p*12);ctx.fillStyle=e.type==='heal'?'#9df4ad':e.type==='enemy'?'#ff9295':'#ffe3a1';ctx.fillText(text,pos.x,pos.y-38-p*12);
      }
    }
  });
  ctx.restore();ctx.restore();
}
function onEvents(events){
  updateSummonSlots();
  for(const e of events){
    if(['attack','enemy','heal','enemyHeal','enemySummonHeal','enemySummonDeath','waveHeal','quake','pickup','death'].includes(e.type)){
      if(e.type==='enemy'&&effects.filter(x=>x.type==='enemy').length>=18)continue;
      const duration=e.type==='waveHeal'?1.1:e.type==='enemySummonDeath'?.75:e.type==='death'?.85:e.type==='pickup'?(e.keys?1.05:.4):e.type==='quake'?1.3:e.type==='attack'&&e.skill?1.35:e.type==='attack'?.85:.55;
      effects.push({...e,life:duration,duration});
    }
    if(e.type==='loot')log('Fala pokonana. Zbieranie łupów.');
    if(e.type==='pickup'&&e.keys)log('Znaleziono klucz do skrzynki! (łącznie: '+(s.keys||0)+')');
    if(e.type==='pickup'&&e.item)log('Zdobyto: '+itemName(e.item));
    if(e.type==='reward')log('Łupy: '+fmt(e.gold)+' złota'+(e.item?' · '+itemName(e.item):''));
    if(e.type==='location'){effects=[];log('Przybyto: '+SpWorld.loc(e.stage).name);}
    if(e.type==='level')log(SP.heroes[e.hero].name+' osiąga poziom '+e.level);
    if(e.type==='lost')log('Drużyna poległa.');
    if(e.type==='complete')log('Wszystkie lokacje ukończone.');
  }
  if(effects.length>45)effects.splice(0,effects.length-45);
  if(events.some(e=>['loot','pickup','reward','lost','location','complete','level','march','wave'].includes(e.type))){
    save();hud();overlay();renderTeam();
    if(['Misje','Drużyna','Skrzynki'].includes(current)||(current==='Mapa'&&events.some(e=>e.type==='location'))){
      const top=$('view-shell').scrollTop;renderView();$('view-shell').scrollTop=top;
    }
  }
}
let lastErrToast=0;
function frame(ts){
  requestAnimationFrame(frame);
  const dt=last?Math.min(.06,(ts-last)/1000):0;last=ts;
  const step=s.phase==='loot'?dt:dt*s.speed;
  try{
    SpCore.villageIncomeTick(s,dt);
    const doneTech=SpCore.checkTechDone(s);
    if(doneTech){toast('Technologia ukończona: '+doneTech.name+'!');log('Ukończono technologię: '+doneTech.name);save();if(current==='Wioska'){renderVillageBar();renderVillageDrawer();}}
    if(current==='ArenaFight'&&typeof SpArena!=='undefined'&&arenaMatch){
      const win=SpArena.tickMatch(arenaMatch,step);
      if(win){
        if(win==='left'){
          const d=Math.max(18,Math.min(40,Math.round(28+(arenaMatch.opp.rating-(s.arenaRating||1000))*0.06)));
          const gold=Math.round(120+(s.arenaRating||1000)*0.08);
          s.arenaRating=(s.arenaRating||1000)+d;s.arenaWins=(s.arenaWins||0)+1;s.gold+=gold;
          arenaMatch.ratingDelta=d;arenaMatch.rewardGold=gold;
          toast('Zwycięstwo na Arenie! +'+d+' rank · +'+fmt(gold)+'◈');
        }else{
          const d=Math.max(10,Math.min(24,Math.round(16-((arenaMatch.opp.rating-(s.arenaRating||1000))*0.03))));
          s.arenaRating=Math.max(100,(s.arenaRating||1000)-d);s.arenaLosses=(s.arenaLosses||0)+1;
          arenaMatch.ratingDelta=-d;arenaMatch.rewardGold=0;
          toast('Porażka na Arenie! -'+d+' rank');
        }
        save();hud();renderArenaResult();
      }
    }else if(current!=='Wioska'){
      onEvents(SpCore.tick(s,step));
      effects.forEach(e=>e.life-=dt*s.speed);effects=effects.filter(e=>e.life>0);
    }
    saveTimer+=dt;rankTimer+=dt;
    if(saveTimer>3){saveTimer=0;save();}
    if(rankTimer>20){rankTimer=0;syncRank();}
    hudTimer+=dt;if(hudTimer>.15){hudTimer=0;updateHp();renderHudQuests();updateNavBadges();renderTutorial();if(current==='ArenaFight')renderArenaHud();if(current==='Wioska'){renderVillageBar();if(s.techResearch)updateTechTimers();}}
    draw();
  }catch(err){
    console.error(err);
    if(Date.now()-lastErrToast>3000){
      lastErrToast=Date.now();
      toast('Błąd: '+(err&&err.message?err.message:String(err)));
    }
  }
}
function itemBox(it,act,selected=false,label=''){
  const r=SP.rarities[it.rarity];
  return '<button class="item-box '+(selected?'selected':'')+'" data-act="'+act+'" data-id="'+esc(it.id)+'" data-tier="'+it.rarity+'" style="--rarity:'+r.color+'" title="'+esc(itemName(it)+' · '+r.label)+'">'+SpArt.itemIcon(it)+(label?'<small>'+label+'</small>':'')+'</button>';
}
function statsHtml(stats){return Object.entries(stats).map(([k,v])=>'<div class="stat-line"><span>'+SP.statLabels[k]+'</span><b>+'+v+'</b></div>').join('');}
function intro(title,desc){return '<h2>'+title+'</h2><p class="view-intro">'+desc+'</p>';}
function renderEquipment(){
  if(!s.team.includes(selectedHero))selectedHero=s.team[0];
  const gear=SpCore.heroGear(s,selectedHero);
  const slotItems=s.inventory.filter(i=>i.slot===selectedSlot).sort((a,b)=>b.rarity-a.rarity||itemPower(b)-itemPower(a));
  if(!slotItems.some(i=>i.id===selectedItem))selectedItem=gear[selectedSlot]||slotItems.find(i=>!SpCore.findItemOwner(s,i.id))?.id||null;
  const selected=s.inventory.find(i=>i.id===selectedItem);
  const selectedOwner=selected?SpCore.findItemOwner(s,selected.id):null;
  const box=slot=>{
    const it=s.inventory.find(i=>i.id===gear[slot]);
    const label=SP.slots.find(([k])=>k===slot)[1];
    if(it)return '<div data-slot="'+slot+'">'+itemBox(it,'slot',slot===selectedSlot,label)+'</div>';
    return '<div data-slot="'+slot+'"><button class="item-box empty-slot '+(slot===selectedSlot?'selected':'')+'" data-act="slot" style="--rarity:#6d7d8c"><span class="empty-plus">＋</span><small>'+label+'</small></button></div>';
  };
  const totals=SpCore.heroTotals(s,selectedHero);
  const heroObj=SP.heroes[selectedHero];
  $('view').innerHTML=
    '<div class="view-head"><h2>Ekwipunek</h2><p class="view-intro">Wybierz bohatera z pola, aby założyć lub zdjąć przedmioty.</p></div>'+
    '<div class="equip-heroes">'+s.team.map(id=>{
      const h=SP.heroes[id];
      return '<button class="equip-hero-tab '+(id===selectedHero?'active':'')+'" data-act="equip-hero" data-id="'+id+'">'+portraitHtml(id)+'<span><b>'+h.name+'</b><small>Lv.'+s.levels[id]+'</small></span></button>';
    }).join('')+'</div>'+
    '<div class="equip-layout"><div class="silhouette"><div class="slot-column">'+SP.slots.slice(0,4).map(([k])=>box(k)).join('')+'</div><canvas id="sil-canvas" width="210" height="300"></canvas><div class="slot-column">'+SP.slots.slice(4).map(([k])=>box(k)).join('')+'</div></div>'+
    '<div class="equip-right">'+(selected?'<div class="item-detail" style="--rarity:'+SP.rarities[selected.rarity].color+'"><div class="eyebrow">'+SP.rarities[selected.rarity].label+' · '+SP.slots.find(([k])=>k===selected.slot)[1]+'</div><h3>'+itemName(selected)+'</h3>'+statsHtml(selected.stats)+'<div class="stat-line"><span>Moc przedmiotu</span><b>'+itemPower(selected)+'</b></div><div class="section-line">'+
      (selectedOwner&&selectedOwner.hero===selectedHero?
        '<button data-act="unequip" data-id="'+selected.slot+'">Zdejmij</button>':
        '<button class="primary" data-act="equip" data-id="'+esc(selected.id)+'">Załóż na '+heroObj.name+'</button><button data-act="salvage" data-id="'+esc(selected.id)+'">Rozłóż</button>')+
      (selectedOwner&&selectedOwner.hero!==selectedHero?'<small class="muted">Założony: '+SP.heroes[selectedOwner.hero].name+'</small>':'')+
      '</div></div>':'<div class="item-detail"><p class="muted">Brak przedmiotów w tym slocie. Zdobądź je w walce lub wytwórz w Rzemiośle.</p></div>')+
    '<div class="info-box bag-box"><h3>Schowek · '+SP.slots.find(([k])=>k===selectedSlot)[1]+' ('+slotItems.length+')</h3><div class="bag-scroll"><div class="bag-grid">'+slotItems.map(it=>{
      const own=SpCore.findItemOwner(s,it.id);
      const tag=own?SP.heroes[own.hero].name:SP.rarities[it.rarity].label;
      return itemBox(it,'inspect',it.id===selectedItem,tag);
    }).join('')+'</div></div></div></div></div>'+
    '<div class="totals-strip"><b>'+heroObj.name+':</b>'+Object.entries(totals).map(([k,v])=>'<span>'+SP.statLabels[k]+'<b>+'+v+'</b></span>').join('')+'</div>';
  paintPortraits($('view'));
  const cv=$('sil-canvas'),c=cv.getContext('2d');c.clearRect(0,0,210,300);
  if(USE_TOP_HEROES&&typeof SpTopHeroes!=='undefined')SpTopHeroes.drawHero(c,105,274,heroObj,0,'ash',1.75,0,0,false,0);
  else SpArt.hero(c,105,287,heroObj,0,2.1);
}
function paintFormationMap(cv){
  if(!cv)return;
  const c=cv.getContext('2d'),W=cv.width,H=cv.height;
  const theme=typeof SpWorld!=='undefined'?SpWorld.loc(s.stage).theme:'ash';
  const PAL={
    ash:     {base:'#5eb040',hi:'#84d957',edge:'#2f6d2c',road:'#d9bf86',roadEdge:'#8f7141',bush:'#2c7834',bushHi:'#4eb54a',rock:'#84918c',rockHi:'#adb8b3',flower:['#ffe45e','#fff6d6','#ff8da1','#a8e6ff']},
    ruin:    {base:'#5ba84c',hi:'#82d462',edge:'#316631',road:'#d6c292',roadEdge:'#8a764c',bush:'#32753b',bushHi:'#5ab052',rock:'#9ea398',rockHi:'#c4c9be',flower:['#ffea75','#fff','#c9b5ff','#94e8ff']},
    ice:     {base:'#b4d9f2',hi:'#e4f4ff',edge:'#6f9ec2',road:'#dbeeff',roadEdge:'#7fa4c4',bush:'#3a7a94',bushHi:'#72b5cc',rock:'#8fb2cc',rockHi:'#c5e0f2',flower:['#ffffff','#9ee8ff','#c7e8ff','#ffd6ea']},
    void:    {base:'#357d6c',hi:'#4fa88d',edge:'#1e4a47',road:'#a8a0c2',roadEdge:'#5c527a',bush:'#235252',bushHi:'#3c877c',rock:'#6d7087',rockHi:'#9ca0b8',flower:['#b68cff','#72f5c8','#ffd1f0','#99e8ff']},
    fire:    {base:'#c9954d',hi:'#ebb96a',edge:'#855326',road:'#e8caa0',roadEdge:'#996b38',bush:'#5e7335',bushHi:'#889c46',rock:'#b06c48',rockHi:'#d9976f',flower:['#ffe066','#ff9955','#fff0b8','#ff6b4d']},
    eclipse: {base:'#4e9649',hi:'#6ec25a',edge:'#29592f',road:'#cfb57c',roadEdge:'#7d6840',bush:'#286336',bushHi:'#499e50',rock:'#7a828c',rockHi:'#a8b0ba',flower:['#ffe46b','#fff2d1','#ff96a8','#8ce8ff']},
  };
  const p=PAL[theme]||PAL.ash;
  const rng=(seed)=>{let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};};
  const r=rng((s.stage||0)*97+41);

  // Rich meadow gradient with sunlit center & darker forest edges
  const bg=c.createRadialGradient(W*0.42,H*0.48,40,W*0.48,H*0.5,W*0.64);
  bg.addColorStop(0,p.hi);
  bg.addColorStop(0.55,p.base);
  bg.addColorStop(1,p.edge);
  c.fillStyle=bg;c.fillRect(0,0,W,H);

  // Subtle isometric diamond lawn pattern
  c.save();
  const tw=72,th=36;
  for(let row=-1;row<Math.ceil(H/(th/2))+2;row++){
    for(let col=-1;col<Math.ceil(W/tw)+2;col++){
      const cx=col*tw+(row%2?tw/2:0),cy=row*(th/2);
      c.beginPath();c.moveTo(cx,cy-th/2);c.lineTo(cx+tw/2,cy);c.lineTo(cx,cy+th/2);c.lineTo(cx-tw/2,cy);c.closePath();
      c.fillStyle=(row+col)%2===0?'rgba(255,255,220,0.06)':'rgba(15,35,15,0.05)';
      c.fill();
    }
  }
  c.restore();

  // Rolling sunlit grass patches
  for(let i=0;i<10;i++){
    c.fillStyle=i%2===0?'rgba(255,255,215,0.10)':'rgba(20,48,20,0.08)';
    c.beginPath();c.ellipse(60+r()*(W-120),30+r()*(H-60),60+r()*65,20+r()*22,(r()-0.5)*0.3,0,Math.PI*2);c.fill();
  }

  // Winding dirt/sandstone battle road sweeping across the arena
  const traceRoad=()=>{
    c.beginPath();
    c.moveTo(-20,H*0.54);
    c.bezierCurveTo(W*0.24,H*0.36,W*0.44,H*0.72,W*0.66,H*0.50);
    c.bezierCurveTo(W*0.80,H*0.36,W*0.92,H*0.56,W+20,H*0.48);
  };
  c.save();c.lineCap='round';
  c.strokeStyle=p.roadEdge;c.globalAlpha=0.38;c.lineWidth=66;traceRoad();c.stroke();
  c.globalAlpha=0.78;c.strokeStyle=p.road;c.lineWidth=52;traceRoad();c.stroke();
  c.globalAlpha=0.45;c.strokeStyle='#fff4d6';c.lineWidth=20;c.setLineDash([14,22]);traceRoad();c.stroke();
  c.setLineDash([]);c.restore();

  // Scattered tiny pebbles along road & meadow
  for(let i=0;i<36;i++){
    c.fillStyle=i%2===0?'rgba(255,250,235,0.42)':'rgba(48,40,30,0.22)';
    c.beginPath();c.ellipse(20+r()*(W-40),28+r()*(H-56),2+r()*2.5,1.5+r()*1.5,0,0,Math.PI*2);c.fill();
  }

  // Tactical zone overlays (backline, frontline, enemy ambush zone)
  c.save();
  // Backline (ranged/mages)
  c.fillStyle='rgba(70, 175, 255, 0.10)';
  c.fillRect(0,0,425,H);
  // Frontline (tanks/warriors)
  c.fillStyle='rgba(255, 212, 82, 0.11)';
  c.fillRect(425,0,335,H);
  // Enemy ambush edge
  const eg=c.createLinearGradient(745,0,W,0);
  eg.addColorStop(0,'rgba(220,50,60,0)');
  eg.addColorStop(1,'rgba(220,50,60,0.28)');
  c.fillStyle=eg;c.fillRect(745,0,W-745,H);

  // Clean dashed zone dividers
  c.strokeStyle='rgba(255,255,240,0.48)';c.lineWidth=2;c.setLineDash([7,7]);
  c.beginPath();c.moveTo(425,18);c.lineTo(425,H-18);c.stroke();
  c.strokeStyle='rgba(255,110,110,0.68)';
  c.beginPath();c.moveTo(760,18);c.lineTo(760,H-18);c.stroke();
  c.setLineDash([]);

  // Zone watermarks
  c.font='900 12px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
  c.textAlign='left';c.fillStyle='rgba(255,255,255,0.68)';
  c.fillText('TYŁ · MAG / ŁUCZNIK',18,24);
  c.fillStyle='rgba(255,235,148,0.82)';
  c.fillText('PRZÓD · WOJOWNIK',440,24);

  // Directional enemy ambush chevrons pointing left toward heroes
  c.textAlign='center';c.fillStyle='rgba(255,220,220,0.92)';
  c.fillText('WRÓG',832,24);
  c.strokeStyle='rgba(255,210,210,0.72)';c.lineWidth=3.5;c.lineCap='round';c.lineJoin='round';
  for(const cy of [74,116,158]){
    c.beginPath();c.moveTo(852,cy-10);c.lineTo(838,cy);c.lineTo(852,cy+10);c.stroke();
    c.beginPath();c.moveTo(832,cy-10);c.lineTo(818,cy);c.lineTo(832,cy+10);c.stroke();
  }
  c.restore();

  // Cel-shaded grass tufts across the meadow
  c.save();c.strokeStyle='rgba(24,62,22,0.52)';c.lineWidth=2;c.lineCap='round';
  for(let i=0;i<32;i++){
    const gx=24+r()*(W-190),gy=34+r()*(H-68);
    c.beginPath();
    c.moveTo(gx,gy);c.lineTo(gx-4,gy-7);
    c.moveTo(gx,gy);c.lineTo(gx+1,gy-9);
    c.moveTo(gx,gy);c.lineTo(gx+5,gy-6);
    c.stroke();
  }
  c.restore();

  // Tiny wildflowers & smooth mossy stones
  for(let i=0;i<24;i++){
    const fx=28+r()*(W-180),fy=32+r()*(H-64);
    c.fillStyle=p.flower[i%p.flower.length];
    c.beginPath();c.arc(fx,fy,2.6,0,Math.PI*2);c.fill();
  }
  for(const [rx,ry,rad] of [[155,44,12],[370,180,14],[650,42,13],[725,176,12],[870,96,17],[865,172,15]]){
    c.fillStyle='rgba(12,24,12,0.28)';c.beginPath();c.ellipse(rx+3,ry+4,rad*1.1,rad*0.55,0,0,Math.PI*2);c.fill();
    c.fillStyle=p.rock;c.strokeStyle='#16181f';c.lineWidth=1.8;
    c.beginPath();c.ellipse(rx,ry,rad,rad*0.65,0,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle=p.rockHi;c.beginPath();c.ellipse(rx-rad*0.25,ry-rad*0.18,rad*0.48,rad*0.26,-0.2,0,Math.PI*2);c.fill();
  }

  // Framing cartoon bushes & pine canopies along very top & bottom edges
  const drawBush=(bx,by,rad)=>{
    c.fillStyle='rgba(12,26,12,0.28)';c.beginPath();c.ellipse(bx+2,by+4,rad*1.2,rad*0.65,0,0,Math.PI*2);c.fill();
    c.fillStyle=p.bush;c.strokeStyle='#16181f';c.lineWidth=2;
    c.beginPath();c.arc(bx-rad*0.45,by,rad*0.65,0,Math.PI*2);c.arc(bx+rad*0.45,by,rad*0.6,0,Math.PI*2);c.arc(bx,by-rad*0.25,rad*0.78,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle=p.bushHi;c.beginPath();c.arc(bx-rad*0.18,by-rad*0.35,rad*0.42,0,Math.PI*2);c.fill();
  };
  for(const [bx,by,rad] of [[42,4,18],[245,2,15],[535,3,17],[710,4,16],[882,10,19],[55,H-2,17],[215,H-3,19],[480,H-2,16],[680,H-3,18],[885,H-6,17]]){
    drawBush(bx,by,rad);
  }
}
function renderParty(){
  if(!s.team.includes(formationHero))formationHero=s.team[0];
  const next=SpCore.slotRules[s.slots-3];
  $('view').innerHTML='<div class="party-head"><div><h2>Drużyna · '+s.team.length+' / '+s.slots+'</h2></div>'+
    '<div class="party-slot-bar">'+(next?'<span>Kolejne miejsce: lok. '+next.stage+' · '+fmt(next.cost)+' ◈</span><button class="primary" data-act="slot-buy" '+(s.unlocked+1<next.stage||s.gold<next.cost?'disabled':'')+'>Kup miejsce</button>':'<span class="muted">Wszystkie miejsca odblokowane</span>')+'</div></div>'+
    '<div class="formation-box">'+
      '<div class="formation-meta"><div><b>Ustawienie startowe na polu</b><small>Przeciągnij bohatera na wybrane miejsce (albo kliknij). Pozycja działa od początku/końca etapu.</small></div>'+
      '<div class="formation-legend"><span>🏹 Tył: dystans</span><span>🛡 Przód: tanki</span><span class="enemy-dir">⚔ Wróg z prawej →</span></div></div>'+
      '<div class="formation-field" id="formation-field"><canvas id="formation-bg" class="formation-bg" width="900" height="220" aria-hidden="true"></canvas>'+s.team.map(id=>{
        const p=s.formation?.[id]||SpField.heroHomeFor(s.team,id);
        const rar=SpCore.heroAuraRarity?SpCore.heroAuraRarity(s,id):(SP.heroes[id]?.rarity||0);
        const rCol=(SP.rarities[rar]||SP.rarities[0]).color;
        const left=Math.max(4,Math.min(92,(p.x-30)/420*100));
        const top=Math.max(8,Math.min(90,(p.y-268)/86*100));
        return '<button type="button" class="form-pin '+(id===formationHero?'selected':'')+'" data-act="pick-form" data-id="'+id+'" data-tier="'+rar+'" style="left:'+left+'%;top:'+top+'%;--rarity:'+rCol+'" title="'+SP.heroes[id].name+'">'+portraitHtml(id)+'<span>'+SP.heroes[id].name+'</span></button>';
      }).join('')+'</div>'+
    '</div>'+
    '<div class="party-grid">'+SP.heroes.map((h,id)=>{
      const owned=s.roster.includes(id),inTeam=s.team.includes(id),level=s.levels[id],cost=SpCore.upgradeCost(s,id);
      const rar=SpCore.heroAuraRarity?SpCore.heroAuraRarity(s,id):(h.rarity||0);
      const rObj=SP.rarities[rar]||SP.rarities[0];
      return '<article class="party-card '+(inTeam?'in-team':'')+' '+(!owned?'locked':'')+'" data-tier="'+rar+'" style="--rarity:'+rObj.color+'">'+
        '<div class="party-card-top">'+portraitHtml(id)+'<div class="party-meta"><b>'+h.name+'<span>Lv.'+level+'</span></b><div class="party-tags"><em class="party-rarity">'+rObj.label+'</em>'+(inTeam?'<i class="party-in-badge">Na polu</i>':'')+'</div><small>'+h.sub+'</small>'+
        (owned?'<small style="color:#ffd870">Awans tylko za złoto</small>':'<small>Zablokowany</small>')+'</div></div>'+
        '<div class="party-skills">'+SpWorld.skills(id).map((a,j)=>
          '<div class="party-skill '+(level<a.level?'locked':'')+'" title="'+esc(a.name+' · Lv.'+a.level+' · '+(a.targets>1?'AoE':'1 cel')+' · '+a.mana+' many · CD '+a.cooldown+' s')+'">'+
          SpArt.skillIcon(a.fx,h.color)+'<small>'+a.level+'</small></div>'
        ).join('')+'</div>'+
        '<div class="party-actions">'+(owned?
          (inTeam?'<button data-act="remove" data-id="'+id+'" '+(s.team.length<=1?'disabled':'')+'>Zdejmij</button>':
            '<button data-act="add" data-id="'+id+'" '+(s.team.length>=s.slots?'disabled':'')+'>Wystaw</button>')+
          '<button class="primary" data-act="level" data-id="'+id+'" '+(s.gold<cost?'disabled':'')+'>Awans '+cost+'◈</button>':
          '<button class="full primary" data-act="go-barracks" data-id="'+id+'">Koszary ↗ (🗝 1)</button>')+'</div></article>';
    }).join('')+'</div>';paintPortraits($('view'));paintFormationMap($('formation-bg'));
}
function renderSummons(){
  $('view').innerHTML=intro('Przywołańce','Odblokuj duchy i umieść je na polu walki. W czasie starcia automatycznie leczą rannych.')+
    '<div class="stack">'+SP.summons.map((h,i)=>{
      const owned=s.ownedSummons.includes(i),placed=s.placed.includes(i);
      return '<div class="roster-row"><div class="row-person"><span style="color:'+h.color+';font-size:30px">✧</span><div><b>'+h.name+'</b><small>Lokacja '+h.stage+' · Leczenie '+h.heal+' co 1 s</small></div></div>'+
        (owned?'<button data-act="place" data-id="'+i+'" '+(!placed&&s.placed.length>=s.summonSlots?'disabled':'')+'>'+(placed?'Usuń z pola':'Umieść')+'</button>':
        '<button data-act="summon-buy" data-id="'+i+'" '+(s.unlocked+1<h.stage||s.gold<h.cost?'disabled':'')+'>Kup · '+h.cost+' ◈</button>')+'</div>';
    }).join('')+'</div><div class="section-line"><h3>Miejsca na polu</h3><span class="badge">'+s.placed.length+' / '+s.summonSlots+'</span></div>'+
    '<p class="muted">Miejsca odblokowują się wraz z lokacjami 2, 4 i 6.</p>';
}
function chestSvg(tier,open=false){
  const p=tier==='gold'?{body:'#e09a28',hi:'#ffe16e',band:'#fff0a6',lock:'#ff5e4d'}:
    tier==='steel'?{body:'#4e7396',hi:'#82bce8',band:'#ffd15c',lock:'#6ce8ff'}:
    {body:'#8c5832',hi:'#ba7c48',band:'#d9b25c',lock:'#ffe070'};
  const lid=open?
    '<g transform="rotate(-38 14 26)"><rect x="10" y="12" width="44" height="16" rx="5" fill="'+p.hi+'" stroke="#16181f" stroke-width="3"/><rect x="10" y="22" width="44" height="5" fill="'+p.band+'" stroke="#16181f" stroke-width="2"/></g>':
    '<rect x="10" y="14" width="44" height="18" rx="6" fill="'+p.hi+'" stroke="#16181f" stroke-width="3"/><path d="M16 20 48 20" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>';
  return '<svg viewBox="0 0 64 64" aria-hidden="true">'+
    lid+
    '<rect x="10" y="28" width="44" height="26" rx="5" fill="'+p.body+'" stroke="#16181f" stroke-width="3"/>'+
    '<rect x="18" y="28" width="6" height="26" fill="'+p.band+'" stroke="#16181f" stroke-width="2"/>'+
    '<rect x="40" y="28" width="6" height="26" fill="'+p.band+'" stroke="#16181f" stroke-width="2"/>'+
    '<rect x="10" y="28" width="44" height="5" fill="'+p.band+'" stroke="#16181f" stroke-width="2"/>'+
    '<rect x="27" y="30" width="10" height="12" rx="2.5" fill="'+p.lock+'" stroke="#16181f" stroke-width="2.4"/>'+
    '<circle cx="32" cy="36" r="2" fill="#16181f"/>'+
  '</svg>';
}
function renderCraft(){
  const maxReg=SpWorld.regionOf(s.unlocked);
  if(chestRegion>maxReg)chestRegion=maxReg;
  const [rName]=SpWorld.regions[chestRegion];
  let revealHtml='';
  if(chestReveal){
    if(chestReveal.phase==='opening'){
      revealHtml='<div class="chest-reveal opening" data-tier="'+chestReveal.chest.tier+'">'+
        '<div class="chest-anim-wrap">'+chestSvg(chestReveal.chest.tier,false)+'</div>'+
        '<p class="chest-anim-label">Otwieranie skrzynki…</p></div>';
    }else if(chestReveal.item){
      const it=chestReveal.item,r=SP.rarities[it.rarity];
      const sparks=it.rarity>=2?Array.from({length:it.rarity>=4?14:it.rarity>=3?10:6},(_,i)=>'<em style="--a:'+(i*360/(it.rarity>=4?14:it.rarity>=3?10:6))+'deg"></em>').join(''):'';
      revealHtml='<div class="chest-reveal revealed r-'+it.rarity+'" style="--rarity:'+r.color+'">'+
        '<div class="cr-rays"></div><div class="cr-ring"></div><div class="cr-sparks">'+sparks+'</div>'+
        '<div class="cr-content">'+
          '<div class="cr-badge">'+r.label+'</div>'+
          '<div class="cr-icon">'+SpArt.itemIcon(it)+'</div>'+
          '<h3>'+itemName(it)+'</h3>'+
          '<div class="cr-stats">'+Object.entries(it.stats).map(([k,v])=>'<span>'+SP.statLabels[k]+' +'+v+'</span>').join('')+'</div>'+
          '<small>Moc przedmiotu: <b>'+itemPower(it)+'</b></small>'+
          '<div class="controls"><button class="primary" data-act="chest-close">OK</button>'+
          ((s.keys||0)>=chestReveal.chest.cost?'<button data-act="open-chest" data-id="'+chestReveal.chest.id+'">Otwórz kolejną</button>':'')+'</div>'+
        '</div></div>';
    }
  }
  $('view').innerHTML=
    '<div class="chest-head"><div><h2>Skrzynki regionów</h2><p class="view-intro">Klucze rzadko wypadają z przeciwników (boss zawsze daje 1 klucz). Wyższy region = lepszy ekwipunek.</p></div>'+
      '<div class="chest-keys"><span>🗝</span><b>'+fmt(s.keys||0)+'</b><small>kluczy</small></div></div>'+
    '<div class="chest-region-bar">'+
      '<button data-act="chest-region" data-id="'+Math.max(0,chestRegion-1)+'" '+(chestRegion<=0?'disabled':'')+'>◀</button>'+
      '<select id="chest-region-select">'+Array.from({length:maxReg+1},(_,i)=>'<option value="'+i+'" '+(i===chestRegion?'selected':'')+'>'+(i+1)+'. '+esc(SpWorld.regions[i][0])+'</option>').join('')+'</select>'+
      '<button data-act="chest-region" data-id="'+Math.min(maxReg,chestRegion+1)+'" '+(chestRegion>=maxReg?'disabled':'')+'>▶</button>'+
      '<span class="badge">Region '+(chestRegion+1)+' · '+esc(rName)+'</span>'+
    '</div>'+
    '<div class="chest-grid">'+SpCore.chestDefs.map(c=>{
      const can=(s.keys||0)>=c.cost;
      const minLabel=SP.rarities[Math.min(4,c.minRarity+(chestRegion>=10?1:0))].label;
      return '<article class="chest-card tier-'+c.tier+'">'+
        '<div class="chest-art">'+chestSvg(c.tier,false)+'</div>'+
        '<h3>'+c.name+'</h3>'+
        '<small>Gwarantuje: <b>'+minLabel+'+</b> · Poziom '+(chestRegion*20+c.offset)+'</small>'+
        '<button class="primary" data-act="open-chest" data-id="'+c.id+'" '+(!can?'disabled':'')+'>Otwórz · 🗝 '+c.cost+'</button></article>';
    }).join('')+'</div>'+revealHtml;
}
let wmapState={scale:0.9,x:0,y:0,inited:false,drag:null};
function applyWorldMapTransform(){
  const inner=$('wmap-inner'),vp=$('wmap-viewport');if(!inner)return;
  if(vp&&typeof SpWorldMap!=='undefined'){
    const vw=vp.clientWidth||880,vh=vp.clientHeight||480;
    const minScale=Math.max(vw/SpWorldMap.W,vh/SpWorldMap.H);
    if(wmapState.scale<minScale)wmapState.scale=minScale;
    const mapW=SpWorldMap.W*wmapState.scale,mapH=SpWorldMap.H*wmapState.scale;
    wmapState.x=Math.min(0,Math.max(vw-mapW,wmapState.x));
    wmapState.y=Math.min(0,Math.max(vh-mapH,wmapState.y));
  }
  inner.style.transform='translate('+wmapState.x+'px,'+wmapState.y+'px) scale('+wmapState.scale+')';
}
function focusWorldMapZone(zoneIdx,scale=0.95){
  const vp=$('wmap-viewport');if(!vp||typeof SpWorldMap==='undefined')return;
  const z=SpWorldMap.ZONES[Math.max(0,Math.min(SpWorldMap.ZONES.length-1,zoneIdx))];
  const vw=vp.clientWidth||880,vh=vp.clientHeight||480;
  wmapState.scale=Math.max(0.35,Math.min(1.8,scale));
  wmapState.x=Math.round(vw/2-(z.x+z.w/2)*wmapState.scale);
  wmapState.y=Math.round(vh/2-(z.y+z.h/2)*wmapState.scale);
  applyWorldMapTransform();
}
function fitWorldMap(){
  const vp=$('wmap-viewport');if(!vp||typeof SpWorldMap==='undefined')return;
  const vw=vp.clientWidth||880,vh=vp.clientHeight||480;
  wmapState.scale=Math.max(0.18,Math.min(vw/SpWorldMap.W,vh/SpWorldMap.H)*0.98);
  wmapState.x=Math.round((vw-SpWorldMap.W*wmapState.scale)/2);
  wmapState.y=Math.round((vh-SpWorldMap.H*wmapState.scale)/2);
  applyWorldMapTransform();
}
function bindWorldMapEvents(){
  const vp=$('wmap-viewport');if(!vp||vp.dataset.bound)return;vp.dataset.bound='1';
  vp.addEventListener('wheel',e=>{
    e.preventDefault();
    const rect=vp.getBoundingClientRect();
    const mx=e.clientX-rect.left,my=e.clientY-rect.top;
    const old=wmapState.scale,next=Math.max(0.18,Math.min(1.85,old*(e.deltaY<0?1.16:0.86)));
    const wx=(mx-wmapState.x)/old,wy=(my-wmapState.y)/old;
    wmapState.scale=next;wmapState.x=mx-wx*next;wmapState.y=my-wy*next;
    applyWorldMapTransform();
  },{passive:false});
  vp.addEventListener('pointerdown',e=>{
    if(e.target.closest('button'))return;
    wmapState.drag={sx:e.clientX,sy:e.clientY,ox:wmapState.x,oy:wmapState.y};
    vp.classList.add('dragging');
    vp.setPointerCapture?.(e.pointerId);
  });
  vp.addEventListener('pointermove',e=>{
    if(!wmapState.drag)return;
    wmapState.x=wmapState.drag.ox+(e.clientX-wmapState.drag.sx);
    wmapState.y=wmapState.drag.oy+(e.clientY-wmapState.drag.sy);
    applyWorldMapTransform();
  });
  const end=()=>{wmapState.drag=null;vp.classList.remove('dragging');};
  vp.addEventListener('pointerup',end);
  vp.addEventListener('pointercancel',end);
  // 2-finger pinch-zoom on mobile for the World Map
  let pinchDist=0;
  vp.addEventListener('touchstart',e=>{
    if(e.touches.length===2){
      wmapState.drag=null;
      const [a,b]=e.touches;
      pinchDist=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    }
  },{passive:true});
  vp.addEventListener('touchmove',e=>{
    if(e.touches.length===2){
      e.preventDefault();
      const [a,b]=e.touches;
      const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      if(pinchDist>0&&d>0){
        const rect=vp.getBoundingClientRect();
        const mx=(a.clientX+b.clientX)/2-rect.left;
        const my=(a.clientY+b.clientY)/2-rect.top;
        const old=wmapState.scale,next=Math.max(0.18,Math.min(1.85,old*(d/pinchDist)));
        const wx=(mx-wmapState.x)/old,wy=(my-wmapState.y)/old;
        wmapState.scale=next;wmapState.x=mx-wx*next;wmapState.y=my-wy*next;
        applyWorldMapTransform();
      }
      pinchDist=d;
    }
  },{passive:false});
  vp.addEventListener('touchend',e=>{if(e.touches.length<2)pinchDist=0;},{passive:true});
}
function renderMap(){
  const unlockedRegion=Math.min(9,SpWorld.regionOf(s.unlocked));
  const curZone=Math.min(9,SpWorld.regionOf(s.stage));
  let pinsHtml='';
  if(typeof SpWorldMap!=='undefined'){
    for(let zi=0;zi<SpWorldMap.ZONES.length;zi++){
      const pts=SpWorldMap.getZonePoints(zi);
      for(let sub=0;sub<20;sub++){
        const [px,py]=pts[sub];
        const stageId=zi*20+sub,loc=SpWorld.loc(stageId),open=stageId<=s.unlocked,done=s.cleared.includes(stageId),cur=stageId===s.stage;
        const cls='wmap-pin'+(cur?' current':done?' done':open?' open':' locked')+(sub===19?' boss':'');
        pinsHtml+='<button class="'+cls+'" style="left:'+px+'px;top:'+py+'px" data-act="travel" data-id="'+stageId+'" '+(!open?'disabled':'')+' title="'+esc((zi+1)+'.'+(sub+1)+' · '+loc.name+(done?' · Ukończona':open?' · Kliknij, aby przejść':' · Zablokowana'))+'">'+(sub===19?'♛':(sub+1))+'</button>';
      }
    }
  }
  $('view').innerHTML=
    '<div class="rmap-head">'+
      '<h2>Mapa świata</h2>'+
      '<div class="wmap-tools">'+
        '<button data-act="wmap-zoom" data-id="in" title="Przybliż">＋</button>'+
        '<button data-act="wmap-zoom" data-id="out" title="Oddal">−</button>'+
        '<button data-act="wmap-fit">Cała mapa</button>'+
        '<button class="primary" data-act="wmap-focus" data-id="'+curZone+'">Moja kraina</button>'+
      '</div>'+
    '</div>'+
    '<div class="wmap-chips">'+(typeof SpWorldMap!=='undefined'?SpWorldMap.ZONES.map((z,i)=>'<button class="'+(i===curZone?'active':'')+(i>unlockedRegion?' locked':'')+'" data-act="wmap-focus" data-id="'+i+'">'+(i+1)+'. '+esc(z.label)+'</button>').join(''):'')+'</div>'+
    '<div class="wmap-viewport" id="wmap-viewport">'+
      '<div class="wmap-inner" id="wmap-inner" style="width:'+(typeof SpWorldMap!=='undefined'?SpWorldMap.W:2600)+'px;height:'+(typeof SpWorldMap!=='undefined'?SpWorldMap.H:1500)+'px">'+
        '<canvas id="worldmap-canvas"></canvas>'+pinsHtml+
      '</div>'+
    '</div>'+
    '<div class="rmap-foot"><span>Scroll = zoom · Przeciągaj myszą = przesuwaj · Kliknij numer 1–20, aby przejść</span><small>Zielone = ukończone · Złote = aktualna · ♛ = boss</small></div>';
  const cv=$('worldmap-canvas');
  if(cv&&typeof SpWorldMap!=='undefined'){
    cv.width=SpWorldMap.W;cv.height=SpWorldMap.H;
    cv.getContext('2d').drawImage(SpWorldMap.getMapCanvas(),0,0);
    if(SpWorldMap.onReady)SpWorldMap.onReady(()=>{
      const c2=$('worldmap-canvas');
      if(c2&&current==='Mapa')c2.getContext('2d').drawImage(SpWorldMap.getMapCanvas(),0,0);
    });
  }
  bindWorldMapEvents();
  if(!wmapState.inited){wmapState.inited=true;requestAnimationFrame(()=>focusWorldMapZone(curZone,0.92));}
  else applyWorldMapTransform();
}
function renderQuests(){
  $('view').innerHTML=intro('Misje nieskończone','Realizuj cele podczas wyprawy. Po odebraniu nagrody cel rośnie i pojawia się kolejny.')+
    '<div class="quest-grid">'+SpWorld.quests.map(q=>{
      const tier=s.claims[q.key],goal=SpWorld.goal(q,tier),total=s.progress[q.key],ready=total>=goal;
      return '<article class="quest-card"><span class="quest-icon">'+q.icon+'</span><h3>'+q.name+'</h3><small>Poziom misji '+(tier+1)+'</small>'+
        '<div class="hp-track"><i style="width:'+Math.min(100,total/goal*100)+'%"></i></div><b>'+fmt(Math.min(total,goal))+' / '+fmt(goal)+'</b>'+
        '<button class="primary" data-act="claim" data-id="'+q.key+'" '+(!ready?'disabled':'')+'>Odbierz nagrodę</button></article>';
    }).join('')+'</div>';
}
const AVATAR_EMBLEMS=[
  {id:'emblem:crown',label:'Korona',bg1:'#6e4914',bg2:'#261706',accent:'#ffe059'},
  {id:'emblem:dragon',label:'Smok',bg1:'#6e1a24',bg2:'#26080d',accent:'#ff6b57'},
  {id:'emblem:wolf',label:'Wilk',bg1:'#1d3e66',bg2:'#0b192e',accent:'#75d6ff'},
  {id:'emblem:star',label:'Gwiazda',bg1:'#4c236e',bg2:'#180a26',accent:'#df85ff'}
];
const avatarChoices=()=>[...SP.heroes.map((h,i)=>({id:'hero:'+i,label:h.name})),...AVATAR_EMBLEMS];
function paintAvatar(canvas,avatarId){
  if(!canvas)return;
  if(typeof avatarId==='string'&&avatarId.startsWith('emblem:')){
    const em=AVATAR_EMBLEMS.find(e=>e.id===avatarId)||AVATAR_EMBLEMS[0];
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);
    const bg=c.createRadialGradient(w*0.5,h*0.42,w*0.08,w*0.5,h*0.5,w*0.7);
    bg.addColorStop(0,em.bg1);bg.addColorStop(1,em.bg2);
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.save();c.translate(w*0.5,h*0.52);c.scale(w/80,h/80);
    c.strokeStyle='#16181f';c.lineWidth=4;c.lineJoin='round';c.lineCap='round';
    if(avatarId==='emblem:crown'){
      c.fillStyle='#ffd84d';
      c.beginPath();c.moveTo(-22,12);c.lineTo(-24,-10);c.lineTo(-10,-1);c.lineTo(0,-18);c.lineTo(10,-1);c.lineTo(24,-10);c.lineTo(22,12);c.closePath();
      c.fill();c.stroke();
      c.fillStyle='#ff5464';c.beginPath();c.arc(0,4,4.2,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle='#68e8ff';c.beginPath();c.arc(-13,5,2.8,0,Math.PI*2);c.arc(13,5,2.8,0,Math.PI*2);c.fill();
      c.fillStyle='#fff4b8';c.fillRect(-18,12,36,5);c.strokeRect(-18,12,36,5);
    }else if(avatarId==='emblem:dragon'){
      c.fillStyle='#ff5f4c';
      c.beginPath();c.moveTo(-20,-16);c.lineTo(-8,-6);c.lineTo(0,-18);c.lineTo(8,-6);c.lineTo(20,-16);c.lineTo(16,8);c.lineTo(0,22);c.lineTo(-16,8);c.closePath();
      c.fill();c.stroke();
      c.fillStyle='#ffe866';
      c.beginPath();c.moveTo(-11,0);c.lineTo(-3,3);c.lineTo(-9,8);c.closePath();c.fill();
      c.beginPath();c.moveTo(11,0);c.lineTo(3,3);c.lineTo(9,8);c.closePath();c.fill();
    }else if(avatarId==='emblem:wolf'){
      c.fillStyle='#9ad6f7';
      c.beginPath();c.moveTo(-18,-20);c.lineTo(-6,-6);c.lineTo(6,-6);c.lineTo(18,-20);c.lineTo(20,6);c.lineTo(0,22);c.lineTo(-20,6);c.closePath();
      c.fill();c.stroke();
      c.fillStyle='#16181f';c.beginPath();c.arc(-7,2,3,0,Math.PI*2);c.arc(7,2,3,0,Math.PI*2);c.fill();
      c.fillStyle='#3b526b';c.beginPath();c.moveTo(-5,12);c.lineTo(5,12);c.lineTo(0,17);c.closePath();c.fill();
    }else{
      c.fillStyle='#e48cff';
      c.beginPath();
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4-Math.PI/2,rr=i%2===0?24:9;
        if(i===0)c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr-2);
        else c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr-2);
      }
      c.closePath();c.fill();c.stroke();
      c.fillStyle='#fff6ff';c.beginPath();c.arc(0,-2,5.5,0,Math.PI*2);c.fill();
    }
    c.restore();
    return;
  }
  const hid=typeof avatarId==='string'&&avatarId.startsWith('hero:')?Number(avatarId.slice(5)):Number(avatarId);
  paintHeroPortrait(canvas,SP.heroes[hid]||SP.heroes[0]);
}
function paintAvatars(root){
  if(!root)return;
  root.querySelectorAll('canvas[data-avatar]').forEach(cv=>paintAvatar(cv,cv.dataset.avatar));
}
let resetPending=false;
function renderSettings(){
  const cp=SpCore.powerParts(s);
  const curAv=s.avatar||('hero:'+(s.team[0]??0));
  $('view').innerHTML=intro('Ustawienia','Ustawienia profilu i narzędzia deweloperskie.')+
    '<div class="info-box"><h3>Profil gracza</h3>'+
    '<div class="profile-edit"><label for="name-input">Nazwa gracza</label><div class="profile-edit-row"><input id="name-input" maxlength="24" value="'+esc(s.name)+'"><button class="primary" data-act="rename">Zapisz nazwę</button></div></div>'+
    '<div class="avatar-picker"><label>Awatar profilu</label><div class="avatar-picker-grid">'+avatarChoices().map(av=>
      '<button type="button" class="avatar-opt '+(curAv===av.id?'active':'')+'" data-act="pick-avatar" data-id="'+av.id+'" title="'+esc(av.label)+'"><canvas width="80" height="80" data-avatar="'+av.id+'"></canvas><small>'+esc(av.label)+'</small></button>'
    ).join('')+'</div></div>'+
    '<div class="stat-line"><span>Poziom konta</span><b>'+SpCore.accountLevel(s)+'</b></div>'+
    '<div class="stat-line"><span>CP · Ekwipunek</span><b>'+fmt(cp.equipment)+'</b></div>'+
    '<div class="stat-line"><span>CP · Bohaterowie na polu</span><b>'+fmt(cp.heroes)+'</b></div>'+
    '<div class="stat-line"><span>CP · Przywołańce na polu</span><b>'+fmt(cp.summons)+'</b></div>'+
    '<div class="stat-line"><span>Łączna moc bojowa</span><b>'+fmt(SpCore.power(s))+'</b></div></div>'+
    '<div class="craft-box craft-cost"><h3>Narzędzia deweloperskie</h3>'+
    '<p class="view-intro">Reset usuwa postęp, bohaterów, przedmioty i materiały z tego zapisu.</p>'+
    (resetPending?'<p>Potwierdź rozpoczęcie od zera.</p><div class="controls"><button class="danger" data-act="reset-confirm">Tak, zresetuj konto</button><button data-act="reset-cancel">Anuluj</button></div>':
      '<button class="danger" data-act="reset-request">Resetuj konto</button>')+'</div>';
  paintAvatars($('view'));
}
function resetAccount(){
  const {id,name}=s;s=SpCore.migrate(newGame());s.id=id;s.name=name;SpCore.startWave(s);
  effects=[];logs=[];overlayKey='';mapRegion=0;selectedItem=null;selectedSlot='weapon';
  craftSlot='weapon';craftTier=1;resetPending=false;rankData=null;
  updateSummonSlots();save();hud();overlay();go('Wyprawa');log('Konto zresetowane. Nowa wyprawa.');syncRank();
}
let rankDisabled=false;
async function syncRank(force=false){
  if(location.protocol==='file:')return;
  if(typeof SpCloud!=='undefined'){
    if(rankLoading){rankQueued=true;return;}
    rankLoading=true;
    try{
      await SpCloud.syncPlayer(s,force);
      const rows=await SpCloud.fetchLeaderboard();
      if(rows&&rows.length){
        rankData=rows.map(r=>({id:r.isMe?s.id:r.id,name:r.name,power:r.power,stage:(r.stage||0)+1,townHall:r.townHall,rating:r.arenaRating,avatar:r.isMe?(s.avatar||('hero:'+(s.team[0]??0))):(r.avatar||('hero:'+(r.team?.[0]??0)))}));
        if(current==='Ranking')renderRank();
      }
    }catch(e){}finally{rankLoading=false;if(rankQueued){rankQueued=false;syncRank();}}
    return;
  }
  if(rankDisabled)return;
  if(rankLoading){rankQueued=true;return;}
  rankLoading=true;
  try{
    const res=await fetch('/api/rank',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:s.id,name:s.name,power:SpCore.power(s),stage:s.unlocked+1})});
    if(res.status===501||res.status===405){rankDisabled=true;return;}
    if(res.ok){rankData=await res.json();if(current==='Ranking')renderRank();}
  }catch(e){}finally{rankLoading=false;if(rankQueued){rankQueued=false;syncRank();}}
}
function trophySvg(place){
  const pal=place===0?{main:'#ffd84d',dark:'#c78412',hi:'#fff8bd',gem:'#ff574a'}:
    place===1?{main:'#dce5f0',dark:'#8b98a8',hi:'#ffffff',gem:'#73c8ff'}:
    {main:'#e09b5c',dark:'#945424',hi:'#ffdcb5',gem:'#ffcf75'};
  return '<svg viewBox="0 0 64 64" aria-hidden="true">'+
    '<path d="M18 14C8 14 7 29 19 31M46 14C56 14 57 29 45 31" fill="none" stroke="#16181f" stroke-width="7" stroke-linecap="round"/>'+
    '<path d="M18 14C8 14 7 29 19 31M46 14C56 14 57 29 45 31" fill="none" stroke="'+pal.main+'" stroke-width="3.2" stroke-linecap="round"/>'+
    '<path d="M17 10H47V26C47 36 40 42 32 42C24 42 17 36 17 26Z" fill="'+pal.main+'" stroke="#16181f" stroke-width="3.2" stroke-linejoin="round"/>'+
    '<path d="M32 10H47V26C47 36 40 42 32 42Z" fill="'+pal.dark+'" opacity=".35"/>'+
    '<path d="M23 14V26" stroke="'+pal.hi+'" stroke-width="4" stroke-linecap="round" opacity=".8"/>'+
    '<rect x="27" y="42" width="10" height="8" fill="'+pal.dark+'" stroke="#16181f" stroke-width="3"/>'+
    '<rect x="19" y="49" width="26" height="8" rx="3" fill="'+pal.main+'" stroke="#16181f" stroke-width="3"/>'+
    '<circle cx="32" cy="24" r="4.5" fill="'+pal.gem+'" stroke="#16181f" stroke-width="2"/>'+
  '</svg>';
}
function renderRank(){
  const myAv=s.avatar||('hero:'+(s.team[0]??0));
  const list=rankData||[{id:s.id,name:s.name,power:SpCore.power(s),stage:s.unlocked+1,avatar:myAv}];
  $('view').innerHTML=
    '<div class="rank-head"><div><h2>Ranking mocy</h2><p class="view-intro">Gracze sortowani według łącznej mocy bojowej drużyny i ekwipunku.</p></div>'+
      '<button class="primary" data-act="refresh-rank">↻ Odśwież</button></div>'+
    '<div class="rank-list">'+list.map((r,i)=>{
      const isMe=r.id===s.id;
      const tier=i===0?'first':i===1?'second':i===2?'third':'';
      const badge=i<3?'<span class="rank-trophy">'+trophySvg(i)+'</span>':'<span class="rank-num">#'+(i+1)+'</span>';
      const av=isMe?myAv:(r.avatar||('hero:'+(i%SP.heroes.length)));
      return '<div class="rank-card '+tier+(isMe?' me':'')+'">'+
        badge+
        '<span class="rank-avatar"><canvas width="80" height="80" data-avatar="'+esc(av)+'"></canvas></span>'+
        '<div class="rank-info"><b>'+esc(r.name)+(isMe?' <em class="rank-me">Ty</em>':'')+(i===0?' <em class="rank-crown">MISTRZ</em>':'')+'</b><small>Lokacja '+r.stage+' · Miejsce #'+(i+1)+'</small></div>'+
        '<div class="rank-power">✦ '+fmt(r.power)+'</div></div>';
    }).join('')+'</div>'+
    (location.protocol==='file:'?'<p class="view-intro">Ranking wielu graczy działa po uruchomieniu server.js.</p>':'');
  paintAvatars($('view'));
}
function fmtDur(ms){
  const sec=Math.max(0,Math.ceil(ms/1000));
  const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),sc=sec%60;
  if(h>0)return h+'h '+String(m).padStart(2,'0')+'m';
  return m+'m '+String(sc).padStart(2,'0')+'s';
}
function updateTechTimers(){
  document.querySelectorAll('[data-tech-timer]').forEach(el=>{
    if(!s.techResearch){el.textContent='Ukończono!';return;}
    el.textContent=fmtDur(s.techResearch.endsAt-Date.now());
  });
}
function renderVillageBar(){
  const bar=$('village-bar');if(!bar)return;
  bar.innerHTML=
    '<div class="vb-title">⌂ Wioska · <b>Lv.'+(s.townHall||1)+'</b></div>'+
    '<div class="vb-res"><span>◈ '+fmt(s.gold)+'</span><span>⛏ '+fmt(s.ore||0)+'</span><span>🗝 '+(s.heroKeys||0)+' boh.</span></div>'+
    '<button class="vb-back" data-act="go-expedition">← Wyprawa</button>';
}
function buildingNameOf(key){
  if(key==='ratusz')return 'Ratusz';
  if(key==='tech')return 'Ośrodek';
  if(key==='koszary')return 'Koszary';
  return SpCore.buildingDefs.find(b=>b.key===key)?.name||key;
}
function renderWorkersSection(key){
  if(typeof SpCore.isBuildingBuilt!=='function'||!SpCore.isBuildingBuilt(s,key))return '';
  const here=SpCore.workersAt(s,key);
  const others=(s.roster||[]).filter(id=>!here.includes(id));
  const bonusPct=here.length*25;
  return '<div class="vd-workers">'+
    '<div class="vd-workers-head"><b>👷 Pracownicy budynku ('+here.length+')</b>'+(bonusPct?'<small>+'+bonusPct+'% wydajności</small>':'<small>Przydziel bohatera</small>')+'</div>'+
    (here.length?'<div class="vd-worker-list">'+here.map(hid=>'<span class="vd-worker-chip">'+portraitHtml(hid)+'<b>'+esc(SP.heroes[hid]?.name||('Bohater '+hid))+'</b></span>').join('')+'</div>':'<p class="vd-empty-w">Brak przydzielonych bohaterów.</p>')+
    (others.length?'<div class="vd-assign-row">'+others.map(hid=>'<button type="button" class="vd-assign-btn" data-act="assign-worker" data-id="'+hid+':'+key+'">+ '+esc(SP.heroes[hid]?.name||('#'+hid))+' <small>('+esc(buildingNameOf(s.villageWorkers?.[hid]||'ratusz'))+')</small></button>').join('')+'</div>':'')+
  '</div>';
}
let selectedTech='atk',techTreeScrolled=false;
function renderVillageDrawer(){
  const host=$('village-drawer');if(!host)return;
  if(current!=='Wioska'||!villagePlot){host.hidden=true;host.classList.remove('is-tech');techTreeScrolled=false;return;}
  host.hidden=false;
  const prevScroll=$('tech-tree-scroll')?.scrollTop;
  host.classList.toggle('is-tech',villagePlot==='tech');
  if(villagePlot!=='tech')techTreeScrolled=false;
  let body='';
  if(villagePlot==='ratusz'){
    const thCost=SpCore.townHallCost(s);
    const canTh=s.gold>=thCost.gold&&(s.ore||0)>=thCost.ore;
    body='<div class="vd-head"><h3>🏰 Ratusz · Poziom '+(s.townHall||1)+'</h3><button class="vd-close" data-act="close-village-drawer">✕</button></div>'+
      '<p class="vd-desc">Poziom ratusza to poziom Twojej wioski i konta. Wyższy ratusz odblokowuje wyższe poziomy budynków i technologii.</p>'+
      '<div class="vd-stats"><span>Złoto: <b>'+fmt(s.gold)+' / '+fmt(thCost.gold)+' ◈</b></span><span>Ruda: <b>'+fmt(s.ore||0)+' / '+fmt(thCost.ore)+' ⛏</b></span></div>'+
      '<button class="primary" data-act="upgrade-th" '+(!canTh?'disabled':'')+'>Rozbuduj Ratusz → Lv.'+((s.townHall||1)+1)+'</button>';
  }else if(villagePlot==='tech'){
    if(!SpCore.techDefs.some(t=>t.key===selectedTech))selectedTech=SpCore.techDefs[0].key;
    const maxLv=(s.townHall||1)*2;
    const lines=SpCore.techDefs.flatMap(t=>(t.req||[]).map(rk=>{
      const p=SpCore.techDefs.find(x=>x.key===rk);if(!p)return '';
      const x1=p.x*5,y1=p.y,x2=t.x*5,y2=t.y,mid=(y1+y2)/2;
      const lit=(s.tech?.[rk]||0)>=1;
      return '<path d="M '+x1+' '+y1+' C '+x1+' '+mid+', '+x2+' '+mid+', '+x2+' '+y2+'" class="tech-link '+(lit?'lit':'')+'"/>';
    })).join('');
    const nodes=SpCore.techDefs.map(t=>{
      const lv=s.tech?.[t.key]||0;
      const unlocked=SpCore.techUnlocked?SpCore.techUnlocked(s,t.key):true;
      const researching=s.techResearch&&s.techResearch.key===t.key;
      const cls=['tech-node',t.key===selectedTech?'selected':'',!unlocked?'locked':'',lv>=maxLv?'done':'',researching?'researching':''].filter(Boolean).join(' ');
      return '<button type="button" class="'+cls+'" data-act="select-tech" data-id="'+t.key+'" style="left:'+t.x+'%;top:'+t.y+'px" title="'+esc(t.name)+'">'+
        '<span class="tn-ico">'+t.icon+'</span>'+
        '<small class="tn-lv">'+(unlocked?lv+'/'+maxLv:'🔒')+'</small>'+
      '</button>';
    }).join('');
    const sel=SpCore.techDefs.find(t=>t.key===selectedTech)||SpCore.techDefs[0];
    const selLv=s.tech?.[sel.key]||0,selCost=SpCore.techCost(s,sel.key);
    const selUnlocked=SpCore.techUnlocked?SpCore.techUnlocked(s,sel.key):true;
    const selResearching=s.techResearch&&s.techResearch.key===sel.key;
    const busy=!!s.techResearch;
    const dur=SpCore.techDurationSec(s,sel.key)*1000;
    const reqNames=(sel.req||[]).filter(rk=>(s.tech?.[rk]||0)<1).map(rk=>SpCore.techDefs.find(x=>x.key===rk)?.name||rk);
    body='<div class="vd-head"><h3>⚗ Drzewko Technologii <small class="tech-hint">↑ przewijaj w górę</small></h3><button class="vd-close" data-act="close-village-drawer">✕</button></div>'+
      '<div class="tech-tree-scroll" id="tech-tree-scroll"><div class="tech-tree-canvas">'+
        '<svg class="tech-tree-svg" viewBox="0 0 500 540" preserveAspectRatio="none">'+lines+'</svg>'+
        nodes+
      '</div></div>'+
      '<div class="tech-detail">'+
        '<div class="td-ico">'+sel.icon+'</div>'+
        '<div class="td-body"><b>'+esc(sel.name)+' <span>Lv.'+selLv+'/'+maxLv+'</span></b><small>'+esc(sel.desc)+'</small>'+
        (!selUnlocked?'<em class="td-req">🔒 Wymaga: '+esc(reqNames.join(', '))+' (Lv.1)</em>':'')+'</div>'+
        '<div class="td-act">'+(selResearching?'<div class="vp-timer">Badanie:<br><b data-tech-timer>'+fmtDur(s.techResearch.endsAt-Date.now())+'</b></div>':
          '<button class="primary" data-act="start-tech" data-id="'+sel.key+'" '+(!selUnlocked||busy||selLv>=maxLv||s.gold<selCost?'disabled':'')+'>'+
          (!selUnlocked?'Zablokowane':selLv>=maxLv?'Maks. poz.':'Badaj · '+selCost+'◈ · '+fmtDur(dur))+'</button>')+'</div>'+
      '</div>';
  }else if(villagePlot==='koszary'){
    const locked=SP.heroes.map((h,id)=>({h,id})).filter(({id})=>!s.roster.includes(id));
    body='<div class="vd-head"><h3>⚔ Koszary · 🗝 '+(s.heroKeys||0)+'</h3><button class="vd-close" data-act="close-village-drawer">✕</button></div>'+
      '<p class="vd-desc">Klucze bohaterów zdobywasz za odbieranie misji. Kliknij, aby zrekrutować bohatera.</p>'+
      (locked.length?'<div class="vd-grid">'+locked.map(({h,id})=>
        '<div class="vp-hero">'+portraitHtml(id)+'<div><b>'+h.name+'</b><small>'+h.sub+'</small></div>'+
        '<button class="primary" data-act="recruit-key" data-id="'+id+'" '+((s.heroKeys||0)<1?'disabled':'')+'>Rekrutuj · 🗝 1</button></div>'
      ).join('')+'</div>':'<p class="muted">Wszyscy bohaterowie są już odblokowani!</p>');
  }else{
    const def=SpCore.buildingDefs.find(b=>b.key===villagePlot);
    if(def){
      const lv=s.buildings?.[def.key]||0;
      const reqTh=def.reqTh||1;
      const thLocked=(s.townHall||1)<reqTh&&lv<=0;
      const maxLv=(s.townHall||1)*def.maxPerTh;
      const c=SpCore.buildingCost(s,def.key);
      const can=!thLocked&&lv<maxLv&&s.gold>=c.gold&&(s.ore||0)>=c.ore;
      body='<div class="vd-head"><h3>'+def.icon+' '+def.name+' · Lv.'+lv+'/'+maxLv+'</h3><button class="vd-close" data-act="close-village-drawer">✕</button></div>'+
        '<p class="vd-desc">'+def.desc+'</p>'+
        (thLocked?'<div class="vd-lock">🔒 Wymagany <b>Ratusz Lv.'+reqTh+'</b> (obecnie Lv.'+(s.townHall||1)+')</div>':
          '<div class="vd-stats"><span>Złoto: <b>'+fmt(s.gold)+' / '+fmt(c.gold)+' ◈</b></span>'+(c.ore?'<span>Ruda: <b>'+fmt(s.ore||0)+' / '+fmt(c.ore)+' ⛏</b></span>':'')+'</div>')+
        '<button class="primary" data-act="build-plot" data-id="'+def.key+'" '+(!can?'disabled':'')+'>'+
        (thLocked?'Zablokowane (Ratusz Lv.'+reqTh+')':lv>=maxLv?'Maks. poziom dla tego Ratusza':lv===0?'Zbuduj na tej działce':'Ulepsz → Lv.'+(lv+1))+'</button>';
    }
  }
  if(villagePlot&&SpCore.isBuildingBuilt?.(s,villagePlot))body+=renderWorkersSection(villagePlot);
  host.innerHTML=body;
  paintPortraits(host);
  if(villagePlot==='tech'){
    const sc=$('tech-tree-scroll');
    if(sc){
      if(!techTreeScrolled){sc.scrollTop=sc.scrollHeight;techTreeScrolled=true;}
      else if(Number.isFinite(prevScroll))sc.scrollTop=prevScroll;
    }
  }
}
let barracksOrder=[],barracksReveal=null,barracksTimer=null;
function shuffleLockedHeroes(){
  const locked=SP.heroes.map((_,id)=>id).filter(id=>!s.roster.includes(id));
  for(let i=locked.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    const tmp=locked[i];locked[i]=locked[j];locked[j]=tmp;
  }
  barracksOrder=locked;
}
function paintBarracksSilhouettes(root){
  if(!root||typeof SpTopHeroes==='undefined')return;
  root.querySelectorAll('canvas[data-br-hero]').forEach(cv=>{
    const hid=Number(cv.dataset.brHero);
    const h=SP.heroes[hid];if(!h)return;
    const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);
    const rar=cv.dataset.brRar!==undefined?Number(cv.dataset.brRar):0;
    const sc=Number(cv.dataset.brScale||1.45);
    SpTopHeroes.drawHero(c,cv.width/2,cv.height-20,h,0,'',sc,0,0,false,0,false,'',rar);
  });
}
function renderBarracks(){
  const host=$('barracks-screen');if(!host)return;
  barracksOrder=barracksOrder.filter(id=>!s.roster.includes(id));
  if(!barracksOrder.length)shuffleLockedHeroes();
  const shown=barracksOrder.slice(0,4);
  const lockedTotal=SP.heroes.filter((_,id)=>!s.roster.includes(id)).length;
  const keys=s.heroKeys||0;
  let revealHtml='';
  if(barracksReveal){
    const h=SP.heroes[barracksReveal.id];
    const rar=barracksReveal.rarity||0;
    const rObj=SP.rarities[rar]||SP.rarities[0];
    const charging=barracksReveal.stage==='charging';
    revealHtml='<div class="br-reveal '+(charging?'charging':'revealed')+'" data-tier="'+rar+'" style="--rarity:'+rObj.color+'">'+
      (!charging?'<div class="br-flash"></div>':'')+
      (!charging&&rar>=2?'<div class="cr-rays"></div>':'')+
      (!charging&&rar>=3?'<div class="cr-rays br-rays2"></div>':'')+
      (!charging&&rar>=1?'<div class="br-ring"></div>':'')+
      (!charging&&rar>=3?'<div class="br-ring br-ring2"></div>':'')+
      (!charging&&rar>=4?'<div class="br-ring br-ring3"></div>':'')+
      (!charging&&rar>=2?'<div class="br-sparks">'+'<i>✦</i>'.repeat(rar>=4?12:rar>=3?8:5)+'</div>':'')+
      '<div class="br-reveal-inner">'+
        '<div class="br-reveal-kicker">'+(charging?'Kto to jest...?':'Nowy bohater odkryty!')+'</div>'+
        '<div class="br-hero-wrap"><canvas class="br-hero-canvas" width="220" height="230" data-br-hero="'+barracksReveal.id+'" data-br-scale="2.15" data-br-rar="'+(charging?0:rar)+'"></canvas></div>'+
        (charging?'<div class="br-mystery-q">???</div>':
          '<div class="br-reveal-info"><h2>'+esc(h.name)+'</h2><div class="br-reveal-badges"><em class="party-rarity" style="--rarity:'+rObj.color+'">'+rObj.label+'</em><span>'+esc(h.sub)+'</span></div>'+
          '<button type="button" class="primary br-ok-btn" data-act="close-br-reveal">Świetnie!</button></div>')+
      '</div>'+
    '</div>';
  }
  host.innerHTML=
    '<div class="br-top">'+
      '<div class="br-title"><h2>⚔ Koszary</h2><small>Odkryj nieznanych bohaterów · Pozostało: '+lockedTotal+'</small></div>'+
      '<div class="br-controls">'+
        '<span class="br-keys">🗝 <b>'+keys+'</b> kluczy</span>'+
        (lockedTotal>4?'<button type="button" class="br-btn" data-act="br-shuffle">↻ Przemieszaj</button>':'')+
        '<button type="button" class="br-btn" data-act="go-village">⌂ Wioska</button>'+
        '<button type="button" class="br-btn primary" data-act="go-expedition">← Wyprawa</button>'+
      '</div>'+
    '</div>'+
    '<div class="br-body">'+
      (shown.length?'<div class="br-stage">'+shown.map(id=>
        '<button type="button" class="br-card silhouette '+(keys<1?'no-key':'')+'" data-act="br-discover" data-id="'+id+'" '+(keys<1?'disabled':'')+'>'+
          '<span class="br-pedestal"><canvas width="140" height="160" data-br-hero="'+id+'" data-br-scale="1.5" data-br-rar="0"></canvas></span>'+
          '<b>???</b>'+
          '<small>'+(keys>=1?'Odkryj · 🗝 1':'Brak klucza')+'</small>'+
        '</button>'
      ).join('')+'</div>':
      '<div class="br-all-done"><h3>🏆 Wszyscy bohaterowie zostali odkryci!</h3><p>Masz już pełną kolekcję '+SP.heroes.length+' bohaterów.</p></div>')+
      '<div class="br-workers-wrap">'+renderWorkersSection('koszary')+'</div>'+
    '</div>'+revealHtml;
  paintBarracksSilhouettes(host);
  paintPortraits(host);
}
function renderVillage(){
  renderVillageBar();
  renderVillageDrawer();
}
let arenaLoadedCloud=false,arenaLoadToken=0,arenaRefreshing=false;
async function loadArenaOpponents(seed=arenaSeed){
  const token=++arenaLoadToken;
  const bots=SpArena.generateOpponents(s,seed);
  arenaLoadedCloud=true;
  if(typeof SpCloud!=='undefined'&&location.protocol!=='file:'){
    arenaRefreshing=true;
    if(current==='Arena')renderArena();
    try{
      SpCloud.syncPlayer(s,false);
      const reals=await SpCloud.fetchArenaOpponents(s,seed);
      if(token!==arenaLoadToken)return;
      const seen=new Set();
      const combined=[...(reals||[]),...bots].filter(o=>{
        if(!o||seen.has(o.id))return false;seen.add(o.id);return true;
      }).slice(0,6);
      arenaOpps=combined;
    }finally{
      if(token===arenaLoadToken){
        arenaRefreshing=false;
        if(current==='Arena')renderArena();
      }
    }
    return;
  }
  arenaOpps=bots;
  arenaRefreshing=false;
  if(current==='Arena')renderArena();
}
function renderArena(){
  if(typeof SpArena==='undefined')return;
  if(!arenaOpps.length){arenaOpps=SpArena.generateOpponents(s,arenaSeed);arenaLoadedCloud=true;loadArenaOpponents(arenaSeed);}
  else if(!arenaLoadedCloud){arenaLoadedCloud=true;loadArenaOpponents(arenaSeed);}
  const myRank=SpArena.rankOf(s.arenaRating||1000);
  $('view').innerHTML=
    '<div class="arena-head-row"><div><h2>⚔ Arena PvP</h2><p class="view-intro">Wybierz gracza o podobnym rankingu i sprawdź swoją drużynę na żywo na arenie!</p></div>'+
    '<button class="primary" data-act="arena-refresh"'+(arenaRefreshing?' disabled':'')+'>'+(arenaRefreshing?'↻ Odświeżanie...':'↻ Odśwież przeciwników')+'</button></div>'+
    '<div class="arena-me-bar">'+
      '<span>Twoja ranga: <b style="color:'+myRank.color+'">'+myRank.name+'</b></span>'+
      '<span>Ranking: <b>'+(s.arenaRating||1000)+'</b></span>'+
      '<span>Bilans: <b class="win">'+(s.arenaWins||0)+'W</b> / <b class="loss">'+(s.arenaLosses||0)+'P</b></span>'+
      '<span>Twoja moc: <b>'+fmt(SpCore.power(s))+' CP</b></span>'+
    '</div>'+
    '<div class="arena-opp-grid">'+arenaOpps.map(o=>{
      const rk=SpArena.rankOf(o.rating);
      return '<article class="arena-opp">'+
        '<div class="ao-top"><div><b>'+esc(o.name)+'</b><small style="color:'+rk.color+'">'+rk.name+' · '+o.rating+' pkt</small></div><span class="ao-cp">✦ '+fmt(o.power)+'</span></div>'+
        '<div class="ao-team">'+o.team.map((hid,i)=>'<span class="ao-hero">'+portraitHtml(hid)+'<small>Lv.'+o.levels[i]+'</small></span>').join('')+'</div>'+
        '<button class="primary ao-btn" data-act="arena-attack" data-id="'+o.id+'">Atakuj ⚔</button>'+
      '</article>';
    }).join('')+'</div>';
  paintPortraits($('view'));
}
function renderArenaHud(){
  const host=$('arena-hud');if(!host||!arenaMatch)return;
  const lHp=arenaMatch.units.filter(u=>u.side==='left').reduce((a,u)=>a+u.hp,0);
  const lMax=arenaMatch.units.filter(u=>u.side==='left').reduce((a,u)=>a+u.maxHp,0)||1;
  const rHp=arenaMatch.units.filter(u=>u.side==='right').reduce((a,u)=>a+u.hp,0);
  const rMax=arenaMatch.units.filter(u=>u.side==='right').reduce((a,u)=>a+u.maxHp,0)||1;
  host.innerHTML=
    '<div class="ah-side left"><b>'+esc(s.name)+' ('+(s.arenaRating||1000)+')</b><div class="ah-bar"><i style="width:'+Math.round(lHp/lMax*100)+'%"></i></div></div>'+
    '<div class="ah-vs">VS</div>'+
    '<div class="ah-side right"><b>'+esc(arenaMatch.opp.name)+' ('+arenaMatch.opp.rating+')</b><div class="ah-bar"><i style="width:'+Math.round(rHp/rMax*100)+'%"></i></div></div>'+
    '<button class="ah-exit" data-act="arena-exit">✕ Opuść</button>';
}
function renderArenaResult(){
  const host=$('arena-result');if(!host)return;
  if(!arenaMatch?.done||current!=='ArenaFight'){host.hidden=true;return;}
  host.hidden=false;
  const won=arenaMatch.winner==='left';
  host.innerHTML=
    '<div class="ar-card '+(won?'won':'lost')+'">'+
      '<h2>'+(won?'ZWYCIĘSTWO!':'PORAŻKA')+'</h2>'+
      '<p>przeciwko <b>'+esc(arenaMatch.opp.name)+'</b></p>'+
      '<div class="ar-stats"><span>Ranking: <b class="'+(won?'win':'loss')+'">'+(arenaMatch.ratingDelta>=0?'+':'')+arenaMatch.ratingDelta+'</b></span>'+
      (won?'<span>Nagroda: <b>+'+fmt(arenaMatch.rewardGold)+' ◈</b></span>':'')+'</div>'+
      '<div class="ar-btns"><button class="primary" data-act="arena-rematch">↻ Rewanż</button><button data-act="arena-exit">Powrót do Areny</button></div>'+
    '</div>';
}
function renderView(){
  if(current==='Wioska')renderVillage();
  if(current==='Arena')renderArena();
  if(current==='Ekwipunek')renderEquipment();
  if(current==='Drużyna')renderParty();
  if(current==='Przywołańce')renderSummons();
  if(current==='Skrzynki'||current==='Rzemiosło')renderCraft();
  if(current==='Mapa')renderMap();
  if(current==='Misje')renderQuests();
  if(current==='Ustawienia')renderSettings();
  if(current==='Ranking')renderRank();
}
function syncTeamBattle(){
  if(s.phase!=='fight'||!s.battle)return;
  s.team.forEach(id=>{
    if(s.battle.hp[id]===undefined){
      s.battle.hp[id]=SpCore.heroMax(s,id);s.battle.heroTimers[id]=.5;
      s.battle.skillTimers[id]=SpWorld.skills(id).map(()=>0);s.battle.stun[id]=0;
    }
  });
}
function changed(){save();hud();renderTeam();overlay();if(current!=='Wyprawa')renderView();syncRank();}
let formDrag=null,suppressFormClick=false;
document.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return;
  const pin=e.target.closest('.form-pin');
  const field=pin?.closest('#formation-field');
  if(!pin||!field)return;
  const id=Number(pin.dataset.id);
  if(!s.team.includes(id))return;
  e.preventDefault();
  formationHero=id;
  field.querySelectorAll('.form-pin.selected').forEach(el=>el.classList.remove('selected'));
  pin.classList.add('selected','dragging');
  try{pin.setPointerCapture(e.pointerId);}catch(err){}
  formDrag={id,pin,field,startX:e.clientX,startY:e.clientY,moved:false,x:null,y:null};
});
document.addEventListener('pointermove',e=>{
  if(!formDrag)return;
  if(!formDrag.moved&&Math.hypot(e.clientX-formDrag.startX,e.clientY-formDrag.startY)>4)formDrag.moved=true;
  const rect=formDrag.field.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const pctX=Math.max(4,Math.min(92,(e.clientX-rect.left)/rect.width*100));
  const pctY=Math.max(8,Math.min(90,(e.clientY-rect.top)/rect.height*100));
  formDrag.pin.style.left=pctX+'%';
  formDrag.pin.style.top=pctY+'%';
  formDrag.x=Math.round(30+(pctX/100)*420);
  formDrag.y=Math.round(268+(pctY/100)*86);
});
function finishFormDrag(){
  if(!formDrag)return;
  const d=formDrag;formDrag=null;
  d.pin.classList.remove('dragging');
  if(d.moved&&d.x!==null){
    s.formation??={};s.formation[d.id]={x:d.x,y:d.y};
    suppressFormClick=true;
    setTimeout(()=>{suppressFormClick=false;},60);
    save();renderParty();toast('Pozycja startowa: '+SP.heroes[d.id].name+' (od kolejnego etapu)');
  }
}
document.addEventListener('pointerup',finishFormDrag);
document.addEventListener('pointercancel',finishFormDrag);
document.addEventListener('click',e=>{
  const ff=e.target.closest('#formation-field');
  if(ff&&!e.target.closest('.form-pin')&&s.team.includes(formationHero)){
    if(suppressFormClick)return;
    const rect=ff.getBoundingClientRect();
    const pctX=Math.max(4,Math.min(92,(e.clientX-rect.left)/rect.width*100));
    const pctY=Math.max(8,Math.min(90,(e.clientY-rect.top)/rect.height*100));
    const x=Math.round(30+(pctX/100)*420),y=Math.round(268+(pctY/100)*86);
    s.formation??={};s.formation[formationHero]={x,y};
    save();renderParty();toast('Pozycja startowa: '+SP.heroes[formationHero].name+' (od kolejnego etapu)');
    return;
  }
  const v=e.target.closest('[data-view]');if(v){go(views[Number(v.dataset.view)][0]);return;}
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  const act=b.dataset.act,id=b.dataset.id,n=Number(id);
  if(act==='slot'){const parent=b.closest('[data-slot]');selectedSlot=parent.dataset.slot;selectedItem=SpCore.heroGear(s,selectedHero)[selectedSlot]||null;}
  else if(act==='inspect')selectedItem=id;
  else if(act==='equip-hero'){selectedHero=n;selectedItem=SpCore.heroGear(s,selectedHero)[selectedSlot]||null;renderEquipment();return;}
  else if(act==='unequip'){if(!SpCore.unequipHeroSlot(s,selectedHero,id))return;toast('Zdjęto do schowka');}
  else if(act==='pick-form'){formationHero=n;renderParty();return;}
  else if(act==='chest-region'){chestRegion=n;chestReveal=null;renderCraft();return;}
  else if(act==='chest-close'){chestReveal=null;renderCraft();return;}
  else if(act==='open-chest'){
    const chest=SpCore.chestDefs[n];if(!chest)return;
    const it=SpCore.openChest(s,chestRegion,n);
    if(!it){toast('Za mało kluczy');return;}
    save();hud();updateNavBadges();
    chestReveal={phase:'opening',chest,item:it};
    renderCraft();
    clearTimeout(chestTimer);
    chestTimer=setTimeout(()=>{
      chestReveal={phase:'revealed',chest,item:it};
      if(current==='Skrzynki')renderCraft();
      toast('Wypadło: '+itemName(it)+' ('+SP.rarities[it.rarity].label+')');
    },750);
    return;
  }
  else if(act==='craft-slot'){craftSlot=id;renderCraft();return;}
  else if(act==='craft-tier'){craftTier=n;renderCraft();return;}
  else if(act==='map-region'){mapRegion=n;renderMap();return;}
  else if(act==='wmap-fit'){fitWorldMap();return;}
  else if(act==='wmap-focus'){focusWorldMapZone(n,0.95);return;}
  else if(act==='wmap-zoom'){
    const vp=$('wmap-viewport');
    const vw=vp?.clientWidth||880,vh=vp?.clientHeight||480;
    const mx=vw/2,my=vh/2,old=wmapState.scale,next=Math.max(0.2,Math.min(1.85,old*(id==='in'?1.25:0.8)));
    const wx=(mx-wmapState.x)/old,wy=(my-wmapState.y)/old;
    wmapState.scale=next;wmapState.x=mx-wx*next;wmapState.y=my-wy*next;
    applyWorldMapTransform();return;
  }
  else if(act==='claim'){const gold=SpCore.claim(s,id);if(!gold)return;toast('Nagroda · +'+fmt(gold)+' złota · +1 klucz bohatera!');}
  else if(act==='arena-refresh'){arenaSeed++;arenaOpps=SpArena.generateOpponents(s,arenaSeed);loadArenaOpponents(arenaSeed);toast('Odświeżono przeciwników!');return;}
  else if(act==='arena-attack'){
    const opp=arenaOpps.find(o=>o.id===id);if(!opp)return;
    arenaMatch=SpArena.startMatch(s,opp);
    go('ArenaFight');return;
  }
  else if(act==='arena-rematch'){
    if(!arenaMatch)return;
    arenaMatch=SpArena.startMatch(s,arenaMatch.opp);
    renderArenaHud();renderArenaResult();return;
  }
  else if(act==='arena-exit'){
    arenaMatch=null;arenaSeed++;arenaLoadedCloud=false;arenaOpps=SpArena.generateOpponents(s,arenaSeed);
    go('Arena');return;
  }
  else if(act==='village-tab'){villageTab=id;villagePlot=id;renderVillage();return;}
  else if(act==='tut-team'){if((s.tutorialStep||0)<1)s.tutorialStep=1;save();go('Drużyna');return;}
  else if(act==='tut-equip'){if((s.tutorialStep||0)<3)s.tutorialStep=3;save();go('Ekwipunek');return;}
  else if(act==='tut-done'){s.tutorialDone=true;save();renderTutorial();return;}
  else if(act==='close-village-drawer'){villagePlot=null;techTreeScrolled=false;renderVillageDrawer();return;}
  else if(act==='select-tech'){selectedTech=id;renderVillageDrawer();return;}
  else if(act==='go-expedition'){go('Wyprawa');return;}
  else if(act==='go-village'){go('Wioska');return;}
  else if(act==='br-shuffle'){shuffleLockedHeroes();renderBarracks();return;}
  else if(act==='br-discover'){
    if(barracksReveal||(s.heroKeys||0)<1||s.roster.includes(n))return;
    if(!SpCore.recruitWithKey(s,n)){toast('Brak klucza bohatera');return;}
    const rar=SpCore.heroAuraRarity(s,n);
    barracksReveal={id:n,rarity:rar,stage:'charging'};
    save();hud();renderBarracks();
    if(barracksTimer)clearTimeout(barracksTimer);
    barracksTimer=setTimeout(()=>{
      if(barracksReveal){barracksReveal.stage='revealed';renderBarracks();}
    },750);
    return;
  }
  else if(act==='close-br-reveal'){
    if(barracksTimer){clearTimeout(barracksTimer);barracksTimer=null;}
    const hid=barracksReveal?.id;
    barracksReveal=null;
    if(hid!==undefined)barracksOrder=barracksOrder.filter(x=>x!==hid);
    renderBarracks();changed();return;
  }
  else if(act==='build-plot'){if(!SpCore.upgradeBuilding(s,id)){toast('Za mało złota lub rudy');return;}const b=SpCore.buildingDefs.find(x=>x.key===id);toast((b?b.name:id)+' → Lv.'+(s.buildings[id]||1)+'!');changed();renderVillage();return;}
  else if(act==='assign-worker'){const [hStr,bKey]=String(id).split(':');const hid=Number(hStr);if(!SpCore.assignWorker(s,hid,bKey))return;save();renderVillageDrawer();toast((SP.heroes[hid]?.name||'Bohater')+' pracuje teraz w: '+buildingNameOf(bKey));return;}
  else if(act==='upgrade-th'){if(!SpCore.upgradeTownHall(s)){toast('Za mało złota lub rudy');return;}toast('Ratusz ulepszony do Lv.'+s.townHall+'!');changed();renderVillage();return;}
  else if(act==='start-tech'){if(!SpCore.startTech(s,id)){toast('Nie można rozpocząć badania');return;}toast('Rozpoczęto badanie!');changed();renderVillage();return;}
  else if(act==='recruit-key'){if(!SpCore.recruitWithKey(s,n)){toast('Brak klucza bohatera');return;}toast('Zrekrutowano: '+SP.heroes[n].name+'!');changed();renderVillage();return;}
  else if(act==='go-barracks'){
    if(s.wave===19&&s.phase==='fight'){toast('Nie możesz przejść do koszar w trakcie walki z bossem!');return;}
    villagePlot=null;go('Koszary');return;
  }
  else if(act==='open-quests'){go('Misje');return;}
  else if(act==='reset-request'){resetPending=true;renderSettings();return;}
  else if(act==='reset-cancel'){resetPending=false;renderSettings();return;}
  else if(act==='reset-confirm'){if(resetPending)resetAccount();return;}
  else if(act==='equip'){
    if(!SpCore.equipHero(s,selectedHero,id))return;toast('Założono na '+SP.heroes[selectedHero].name);
  }else if(act==='salvage'){
    const it=s.inventory.find(i=>i.id===id);if(!it||SpCore.findItemOwner(s,id))return;
    s.inventory=s.inventory.filter(i=>i.id!==id);s.ore+=3*(it.rarity+1);s.essence+=Math.max(0,it.rarity-1);selectedItem=SpCore.heroGear(s,selectedHero)[selectedSlot]||null;toast('Odzyskano materiały');
  }else if(act==='slot-buy'){if(!SpCore.buySlot(s))return;toast('Kupiono miejsce');}
  else if(act==='recruit'){if(!SpCore.recruit(s,n))return;toast('Bohater odblokowany');}
  else if(act==='add'){if(s.roster.includes(n)&&!s.team.includes(n)&&s.team.length<s.slots){s.team.push(n);syncTeamBattle();}}
  else if(act==='remove'){if(!SpCore.removeFromTeam(s,n))return;if(selectedHero===n)selectedHero=s.team[0];if(formationHero===n)formationHero=s.team[0];toast('Bohater zdjęty — ekwipunek trafił do schowka');}
  else if(act==='level'){if(!SpCore.upgrade(s,n)){toast('Za mało złota');return;}toast('Awans · '+SP.heroes[n].name+' Lv. '+s.levels[n]);}
  else if(act==='summon-buy'){if(!SpCore.buySummon(s,n))return;toast('Przywołaniec odblokowany');}
  else if(act==='place'){
    if(s.placed.includes(n))s.placed=s.placed.filter(i=>i!==n);
    else if(s.ownedSummons.includes(n)&&s.placed.length<s.summonSlots)s.placed.push(n);
  }else if(act==='craft'){
    const it=SpCore.craft(s,craftSlot,craftTier);if(!it)return;selectedSlot=it.slot;selectedItem=it.id;toast('Wytworzono '+itemName(it));
  }else if(act==='travel'){if(!SpCore.selectLocation(s,n))return;effects=[];overlayKey='';go('Wyprawa');log('Podróż do '+SpWorld.loc(n).name);}
  else if(act==='retry'){SpCore.retry(s);effects=[];overlayKey='';log('Ponowiono falę '+(s.wave+1)+(s.wave===19?' (Boss)':''));}
  else if(act==='jump-wave'){if(!SpCore.jumpWave(s,n))return;effects=[];overlayKey='';log('Przejście do fali '+(s.wave+1)+(s.wave===19?' (Boss)':''));}
  else if(act==='map'){go('Mapa');return;}
  else if(act==='rename'){const name=$('name-input').value.trim().slice(0,24);if(name)s.name=name;toast('Zapisano nazwę');}
  else if(act==='pick-avatar'){s.avatar=id;save();hud();renderSettings();toast('Zmieniono awatar!');syncRank(true);return;}
  else if(act==='refresh-rank'){syncRank(true).then(()=>{if(current==='Ranking')renderRank();});return;}
  changed();
});
document.addEventListener('change',e=>{
  if(e.target.id==='craft-slot'){craftSlot=e.target.value;renderCraft();}
  if(e.target.id==='craft-tier'){craftTier=Number(e.target.value);renderCraft();}
  if(e.target.id==='map-region-select'){mapRegion=Number(e.target.value);renderMap();}
  if(e.target.id==='chest-region-select'){chestRegion=Number(e.target.value);chestReveal=null;renderCraft();}
});
$('speed').onclick=()=>{s.speed=s.speed%3+1;save();hud();};
$('close-view').onclick=()=>go('Wyprawa');
$('view-backdrop').onclick=()=>go('Wyprawa');
$('player-profile').onclick=()=>go('Ustawienia');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&current!=='Wyprawa')go('Wyprawa');});
$('fullscreen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else toast('Pełny ekran jest niedostępny w tej przeglądarce');
  }catch{toast('Nie udało się włączyć pełnego ekranu');}
};
$('manage-team').onclick=()=>go('Drużyna');
// Canvas hover, drag-to-pan, scroll-zoom & click interaction for the isometric Village scene!
const vDrag={active:false,moved:false,lx:0,ly:0};
function canvasLogicalPos(e){
  const r=scene.getBoundingClientRect();
  return {x:(e.clientX-r.left)*(1000/r.width),y:(e.clientY-r.top)*(viewHeight/r.height)};
}
scene.addEventListener('mousedown',e=>{
  if(current!=='Wioska'||typeof SpVillage==='undefined'||e.button!==0)return;
  const p=canvasLogicalPos(e);
  vDrag.active=true;vDrag.moved=false;vDrag.lx=p.x;vDrag.ly=p.y;
  scene.style.cursor='grabbing';
});
window.addEventListener('mousemove',e=>{
  if(current!=='Wioska'||typeof SpVillage==='undefined'){villageHover=null;vDrag.active=false;return;}
  const p=canvasLogicalPos(e);
  if(vDrag.active){
    const dx=p.x-vDrag.lx,dy=p.y-vDrag.ly;
    if(Math.hypot(dx,dy)>3)vDrag.moved=true;
    SpVillage.panBy(dx,dy);
    vDrag.lx=p.x;vDrag.ly=p.y;
    scene.style.cursor='grabbing';
    return;
  }
  const hit=SpVillage.hitTest(p.x,p.y,viewHeight);
  villageHover=hit;
  scene.style.cursor=hit?'pointer':'grab';
});
window.addEventListener('mouseup',()=>{
  if(!vDrag.active)return;
  vDrag.active=false;
  if(current==='Wioska')scene.style.cursor=villageHover?'pointer':'grab';
});
scene.addEventListener('wheel',e=>{
  if(current!=='Wioska'||typeof SpVillage==='undefined')return;
  e.preventDefault();
  SpVillage.zoomAt(e.deltaY<0?1.12:0.89);
},{passive:false});
scene.addEventListener('mouseleave',()=>{if(!vDrag.active)villageHover=null;});
scene.addEventListener('click',e=>{
  if(current!=='Wioska'||typeof SpVillage==='undefined')return;
  if(vDrag.moved){vDrag.moved=false;return;}
  const p=canvasLogicalPos(e);
  const hit=SpVillage.hitTest(p.x,p.y,viewHeight);
  if(hit==='koszary'){villagePlot=null;go('Koszary');return;}
  villagePlot=hit;
  if(hit)villageTab=hit;
  renderVillageDrawer();
});
// Smooth 1-finger swipe-pan & 2-finger pinch-zoom on mobile phones for the isometric Village!
const vTouch={mode:null,lx:0,ly:0,moved:false,pinchDist:0};
scene.addEventListener('touchstart',e=>{
  if(current!=='Wioska'||typeof SpVillage==='undefined')return;
  if(e.touches.length===1){
    e.preventDefault();
    const p=canvasLogicalPos(e.touches[0]);
    vTouch.mode='pan';vTouch.lx=p.x;vTouch.ly=p.y;vTouch.moved=false;vTouch.pinchDist=0;
  }else if(e.touches.length>=2){
    e.preventDefault();
    const [a,b]=e.touches;
    vTouch.mode='pinch';vTouch.moved=true;
    vTouch.pinchDist=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
},{passive:false});
scene.addEventListener('touchmove',e=>{
  if(current!=='Wioska'||typeof SpVillage==='undefined'||!vTouch.mode)return;
  e.preventDefault();
  if(e.touches.length>=2){
    const [a,b]=e.touches;
    const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(vTouch.pinchDist>0&&d>0)SpVillage.zoomAt(d/vTouch.pinchDist);
    vTouch.pinchDist=d;vTouch.mode='pinch';vTouch.moved=true;
    return;
  }
  if(vTouch.mode==='pan'&&e.touches.length===1){
    const p=canvasLogicalPos(e.touches[0]);
    const dx=p.x-vTouch.lx,dy=p.y-vTouch.ly;
    if(Math.hypot(dx,dy)>4)vTouch.moved=true;
    SpVillage.panBy(dx,dy);
    vTouch.lx=p.x;vTouch.ly=p.y;
  }
},{passive:false});
scene.addEventListener('touchend',e=>{
  if(current!=='Wioska'||typeof SpVillage==='undefined'||!vTouch.mode)return;
  if(!vTouch.moved&&vTouch.mode==='pan'&&e.changedTouches.length){
    const p=canvasLogicalPos(e.changedTouches[0]);
    const hit=SpVillage.hitTest(p.x,p.y,viewHeight);
    if(hit==='koszary'){villagePlot=null;go('Koszary');}
    else{villagePlot=hit;if(hit)villageTab=hit;renderVillageDrawer();}
  }
  if(e.touches.length===0){vTouch.mode=null;vTouch.pinchDist=0;}
});
scene.addEventListener('touchcancel',()=>{vTouch.mode=null;vTouch.pinchDist=0;});
// Summon slots follow the highest unlocked location.
function updateSummonSlots(){s.summonSlots=SpCore.summonRules.filter(r=>s.unlocked+1>=r.stage).length;}
updateSummonSlots();paintAvatar($('player-avatar'),s.avatar||('hero:'+(s.team[0]??0)));nav();hud();renderTeam();overlay();log('Wyprawa rozpoczęta');save();syncRank();
requestAnimationFrame(frame);
