// ================= BUILDING MODELS =================
const STONE='#a39d90',DSTONE='#7b766c',WOOD='#8a5d36',DWOOD='#5c3b20',ROOF='#b8382c';
function pad(g,s){box(g,s-.15,.1,s-.15,'#8c7a5a',0,0,0);box(g,s-.45,.04,s-.45,'#a8946c',0,.1,0)}
// peças de acabamento
function porta(g,x,y,z,w,h){const D=new THREE.Group();D.position.set(x,y,z);g.add(D);box(D,w,h*.72,.07,'#5c3b20',0,0,0);const a=mk(new THREE.CylinderGeometry(w/2,w/2,.07,20),'#5c3b20',SM);a.rotation.x=Math.PI/2;a.position.set(0,h*.72,0);D.add(a);const n=7;for(let i=0;i<=n;i++){const t=i/n*Math.PI,m=box(D,w*.2,w*.17,.13,'#8d8b86',0,0,0);m.position.set(Math.cos(t)*w*.58,h*.72+Math.sin(t)*w*.58,.02);m.rotation.z=t-Math.PI/2}for(const s of[-1,1]){for(let i=0;i<4;i++)box(D,w*(i%2?.17:.23),h*.17,.13,'#8d8b86',s*w*.585,h*.18*i,.02)}for(const q of[.16,.5])box(D,w*.92,h*.06,.02,'#2c2e33',0,h*q,.04,{metalness:.7,roughness:.5});sph(D,w*.05,w*.05,.03,'#c9a13a',w*.28,h*.4,.05,{metalness:.9,roughness:.3})}
function janela(g,x,y,z,w,h,lit){const J=new THREE.Group();J.position.set(x,y,z);g.add(J);box(J,w,h,.03,lit?'#ffcf6a':'#e8b45a',0,-h/2,0,{emissive:'#ffb43a',emissiveIntensity:lit?.9:.5});box(J,w*.12,h,.05,'#3b2a1a',0,-h/2,.01);box(J,w,h*.08,.05,'#3b2a1a',0,-h*.04,.01);box(J,w*1.5,h*.17,.12,'#8d8b86',0,h*.5,.02);box(J,w*1.6,h*.15,.15,'#8d8b86',0,-h*.65,.03);for(const s of[-1,1])box(J,w*.2,h*1.02,.1,'#8d8b86',s*w*.6,-h*.51,.02)}
function quoin(g,x,z,y,h,c){const n=5,k=h/n;for(const a of[-1,1])for(const b of[-1,1])for(let i=0;i<n;i++)box(g,i%2?.2:.32,k*.94,i%2?.32:.2,c,a*(x-(i%2?.07:.13)),y+i*k,b*(z-(i%2?.13:.07)))}
function barril(g,x,y,z,k=1){const m=mk(new THREE.LatheGeometry([[0,0],[.115,0],[.15,.1],[.155,.17],[.15,.24],[.115,.34],[.1,.335],[0,.33]].map(p=>new THREE.Vector2(p[0]*k,p[1]*k)),14),'#8a5d36',SM);m.position.set(x,y,z);g.add(m);for(const h of[.07,.26])cyl(g,.146*k,.146*k,.028*k,'#3c3e44',x,y+h*k,z,14,{metalness:.75,roughness:.45})}
function caixa(g,x,y,z,s){const C=new THREE.Group();C.position.set(x,y,z);C.rotation.y=x*2.3;g.add(C);box(C,s,s,s,'#9a7550');for(const a of[-1,1])for(const b of[-1,1]){box(C,s*.14,s*1.04,s*.14,DWOOD,a*s*.47,0,b*s*.47)}for(const b of[-1,1]){box(C,s*1.02,s*.13,s*.05,DWOOD,0,0,b*s*.51);box(C,s*1.02,s*.13,s*.05,DWOOD,0,s*.89,b*s*.51)}}
function hera(g,x,y,z,ry){if(!QT)return;const P=[],N=[];for(let i=0;i<170;i++){const v=Math.random(),h=v*1.15,w=(1-v*.55)*.5,X=rnd(-w,w)+Math.sin(v*5)*.12,s=rnd(.05,.085),a=rnd(0,6.3),Z=rnd(.01,.06);for(const q of[0,2.1,4.2]){P.push(X+Math.cos(a+q)*s,h+Math.sin(a+q)*s,Z+(q?0:.03));const n=[rnd(-.3,.3),.45,.85],l=Math.hypot(...n);N.push(n[0]/l,n[1]/l,n[2]/l)}}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));const m=mk(G,'#2f5f22',{flatShading:false,roughness:.75,side:THREE.DoubleSide});m.position.set(x,y,z);m.rotation.y=ry;g.add(m)}
const MODELS={
 hall(g,l,team){pad(g,4);box(g,3.3,1.3,3.3,STONE,0,.12,0);for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){cyl(g,.42,.48,2,DSTONE,i*1.55,.12,j*1.55,8);cone(g,.55,.8,team?'#3a3f53':ROOF,i*1.55,2.12,j*1.55,8)}
  for(let i=-1.2;i<=1.2;i+=.6){box(g,.28,.3,.28,STONE,i,1.42,1.55);box(g,.28,.3,.28,STONE,i,1.42,-1.55);box(g,.28,.3,.28,STONE,1.55,1.42,i);box(g,.28,.3,.28,STONE,-1.55,1.42,i)}
  box(g,2.1,1.5,2.1,'#d8c7a5',0,1.42,0);cone(g,1.75,1.6,team?'#3a3f53':ROOF,0,2.92,0);quoin(g,1.05,1.05,1.42,1.5,'#b9a988');porta(g,0,.12,1.66,.82,1.02);for(const k of[0,1,2,3]){const a=k*Math.PI/2,R=new THREE.Group();R.rotation.y=a;g.add(R);for(const s of[-1,1]){const bt=box(R,.24,.95,.22,DSTONE,s*.95,.12,1.7);janela(R,s*.95*(k?.52:.72),.62,1.66,.2,.34,k||0)}box(R,3.36,.09,.09,'#8d8b86',0,1.3,1.66);if(k)janela(R,0,1.98,1.06,.26,.36,1)}for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){cyl(g,.52,.45,.14,'#8d8b86',i*1.55,1.98,j*1.55,16);for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;box(g,.07,.3,.07,'#17130f',i*1.55+Math.cos(a)*.42,1.15,j*1.55+Math.sin(a)*.42)}}barril(g,1.0,.12,1.86);caixa(g,-.98,.12,1.88,.24);hera(g,-1.66,.15,.5,Math.PI*1.5);
  for(const s of[-.55,.55])box(g,.26,.34,.06,'#ffcf6a',s,2,1.06,{emissive:'#ffb43a',emissiveIntensity:.9});
  cyl(g,.04,.04,1.3,'#ddd',0,4.4,0);const f=box(g,.8,.45,.03,team?'#2b2b2b':'#2d6bd6',.42,5.1,0);g.userData.flag=f;
  if(l>=3)box(g,2.2,.12,2.2,'#f5c542',0,2.9,0,{metalness:.7,roughness:.3})},
 mine(g,l){pad(g,3);const r=mk(rough(rough(new THREE.IcosahedronGeometry(1.05,QT?3:1),.22,1.7),.08,6),'#7d6e5c');r.position.set(0,.45,0);r.scale.set(1.15,.75,1.1);g.add(r);const bc=box(g,.75,.85,.3,'#120d09',0,.1,.92);box(g,.12,.95,.2,WOOD,-.42,.1,1.02);box(g,.12,.95,.2,WOOD,.42,.1,1.02);box(g,1.1,.14,.24,DWOOD,0,1.02,1.02);for(const s of[-.14,.14])box(g,.04,.04,.7,'#8a8d92',s,.12,1.2,{metalness:.8,roughness:.4});for(let i=0;i<3;i++)box(g,.42,.03,.07,DWOOD,0,.105,1.05+i*.2);caixa(g,-.95,.12,.9,.26);for(let i=0;i<6;i++)ico(g,.16,'#ffcc33',Math.cos(i)*0.8,.5+Math.sin(i*3)*.25,Math.sin(i)*.8,{emissive:'#e09a00',emissiveIntensity:.5,metalness:.6,roughness:.3});
  for(const s of[-.9,.9])box(g,.14,1.6,.14,WOOD,s,.1,-.6);box(g,2,.14,.14,WOOD,0,1.6,-.6);const w=mk(new THREE.TorusGeometry(.42,.07,6,12),'#5c3b20');w.position.set(0,1.25,-.6);g.add(w);g.userData.spin=w;
  box(g,.7,.35,.5,'#6b6b6b',.7,.12,.8,{metalness:.5});for(let i=0;i<4;i++)ico(g,.12,'#ffcc33',.55+i*.1,.55,.8,{metalness:.6,roughness:.3})},
 well(g,l){pad(g,3);cyl(g,1.05,1.15,.65,STONE,0,.1,0,10);for(let i=0;i<14;i++){const a=i/14*Math.PI*2,m=box(g,.42,.13,.24,i%2?'#8d8b86':DSTONE,Math.cos(a)*1.0,.7,Math.sin(a)*1.0);m.rotation.y=-a+Math.PI/2}barril(g,1.12,.1,1.05,.8);cyl(g,.88,.88,.08,'#c45cff',0,.68,0,10,{emissive:'#a020ff',emissiveIntensity:1.1});
  for(const a of[0,2.1,4.2])box(g,.14,1.5,.14,WOOD,Math.cos(a)*.95,.75,Math.sin(a)*.95);cone(g,1.3,.8,'#5a2c8a',0,2.2,0,6);
  const c=mk(new THREE.OctahedronGeometry(.34),'#e9b0ff',{emissive:'#b040ff',emissiveIntensity:1.4,roughness:.2});c.position.y=1.45;g.add(c);g.userData.crystal=c},
 vault(g,l){pad(g,3);box(g,2.3,1.1,2.1,'#6e5236',0,.1,0);box(g,2.42,.14,2.22,DWOOD,0,.1,0);box(g,2.42,.12,2.22,DWOOD,0,1.1,0);for(const a of[-1,1])for(const b of[-1,1])for(const y of[.12,.98])sph(g,.06,.06,.06,'#c9a13a',a*1.14,y+.05,b*1.05,{metalness:.85,roughness:.3});caixa(g,1.2,.1,1.22,.3);barril(g,-1.22,.1,1.2,.9);for(const s of[-.7,0,.7])box(g,.12,1.14,2.14,'#3a3a3a',s,.08,0,{metalness:.6});
  for(let i=0;i<7;i++)cyl(g,.22,.22,.08,'#f5c542',rnd(-.8,.8),1.2+i*.05,rnd(-.6,.6),10,{metalness:.8,roughness:.25});cone(g,.6,.5,'#f5c542',0,1.2,0,8,{metalness:.8,roughness:.25});
  box(g,.5,.5,.08,'#2a2a2a',0,.35,1.06,{metalness:.7})},
 cannon(g,l){pad(g,3);cyl(g,1.05,1.2,.55,STONE,0,.1,0,10);for(let i=0;i<10;i++){const a=i/10*Math.PI*2,m=box(g,.4,.24,.2,DSTONE,Math.cos(a)*1.0,.6,Math.sin(a)*1.0);m.rotation.y=-a+Math.PI/2}for(const[x,y,z]of[[1.12,.18,1.12],[1.28,.18,.95],[.98,.18,1.28],[1.13,.34,1.11]])sph(g,.1,.1,.1,'#2b2d31',x,y+.02,z,{metalness:.7,roughness:.4});const t=new THREE.Group();t.position.y=.65;g.add(t);
  box(t,1,.35,1.1,DWOOD,0,0,0);for(const s of[-.55,.55]){const wh=mk(new THREE.CylinderGeometry(.32,.32,.12,10),'#3b2614');wh.rotation.z=Math.PI/2;wh.position.set(s,.2,0);t.add(wh)}
  const b=mk(new THREE.CylinderGeometry(.2,.27,1.6,10),'#2b2d31',{metalness:.7,roughness:.35});b.rotation.x=Math.PI/2-.15;b.position.set(0,.55,.35);t.add(b);
  if(l>=2){const r=mk(new THREE.TorusGeometry(.24,.05,6,10),'#f5c542',{metalness:.8});r.position.set(0,.66,.95);t.add(r)}g.userData.turret=t},
 tower(g,l){pad(g,3);for(const i of[-.75,.75])for(const j of[-.75,.75])box(g,.18,2.6,.18,WOOD,i,.1,j);
  for(const k of[0,1,2,3]){const R=new THREE.Group();R.rotation.y=k*Math.PI/2;g.add(R);const a=box(R,.09,1.75,.07,DWOOD,0,.5,.78);a.rotation.z=.98;const b=box(R,.09,1.75,.07,DWOOD,0,.5,.8);b.rotation.z=-.98;box(R,1.6,.1,.1,WOOD,0,1.9,.78);const c=box(R,.08,.5,.08,DWOOD,.92,2.2,.92);c.rotation.z=-.7}for(let i=0;i<9;i++)box(g,.4,.04,.05,DWOOD,-.0,.25+i*.27,-.93);for(const s of[-.2,.2])box(g,.05,2.6,.05,WOOD,s,.1,-.93);box(g,2.1,.2,2.1,DWOOD,0,2.6,0);barril(g,.0,.1,.2,.9);caixa(g,.45,.1,.3,.28);for(const s of[-1,1]){box(g,2.1,.35,.08,WOOD,0,2.8,s*1);box(g,.08,.35,2.1,WOOD,s*1,2.8,0)}
  box(g,1.6,.06,.06,WOOD,0,1.2,.75).rotation.z=.9;cone(g,1.45,1.1,'#2f5d9a',0,3.7,0);
  const t=new THREE.Group();t.position.y=2.8;g.add(t);const aq=HERO.parada('arc');aq.scale.setScalar(1.15);t.add(aq);g.userData.turret=t},
 barracks(g,l){pad(g,3);box(g,2.46,.22,1.96,DSTONE,0,.1,0);box(g,2.4,1,1.9,'#9a7550',0,.1,0);for(const a of[-1,0,1])for(const b of[-1,1]){box(g,.12,1.02,.12,DWOOD,a*1.16,.1,b*.94);}for(const b of[-1,1])box(g,2.5,.12,.12,DWOOD,0,1.02,b*.95);const r=new THREE.Group();r.scale.z=.85;g.add(r);cone(r,1.72,1.05,ROOF,0,1.1,0,4);for(const s of[-1,1])janela(g,s*.75,.62,.96,.24,.28,0);const cd=box(g,.05,.62,.05,WOOD,-1.12,.1,1.3);cyl(g,.16,.16,.05,'#c9a774',-1.12,.62,1.28,16).rotation.x=Math.PI/2;caixa(g,1.2,.1,1.22,.26);
  porta(g,0,.1,.97,.56,.72);for(const s of[-1.3,1.3]){cyl(g,.05,.05,2.2,'#ddd',s,.1,.9);box(g,.05,.7,.4,'#d63a2a',s,1.5,1.1)}cyl(g,.3,.3,.12,'#c0c0c0',.8,.1,1.2,8,{metalness:.6})},
 gen(g,l){pad(g,3);cyl(g,1,1.15,.5,STONE,0,.1,0,8);cyl(g,.82,.9,.12,'#8d8b86',0,.6,0,16);for(let i=0;i<8;i++){const a=i/8*Math.PI*2,m=box(g,.1,.2,.05,'#7fd4ff',Math.cos(a)*1.06,.26,Math.sin(a)*1.06,{emissive:'#2aa0ff',emissiveIntensity:1.1});m.rotation.y=-a+Math.PI/2}for(const a of[0,2.1,4.2])box(g,.18,1.8,.18,'#3a3f52',Math.cos(a)*.75,.6,Math.sin(a)*.75,{metalness:.6});const c=mk(new THREE.OctahedronGeometry(.45),'#7fd4ff',{emissive:'#2aa0ff',emissiveIntensity:1.5,roughness:.2});c.position.y=1.6;g.add(c);g.userData.crystal=c;const rg=mk(new THREE.TorusGeometry(.7,.05,6,24),'#f5c542',{metalness:.8});rg.position.y=1.6;rg.rotation.x=Math.PI/2;g.add(rg);g.userData.spin=rg},
 hut(g,l){pad(g,2);box(g,1.28,.16,1.18,DSTONE,0,.1,0);box(g,1.2,.8,1.1,'#c9a774',0,.1,0);for(const a of[-1,1])for(const b of[-1,1])box(g,.1,.82,.1,DWOOD,a*.58,.1,b*.53);box(g,1.26,.08,1.16,DWOOD,0,.84,0);janela(g,.4,.5,.56,.18,.2,0);barril(g,-.72,.1,.62,.62);cone(g,1.05,.8,'#4a7bd8',0,.9,0);porta(g,-.1,.1,.57,.34,.54);box(g,.17,.62,.17,DSTONE,.35,1.0,.2);box(g,.23,.07,.23,'#8d8b86',.35,1.6,.2)},
 wall(g,l){box(g,.9,.8,.9,l>=2?'#8d8b86':'#b59a6a',0,0,0);box(g,.95,.12,.95,l>=2?'#6d6b66':'#8f7550',0,.8,0)}
};
const TYPES={
 hall:{n:'Castelo',s:4,hp:2600,mx:6,cost:{gold:1000},d:'O coração do reino. Melhorar libera novos prédios e níveis.',lim:h=>1},
 mine:{n:'Mina de Ouro',s:3,hp:640,cost:{mana:150},prod:'gold',d:'Extrai ouro continuamente.',lim:h=>1+h},
 well:{n:'Poço de Mana',s:3,hp:640,cost:{gold:150},prod:'mana',d:'Bombeia mana arcana.',lim:h=>1+h},
 vault:{n:'Cofre Real',s:3,hp:950,cost:{mana:300},d:'Aumenta o limite de ouro e mana.',lim:h=>Math.min(4,h)},
 cannon:{n:'Canhão',s:3,hp:760,cost:{gold:250},def:{rg:7,dmg:46,rate:1.15,proj:'ball'},d:'Defesa pesada contra tropas terrestres.',lim:h=>1+h},
 tower:{n:'Torre de Arqueiras',s:3,hp:660,cost:{gold:400},def:{rg:9,dmg:24,rate:.55,proj:'arrow'},d:'Longo alcance, dispara rápido.',lim:h=>Math.max(0,h)},
 barracks:{n:'Quartel',s:3,hp:820,cost:{mana:200},d:'Cada nível amplia o exército em 10.',lim:h=>Math.min(3,h)},
 gen:{n:'Gerador Arcano',s:3,hp:700,cost:{mana:400},d:'Cada nível: energia recarrega 8% mais rápido e +1 de energia máxima.',lim:h=>Math.min(2,Math.max(0,h-1)+1)},
 hut:{n:'Cabana do Construtor',s:2,hp:320,cost:{gems:120},d:'Construtores extras.',lim:h=>Math.min(3,1+Math.floor(h/2))}
};
const upCost=(t,l)=>{const c=TYPES[t].cost;const k=Object.keys(c)[0];return{[k]:Math.round(c[k]*Math.pow(l,1.7)/10)*10}};
const BP={};
function model(t,l,team){const id=t+l+(team?1:0);let p=BP[id];if(!p){const g=new THREE.Group();MODELS[t](g,l,team);const u=g.userData,keep=Object.values(u);keep.forEach(o=>o.children.length&&bake(o));bake(g,keep);p=BP[id]={g,ix:Object.entries(u).map(([k,o])=>[k,g.children.indexOf(o)])};g.userData={}}
 const g=p.g.clone();g.userData={};for(const[k,i]of p.ix)g.userData[k]=g.children[i];g.scale.setScalar(1+(l-1)*.04);return g}

