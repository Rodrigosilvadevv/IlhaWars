// ================= CHAT DE VOZ =================
let VOICE=null,vRoom=null,vState={peers:[],micOn:false};let vSpk=true;
function voiceTarget(){if(!VOICE||!S.set||!S.set.voice)return null;if(mode==='plaza')return room&&room.lobby?room.tipo+'-'+room.lobby:null;if(mode==='village'&&S.clan)return 'cla-'+S.clan.id;return null}
function voiceTick(){const t=voiceTarget();if(t!==vRoom){vRoom=t;if(t)VOICE.join(t).catch(()=>{});else VOICE.leave().catch(()=>{})}const g=$('voiceG');g.hidden=!VOICE||!t;if(!g.hidden){const n=vState.peers.filter(p=>p.connected).length;const mb=$('micB'),sb=$('spkB');mb.textContent=vState.micOn?'🎤':'🔇';mb.className='b f '+(vState.micOn?'g':'d');mb.title=vState.micOn?'Microfone ligado (toque para mutar)':'Microfone mudo (toque para falar)';sb.textContent=vSpk?'🔊':'🔈';sb.className='b f '+(vSpk?'g':'d');sb.title=vSpk?'Alto-falante ligado':'Alto-falante mudo';g.title=n+' na voz'}}
$('spkB').onclick=()=>{vSpk=!vSpk;if(VOICE)VOICE.setSpeaker(vSpk);voiceTick()};$('micB').onclick=async()=>{if(!VOICE)return;if(window.REINOS_CONFIG&&window.REINOS_CONFIG.VOICE_AGE_GATE&&!S.set.adult)return openPanel('Microfone','<p>O microfone é só para maiores de 18 anos. Você continua ouvindo os outros e pode usar o chat escrito.</p><p class="muted">Para liberar, vá em Configurações e confirme sua idade.</p><button class="b" id="ok">Entendi</button>',()=>$('ok').onclick=closePanel);
 try{await VOICE.setMic(!vState.micOn)}catch(e){toast('Permita o microfone no navegador para falar')}};
setInterval(()=>{try{voiceTick()}catch(e){}},1500);

