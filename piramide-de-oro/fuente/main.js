import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = new URLSearchParams(location.search);
const FIJO = Q.has('t') ? parseFloat(Q.get('t')) : null; // ?t=segundos congela la escena (revisión)
const movil = matchMedia('(pointer:coarse)').matches;
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────── utilidades ───────── */
let semilla = 11;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const mezcla = THREE.MathUtils.lerp, suave = THREE.MathUtils.smoothstep;
function h2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function ruido(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return mezcla(mezcla(h2(i, j), h2(i + 1, j), f), mezcla(h2(i, j + 1), h2(i + 1, j + 1), f), g);
}
const GLSL_RUIDO = `
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;

/* ───────── oro ─────────
   Bloques procedurales: cada placa tiene su inclinación, pulido y tono, así el reflejo se quiebra
   de una a otra como en metal real. Las UV van en metros. */
const ORO = new THREE.Color(1.0, 0.74, 0.30);
function oro({ bw = 2, bh = 1, inclina = 0.03, rug = 0.2, junta = 0.025, relieve = null, lado = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: ORO, metalness: 1, roughness: rug, side: lado });
  if (relieve) { m.normalMap = relieve.n; m.map = relieve.m; m.normalScale.set(1.1, 1.1); }
  m.onBeforeCompile = (s) => {
    s.uniforms.uB = { value: new THREE.Vector4(bw, bh, inclina, junta) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vM;uniform vec4 uB;' + GLSL_RUIDO)
      .replace('#include <map_fragment>', relieve
        ? '#ifdef USE_MAP\nfloat gl=texture2D(map,vMapUv).r;diffuseColor.rgb*=mix(vec3(.16,.09,.05),vec3(1.),smoothstep(.1,.9,gl));\n#endif' : '')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 bq=vM/uB.xy; float fila=floor(bq.y); bq.x+=hh(vec2(fila,3.7))*.9+.5*mod(fila,2.);
        vec2 bid=vec2(floor(bq.x),fila), bf=fract(bq); vec2 bd=min(bf,1.-bf)*uB.xy;
        float aa=max(length(fwidth(vM)),1e-4); float lejos=clamp(uB.w*2./aa,0.,1.);
        float bj=smoothstep(uB.w,uB.w+aa*1.2,min(bd.x,bd.y));
        float r1=hh(bid+.5),r2=hh(bid+17.3),r3=hh(bid+41.9);
        float cerca=clamp(.12/aa,0.,1.);
        float mancha=fbm(vM*.55+r1*9.);
        diffuseColor.rgb*=mix(1.,mix(.22,1.,bj),lejos)*(.93+.09*r3);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.,.86,.68),smoothstep(.45,.8,mancha)*.25);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor*(.82+.36*r2)+smoothstep(.4,.85,mancha)*.16+(1.-bj)*.3*lejos,.06,1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ux=dFdx(vM),uy=dFdy(vM);
        float dt=ux.x*uy.y-ux.y*uy.x; if(abs(dt)>1e-12){
        vec3 T=normalize((px*uy.y-py*ux.y)/dt),B=normalize((py*ux.x-px*uy.x)/dt);
        vec2 inc=(vec2(r1,r2)-.5)*2.*uB.z;
        float e=.06; float n0=vn(vM*2.3+r1*50.); vec2 on=vec2(vn((vM+vec2(e,0.))*2.3+r1*50.)-n0,vn((vM+vec2(0.,e))*2.3+r1*50.)-n0)/e;
        inc+=on*.012*cerca;
        normal=normalize(normal+T*inc.x+B*inc.y);}}`);
  };
  m.customProgramCacheKey = () => 'oro' + (relieve ? 1 : 0);
  return m;
}
/* Caja (o tronco de pirámide) con UV en metros */
function bloque(w, h, d, arriba = 1, arribaD = arriba) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    u.setXY(i, nx > .5 ? z + 50 : x + 50, ny > .5 ? z + 50 : y + h / 2);
    if (y > 0) { p.setX(i, x * arriba); p.setZ(i, z * arribaD); }
  }
  g.computeVertexNormals(); return g;
}
function piramide(b, h, vano) { // b = media base
  const P = [], U = [], ap = Math.hypot(b, h), E = [[-b, b], [b, b], [b, -b], [-b, -b]];
  if (vano) { // cara frontal con el hueco de la puerta
    const [m, alto] = vano, q = new THREE.Shape([[0, 0], [b - m, 0], [b - m, alto], [b + m, alto], [b + m, 0], [2 * b, 0], [b, ap]].map((v) => new THREE.Vector2(...v)));
    const g = new THREE.ShapeGeometry(q).toNonIndexed().attributes.position;
    for (let i = 0; i < g.count; i++) { const u = g.getX(i), v = g.getY(i); P.push(u - b, v * h / ap, b - v * b / ap); U.push(u, v); }
  }
  for (let i = vano ? 1 : 0; i < 4; i++) {
    const a = E[i], c = E[(i + 1) % 4];
    P.push(a[0], 0, a[1], c[0], 0, c[1], 0, h, 0); U.push(i * 300, 0, i * 300 + 2 * b, 0, i * 300 + b, ap);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals(); return g;
}
const malla = (g, m, x = 0, y = 0, z = 0, padre) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); padre && padre.add(o); return o; };

/* ───────── fuego y halos ───────── */
const relojes = [];
const uT = { value: 0 };
function fuego(ancho, alto, brillo = 1) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT, uF: { value: azar() * 50 }, uK: { value: brillo } },
    vertexShader: `varying vec2 v;void main(){v=uv;vec4 c=modelMatrix*vec4(0,0,0,1);vec3 a=cameraPosition-c.xyz;a.y=0.;a=normalize(a);
      vec3 r=vec3(a.z,0,-a.x);vec3 w=c.xyz+r*position.x+vec3(0,position.y,0);gl_Position=projectionMatrix*viewMatrix*vec4(w,1);}`,
    fragmentShader: `varying vec2 v;uniform float uT,uF,uK;${GLSL_RUIDO}
      void main(){vec2 p=v;p.x=(p.x-.5)*2.;float t=uT*1.7+uF;
      float n=fbm(vec2(p.x*1.8+uF,p.y*2.4-t*1.5));p.x+=(n-.5)*1.1*p.y;
      float w=.62*pow(max(1.-p.y,0.),.75)*smoothstep(-.08,.16,p.y);
      float d=1.-smoothstep(w*.15,w+.02,abs(p.x));d*=smoothstep(1.,.35,p.y+(n-.5)*.9);
      vec3 c=mix(vec3(1.,.16,.015),vec3(1.,.62,.16),smoothstep(.15,.75,d));c=mix(c,vec3(1.,.9,.6),smoothstep(.75,1.,d));
      gl_FragColor=vec4(c*d*2.6*uK,1.);}` });
  const g = new THREE.PlaneGeometry(ancho, alto); g.translate(0, alto / 2, 0);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
