// Original illustrated scene and item art for SPidler.
const SpArt=(()=>{
  const palettes={
    ash:['#111826','#624149','#d79b6e','#4c3b42','#a47761'],
    ruin:['#151b30','#45547a','#9daed7','#34394e','#73798d'],
    ice:['#10233b','#397492','#a9e7ff','#294760','#78a8c1'],
    void:['#171329','#57365d','#c38ac8','#362741','#805b81'],
    fire:['#271421','#874332','#ffab5d','#53303a','#b96849'],
    eclipse:['#160f29','#493568','#eaa0ef','#31243f','#795a99']
  };
  const cache={};
  const rng=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  function shape(c,fill,pts,stroke=null,width=1){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function oval(c,fill,x,y,rx,ry){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();}
  function line(c,color,pts,width=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  function gradient(c,x,y,x2,y2,stops){let g=c.createLinearGradient(x,y,x2,y2);stops.forEach(([p,v])=>g.addColorStop(p,v));return g;}
  function glow(c,x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
  function gem(c,x,y,r,color){
    shape(c,color,[[x,y-r],[x+r*.65,y],[x,y+r],[x-r*.65,y]],'#d9c6a0',.7);
    shape(c,'#ffffff77',[[x,y-r],[x,y],[x-r*.65,y]]);
    shape(c,'#20193466',[[x,y],[x+r*.65,y],[x,y+r]]);
  }
  function arch(c,x,y,w,h,p){
    const top=y-h;
    shape(c,p[3],[[x-w/2-9,y],[x-w/2-9,top+42],[x,top-12],[x+w/2+9,top+42],[x+w/2+9,y]],'#171824',3);
    shape(c,'#171a29',[[x-w/2+4,y],[x-w/2+4,top+45],[x,top+4],[x+w/2-4,top+45],[x+w/2-4,y]]);
    line(c,p[4],[[x-w/2-5,y],[x-w/2-5,top+43],[x,top-7],[x+w/2+5,top+43],[x+w/2+5,y]],3);
    for(let i=0;i<5;i++){
      const yy=top+48+i*(h-48)/5;
      line(c,'#222332',[[x-w/2-9,yy],[x-w/2+2,yy+3]],2);
      line(c,'#222332',[[x+w/2-2,yy],[x+w/2+9,yy+3]],2);
    }
    gem(c,x,top+1,7,p[2]);
  }
  function landmark(c,theme,p,r){
    if(theme==='ice'||theme==='fire'||theme==='void'){
      const col=theme==='ice'?'#8fdef7':theme==='fire'?'#ff8b4e':'#c486ed';
      for(const center of [280,590,925]){
        glow(c,center,244,56,col+'44');
        for(let j=0;j<5;j++){
          const x=center+(j-2)*9,y=272-r()*8,h=16+r()*35;
          shape(c,gradient(c,x-7,y-h,x+7,y,[[0,'#e1dded'],[.3,col],[1,p[3]]]),[[x-6,y],[x-8,y-h*.65],[x-2,y-h],[x+5,y-h*.7],[x+7,y]],p[3],1);
          line(c,'#ffffff66',[[x-2,y-h],[x-1,y-2]],1);
        }
      }
    }else if(theme==='eclipse'){
      glow(c,495,111,85,'#d58cff55');
      c.beginPath();c.arc(495,111,34,0,Math.PI*2);c.fillStyle='#21162f';c.fill();
      c.strokeStyle='#e7a3df';c.lineWidth=3;c.stroke();
      c.beginPath();c.arc(495,111,42,0,Math.PI*2);c.strokeStyle='#a575b4';c.lineWidth=1;c.stroke();
      for(let j=0;j<12;j++){const a=j*Math.PI/6;gem(c,495+Math.cos(a)*46,111+Math.sin(a)*46,3,'#e1a3e8');}
    }else if(theme==='ruin'){
      for(const x of [295,545,740]){
        c.save();c.translate(x,257);c.rotate((r()-.5)*.24);
        shape(c,p[4],[[-14,0],[-13,-58],[-7,-65],[0,-61],[6,-69],[13,-60],[15,0]],'#292632',2);
        for(let y=-52;y<0;y+=12)line(c,p[3],[[-12,y],[13,y+2]],2);
        c.restore();
      }
    }else{
      for(let i=0;i<22;i++){
        const x=220+r()*600,y=190+r()*83;
        oval(c,i%3?'#e7a16b88':'#ffe0a6',x,y,1+r()*1.5,1+r()*2);
      }
    }
  }
  function background(theme){
    if(cache[theme])return cache[theme];
    const p=palettes[theme],r=rng(Object.keys(palettes).indexOf(theme)*73+87);
    const cv=document.createElement('canvas');cv.width=1000;cv.height=420;const c=cv.getContext('2d');
    c.fillStyle=gradient(c,0,0,0,330,[[0,p[0]],[.62,p[1]],[1,p[2]]]);c.fillRect(0,0,1000,420);
    glow(c,715,92,190,p[2]+'66');
    oval(c,p[2],715,92,50,50);oval(c,p[1],702,81,39,40);
    for(let i=0;i<115;i++){let x=r()*1000,y=r()*210;oval(c,i%4?'#e7d8d766':'#ffe6c4',x,y,r()*1.3+.3,r()*1.3+.3);}
    // Distant ridges and mist
    for(let layer=0;layer<3;layer++){
      let pts=[[0,305]],base=150+layer*31;
      for(let x=0;x<=1050;x+=27)pts.push([x,base-r()*60+Math.sin(x*.012)*20]);
      pts.push([1000,325],[0,325]);shape(c,['#514555','#413849','#302d3b'][layer],pts);
    }
    // Gothic skyline
    for(let i=0;i<18;i++){
      let x=i*63-12,y=258+r()*25,w=20+r()*17,h=30+r()*65;
      shape(c,'#302b3a',[[x-w/2,y],[x-w/2,y-h],[x-w*.65,y-h],[x,y-h-40-r()*22],[x+w*.65,y-h],[x+w/2,y-h],[x+w/2,y]]);
      for(let j=0;j<3;j++)c.fillStyle=p[2]+'77',c.fillRect(x-2,y-h+10+j*12,4,7);
    }
    landmark(c,theme,p,r);
    // Near ruins and carved pillars frame the battlefield
    c.globalAlpha=.88;
    for(const [x,w,h] of [[50,90,151],[190,68,119],[850,82,152],[980,105,182]])arch(c,x,303,w,h,p);
    c.globalAlpha=1;
    for(let i=0;i<5;i++){
      let y=245+i*13;let g=c.createLinearGradient(0,y-18,0,y+18);
      g.addColorStop(0,'transparent');g.addColorStop(.5,p[2]+'22');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,y-18,1000,36);
    }
    // A continuous perspective floor. All actors stand inside this ground plane.
    c.fillStyle=gradient(c,0,247,0,420,[[0,p[4]],[.22,p[3]],[1,'#15141e']]);c.fillRect(0,247,1000,173);
    const rows=[248,254,263,275,291,312,339,372,414,430];
    const project=(u,y)=>500+u*(y-175)/145;
    for(let row=0;row<rows.length-1;row++){
      const top=rows[row],bottom=rows[row+1],offset=row%2?40:0;
      for(let u=-1120+offset;u<1120;u+=80){
        const a=project(u,top),b=project(u+80,top),d=project(u,bottom),e=project(u+80,bottom);
        if(e<0||d>1000)continue;
        const tint=r()>.5?p[4]:p[3];
        shape(c,gradient(c,0,top,0,bottom,[[0,tint],[1,p[3]]]),[[a+1,top+1],[b-1,top+1],[e-2,bottom-1],[d+2,bottom-1]],'#29232e',1);
        line(c,'#e1b59935',[[a+3,top+2],[b-4,top+2]],1);
        if(row>2&&r()>.72){
          const x=(a+b+d+e)/4,y=(top+bottom)/2;
          line(c,'#2b222e',[[x-5,y-3],[x,y],[x-3,y+3],[x+6,y+5]],1);
        }
      }
    }
    line(c,p[4],[[0,248],[1000,248]],2);
    // Inlaid runes at the edge of the arena
    for(let x=15;x<1000;x+=56){line(c,p[2]+'88',[[x,390],[x+8,382],[x+16,390],[x+8,399],[x,390]],1.5);}
    const shade=c.createLinearGradient(0,0,0,420);shade.addColorStop(0,'#090b1766');shade.addColorStop(.25,'transparent');shade.addColorStop(.8,'transparent');shade.addColorStop(1,'#0d0b19aa');c.fillStyle=shade;c.fillRect(0,0,1000,420);
    cache[theme]=cv;return cv;
  }
  function weapon(c,h,pose=0){
    c.save();c.translate(25,-34);
    c.rotate(.28+Math.sin(pose*Math.PI)*.85);
    const m=gradient(c,-7,-75,8,7,[[0,'#e6d9bb'],[.3,'#9b8f9e'],[.55,'#53465e'],[.8,'#d7b681'],[1,'#4e384b']]);
    if(h.role==='Wojownik'){
      shape(c,m,[[-4,-13],[-5,-62],[0,-78],[5,-62],[4,-13]],'#35283d',1.3);
      line(c,'#f3e4c9',[[0,-71],[0,-17]],1.2);
      shape(c,'#c7a36c',[[-12,-15],[-7,-18],[0,-14],[8,-18],[12,-15],[8,-10],[-8,-10]],'#433044',1);
      shape(c,'#654352',[[-3,-10],[3,-10],[3,8],[-3,8]],'#362638',1);
      gem(c,0,9,4,h.color);
    }else if(h.role==='Łucznik'){
      c.beginPath();c.moveTo(0,-53);c.quadraticCurveTo(22,-21,0,15);
      c.strokeStyle='#35283c';c.lineWidth=6;c.stroke();c.strokeStyle='#c39762';c.lineWidth=3.5;c.stroke();
      line(c,'#e7d2aa',[[0,-53],[-4,-19],[0,15]],1);
      gem(c,7,-19,4,h.color);
    }else{
      shape(c,'#77556c',[[-2,10],[-2,-38],[2,-38],[2,10]],'#34283b',1);
      shape(c,'#bd955d',[[-9,-39],[0,-31],[9,-39],[7,-49],[3,-42],[-3,-42],[-7,-49]],'#493146',1);
      glow(c,0,-45,15,h.color+'66');gem(c,0,-45,7,h.color);
    }
    c.restore();
  }
  function hero(c,x,y,h,t,scale=1,pose=0,walk=0,hurt=false){
    c.save();c.translate(x,y);c.scale(scale,scale);
    const color=h.color,metal=gradient(c,-23,-75,22,-18,[[0,'#f5e1b4'],[.25,'#8c7883'],[.5,'#40394f'],[.72,'#b09a96'],[1,'#393248']]);
    oval(c,'#0b0c19aa',0,1,25,5);
    shape(c,gradient(c,-35,-70,5,0,[[0,color],[.35,'#493149'],[1,'#241f35']]),[[-13,-70],[-28,-49],[-35,-6],[-20,-1],[9,-11],[13,-60]],'#241b2c',2);
    line(c,color,[[-23,-43],[-29,-12],[-19,-7]],1.5);
    let bob=Math.sin(t*3)*1.3;c.translate(0,bob);
    c.save();c.translate(-8,-29);c.rotate(Math.sin(t*12)*.35*walk);c.translate(8,29);
    shape(c,metal,[[-15,-31],[-3,-32],[-4,-13],[-9,-3],[-21,-3],[-19,-12]],'#292331',2);
    shape(c,'#544454',[[-21,-6],[-8,-7],[-7,-1],[-24,0]],'#292331',2);c.restore();
    c.save();c.translate(8,-29);c.rotate(-Math.sin(t*12)*.35*walk);c.translate(-8,29);
    shape(c,metal,[[1,-32],[14,-32],[16,-14],[21,-4],[8,-2],[3,-12]],'#292331',2);
    shape(c,'#544454',[[8,-6],[19,-7],[25,-1],[8,0]],'#292331',2);c.restore();
    if(h.role==='Mag'||h.role==='Łucznik'){
      shape(c,gradient(c,-18,-56,18,-13,[[0,color],[.4,'#42324d'],[1,'#30263e']]),[[-15,-59],[15,-59],[13,-36],[23,-11],[-22,-11],[-13,-37]],'#282332',2);
      line(c,color,[[-18,-14],[0,-19],[19,-14]],2);
    }
    shape(c,metal,[[-17,-64],[0,-69],[17,-64],[14,-42],[0,-34],[-15,-43]],'#282333',2);
    line(c,'#e2c89d',[[-13,-57],[0,-52],[13,-57]],2);gem(c,0,-53,7,color);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      shape(c,metal,[[12,-61],[23,-66],[30,-57],[23,-49],[13,-50]],'#302635',2);
      shape(c,metal,[[19,-50],[27,-51],[28,-35],[22,-31],[17,-36]],'#302635',2);
      oval(c,'#a9877e',23,-33,5,6);c.restore();
    }
    // Front-facing anime portrait, with individually styled hair and two visible eyes.
    c.save();c.translate(0,-81);c.scale(1.17,1.17);c.translate(0,81);
    const hair=h.hair||color,style=h.style||0;
    const look=['Kael','Lyra','Elynn','Neris','Vor','Iris','Sera'].indexOf(h.name);
    const hairShade=gradient(c,-20,-104,17,-69,[[0,'#fff0cf'],[.19,hair],[.55,hair],[1,'#39243e']]);
    oval(c,'#302138',0,-81,20,23);
    if(style%3===1){
      shape(c,hairShade,[[-18,-89],[-23,-74],[-23,-57],[-12,-66],[0,-63],[16,-64],[22,-57],[21,-82],[16,-95]],'#302138',1.5);
    }
    oval(c,'#d59b83',-16,-78,4,6);oval(c,'#d59b83',16,-78,4,6);
    oval(c,gradient(c,0,-95,0,-65,[[0,'#ffe0ba'],[.65,'#efba9e'],[1,'#d89081']]),0,-80,16,19);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      if(hurt)c.translate(0,1);
      c.beginPath();c.moveTo(3,-81);c.quadraticCurveTo(8,-85,13,-81);c.quadraticCurveTo(12,-75,7,-75);c.quadraticCurveTo(3,-76,3,-81);
      c.fillStyle='#fff0d9';c.fill();c.strokeStyle='#4a2d3e';c.lineWidth=1.2;c.stroke();
      oval(c,'#392d42',8,-79,3.2,4.2);
      oval(c,gradient(c,0,-82,0,-75,[[0,'#33253c'],[.55,h.eye||color],[1,'#d6f4ce']]),8,-78.6,2.4,3.1);
      oval(c,'#2d253c',8,-79,1,2.4);oval(c,'#fff9e3',7,-81,1.3,1.3);
      const fierce=look===0||look===4,calm=look===2||look===6;
      line(c,'#543447',fierce?[[3,-85],[8,-88],[13,-89]]:calm?[[3,-87],[8,-88],[12,-87]]:[[3,-86],[8,-87],[12,-86]],1.5);
      c.restore();
    }
    c.beginPath();
    if(hurt){c.moveTo(-3,-69);c.lineTo(0,-71);c.lineTo(3,-69);}
    else if(look===0||look===4){c.moveTo(-4,-69);c.quadraticCurveTo(0,-72,4,-69);}
    else if(look===1){c.moveTo(-3,-70);c.lineTo(2,-70);}
    else if(look===2){c.moveTo(-3,-69);c.quadraticCurveTo(0,-70,3,-69);}
    else if(look===5){c.moveTo(-3,-70);c.lineTo(1,-69);c.lineTo(4,-70);}
    else{c.moveTo(-3,-70);c.quadraticCurveTo(0,-71,3,-70);}
    c.strokeStyle='#925e60';c.lineWidth=1.2;c.stroke();
    c.beginPath();c.moveTo(-18,-79);c.bezierCurveTo(-24,-96,-13,-106,0,-105);
    c.bezierCurveTo(15,-108,24,-95,18,-79);c.lineTo(13,-86);
    c.quadraticCurveTo(11,-93,5,-96);c.quadraticCurveTo(1,-88,-8,-86);
    c.lineTo(-5,-93);c.quadraticCurveTo(-12,-87,-17,-83);c.closePath();
    c.fillStyle=hairShade;c.fill();c.strokeStyle='#38283d';c.lineWidth=1.4;c.stroke();
    for(let j=0;j<4;j++){
      c.beginPath();c.moveTo(-15+j*6,-94-j*.8);c.quadraticCurveTo(-11+j*6,-102,-5+j*5,-100);
      c.strokeStyle='#fff0d066';c.lineWidth=1.4;c.stroke();
    }
    if(style%3===2){
      shape(c,hairShade,[[-16,-96],[-23,-103],[-18,-96],[-12,-99],[-8,-103]],'#38283d',1);
      gem(c,13,-94,3,color);
    }else if(h.role==='Mag'){gem(c,12,-95,3,color);}
    // Distinct accessories and silhouettes for each hero.
    if(look===1||look===3){
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        c.beginPath();c.moveTo(17,-92);c.bezierCurveTo(25,-85,16,-75,23,-64);
        c.quadraticCurveTo(15,-67,16,-76);c.quadraticCurveTo(19,-84,14,-89);
        c.fillStyle=hairShade;c.fill();c.strokeStyle='#493048';c.lineWidth=1;c.stroke();c.restore();
      }
    }else if(look===4){
      shape(c,hairShade,[[-18,-93],[-24,-104],[-13,-100],[-9,-110],[-2,-104],[4,-111],[11,-103],[18,-105],[17,-95]],'#352738',1);
    }else if(look===5){
      shape(c,hairShade,[[-17,-99],[-8,-106],[3,-104],[-2,-96],[-12,-85],[-8,-97]],'#493048',1);
    }else if(look===6){
      for(let j=0;j<5;j++)oval(c,hairShade,-17-j*.7,-73+j*3,3.8,4);
    }
    if(look===0){
      shape(c,'#7f3946',[[-19,-94],[-8,-98],[8,-98],[19,-94],[17,-90],[0,-93],[-17,-89]],'#3a283b',1);
      line(c,'#e4ad70',[[-15,-94],[0,-96],[14,-94]],1);
      shape(c,'#9f4950',[[-17,-91],[-26,-86],[-30,-73],[-20,-80],[-14,-89]],'#493044',1);
    }else if(look===1){
      line(c,'#483044',[[-17,-85],[0,-81],[17,-76]],1.6);
      shape(c,'#513346',[[3,-83],[13,-84],[14,-77],[10,-74],[4,-76]],'#2d2034',1);
      gem(c,9,-79,2,'#d8a464');
    }else if(look===2){
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.beginPath();c.ellipse(8,-79,6,5.5,0,0,Math.PI*2);
        c.fillStyle='#b8e3dd22';c.fill();c.strokeStyle='#d3b572';c.lineWidth=1.5;c.stroke();c.restore();
      }
      line(c,'#d3b572',[[-2,-80],[0,-81],[2,-80]],1.4);
    }else if(look===3){
      shape(c,'#87b6d2',[[-19,-92],[-23,-79],[-20,-65],[-16,-72],[-18,-83],[-11,-96]],'#42536e',1);
      gem(c,0,-97,4,'#a9ebff');
    }else if(look===4){
      line(c,'#b26f66',[[-12,-87],[-9,-83],[-7,-74]],1.3);
      shape(c,'#5e3a42',[[-17,-93],[-6,-101],[0,-100],[-9,-93],[-15,-88]],'#342337',1);
      for(let j=0;j<4;j++)oval(c,'#65404b',-18-j*.7,-73+j*3,3,3);
    }else if(look===5){
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.beginPath();c.arc(8,-94,5,0,Math.PI*2);
        c.fillStyle='#785ea5';c.fill();c.strokeStyle='#e7c685';c.lineWidth=1.5;c.stroke();c.restore();
      }
    }else if(look===6){
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        shape(c,'#efb89b',[[15,-82],[23,-87],[19,-77],[15,-76]],'#694153',1);
        c.restore();
      }
      for(let j=0;j<4;j++)oval(c,'#d78d73',4+j*2,-73+(j%2),.7,.7);
    }
    c.restore();
    weapon(c,h,pose);
    c.restore();
  }
  function creature(c,form,p,t,walk){
    const bone=gradient(c,-25,-90,20,0,[[0,'#e1caa0'],[.45,'#a39182'],[1,'#615268']]);
    const hide=gradient(c,-25,-85,24,0,[[0,p[4]],[.4,p[3]],[1,'#282234']]);
    const step=Math.sin(t*10)*5*walk;
    oval(c,'#100d1c99',0,1,32,5);
    if(form==='spider'){
      for(let j=0;j<4;j++)for(const side of [-1,1]){
        const yy=-12-j*6,xx=side*(15+j*2),kick=step*(j%2?1:-1);
        line(c,'#211b2a',[[side*8,yy],[xx+side*12,yy-15],[xx+side*19,0+kick]],5);
        line(c,p[4],[[side*8,yy],[xx+side*12,yy-15],[xx+side*19,0+kick]],2);
      }
      oval(c,hide,9,-30,22,17);gem(c,9,-33,8,p[2]);
      oval(c,hide,-15,-24,14,12);
      for(let j=0;j<4;j++)oval(c,p[2],-24+j*5,-27+(j%2)*3,2.4,2.4);
      shape(c,bone,[[-25,-20],[-28,-11],[-20,-18]]);
      return;
    }
    if(form==='beast'){
      for(let j=0;j<4;j++){
        const x=-19+j*13,k=step*(j%2?1:-1);
        shape(c,hide,[[x-5,-35],[x+5,-32],[x+3+k,-8],[x+8+k,-1],[x-3+k,-1],[x-7,-11]],'#282032',1.5);
      }
      shape(c,hide,[[19,-44],[35,-50],[41,-61],[41,-44],[29,-34]],'#292132',2);
      oval(c,hide,3,-39,26,17);
      shape(c,p[4],[[-19,-48],[-11,-60],[-4,-52],[4,-61],[10,-50],[17,-55],[24,-43]],'#33283c',1);
      shape(c,hide,[[-30,-53],[-29,-68],[-22,-60],[-13,-67],[-13,-50],[-18,-35],[-33,-36],[-41,-43]],'#282032',2);
      shape(c,bone,[[-37,-42],[-24,-42],[-28,-34],[-36,-37]]);
      oval(c,p[2],-28,-51,3,2);return;
    }
    if(form==='wraith'){
      c.translate(Math.sin(t*3)*2,-Math.abs(step)*.5);
      c.beginPath();c.moveTo(-14,-72);c.quadraticCurveTo(-31,-49,-22,-9);
      c.quadraticCurveTo(-10,-19,-7,0);c.quadraticCurveTo(0,-12,8,-2);
      c.quadraticCurveTo(20,-12,28,-7);c.quadraticCurveTo(17,-48,13,-73);c.closePath();
      c.fillStyle=hide;c.fill();c.strokeStyle=p[4];c.lineWidth=1.5;c.stroke();
      shape(c,hide,[[-16,-65],[-29,-55],[-33,-37],[-20,-45],[-9,-57]],'#282032',2);
      shape(c,hide,[[15,-65],[29,-55],[33,-40],[19,-44],[8,-57]],'#282032',2);
      shape(c,hide,[[-19,-80],[-11,-98],[0,-105],[14,-95],[20,-78],[10,-64],[-10,-64]],p[4],2);
      oval(c,'#21172b',0,-81,12,14);
      line(c,p[2],[[-8,-83],[-3,-80]],2.5);line(c,p[2],[[3,-80],[8,-83]],2.5);
      return;
    }
    if(form==='gargoyle'){
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        shape(c,hide,[[8,-55],[21,-87],[39,-101],[36,-79],[48,-85],[40,-61],[48,-64],[27,-42]],'#211a2c',2);
        line(c,p[4],[[10,-55],[31,-78],[39,-98]],1.5);c.restore();
      }
    }
    const skeleton=form==='skeleton',robe=form==='acolyte'||form==='archer';
    for(const side of [-1,1]){
      c.save();c.translate(side*9,-30);c.rotate(side*step*.045);c.translate(-side*9,30);
      shape(c,skeleton?bone:hide,[[side*4,-36],[side*14,-36],[side*17,-12],[side*20,-2],[side*7,-1],[side*5,-14]],'#292033',1.5);
      c.restore();
    }
    if(robe){
      shape(c,hide,[[-15,-68],[15,-68],[19,-39],[26,-9],[8,-13],[0,-8],[-25,-10],[-18,-40]],'#272033',2);
      line(c,p[2],[[-17,-18],[0,-23],[17,-18]],1.5);
    }else{
      shape(c,skeleton?'#3c3042':hide,[[-18,-66],[0,-73],[18,-66],[14,-39],[0,-33],[-14,-39]],'#292033',2);
      if(skeleton)for(let j=0;j<4;j++){
        const y=-62+j*6;line(c,bone,[[-13,y],[0,y+3],[13,y]],2.4);
      }
      else gem(c,0,-53,7,p[2]);
    }
    for(const side of [-1,1]){
      shape(c,skeleton?bone:hide,[[side*13,-63],[side*22,-67],[side*27,-49],[side*24,-34],[side*16,-37],[side*17,-49]],'#292033',1.5);
    }
    if(skeleton){
      oval(c,bone,0,-84,15,17);
      shape(c,bone,[[-11,-81],[11,-81],[9,-68],[-8,-68]],'#3a2c3b',1);
      oval(c,'#302338',-6,-85,4,4);oval(c,'#302338',6,-85,4,4);
      for(let j=-1;j<=1;j++)line(c,'#51404b',[[j*4,-75],[j*4,-70]],1);
    }else if(robe){
      shape(c,hide,[[-19,-79],[-13,-98],[0,-105],[15,-96],[20,-80],[10,-66],[-10,-66]],'#312239',2);
      oval(c,'#281b30',0,-82,11,14);line(c,p[2],[[-8,-85],[-3,-83]],2);line(c,p[2],[[3,-83],[8,-85]],2);
    }else{
      oval(c,hide,0,-82,17,20);
      for(const side of [-1,1])shape(c,bone,[[side*10,-94],[side*22,-106],[side*18,-89]],'#312437',1);
      line(c,p[2],[[-11,-84],[-4,-81]],2);line(c,p[2],[[4,-81],[11,-84]],2);
    }
    c.save();c.scale(-1,1);
    weapon(c,{role:form==='archer'?'Łucznik':form==='acolyte'?'Mag':'Wojownik',color:p[2]},0);
    c.restore();
  }
  function monster(c,x,y,boss,t,theme,scale=1,form='golem',walk=0){
    const p=palettes[theme],s=(boss?1.42:1)*scale;c.save();c.translate(x,y);c.scale(s,s);
    if(form!=='golem'){
      creature(c,form,p,t,walk);
      if(boss){
        const top=form==='beast'?-62:form==='spider'?-43:-99;
        shape(c,'#c7a466',[[-15,top],[-18,top-13],[-7,top-7],[0,top-17],[7,top-7],[18,top-13],[15,top]],'#4b3546',1.5);
        gem(c,0,top-5,5,p[2]);
      }
      c.restore();return;
    }
    oval(c,'#090a14aa',0,1,32,6);c.translate(0,Math.sin(t*2)*1.5);
    const m=gradient(c,-28,-80,20,-10,[[0,p[4]],[.4,'#4e4050'],[.7,'#292333'],[1,'#76606a']]);
    shape(c,m,[[-22,-40],[-8,-39],[-8,-9],[-14,-1],[-28,-2]],'#211a28',2);
    shape(c,m,[[4,-39],[19,-40],[21,-10],[28,-2],[10,-1]],'#211a28',2);
    shape(c,m,[[-27,-69],[-13,-78],[16,-76],[28,-61],[19,-37],[0,-30],[-21,-40]],'#221b29',3);
    shape(c,m,[[-25,-67],[-37,-63],[-40,-40],[-30,-33],[-23,-48]],'#221b29',2);
    shape(c,m,[[20,-69],[34,-65],[39,-42],[31,-33],[24,-47]],'#221b29',2);
    oval(c,'#292332',0,-82,17,17);
    shape(c,m,[[-17,-87],[-10,-99],[2,-104],[15,-96],[19,-83],[10,-73],[-11,-73]],'#241c2a',2);
    shape(c,'#241a2c',[[-13,-85],[0,-82],[13,-87],[11,-77],[-10,-76]]);
    glow(c,0,-81,17,p[2]+'88');line(c,p[2],[[-10,-82],[-3,-80]],2.5);line(c,p[2],[[3,-80],[10,-83]],2.5);
    gem(c,0,-57,8,p[2]);
    if(boss){for(let side of [-1,1]){shape(c,m,[[side*11,-94],[side*28,-108],[side*23,-89],[side*16,-85]],'#271e2c',2);}gem(c,0,-100,8,p[2]);}
    c.restore();
  }
  function effect(c,x,y,progress,type,color,fromX,fromY){
    let t=Math.max(0,Math.min(1,progress));c.save();c.globalAlpha=1-t*.55;
    if(type==='melee'){
      c.strokeStyle=color;c.lineWidth=7*(1-t)+1;c.shadowColor=color;c.shadowBlur=15;
      c.beginPath();c.arc(x,y,24+35*t,-1.7+t,1.3+t);c.stroke();
    }else if(type==='heal'){
      glow(c,x,y-35,40+20*t,color+'88');
      for(let i=0;i<5;i++){let xx=x+Math.sin(i*2.4)*20,yy=y-15-i*7-20*t;line(c,color,[[xx-4,yy],[xx+4,yy]],2);line(c,color,[[xx,yy-4],[xx,yy+4]],2);}
    }else{
      let px=fromX+(x-fromX)*t,py=fromY+(y-fromY)*t-Math.sin(t*Math.PI)*24;
      glow(c,px,py,28,color+'aa');c.shadowColor=color;c.shadowBlur=15;
      oval(c,color,px,py,8,8);oval(c,'#fff2d6',px,py,3,3);
      if(type==='ice')gem(c,px,py,11,color);
      if(type==='storm')line(c,'#eee1ff',[[px-19,py+7],[px-7,py-5],[px-4,py+3],[px+8,py-6]],2);
    }
    c.restore();
  }
  function skillEffect(c,x,y,t,id,color){
    c.save();c.globalAlpha=Math.max(0,1-t*.7);c.shadowColor=color;c.shadowBlur=14;
    if(id===0||id===4){
      for(let j=0;j<(id===4?3:2);j++){
        c.strokeStyle=color;c.lineWidth=4*(1-t)+1;c.beginPath();
        c.arc(x,y,20+t*52+j*8,-2.5+j*.35,1.3+j*.35);c.stroke();
      }
    }else if(id===1){
      glow(c,x,y,38+t*36,'#ff713b99');
      for(let j=0;j<7;j++){
        const a=j*6.28/7+t*2,xx=x+Math.cos(a)*(10+t*36),yy=y+Math.sin(a)*(8+t*22);
        shape(c,'#ff8b38',[[xx-5,yy+4],[xx-2,yy-5],[xx+2,yy-13],[xx+6,yy],[xx+3,yy+5]]);
      }
    }else if(id===3){
      for(let j=-2;j<=2;j++){
        const xx=x+j*(10+t*8),yy=y+Math.abs(j)*3;
        gem(c,xx,yy,7+(1-t)*7,'#8de6ff');
      }
    }else if(id===5){
      for(let j=-2;j<=2;j++){
        let xx=x+j*13,yy=y+Math.sin(j*3+t*18)*10;
        line(c,'#e7d0ff',[[xx-8,yy-23],[xx+4,yy-9],[xx-3,yy-2],[xx+7,yy+16]],2.5);
      }
    }else{
      const count=id===2?5:7;
      for(let j=0;j<count;j++){
        const xx=x+(j-(count-1)/2)*(8+t*8),yy=y-30+t*34;
        line(c,color,[[xx-4,yy-13],[xx,yy]],2);
        if(id===6)oval(c,'#a9ee83',xx,yy,3,5);else gem(c,xx,yy,4,'#a8f4ce');
      }
    }
    c.restore();
  }
  function spell(c,x,y,t,fx,color,fromX,fromY){
    t=Math.max(0,Math.min(1,t));
    c.save();c.globalAlpha=Math.min(1,(1-t)*4);c.shadowColor=color;c.shadowBlur=12;
    const seed=n=>Math.sin(n*78.23+fx.length*14.1)*.5+.5;
    function ring(rx,ry,col){c.beginPath();c.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),0,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=3*(1-t)+1;c.stroke();}
    function bolt(xx,yy){
      const pts=[[xx-12,0]];
      for(let j=1;j<=7;j++)pts.push([xx+(seed(j+Math.floor(t*15))-.5)*35,yy*j/7]);
      line(c,color,pts,7);line(c,'#fff6df',pts,2.4);
      for(let j=2;j<6;j+=2){
        const [bx,by]=pts[j];line(c,color,[[bx,by],[bx-18,by+10],[bx-12,by+17],[bx-30,by+29]],1.8);
      }
    }
    function crystals(){
      ring(14+t*57,4+t*11,'#b3edff');
      for(let j=0;j<7;j++){
        const xx=x+(j-3)*(8+t*4),h=(15+seed(j)*29)*Math.min(1,t*5);
        shape(c,'#71b9e8',[[xx-5,y],[xx-7,y-h*.65],[xx-2,y-h],[xx+5,y-h*.72],[xx+6,y]],'#d5f6ff',1);
        line(c,'#e4faff',[[xx-2,y-h],[xx,y]],1);
      }
    }
    function fissure(){
      ring(10+t*70,3+t*12,color);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3,dx=Math.cos(a)*t*54,dy=Math.sin(a)*t*12;
        line(c,'#382438',[[x,y],[x+dx*.5,y+dy*.2],[x+dx,y+dy]],4);
        line(c,color,[[x,y],[x+dx*.5,y+dy*.2],[x+dx,y+dy]],1.5);
      }
    }
    function arrow(ax,ay,bx,by){
      line(c,color,[[ax,ay],[bx,by]],2.5);
      const a=Math.atan2(by-ay,bx-ax);
      shape(c,'#fff0c8',[[bx,by],[bx-9*Math.cos(a-.5),by-9*Math.sin(a-.5)],[bx-9*Math.cos(a+.5),by-9*Math.sin(a+.5)]]);
    }
    if(fx==='enemyBolt'||fx==='enemyArrow'){
      const q=Math.min(1,t*1.7),px=fromX+(x-fromX)*q,py=fromY+(y-fromY)*q-Math.sin(q*Math.PI)*12;
      const dx=x-fromX,dy=y-fromY,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
      line(c,color,[[px-ux*25,py-uy*25],[px,py]],fx==='enemyBolt'?4:2.5);
      if(fx==='enemyBolt'){glow(c,px,py,12,color+'88');gem(c,px,py,5,color);}
      else shape(c,'#f2dfbe',[[px,py],[px-ux*10-uy*4,py-uy*10+ux*4],[px-ux*10+uy*4,py-uy*10-ux*4]]);
      if(q===1)ring(5+t*12,3+t*4,color);
    }else if(['lightning','chain','electric','thunder'].includes(fx)){
      ring(10+t*36,4+t*8,color);
      if(fx==='electric'){
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4+t*3;
          line(c,color,[[x+Math.cos(a)*20,y+Math.sin(a)*5],[x+Math.cos(a)*45,y-12],[x+Math.cos(a+.3)*62,y+Math.sin(a+.3)*12]],2);
        }
      }else if(t>.12){
        bolt(x,y);
        if(fx==='thunder')for(let j=0;j<2;j++)bolt(x+(j?30:-30),y-6);
        if(fx==='chain')for(let j=0;j<3;j++){
          const xx=x-35+j*35;
          line(c,'#f1e4ff',[[xx,y-22],[xx+12,y-36],[xx+17,y-18],[xx+31,y-27]],3);
        }
      }
    }else if(['iceground','icenova','blizzard','glacier'].includes(fx)){
      if(fx==='blizzard'){
        for(let j=0;j<18;j++)gem(c,x+(seed(j)-.5)*100,y-100+((t+seed(j+3))%1)*110,3+seed(j+5)*3,'#b9efff');
        ring(35+t*32,8,'#b3edff');
      }else if(fx==='glacier'){
        crystals();for(let j=0;j<4;j++){
          const xx=x-23+j*15,h=25+t*52;
          shape(c,'#7bc6ee',[[xx-10,y],[xx-8,y-h*.8],[xx,y-h],[xx+10,y-h*.6],[xx+12,y]],'#d5f6ff',1.5);
        }
      }else{crystals();if(fx==='icenova')ring(20+t*92,5+t*18,'#d7faff');}
    }else if(fx==='ringfire'){
      ring(16+t*70,5+t*16,'#ffb25d');
      for(let j=0;j<14;j++){
        const a=j*6.28/14,xx=x+Math.cos(a)*(16+t*70),yy=y+Math.sin(a)*(5+t*16);
        shape(c,'#ff8b38',[[xx-4,yy],[xx-3,yy-7-t*12],[xx+2,yy-15],[xx+5,yy]]);
      }
    }else if(fx==='meteor'){
      for(let j=0;j<5;j++){
        const q=Math.min(1,Math.max(0,t*1.6-j*.13)),xx=x-42+j*21,yy=y-110*(1-q);
        line(c,'#ff853e',[[xx-24,yy-43],[xx,yy]],6);glow(c,xx,yy,14,'#ff813b99');
        oval(c,'#ffd57b',xx,yy,6,6);if(q===1)ring(12+j*4,4+j*2,'#ff9b46');
      }
    }else if(fx==='eruption'){
      fissure();
      for(let j=0;j<5;j++){
        const xx=x+(j-2)*15,h=(20+seed(j)*45)*Math.sin(t*Math.PI);
        shape(c,'#ff8739',[[xx-7,y],[xx-3,y-h*.65],[xx+1,y-h],[xx+6,y-h*.4],[xx+8,y]]);
        line(c,'#ffdb85',[[xx,y],[xx+1,y-h*.7]],2);
      }
    }else if(fx==='fireball'){
      const px=fromX+(x-fromX)*Math.min(1,t*1.65),py=fromY+(y-fromY)*Math.min(1,t*1.65)-Math.sin(t*Math.PI)*24;
      if(t<.65){
        glow(c,px,py,22,'#ff7b32aa');oval(c,'#ff9840',px,py,9,9);oval(c,'#fff0b0',px,py,5,5);
        for(let j=0;j<8;j++)oval(c,'#ff9b46',px-j*3,py+(seed(j)-.5)*14,3,2);
      }
      if(t>.4){ring(10+t*50,4+t*12,'#ffb25d');glow(c,x,y-8,20+t*25,'#ff703b66');
        for(let j=0;j<10;j++){let a=j*.628;oval(c,'#ff9b46',x+Math.cos(a)*t*32,y+Math.sin(a)*t*20,3,3);}}
    }else if(fx==='arrowrain'||fx==='volley'){
      for(let j=0;j<(fx==='arrowrain'?9:6);j++){
        const q=Math.min(1,Math.max(0,t*1.5-j*.045)),xx=x+(j-4)*9;
        if(fx==='arrowrain')arrow(xx-12,y-90+q*90-15,xx,y-90+q*90);
        else arrow(fromX+(xx-fromX)*q-20,fromY+(y-fromY)*q-4,fromX+(xx-fromX)*q,fromY+(y-fromY)*q);
      }
    }else if(fx==='roots'){
      ring(16+t*65,5+t*12,color);
      for(let j=-3;j<=3;j++)line(c,'#9bdb78',[[x,y],[x+j*8*t,y-8*t],[x+j*15*t,y-22*t],[x+j*19*t,y-16*t]],3);
    }else if(['multishot','charged','ranged','nature'].includes(fx)){
      const count=fx==='charged'?1:fx==='arrowrain'||fx==='volley'?7:fx==='ranged'?1:5;
      for(let j=0;j<count;j++){
        const off=(j-(count-1)/2)*7,px=fromX+(x-fromX)*t,py=fromY+(y+off-fromY)*t;
        if(fx==='charged'){line(c,color,[[px-40,py-7],[px,py]],6);glow(c,px,py,12,color+'88');}
        arrow(px-23,py-4,px,py);
      }
      if(fx==='charged')glow(c,fromX,fromY,15*(1-t),'#d0ffad88');
    }else if(['quake','rupture','fury','spin'].includes(fx)){
      if(fx==='spin'||fx==='fury'){
        for(let j=0;j<(fx==='fury'?3:1);j++){
          c.strokeStyle=color;c.lineWidth=7*(1-t)+1;c.beginPath();c.arc(x,y-20,20+t*38+j*5,-2+t*5+j*.35,1+t*5+j*.35);c.stroke();
        }
      }else{
        fissure();
        if(fx==='rupture')for(let j=0;j<8;j++){
          const xx=x+(seed(j)-.5)*95,yy=y-Math.sin(t*Math.PI)*(8+seed(j+3)*32);
          shape(c,'#a18b83',[[xx-4,yy],[xx-2,yy-8],[xx+5,yy-5],[xx+4,yy+2]],'#514454',1);
        }
      }
    }else{
      c.strokeStyle=color;c.lineWidth=6*(1-t)+1;c.beginPath();c.arc(x,y-16,15+t*28,-2+t,1.3+t);c.stroke();
    }
    c.restore();
  }
  function beam(c,x,y,tx,ty,t,color){
    c.save();c.globalAlpha=Math.min(1,(1-t)*4);c.shadowColor=color;c.shadowBlur=16;
    line(c,color,[[x,y],[tx,ty]],5);line(c,'#f0ffe2',[[x,y],[tx,ty]],1.7);
    for(let j=0;j<4;j++){
      const p=(t*2+j/4)%1;oval(c,'#e7ffe0',x+(tx-x)*p,y+(ty-y)*p,2.5,2.5);
    }
    glow(c,tx,ty,16,color+'99');c.restore();
  }
  function impacts(c,points,t,fx,color){
    c.save();c.globalAlpha=Math.max(0,1-t);
    if(fx==='chain'||fx==='thunder'){
      c.shadowColor=color;c.shadowBlur=6;
      for(let j=1;j<points.length;j++){
        const [ax,ay]=points[j-1],[bx,by]=points[j];
        line(c,'#f1dcff',[[ax,ay-16],[(ax+bx)/2-5,(ay+by)/2-24],[bx,by-16]],1.8);
      }
    }
    points.forEach(([x,y],j)=>{
      const r=4+(j%3)*2+t*7;
      c.strokeStyle=color;c.lineWidth=1.5;
      c.beginPath();c.ellipse(x,y-10,r,r*.38,0,0,Math.PI*2);c.stroke();
      for(let k=0;k<3;k++){
        const a=k*2.1+j;
        line(c,color,[[x+Math.cos(a)*r*.4,y-15],[x+Math.cos(a)*r,y-17-Math.sin(a)*r]],1.3);
      }
    });c.restore();
  }
  function summon(c,x,y,id,t){
    const color=SP.summons[id].color;
    c.save();c.translate(x,y+Math.sin(t*2+id)*3);
    glow(c,0,0,25,color+'77');
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      if(id===1){
        shape(c,'#7cbde0',[[-3,0],[-19,-15],[-13,-18],[-5,-10],[2,-3]],color,1);
      }else{
        shape(c,color,[[2,-2],[9,-11],[20,-15],[15,-5],[21,-7],[12,2],[5,5]],'#d2edc5',1);
        line(c,'#ffffff88',[[7,0],[15,-9]],1);
      }
      c.restore();
    }
    if(id===2)shape(c,color,[[-5,4],[0,16],[5,4]]);
    oval(c,'#3a354d',0,0,7,9);oval(c,color,0,-1,6,8);
    oval(c,'#252536',-2,-2,1,2);oval(c,'#252536',2,-2,1,2);
    c.restore();
  }
  const glyphs={
    weapon:'<path d="M37 5 45 4 43 14 29 36 23 31Z"/><path d="m17 27 18 13-4 5-18-13Z"/><path d="m23 35 6 5-11 15-6-5Z"/><path d="m10 49 10 6-5 5-9-6Z"/>',
    offhand:'<path d="M32 7 51 15 48 36 32 53 16 36 13 15Z"/>',
    helmet:'<path d="M13 30 17 17 28 9 36 9 47 17 51 30 46 45 37 49 36 34 27 34 26 49 17 43Z"/>',
    chest:'<path d="M21 10 28 15 36 15 43 10 53 21 44 30 42 46 32 52 22 46 20 30 11 21Z"/>',
    boots:'<path d="M21 8 41 8 39 29 47 35 52 39 51 48 18 48 15 41 21 28Z"/>',
    shoulders:'<path d="M8 32 14 17 26 13 31 25 26 38 13 42Z M35 25 40 13 52 17 57 32 51 42 38 38Z"/>',
    legs:'<path d="M18 8 46 8 44 24 48 50 35 50 32 27 29 50 16 50 20 24Z"/>',
    cape:'<path d="M22 9 32 14 42 9 46 28 55 48 42 45 32 51 21 45 9 48 18 28Z"/>',
    wings:'<path d="M32 34C22 14 10 10 4 16C8 26 6 36 14 44C20 42 26 40 32 38C38 40 44 42 50 44C58 36 56 26 60 16C54 10 42 14 32 34Z"/>'
  };
  const rarityPal=[
    {main:'#c9d4e0',dark:'#788594',light:'#f5f9ff',trim:'#d9b25f'}, // Common
    {main:'#54b2ff',dark:'#2564a6',light:'#c9ecff',trim:'#f7d36b'}, // Rare
    {main:'#c278ff',dark:'#6930a3',light:'#f0d6ff',trim:'#ffe06e'}, // Epic
    {main:'#ffd34f',dark:'#b8761c',light:'#fff7bd',trim:'#fff1b0'}, // Legendary
    {main:'#ff8236',dark:'#a63a19',light:'#ffd8b0',trim:'#ffe770'}  // Unique
  ];
  function groundItem(c,x,y,item){
    const pal=rarityPal[item.rarity]||rarityPal[0];
    if(typeof Path2D==='undefined'){gem(c,x,y,8,pal.main);return;}
    c.save();c.translate(x-15,y-15);c.scale(30/64,30/64);
    c.fillStyle=pal.main;c.strokeStyle='#16181f';c.lineWidth=4;c.lineJoin='round';
    for(const match of glyphs[item.slot].matchAll(/<path d="([^"]+)"/g)){
      const path=new Path2D(match[1]);c.fill(path);c.stroke(path);
    }
    c.restore();
  }
  function itemIcon(item){
    const pal=rarityPal[item.rarity]||rarityPal[0];
    const col=SP.rarities[item.rarity].color;
    const ink='#16181f';
    const aura=item.rarity>=3?'<circle cx="32" cy="32" r="27" fill="'+col+'" opacity=".26"/><path d="M32 3 38 11 48 8 48 18 58 22 54 32 58 42 48 46 48 56 38 53 32 61 26 53 16 56 16 46 6 42 10 32 6 22 16 18 16 8 26 11Z" fill="'+col+'" opacity=".24"/>':
      item.rarity>=2?'<circle cx="32" cy="32" r="24" fill="'+col+'" opacity=".2"/>':'';
    let body='';
    if(item.slot==='weapon'){
      // Chunky cel-shaded Top Heroes broadsword!
      body=
        '<path d="M23 33 46 10 53 8 51 16 28 39Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/>'+
        '<path d="M25 35 50 10 51 14 27 38Z" fill="'+pal.light+'" opacity=".85"/>'+
        '<path d="M28 39 51 16 53 8 48 15 26 37Z" fill="'+pal.dark+'" opacity=".55"/>'+
        '<path d="M13 38 22 47 13 55 9 51Z" fill="#8f5432" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/>'+
        '<path d="M16 27 37 46 31 52 10 33Z" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/>'+
        '<circle cx="10" cy="54" r="5" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="3"/>'+
        '<circle cx="24" cy="40" r="3.6" fill="'+col+'" stroke="'+ink+'" stroke-width="1.8"/>'+
        '<circle cx="43" cy="17" r="2.2" fill="#fff" opacity=".85"/>';
    }else if(item.slot==='shoulders'){
      // Chunky layered Top Heroes cartoon pauldrons with gold trim & gems!
      body=
        '<path d="M6 34C6 18 17 12 28 16L31 32C24 41 12 43 6 34Z" fill="'+pal.dark+'" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/>'+
        '<path d="M7 28C8 16 18 12 27 16L29 26C21 33 11 35 7 28Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="2.4" stroke-linejoin="round"/>'+
        '<path d="M11 22C13 17 19 15 24 18" fill="none" stroke="'+pal.light+'" stroke-width="3" stroke-linecap="round"/>'+
        '<path d="M58 34C58 18 47 12 36 16L33 32C40 41 52 43 58 34Z" fill="'+pal.dark+'" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/>'+
        '<path d="M57 28C56 16 46 12 37 16L35 26C43 33 53 35 57 28Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="2.4" stroke-linejoin="round"/>'+
        '<path d="M53 22C51 17 45 15 40 18" fill="none" stroke="'+pal.light+'" stroke-width="3" stroke-linecap="round"/>'+
        '<path d="M14 15 11 7 20 13Z M50 15 53 7 44 13Z" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.6" stroke-linejoin="round"/>'+
        '<path d="M26 24 38 24 37 31 27 31Z" fill="#7c4b2b" stroke="'+ink+'" stroke-width="2.6"/>'+
        '<circle cx="19" cy="27" r="4" fill="'+col+'" stroke="'+ink+'" stroke-width="2"/>'+
        '<circle cx="45" cy="27" r="4" fill="'+col+'" stroke="'+ink+'" stroke-width="2"/>'+
        '<circle cx="18" cy="26" r="1.4" fill="#fff"/><circle cx="44" cy="26" r="1.4" fill="#fff"/>';
    }else if(item.slot==='offhand'){
      // Chunky riveted kite shield!
      body=
        '<path d="M32 6 52 14 49 36 32 56 15 36 12 14Z" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="3.4" stroke-linejoin="round"/>'+
        '<path d="M32 11 46 17 44 34 32 49 20 34 18 17Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="2.6" stroke-linejoin="round"/>'+
        '<path d="M32 11 46 17 44 34 32 49Z" fill="'+pal.dark+'" opacity=".42"/>'+
        '<path d="M32 20 39 29 32 39 25 29Z" fill="'+col+'" stroke="'+ink+'" stroke-width="2.4" stroke-linejoin="round"/>'+
        '<ellipse cx="25" cy="20" rx="3.5" ry="2" transform="rotate(-25 25 20)" fill="#fff" opacity=".75"/>';
    }else if(item.slot==='helmet'){
      // Chunky knight helm with plume!
      body=
        '<path d="M28 11C31 3 44 3 49 12C43 13 38 16 36 18Z" fill="#f05545" stroke="'+ink+'" stroke-width="2.8" stroke-linejoin="round"/>'+
        '<path d="M14 34C14 15 22 10 32 10C42 10 50 15 50 34L45 48 36 52 36 38 28 38 28 52 19 48Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/>'+
        '<path d="M18 30 32 34 46 30 44 38 32 41 20 38Z" fill="#2b2633" stroke="'+ink+'" stroke-width="2.2" stroke-linejoin="round"/>'+
        '<path d="M17 24C21 16 28 14 33 14" fill="none" stroke="'+pal.light+'" stroke-width="4" stroke-linecap="round"/>'+
        '<path d="M14 31 32 35 50 31" fill="none" stroke="'+pal.trim+'" stroke-width="3.2" stroke-linecap="round"/>';
    }else if(item.slot==='chest'){
      // Chunky hero breastplate!
      body=
        '<path d="M18 11 27 16 37 16 46 11 54 22 46 30 45 49 32 55 19 49 18 30 10 22Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/>'+
        '<path d="M32 16 46 11 54 22 46 30 45 49 32 55Z" fill="'+pal.dark+'" opacity=".35"/>'+
        '<rect x="19" y="39" width="26" height="6" rx="2" fill="#7c4b2b" stroke="'+ink+'" stroke-width="2.4"/>'+
        '<rect x="27" y="37" width="10" height="10" rx="2" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.2"/>'+
        '<path d="M32 20 39 27 32 35 25 27Z" fill="'+col+'" stroke="'+ink+'" stroke-width="2.2"/>'+
        '<path d="M21 20 26 24" stroke="'+pal.light+'" stroke-width="3.2" stroke-linecap="round"/>';
    }else if(item.slot==='boots'){
      // Chunky sturdy cartoon RPG boots!
      body=
        '<path d="M19 10 38 10 37 31 48 37C52 39 53 46 49 50L16 50C13 46 14 39 18 34Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/>'+
        '<rect x="17" y="10" width="23" height="9" rx="3" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.8"/>'+
        '<rect x="15" y="45" width="36" height="7" rx="3" fill="#42322d" stroke="'+ink+'" stroke-width="2.6"/>'+
        '<path d="M22 25 34 25" stroke="'+pal.dark+'" stroke-width="3.5" stroke-linecap="round"/>'+
        '<circle cx="28" cy="25" r="3" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="1.6"/>'+
        '<ellipse cx="42" cy="40" rx="4" ry="2" fill="'+pal.light+'" opacity=".7"/>';
    }else if(item.slot==='legs'){
      // Chunky armored greaves/pants!
      body=
        '<path d="M17 9 47 9 45 26 49 52 36 52 32 29 28 52 15 52 19 26Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/>'+
        '<rect x="16" y="9" width="32" height="8" rx="2.5" fill="#7c4b2b" stroke="'+ink+'" stroke-width="2.8"/>'+
        '<rect x="27" y="8" width="10" height="10" rx="2" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.4"/>'+
        '<ellipse cx="22" cy="36" rx="5.5" ry="4.5" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.4"/>'+
        '<ellipse cx="42" cy="36" rx="5.5" ry="4.5" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.4"/>';
    }else if(item.slot==='wings'){
      // Radiant feathered fantasy wings with golden clasp!
      body=
        '<path d="M31 35C22 14 11 10 4 16C6 24 8 30 14 33C9 36 10 43 17 46C22 44 27 41 31 38Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/>'+
        '<path d="M33 35C42 14 53 10 60 16C58 24 56 30 50 33C55 36 54 43 47 46C42 44 37 41 33 38Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/>'+
        '<path d="M29 33C22 20 14 16 8 19C12 24 18 28 28 35Z" fill="'+pal.light+'" opacity=".8"/>'+
        '<path d="M35 33C42 20 50 16 56 19C52 24 46 28 36 35Z" fill="'+pal.light+'" opacity=".8"/>'+
        '<path d="M12 26 24 34M14 37 26 37M52 26 40 34M50 37 38 37" stroke="'+pal.dark+'" stroke-width="2" stroke-linecap="round" opacity=".55"/>'+
        '<circle cx="32" cy="36" r="5" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.4"/>'+
        '<circle cx="32" cy="36" r="2.2" fill="'+col+'"/>';
    }else{
      // Flowing cartoon cloak with gold clasp!
      body=
        '<path d="M20 11C26 16 38 16 44 11L55 49C47 45 39 48 32 54C25 48 17 45 9 49Z" fill="'+pal.main+'" stroke="'+ink+'" stroke-width="3.2" stroke-linejoin="round"/>'+
        '<path d="M32 15 44 11 55 49C47 45 39 48 32 54Z" fill="'+pal.dark+'" opacity=".38"/>'+
        '<path d="M20 11C25 18 39 18 44 11" fill="none" stroke="'+pal.trim+'" stroke-width="4.5" stroke-linecap="round"/>'+
        '<circle cx="22" cy="13" r="4" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.2"/>'+
        '<circle cx="42" cy="13" r="4" fill="'+pal.trim+'" stroke="'+ink+'" stroke-width="2.2"/>'+
        '<path d="M19 25 15 40" stroke="'+pal.light+'" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">'+aura+body+'</svg>';
  }
  const portraitCache=new Map();
  function portrait(canvas,h){
    canvas.width=128;canvas.height=128;
    const c=canvas.getContext('2d');
    c.fillStyle=gradient(c,0,0,128,128,[[0,'#4e3658'],[.5,'#272036'],[1,'#171522']]);c.fillRect(0,0,128,128);
    glow(c,65,56,65,h.color+'66');
    c.beginPath();c.arc(64,62,53,0,Math.PI*2);c.strokeStyle=h.color+'77';c.lineWidth=1;c.stroke();
    if(typeof SpPortraitData!=='undefined'&&SpPortraitData[h.name]&&typeof Image!=='undefined'){
      let img=portraitCache.get(h.name);
      if(!img){
        img=new Image();portraitCache.set(h.name,img);img.src=SpPortraitData[h.name];
      }
      if(img.complete&&img.naturalWidth){c.drawImage(img,0,0,128,128);return;}
      img.addEventListener('load',()=>portrait(canvas,h),{once:true});
    }
    hero(c,64,270,h,0,2.55);
  }
  const mapPoints=Array.from({length:20},(_,i)=>[100+200*(Math.floor(i/5)%2?4-i%5:i%5),55+Math.floor(i/5)*103]);
  function rarityIcon(tier){
    const pal=rarityPal[tier]||rarityPal[0];
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5 53 19 57 40 32 59 7 40 11 19Z" fill="'+pal.main+'" stroke="#16181f" stroke-width="3.2" stroke-linejoin="round"/><path d="M32 5 53 19 57 40 32 59Z" fill="'+pal.dark+'" opacity=".35"/><path d="M21 22 43 22 40 36 32 50 24 36Z" fill="'+pal.light+'" opacity=".75" stroke="#16181f" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="17" r="3.5" fill="#fff" opacity=".8"/></svg>';
  }
  function skillIcon(fx,color){
    const type=['lightning','chain','electric','thunder'].includes(fx)?'storm':
      ['iceground','icenova','blizzard','glacier'].includes(fx)?'ice':
      ['fireball','ringfire','meteor','eruption'].includes(fx)?'fire':
      ['multishot','charged','arrowrain','volley','ranged','nature','roots'].includes(fx)?'arrow':'blade';
    const paths={
      storm:'<path d="M37 4 13 35 29 33 23 60 51 24 35 26Z"/>',
      ice:'<path d="M32 4 42 23 37 52 32 60 23 43 21 21Z M17 19 23 40 14 51 8 34Z M48 14 55 35 42 49 40 28Z"/>',
      fire:'<path d="M31 4 37 20 48 13 52 34 45 51 32 60 17 51 11 36 20 19 22 33Z"/>',
      arrow:'<path d="M49 8 56 7 55 14 26 44 31 48 15 56 21 39 25 43Z M15 10 20 13 39 33 34 37 12 16Z"/>',
      blade:'<path d="M47 4 52 12 28 43 35 47 31 52 23 47 14 59 8 54 18 42 13 36 18 32 24 37Z"/>'
    };
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="'+color+'" stroke="#16181f" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">'+paths[type]+'</g></svg>';
  }
  function worldMap(canvas){
    canvas.width=1000;canvas.height=420;const c=canvas.getContext('2d'),r=rng(54);
    c.fillStyle=gradient(c,0,0,1000,420,[[0,'#262339'],[.45,'#423447'],[1,'#211d30']]);c.fillRect(0,0,1000,420);
    for(let i=0;i<350;i++){
      const x=r()*1000,y=r()*420;
      line(c,i%2?'#b98a6c22':'#bfa17e18',[[x,y],[x+5+r()*14,y-3],[x+14+r()*18,y+2]],.8);
    }
    // Mountain ranges and forests on the chart.
    for(const [cx,cy] of [[100,85],[345,83],[480,365],[720,70],[890,337]]){
      for(let j=0;j<7;j++){
        const x=cx+(j-3)*13,y=cy+r()*12,h=12+r()*24;
        shape(c,'#534253',[[x-15,y],[x,y-h],[x+17,y]],'#a38478',1);
        shape(c,'#9b7c77',[[x-7,y-h*.55],[x,y-h],[x+7,y-h*.56],[x,y-h*.67]],null);
      }
    }
    for(const [cx,cy] of [[185,355],[330,155],[515,268],[680,344],[825,155]]){
      for(let j=0;j<9;j++){
        const x=cx+(r()-.5)*60,y=cy+(r()-.5)*34;
        shape(c,'#4e4b50',[[x-5,y],[x,y-12],[x+5,y]],'#a18674',.7);
      }
    }
    c.save();c.setLineDash([6,7]);line(c,'#e1bd82',mapPoints,2.5);c.restore();
    c.strokeStyle='#ac886c';c.lineWidth=1;c.strokeRect(9,9,982,402);c.strokeRect(14,14,972,392);
    const x=946,y=359;oval(c,'#302436',x,y,22,22);
    shape(c,'#d7b77e',[[x,y-25],[x+5,y-5],[x+22,y],[x+5,y+5],[x,y+25],[x-5,y+5],[x-22,y],[x-5,y-5]],'#806253',1);
    gem(c,x,y,5,'#b67e9d');
  }
  return {background,hero,monster,effect,skillEffect,spell,beam,impacts,summon,itemIcon,groundItem,rarityIcon,skillIcon,portrait,worldMap,mapPoints,glow,gem};
})();