// ================= TROOPS =================
const TROOPS={
 war:{n:'Guerreiro',hp:120,dmg:16,rg:.7,sp:1.7,cost:25,sp2:1,col:'#d9a441'},
 arc:{n:'Arqueira',hp:48,dmg:13,rg:3.4,sp:1.9,cost:50,sp2:1,col:'#d84f8c'},
 gia:{n:'Gigante',hp:650,dmg:22,rg:.8,sp:1.05,cost:250,sp2:5,col:'#b8733a',pref:'def'},
 mag:{n:'Mago',hp:85,dmg:50,rg:3,sp:1.5,cost:400,sp2:4,col:'#4f7bff',splash:1.3}};
const troopModel=k=>HERO.unit(k);
// capa de tecido: balança com o vento e abre quando o herói voa
const CAPEM={};
function capeMat(k,col){const id=k+col;if(CAPEM[id])return CAPEM[id];const c=document.createElement('canvas');c.width=128;c.height=192;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,192);const D=new THREE.Color(col),d2='#'+D.clone().multiplyScalar(.55).getHexString();g.addColorStop(0,col);g.addColorStop(1,d2);x.fillStyle=g;x.fillRect(0,0,128,192);
 for(let i=0;i<9;i++){x.fillStyle=i%2?'rgba(0,0,0,.10)':'rgba(255,255,255,.07)';x.fillRect(i*14.2,0,7,192)}
 const G='#f0c24a';x.strokeStyle=G;x.fillStyle=G;const star=(X,Y,r)=>{x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;x.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q)}x.closePath();x.fill()};
 if(k!=='red'&&k!=='night'){x.lineWidth=9;x.strokeRect(4,-10,120,198)}
 if(k==='royal'||k==='gold'){x.beginPath();x.moveTo(36,112);x.lineTo(32,76);x.lineTo(50,92);x.lineTo(64,68);x.lineTo(78,92);x.lineTo(96,76);x.lineTo(92,112);x.fill()}
 if(k==='hero'){x.beginPath();x.moveTo(64,66);x.quadraticCurveTo(112,60,118,92);x.quadraticCurveTo(88,88,64,122);x.quadraticCurveTo(40,88,10,92);x.quadraticCurveTo(16,60,64,66);x.fill()}
 if(k==='star'||k==='night'){x.fillStyle='#fff';for(let i=0;i<46;i++){x.globalAlpha=.35+.6*((i*37%10)/10);x.beginPath();x.arc((i*53)%128,(i*89)%192,.8+(i%3)*.7,0,7);x.fill()}x.globalAlpha=1;if(k==='star'){x.fillStyle=G;star(64,92,30)}}
 if(k==='jade'){x.beginPath();x.moveTo(64,62);x.quadraticCurveTo(104,92,64,132);x.quadraticCurveTo(24,92,64,62);x.fill()}
 if(k==='flame'){for(let i=0;i<7;i++){x.fillStyle=i%2?'#ffd24a':'#ff8a1a';x.beginPath();x.moveTo(i*18-2,192);x.quadraticCurveTo(i*18+2,150,i*18+11,118+(i*31%34));x.quadraticCurveTo(i*18+20,152,i*18+22,192);x.fill()}}
 if(k==='custom')star(64,92,26);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const m=new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:k==='gold'?.35:.78,metalness:k==='gold'?.55:0});if(k==='flame'||k==='star'){m.emissive=lin(k==='flame'?'#ff5a10':'#3a4cff');m.emissiveMap=t;m.emissiveIntensity=k==='flame'?.7:.45}return CAPEM[id]=m}
