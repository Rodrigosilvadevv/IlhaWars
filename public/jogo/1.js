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
// relevo a partir de uma altura: faz a luz bater nas ranhuras sem gastar textura
const BUMP=`
vec3 bumpN(vec3 n,float h){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,n),b=cross(n,sx);float d=dot(sx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-g);}
`;
const NOISE=`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
uniform sampler2D uN;
float vn(vec3 x){return texture2D(uN,(x.xy+x.z*vec2(.73,.41))/64.).r;}
`;
// 1 pedra, 2 telha, 3 madeira, 4 folhagem
// 5 casca de árvore, 6 rocha com musgo
const PATS={'#5d4430':5,'#7d6a56':5,'#8b8f8c':6,'#7d6e5c':6,'#77736a':6,'#9a9588':6,'#8b877c':6,'#6a665e':6,'#a8946c':1,'#b59a6a':3,'#a39d90':1,'#7b766c':1,'#8d8b86':1,'#6d6b66':1,'#d8c7a5':1,'#b8382c':2,'#2f5d9a':2,'#4a7bd8':2,'#5a2c8a':2,'#3a3f53':2,'#8a5d36':3,'#5c3b20':3,'#9a7550':3,'#7a5230':3,'#6e5236':3,'#c9a774':3,'#6b4a2e':3};
function skin3D(m){m.onBeforeCompile=s=>{s.uniforms.uN=uN;s.uniforms.uT=uT;
 s.vertexShader='uniform float uT;attribute float aPat;varying float vPat;varying vec3 vOP;varying vec3 vWP;varying vec3 vON;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vPat=aPat;vOP=position;vON=normal;vec4 w_=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 w_=instanceMatrix*w_;
 if(aPat>3.5&&aPat<4.5){float g_=uT*1.5+instanceMatrix[3][0]*.6+instanceMatrix[3][2]*.4;float a_=.022*position.y;transformed.x+=a_*sin(g_)+.012*sin(g_*2.7+position.z*6.);transformed.z+=a_*.6*cos(g_*.8)+.012*sin(g_*3.1+position.x*6.);}
 #endif
 vWP=(modelMatrix*w_).xyz;`);
 s.fragmentShader='varying float vPat;varying vec3 vOP;varying vec3 vWP;varying vec3 vON;\n'+NOISE+s.fragmentShader.replace('#include <common>','#include <common>'+BUMP).replace('#include <color_fragment>',`#include <color_fragment>
 float H_=0.,R_=0.;{vec3 q=vOP+.013;float n=vn(q*6.)*.6+vn(q*21.)*.4;diffuseColor.rgb*=.87+.26*n;vec3 an=abs(vON);H_=n*.012;R_=(n-.5)*.16;float fd=1.-smoothstep(.02,.09,length(fwidth(q)));
 vec2 uv=an.y>max(an.x,an.z)?q.xz:(an.x>an.z?q.zy:q.xy);
 if(vPat>.5&&vPat<1.5){vec2 b=uv*vec2(2.4,4.8);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float e=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y));diffuseColor.rgb*=mix(.6,1.,smoothstep(.03,.13,e))*(.84+.3*h3(vec3(floor(b),1.)));H_=smoothstep(.02,.16,e)*(.03+.014*h3(vec3(floor(b),4.)))+n*.016;R_=.12-.2*smoothstep(.03,.13,e)*n;}
 else if(vPat>1.5&&vPat<2.5){vec2 b=vec2((an.x>an.z?q.z:q.x)*4.6,q.y*6.);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);diffuseColor.rgb*=mix(.55,1.08,smoothstep(0.,.45,f.y+.12*sin(f.x*3.1416)))*(.86+.28*h3(vec3(floor(b),2.)));H_=smoothstep(0.,.5,f.y+.12*sin(f.x*3.1416))*.035-f.y*.018+n*.006;R_=-.26+.3*n;}
 else if(vPat>2.5&&vPat<3.5){float p=uv.x*4.4;float g=vn(vec3(uv.x*26.,uv.y*2.4,floor(p)));diffuseColor.rgb*=mix(.58,1.,smoothstep(0.,.1,min(fract(p),1.-fract(p))))*(.78+.36*g);H_=smoothstep(0.,.12,min(fract(p),1.-fract(p)))*.02+g*.008;R_=-.1+.24*g;}
 else if(vPat>5.5){float m=vn(vWP*2.2)*.6+vn(vWP*7.)*.4;float cr=smoothstep(.0,.07,abs(vn(q*3.2+4.)-.5));diffuseColor.rgb*=(.55+.75*m)*mix(.62,1.,cr);float ms=smoothstep(.35,.75,vON.y)*smoothstep(.42,.6,m);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.2,.045)*(.6+.8*n),ms);H_=cr*.02+n*.03+ms*.012;R_=.05+.1*ms;}
 else if(vPat>4.5){float a=atan(vON.x,vON.z);float rd=vn(vec3(a*9.,q.y*3.2,3.));float r2=vn(vec3(a*24.,q.y*9.,7.));float b=smoothstep(.25,.7,rd*.7+r2*.3);diffuseColor.rgb*=.5+.85*b;H_=b*.035+r2*.01;R_=.1;}
 else if(vPat>3.5){float l=vn(vWP*5.5)*.55+vn(vWP*13.)*.45;diffuseColor.rgb*=.42+1.15*l;diffuseColor.rgb+=vec3(.05,.06,0.)*smoothstep(.62,.85,l);}
 H_*=fd;diffuseColor.rgb*=mix(1.,mix(.62,1.,smoothstep(0.,.7,vWP.y)),1.-smoothstep(.3,.8,vON.y));}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+R_,.05,1.);').replace('#include <normal_fragment_maps>',QT?'\n#ifndef FLAT_SHADED\n if(vPat>3.5&&vPat<4.5)normal=normalize(vNormal);else\n#endif\n normal=bumpN(normal,H_);':'')};m.extensions={derivatives:true};
 m.customProgramCacheKey=()=>'skin3D';return m}
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const MC={};
function mat(c,o){const k=c+JSON.stringify(o||{});if(MC[k])return MC[k];const p=Object.assign({roughness:.82,flatShading:true},o);if(p.emissive)p.emissive=lin(p.emissive);p.color=lin(c);const m=skin3D(new THREE.MeshStandardMaterial(p));m.userData.bk=JSON.stringify(o||{});m.userData.o=p;m.userData.pat=PATS[c]||0;return MC[k]=m}
function mk(geo,c,o){const m=new THREE.Mesh(geo,mat(c,o));m.castShadow=m.receiveShadow=true;return m}
const SM={flatShading:false};
// caixa com quina chanfrada: a aresta pega luz, como numa peça de verdade
function bevel(w,h,d){const s=[w/2,h/2,d/2],b=Math.min(.045,Math.min(w,h,d)*.16),P=[],q=(...v)=>{const[a,b2,c]=v,n=[(b2[1]-a[1])*(c[2]-a[2])-(b2[2]-a[2])*(c[1]-a[1]),(b2[2]-a[2])*(c[0]-a[0])-(b2[0]-a[0])*(c[2]-a[2]),(b2[0]-a[0])*(c[1]-a[1])-(b2[1]-a[1])*(c[0]-a[0])],m=[0,1,2].map(i=>v.reduce((t,p)=>t+p[i],0));if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0)v.reverse();for(let i=2;i<v.length;i++)P.push(...v[0],...v[i-1],...v[i])},pt=(A,sg)=>[0,1,2].map(i=>sg[i]*(i===A?s[i]:s[i]-b)),S=[-1,1];
 for(let A=0;A<3;A++){const U=(A+1)%3,V=(A+2)%3,g=(a,u,v)=>{const t=[];t[A]=a;t[U]=u;t[V]=v;return t};for(const a of S)q(pt(A,g(a,-1,-1)),pt(A,g(a,1,-1)),pt(A,g(a,1,1)),pt(A,g(a,-1,1)));for(const u of S)for(const v of S)q(pt(U,g(-1,u,v)),pt(U,g(1,u,v)),pt(V,g(1,u,v)),pt(V,g(-1,u,v)))}
 for(const x of S)for(const y of S)for(const z of S)q(pt(0,[x,y,z]),pt(1,[x,y,z]),pt(2,[x,y,z]));const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));G.computeVertexNormals();return G}
