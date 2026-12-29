const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rnd=(a,b)=>a+Math.random()*(b-a);
const N=28;

// ================= RENDERER =================
const cv=$('cv');
const QT=(()=>{if(/iPhone|iPad|Macintosh/.test(navigator.userAgent))return 2;const m=navigator.deviceMemory||4,c=navigator.hardwareConcurrency||4;return m>=6&&c>=6?2:m>=3?1:0})();
const R=new THREE.WebGLRenderer({canvas:cv,antialias:QT>0,powerPreference:'high-performance'});
R.setPixelRatio(Math.min([1,1.5,2][QT],devicePixelRatio||1));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.86;R.shadowMap.autoUpdate=false;
const scene=new THREE.Scene();
const V=12;
// Três visões: 'iso' (de cima), '3a' (atrás do boneco) e '1a' (dentro do boneco)
const camO=new THREE.OrthographicCamera(-1,1,1,-1,.1,300),camP=new THREE.PerspectiveCamera(62,1,.06,420);let cam=camO;
Object.defineProperty(camP,'zoom',{get:()=>1,set:v=>{camO.zoom=v;camO.updateProjectionMatrix()}});
const look={yaw:Math.PI/4,pitch:-.28,dist:1,bob:0};
const OFF=new THREE.Vector3(1,1.15,1).normalize().multiplyScalar(80);
const T=new THREE.Vector3();let shake=0;
function resize(){const w=innerWidth,h=innerHeight,a=w/h;R.setSize(w,h,false);camO.left=-V*a;camO.right=V*a;camO.top=V;camO.bottom=-V;camO.updateProjectionMatrix();camP.aspect=a;camP.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
cam.zoom=1.15;

const hemi=new THREE.HemisphereLight(0xbfdcff,0x4a5a30,.3);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffdcae,2.7);sun.castShadow=true;sun.shadow.mapSize.set([512,1024,2048][QT],[512,1024,2048][QT]);
Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:140});sun.shadow.bias=-.0005;sun.shadow.normalBias=.035;sun.shadow.radius=2.2;
sun.position.set(-20,38,16);scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight(0x86b4ff,.35);fill.position.set(20,10,-14);scene.add(fill);

// ================= TEXTURAS, LUZ E GEOMETRIA (v8) =================
const uT={value:0},uGrid={value:0};
// Ruído pronto numa textura: bem mais leve para o celular do que calcular a cada ponto
const uN={value:(()=>{const G=64,K=4,W=G*K,L=new Float32Array(G*G).map(Math.random),D=new Uint8Array(W*W*4),q=f=>f*f*(3-2*f);for(let y=0;y<W;y++)for(let x=0;x<W;x++){const X=x/K,Y=y/K,i=X|0,j=Y|0,a=q(X-i),b=q(Y-j),i2=(i+1)%G,j2=(j+1)%G;const v=(L[j*G+i]*(1-a)+L[j*G+i2]*a)*(1-b)+(L[j2*G+i]*(1-a)+L[j2*G+i2]*a)*b,o=(y*W+x)*4;D[o]=D[o+1]=D[o+2]=v*255;D[o+3]=255}
 const t=new THREE.DataTexture(D,W,W,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})()};
const NOISE=`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
uniform sampler2D uN;
float vn(vec3 x){return texture2D(uN,(x.xy+x.z*vec2(.73,.41))/64.).r;}
`;
// 1 pedra, 2 telha, 3 madeira, 4 folhagem
const PATS={'#a39d90':1,'#7b766c':1,'#8d8b86':1,'#6d6b66':1,'#d8c7a5':1,'#b8382c':2,'#2f5d9a':2,'#4a7bd8':2,'#5a2c8a':2,'#3a3f53':2,'#8a5d36':3,'#5c3b20':3,'#9a7550':3,'#7a5230':3,'#6e5236':3,'#c9a774':3,'#6b4a2e':3};
function skin3D(m){m.onBeforeCompile=s=>{s.uniforms.uN=uN;
 s.vertexShader='attribute float aPat;varying float vPat;varying vec3 vOP;varying vec3 vWP;varying vec3 vON;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vPat=aPat;vOP=position;vON=normal;vec4 w_=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 w_=instanceMatrix*w_;
 #endif
 vWP=(modelMatrix*w_).xyz;`);
 s.fragmentShader='varying float vPat;varying vec3 vOP;varying vec3 vWP;varying vec3 vON;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 q=vOP+.013;float n=vn(q*6.)*.6+vn(q*21.)*.4;diffuseColor.rgb*=.87+.26*n;vec3 an=abs(vON);
 vec2 uv=an.y>max(an.x,an.z)?q.xz:(an.x>an.z?q.zy:q.xy);
 if(vPat>.5&&vPat<1.5){vec2 b=uv*vec2(2.4,4.8);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float e=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y));diffuseColor.rgb*=mix(.6,1.,smoothstep(.03,.13,e))*(.84+.3*h3(vec3(floor(b),1.)));}
 else if(vPat>1.5&&vPat<2.5){vec2 b=vec2((an.x>an.z?q.z:q.x)*4.6,q.y*6.);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);diffuseColor.rgb*=mix(.55,1.08,smoothstep(0.,.45,f.y+.12*sin(f.x*3.1416)))*(.86+.28*h3(vec3(floor(b),2.)));}
 else if(vPat>2.5&&vPat<3.5){float p=uv.x*4.4;float g=vn(vec3(uv.x*26.,uv.y*2.4,floor(p)));diffuseColor.rgb*=mix(.58,1.,smoothstep(0.,.1,min(fract(p),1.-fract(p))))*(.78+.36*g);}
 else if(vPat>3.5){float l=vn(vWP*5.5)*.55+vn(vWP*13.)*.45;diffuseColor.rgb*=.42+1.15*l;diffuseColor.rgb+=vec3(.05,.06,0.)*smoothstep(.62,.85,l);}
 diffuseColor.rgb*=mix(1.,mix(.62,1.,smoothstep(0.,.7,vWP.y)),1.-smoothstep(.3,.8,vON.y));}`)};
 m.customProgramCacheKey=()=>'skin3D';return m}
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const MC={};
function mat(c,o){const k=c+JSON.stringify(o||{});if(MC[k])return MC[k];const p=Object.assign({roughness:.82,flatShading:true},o);if(p.emissive)p.emissive=lin(p.emissive);p.color=lin(c);const m=skin3D(new THREE.MeshStandardMaterial(p));m.userData.bk=JSON.stringify(o||{});m.userData.o=p;m.userData.pat=PATS[c]||0;return MC[k]=m}
function mk(geo,c,o){const m=new THREE.Mesh(geo,mat(c,o));m.castShadow=m.receiveShadow=true;return m}
const SM={flatShading:false};
function box(p,w,h,d,c,x=0,y=0,z=0,o){const m=mk(new THREE.BoxGeometry(w,h,d),c,o);m.position.set(x,y+h/2,z);p.add(m);return m}
function cyl(p,rt,rb,h,c,x=0,y=0,z=0,s=8,o){const m=mk(new THREE.CylinderGeometry(rt,rb,h,s>=8?Math.max(s,16):s),c,s>=8?Object.assign({flatShading:false},o):o);m.position.set(x,y+h/2,z);p.add(m);return m}
function cone(p,r,h,c,x=0,y=0,z=0,s=4,o){const m=mk(new THREE.ConeGeometry(r,h,s>=8?Math.max(s,16):s),c,s>=8?Object.assign({flatShading:false},o):o);m.position.set(x,y+h/2,z);if(s===4)m.rotation.y=Math.PI/4;p.add(m);return m}
function ico(p,r,c,x=0,y=0,z=0,o){const m=mk(new THREE.IcosahedronGeometry(r,r>.3?1:2),c,o);m.position.set(x,y,z);p.add(m);return m}
let SG=14;
function sph(p,rx,ry,rz,c,x=0,y=0,z=0,o){const m=mk(new THREE.SphereGeometry(1,SG,SG*.7|0),c,Object.assign({flatShading:false},o));m.scale.set(rx,ry,rz);m.position.set(x,y,z);p.add(m);return m}
// Junta todas as peças paradas de um grupo numa malha só (é o que tira o travamento)
function mergeGeo(list){let n=0;const L=list.map(([g,mx,c,pat])=>{g=g.index?g.toNonIndexed():g.clone();g.applyMatrix4(mx);n+=g.attributes.position.count;return[g,c,pat]});
 const P=new Float32Array(n*3),NO=new Float32Array(n*3),C=new Float32Array(n*3),A=new Float32Array(n);let i=0;
 for(const[g,c,pat]of L){const k=g.attributes.position.count;P.set(g.attributes.position.array,i*3);NO.set(g.attributes.normal.array,i*3);for(let j=0;j<k;j++){C[(i+j)*3]=c.r;C[(i+j)*3+1]=c.g;C[(i+j)*3+2]=c.b;A[i+j]=pat}i+=k}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(NO,3));G.setAttribute('color',new THREE.BufferAttribute(C,3));G.setAttribute('aPat',new THREE.BufferAttribute(A,1));return G}