function anim(m,ph,run,dt){if(m&&m.userData.rig)HERO.step(m,ph,run,dt||.016)}
function troopIcon(k){const f=retrato(k);if(f)return `<svg viewBox="0 0 40 40"><image href="${f}" x="0" y="0" width="40" height="40"/></svg>`;const c=TROOPS[k].col;return `<svg viewBox="0 0 40 40"><circle cx="20" cy="13" r="7" fill="#f1c9a0"/><path d="M10 38 Q20 14 30 38z" fill="${c}"/>${k==='war'?'<rect x="29" y="12" width="3" height="20" fill="#ddd"/>':k==='arc'?'<path d="M30 8 Q38 20 30 32" stroke="#5c3b20" stroke-width="2.5" fill="none"/>':k==='gia'?'<rect x="6" y="18" width="28" height="6" rx="3" fill="'+c+'"/>':'<circle cx="32" cy="10" r="4" fill="#7fd4ff"/><rect x="31" y="12" width="2" height="22" fill="#5c3b20"/>'}</svg>`}

// ================= FX =================
// Partículas num desenho só (antes cada faísca era um objeto)
const fxG=new THREE.Group();scene.add(fxG);const parts=[],PG=new THREE.IcosahedronGeometry(1,0);
const PN=[260,420,700][QT],mkP=(m,n)=>{const I=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),m,n);I.frustumCulled=false;for(let i=0;i<n;i++)I.setColorAt(i,new THREE.Color(1,1,1));I.count=0;fxG.add(I);return I};
const PB=mkP(new THREE.MeshBasicMaterial({toneMapped:false}),PN),PS=mkP(new THREE.MeshStandardMaterial({transparent:true,opacity:.42,roughness:1,depthWrite:false}),120);
function part(o){if(parts.length>=PN)parts.shift();o.c=new THREE.Color(o.c).convertSRGBToLinear();parts.push(o)}
function burst(p,n,col,sp=4,life=.8,size=.15,grav=-6){for(let i=0;i<n;i++)part({p:p.clone(),v:new THREE.Vector3(rnd(-1,1),rnd(.3,1.4),rnd(-1,1)).multiplyScalar(sp),l:life*rnd(.6,1),L:life,g:grav,s:size*rnd(.6,1.4),c:col})}
function smoke(p,n=1,col='#555'){for(let i=0;i<n;i++)part({p:p.clone().add(new THREE.Vector3(rnd(-.3,.3),0,rnd(-.3,.3))),v:new THREE.Vector3(rnd(-.2,.2),rnd(1,1.8),rnd(-.2,.2)),l:1.8,L:1.8,g:0,s:.2,grow:.5,c:col})}
const _pm=new THREE.Matrix4(),BOLTS=[];
function stepFx(dt){let a=0,b=0;for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts.splice(i,1);continue}p.v.y+=p.g*dt;p.p.addScaledVector(p.v,dt);if(p.p.y<.05&&p.g<0){p.p.y=.05;p.v.multiplyScalar(.5)}const k=p.l/p.L,s=p.grow?(p.s+(1-k)*p.grow*2)*Math.min(1,k*3):p.s*Math.min(1,k*1.6);
  const I=p.grow?PS:PB,n=p.grow?b:a;if(p.grow&&n>=120)continue;I.setMatrixAt(n,_pm.makeScale(s,s,s).setPosition(p.p));I.setColorAt(n,p.c);p.grow?b++:a++}
 PB.count=a;PS.count=b;PB.visible=a>0;PS.visible=b>0;if(a){PB.instanceMatrix.needsUpdate=PB.instanceColor.needsUpdate=true}if(b){PS.instanceMatrix.needsUpdate=PS.instanceColor.needsUpdate=true}
 for(let i=BOLTS.length-1;i>=0;i--){const q=BOLTS[i];q.l-=dt;q.m.visible=Math.sin(q.l*90)>-.4;if(q.l<=0){fxG.remove(q.m);q.m.children.forEach(c=>c.geometry.dispose());BOLTS.splice(i,1)}}}