function box(p,w,h,d,c,x=0,y=0,z=0,o){const m=mk(QT&&Math.min(w,h,d)>.07?bevel(w,h,d):new THREE.BoxGeometry(w,h,d),c,o);m.position.set(x,y+h/2,z);p.add(m);return m}
function cyl(p,rt,rb,h,c,x=0,y=0,z=0,s=8,o){const m=mk(new THREE.CylinderGeometry(rt,rb,h,s>=8?Math.max(s,16):s),c,s>=8?Object.assign({flatShading:false},o):o);m.position.set(x,y+h/2,z);p.add(m);return m}
// telhado: fileiras de telha sobrepostas, com beiral e pináculo
function roofGeo(r,h,s,n){const L=[],a=new THREE.Matrix4();for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,k=t=>r*(1-t)*(1+.1*(1-t)*(1-t)),g=new THREE.CylinderGeometry(k(t1)+.004,k(t0)+r*.035,h/n+h*.012,s,1,true);g.applyMatrix4(a.makeTranslation(0,-h/2+h*(t0+t1)/2,0));const u=new THREE.RingGeometry(Math.max(.001,k(t0)-r*.07),k(t0)+r*.035,s,1,s===4?Math.PI/4:Math.PI/2);u.applyMatrix4(a.makeRotationX(Math.PI/2));if(s===4)u.applyMatrix4(a.makeRotationY(Math.PI/4));u.applyMatrix4(a.makeTranslation(0,-h/2+h*t0-h*.006,0));for(const q of[g,u]){const w=q.toNonIndexed();L.push(w)}}
 let m=0;for(const g of L)m+=g.attributes.position.count;const P=new Float32Array(m*3),N=new Float32Array(m*3);let i=0;for(const g of L){P.set(g.attributes.position.array,i*3);N.set(g.attributes.normal.array,i*3);i+=g.attributes.position.count}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));return G}
