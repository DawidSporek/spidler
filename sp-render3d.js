/* Articulated WebGL battlefield. All geometry is generated locally. */
const SpScene3D=(()=>{
  let gl,canvas,program,skyProgram,skyBuffer,meshes,instances,failed=false,uniforms;
  let pbrReady=false,pbrTextures=[];
  let skinQueue=[],skinMeshes={};
  const bindSkin={hips:[0,40,0],spine:[0,50,0],head:[0,74,0],
    thighL:[-7,38,0],shinL:[-7,21,0],footL:[-7,4,0],armL:[-14,70,0],foreL:[-14,53,0],handL:[-14,37,0],
    thighR:[7,38,0],shinR:[7,21,0],footR:[7,4,0],armR:[14,70,0],foreR:[14,53,0],handR:[14,37,0]};
  const sculptBind={hips:[0,34,0],spine:[0,44,0],head:[0,62,0],
    thighL:[-7,32,0],shinL:[-7,18,0],footL:[-7,4,0],armL:[-14,55,0],foreL:[-14,43,0],handL:[-14,32,0],
    thighR:[7,32,0],shinR:[7,18,0],footR:[7,4,0],armR:[14,55,0],foreR:[14,43,0],handR:[14,32,0]};
  const sculptParent={spine:'hips',head:'spine',thighL:'hips',shinL:'thighL',footL:'shinL',armL:'spine',foreL:'armL',handL:'foreL',
    thighR:'hips',shinR:'thighR',footR:'shinR',armR:'spine',foreR:'armR',handR:'foreR'};
  function skinMesh(name,asset){
    if(skinMeshes[name])return skinMeshes[name];
    if(typeof Image==='undefined'||!asset.texture)return null;
    const raw=bytes64(asset.v),dv=new DataView(raw.buffer),count=raw.length/21;
    const vertices=new Float32Array(count*19);
    for(let i=0;i<count;i++){
      const a=i*21,b=i*19;
      for(let j=0;j<3;j++){vertices[b+j]=dv.getInt16(a+j*2,true)/16;vertices[b+3+j]=dv.getInt8(a+6+j)/127;vertices[b+6+j]=1;}
      vertices[b+9]=dv.getUint16(a+9,true)/65535;vertices[b+10]=dv.getUint16(a+11,true)/65535;
      for(let j=0;j<4;j++){vertices[b+11+j]=dv.getUint8(a+13+j);vertices[b+15+j]=dv.getUint8(a+17+j)/255;}
    }
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    for(const [loc,size,offset] of [[0,3,0],[1,3,3],[7,3,6],[10,2,9],[9,4,11],[8,4,15]]){
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,76,offset*4);
    }
    const rawI=bytes64(asset.i),idx=asset.wide?new Uint32Array(rawI.buffer):new Uint16Array(rawI.buffer);
    const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
    const inst=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,inst);
    for(let j=0;j<5;j++){gl.enableVertexAttribArray(2+j);gl.vertexAttribPointer(2+j,4,gl.FLOAT,false,80,j*16);gl.vertexAttribDivisor(2+j,1);}
    const result={vao,inst,count:idx.length,type:asset.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,ready:false};
    skinMeshes[name]=result;
    const img=new Image();img.onload=()=>{
      const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);result.texture=tex;result.ready=true;
    };img.src=asset.texture;
    return result;
  }
  function loadPbr(){
    if(typeof SpPbrData==='undefined'||typeof Image==='undefined'||!gl.texImage3D)return;
    const size=512;
    try{
      for(let k=0;k<3;k++){
        const tex=gl.createTexture();pbrTextures.push(tex);gl.activeTexture(gl.TEXTURE0+k);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);
        gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,size,size,SpPbrData.length,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.REPEAT);
        gl.uniform1i(gl.getUniformLocation(program,['colorMap','normalMap','roughMap'][k]),k);
      }
      const scratch=document.createElement('canvas');scratch.width=scratch.height=size;
      const ctx=scratch.getContext('2d');let remaining=SpPbrData.length*3,failedLoad=false;
      SpPbrData.forEach((maps,layer)=>maps.forEach((src,k)=>{
        const img=new Image();
        img.onload=()=>{
          try{
            ctx.drawImage(img,0,0,size,size);gl.activeTexture(gl.TEXTURE0+k);
            gl.bindTexture(gl.TEXTURE_2D_ARRAY,pbrTextures[k]);
            gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,scratch);
          }catch(e){failedLoad=true;}
          if(--remaining===0&&!failedLoad){
            for(let j=0;j<3;j++){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D_ARRAY,pbrTextures[j]);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);}
            pbrReady=true;
          }
        };
        img.onerror=()=>{failedLoad=true;remaining--;};img.src=src;
      }));
    }catch(e){pbrReady=false;}
  }
  function surfaceFor(key){
    if(key.startsWith('world:') && typeof SpLandscape!=='undefined')return 6;
    if(key.startsWith('world:'))return ({ash:6,ruin:6,ice:1,void:1,fire:5,eclipse:1})[key.slice(6)]??1;
    const part=key.split(':').pop();
    if(['weapon','foreL','foreR','shinL','shinR','footL','footR'].includes(part))return 2;
    if(['hips','thighL','thighR'].includes(part))return 3;
    if(['spine','armL','armR'].includes(part))return 4;
    return -1;
  }
  const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  function mul(a,b){
    const c=new Float32Array(16);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];
    return c;
  }
  function tr(x,y,z){const m=I();m[12]=x;m[13]=y;m[14]=z;return m;}
  function sc(x,y,z){const m=I();m[0]=x;m[5]=y;m[10]=z;return m;}
  function rotX(a){const m=I(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m;}
  function rotY(a){const m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m;}
  function rotZ(a){const m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m;}
  const at=(m,x,y,z)=>mul(m,tr(x,y,z));
  const transform=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),scale=(a,k)=>a.map(v=>v*k);
  const norm=a=>{const d=Math.hypot(...a)||1;return scale(a,1/d);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const colors=new Map();
  function color(hex){
    if(colors.has(hex))return colors.get(hex);
    const v=parseInt(hex.slice(1,7),16),c=[((v>>16)&255)/255,((v>>8)&255)/255,(v&255)/255];
    colors.set(hex,c);return c;
  }
  function shader(type,src){
    const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function link(v,f){
    const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;
  }
  function geometry(vertices,indices,colored=false){
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    for(let j=0;j<2;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,colored?36:24,j*12);}
    if(colored){gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,3,gl.FLOAT,false,36,24);}
    const wide=indices instanceof Uint32Array;
    const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,wide?indices:new Uint16Array(indices),gl.STATIC_DRAW);
    const inst=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,inst);
    for(let j=0;j<5;j++){
      gl.enableVertexAttribArray(2+j);gl.vertexAttribPointer(2+j,4,gl.FLOAT,false,80,j*16);gl.vertexAttribDivisor(2+j,1);
    }
    return {vao,inst,colored,count:indices.length,type:wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
  }
  function sphere(){
    const v=[],idx=[],rows=9,cols=14;
    for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
      const a=y/rows*Math.PI,b=x/cols*Math.PI*2,n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];
      v.push(...n,...n);
      if(y<rows&&x<cols){const i=y*(cols+1)+x;idx.push(i,i+cols+1,i+1,i+1,i+cols+1,i+cols+2);}
    }
    return geometry(v,idx);
  }
  function cylinder(top){
    const v=[],idx=[],n=12;
    for(let j=0;j<=n;j++){
      const a=j/n*Math.PI*2,x=Math.cos(a),z=Math.sin(a),normal=norm([x,1-top,z]);
      v.push(x,-.5,z,...normal,top*x,.5,top*z,...normal);
      if(j<n){const i=j*2;idx.push(i,i+1,i+2,i+2,i+1,i+3);}
    }
    for(const [y,r,ny] of [[-.5,1,-1],[.5,top,1]]){
      const base=v.length/6;v.push(0,y,0,0,ny,0);
      for(let j=0;j<=n;j++){const a=j/n*Math.PI*2;v.push(r*Math.cos(a),y,r*Math.sin(a),0,ny,0);if(j<n)idx.push(base,base+j+1,base+j+2);}
    }
    return geometry(v,idx);
  }
  function cube(){
    const v=[],idx=[];
    const faces=[
      [[1,0,0],[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],
      [[-1,0,0],[[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]]],
      [[0,1,0],[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]],
      [[0,-1,0],[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]]],
      [[0,0,1],[[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,1]]],
      [[0,0,-1],[[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]]]
    ];
    for(const [n,pts] of faces){const b=v.length/6;for(const p of pts)v.push(...p.map(q=>q*.5),...n);idx.push(b,b+1,b+2,b,b+2,b+3);}
    return geometry(v,idx);
  }
  function init(el){
    canvas=el;
    gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
    if(!gl)throw Error('WebGL2 unavailable');
    program=link(`#version 300 es
      precision highp float;
      layout(location=0) in vec3 p; layout(location=1) in vec3 n;
      layout(location=2) in vec4 m0; layout(location=3) in vec4 m1;
      layout(location=4) in vec4 m2; layout(location=5) in vec4 m3;
      layout(location=6) in vec4 tint;
      layout(location=7) in vec3 albedo;
      layout(location=8) in vec4 skinWeight;
      layout(location=9) in vec4 skinIndex;
      layout(location=10) in vec2 skinUV;
      uniform bool useSkin;uniform mat4 skinBones[15];
      uniform float height; uniform float ground;
      out vec3 normal; out vec3 world; out vec3 localPos; out vec4 paint;out vec2 uvSkin;
      void main(){
        mat4 m=mat4(m0,m1,m2,m3);vec4 pos=vec4(p,1.);vec3 nn=n;
        if(useSkin){
          mat4 skin=skinBones[int(skinIndex.x)]*skinWeight.x+
            skinBones[int(skinIndex.y)]*skinWeight.y+skinBones[int(skinIndex.z)]*skinWeight.z+
            skinBones[int(skinIndex.w)]*skinWeight.w;
          pos=skin*pos;nn=mat3(skin)*n;
        }
        uvSkin=skinUV;
        vec4 w=m*pos;
        vec3 lens=vec3(dot(m0.xyz,m0.xyz),dot(m1.xyz,m1.xyz),dot(m2.xyz,m2.xyz));
        normal=normalize(mat3(m)*(nn/max(lens,vec3(.00001))));world=w.xyz;localPos=p;paint=vec4(tint.rgb*albedo,tint.a);
        float sy=ground+w.z*.6427876-w.y*.7660444;
        float depth=-(w.z*.7660444+w.y*.6427876)/1800.;
        gl_Position=vec4(w.x/500.-1.,1.-2.*sy/height,depth,1.);
      }`,`#version 300 es
      precision highp float;
      in vec3 normal;in vec3 world;in vec3 localPos;in vec4 paint;uniform float scroll;
      uniform int surface;uniform bool hasPbr;uniform vec3 trailColor;
      uniform bool useSkin;uniform sampler2D skinMap;in vec2 uvSkin;
      uniform highp sampler2DArray colorMap;uniform highp sampler2DArray normalMap;uniform highp sampler2DArray roughMap;
      float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float valueNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
                   mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.)),f.x),f.y);
      }
      out vec4 outColor;
      void main(){
        vec3 n=normalize(normal),l=normalize(vec3(-.45,.8,.55));
        vec3 base=useSkin?texture(skinMap,uvSkin).rgb*paint.rgb:paint.rgb;float rough=.55;
        bool leaves=surface==6 && world.y>1. && paint.g>paint.r*1.1 && paint.g>paint.b*1.02;
        if(hasPbr && surface>=0 && !leaves && !useSkin){
          bool terrain=surface==0||surface==1||surface==5||surface==6;
          int layer=surface;
          if(terrain && world.y> -1.6 && world.y<-.8)layer=0;
          else if(terrain && world.y>-.8)layer=1;
          vec3 pos=terrain?world+vec3(scroll,0.,0.):localPos;
          vec3 face=abs(normalize(cross(dFdx(pos),dFdy(pos))));
          vec2 uv=face.y>face.x&&face.y>face.z?pos.xz:(face.x>face.z?pos.zy:pos.xy);
          uv*=terrain ? .025 : .17;
          vec3 tc=vec3(uv,float(layer));
          vec3 tex=texture(colorMap,tc).rgb;
          base*=mix(vec3(1.),vec3(.55)+tex*.85,.68);
          rough=texture(roughMap,tc).r;
          vec3 bump=texture(normalMap,tc).xyz*2.-1.;
          vec3 dp1=dFdx(world),dp2=dFdy(world);
          vec2 du1=dFdx(uv),du2=dFdy(uv);
          vec3 t=normalize(dp1*du2.y-dp2*du1.y);
          vec3 b=normalize(-dp1*du2.x+dp2*du1.x);
          n=normalize(n+(.32*bump.x)*t+(.32*bump.y)*b);
        }
        float diffuse=max(dot(n,l),0.);
        float band=smoothstep(.22,.38,diffuse)*.17+smoothstep(.62,.79,diffuse)*.16;
        float light=.48+diffuse*.35+band;
        float rim=pow(1.-abs(n.z*.7+n.y*.3),3.)*.13;
        float spec=pow(max(dot(n,normalize(l+vec3(0.,.5,.86))),0.),mix(45.,9.,rough))*.20;
        vec3 lit=base*vec3(1.05,1.,.94)*light+vec3(.40,.55,.72)*rim+vec3(1.,.88,.70)*spec;
        if(surface==6 && !useSkin){
          vec2 q=vec2(world.x+scroll,world.z);
          float wash=valueNoise(q*.027)*.55+valueNoise(q*.085)*.30+valueNoise(q*.28)*.15;
          float strokes=valueNoise(q*vec2(.65,1.8));
          float aa=1.-smoothstep(.3,1.5,length(fwidth(q)));
          if(world.y< -1.85){
            float center=18.*sin(q.x*6.28318/500.);
            float width=76.+8.*sin(q.x*6.28318/250.);
            float edge=abs(q.y-center)-width+(wash-.5)*16.;
            float trail=1.-smoothstep(-2.,3.,edge);
            base=mix(base,trailColor,trail);
          }
          lit=base*(.78+.38*wash+.065*strokes*aa)*vec3(1.10,1.08,1.0)*(.72+.28*diffuse);
        }
        // Warm light across the action, with cooler tones in the distance.
        vec2 lightPos=vec2((world.x-500.)/360.,(world.z+10.)/230.);
        float pool=exp(-dot(lightPos,lightPos));
        lit*=mix(vec3(.74,.84,.95),vec3(1.16,1.05,.86),pool);
        if(surface<0||surface==2||surface==3||surface==4){
          float edge=pow(clamp(1.-abs(dot(n,normalize(vec3(0.,.6428,.766)))),0.,1.),12.);
          lit*=1.-edge*.24;
        }
        float detail=sin(localPos.x*3.1+sin(localPos.z*2.7))*sin(localPos.y*3.7+localPos.z);
        float aa=1.-smoothstep(.2,1.3,length(fwidth(localPos)));
        lit*=1.+detail*.025*aa;
        if(abs(world.y+1.)<.09||abs(world.y+2.)<.09){
          vec2 q=vec2(world.x+scroll,world.z);
          float grain=sin(q.x*1.9+sin(q.y*1.3))*sin(q.y*2.1+q.x*.4);
          float ridge=sin(q.x*.13+sin(q.y*.17)*2.)*sin(q.y*.21);
          lit*=.94+grain*.055+ridge*.10;
        }
        lit=mix(lit,paint.rgb,paint.a);
        float fog=clamp((-world.z-220.)/1400.,0.,.67);
        outColor=vec4(mix(lit,vec3(.22,.25,.35),fog),1.);
      }`);
    uniforms={height:gl.getUniformLocation(program,'height'),ground:gl.getUniformLocation(program,'ground'),scroll:gl.getUniformLocation(program,'scroll'),
      surface:gl.getUniformLocation(program,'surface'),hasPbr:gl.getUniformLocation(program,'hasPbr'),
      trailColor:gl.getUniformLocation(program,'trailColor'),
      useSkin:gl.getUniformLocation(program,'useSkin'),bones:gl.getUniformLocation(program,'skinBones[0]'),
      skinMap:gl.getUniformLocation(program,'skinMap')};
    gl.useProgram(program);gl.uniform1i(uniforms.skinMap,3);loadPbr();
    skyProgram=link(`#version 300 es
      precision highp float;layout(location=0) in vec2 p;out float y;
      void main(){y=p.y;gl_Position=vec4(p,0.,1.);}`,
      `#version 300 es
      precision highp float;in float y;uniform vec3 top;uniform vec3 horizon;out vec4 c;
      void main(){c=vec4(mix(horizon,top,smoothstep(-.4,1.,y)),1.);}`);
    skyBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    meshes={sphere:sphere(),box:cube(),cyl:cylinder(1),cone:cylinder(.12)};
    gl.vertexAttrib3f(7,1,1,1);
    canvas.addEventListener?.('webglcontextlost',e=>{e.preventDefault();failed=true;});
  }
  function put(type,m,col,emissive=0){
    const c=color(col);instances[type].push(...m,c[0],c[1],c[2],emissive);
  }
  const clipCache=new Map();
  function bytes64(encoded){
    const raw=atob(encoded),out=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
    return out;
  }
  function assetMesh(key,packed){
    if(meshes[key])return;
    const raw=bytes64(packed[0]),d=new DataView(raw.buffer),v=new Float32Array(raw.length/12*9);
    for(let i=0,j=0;i<raw.length;i+=12,j+=9){
      for(let k=0;k<3;k++)v[j+k]=d.getInt16(i+k*2,true)/16;
      for(let k=0;k<3;k++)v[j+3+k]=d.getInt8(i+6+k)/127;
      for(let k=0;k<3;k++)v[j+6+k]=d.getUint8(i+9+k)/255;
    }
    const ib=bytes64(packed[1]),indices=packed[2]?new Uint32Array(ib.buffer):new Uint16Array(ib.buffer);
    meshes[key]=geometry(v,indices,true);
  }
  function queueAsset(key,packed,m){
    assetMesh(key,packed);instances[key]??=[];put(key,m,'#ffffff');
  }
  function clipData(key,model,action){
    const id=key+':'+action;
    if(!clipCache.has(id)){
      const clip=model.clips[action]||model.clips.Idle;
      clipCache.set(id,[clip[0],new Float32Array(bytes64(clip[1]).buffer)]);
    }
    return clipCache.get(id);
  }
  function animatedAsset(key,model,root,action,phase,loop,tint=[1,1,1]){
    const [count,data]=clipData(key,model,action);
    const p=(loop?((phase%1)+1)%1:Math.max(0,Math.min(1,phase)))*(count-1);
    const a=Math.floor(p),b=Math.min(count-1,a+1),f=p-a,n=model.names.length;
    const hero=key.startsWith('heroes:')?key.slice(7):null;
    if(hero&&typeof SpSkinAssets!=='undefined'&&SpSkinAssets[hero]){
      const asset=SpSkinAssets[hero],mesh=skinMesh(hero,asset);
      if(mesh?.ready){
        const matrices=new Float32Array(15*16),posed={};
        for(let j=0;j<asset.bones.length;j++){
          const bone=asset.bones[j],index=model.names.indexOf(bone),mat=new Float32Array(16);
          if(index<0){mat.set(I());}else{
            const ai=(a*n+index)*16,bi=(b*n+index)*16;
            for(let k=0;k<16;k++)mat[k]=data[ai+k]*(1-f)+data[bi+k]*f;
            const parent=sculptParent[bone],q=sculptBind[bone];
            let joint;
            if(parent && posed[parent]){
              const pm=posed[parent].rotation,pj=posed[parent].joint,pb=sculptBind[parent];
              const d=q.map((v,k)=>v-pb[k]);
              joint=[0,1,2].map(k=>pj[k]+pm[k]*d[0]+pm[4+k]*d[1]+pm[8+k]*d[2]);
            }else joint=[0,1,2].map(k=>q[k]+mat[12+k]-bindSkin[bone][k]);
            posed[bone]={rotation:mat.slice(),joint};
            for(let k=0;k<3;k++)mat[12+k]=joint[k]-mat[k]*q[0]-mat[4+k]*q[1]-mat[8+k]*q[2];
          }
          matrices.set(mat,j*16);
        }
        skinQueue.push({mesh,root,matrices,tint});return;
      }
    }
    for(let j=0;j<n;j++){
      const mat=new Float32Array(16),ai=(a*n+j)*16,bi=(b*n+j)*16;
      for(let k=0;k<16;k++)mat[k]=data[ai+k]*(1-f)+data[bi+k]*f;
      const partName=model.names[j],partKey=key+':'+partName;
      queueAsset(partKey,model.parts[partName],mul(root,mat));
    }
  }
  function blenderWorld(theme,offset){
    const world=typeof SpLandscape!=='undefined'?SpLandscape:SpBlenderAssets.world;
    const packed=world[theme]||world.ash,first=Math.floor(offset/1000);
    for(let tile=first;tile<=first+1;tile++){
      const x=tile*1000-offset;
      const m=tile%2===0?tr(x,0,0):mul(tr(x+1000,0,0),sc(-1,1,1));
      queueAsset('world:'+theme,packed,m);
    }
  }
  function blenderCharacter(category,name,x,y,t,action,phase,loop,enemy=false,boss=false){
    const model=SpBlenderAssets[category]?.[name];if(!model)return false;
    const z=(y-319)/.6427876,sz=SpField.scaleAt(y)*(boss?1.58:1);
    const root=mul(tr(x,0,z),mul(rotY(enemy?-.9:.72),sc(sz,sz,sz)));
    part('sphere',tr(x,.12,z),0,0,0,24*sz,.32,13*sz,'#211b29');
    if(enemy && name!=='spider' && typeof SpSkinAssets!=='undefined'){
      const skin=name==='healer'?'Iris':name==='caster'?'Neris':name==='archer'?'Elynn':'Revenant';
      const rig=skin==='Iris'?'Iris':skin==='Neris'?'Neris':skin==='Elynn'?'Elynn':'Kael';
      animatedAsset('heroes:'+skin,SpBlenderAssets.heroes[rig],root,action,phase,loop,[.88,.75,.91]);
    }else animatedAsset(category+':'+name,model,root,action,phase,loop);
    return true;
  }
  function part(type,parent,x,y,z,sx,sy,sz,col,em=0,rotation=null){
    let m=at(parent,x,y,z);if(rotation)m=mul(m,rotation);
    put(type,mul(m,sc(sx,sy,sz)),col,em);
  }
  function rod(parent,a,b,r,col,type='cyl',em=0){
    const d=sub(b,a),len=Math.hypot(...d);if(len<.001)return;
    const y=norm(d),x=norm(cross(Math.abs(y[2])>.9?[1,0,0]:[0,0,1],y)),z=cross(x,y);
    const mid=scale(add(a,b),.5),m=new Float32Array([...x,0,...y,0,...z,0,...mid,1]);
    put(type,mul(m,mul(tr(0,0,0),sc(r,len,r))),col,em); // scale local Y to segment length
  }
  function jointArm(root,shoulder,elbow,hand,armor,skin){
    part('sphere',root,...shoulder,9,8,9,armor);
    rod(root,shoulder,elbow,6.8,armor);part('sphere',root,...elbow,5.5,5.5,5.5,'#645569');
    rod(root,elbow,hand,6,'#665b6d');part('sphere',root,...hand,4.7,5.4,4.7,skin);
  }
  function ik(start,goal,pole,l1,l2){
    const d=sub(goal,start),dist=Math.max(.1,Math.min(l1+l2-.05,Math.hypot(...d))),dir=norm(d);
    const along=(l1*l1-l2*l2+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,l1*l1-along*along));
    const bend=norm(sub(pole,scale(dir,dot(pole,dir))));
    return [add(start,add(scale(dir,along),scale(bend,h))),add(start,scale(dir,dist))];
  }
  function humanoid(x,groundY,h,t,motion,enemy=false,kind='',boss=false,pickup=0,walking=false,hurt=false,form=''){
    const z=(groundY-319)/.6427876,sz=(.76+(Math.max(270,Math.min(350,groundY))-270)*.0032)*(boss?1.58:1);
    const phase=motion?motion.p:0,fx=motion?.fx||'',spin=['spin','fury'].includes(fx);
    const swing=motion?Math.sin(phase*Math.PI):0,bend=pickup?Math.sin(pickup*Math.PI):0;
    const yaw=(enemy?-.9:.72)+(spin?phase*Math.PI*2:0);
    const root=mul(tr(x,0,z),mul(rotY(yaw),sc(sz,sz,sz)));
    // A flat ellipsoid supplies a contact shadow.
    part('sphere',tr(x,.12,z),0,0,0,24*sz,.32,13*sz,'#211b29');
    if(enemy&&!boss&&form==='spider'){
      const scuttle=walking?Math.sin(t*12)*.28:0,attack=motion?Math.sin(phase*Math.PI)*.35:0;
      part('sphere',root,0,22,-10,17,14,22,'#604966');
      part('sphere',root,0,21,10,14,11,13,'#79627e');
      for(const side of [-1,1]){
        for(let j=0;j<4;j++){
          const a=[side*10,20,12-j*8],k=[side*(24+j*2),28+Math.sin(j)*3,12-j*9],
            foot=[side*(31+j*2),0,19-j*12+Math.sin(t*10+j)*scuttle*9];
          rod(root,a,k,3.8,'#897086');rod(root,k,foot,2.4,'#58435b');
        }
        part('sphere',root,side*6,24,20,3,3,3,'#ff815e',.9);
        rod(root,[side*7,18,19],[side*5,12,25+attack*15],2,'#d1a293');
      }
      return;
    }
    if(enemy&&!boss&&form==='beast'){
      const step=walking?Math.sin(t*12)*5:0,lunge=motion?Math.sin(phase*Math.PI)*7:0;
      part('sphere',root,0,25,0,17,17,25,'#785360');
      part('sphere',root,0,31,20+lunge,14,13,16,'#8d6870');
      for(const side of [-1,1]){
        for(const z of [-14,13]){
          const knee=[side*13,12,z+side*step];
          rod(root,[side*11,25,z],knee,6,'#755363');
          rod(root,knee,[side*15,3,z-side*step],4.7,'#5b4253');
          part('sphere',root,side*15,3,z-side*step+3,6,4,8,'#483444');
        }
        part('cone',root,side*10,42,18+lunge,4,15,4,'#c7a28b',0,rotZ(-side*.5));
        part('sphere',root,side*7,33,32+lunge,3,3,2,'#ff815e',.9);
      }
      return;
    }
    const skin=enemy?(kind==='caster'||kind==='healer'?'#9b8ab1':'#a7a08a'):'#e9b698';
    const armor=enemy?({melee:'#705967',archer:'#75614f',caster:'#665378',healer:'#689382',boss:'#8e5861'}[kind]||'#725565'):h.color;
    const metal=enemy?'#54495b':'#756c80',trim=enemy?'#b39286':'#d7b681';
    const stride=walking?Math.sin(t*12)*.62:0;
    const crouch=Math.max(bend,hurt?.22:0);
    const hipY=42-crouch*13,lean=crouch*.45+(motion&&!spin?swing*.13:0);
    for(const side of [-1,1]){
      const thigh=mul(at(root,side*9,hipY,0),rotX(side*stride-.12-crouch*.72));
      rod(thigh,[0,0,0],[0,-19,0],6.5,metal);
      const knee=mul(at(thigh,0,-19,0),rotX(.16+crouch*1.35+Math.max(0,-side*stride)*.55));
      part('sphere',knee,0,0,0,6.6,6.6,6.6,trim);
      rod(knee,[0,0,0],[0,-18,0],5.8,metal);
      part('box',knee,0,-19,3,11,7,18,'#493847');
    }
    const body=mul(at(root,0,hipY,0),rotX(lean));
    if(enemy&&form==='gargoyle')for(const side of [-1,1]){
      const wing=mul(at(body,side*11,17,-8),rotZ(-side*.6));
      part('sphere',wing,side*14,0,-3,19,9,3,'#79576e');
      rod(wing,[0,0,0],[side*31,9,-3],3,'#a88780');
      rod(wing,[side*12,2,-2],[side*26,-10,-3],2,'#a88780');
    }
    if(enemy&&form==='wraith'){
      part('cone',body,0,-4,0,22,32,14,'#635177',0,rotX(Math.PI));
    }
    if(enemy&&form==='skeleton'){
      for(let j=0;j<3;j++)part('box',body,0,10+j*5,9,22-j*2,2,3,'#b7a89c');
    }
    part('sphere',body,0,12,0,16,19,10,armor);
    part('box',body,0,17,7,24,16,5,metal,0,rotZ(.04));
    part('sphere',body,0,18,10,4,5,2,trim,.18);
    part('cyl',body,0,1,0,14,4,9,trim);
    part('box',body,0,10,-10,25,29,3,armor,0,rotX(-.13));
    for(const side of [-1,1]){
      part('sphere',body,side*11,21,5,4,5,3,trim);
      rod(body,[side*12,24,7],[side*5,9,10],1,trim);
    }
    const head=at(body,0,43,0);
    part('sphere',head,0,0,0,15,17,14,skin);
    if(enemy){
      part('sphere',head,0,8,-2,16,12,15,metal);
      for(const side of [-1,1]){
        part('cone',head,side*13,13,0,4,14,4,trim,0,rotZ(-side*.48));
        part('sphere',head,side*6,1,12,3,3,2,'#ff815e',.8);
      }
    }else{
      const hair=h.hair||'#755047';
      part('sphere',head,0,9,-3,16,11,15,hair);
      for(let i=0;i<5;i++)part('sphere',head,-12+i*6,8-Math.sin(i*1.7+h.style)*3,10,5,7,4,hair);
      if(h.name==='Lyra'||h.name==='Neris'||h.name==='Sera'){
        for(const side of [-1,1])part('sphere',head,side*13,-2,-5,5,16,8,hair,0,rotZ(side*.12));
      }
      for(const side of [-1,1]){
        part('sphere',head,side*6,0,12,4,4.4,2,'#eee0ce');
        part('sphere',head,side*6,0,13.7,2.1,3.3,1.3,h.eye||'#64b6cd',.12);
        part('box',head,side*6,5,13,7,1.3,2,hair,0,rotZ(side*.13));
      }
      part('sphere',head,0,-8,12,3,.8,1,'#975f59');
      if(h.name==='Kael'||h.name==='Vor')part('box',head,0,10,12,25,4,4,armor);
      if(h.name==='Elynn')part('box',head,-6,1,14,7,7,2,'#423144');
      if(h.name==='Iris')for(const side of [-1,1])part('cyl',head,side*6,0,15,4,1,4,trim,0,rotX(Math.PI/2));
    }
    const bow=enemy?kind==='archer':h.role==='Łucznik',mage=enemy?['caster','healer'].includes(kind):h.role==='Mag';
    const shoulders=[[-17,24,0],[17,24,0]];
    let hands=[];
    if(bow){
      const draw=Math.min(1,swing*1.55),leftGoal=[-18,21,34];
      const [el,l]=ik(shoulders[0],leftGoal,[-1,-.2,0],19,19);
      jointArm(body,shoulders[0],el,l,armor,skin);
      const rightGoal=[-15+draw*25,22,32-draw*26];
      const [er,r]=ik(shoulders[1],rightGoal,[1,.1,-.2],19,19);
      jointArm(body,shoulders[1],er,r,armor,skin);
      const bx=l[0],by=l[1],bz=l[2],tip1=[bx,by+23,bz-8],tip2=[bx,by-23,bz-8],nock=[bx,by,bz-8-draw*24];
      rod(body,tip1,[bx,by,bz],2.2,trim);rod(body,[bx,by,bz],tip2,2.2,trim);
      rod(body,tip1,nock,.65,'#e7d2ab');rod(body,tip2,nock,.65,'#e7d2ab');
      rod(body,nock,[bx,by,bz+16],1,'#d4c3a2');
    }else{
      for(let j=0;j<2;j++){
        const side=j?1:-1,sh=shoulders[j],attack=j?swing:0;
        const upper=mul(at(I(),...sh),mul(rotZ(side*.12),rotX(-.18-attack*1.7-bend*.6)));
        const elbow=transform(upper,0,-19,0),fore=mul(upper,rotX(-.35-attack*.45));
        const hand=transform(fore,0,-18,0);
        jointArm(body,sh,elbow,hand,armor,skin);hands.push(hand);
        if(j){
          const weapon=mul(body,at(fore,0,-18,0));
          if(mage){
            rod(weapon,[0,-6,0],[0,30,0],2.1,trim);
            part('sphere',weapon,0,34,0,6,8,6,h.color||armor,.65);
          }else{
            rod(weapon,[0,-8,0],[0,10,0],2.8,'#543b38');
            part('box',weapon,0,9,0,19,4,5,trim);
            part('box',weapon,0,30,0,6,39,3,'#c6cbd6');
            part('cone',weapon,0,52,0,3.5,9,2,'#dce2e7');
          }
        }
      }
    }
  }
  const palettes={
    ash:['#342b35','#51404a','#76555a','#b37e65','#211c2c'],
    ruin:['#303448','#4c5167','#67718a','#9a9bb0','#22283a'],
    ice:['#29475a','#426d82','#78a8bd','#b8e4ed','#21384d'],
    void:['#30243e','#4e385b','#76587e','#ac82b8','#241a32'],
    fire:['#422b32','#67383a','#98513d','#d48052','#30212b'],
    eclipse:['#29233d','#43355d','#655080','#b58bc2','#211a32']
  };
  function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  const tileCache=new Map();
  function buildTile(theme,tile){
      const pal=palettes[theme]||palettes.ash,r=random((tile*8971+71)>>>0),root=I();
      const saved=instances;instances={sphere:[],box:[],cyl:[],cone:[]};
      part('box',root,500,-7,-250,1002,12,1450,pal[0]);
      // Distant ridges, crystalline peaks and ruins.
      for(let j=0;j<9;j++){
        const x=j*135+r()*60,z=-720-r()*180,high=90+r()*170;
        part('cone',root,x,high*.36-12,z,85+r()*65,high,70+r()*70,pal[1],0,rotY(r()*3));
      }
      for(let j=0;j<12;j++){
        const x=j*91+r()*35,z=-210-r()*120;
        if(j%4===0){
          part('box',root,x,33,z,24,72,25,pal[2],0,rotZ((r()-.5)*.12));
          part('box',root,x,70,z,33,8,33,pal[3]);
          if(theme==='ice'||theme==='void'||theme==='eclipse')part('cone',root,x,87,z,9,27,9,pal[3],.15);
        }else{
          for(let k=0;k<3;k++){
            const h=12+r()*37;
            part('cone',root,x+(r()-.5)*19,h*.43-4,z+(r()-.5)*18,5+r()*8,h,6+r()*7,pal[2],0,rotZ((r()-.5)*.35));
          }
        }
      }
      for(let j=0;j<110;j++){
        const x=r()*1000,z=-170+r()*570,sz=1+r()*5;
        part('sphere',root,x,-.1,z,sz,sz*.24,sz*.7,j%3?pal[1]:pal[2]);
      }
      for(let j=0;j<14;j++){
        const x=r()*1000,z=-100+r()*310;
        part('box',root,x,-.5,z,12+r()*18,1,6+r()*10,pal[1],0,rotY(r()*3));
      }
      const result=instances;instances=saved;return result;
  }
  function landscape(theme,offset,next=null,blend=0){
    const from=palettes[theme]||palettes.ash,to=next?(palettes[next]||from):from;
    const shades=from.map(color),targets=to.map(color);
    const first=Math.floor(offset/1000);
    for(let tile=first;tile<=first+1;tile++){
      const key=theme+':'+tile;
      if(!tileCache.has(key)){
        if(tileCache.size>12)tileCache.delete(tileCache.keys().next().value);
        tileCache.set(key,buildTile(theme,tile));
      }
      const data=tileCache.get(key),dx=tile*1000-offset;
      for(const type of Object.keys(instances)){
        const src=data[type],dst=instances[type];
        for(let i=0;i<src.length;i+=20){
          const shade=blend?shades.findIndex(c=>c[0]===src[i+16]&&c[1]===src[i+17]&&c[2]===src[i+18]):-1;
          for(let j=0;j<20;j++){
            let value=src[i+j]+(j===12?dx:0);
            if(shade>=0&&j>=16&&j<=18)value=value*(1-blend)+targets[shade][j-16]*blend;
            dst.push(value);
          }
        }
      }
    }
  }
  function summon3d(id,x,t){
    const h=SP.summons[id],z=(374-319)/.6427876,root=tr(x,8+Math.sin(t*3+id)*3,z);
    part('sphere',tr(x,.1,z),0,0,0,15,.3,9,'#292033');
    part('cone',root,0,2,0,7,18,7,h.color,.35,rotX(Math.PI));
    part('cone',root,0,14,0,7,13,7,h.color,.45);
    for(const side of [-1,1]){
      const wing=mul(root,rotZ(side*(.15+Math.sin(t*4+id)*.08)));
      part('sphere',wing,side*11,7,-2,10,3.5,4,h.color,.28,rotZ(side*.5));
      rod(root,[side*5,3,0],[side*17,13,-2],1.2,'#f4dbab', 'cyl',.4);
    }
  }
  function render(el,s,active,height,time,pw,ph){
    if(failed)return false;
    try{
      if(!gl)init(el);
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
      gl.viewport(0,0,pw,ph);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
      const theme=SpWorld.loc(s.stage).theme,pal=palettes[theme]||palettes.ash;
      const m=s.battle?.march;
      const next=s.phase==='march'&&s.wave===19&&s.stage+1<SpWorld.total&&m?SpWorld.loc(s.stage+1).theme:null;
      const blend=next&&next!==theme?Math.max(0,Math.min(1,(m.covered/m.distance-.15)/.85)):0;
      const skyColor=i=>color(pal[i]).map((v,j)=>v*(1-blend)+color((palettes[next]||pal)[i])[j]*blend);
      gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(skyProgram);gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
      gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      const rgb=hex=>color(hex);
      gl.uniform3fv(gl.getUniformLocation(skyProgram,'top'),skyColor(4));
      gl.uniform3fv(gl.getUniformLocation(skyProgram,'horizon'),skyColor(2));
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(program);
      gl.uniform1f(uniforms.height,height);gl.uniform1f(uniforms.ground,height*319/420);
      gl.uniform1f(uniforms.scroll,s.worldOffset||0);
      gl.uniform1i(uniforms.hasPbr,pbrReady?1:0);
      const trailColors={ash:'#a88b63',ruin:'#a58c77',ice:'#a0b7bc',void:'#887798',fire:'#a77c5e',eclipse:'#8985a7'};
      gl.uniform3fv(uniforms.trailColor,color(trailColors[theme]||trailColors.ash));
      gl.uniform1i(uniforms.useSkin,0);skinQueue=[];
      instances={sphere:[],box:[],cyl:[],cone:[]};
      if(typeof SpBlenderAssets!=='undefined')blenderWorld(theme,s.worldOffset||0);
      else landscape(theme,s.worldOffset||0,next,blend);
      const b=s.battle,f=b?.field;
      for(const id of s.team){
        if(b&&b.hp[id]<=0)continue;
        const p=f?.heroes[id]||SpField.heroHomeFor(s.team,id);
        const e=active.find(q=>q.type==='attack'&&q.hero===id);
        const motion=e?{p:Math.max(0,1-e.life/e.duration),fx:e.fx}:null;
        const pickup=s.phase==='loot'?(f?.heroPickup?.[id]||0):0,hurt=f?.heroFlinch?.[id]||0,walking=!!f?.heroMoving?.[id];
        let action='Idle',phase=time*.55,loop=true;
        if(walking){action=s.phase==='march'?'Run':'Walk';phase=time*1.35;}
        if(hurt>0){action='Hurt';phase=1-hurt/.24;loop=false;}
        if(pickup>0){action='Pickup';phase=pickup;loop=false;}
        if(motion){action=['spin','fury'].includes(motion.fx)?'Spin':e.skill?'Skill':'Attack';phase=motion.p;loop=false;}
        const drawn=typeof SpBlenderAssets!=='undefined'&&blenderCharacter('heroes',SP.heroes[id].name,p.x,p.y,time,action,phase,loop);
        if(!drawn)humanoid(p.x,p.y,SP.heroes[id],time+id,motion,false,'',false,pickup,walking,hurt>0);
      }
      s.placed.forEach((id,j)=>summon3d(id,65+j*120,time));
      if(b)for(let j=0;j<b.enemies.length;j++){
        if(b.enemies[j]<=0||(f?.spawnDelay?.[j]||0)>0)continue;
        const p=f?.enemies[j]||SpField.entry(j,b.kinds[j]==='boss');
        const hit=active.find(e=>e.type==='enemy'&&e.source===j);
        const motion=hit?{p:Math.max(0,1-hit.life/hit.duration),fx:'melee'}:null;
        const form=SpField.form(theme,j,b.kinds[j]),kind=b.kinds[j],hurt=f?.enemyFlinch?.[j]||0;
        const name=kind==='boss'?'boss':kind==='healer'?'healer':kind==='caster'?'caster':kind==='archer'?'archer':form;
        let action=f?.enemyMoving?.[j]?'Walk':'Idle',phase=time*.85+j*.17,loop=true;
        if(hurt>0){action='Hurt';phase=1-hurt/.24;loop=false;}
        if(motion){action='Attack';phase=motion.p;loop=false;}
        if(kind==='boss'&&b.bossWindup>0){action='Skill';phase=1-b.bossWindup/1.15;loop=false;}
        const drawn=typeof SpBlenderAssets!=='undefined'&&blenderCharacter('enemies',name,p.x,p.y,time,action,phase,loop,true,kind==='boss');
        if(!drawn)humanoid(p.x,p.y,{color:'#aa7869'},time+j,motion,true,kind,kind==='boss',0,!!f?.enemyMoving?.[j],hurt>0,form);
      }
      if(typeof SpBlenderAssets!=='undefined')for(const e of active.filter(q=>q.type==='death')){
        const name=e.side==='hero'?SP.heroes[e.hero].name:
          e.kind==='boss'?'boss':e.kind==='healer'?'healer':e.kind==='caster'?'caster':e.kind==='archer'?'archer':e.form;
        blenderCharacter(e.side==='hero'?'heroes':'enemies',name,e.x,e.y,time,'Death',
          Math.max(0,1-e.life/e.duration),false,e.side!=='hero',e.kind==='boss');
      }
      for(const [type,data] of Object.entries(instances)){
        if(!data.length)continue;
        gl.uniform1i(uniforms.surface,surfaceFor(type));
        const m=meshes[type];gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.inst);
        if(!m.colored)gl.vertexAttrib3f(7,1,1,1);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
        gl.drawElementsInstanced(gl.TRIANGLES,m.count,m.type,0,data.length/20);
      }
      if(skinQueue.length){
        gl.uniform1i(uniforms.useSkin,1);gl.uniform1i(uniforms.surface,-1);
        for(const {mesh,root,matrices,tint} of skinQueue){
          gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,mesh.texture);
          gl.uniformMatrix4fv(uniforms.bones,false,matrices);
          gl.bindVertexArray(mesh.vao);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.inst);
          gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...root,...tint,0]),gl.DYNAMIC_DRAW);
          gl.drawElementsInstanced(gl.TRIANGLES,mesh.count,mesh.type,0,1);
        }
        gl.uniform1i(uniforms.useSkin,0);
      }
      gl.bindVertexArray(null);return true;
    }catch(error){failed=true;console.warn('Scena 3D niedostępna',error);return false;}
  }
  return {render};
})();