const BM=new THREE.MeshBasicMaterial({color:0xdff2ff,toneMapped:false}),BM2=new THREE.MeshBasicMaterial({color:0x4aa8ff,transparent:true,opacity:.35,depthWrite:false});
function bolt(to){const g=new THREE.Group();let a=to.clone().add(new THREE.Vector3(rnd(-1,1),9,rnd(-1,1)));for(let i=1;i<=7;i++){const b=i===7?to.clone():a.clone().lerp(to,1/(8-i)).add(new THREE.Vector3(rnd(-.45,.45),0,rnd(-.45,.45)));const L=a.distanceTo(b);for(const[r,m]of[[.045,BM],[.15,BM2]]){const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,6),m);c.position.copy(a).lerp(b,.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());g.add(c)}a=b}fxG.add(g);BOLTS.push({m:g,l:.3})}
function hpBar(w){const g=new THREE.Group();const bg=new THREE.Mesh(new THREE.PlaneGeometry(w+.08,.2),new THREE.MeshBasicMaterial({color:0x111111,depthTest:false,transparent:true,opacity:.8}));const f=new THREE.Mesh(new THREE.PlaneGeometry(w,.12),new THREE.MeshBasicMaterial({color:0x3be08b,depthTest:false,transparent:true}));f.position.z=.001;bg.renderOrder=999;f.renderOrder=1000;g.add(bg,f);g.userData={f,w};g.visible=false;return g}
function setBar(b,p,enemy){const{f,w}=b.userData;f.scale.x=Math.max(.001,p);f.position.x=-(1-p)*w/2;f.material.color.set(p<.35?0xff4a3a:enemy?0xffb33a:0x3be08b);b.visible=p<.999}
function ft(pos,txt,col){const[x,y]=scr(pos);const d=document.createElement('div');d.className='ft';d.style.left=x+'px';d.style.top=y+'px';d.style.color=col;d.textContent=txt;document.body.append(d);setTimeout(()=>d.remove(),1100)}
function scr(v){const p=v.clone().project(cam);if(p.z>1)return[-999,-999];return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight]}
function toast(t){const d=$('toast');d.textContent=t;d.style.opacity=1;clearTimeout(d._t);d._t=setTimeout(()=>d.style.opacity=0,1900)}