function cone(p,r,h,c,x=0,y=0,z=0,s=4,o){if(PATS[c]===2){const m=mk(roofGeo(r,h,s>=8?16:s,Math.max(4,Math.min(9,Math.round(r*4+h*2)))),c,s>=8?Object.assign({flatShading:false},o):o);m.position.set(x,y+h/2,z);if(s===4)m.rotation.y=Math.PI/4;p.add(m);const k=Math.min(.09,r*.075);sph(p,k,k,k,'#e0b040',x,y+h+k*.4,z,{metalness:.9,roughness:.3});cone(p,k*.45,k*3,'#e0b040',x,y+h+k,z,8,{metalness:.9,roughness:.3});return m}
 const m=mk(new THREE.ConeGeometry(r,h,s>=8?Math.max(s,16):s),c,s>=8?Object.assign({flatShading:false},o):o);m.position.set(x,y+h/2,z);if(s===4)m.rotation.y=Math.PI/4;p.add(m);return m}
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
 float H_=0.;{vec3 q=vec3(vWP.xz,3.);float big=vn(q*.22),mid=vn(q*.9),fine=vn(q*5.),tiny=vn(q*17.);float r=length(vOP.xz)-eg(atan(vOP.z,vOP.x));
 vec3 gr=mix(vec3(.075,.165,.028),vec3(.18,.29,.052),big*.6+mid*.4);gr=mix(gr,vec3(.27,.30,.09),smoothstep(.62,.85,mid)*.45);gr*=.62+.42*fine+.36*tiny;
 vec3 dirt=vec3(.25,.165,.085)*(.7+.35*fine+.25*tiny);gr=mix(gr,dirt,smoothstep(.70,.82,vn(q*.42+7.))*.75);
 vec3 sd=vec3(.66,.52,.31)*(.82+.16*fine+.16*tiny);sd=mix(sd,vec3(.30,.225,.13),smoothstep(-.42,-.66,vWP.y));sd=mix(sd,vec3(.12,.27,.26),smoothstep(-.75,-1.7,vWP.y));
 float e=smoothstep(22.1,22.9,r+(mid-.5)*1.6+(fine-.5)*.7);vec3 c=mix(gr,sd,e);
 vec2 g=abs(fract(vWP.xz)-.5);float ln=smoothstep(.46,.5,max(g.x,g.y))*step(max(abs(vOP.x),abs(vOP.z)),14.01);c=mix(c,c*1.9+.05,ln*(.07+.5*uGrid));
 float cl=vn(vec3(vWP.xz*.075+vec2(uT*.035,uT*.02),1.))*.7+vn(vec3(vWP.xz*.2+vec2(uT*.05,0.),5.))*.3;c*=mix(1.,.72,smoothstep(.55,.75,cl));
 H_=mix(fine*.05+tiny*.03+mid*.05,fine*.03+tiny*.012+.012*sin(r*9.+mid*8.),e)*(1.-smoothstep(.03,.14,length(fwidth(vWP.xz))));diffuseColor.rgb=c;}`).replace('#include <common>','#include <common>'+BUMP).replace('#include <normal_fragment_maps>',QT?'normal=bumpN(normal,H_);':'')};m.extensions={derivatives:true};return m})();
let MOITA=null;const ARV=[];const TREES=[];function island(p){const m=new THREE.Mesh(islGeo,islMat);m.renderOrder=1;m.receiveShadow=true;p.add(m);return m}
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
 for(let i=0;i<[95,130,150][QT];i++){const a=rnd(0,Math.PI*2),r=rnd(15.5,21.8),px=Math.cos(a)*r,pz=Math.sin(a)*r;if(Math.abs(px)<14.6&&Math.abs(pz)<14.6)continue;if(Math.min(Math.abs(px),Math.abs(pz))<2.6)continue;TREES.push([px,pz]);KIND[i%4].push(M4(px,0,pz,rnd(.75,1.35),rnd(0,7),rnd(.9,1.2)))}
 function leafMat(c){const k='leaf'+c;if(MC[k])return MC[k];const O={flatShading:false,roughness:.72,side:THREE.DoubleSide,envMapIntensity:.55},m=mat(c,O).clone();skin3D(m);m.userData={bk:JSON.stringify(O),o:mat(c,O).userData.o,pat:4};return MC[k]=m}
 // tronco e galhos: tubo que segue uma curva, com raízes abertas embaixo
 const tube=(g,pts,rs,c,sg=8)=>{const cv2=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n=Math.max(3,pts.length*2),P=[],N=[],I=[],u=new THREE.Vector3(),w=new THREE.Vector3();for(let i=0;i<=n;i++){const t=i/n,p=cv2.getPoint(t),d=cv2.getTangent(t),f=t*(rs.length-1),a=Math.min(rs.length-2,f|0),r=rs[a]+(rs[a+1]-rs[a])*(f-a);u.set(1,0,0).addScaledVector(d,-d.x).normalize();w.crossVectors(d,u);for(let k=0;k<=sg;k++){const q=k/sg*Math.PI*2,e=r*(1+(i===0&&p.y<.05?.38*Math.max(0,Math.sin(q*4+1)):0)),X=Math.cos(q),Y=Math.sin(q);P.push(p.x+(u.x*X+w.x*Y)*e,p.y+(u.y*X+w.y*Y)*e,p.z+(u.z*X+w.z*Y)*e);N.push(u.x*X+w.x*Y,u.y*X+w.y*Y,u.z*X+w.z*Y)}}
  for(let i=0;i<n;i++)for(let k=0;k<sg;k++){const a=i*(sg+1)+k,b=a+sg+1;I.push(a,a+1,b,b,a+1,b+1)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setIndex(I);const m=mk(G,c,SM);g.add(m);return cv2};
 // folhas soltas: cada uma é uma lâmina dobrada, com a luz da copa inteira
 const LQ=[.32,.7,1][QT];
 const leaves=(g,cl,n,sz,cs)=>{const T=[[],[]],TN=[[],[]],a=new THREE.Vector3(),d=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);const cx=new THREE.Vector3();cl.forEach(c=>cx.add(a.set(c[0],c[1],c[2])));cx.divideScalar(cl.length);n=n*LQ|0;sz/=Math.sqrt(LQ);
  for(let i=0;i<n;i++){const c=cl[i%cl.length];d.set(rnd(-1,1),rnd(-.75,1),rnd(-1,1)).normalize();const r=c[3]*rnd(.86,1.1);a.set(c[0]+d.x*r,c[1]+d.y*r*c[4],c[2]+d.z*r);u.crossVectors(d,Y).normalize();w.crossVectors(u,d);const q=rnd(-1.2,1.2),l=sz*rnd(.75,1.3),h=l*.42;const e=u.clone().multiplyScalar(Math.sin(q)).addScaledVector(w,-Math.cos(q)).addScaledVector(d,rnd(.15,.6)).normalize(),sd=new THREE.Vector3().crossVectors(e,d).normalize();
   const p0=a.clone(),p1=a.clone().addScaledVector(e,l*.45).addScaledVector(sd,h).addScaledVector(d,l*.08),p2=a.clone().addScaledVector(e,l*.45).addScaledVector(sd,-h).addScaledVector(d,l*.08),p3=a.clone().addScaledVector(e,l).addScaledVector(d,-l*.12),nn=a.clone().sub(cx).normalize().multiplyScalar(.6).addScaledVector(d,.7).addScaledVector(sd,rnd(-.25,.25)).normalize(),k=Math.random()<.55?0:1;for(const v of[p0,p1,p2,p2,p1,p3]){T[k].push(v.x,v.y,v.z);TN[k].push(nn.x,nn.y,nn.z)}}
  T.forEach((P,k)=>{if(!P.length)return;const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(TN[k],3));const m=mk(G,cs[k],SM);m.material=leafMat(cs[k]);g.add(m)})};
 const leaf=(g,r,c,x,y,z,sy=.85)=>{const m=mk(rough(new THREE.IcosahedronGeometry(r,QT?1:0),.16,3/r*.9),c,SM);m.material=leafMat(c);const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();n.setXYZ(i,v.x,v.y,v.z)}m.position.set(x,y,z);m.scale.y=sy;g.add(m)};
 // copa: miolo escuro + folhas por fora
 const crown=(g,cl,n,sz,cs,core)=>{for(const c of cl)leaf(g,c[3]*.86,core,c[0],c[1],c[2],c[4]);leaves(g,cl,n,sz,cs)};
 // pinheiro: camadas de ramos caídos com agulhas
 const pine=(g,cs,H=3.1,W=.98)=>{tube(g,[[0,-.05,0],[.02,H*.4,.01],[0,H*.92,0]],[.17,.1,.02],'#5d4430');const T=[[],[]],TN=[[],[]],nt=[6,8,10][QT];for(let t=0;t<nt;t++){const f=t/(nt-1),y=.62+(H-.85)*f,R=W*(1-f*.86)*(1+.08*Math.sin(t*2.3)),nb=Math.round((9-4*f)*[.8,1,1.15][QT]),a0=t*.9;for(let b=0;b<nb;b++){const a=a0+b/nb*Math.PI*2+rnd(-.12,.12),r=R*rnd(.86,1.1),ca=Math.cos(a),sa=Math.sin(a),dr=.34*r+.06,w=r*.34,k=(t+b)%2,seg=4;
    const at=(u,s)=>{const q=r*u,ww=w*Math.sin(Math.PI*Math.min(1,.18+u*.82))*(s?1:0)*(u>.97?.1:1)*(1+.0*u);return[ca*q-sa*ww*s,y+.1*(1-u)-dr*u*u-Math.abs(s)*w*.32,sa*q+ca*ww*s]},put=(p,s)=>{T[k].push(...p);const n=[p[0]*.75-sa*s*.35,.55+f*.2,p[2]*.75+ca*s*.35],l=Math.hypot(...n);TN[k].push(n[0]/l,n[1]/l,n[2]/l)};
    for(let i=0;i<seg;i++){const u0=i/seg,u1=(i+1)/seg;for(const s of[-1,1]){const o0=at(u0,0),o1=at(u1,0),e0=at(u0+.12,s),e1=at(Math.min(1.06,u1+.13),s*.8);put(o0,0);put(o1,0);put(e1,s);if(i||1){put(o0,0);put(e1,s);put(e0,s*.7)}}}}}
  T.forEach((P,k)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(TN[k],3));const m=mk(G,cs[k],SM);m.material=leafMat(cs[k]);g.add(m)});const tp=new THREE.ConeGeometry(.12,.5,7);const m=mk(tp,cs[0],SM);m.material=leafMat(cs[0]);m.position.y=H-.02;g.add(m)};
 const T1=new THREE.Group();pine(T1,['#2b6330','#3b7a35']);inst(T1,KIND[0]);
 const T2=new THREE.Group();tube(T2,[[0,-.06,0],[.05,.5,.02],[-.03,1.05,0],[.03,1.6,.03]],[.21,.13,.1,.04],'#5d4430',9);tube(T2,[[0,.72,0],[.25,1.05,.08],[.52,1.35,.15]],[.075,.05,.02],'#5d4430',6);tube(T2,[[-.01,.82,0],[-.22,1.12,-.12],[-.44,1.4,-.26]],[.07,.045,.02],'#5d4430',6);crown(T2,[[0,1.62,0,.66,.86],[.54,1.42,.16,.46,.85],[-.46,1.46,-.27,.45,.85],[.06,2.1,.1,.42,.85],[.1,1.45,-.5,.36,.8]],430,.2,['#4d8c30','#6ba33c'],'#2c5a22');inst(T2,KIND[1]);
 const T3=new THREE.Group();pine(T3,['#275a3a','#366f46'],3.3,.86);inst(T3,KIND[2].map(m=>m.clone().scale(new THREE.Vector3(.8,1.1,.8))));
 const T4=new THREE.Group();tube(T4,[[0,-.05,0],[-.05,.6,.03],[.04,1.2,0],[0,1.8,.02]],[.15,.09,.075,.03],'#7d6a56',8);tube(T4,[[.02,1,0],[.2,1.45,.1],[.32,1.8,.2]],[.05,.035,.015],'#7d6a56',6);tube(T4,[[-.02,.9,0],[-.2,1.25,.15],[-.32,1.5,.26]],[.05,.03,.015],'#7d6a56',6);crown(T4,[[0,1.68,0,.52,1.12],[.32,1.98,.22,.4,.95],[-.32,1.55,.26,.37,.9],[.02,2.3,-.06,.32,1]],340,.19,['#6c962f','#92b545'],'#41621f');inst(T4,KIND[3]);
 MOITA=(g,x,y,z,r)=>{const b=new THREE.Group();b.position.set(x,y,z);g.add(b);crown(b,[[0,0,0,r*.92,.95]],260,.15,['#3f8a3a','#5da23f'],'#23541f');return b};
 ARV.push(T1,T2,T3,T4);
 const BU=new THREE.Group();crown(BU,[[0,.2,0,.33,.8],[.28,.15,.1,.24,.8],[-.2,.13,.16,.2,.8]],110,.15,['#4a8430','#67a03c'],'#2c5a22');const bm=[];for(let i=0;i<46;i++){const a=rnd(0,7),r=rnd(14.8,22);const x=Math.cos(a)*r,z=Math.sin(a)*r;if((Math.abs(x)>14.4||Math.abs(z)>14.4)&&Math.min(Math.abs(x),Math.abs(z))>1.8)bm.push(M4(x,0,z,rnd(.7,1.4),rnd(0,7)))}inst(BU,bm);
 const RK=new THREE.Group();const rk=mk(rough(rough(new THREE.IcosahedronGeometry(.6,QT?3:1),.3,2.4),.09,8),'#8b8f8c',{roughness:.9});rk.scale.y=.65;rk.position.y=.12;RK.add(rk);const rm=[];for(let i=0;i<44;i++){const a=rnd(0,7),r=i%3?rnd(15,22):rnd(23,25.4);if(Math.min(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))*r>2)rm.push(M4(Math.cos(a)*r,i%3?0:-.25,Math.sin(a)*r,rnd(.35,1.25),rnd(0,7),rnd(.8,1.3)))}inst(RK,rm);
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