function bakedMat(k,o){return MC['@'+k]||(MC['@'+k]=skin3D(new THREE.MeshStandardMaterial(Object.assign({},o,{color:0xffffff,vertexColors:true}))))}
function bake(root,keep=[]){const B=new Map(),rem=[];
 (function walk(o,m){for(const c of o.children){if(keep.includes(c))continue;c.updateMatrix();const mm=m.clone().multiply(c.matrix);if(c.isMesh&&!c.isInstancedMesh&&!Array.isArray(c.material)&&c.material.userData.bk!==undefined){const u=c.material.userData,k=u.bk+'|'+(c.castShadow?1:0)+(c.receiveShadow?1:0);if(!B.has(k))B.set(k,{u,cs:c.castShadow,rs:c.receiveShadow,l:[]});B.get(k).l.push([c.geometry,mm,c.material.color,u.pat]);rem.push(c)}walk(c,mm)}})(root,new THREE.Matrix4());
 for(const c of rem)c.parent.remove(c);
 for(const b of B.values()){const m=new THREE.Mesh(mergeGeo(b.l),bakedMat(b.u.bk,b.u.o));m.castShadow=b.cs;m.receiveShadow=b.rs;root.add(m)}return root}
function inst(root,mats,cs=true){bake(root);for(const c of root.children){const k=Object.keys(MC).find(k=>MC[k]===c.material),im=MC['I'+k]||(MC['I'+k]=skin3D(c.material.clone()));const I=new THREE.InstancedMesh(c.geometry,im,mats.length);mats.forEach((m,i)=>I.setMatrixAt(i,m));I.castShadow=cs;I.receiveShadow=true;I.frustumCulled=false;world.add(I)}}
const M4=(x,y,z,s,ry,sy)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry||0,0)),new THREE.Vector3(s,s*(sy||1),s));
function rough(geo,a,f=3){const p=geo.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+a*(Math.sin(v.x*f*2.1+1)+Math.sin(v.y*f*2.7+v.x*3)+Math.sin(v.z*f*2.3+2+v.y*2))/3;p.setXYZ(i,v.x*k,v.y*k,v.z*k)}return geo}
// Céu refletido nos metais e na água
if(QT)try{const es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.SphereGeometry(50,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 c=p.y>0.?mix(vec3(.85,.86,.82),vec3(.16,.36,.72),pow(p.y,.55)):mix(vec3(.5,.52,.4),vec3(.1,.14,.07),pow(-p.y,.5));float s=max(0.,dot(normalize(p),normalize(vec3(-20.,38.,16.))));c+=vec3(5.,4.2,3.)*pow(s,90.);gl_FragColor=vec4(min(c,vec3(6.)),1.);\n#include <encodings_fragment>\n}'})));
 const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(es,.03).texture}catch(e){}

// ================= WORLD =================
const world=new THREE.Group();scene.add(world);
const EDGE='float eg(float a){return .5*sin(a*3.+1.)+.35*sin(a*5.+2.)+.2*sin(a*9.);}\n';
const eg=a=>.5*Math.sin(a*3+1)+.35*Math.sin(a*5+2)+.2*Math.sin(a*9);
const ISL={value:[0,1,2,3,4].map(i=>new THREE.Vector3(0,0,i?0:1))};
const islGeo=(()=>{const rs=[0,6,12,17,21,22.4,23.2,24,24.8,25.6,26.4,27.4,29,31],SEG=96,P=[],I=[];const hy=r=>r<=22.6?0:r<=25?-.16*(r-22.6):-.384-.3*(r-25);
 for(const r of rs)for(let i=0;i<=SEG;i++){const a=i/SEG*Math.PI*2,q=r>20?r+eg(a)+.35:r;P.push(Math.cos(a)*q,hy(r),Math.sin(a)*q)}
 for(let k=0;k<rs.length-1;k++)for(let i=0;i<SEG;i++){const a=k*(SEG+1)+i,b=a+SEG+1;I.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g})();
const islMat=(()=>{const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,envMapIntensity:.5});m.onBeforeCompile=s=>{s.uniforms.uN=uN;s.uniforms.uT=uT;s.uniforms.uGrid=uGrid;
 s.vertexShader='varying vec3 vOP;varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vWP=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader='varying vec3 vOP;varying vec3 vWP;uniform float uT;uniform float uGrid;\n'+NOISE+EDGE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 q=vec3(vWP.xz,3.);float big=vn(q*.22),mid=vn(q*.9),fine=vn(q*5.),tiny=vn(q*17.);float r=length(vOP.xz)-eg(atan(vOP.z,vOP.x));
 vec3 gr=mix(vec3(.075,.165,.028),vec3(.18,.29,.052),big*.6+mid*.4);gr=mix(gr,vec3(.27,.30,.09),smoothstep(.62,.85,mid)*.45);gr*=.62+.42*fine+.36*tiny;
 vec3 dirt=vec3(.25,.165,.085)*(.7+.35*fine+.25*tiny);gr=mix(gr,dirt,smoothstep(.70,.82,vn(q*.42+7.))*.75);
 vec3 sd=vec3(.66,.52,.31)*(.82+.16*fine+.16*tiny);sd=mix(sd,vec3(.30,.225,.13),smoothstep(-.42,-.66,vWP.y));sd=mix(sd,vec3(.12,.27,.26),smoothstep(-.75,-1.7,vWP.y));
 float e=smoothstep(22.1,22.9,r+(mid-.5)*1.6+(fine-.5)*.7);vec3 c=mix(gr,sd,e);
 vec2 g=abs(fract(vWP.xz)-.5);float ln=smoothstep(.46,.5,max(g.x,g.y))*step(max(abs(vOP.x),abs(vOP.z)),14.01);c=mix(c,c*1.9+.05,ln*(.07+.5*uGrid));
 float cl=vn(vec3(vWP.xz*.075+vec2(uT*.035,uT*.02),1.))*.7+vn(vec3(vWP.xz*.2+vec2(uT*.05,0.),5.))*.3;c*=mix(1.,.72,smoothstep(.55,.75,cl));
 diffuseColor.rgb=c;}`)};return m})();
const TREES=[];function island(p){const m=new THREE.Mesh(islGeo,islMat);m.renderOrder=1;m.receiveShadow=true;p.add(m);return m}
{const wm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.16,metalness:0,envMapIntensity:1.1});wm.onBeforeCompile=s=>{s.uniforms.uN=uN;s.uniforms.uT=uT;s.uniforms.uI=ISL;
 s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader='varying vec3 vWP;uniform float uT;uniform vec3 uI[5];\n'+NOISE+EDGE+`float wv(vec2 p){return vn(vec3(p*.55+vec2(uT*.25,uT*.12),uT*.12))*.65+vn(vec3(p*1.7-vec2(uT*.3,uT*.1),uT*.2))*.35;}\n`+s.fragmentShader
 .replace('#include <color_fragment>',`#include <color_fragment>
 float wH=wv(vWP.xz);{float d=1e3;for(int i=0;i<5;i++)if(uI[i].z>.5){vec2 v=vWP.xz-uI[i].xy;d=min(d,length(v)-eg(atan(v.y,v.x))-26.05);}
 vec3 c=mix(vec3(.10,.47,.46),vec3(.018,.17,.30),smoothstep(-.3,6.5,d));c=mix(c,vec3(.008,.075,.17),smoothstep(5.,24.,d));c*=.78+.5*wH;
 float n=vn(vec3(vWP.xz*2.6,uT*.35));float f=smoothstep(.55,0.,abs(d-.35-.3*sin(uT*.8+vWP.x*.3))-.05+n*.55);f=max(f,.6*smoothstep(.22,0.,abs(d-1.7-.45*sin(uT*.6+vWP.z*.25))+n*.32));f=max(f,smoothstep(.70,.78,wH)*.16);
 diffuseColor.rgb=mix(c,vec3(.9,.95,.95),clamp(f,0.,1.)*.85);}`)
 .replace('#include <normal_fragment_maps>',`{float e=.12;vec3 nw=normalize(vec3(-(wv(vWP.xz+vec2(e,0.))-wH)/e*.5,1.,-(wv(vWP.xz+vec2(0.,e))-wH)/e*.5));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`)};
 const w=new THREE.Mesh(new THREE.PlaneGeometry(500,500),wm);w.rotation.x=-Math.PI/2;w.position.y=-.7;w.renderOrder=2;world.add(w);island(world);
 // árvores: 4 modelos, desenhados de uma vez
 const LF=[['#2f6a2c','#3d7d31'],['#4b8a30','#5f9e3a'],['#5d8a2a','#7aa23a']];const KIND=[[],[],[],[]];
 for(let i=0;i<150;i++){const a=rnd(0,Math.PI*2),r=rnd(15.5,21.8),px=Math.cos(a)*r,pz=Math.sin(a)*r;if(Math.abs(px)<14.6&&Math.abs(pz)<14.6)continue;TREES.push([px,pz]);KIND[i%4].push(M4(px,0,pz,rnd(.75,1.35),rnd(0,7),rnd(.9,1.2)))}
 const leaf=(g,r,c,x,y,z,sy=.85)=>{const m=mk(rough(new THREE.IcosahedronGeometry(r,QT?2:1),.16,3/r*.9),c,SM);m.material=leafMat(c);const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();n.setXYZ(i,v.x,v.y,v.z)}m.position.set(x,y,z);m.scale.y=sy;g.add(m)};
 const pine=(g,cs)=>{cyl(g,.07,.16,1,'#6b4a2e',0,0,0,8);for(let i=0;i<5;i++){const k=1-i*.18,cg=new THREE.ConeGeometry(.92*k,.95*k+.1,QT?14:9,2);const p=cg.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j),z=p.getZ(j),q=1+.13*Math.sin(Math.atan2(z,x)*9+i);p.setX(j,x*q);p.setZ(j,z*q);p.setY(j,p.getY(j)-.12*(Math.hypot(x,z))*Math.abs(Math.sin(Math.atan2(z,x)*4.5)))}cg.computeVertexNormals();const m=mk(cg,cs[i%2],SM);m.material=leafMat(cs[i%2]);m.position.y=.85+i*.42;g.add(m)}};
 function leafMat(c){const k='leaf'+c;if(MC[k])return MC[k];const m=mat(c,{flatShading:false,roughness:.95}).clone();skin3D(m);m.userData={bk:JSON.stringify({flatShading:false,roughness:.95}),o:mat(c,{flatShading:false,roughness:.95}).userData.o,pat:4};return MC[k]=m}
 const T1=new THREE.Group();pine(T1,LF[0]);inst(T1,KIND[0]);
 const T2=new THREE.Group();cyl(T2,.09,.17,1.1,'#6b4a2e',0,0,0,8);leaf(T2,.72,LF[1][0],0,1.55,0);leaf(T2,.5,LF[1][1],.5,1.35,.15);leaf(T2,.48,LF[1][0],-.42,1.4,-.25);leaf(T2,.45,LF[1][1],.05,2.05,.1);inst(T2,KIND[1]);
 const T3=new THREE.Group();pine(T3,['#28583a','#336b42']);T3.children.forEach(c=>{c.position.x*=.8});inst(T3,KIND[2].map(m=>m.clone().scale(new THREE.Vector3(.75,1.12,.75))));
 const T4=new THREE.Group();cyl(T4,.07,.13,1.3,'#8a7560',0,0,0,8);leaf(T4,.6,LF[2][0],0,1.6,0,1.1);leaf(T4,.42,LF[2][1],.3,1.95,.2);leaf(T4,.4,LF[2][0],-.3,1.5,.25);inst(T4,KIND[3]);
 const BU=new THREE.Group();leaf(BU,.36,'#4a8430',0,.2,0,.75);leaf(BU,.26,'#5c9638',.28,.15,.1,.75);const bm=[];for(let i=0;i<46;i++){const a=rnd(0,7),r=rnd(14.8,22);const x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)>14.4||Math.abs(z)>14.4)bm.push(M4(x,0,z,rnd(.7,1.4),rnd(0,7)))}inst(BU,bm);
 const RK=new THREE.Group();const rk=mk(rough(new THREE.IcosahedronGeometry(.6,1),.3,2.4),'#8b8f8c',{roughness:.95});rk.scale.y=.65;rk.position.y=.12;RK.add(rk);const rm=[];for(let i=0;i<44;i++){const a=rnd(0,7),r=i%3?rnd(15,22):rnd(23,25.4);rm.push(M4(Math.cos(a)*r,i%3?0:-.25,Math.sin(a)*r,rnd(.35,1.25),rnd(0,7),rnd(.8,1.3)))}inst(RK,rm);
 for(const c of['#ffd23a','#f06a9a','#f4f1e6','#7fb4ff']){const F=new THREE.Group();cyl(F,.008,.012,.13,'#3f7a2a',0,0,0,4);for(let i=0;i<5;i++)sph(F,.034,.014,.034,c,Math.cos(i*1.257)*.04,.14,Math.sin(i*1.257)*.04);sph(F,.02,.018,.02,'#e0a020',0,.15,0);const fm=[];for(let i=0;i<26;i++){const a=rnd(0,7),r=rnd(14,21.8);fm.push(M4(Math.cos(a)*r,0,Math.sin(a)*r,rnd(.9,1.7),rnd(0,7)))}inst(F,fm,false)}
 // capim com vento
 {const nT=[700,1800,3400][QT],tp=[],tn=[];for(let i=0;i<4;i++){const a=i*1.7,x=Math.cos(a)*.05,z=Math.sin(a)*.05,w=.022,lx=Math.cos(a+.5)*.05,lz=Math.sin(a+.5)*.05,px=-Math.sin(a)*w,pz=Math.cos(a)*w;tp.push(x-px,0,z-pz,x+px,0,z+pz,x+lx,1,z+lz);for(let k=0;k<3;k++)tn.push(0,1,0)}
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tg.setAttribute('normal',new THREE.Float32BufferAttribute(tn,3));
  const gm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,side:THREE.DoubleSide,envMapIntensity:.5});gm.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader='uniform float uT;varying float vH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;transformed.x+=position.y*.07*sin(uT*1.8+instanceMatrix[3][0]*.7+instanceMatrix[3][2]*.4);');s.fragmentShader='varying float vH;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.5+.85*vH;').replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 geometryNormal=normal;')};
  const G=new THREE.InstancedMesh(tg,gm,nT),col=new THREE.Color();for(let i=0;i<nT;i++){const a=rnd(0,Math.PI*2),r=Math.sqrt(Math.random())*22;const x=Math.cos(a)*r,z=Math.sin(a)*r,inn=r<17;const m=M4(x,0,z,1,rnd(0,7));m.scale(new THREE.Vector3(1.3,inn?rnd(.06,.11):rnd(.14,.32),1.3));G.setMatrixAt(i,m);G.setColorAt(i,col.setRGB(rnd(.13,.24),rnd(.27,.40),rnd(.04,.08)))}G.receiveShadow=true;G.frustumCulled=false;world.add(G)}
}

// Céu com nuvens: só aparece na primeira e na terceira pessoa
scene.fog=new THREE.Fog(0xb9d6ea,150,300);
const sky=new THREE.Mesh(new THREE.SphereGeometry(380,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uT,uN},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p;uniform float uT;'+NOISE+`void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(vec3(.72,.85,.93),vec3(.16,.42,.78),pow(h,.55));float s=max(0.,dot(d,normalize(vec3(-20.,38.,16.))));c+=vec3(1.,.85,.6)*(pow(s,700.)*2.+pow(s,14.)*.18);
 vec2 q=d.xz/(h+.12)*3.2;float n=vn(vec3(q+uT*.03,0.))*.55+vn(vec3(q*2.3+uT*.04,4.))*.3+vn(vec3(q*5.1,9.))*.15;c=mix(c,vec3(1.),smoothstep(.52,.74,n)*smoothstep(.02,.22,h)*.9);gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;sky.renderOrder=3;sky.visible=false;scene.add(sky);

// ================= BUILDING MODELS =================
const STONE='#a39d90',DSTONE='#7b766c',WOOD='#8a5d36',DWOOD='#5c3b20',ROOF='#b8382c';
function pad(g,s){box(g,s-.15,.1,s-.15,'#8c7a5a',0,0,0);box(g,s-.45,.04,s-.45,'#a8946c',0,.1,0)}
const MODELS={
 hall(g,l,team){pad(g,4);box(g,3.3,1.3,3.3,STONE,0,.12,0);for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){cyl(g,.42,.48,2,DSTONE,i*1.55,.12,j*1.55,8);cone(g,.55,.8,team?'#3a3f53':ROOF,i*1.55,2.12,j*1.55,8)}
  for(let i=-1.2;i<=1.2;i+=.6){box(g,.28,.3,.28,STONE,i,1.42,1.55);box(g,.28,.3,.28,STONE,i,1.42,-1.55);box(g,.28,.3,.28,STONE,1.55,1.42,i);box(g,.28,.3,.28,STONE,-1.55,1.42,i)}
  box(g,2.1,1.5,2.1,'#d8c7a5',0,1.42,0);cone(g,1.75,1.6,team?'#3a3f53':ROOF,0,2.92,0);box(g,.8,.9,.1,'#3b2614',0,.12,1.66);
  for(const s of[-.55,.55])box(g,.26,.34,.06,'#ffcf6a',s,2,1.06,{emissive:'#ffb43a',emissiveIntensity:.9});
  cyl(g,.04,.04,1.3,'#ddd',0,4.4,0);const f=box(g,.8,.45,.03,team?'#2b2b2b':'#2d6bd6',.42,5.1,0);g.userData.flag=f;
  if(l>=3)box(g,2.2,.12,2.2,'#f5c542',0,2.9,0,{metalness:.7,roughness:.3})},
 mine(g,l){pad(g,3);const r=ico(g,1.05,'#7d6e5c',0,.45,0);r.scale.set(1.15,.75,1.1);for(let i=0;i<6;i++)ico(g,.16,'#ffcc33',Math.cos(i)*0.8,.5+Math.sin(i*3)*.25,Math.sin(i)*.8,{emissive:'#e09a00',emissiveIntensity:.5,metalness:.6,roughness:.3});
  for(const s of[-.9,.9])box(g,.14,1.6,.14,WOOD,s,.1,-.6);box(g,2,.14,.14,WOOD,0,1.6,-.6);const w=mk(new THREE.TorusGeometry(.42,.07,6,12),'#5c3b20');w.position.set(0,1.25,-.6);g.add(w);g.userData.spin=w;
  box(g,.7,.35,.5,'#6b6b6b',.7,.12,.8,{metalness:.5});for(let i=0;i<4;i++)ico(g,.12,'#ffcc33',.55+i*.1,.55,.8,{metalness:.6,roughness:.3})},
 well(g,l){pad(g,3);cyl(g,1.05,1.15,.65,STONE,0,.1,0,10);cyl(g,.88,.88,.08,'#c45cff',0,.68,0,10,{emissive:'#a020ff',emissiveIntensity:1.1});
  for(const a of[0,2.1,4.2])box(g,.14,1.5,.14,WOOD,Math.cos(a)*.95,.75,Math.sin(a)*.95);cone(g,1.3,.8,'#5a2c8a',0,2.2,0,6);
  const c=mk(new THREE.OctahedronGeometry(.34),'#e9b0ff',{emissive:'#b040ff',emissiveIntensity:1.4,roughness:.2});c.position.y=1.45;g.add(c);g.userData.crystal=c},
 vault(g,l){pad(g,3);box(g,2.3,1.1,2.1,'#6e5236',0,.1,0);for(const s of[-.7,0,.7])box(g,.12,1.14,2.14,'#3a3a3a',s,.08,0,{metalness:.6});
  for(let i=0;i<7;i++)cyl(g,.22,.22,.08,'#f5c542',rnd(-.8,.8),1.2+i*.05,rnd(-.6,.6),10,{metalness:.8,roughness:.25});cone(g,.6,.5,'#f5c542',0,1.2,0,8,{metalness:.8,roughness:.25});
  box(g,.5,.5,.08,'#2a2a2a',0,.35,1.06,{metalness:.7})},
 cannon(g,l){pad(g,3);cyl(g,1.05,1.2,.55,STONE,0,.1,0,10);const t=new THREE.Group();t.position.y=.65;g.add(t);
  box(t,1,.35,1.1,DWOOD,0,0,0);for(const s of[-.55,.55]){const wh=mk(new THREE.CylinderGeometry(.32,.32,.12,10),'#3b2614');wh.rotation.z=Math.PI/2;wh.position.set(s,.2,0);t.add(wh)}
  const b=mk(new THREE.CylinderGeometry(.2,.27,1.6,10),'#2b2d31',{metalness:.7,roughness:.35});b.rotation.x=Math.PI/2-.15;b.position.set(0,.55,.35);t.add(b);
  if(l>=2){const r=mk(new THREE.TorusGeometry(.24,.05,6,10),'#f5c542',{metalness:.8});r.position.set(0,.66,.95);t.add(r)}g.userData.turret=t},
 tower(g,l){pad(g,3);for(const i of[-.75,.75])for(const j of[-.75,.75])box(g,.18,2.6,.18,WOOD,i,.1,j);
  box(g,2.1,.2,2.1,DWOOD,0,2.6,0);for(const s of[-1,1]){box(g,2.1,.35,.08,WOOD,0,2.8,s*1);box(g,.08,.35,2.1,WOOD,s*1,2.8,0)}
  box(g,1.6,.06,.06,WOOD,0,1.2,.75).rotation.z=.9;cone(g,1.45,1.1,'#2f5d9a',0,3.7,0);
  const t=new THREE.Group();t.position.y=2.8;g.add(t);cyl(t,.14,.2,.45,'#2d8a4a');ico(t,.15,'#f1c9a0',0,.6,0);const bw=mk(new THREE.TorusGeometry(.25,.03,4,10,Math.PI),'#5c3b20');bw.position.set(0,.35,.25);bw.rotation.y=Math.PI/2;t.add(bw);g.userData.turret=t},
 barracks(g,l){pad(g,3);box(g,2.4,1,1.9,'#9a7550',0,.1,0);const r=mk(new THREE.CylinderGeometry(.01,1.45,1.1,4),ROOF);r.position.set(0,1.65,0);r.rotation.y=Math.PI/4;r.scale.z=.85;r.castShadow=true;g.add(r);
  box(g,.6,.7,.08,'#3b2614',0,.1,.96);for(const s of[-1.3,1.3]){cyl(g,.05,.05,2.2,'#ddd',s,.1,.9);box(g,.05,.7,.4,'#d63a2a',s,1.5,1.1)}cyl(g,.3,.3,.12,'#c0c0c0',.8,.1,1.2,8,{metalness:.6})},
 gen(g,l){pad(g,3);cyl(g,1,1.15,.5,STONE,0,.1,0,8);for(const a of[0,2.1,4.2])box(g,.18,1.8,.18,'#3a3f52',Math.cos(a)*.75,.6,Math.sin(a)*.75,{metalness:.6});const c=mk(new THREE.OctahedronGeometry(.45),'#7fd4ff',{emissive:'#2aa0ff',emissiveIntensity:1.5,roughness:.2});c.position.y=1.6;g.add(c);g.userData.crystal=c;const rg=mk(new THREE.TorusGeometry(.7,.05,6,24),'#f5c542',{metalness:.8});rg.position.y=1.6;rg.rotation.x=Math.PI/2;g.add(rg);g.userData.spin=rg},
 hut(g,l){pad(g,2);box(g,1.2,.8,1.1,'#c9a774',0,.1,0);cone(g,1.05,.8,'#4a7bd8',0,.9,0);box(g,.35,.5,.06,'#3b2614',0,.1,.56);box(g,.1,.4,.1,'#888',.35,1.3,.2)},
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
function troopRaw(k,team){const hero=k==='hero';SG=hero?14:8;const g=new THREE.Group(),c=TROOPS[k]?TROOPS[k].col:hero?'#4f7bff':'#8a7a5a';
 const SK=k==='gia'?'#d9a679':'#e8b48c',PANT=hero?'#2b3148':'#3a3f52',LEA='#4a2f1b',STL={flatShading:false,metalness:.85,roughness:.3},GLD={flatShading:false,metalness:.9,roughness:.28},L={};
 for(const sd of[-1,1]){const lg=new THREE.Group();lg.position.set(sd*.065,.29,0);g.add(lg);cyl(lg,.05,.042,.15,PANT,0,-.15,0,10);sph(lg,.043,.043,.043,PANT,0,-.15,.004);cyl(lg,.04,.036,.1,LEA,0,-.25,0,10);cyl(lg,.047,.047,.025,'#6b4a2e',0,-.17,0,10);sph(lg,.042,.034,.075,LEA,0,-.258,.026);if(hero)sph(lg,.03,.034,.02,'#c9ced6',0,-.145,.036,STL);L[sd<0?'lL':'lR']=lg}
 {const pf=[[.0,.0],[.098,.0],[.1,.03],[.092,.08],[.112,.15],[.13,.21],[.118,.255],[.06,.285],[.04,.3]].map(p=>new THREE.Vector2(p[0],p[1]));const t=mk(new THREE.LatheGeometry(pf,18),c,SM);t.scale.z=.7;t.position.y=.26;t.userData.body=true;g.add(t);
  const b=cyl(g,.106,.106,.035,LEA,0,.275,0,16);b.scale.z=.74;box(g,.04,.036,.012,'#f5c542',0,.275,.078,GLD);const sk=cyl(g,.1,.135,.09,c,0,.2,0,16);sk.scale.z=.78;sk.userData.body=true}
 if(hero){sph(g,.058,.05,.03,'#d5dae2',-.052,.445,.07,STL);sph(g,.058,.05,.03,'#d5dae2',.052,.445,.07,STL);sph(g,.024,.024,.014,'#f5c542',0,.46,.098,GLD);for(const s of[-1,1])box(g,.02,.2,.012,LEA,s*.07,.31,.076).rotation.z=s*.35}
 for(const sd of[-1,1]){const ar=new THREE.Group();ar.position.set(sd*.158,.5,0);g.add(ar);cyl(ar,.04,.034,.11,c,0,-.11,0,10).userData.body=true;sph(ar,.047,.047,.047,c,0,0,0).userData.body=true;sph(ar,.034,.034,.034,c,0,-.112,0).userData.body=true;cyl(ar,.031,.027,.09,hero?LEA:SK,0,-.2,0,10);sph(ar,.028,.03,.026,SK,0,-.218,0);if(hero){for(let i=0;i<4;i++){sph(ar,.0085,.017,.009,SK,sd*.004,-.243-(i===1||i===2?.004:0),-.018+i*.0125);sph(ar,.008,.012,.0085,'#dba27a',-sd*.008,-.259,-.018+i*.0125)}sph(ar,.009,.016,.009,SK,-sd*.022,-.228,.022)}
  if(hero||k==='war')sph(ar,.068,.045,.066,hero?'#d5dae2':'#aab0b8',sd*.012,.024,0,STL);L[sd<0?'aL':'aR']=ar}
 cyl(g,.036,.042,.06,SK,0,.54,0,10);sph(g,.094,.108,.1,SK,0,.665,0);sph(g,.014,.017,.018,SK,0,.655,.1);for(const s of[-1,1]){sph(g,.02,.015,.01,'#f6f4ee',s*.037,.68,.089);sph(g,.01,.012,.008,hero?'#1f5fae':'#2a1a10',s*.037,.68,.097);box(g,.036,.008,.01,'#3a2413',s*.037,.703,.093).rotation.z=-s*.12;sph(g,.014,.024,.014,SK,s*.093,.665,0)}box(g,.034,.006,.006,'#9a4a3a',0,.613,.092);
 const hair=(c2)=>{sph(g,.102,.088,.106,c2,0,.712,-.014);sph(g,.09,.08,.05,c2,0,.665,-.062);for(let i=0;i<5;i++)sph(g,.032,.03,.03,c2,-.066+i*.033,.748+(i%2)*.012,.062)};
 g.userData.limbs=L;
 const sword=(ar,l,glow)=>{box(ar,.028,l,.01,glow?'#dfeeff':'#cfd4db',0,-.25-l,.03,glow?Object.assign({emissive:'#3f8cff',emissiveIntensity:.35},STL):STL);const t=cone(ar,.02,.05,'#cfd4db',0,-.3-l,.03,4,STL);t.rotation.x=Math.PI;t.scale.z=.35;box(ar,.11,.02,.025,'#f5c542',0,-.255,.03,GLD);cyl(ar,.011,.011,.06,LEA,0,-.24,.03,8);sph(ar,.016,.016,.016,'#f5c542',0,-.175,.03,GLD)};
 if(hero){hair('#5a3a20');sword(L.aR,.34,1)}
 if(k==='war'){sph(g,.112,.1,.116,'#aab0b8',0,.716,-.004,STL);cyl(g,.114,.114,.022,'#f5c542',0,.69,0,16,GLD);box(g,.018,.075,.012,'#aab0b8',0,.625,.112,STL);sword(L.aR,.3);const sh=cyl(L.aL,.13,.13,.022,'#7a2b22',-.045,-.16,0,18);sh.rotation.z=Math.PI/2;const bs=sph(L.aL,.02,.04,.04,'#f5c542',-.07,-.149,0,GLD);bs.castShadow=false}
 if(k==='arc'){hair('#a5502a');const h=cone(g,.13,.2,'#2d7a42',0,.7,-.03,10);h.rotation.x=-.35;const b=mk(new THREE.TorusGeometry(.2,.014,6,16,Math.PI),'#6b4a2e',SM);b.position.set(0,-.22,.05);b.rotation.set(0,Math.PI/2,-Math.PI/2);L.aL.add(b);const q=cyl(g,.035,.03,.2,LEA,.05,.36,-.11,10);q.rotation.z=-.3;for(let i=0;i<3;i++)cyl(g,.004,.004,.1,'#e8d9b0',.075+i*.014,.52,-.11,4)}
 if(k==='gia'){sph(g,.07,.06,.05,'#6b4526',0,.61,.075);sph(g,.12,.09,.09,c,0,.35,.04).userData.body=true;const cl=cyl(L.aR,.06,.025,.42,'#6b4a2e',0,-.62,.03,9);for(let i=0;i<5;i++)sph(L.aR,.014,.014,.014,'#b8bcc2',Math.cos(i*1.3)*.056,-.58+i*.025,.03+Math.sin(i*1.3)*.056,STL)}
 if(k==='mag'){const rb=cyl(g,.1,.19,.27,'#2a3fa8',0,.02,0,18);rb.scale.z=.85;cyl(g,.19,.195,.022,'#f5c542',0,.02,0,18,GLD).scale.z=.85;sph(g,.06,.1,.04,'#ece8dd',0,.57,.075);cyl(g,.19,.19,.014,'#2a3fa8',0,.745,0,18);const h=cone(g,.115,.34,'#2a3fa8',0,.75,0,14);h.rotation.x=-.14;cyl(L.aR,.012,.014,.66,'#6b4a2e',0,-.5,.05,8);const o=ico(L.aR,.05,'#7fd4ff',0,.2,.05,{emissive:'#40b0ff',emissiveIntensity:1.6});o.castShadow=false}
 if(!TROOPS[k]&&!hero){cyl(g,.17,.17,.012,'#d8b878',0,.735,0,16);cone(g,.1,.1,'#d8b878',0,.74,0,12)}
 SG=14;return g}
function bakeBody(g,full){const L=g.userData.limbs,K=[L.lL,L.lR,L.aL,L.aR];if(!full)K.forEach(l=>l.traverse(o=>{o.castShadow=false}));K.forEach(l=>bake(l));bake(g,K.concat(g.children.filter(c=>c.userData.cape)));return g}
const TP={};
function cloneBody(p){const g=new THREE.Group(),L={};for(const c of p.children){const n=Object.keys(p.userData.limbs).find(k=>p.userData.limbs[k]===c);if(n){const l=new THREE.Group();l.position.copy(c.position);for(const m of c.children)l.add(m.clone());g.add(l);L[n]=l}else g.add(c.clone())}g.userData.limbs=L;return g}
function troopModel(k,team){const g=cloneBody(TP[k]||(TP[k]=bakeBody(troopRaw(k,team))));if(k==='gia')g.scale.setScalar(1.9);return g}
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
function capeMesh(k,col){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1,6,9),capeMat(k,col));m.position.set(0,.525,-.085);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData={cape:1,lift:0,ph:rnd(0,9)};capeStep(m,0,0,1);return m}
function capeStep(m,t,lift,k){const u=m.userData;u.lift+=(lift-u.lift)*k;const p=m.geometry.attributes.position,l=u.lift,A=.02+.05*l,LEN=.47+.12*l;for(let r=0;r<=9;r++){const v=r/9,ang=.16+l*1.15*Math.min(1,v*2.2);for(let i=0;i<=6;i++){const s=i/6-.5,w=.25+.2*v+.1*l*v,wa=Math.sin(t*(3+6*l)-v*5+s*5+u.ph)*A*v;p.setXYZ(r*7+i,s*w,-LEN*v*Math.cos(ang)+wa*Math.sin(ang),-LEN*v*Math.sin(ang)-wa*Math.cos(ang)+s*s*.28*(1-v*.5))}}p.needsUpdate=true;m.geometry.computeVertexNormals()}
function anim(m,ph,run,dt){const u=m&&m.userData,L=u&&u.limbs;if(!L)return;u.runN=run;dt=dt||.016;const k=Math.min(1,dt*14),f=u.fly,t=performance.now()/1000;
 if(u.cp===undefined)u.cp=m.children.find(c=>c.userData.cape)||null;if(u.cp)capeStep(u.cp,t,f?(run?1:.62):run?.55:.06,Math.min(1,dt*6));
 let lL,lR,aL,aR;if(f){const s=Math.sin(t*2.4)*.08;lL=.22+s;lR=.42-s;aL=run?-.1:-.25;aR=run?-2.9:-.3;m.rotation.order='YXZ'}else{const a=run?Math.sin(ph)*.75:0,b=run?Math.sin(ph)*.6:Math.sin(t*1.7)*.04;lL=a;lR=-a;aL=-b;aR=b}
 if(u.swing>0)aR=-1.9;u.pit=(u.pit||0)+((f?(run?1.05:.12):0)-(u.pit||0))*Math.min(1,dt*7);if(u.pit>.002||f)m.rotation.x=u.pit;else if(m.rotation.x)m.rotation.x=0;
 L.lL.rotation.x+=(lL-L.lL.rotation.x)*k;L.lR.rotation.x+=(lR-L.lR.rotation.x)*k;L.aL.rotation.x+=(aL-L.aL.rotation.x)*k;L.aR.rotation.x+=(aR-L.aR.rotation.x)*k}
function troopIcon(k){const c=TROOPS[k].col;return `<svg viewBox="0 0 40 40"><circle cx="20" cy="13" r="7" fill="#f1c9a0"/><path d="M10 38 Q20 14 30 38z" fill="${c}"/>${k==='war'?'<rect x="29" y="12" width="3" height="20" fill="#ddd"/>':k==='arc'?'<path d="M30 8 Q38 20 30 32" stroke="#5c3b20" stroke-width="2.5" fill="none"/>':k==='gia'?'<rect x="6" y="18" width="28" height="6" rx="3" fill="'+c+'"/>':'<circle cx="32" cy="10" r="4" fill="#7fd4ff"/><rect x="31" y="12" width="2" height="22" fill="#5c3b20"/>'}</svg>`}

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