// ================= STATE =================
const DEF={name:null,gold:800,mana:800,gems:250,xp:0,lvl:1,tro:0,wins:0,px:0,pass:false,vip:false,claimed:[],lastDaily:0,streak:0,tickets:0,refs:0,usedRef:null,notif:false,sharedDay:0,
 en:10,enAt:Date.now(),cos:{hat:'none',outfit:'none',cape:'none',pet:'none'},owned:['none'],pvp:false,cp:0,friends:[],dmSeen:[],clan:null,isle:'',mute:false,set:{music:true,sfx:true,chat:true,filter:true,voice:true,adult:false,joy:120,jump:72},army:{war:12,arc:8,gia:1,mag:0},inbox:[{t:'Bem-vindo, comandante! 250 gemas de boas-vindas já estão no seu cofre.',d:Date.now()}],
 base:[{t:'hall',x:12,z:12,l:1},{t:'mine',x:6,z:7,l:1},{t:'well',x:19,z:7,l:1},{t:'cannon',x:12,z:5,l:1},{t:'vault',x:6,z:17,l:1},{t:'barracks',x:19,z:17,l:1},{t:'hut',x:12,z:20,l:1}],seen:Date.now(),created:Date.now(),rev:[],raidsSeen:[]};
let S;try{S=JSON.parse(localStorage.getItem('reinos2')||'null')}catch(e){}S=Object.assign(JSON.parse(JSON.stringify(DEF)),S||{});
const plain=()=>({...S,_cclId:undefined,base:S.base.map(b=>({t:b.t,x:b.x,z:b.z,l:b.l,st:b.st||0}))});
const save=()=>{S.seen=Date.now();try{localStorage.setItem('reinos2',JSON.stringify(plain()))}catch(e){}syncVillage()};
const hallL=()=>(S.base.find(b=>b.t==='hall')||{l:1}).l;
const cap=k=>1500+hallL()*1000+S.base.filter(b=>b.t==='vault').reduce((a,b)=>a+b.l*1500,0);
const armyCap=()=>20+S.base.filter(b=>b.t==='barracks').reduce((a,b)=>a+b.l*10,0);
const armyUsed=()=>Object.entries(S.army).reduce((a,[k,v])=>a+v*TROOPS[k].sp2,0);
const rate=b=>b.l*.55*(S.vip?1.25:1), store=b=>250*b.l+150;
{const el=(Date.now()-(S.seen||Date.now()))/1000;for(const b of S.base)if(TYPES[b.t].prod)b.st=Math.min(store(b),(b.st||0)+el*rate(b))}
function give(r){for(const k of['gold','mana'])if(r[k])S[k]=Math.min(cap(k),S[k]+r[k]);if(r.gems){S.gems+=r.gems;try{sfx('gem')}catch(e){}}if(r.xp)addXp(r.xp);save();hud()}
function pay(c){for(const k in c)if((S[k]||0)<c[k]){toast(k==='gems'?'Gemas insuficientes':k==='gold'?'Ouro insuficiente':'Mana insuficiente');return false}for(const k in c)S[k]-=c[k];save();hud();return true}
function addXp(x){S.xp+=x;S.px+=x;while(S.xp>=S.lvl*120){S.xp-=S.lvl*120;S.lvl++;notify('Nível '+S.lvl+' alcançado! +20 gemas e energia cheia.');S.gems+=20;S.en=Math.max(S.en,MAXE())}}
function notify(t){S.inbox.unshift({t,d:Date.now()});S.inbox=S.inbox.slice(0,40);save();hud();if(S.notif&&!NAT.on&&document.hidden)webAviso(t)}
async function webAviso(t){try{if(Notification.permission!=='granted')return;const r=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(r)r.showNotification('Ilha Wars',{body:t,icon:'/icon-192.png',badge:'/icon-192.png'});else new Notification('Ilha Wars',{body:t})}catch(e){}}
async function ligarAvisos(){let ok=false;try{ok=NAT.on?await NAT.pedirAvisos():(await Notification.requestPermission())==='granted'}catch(e){}S.notif=ok;save();if(ok)notify(NAT.on?'Avisos ligados: minas cheias, energia pronta e prêmio diário.':'Avisos ligados enquanto o jogo estiver aberto no navegador.');else toast('Avisos bloqueados. Libere nas configurações do aparelho.')}
// Ao sair do jogo, agenda os avisos no aparelho; ao voltar, cancela
function proximosAvisos(){const n=Date.now(),L=[];const pr=S.base.filter(b=>TYPES[b.t].prod);if(pr.length){const s=Math.max(...pr.map(b=>(store(b)-(b.st||0))/rate(b)));if(s>300)L.push({id:1,title:'Suas minas estão cheias!',body:'Volte para coletar o ouro e a mana antes que parem de produzir.',at:n+s*1000})}
 regen();if(S.en<MAXE())L.push({id:2,title:'Energia cheia ⚡',body:'Suas tropas estão prontas para atacar.',at:S.enAt+(MAXE()-S.en)*ENRf()});
 const d=(S.lastDaily||0)+72e6;L.push({id:3,title:'Prêmio diário liberado 🎁',body:'Seu presente de hoje está esperando em Eventos.',at:d>n+6e5?d:n+72e6});L.push({id:4,title:'Sua ilha sente sua falta',body:'Faz 3 dias que o reino está sem comandante.',at:n+3*864e5});return L}
