// Shared battlefield coordinates and movement for combat simulation and rendering.
const SpField=(()=>{
  const groundY=y=>Math.max(270,Math.min(350,y));
  const heroHome=j=>({x:80+j*64,y:296+(j%3)*23});
  function heroHomeFor(team,id){
    // Melee heroes occupy the forward positions, nearest the enemy.
    const ordered=team.slice().sort((a,b)=>(SP.heroes[b].role==='Wojownik')-(SP.heroes[a].role==='Wojownik'));
    const rank=ordered.indexOf(id);
    return heroHome(Math.max(0,team.length-1-rank));
  }
  const enemyLanes=[271,279,287,295,303,311,319,327,335,343,349];
  const enemyHome=(j,boss=false)=>boss?{x:680,y:310}:{x:515+(j%6)*44,y:enemyLanes[j%enemyLanes.length]};
  const entry=(j,boss=false)=>({x:995+(Math.floor(j/6)%5)*26,y:boss?310:enemyLanes[j%enemyLanes.length]});
  const scaleAt=y=>.76+(groundY(y)-270)*.0032;
  const range=role=>role==='Mag'||role==='Przywoływacz'||role==='Buffer'?325:role==='Łucznik'?380:60;
  const enemyRange=kind=>kind==='caster'?320:kind==='archer'?390:52;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function move(a,b,speed,dt){
    const d=distance(a,b);if(d<.01)return false;
    const step=Math.min(d,speed*dt),k=step/d;
    a.x+=(b.x-a.x)*k;a.y=groundY(a.y+(b.y-a.y)*k);return step<d;
  }
  function contact(target,side,slot,radius){
    const spread=side==='enemy'?((slot%11)-5)*.26:((slot%5)-2)*.34;
    const angle=(side==='hero'?Math.PI:0)+spread;
    const r=side==='enemy'?radius+(Math.floor(slot/11)%3)*18:radius;
    return {x:target.x+Math.cos(angle)*r,y:groundY(target.y+Math.sin(angle)*r*.85)};
  }
  function firingPoint(target,side,slot,range){
    return {x:Math.max(30,Math.min(970,target.x+(side==='hero'?-1:1)*range*.82)),
      y:groundY(target.y+((slot%3)-1)*13)};
  }
  function init(s){
    const b=s.battle;if(!b||b.field?.layoutVersion===2)return;
    const boss=b.kinds[0]==='boss';
    b.field={layoutVersion:2,heroes:Object.fromEntries(s.team.map(id=>[id,heroHomeFor(s.team,id)])),
      enemies:b.enemies.map((_,j)=>entry(j,boss)),
      spawnDelay:b.enemies.map((_,j)=>{
        const pEnd=Math.round(b.enemies.length*.50);
        const mEnd=Math.round(b.enemies.length*.75);
        if(j<pEnd)return j*.015;
        if(j<mEnd)return .25+(j-pEnd)*.02;
        return .50+(j-mEnd)*.025;
      }),
      heroAim:{},enemyAim:{},
      heroFlinch:Object.fromEntries(s.team.map(id=>[id,0])),enemyFlinch:b.enemies.map(()=>0),
      heroMoving:{},enemyMoving:[]};
  }
  function ensureTeam(s){
    if(!s.battle)return;init(s);const f=s.battle.field;
    f.heroMoving??={};f.enemyMoving??=[];
    s.team.forEach(id=>{if(!f.heroes[id])f.heroes[id]=heroHomeFor(s.team,id);f.heroFlinch[id]??=0;});
  }
  const forms={
    ash:['beast','wraith','skeleton','spider','gargoyle'],ruin:['skeleton','gargoyle','wraith','beast','spider'],
    ice:['wraith','beast','spider','gargoyle'],void:['spider','wraith','beast','skeleton'],
    fire:['beast','skeleton','gargoyle','spider'],eclipse:['beast','wraith','spider','gargoyle']
  };
  function form(theme,index,kind){
    if(kind==='healer')return 'acolyte';
    if(kind==='archer')return 'mongolArcher';
    if(kind==='caster')return 'mageEnemy';
    return 'peasant';
  }
  return {heroHome,heroHomeFor,enemyHome,entry,groundY,scaleAt,range,enemyRange,distance,move,contact,firingPoint,init,ensureTeam,form};
})();