const perfil = (pts, seg = 40) => {
  const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg), u = g.attributes.uv, p = g.attributes.position;
  let r = 0; pts.forEach((q) => (r = Math.max(r, q[0])));
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.round(6.283 * r), p.getY(i)); return g;
};

/* ───────── EXTERIOR ───────── */
const SOL = V(-0.62, 0.2, 0.42).normalize();
function cielo(env) {
  return new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uS: { value: SOL }, uE: { value: env ? 1 : 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*400.,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 uS;uniform float uE;${GLSL_RUIDO}
      void main(){vec3 r=normalize(d);float y=max(r.y,0.),s=max(dot(r,uS),0.);
      vec3 c=mix(vec3(1.0,.52,.22),vec3(.62,.3,.27),smoothstep(0.,.16,y));c=mix(c,vec3(.23,.18,.31),smoothstep(.12,.42,y));c=mix(c,vec3(.055,.07,.17),smoothstep(.35,1.,y));
      c+=vec3(1.,.5,.16)*(pow(s,6.)*.5+pow(s,40.)*.8);
      vec2 q=r.xz/(r.y+.13);float n=fbm(q*vec2(.55,1.25)+3.);n=smoothstep(.47,.82,n+fbm(q*3.)*.16)*smoothstep(.015,.14,r.y);
      vec3 nube=mix(vec3(.5,.22,.2),vec3(1.5,.72,.3),pow(s*.5+.5,2.)*.75+.12);c=mix(c,nube,n*.78);
      float e=step(.9975,hh(floor(r.xz/(r.y+.4)*260.)))*smoothstep(.4,.85,r.y)*(1.-n);c+=e*.7*(1.-uE);
      c+=vec3(9.,5.6,2.6)*smoothstep(.9992,.9997,dot(r,uS))*(1.-uE*.6);
      if(uE>.5){ // entorno para el oro: cenit cálido y una gran nube encendida detrás del visitante
        c=mix(c,c*vec3(1.5,1.1,.75)+vec3(.2,.12,.05),smoothstep(.2,.8,y));
        float k=max(dot(r,normalize(vec3(-.12,.93,.34))),0.);c+=vec3(1.9,1.22,.62)*smoothstep(.86,.995,k+(fbm(q*2.)-.5)*.12);
        c=mix(c,vec3(.42,.24,.12),smoothstep(.0,-.05,r.y));c=pow(max(c,0.),vec3(1.5))*.8;c=mix(vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.08,1.,.86),c,.38)*1.12;}
      if(uE<.5){c=pow(c,vec3(1.22))*.74;c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.86);}gl_FragColor=vec4(c,1.);}` }));
}
function texRuidoAgua() {
  const S = 256, d = new Uint8Array(S * S * 4), w = 2 * Math.PI / S, O = [[3, 1, 1], [-2, 5, .8], [7, -4, .5], [-9, -7, .4], [13, 5, .25], [4, 15, .25], [-17, 9, .15]];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let a = 0, b = 0; O.forEach(([m, n, k], q) => { const c = Math.cos((m * i + n * j) * w + q * 2.1) * k; a += c * m * .035; b += c * n * .035; });
    const l = Math.hypot(a, b, 1), k = (j * S + i) * 4; d[k] = (a / l * .5 + .5) * 255; d[k + 1] = (b / l * .5 + .5) * 255; d[k + 2] = (1 / l * .5 + .5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
let agua, aguaVR;
function estatua(buf) {
  const c = new Uint32Array(buf, 0, 2), b = new Float32Array(buf, 8, 6), nv = c[0], q = new Uint16Array(buf, 32, nv * 3), ix = new Uint16Array(buf.slice(32 + nv * 6, 32 + nv * 6 + c[1] * 2)), oc = new Uint8Array(buf, 32 + nv * 6 + c[1] * 2, nv);
  const p = new Float32Array(nv * 3), k = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) { p[i] = b[i % 3] + q[i] / 65535 * b[3 + i % 3]; k[i] = Math.pow(oc[Math.floor(i / 3)] / 255, [1.1, 1.35, 1.7][i % 3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); return g;
}
function exterior(pmrem, relieve, colosos) {
  const s = new THREE.Scene(); s.add(cielo(false)); s.fog = new THREE.Fog(0x7d4a35, 200, 1300);
  const e = new THREE.Scene(); e.add(cielo(true)); s.environment = pmrem.fromScene(e, 0.004).texture; s.environmentIntensity = .95;

  const sol = new THREE.DirectionalLight(0xffdcae, 1.9); sol.position.copy(SOL).multiplyScalar(320); sol.target.position.set(0, 0, 40); s.add(sol, sol.target);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); const c = sol.shadow.camera; c.left = -190; c.right = 190; c.top = 150; c.bottom = -150; c.near = 10; c.far = 760; sol.shadow.bias = -.0006; sol.shadow.normalBias = .4;
  const destello = new THREE.DirectionalLight(0xffe0b0, .16); destello.position.set(-60, 320, 120); s.add(destello);

  // desierto
  const g = new THREE.PlaneGeometry(1900, 1900, 260, 260); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), dx = Math.max(Math.abs(x) - 70, 0), dz = Math.max(z > 0 ? z - 215 : -z - 80, 0), k = suave(Math.hypot(dx, dz), 0, 190);
    const a = ruido(x * .006 + 9, z * .0095 + 3), b = 1 - Math.abs(ruido(x * .011 + z * .004, z * .016) * 2 - 1);
    p.setY(i, k * (a * 26 + b * b * 13 - 8) - .06 - (1 - k) * (Math.abs(x) < 9.5 && z > 68 && z < 192 ? 3 : 0));
  }
  g.computeVertexNormals();
  const arena = new THREE.MeshStandardMaterial({ color: 0xb08a5c, roughness: 1, envMapIntensity: .32 });
  arena.onBeforeCompile = (h) => {
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + GLSL_RUIDO)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb*=.8+.35*fbm(vW.xz*.09)+.1*(vn(vW.xz*14.)-.5);`)
      .replace('#include <normal_fragment_maps>', `
        {float aa=length(fwidth(vW.xz));float k=clamp(.22/aa,0.,1.);float w=fbm(vW.xz*.12)*9.;float f=(vW.x*.5+vW.z)*3.6+w;
        vec3 ond=vec3(.45,0.,1.)*cos(f)*.2*k*(.4+vn(vW.xz*.2));vec2 q=vW.xz*.35;float n0=fbm(q);
        ond+=vec3(fbm(q+vec2(.1,0.))-n0,0.,fbm(q+vec2(0.,.1))-n0)*2.2;
        normal=normalize(normal-(viewMatrix*vec4(ond,0.)).xyz);}`);
  };
  malla(g, arena, 0, 0, 0, s).receiveShadow = true;

  // la gran pirámide y sus dos hermanas
  const B = 60, H = 76, piel = oro({ bw: 3.1, bh: 1.55, inclina: .011, rug: .17, junta: .03 });
  const G = malla(piramide(B, H, [3.4, 11.4]), piel, 0, 0, 0, s); G.castShadow = true;
  const lejos = oro({ bw: 3.4, bh: 1.7, inclina: .014, rug: .22, junta: .04 });
  malla(piramide(44, 56), lejos, -205, 0, -190, s); malla(piramide(34, 43), lejos, 190, 0, -230, s);
  const punta = malla(piramide(B * .062, H * .062), new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 1, roughness: .08, emissive: 0xffa640, emissiveIntensity: 1.7 }), 0, H * .9395, 0, s);
  const haz = malla(new THREE.CylinderGeometry(5, .5, 190, 32, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT },
    vertexShader: 'varying vec2 v;varying vec3 n,e;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec2 v;varying vec3 n,e;uniform float uT;void main(){float a=pow(abs(dot(normalize(n),e)),2.2)*pow(1.-v.y,2.1);gl_FragColor=vec4(vec3(1.,.68,.3)*a*(.34+.03*sin(uT*1.3)),1.);}' }), 0, H + 94, 0, s);

  // plaza, estanque y calzada
  const plaza = oro({ bw: 2.4, bh: 2.4, inclina: .012, rug: .34, junta: .03 }); plaza.color.set(0xb98a4a);
  const suelo = (w, d, x, z) => { const o = malla(bloque(w, .5, d), plaza, x, .02, z, s); o.receiveShadow = true; };
  suelo(17, 120, -17.5, 130); suelo(17, 120, 17.5, 130); suelo(52, 14, 0, 63.2); suelo(52, 22, 0, 201);
  const fino = new THREE.MeshStandardMaterial({ color: ORO, metalness: 1, roughness: .19 });
  const borde = oro({ bw: 2.2, bh: 1, rug: .16, inclina: .02 });
  [[-9.3, 130, .7, 120], [9.3, 130, .7, 120], [0, 70.3, 19.3, .7], [0, 189.8, 19.3, .7]].forEach(([x, z, w, d]) => { const o = malla(bloque(w, .75, d), borde, x, .1, z, s); o.castShadow = true; });
  const ag = new THREE.PlaneGeometry(18.2, 119);
  agua = new Water(ag, { textureWidth: movil ? 512 : 1024, textureHeight: movil ? 512 : 1024, waterNormals: texRuidoAgua(), sunDirection: SOL, sunColor: 0xffb060, waterColor: 0x0a1416, distortionScale: .55, fog: true });
  agua.material.uniforms.size.value = 5; agua.rotation.x = -Math.PI / 2; agua.position.set(0, .22, 130); s.add(agua);
  aguaVR = malla(ag, new THREE.MeshStandardMaterial({ color: 0x0c1a1e, roughness: .05, metalness: .85 }), 0, .22, 130, s); aguaVR.rotation.x = -Math.PI / 2; aguaVR.visible = false;

  // obeliscos
  const ob = oro({ bw: 9, bh: 9, inclina: 0, rug: .17, junta: .0, relieve: relieve(3.2, 6.4) });
  for (const z of [98, 126, 154, 182]) for (const x of [-17, 17]) {
    malla(bloque(3.4, 1.3, 3.4, .94), borde, x, .85, z, s).castShadow = true;
    malla(bloque(1.9, 13, 1.9, .66), ob, x, 8, z, s).castShadow = true;
    malla(piramide(.63, 1.5), borde, x, 14.5, z, s).castShadow = true;
  }

  // portada
  const P = new THREE.Group(); P.position.z = 60; s.add(P); const jer = oro({ bw: 40, bh: 40, inclina: 0, rug: .2, junta: 0, relieve: relieve(7, 7) });
  for (const x of [-7.4, 7.4]) {
    malla(bloque(8, 15, 11, .86, .84), jer, x, 7.5, -2.5, P).castShadow = true;
    malla(bloque(7.6, 1.1, 10, 1.1, 1.08), fino, x, 15.5, -2.5, P).castShadow = true;
  }
  malla(bloque(8, 3, 9), fino, 0, 10.4, -3, P); malla(bloque(8.4, .8, 9.8, 1.06), fino, 0, 12.3, -3, P);
  const disco = malla(new THREE.SphereGeometry(.95, 40, 24), new THREE.MeshStandardMaterial({ color: 0xffc860, metalness: 1, roughness: .1, emissive: 0xff9a20, emissiveIntensity: .12 }), 0, 10.5, 1.5, P); disco.scale.z = .45;
  for (const l of [-1, 1]) for (let f = 0; f < 3; f++) for (let i = 0; i < 8 - f; i++) { // alas del disco solar
    const a = malla(bloque(.3, .78 - f * .1, .12, .8), fino, l * (1.05 + i * .33), 10.75 - f * .42 + i * .025, 1.6 + (2 - f) * .07, P); a.rotation.z = l * (.12 + i * .045);
  }
  const hueco = new THREE.MeshStandardMaterial({ color: 0x3a2410, roughness: .7, metalness: .6, side: THREE.BackSide, envMapIntensity: .12 });
  malla(new THREE.BoxGeometry(6.6, 9.2, 16), hueco, 0, 4.4, -6.4, P);
  const fondo = malla(new THREE.PlaneGeometry(6.6, 9.2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}', fragmentShader: 'varying vec2 v;void main(){float d=length((v-vec2(.5,.3))*vec2(1.5,1.1));gl_FragColor=vec4(mix(vec3(1.15,.6,.18),vec3(.05,.02,.005),smoothstep(0.,.75,d)),1.);}' }), 0, 4.4, -13.6, P);
  const luz = new THREE.PointLight(0xffc27a, 34, 34, 1.8); luz.position.set(0, 4, -5); P.add(luz);
  for (const x of [-12.4, 12.4]) {
    malla(perfil([[0, 0], [.75, 0], [.6, .2], [.2, .5], [.17, 1.5], [.3, 1.7], [.85, 2.2], [.8, 2.2], [0, 1.9]]), borde, x, .2, 6.6, P).castShadow = true;
    const f = fuego(1.9, 2.9); f.position.set(x, 2.1, 6.6); P.add(f);
    const l = new THREE.PointLight(0xffc27a, 20, 30, 1.8); l.position.set(x * .97, 4.4, 8.6); P.add(l); relojes.push((t) => (l.intensity = 16 + 10 * ruido(t * 7, x * 5)));
  }
  // colosos sentados: él a la izquierda, ella a la derecha
  const est = new THREE.MeshStandardMaterial({ color: ORO, metalness: 1, roughness: .23, vertexColors: true });
  colosos.forEach((g, i) => { const x = i ? 7.7 : -7.7; const e = malla(g, est, x, 1.75, 6.2, P); e.castShadow = e.receiveShadow = true; malla(bloque(4.3, 1.5, 6.4, .97), borde, x, .8, 6.4, P).castShadow = true; });
  relojes.push((t) => (punta.material.emissiveIntensity = 1.6 + .35 * Math.sin(t * 1.3)));
  return s;
}