document.addEventListener('visibilitychange',()=>{if(!NAT.on||!S.notif)return;if(document.hidden)NAT.agendar(proximosAvisos());else NAT.limpar()});
const fmt=n=>Math.floor(n).toLocaleString('pt-BR');
const CI={gold:'radial-gradient(circle at 35% 35%,#fff3b0,#f5c542 50%,#b07a10)',mana:'radial-gradient(circle at 35% 35%,#f3d0ff,#c45cff 50%,#6a1fa8)',gems:'radial-gradient(circle at 35% 35%,#d4ffe6,#3be08b 50%,#127a44)'};
const costH=c=>Object.entries(c).map(([k,v])=>`<span class="cost"><i style="background:${CI[k]}"></i>${fmt(v)}</span>`).join(' ');
const genL=()=>S.base.filter(b=>b.t==='gen').reduce((a,b)=>a+b.l,0);const MAXE=()=>10+Math.floor(S.lvl/3)+(S.vip?5:0)+genL();const ENRf=()=>Math.max(90e3,(S.vip?4:6)*60e3*(1-.08*genL()));
function regen(){const n=Date.now();if(S.en>=MAXE()){S.enAt=n;return}const E_=ENRf();const k=Math.floor((n-S.enAt)/E_);if(k>0){S.en=Math.min(MAXE(),S.en+k);S.enAt+=k*E_}}
function energyPanel(){regen();openPanel('Energia',`<p>Cada ataque gasta <b>2 de energia</b>. Ela recarrega 1 ponto a cada ${(ENRf()/60e3).toFixed(1).replace('.0','')} minutos${genL()?' (Gerador Arcano ativo)':''}, até ${MAXE()}.</p><p class="f" style="font-size:22px">⚡ ${S.en}/${MAXE()}</p><div class="cards">
 <div class="card"><h3 class="f">+5 energia</h3><button class="b g" data-e="5,30">💎 30</button></div><div class="card"><h3 class="f">Encher tudo</h3><button class="b g" data-e="99,60">💎 60</button></div><div class="card"><h3 class="f">+3 com moedas</h3><button class="b" data-e="3,g">${costH({gold:600})}</button></div><div class="card soAd"><h3 class="f">Vídeo grátis</h3><button class="b p" id="eAd">▶ +2</button></div></div>`,()=>{
 $('pB').querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const[a,c]=b.dataset.e.split(',');if(!pay(c==='g'?{gold:600}:{gems:+c}))return;S.en=Math.min(MAXE()+20,S.en+(+a===99?Math.max(0,MAXE()-S.en):+a));save();hud();energyPanel()});
 $('eAd').onclick=()=>adWatch(()=>{S.en+=2;save();hud();energyPanel()})})}