// ================= CÂMERA =================
const VIS=['iso','3a','1a'],VISN={iso:'De cima','3a':'3ª pessoa','1a':'1ª pessoa'};let handK='',hand=null,camEl=null;scene.add(camP);
const heroNow=()=>mode==='plaza'?me.m:mode==='battle'?(B&&B.hero.hp>0&&!B.over?B.hero.m:null):mode==='village'?vh.m:null;
const camBtn=()=>{$('camT').textContent=VISN[S.cam||'iso'];$('mira').hidden=!(cam===camP&&S.cam==='1a')};
$('camB').onclick=()=>{S.cam=VIS[(VIS.indexOf(S.cam||'iso')+1)%3];const h=heroNow();if(h&&S.cam==='3a')look.yaw=h.rotation.y+Math.PI;look.pitch=S.cam==='1a'?-.06:-.3;save();camBtn();toast(S.cam==='iso'?'Visão de cima':VISN[S.cam]+': arraste a tela para olhar em volta')};
addEventListener('keydown',e=>{if(e.target.tagName!=='INPUT'&&!e.repeat&&e.key.toLowerCase()==='c'&&heroNow())$('camB').click()});
// braço de verdade na primeira pessoa: manga, bracelete, palma, quatro dedos com juntas e unhas, polegar e a espada
function handFor(){const k=JSON.stringify([S.name,S.cos.outfit]);if(k===handK)return hand;handK=k;if(hand)camP.remove(hand);hand=new THREE.Group();const SK='#e8b48c',SK2='#dba27a',NL='#f6d9c4',LEA='#4a2f1b',GO={flatShading:false,metalness:.9,roughness:.28},ST={flatShading:false,metalness:.85,roughness:.25};
 const of=S.cos.outfit&&COS.outfit[S.cos.outfit]&&COS.outfit[S.cos.outfit].col||hcol(S.name||'Herói'),UP=new THREE.Vector3(0,1,0),v=(x,y,z)=>new THREE.Vector3(x,y,z);
 const seg=(g,a,b,r,c)=>{const d=b.clone().sub(a),L=d.length(),m=mk(new THREE.CylinderGeometry(r*.93,r,L,12),c,SM);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(UP,d.normalize());g.add(m);sph(g,r*.98,r*.98,r*.98,c,b.x,b.y,b.z)};
 const fore=(g,s)=>{const e=v(s*.07,-.115,.34),w=v(0,-.012,.07);seg(g,v(s*.02,-.04,.13),w,.036,SK);const at=(a,b,r1,r2,c,o)=>{const A=w.clone().lerp(e,a),Q=w.clone().lerp(e,b),d=Q.clone().sub(A),m=mk(new THREE.CylinderGeometry(r2,r1,d.length(),18),c,o||SM);m.position.copy(A).lerp(Q,.5);m.quaternion.setFromUnitVectors(UP,d.normalize());g.add(m)};at(.2,.72,.043,.053,LEA);at(.19,.24,.046,.046,'#f5c542',GO);at(.68,.73,.055,.055,'#f5c542',GO);at(.7,1.5,.052,.075,of)};
 const a=new THREE.Group();fore(a,1);sph(a,.03,.048,.043,SK,.024,0,.03);sph(a,.027,.043,.03,SK,.03,0,.004);const H=v(-.006,0,-.012),R=.03;
 for(let i=0;i<4;i++){const y=.034-i*.0225,r=[.0125,.0132,.0126,.011][i],pt=t=>v(H.x+Math.cos(t)*R*1.08,y,H.z+Math.sin(t)*R*1.08);let q=v(.036,y,.012);[-.55,-1.65,-2.75,-3.75].forEach((t,n)=>{const z=pt(t);seg(a,q,z,r*(1-n*.05),n%2?SK2:SK);q=z});const u=pt(-3.6);sph(a,r*.62,r*.6,r*.35,NL,u.x-r*.55,u.y,u.z)}
 seg(a,v(.016,.03,.036),v(-.022,.05,.022),.0145,SK);seg(a,v(-.022,.05,.022),v(-.036,.053,-.012),.0132,SK);sph(a,.0075,.008,.008,NL,-.046,.055,-.012);
 const sw=new THREE.Group();sw.position.set(H.x,0,H.z);a.add(sw);cyl(sw,.015,.015,.15,LEA,0,-.085,0,14);for(let i=0;i<5;i++)cyl(sw,.0165,.0165,.004,'#7a5230',0,-.07+i*.026,0,14);sph(sw,.023,.023,.023,'#f5c542',0,-.1,0,GO);box(sw,.028,.02,.17,'#f5c542',0,.066,0,GO);sph(sw,.017,.017,.017,'#3f8cff',0,.076,0,{roughness:.1,emissive:'#2a6cff',emissiveIntensity:.6});box(sw,.009,.5,.05,'#dfe6ee',0,.085,0,ST);box(sw,.0115,.44,.012,'#8fa3b8',0,.09,0,ST);const tp=cone(sw,.0355,.07,'#dfe6ee',0,.585,0,4,ST);tp.scale.x=.18;
 const l=new THREE.Group();fore(l,-1);sph(l,.04,.02,.046,SK,0,0,.03);[-.027,-.009,.009,.026].forEach((x,i)=>{const L=[.05,.06,.057,.043][3-i],r=.0118,p0=v(x,0,-.006),p1=v(x*1.15,.004,-.006-L*.5),p2=v(x*1.25,-.002,-.006-L*.85),p3=v(x*1.3,-.01,-.006-L*1.15);seg(l,p0,p1,r,SK);seg(l,p1,p2,r*.95,SK2);seg(l,p2,p3,r*.88,SK);sph(l,r*.6,r*.3,r*.7,NL,p3.x,p3.y+r*.7,p3.z-.001)});seg(l,v(.03,0,.035),v(.058,.002,.008),.0135,SK);seg(l,v(.058,.002,.008),v(.066,-.002,-.018),.0122,SK);
 for(const g of[a,l]){bake(g);g.traverse(o=>{o.castShadow=o.receiveShadow=false;o.frustumCulled=false});hand.add(g)}hand.userData={a,l};camP.add(hand);return hand}