/* ───────── INTERIOR ─────────  pasillo z 0 → -28 · cámara centrada en z -40 */
const FOTO = { y: 4.45, z: -50.55, w: 5.4, h: 3.6 };
let revela = { value: 0 };
function interior(pmrem, renderer, relieve, foto, textos) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x050302); s.fog = new THREE.Fog(0x140a04, 14, 70);
  const muro = oro({ bw: 60, bh: 60, inclina: 0, rug: .3, junta: 0, relieve: relieve(5.4, 5.4), lado: THREE.DoubleSide });
  const placa = oro({ bw: 2.2, bh: 1.1, inclina: .03, rug: .24, junta: .02 }), liso = oro({ bw: 40, bh: 40, inclina: 0, rug: .17, junta: 0 });
  const techo = oro({ bw: 2.4, bh: 1.2, inclina: .013, rug: .26, junta: .02, lado: THREE.DoubleSide });
  const piedra = new THREE.MeshStandardMaterial({ color: 0x0d0b0b, roughness: .16, metalness: .25 });
  piedra.onBeforeCompile = (h) => {
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=uv;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;' + GLSL_RUIDO)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q=vM+vec2(fbm(vM*.7),fbm(vM*.7+9.))*2.2;float ve=1.-smoothstep(0.,.035,abs(fbm(q*.9)-.5));ve*=smoothstep(.45,.7,vn(vM*.8+4.));
        vec2 l=abs(fract(vM/2.)-.5)*2.;float ju=smoothstep(.985-length(fwidth(vM)),.992,max(l.x,l.y));
        float oroV=max(ve*.8,ju);diffuseColor.rgb=mix(diffuseColor.rgb*(.6+.8*fbm(vM*3.)),vec3(1.,.66,.25),oroV);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,oroV);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(.7+.7*fbm(vM*2.)),.28,oroV);');
  };
  const caja = (w, h, d, x, y, z, m, a, b) => malla(bloque(w, h, d, a, b), m, x, y, z, s);
  // pasillo
  for (const l of [-1, 1]) {
    caja(.6, 5.6, 29, l * 2.9, 2.8, -14, muro); caja(.75, .7, 29, l * 2.9, .35, -14, piedra); caja(.85, .3, 29, l * 2.9, 5.3, -14, liso);
    for (let z = -4; z > -28; z -= 6) caja(.45, 5.6, .8, l * 2.5, 2.8, z, liso);
  }
  caja(6.4, .5, 29, 0, 5.75, -14, techo); caja(6.4, .5, 4, 0, -.25, 1, piedra); caja(6.4, .5, 28.4, 0, -.25, -14.2, piedra);
  for (let z = -4; z > -28; z -= 6) caja(5, .4, .8, 0, 5.4, z, liso);
  // cámara
  const L = 11, A = 8; caja(22.6, .5, 22.6, 0, -.25, -40, piedra);
  caja(.6, A, 22.6, -L, A / 2, -40, muro); caja(.6, A, 22.6, L, A / 2, -40, muro); caja(22.6, A, .6, 0, A / 2, -51, muro);
  for (const l of [-1, 1]) caja(8.5, A, .6, l * 6.95, A / 2, -29, muro); caja(5.6, A - 5.5, .6, 0, 5.5 + (A - 5.5) / 2, -29, muro);
  [[-L + .1, -40, .8, 22], [L - .1, -40, .8, 22], [0, -50.9, 22, .8], [-6.9, -29.1, 8.6, .8], [6.9, -29.1, 8.6, .8]].forEach(([x, z, w, d]) => caja(w, .8, d, x, .4, z, piedra));
  [[-L + .1, -40, 1, 22], [L - .1, -40, 1, 22], [0, -50.9, 22, 1], [0, -29.1, 22, 1]].forEach(([x, z, w, d]) => caja(w, .5, d, x, A, z, liso));
  const T = malla(piramide(L + .2, 14), techo, 0, A + .1, -40, s);
  // columnas de loto
  const col = perfil([[0, 0], [1.05, 0], [1.05, .35], [.85, .5], [.62, .75], [.72, 1.4], [.68, 4.6], [.58, 5.5], [.66, 5.55], [.66, 5.7], [.58, 5.75], [.62, 6.1], [.85, 6.7], [1.25, 7.3], [1.3, 7.45], [.9, 7.5], [.9, 8]], 56);
  { const p = col.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x); if (y > .8 && y < 7.4) { const k = 1 - .055 * Math.abs(Math.sin(a * 7)); p.setX(i, x * k); p.setZ(i, z * k); } } col.computeVertexNormals(); }
  for (const [x, z] of [[-6.6, -34.2], [6.6, -34.2], [-6.6, -45.8], [6.6, -45.8]]) malla(col, liso, x, 0, z, s);
  // estrado frente a la foto
  caja(9, .22, 3.4, 0, .11, -49.2, liso); caja(7.6, .22, 2.6, 0, .33, -49.5, piedra);

  // marco y foto (se adapta a la proporción de la imagen)
  const r = foto.image.width / foto.image.height; if (r >= 1.12) { FOTO.w = Math.min(5.6, 3.9 * r); FOTO.h = FOTO.w / r; } else { FOTO.h = 4.5; FOTO.w = 4.5 * r; }
  const { w, h, y, z } = FOTO, M = new THREE.Group(); M.position.set(0, y, z); s.add(M);
  const contorno = (a, b) => { const q = new THREE.Shape(); q.moveTo(-a, -b); q.lineTo(a, -b); q.lineTo(a, b); q.lineTo(-a, b); q.closePath(); return q; };
  const aro = (a, b, g, d, m, zz) => { const q = contorno(a + g, b + g); q.holes.push(contorno(a, b)); malla(new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: .035, bevelThickness: .05, bevelSegments: 4 }), m, 0, 0, zz, M); };
  aro(w / 2 + .03, h / 2 + .03, .13, .2, liso, .02); aro(w / 2 + .22, h / 2 + .22, .2, .12, piedra, 0); aro(w / 2 + .47, h / 2 + .47, .12, .24, liso, 0);
  const n = Math.round(w * 2.2), cuenta = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 14, 10), liso, 2 * (n + 1) + 2 * 12), mt = new THREE.Matrix4(); let k = 0;
  for (let i = 0; i <= n; i++) for (const l of [-1, 1]) cuenta.setMatrixAt(k++, mt.makeTranslation(mezcla(-w / 2 - .32, w / 2 + .32, i / n), l * (h / 2 + .32), .19));
  for (let i = 0; i < 12; i++) for (const l of [-1, 1]) cuenta.setMatrixAt(k++, mt.makeTranslation(l * (w / 2 + .32), mezcla(-h / 2, h / 2, (i + .5) / 12), .19)); M.add(cuenta);
  malla(new THREE.PlaneGeometry(w + .12, h + .12), new THREE.ShaderMaterial({
    uniforms: { f: { value: foto }, k: revela }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}',
    fragmentShader: `uniform sampler2D f;uniform float k;varying vec2 v;void main(){vec3 c=texture2D(f,v).rgb;float b=smoothstep(0.,.5,k*1.6-length(v-.5));
      gl_FragColor=vec4(mix(c*.035,c,b),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }), 0, 0, .06, M);
  // cartela con la dedicatoria
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 384; const x = cv.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffdf9c';
  let tam = 92; do x.font = `500 ${tam--}px "Cormorant Garamond"`; while (x.measureText(textos.dedicatoria).width > 1900 && tam > 40);
  x.fillText(textos.dedicatoria, 1024, 150); x.font = '46px Cinzel'; x.fillStyle = '#e0ae58'; x.fillText(textos.firma.toUpperCase(), 1024, 285);
  const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8;
  const cw = Math.max(w, 4.6), cy = -h / 2 - 1.12; malla(bloque(cw + .3, cw * .1875 + .16, .12), liso, 0, cy, .0, M); malla(bloque(cw + .1, cw * .1875 - .02, .14), new THREE.MeshStandardMaterial({ color: 0x0a0808, roughness: .35 }), 0, cy, .02, M);
  malla(new THREE.PlaneGeometry(cw, cw * .1875), new THREE.MeshBasicMaterial({ map: ct, transparent: true }), 0, cy, .1, M);

  // antorchas
  const antorcha = (x, y, z, l) => {
    const g = new THREE.Group(); g.position.set(x, y, z); s.add(g);
    malla(perfil([[0, -.9], [.05, -.85], [.07, -.2], [.2, .02], [.17, .02], [0, -.08]], 20), liso, 0, 0, 0, g); malla(new THREE.BoxGeometry(.4, .07, .07), liso, l * .18, -.45, 0, g); const f = fuego(.62, 1.05, .85); f.position.y = -.06; g.add(f);
  };
  const punto = (x, y, z, i, d) => { const p = new THREE.PointLight(0xffcf96, i, d, 1.7); p.position.set(x, y, z); s.add(p); const f = azar() * 90; relojes.push((t) => (p.intensity = i * (.82 + .36 * ruido(t * 6 + f, f)))); };
  for (const zz of [-7, -13, -19, -25]) for (const l of [-1, 1]) antorcha(l * 2.25, 2.75, zz, l);
  punto(0, 3.4, -6, 3.6, 15); punto(0, 3.4, -15, 3.6, 15); punto(0, 3.4, -24, 3.6, 15);
  for (const [a, b] of [[-10.3, -37], [10.3, -37], [-10.3, -43], [10.3, -43]]) antorcha(a, 3.4, b, Math.sign(a));
  punto(-8.6, 4, -40, 11, 24); punto(8.6, 4, -40, 11, 24);
  // luz del vértice
  const cen = new THREE.SpotLight(0xfff0d4, 0, 40, .34, .8, 1.2); cen.position.set(0, 20.5, -40); cen.target.position.set(0, y - .5, z); s.add(cen, cen.target);
  const rel = new THREE.PointLight(0xffe6c4, 0, 14, 1.5); rel.position.set(0, y + .3, z + 3.4); s.add(rel);
  const rayo = (de, a, r0, r1, f) => {
    const lg = de.distanceTo(a), g = new THREE.CylinderGeometry(r0, r1, lg, 48, 1, true), o = malla(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT, k: revela, f: { value: f } },
      vertexShader: 'varying vec2 v;varying vec3 n,e;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying vec2 v;varying vec3 n,e;uniform float uT,k,f;${GLSL_RUIDO}void main(){float a=pow(abs(dot(normalize(n),e)),2.6);a*=smoothstep(0.,.35,v.y)*(.65+.5*vn(vec2(v.x*26.,uT*.12)))*(.35+.65*k)*f*smoothstep(.12,.5,v.y);gl_FragColor=vec4(vec3(1.,.8,.5)*a,1.);}` }), 0, 0, 0, s);
    o.position.copy(de).lerp(a, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), de.clone().sub(a).normalize());
  };
  rayo(V(0, 21.6, -40), V(0, y - .4, z + .4), .25, Math.max(w, h) * .5, .13);
  const ojo = malla(new THREE.SphereGeometry(.4, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.8, 2.2) }), 0, 21.2, -40, s);
  relojes.push(() => { cen.intensity = revela.value * 34; rel.intensity = revela.value * 1.6; });

  // entorno: el propio recinto se refleja en su oro
  const eq = new THREE.HemisphereLight(0xffc070, 0x3a1c08, 2.2); s.add(eq);
  const E = new THREE.Scene(); // caja de luz cálida como primera reflexión
  const em = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}',
    fragmentShader: `varying vec3 d;${GLSL_RUIDO}void main(){vec3 r=normalize(d);float a=atan(r.z,r.x);float b=pow(max(sin(a*4.),0.),10.)*exp(-pow((r.y-.05)*6.,2.));
      vec3 c=mix(vec3(.02,.012,.008),vec3(.34,.17,.06),smoothstep(-.35,.5,r.y))*(.5+fbm(vec2(a*3.,r.y*7.)));c+=vec3(5.5,2.5,.75)*b+vec3(5.,3.6,2.)*smoothstep(.955,.99,r.y);gl_FragColor=vec4(c,1.);}` })); E.add(em);
  s.environment = pmrem.fromScene(E, .02).texture; s.environmentIntensity = .85; eq.intensity = .5;

  // polvo y láminas de oro
  const N = movil ? 260 : 520, pz = new Float32Array(N * 3); for (let i = 0; i < N; i++) pz.set([(azar() - .5) * 18, azar() * 14, -30 - azar() * 20], i * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pz, 3));
  const po = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uP: { value: innerHeight } },
    vertexShader: 'uniform float uT,uP;varying float a;void main(){vec3 p=position;p.y=mod(p.y-uT*.09,14.);p.x+=sin(uT*.3+p.z*3.)*.4;a=.35+.65*sin(uT*1.4+p.x*9.)*sin(uT*.7+p.z*5.);vec4 q=modelViewMatrix*vec4(p,1);gl_PointSize=min(uP*.028/-q.z,9.);gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.72,.34)*smoothstep(.5,0.,d)*max(a,0.)*.55,1.);}' })); po.frustumCulled = false; s.add(po);
  const LN = 90, lg = new THREE.PlaneGeometry(.075, .1, 2, 2); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(p.getX(i) * 14, 2) * .03); lg.computeVertexNormals(); }
  const la = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: ORO, metalness: 1, roughness: .2, side: THREE.DoubleSide }), LN), dl = Array.from({ length: LN }, () => [(azar() < .5 ? -1 : 1) * (3.9 + azar() * 4.5), azar() * 11, -34 - azar() * 14, azar() * 6, .25 + azar() * .3]), ob = new THREE.Object3D();
  la.frustumCulled = false; s.add(la); relojes.push((t) => { dl.forEach(([a, b, c, f, v], i) => { ob.position.set(a + Math.sin(t * .8 + f) * .5, 11 - ((b + t * v) % 11), c); ob.rotation.set(t * 1.3 + f, t * .9 + f * 2, f); ob.scale.setScalar(revela.value + .001); ob.updateMatrix(); la.setMatrixAt(i, ob.matrix); }); la.instanceMatrix.needsUpdate = true; });
  return s;
}