function hud(){regen();const pb=$('pvpB');if(pb){pb.textContent=S.pvp?'⚔ PvP ON':'PvP OFF';pb.className='b pvp f '+(S.pvp?'r':'d')}$('nT').textContent=S.en+'/'+MAXE();$('nB').style.width=Math.min(100,S.en/MAXE()*100)+'%';$('lvl').textContent=S.lvl;$('pn').textContent=(S.vip?'👑 ':'')+(S.name||'Visitante');$('tro').textContent='🏆 '+S.tro+' · Nv '+S.lvl;
 $('gT').textContent=fmt(S.gold);$('mT').textContent=fmt(S.mana);$('eT').textContent=fmt(S.gems);$('gB').style.width=S.gold/cap()*100+'%';$('mB').style.width=S.mana/cap()*100+'%';
 const un=S.inbox.filter(m=>!m.r).length;$('dIn').hidden=!un;$('dIn').textContent=un;$('dBell').hidden=!un;$('dBell').textContent=un;{const q=S.dq;const cl=q&&q.day===today()&&q.ids.some(k=>(q.prog[k]||0)>=MPOOL.find(x=>x[0]===k)[2]&&!q.claimed.includes(k));$('dMenu').hidden=!(Date.now()-S.lastDaily>72e6||cl);$('dEv').hidden=!(Date.now()-S.lastDaily>72e6||cl)}}

// ================= VILLAGE =================
const vRoot=new THREE.Group();scene.add(vRoot);const bRoot=new THREE.Group();scene.add(bRoot);
const wpos=(x,z,s)=>new THREE.Vector3(x+s/2-N/2,0,z+s/2-N/2);
function buildVillage(){vRoot.clear();for(const b of S.base){const s=TYPES[b.t].s;b.g=model(b.t,b.l,0);b.g.position.copy(wpos(b.x,b.z,s));b.g.userData.b=b;vRoot.add(b.g)}
 placeVHero();villagers.length=0;}
const villagers=[];
function occupied(x,z,s,skip,list=S.base){if(x<0||z<0||x+s>N||z+s>N)return true;return list.some(b=>b!==skip&&x<b.x+TYPES[b.t].s&&x+s>b.x&&z<b.z+TYPES[b.t].s&&z+s>b.z)}
let sel=null;const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.12,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;ring.visible=false;scene.add(ring);
function select(b){sel=b;const inf=$('info');if(!b){inf.hidden=true;ring.visible=false;return}const T0=TYPES[b.t],s=T0.s;ring.visible=true;ring.position.copy(b.g.position).setY(.06);ring.scale.setScalar(s*.75);
 const maxL=b.t==='hall'?T0.mx:hallL();const c=upCost(b.t,b.l+1);
 inf.innerHTML=`<div class="grow"><h3 class="f">${T0.n} · Nv ${b.l}</h3><div class="muted">${T0.d}${T0.prod?` · ${(rate(b)*60).toFixed(0)}/min · ${fmt(b.st||0)}/${store(b)}`:''}${T0.def?` · Dano ${Math.round(T0.def.dmg*(1+(b.l-1)*.25))}`:''}</div></div>
 ${T0.prod?`<button class="b g" id="iC">Coletar</button>`:''}${b.t==='barracks'?`<button class="b g" id="iT">Treinar</button>`:''}
 ${b.l<maxL?`<button class="b" id="iU">Melhorar ${costH(c)}</button>`:`<span class="muted">${b.t==='hall'?'Nível máximo':'Melhore o Castelo'}</span>`}`;inf.hidden=false;
 if($('iC'))$('iC').onclick=()=>collect(b);if($('iT'))$('iT').onclick=armyPanel;
 if($('iU'))$('iU').onclick=()=>{if(!pay(c))return;b.l++;mission('upgrade');const old=b.g;vRoot.remove(old);b.g=model(b.t,b.l,0);b.g.position.copy(old.position);b.g.userData.b=b;vRoot.add(b.g);burst(b.g.position.clone().setY(1.5),30,0xf5c542,5,1,.12);shake=.25;addXp(30+b.l*10);save();ft(b.g.position.clone().setY(3),'Nível '+b.l+'!','#f5c542');select(b)}}
function collect(b){const k=TYPES[b.t].prod,v=Math.floor(b.st||0);if(v<1)return toast('Nada para coletar ainda');const room=cap()-S[k];const got=Math.min(v,room);if(got<=0)return toast('Armazém cheio. Melhore o Cofre');b.st-=got;S[k]+=got;sfx('coin');mission('collect',got);S.px+=2;save();hud();
 burst(b.g.position.clone().setY(1.6),14,k==='gold'?0xf5c542:0xc45cff,3,.7,.1);ft(b.g.position.clone().setY(2.6),'+'+fmt(got),k==='gold'?'#f5c542':'#e3a0ff');if(sel===b)select(b)}