const roofAt=(x,z)=>{const L=mode==='battle'?B.blds:mode==='village'?S.base:[];for(const b of L){if(b.dead)continue;const p=b.p||(b.g&&b.g.position);if(!p)continue;const w=(b.s||TYPES[b.t].s)/2;if(Math.abs(x-p.x)<w&&Math.abs(z-p.z)<w)return roofOf(b)}if(Math.hypot(x,z)>14)for(const t of TREES)if(Math.abs(x-t[0])<1.25&&Math.abs(z-t[1])<1.25)return 3.2;return mode==='plaza'?Math.max(.15,groundAt(x,z)):0};
let hid=null;
function applyCam(dt,sh){const v=S.cam||'iso',h=v==='iso'?null:heroNow(),was=cam;cam=h?camP:camO;if(hid&&(hid!==h||v!=='1a')){hid.visible=true;hid=null}if(was!==cam){camBtn();sky.visible=cam===camP}$('camB').hidden=!heroNow();
 if(!h){RT.copy(RT0);FW.copy(FW0);if(hand)hand.visible=false;camO.position.copy(T).add(OFF).add(sh);camO.lookAt(T.clone().add(sh));return}
 const sc=h.scale.y,p=h.position;T.set(p.x,0,p.z);const cy=Math.cos(look.yaw),sy=Math.sin(look.yaw);FW.set(-sy,0,-cy);RT.set(cy,0,-sy);const first=v==='1a';
 const dir=new THREE.Vector3(-sy*Math.cos(look.pitch),Math.sin(look.pitch),-cy*Math.cos(look.pitch)),run=h.userData.runN;
 if(first){hid=h;h.visible=false;h.rotation.y=look.yaw+Math.PI;look.bob+=dt*(run?11:0);const bob=run&&!h.userData.fly?Math.sin(look.bob*2)*.02*sc:0;camP.position.set(p.x,p.y+.7*sc+bob,p.z).add(sh.clone().multiplyScalar(.3));
  const H=handFor(),a=H.userData.a,sw=h.userData.swing>0;H.visible=true;const fl=!!h.userData.fly,w=Math.min(1,dt*18),bx=Math.sin(look.bob)*.014,by=Math.abs(Math.cos(look.bob))*.014,u=H.userData;u.r=u.r===undefined?-.42:u.r+((sw?-1.75:fl?-.75:-.42)-u.r)*w;a.position.set(.125+bx-(sw?.06:0),-.165+by+Math.sin(uT.value*1.6)*.003,-.42-(sw?.1:0));a.rotation.set(u.r,-.12,.2+(sw?.35:0));u.l.visible=fl;u.l.position.set(-.24+bx,-.2+by+Math.sin(uT.value*2.4)*.006,-.46);u.l.rotation.set(.22,.18,-.12)}
 else{if(hand)hand.visible=false;const D=3.3*sc*look.dist,f=new THREE.Vector3(p.x,p.y+.78*sc,p.z).addScaledVector(RT,.22*sc);let d=.6;for(;d<D;d+=.3){const x=f.x-dir.x*d,y=f.y-dir.y*d,z=f.z-dir.z*d;if(y<Math.max(.35,roofAt(x,z)+.25))break}d=Math.min(d,D)-.15;look.d=look.d===undefined?d:d<look.d?d:look.d+(d-look.d)*Math.min(1,dt*4);camP.position.copy(f).addScaledVector(dir,-look.d).add(sh)}
 camP.lookAt(camP.position.clone().add(dir));camP.updateMatrixWorld();sky.position.set(camP.position.x,0,camP.position.z)}

// ================= LOOP =================
let last=performance.now(),acc=0;
// Mede a fluidez o tempo todo e alivia o gráfico sozinho se o aparelho pesar
let qN=0,qS=0,qL=0,fr=0,skS=QT>1?1:2;function qWatch(now){if(!qS||document.hidden){qS=now;qN=0;return}qN++;const e=now-qS;if(e<3000)return;const fps=qN*1000/e;qS=now;qN=0;if(e>6000||fps>=40||qL>=4||performance.now()<5000)return;qL++;
 if(qL===1)R.setPixelRatio(Math.min(R.getPixelRatio(),1.5));if(qL===2){skS=3;R.setPixelRatio(Math.min(R.getPixelRatio(),1.25))}if(qL===3){R.setPixelRatio(1);sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}if(qL===4){skS=6;R.setPixelRatio(.8)}resize()}