/* ───────── recorrido ───────── [segundo, posición, mirada] */
const CORTE = 25, FIN = 50;
const RUTA_A = [[0, [-150, 20, 236], [6, 30, 0]], [6, [-92, 13, 222], [0, 31, 0]], [12, [-10, 4.2, 190], [0, 31, 0]], [18, [0, 2.7, 128], [0, 22, 20]], [22, [0, 2.6, 84], [0, 9, 50]], [CORTE, [0, 2.6, 58], [0, 4.5, 40]]];
let RUTA_B;
function rutaInterior(cam) {
  RUTA_A[4][1][2] = cam.aspect < 1 ? 103 : 84; // en vertical se aleja para que quepan las dos estatuas
  const f = THREE.MathUtils.degToRad(cam.fov) / 2, alto = FOTO.h + 4.3, ancho = Math.max(FOTO.w + 1.3, 4.9);
  const d = Math.min(Math.max(alto / 2 / Math.tan(f), ancho / 2 / Math.tan(f) / cam.aspect) * 1.06, 19), zf = FOTO.z + d, yf = FOTO.y - .95;
  RUTA_B = [[CORTE, [0, 2, 1.5], [0, 2.4, -14]], [32, [0, 2, -12], [0, 2.7, -30]], [38, [0, 2.1, -26], [0, 6, -44]], [42, [0, 2.4, -32.5], [0, 13, -42]], [46, [0, 3, mezcla(-32.5, zf, .5)], [0, 6, -50]], [FIN, [0, yf, zf], [0, yf, FOTO.z]]];
}
function tramo(R, t, k) {
  let i = 0; while (i < R.length - 2 && t > R[i + 1][0]) i++;
  const a = R[i], b = R[i + 1], h = b[0] - a[0], u = THREE.MathUtils.clamp((t - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  const pend = (j, c) => (j <= 0 || j >= R.length - 1 ? (R === RUTA_B && j > 0 ? 0 : (R[Math.min(j + 1, R.length - 1)][k][c] - R[Math.max(j - 1, 0)][k][c]) / (R[Math.min(j + 1, R.length - 1)][0] - R[Math.max(j - 1, 0)][0])) : (R[j + 1][k][c] - R[j - 1][k][c]) / (R[j + 1][0] - R[j - 1][0]));
  return V(...[0, 1, 2].map((c) => (2 * u3 - 3 * u2 + 1) * a[k][c] + (u3 - 2 * u2 + u) * h * pend(i, c) + (3 * u2 - 2 * u3) * b[k][c] + (u3 - u2) * h * pend(i + 1, c)));
}

/* ───────── sonido sintetizado ───────── */
let audio;
function sonido() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  const c = new C(), gen = c.createGain(); gen.gain.value = 0; gen.connect(c.destination); gen.gain.linearRampToValueAtTime(.55, c.currentTime + 4);
  const ir = c.createBuffer(2, c.sampleRate * 4.5, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6); }
  const rev = c.createConvolver(); rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; rev.connect(rg); rg.connect(gen);
  const bus = (v) => { const g = c.createGain(); g.gain.value = v; g.connect(gen); g.connect(rev); return g; };
  const viento = bus(.12), pad = bus(0), base = bus(.1);
  const nb = c.createBuffer(1, c.sampleRate * 5, c.sampleRate), nd = nb.getChannelData(0); let z = 0; for (let i = 0; i < nd.length; i++) nd[i] = (z = z * .97 + (Math.random() * 2 - 1) * .06) * 3;
  const ns = c.createBufferSource(); ns.buffer = nb; ns.loop = true; const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 420; bf.Q.value = .8; const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = .09; lg.gain.value = 220; lf.connect(lg); lg.connect(bf.frequency); lf.start(); ns.connect(bf); bf.connect(viento); ns.start();
  const voz = (f, v, d, tipo = 'sine') => { for (const e of [-3, 3]) { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); l.frequency.value = 900; o.type = tipo; o.frequency.value = f; o.detune.value = e; g.gain.value = v; o.connect(l); l.connect(g); g.connect(d); o.start(); } };
  [[73.4, .5], [110, .3]].forEach(([f, v]) => voz(f, v, base)); [[146.8, .16], [220, .12], [293.7, .1], [370, .09], [440, .05]].forEach(([f, v]) => voz(f, v, pad, 'triangle'));
  const arpa = (f, t, v = .13) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + 3.2); o.connect(g); g.connect(gen); g.connect(rev); o.start(t); o.stop(t + 3.4); };
  const E1 = [293.7, 311.1, 370, 392, 440, 466.2, 587.3], E2 = [293.7, 370, 440, 554.4, 587.3, 740, 880]; let sig = c.currentTime + 2.5, dentro = false, i = 3;
  const it = setInterval(() => { while (sig < c.currentTime + .6) { const E = dentro ? E2 : E1; i = Math.max(0, Math.min(E.length - 1, i + Math.round((Math.random() - .5) * 4))); arpa(E[i], sig); if (Math.random() < .3) arpa(E[i] / 2, sig + .02, .08); sig += [.55, .55, 1.1, 1.65][Math.floor(Math.random() * 4)]; } }, 200);
  return { c, estado(luz, int) { dentro = luz > .3; const t = c.currentTime; viento.gain.setTargetAtTime(int ? .025 : .12, t, 1.2); pad.gain.setTargetAtTime(luz * .75, t, 1.5); }, mudo(m) { gen.gain.cancelScheduledValues(c.currentTime); gen.gain.setTargetAtTime(m ? 0 : .55, c.currentTime, .2); } };
}