const bubs=$('bubs');
function updBubbles(){if(mode!=='village'){bubs.innerHTML='';return}for(const b of S.base){if(!TYPES[b.t].prod)continue;let el=b._bub;const show=(b.st||0)>=store(b)*.25;if(show&&!el){el=b._bub=document.createElement('div');el.className='bub';const c=TYPES[b.t].prod==='gold'?'#f5c542':'#c45cff';
  el.innerHTML=`<svg viewBox="0 0 40 44"><path d="M4 4h32v26H24l-4 8-4-8H4z" fill="#fff" stroke="#0005" stroke-width="2"/><circle cx="20" cy="17" r="9" fill="${c}" stroke="#0004" stroke-width="2"/></svg>`;el.onclick=()=>collect(b);bubs.append(el)}
  if(!show&&el){el.remove();b._bub=null}if(el){const[x,y]=scr(b.g.position.clone().setY(3.2));el.style.left=x+'px';el.style.top=y+'px'}}}

// placement
let placing=null;
function startPlace(t){const s=TYPES[t].s;let px=-1,pz=-1;for(let r=0;r<200&&px<0;r++){const x=Math.floor(rnd(1,N-s-1)),z=Math.floor(rnd(1,N-s-1));if(!occupied(x,z,s))[px,pz]=[x,z]}if(px<0)return toast('Sem espaço livre');
 const g=model(t,1,0);const fp=new THREE.Mesh(new THREE.PlaneGeometry(s,s),new THREE.MeshBasicMaterial({color:0x3be08b,transparent:true,opacity:.45}));fp.rotation.x=-Math.PI/2;fp.position.y=.03;g.add(fp);vRoot.add(g);
 placing={t,x:px,z:pz,g,fp,s};movePlace(px,pz);mode='place';closePanel();select(null);$('vhud').hidden=true;$('place').hidden=false;$('plN').textContent=TYPES[t].n+' · toque no mapa'}
function movePlace(x,z){const p=placing;p.x=Math.max(0,Math.min(N-p.s,x));p.z=Math.max(0,Math.min(N-p.s,z));p.g.position.copy(wpos(p.x,p.z,p.s));const bad=occupied(p.x,p.z,p.s);p.fp.material.color.set(bad?0xff4a3a:0x3be08b);$('plOk').disabled=bad}
function endPlace(ok){const p=placing;vRoot.remove(p.g);placing=null;mode='village';$('place').hidden=true;$('vhud').hidden=false;
 if(ok){if(!pay(TYPES[p.t].cost))return;const b={t:p.t,x:p.x,z:p.z,l:1,st:0};S.base.push(b);save();buildVillage();burst(wpos(b.x,b.z,p.s).setY(1),30,0xd9c08a,4,1,.14);addXp(20);toast(TYPES[p.t].n+' construído!')}}
$('plX').onclick=()=>endPlace(false);$('plOk').onclick=()=>endPlace(true);

// ================= INPUT =================
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),gp=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function ground(cx,cy){ptr.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1);ray.setFromCamera(ptr,cam);const v=new THREE.Vector3();return ray.ray.intersectPlane(gp,v)?v:null}
const P=new Map();let drag=null,pinch=null,deployT=0,deployAt=null;
const RT=new THREE.Vector3(1,0,-1).normalize(),RT0=new THREE.Vector3(1,0,-1).normalize(),FW0=new THREE.Vector3(-1,0,-1).normalize(),FW=new THREE.Vector3(-1,0,-1).normalize();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(P.size===2){const[a,b]=[...P.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:cam.zoom};drag=null;deployAt=null;return}
 drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};
 if(cam===camO&&mode==='battle'&&B&&B.sel&&B.army[B.sel]>0){deployAt=ground(e.clientX,e.clientY);deployT=0;drag.deploy=true}});
cv.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch&&P.size===2&&cam===camP){const[a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y);look.dist=Math.max(.5,Math.min(2.2,look.dist*pinch.d/d));pinch.d=d;return}
 if(pinch&&P.size===2){const[a,b]=[...P.values()];cam.zoom=Math.max(.6,Math.min(2.4,pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d));cam.updateProjectionMatrix();return}
 if(!drag)return;if(drag.deploy){deployAt=ground(e.clientX,e.clientY);return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>8)drag.moved=true;if(cam===camP){look.yaw-=dx*.0065;look.pitch=Math.max(-1.25,Math.min(1.1,look.pitch-dy*.0055));return}if(drag.moved){const k=(2*V/cam.zoom)/innerHeight;T.addScaledVector(RT,-dx*k).addScaledVector(FW,dy*k/.63);const lim=neigh.length?62:15;T.x=Math.max(-lim,Math.min(lim,T.x));T.z=Math.max(-lim,Math.min(lim,T.z))}});
function up(e){const d=drag;P.delete(e.pointerId);if(P.size<2)pinch=null;deployAt=null;if(!d||d.moved||d.deploy){drag=null;return}drag=null;tap(e.clientX,e.clientY)}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();if(cam===camP){look.dist=Math.max(.5,Math.min(2.2,look.dist*(e.deltaY>0?1.1:.9)));return}cam.zoom=Math.max(.6,Math.min(2.4,cam.zoom*(e.deltaY>0?.9:1.1)));cam.updateProjectionMatrix()},{passive:false});
function tap(x,y){$('notif').hidden=true;if(mode==='plaza')return plazaTap(x,y);if(mode==='place'){const g=ground(x,y);if(g)movePlace(Math.round(g.x+N/2-placing.s/2),Math.round(g.z+N/2-placing.s/2));return}
 if(mode==='battle'){if(B&&!B.sel)toast('Escolha uma tropa abaixo');return}
 ptr.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(ptr,cam);const hit=ray.intersectObjects(vRoot.children,true)[0];let o=hit&&hit.object;while(o&&!o.userData.b)o=o.parent;
 if(o){const b=o.userData.b;if(TYPES[b.t].prod&&(b.st||0)>=store(b)*.25)collect(b);select(b)}else select(null)}