document.addEventListener('visibilitychange',()=>{qS=0;last=performance.now()});
function loop(now){qWatch(now);const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000;
 if(mode!=='battle'&&mode!=='plaza'){for(const b of S.base){if(TYPES[b.t].prod)b.st=Math.min(store(b),(b.st||0)+dt*rate(b));const u=b.g&&b.g.userData;if(!u)continue;if(u.spin)u.spin.rotation.z+=dt*2;if(u.crystal){u.crystal.rotation.y+=dt*1.5;u.crystal.position.y=1.45+Math.sin(t*2)*.12}if(u.turret)u.turret.rotation.y=Math.sin(t*.4+b.x)*1.2;if(u.flag)u.flag.rotation.y=Math.sin(t*3)*.25}
  for(const v of villagers){const d=v.to.clone().sub(v.m.position);if(d.length()<.2)v.to.set(rnd(-11,11),0,rnd(-11,11));else{d.normalize();v.m.position.addScaledVector(d,dt*1.1);v.m.rotation.y=Math.atan2(d.x,d.z);v.m.position.y=Math.abs(Math.sin(t*8))*.03;anim(v.m,t*8,true,dt)}}
  if((acc+=dt)>5){acc=0;save()}updBubbles();if(mode==='village')stepVHero(dt,t)}
 else if(mode==='plaza'){stepPlaza(dt,t)}
 else if(B){stepBattle(dt);for(const b of B.blds){const u=b.g.userData;if(u.crystal)u.crystal.rotation.y+=dt*1.5;if(u.spin)u.spin.rotation.z+=dt*2;b.bar.quaternion.copy(cam.quaternion)}  for(const tr of B.troops){tr.bar.quaternion.copy(tr.m.quaternion).invert().multiply(cam.quaternion)}}
 seasonFx(dt);stepFx(dt);
 const sh=shake>0?(shake-=dt,new THREE.Vector3(rnd(-1,1),0,rnd(-1,1)).multiplyScalar(shake*.6)):new THREE.Vector3();
 nRoot.visible=vRoot.visible;if(mode!=='village')nms.querySelectorAll('[data-k="vme"],[data-k^="isl"]').forEach(e=>e.remove());
 applyCam(dt,sh);{const q=52/sun.shadow.mapSize.x*8,sx=Math.round(T.x/q)*q,sz=Math.round(T.z/q)*q;sun.position.set(sx-20,38,sz+16);sun.target.position.set(sx,0,sz)}
 if(sel&&ring.visible)ring.material.opacity=.6+Math.sin(t*5)*.3;
 uT.value=t%2000;uGrid.value+=((mode==='place'?1:0)-uGrid.value)*Math.min(1,dt*8);if(fr++%skS===0)R.shadowMap.needsUpdate=true;R.render(scene,cam);if(mode==='battle'&&B)recFrame();requestAnimationFrame(loop)}
buildVillage();hud();camBtn();requestAnimationFrame(loop);
if(NAT.on){document.documentElement.classList.add('nativo');cloudDone.then(()=>{},()=>{});Promise.race([cloudDone,new Promise(r=>setTimeout(r,6000))]).then(()=>NAT.iniciar({entregar,setVip,ids:PACKS.map(p=>p.id),vip:VIPID}).catch(()=>{}))}
setTimeout(()=>{$('load').style.opacity=0;setTimeout(()=>$('load').remove(),600);Promise.race([cloudDone,new Promise(r=>setTimeout(r,4000))]).then(()=>{if(!S.name)login();else showMenu()});if(S.vip&&S.vipDay!==new Date().toISOString().slice(0,10)){S.vipDay=new Date().toISOString().slice(0,10);give({gems:30});notify('👑 Assinatura Imperial: +30 gemas de hoje.')}},700);