/* ───────── arranque ───────── */
async function iniciar() {
  const textos = await fetch('textos.json', { cache: 'no-cache' }).then((r) => r.json());
  $('titulo').textContent = textos.titulo; $('sub').textContent = textos.subtitulo; $('ded').textContent = textos.dedicatoria; $('firma').textContent = textos.firma; document.title = textos.titulo;
  const plana = () => { $('carga').hidden = true; $('inicio').hidden = true; $('plana').hidden = false; $('final').classList.add('ver'); };
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { return plana(); }
  let dpr = Math.min(devicePixelRatio, movil ? 1.6 : 2); if (Q.has('dpr')) dpr = +Q.get('dpr');
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.xr.enabled = true;
  const tl = new THREE.TextureLoader(), an = renderer.capabilities.getMaxAnisotropy();
  await Promise.all([document.fonts.load('500 40px "Cormorant Garamond"'), document.fonts.load('40px Cinzel')]).catch(() => {});
  const [[tn, tm, foto], colosos] = await Promise.all([Promise.all(['relieve-n.webp', 'relieve-m.webp', 'foto.jpg'].map((u) => tl.loadAsync(u))),
    Promise.all(['faraon.bin', 'reina.bin'].map((u) => fetch(u).then((r) => { if (!r.ok) throw Error(u); return r.arrayBuffer(); }).then(estatua)))]);
  foto.colorSpace = THREE.SRGBColorSpace; foto.anisotropy = an;
  const relieve = (w, h) => { const f = (t) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(1 / w, 1 / h); c.anisotropy = Math.min(an, 8); return c; }; return { n: f(tn), m: f(tm) }; };
  const pmrem = new THREE.PMREMGenerator(renderer);
  const EXT = exterior(pmrem, relieve, colosos), INT = interior(pmrem, renderer, relieve, foto, textos);
  const cam = new THREE.PerspectiveCamera(48, 1, .1, 2500), rig = new THREE.Group(); rig.add(cam);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: movil ? 2 : 4 });
  const comp = new EffectComposer(renderer, rt), rp = new RenderPass(EXT, cam), bl = new UnrealBloomPass(new THREE.Vector2(256, 256), .2, .5, 1.0);
  comp.addPass(rp); comp.addPass(bl); comp.addPass(new OutputPass());
  const medir = () => { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = w < h ? 66 : 48; cam.updateProjectionMatrix(); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); comp.setPixelRatio(dpr); comp.setSize(w, h); rutaInterior(cam); };
  addEventListener('resize', () => !renderer.xr.isPresenting && medir()); medir();

  let T = 0, andando = false, enInt = null, gx = 0, gy = 0, ox = 0, oy = 0, acaba = false;
  const poner = (int) => { if (enInt === int) return; enInt = int; const s = int ? INT : EXT; s.add(rig); rp.scene = s; };
  const velo = $('velo');
  const mirar = (t) => {
    const int = t >= CORTE; poner(int); const R = int ? RUTA_B : RUTA_A, p = tramo(R, t, 1), l = tramo(R, t, 2);
    if (Q.has('v')) { const q = Q.get('v').split(',').map(Number); p.fromArray(q); l.fromArray(q, 3); }
    cam.position.copy(p); cam.lookAt(l); cam.rotateOnWorldAxis(V(0, 1, 0), ox); cam.rotateX(oy);
    velo.style.opacity = Math.max(suave(t, CORTE - 1.6, CORTE - .15) * (1 - suave(t, CORTE, CORTE + 1.8)), andando || FIJO !== null ? 1 - suave(t, 0, 1.6) : 0);
    revela.value = suave(t, 43, 48.5); const f = t >= FIN - .6; if (f !== acaba) { acaba = f; $('final').classList.toggle('ver', f); $('saltar').hidden = f || (!andando && FIJO === null); $('foto2d').hidden = !f; }
  };
  // mirar alrededor
  let pz = null; const cv = $('c');
  cv.addEventListener('pointerdown', (e) => { pz = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!pz) return; const k = cam.fov / innerHeight * .0175 * 1.3; gx += (e.clientX - pz[0]) * k; gy = THREE.MathUtils.clamp(gy + (e.clientY - pz[1]) * k, -.9, 1.1); pz = [e.clientX, e.clientY]; });
  const suelta = () => { pz = null; gx = Math.atan2(Math.sin(gx), Math.cos(gx)); ox = Math.atan2(Math.sin(ox), Math.cos(ox)); }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
  addEventListener('keydown', (e) => { const d = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (d && andando) { gx += d[0]; gy += d[1]; } if (e.key === 'Escape') $('lupa').hidden = true; });

  const empezar = () => { $('inicio').classList.add('fuera'); setTimeout(() => ($('inicio').hidden = true), 1200); andando = true; T = calma ? FIN - 5 : 0; gx = gy = 0; $('saltar').hidden = false; $('mudo').hidden = false; if (!audio) try { audio = sonido(); } catch (e) { /* sin sonido */ } audio && audio.c.resume(); };
  $('entrar').onclick = empezar; $('saltar').onclick = () => { T = Math.max(T, FIN - 7); gx = gy = 0; }; $('otra').onclick = () => { T = 0; gx = gy = 0; };
  $('foto2d').onclick = () => { $('lupa').hidden = false; $('cerrar').focus(); }; $('cerrar').onclick = $('lupa').onclick = () => { $('lupa').hidden = true; };
  let mudo = false; $('mudo').onclick = () => { mudo = !mudo; audio && audio.mudo(mudo); $('mudo').textContent = mudo ? 'Activar música' : 'Silenciar'; };
  document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.c.suspend() : audio.c.resume(); });

  // visor: estaciones con gatillo, sin movimiento continuo (evita mareo)
  const EST = [[EXT, 0, 197], [EXT, 0, 69.5], [INT, 0, -3], [INT, 0, -34], [INT, 0, -44.2]]; let est = 0;
  const irA = (i) => { est = i % EST.length; const [s, x, z] = EST[est]; poner(s === INT); rig.position.set(x, s === EXT ? .3 : 0, z); };
  if (navigator.xr && (await navigator.xr.isSessionSupported('immersive-vr').catch(() => false))) {
    $('vr').hidden = false; $('vr').onclick = async () => {
      const ses = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); empezar(); cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); agua.visible = false; aguaVR.visible = true; irA(0);
      ses.addEventListener('select', () => irA(est + 1)); ses.addEventListener('end', () => { rig.position.set(0, 0, 0); agua.visible = true; aguaVR.visible = false; T = FIN; medir(); }); await renderer.xr.setSession(ses);
    };
  }

  let ant = performance.now(), n = 0, ac = 0;
  const cuadro = () => {
    const ah = performance.now(), crudo = (ah - ant) / 1000, dt = Math.min(crudo, .05); ant = ah;
    uT.value += dt; if (FIJO !== null) uT.value = FIJO + 3; const t = uT.value; relojes.forEach((f) => f(t)); agua.material.uniforms.time.value = t * .35;
    if (renderer.xr.isPresenting) { revela.value += ((est >= 3 ? 1 : 0) - revela.value) * dt * .8; audio && audio.estado(revela.value, est > 1); renderer.render(enInt ? INT : EXT, cam); return; }
    if (andando) T = Math.min(T + dt, FIN); if (!pz && T < FIN) { gx *= 1 - dt * .6; gy *= 1 - dt * .6; }
    ox += (gx - ox) * Math.min(dt * 7, 1); oy += (gy - oy) * Math.min(dt * 7, 1);
    mirar(FIJO !== null ? FIJO : andando ? T : .8 + Math.sin(t * .12) * .8); audio && audio.estado(revela.value, enInt); comp.render(dt);
    if (FIJO === null && andando && crudo < .5) { ac += crudo; if (++n === 45) { if (ac / n > .03 && dpr > .8) { dpr = Math.max(.75, dpr * .8); medir(); } n = ac = 0; } } // baja resolución si el equipo sufre
  };
  poner(true); mirar(FIN); comp.render(0); poner(false); // compila ambos recintos antes de empezar
  renderer.setAnimationLoop(cuadro); $('carga').hidden = true; if (FIJO === null) $('inicio').hidden = false; else { document.body.dataset.listo = 1; }
}
iniciar().catch((e) => { console.error(e); $('carga').hidden = true; $('plana').hidden = false; $('final').classList.add('ver'); });
