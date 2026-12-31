/* =====================================================================
   描画の土台：レンダラー・光・紙の質感・空・雪
   ===================================================================== */
const canvas = $('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'}); if (!renderer.capabilities.isWebGL2) throw 0; }
catch (e) { $('veil').textContent = FUMI.error; return; }
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const DPR = Q.has('dpr') ? +Q.get('dpr') : Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(DPR);
const scene = new THREE.Scene();
const HAZE = new THREE.Color(0x8f93c0);
scene.fog = new THREE.Fog(HAZE, 7, 19);

/* ---- 繰り返せるむら（R：大きなむら、G：紙の目、B：中くらい）。画素を直接書く ---- */
const noiseTex = (()=>{
  const N = 256, rnd = mulberry(7), grids = [4, 8, 16, 32, 64].map(p=>{ const g = new Float32Array(p*p); for (let i = 0; i < g.length; i++) g[i] = rnd(); return {p, g}; });
  const samp = ({p, g}, u, v)=>{ const fx = u*p, fy = v*p, x0 = Math.floor(fx), y0 = Math.floor(fy), sx = smooth(fx - x0), sy = smooth(fy - y0), X = x=>((x%p) + p)%p;
    return lerp(lerp(g[X(y0)*p + X(x0)], g[X(y0)*p + X(x0 + 1)], sx), lerp(g[X(y0 + 1)*p + X(x0)], g[X(y0 + 1)*p + X(x0 + 1)], sx), sy); };
  const px = new Uint8Array(N*N*4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
    const u = x/N, v = y/N, i = (y*N + x)*4;
    px[i] = 255*(samp(grids[0], u, v)*.5 + samp(grids[1], u, v)*.27 + samp(grids[2], u, v)*.15 + samp(grids[3], u, v)*.08);
    px[i + 1] = 255*(samp(grids[4], u, v)*.5 + rnd()*.5); px[i + 2] = 255*(samp(grids[2], u, v)*.6 + samp(grids[3], u, v)*.4); px[i + 3] = 255;
  }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();

/* ---- 紙の質感：鳥の皮（紙に塗った絵）と並べて浮かないよう、背景の材質は全部これを通す ----
   grain 紙の目、mott 塗りのむら、snow 上を向いた面にうっすら積もる雪、patch 雪のまばらさ、ao 地面の近くの暗さ */
const SNOW = new THREE.Color(0xe9edf8);
function paper(mat, {grain = .12, mott = .22, snow = 0, patch = 0, ao = 0} = {}){
  mat.onBeforeCompile = sh=>{
    sh.uniforms.uNoise = {value:noiseTex}; sh.uniforms.uPk = {value:new THREE.Vector4(grain, mott, snow, ao)}; sh.uniforms.uPatch = {value:patch}; sh.uniforms.uSnowC = {value:SNOW};
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp; varying vec3 vWn; varying float vWy;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wpP = vec4(transformed, 1.0); vec3 wnP = objectNormal; vOp = position;
        #ifdef USE_INSTANCING
          wpP = instanceMatrix*wpP; wnP = mat3(instanceMatrix)*wnP; vOp = position + instanceMatrix[3].xyz*3.1;
        #endif
        vWy = (modelMatrix*wpP).y; vWn = mat3(modelMatrix)*wnP;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp; varying vec3 vWn; varying float vWy; uniform sampler2D uNoise; uniform vec4 uPk; uniform float uPatch; uniform vec3 uSnowC;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 wn = normalize(vWn), an = pow(abs(wn), vec3(3.0)); an /= an.x + an.y + an.z;
          vec4 nF = texture2D(uNoise, vOp.zy*2.6)*an.x + texture2D(uNoise, vOp.xz*2.6)*an.y + texture2D(uNoise, vOp.xy*2.6)*an.z;
          vec4 nL = texture2D(uNoise, vOp.zy*.55)*an.x + texture2D(uNoise, vOp.xz*.55)*an.y + texture2D(uNoise, vOp.xy*.55)*an.z;
          diffuseColor.rgb *= 1.0 + (nF.g - .5)*uPk.x + (nL.r - .5)*uPk.y*2.0 + (nF.b - .5)*uPk.y*.6;
          float sn = smoothstep(.62, .86, wn.y + (nF.b - .5)*.42)*uPk.z;
          sn *= mix(1.0, smoothstep(.42, .60, nL.r + (nF.b - .5)*.34), uPatch);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSnowC*(1.0 + (nF.g - .5)*.10), sn);
          diffuseColor.rgb *= mix(1.0, mix(.62, 1.0, smoothstep(-.02, .34, vWy)), uPk.w); }`);
  };
  mat.customProgramCacheKey = ()=>'paper'; return nuru(mat);
}
const lam = (color, o = {}, m = {})=>paper(new THREE.MeshLambertMaterial(Object.assign({color}, m)), o);

/* ---- 光：上手前からの朝の光（影を落とす）、空の青、奥の朝日の縁 ---- */
const hemi = new THREE.HemisphereLight(0xc3cef6, 0x8d87ae, 1.9); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe3bd, 2.75); scene.add(key, key.target);
const KEYDIR = v3(-1.5, 2.5, 2.3).normalize();
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .008; key.shadow.radius = 3;
Object.assign(key.shadow.camera, {left:-2.6, right:2.6, top:2.6, bottom:-2.6, near:.5, far:14}); key.shadow.camera.updateProjectionMatrix();
const rim = new THREE.DirectionalLight(0xffa978, 1.9); rim.position.set(1.6, 1.5, -4); scene.add(rim);
// 影の地図は、一目盛りずつ動かす。なめらかに追わせると、カメラが動く間じゅう、影の縁が細かくちらつく
const KEYR = v3(0, 1, 0).cross(KEYDIR).normalize(), KEYU = KEYDIR.clone().cross(KEYR), KEYT = 5.2/2048;
function aimKey(p){ const r = Math.round(p.dot(KEYR)/KEYT)*KEYT, u = Math.round(p.dot(KEYU)/KEYT)*KEYT; key.target.position.copy(KEYDIR).multiplyScalar(p.dot(KEYDIR)).addScaledVector(KEYR, r).addScaledVector(KEYU, u); key.position.copy(key.target.position).addScaledVector(KEYDIR, 7); }

/* ---- 空：明け方のぼかし・朝日・富士・遠い山。向きだけで決まるので、カメラが回っても動かない ---- */
const SUN = {az:-.040, el:.2335};                          // ラジアン。奥（-z）が 0、右が＋
const skyU = {uNoise:{value:noiseTex}, uT:{value:0}, uSun:{value:new THREE.Vector2(SUN.az, SUN.el)}, uDai:{value:1}, uYo:{value:0}, uKin:{value:0}};   // uDai 日の大きさ、uYo 夜明け前の暗さ、uKin 昇りきった後の金色（どれも、お祝いの「初日の出」で動かす）
const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.ShaderMaterial({uniforms:skyU, side:THREE.BackSide, depthWrite:false, depthTest:false, fog:false,
  vertexShader:'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.0); }',
  fragmentShader:`precision highp float; varying vec3 vD; uniform sampler2D uNoise; uniform float uT, uDai, uYo, uKin; uniform vec2 uSun;
    vec3 hex(float r, float g, float b){ return vec3(r, g, b)/255.0; }
    // 真後ろで、角度は ±180° に跳ぶ。むらの絵は一周でちょうど整数回くり返す倍率にして、つなぐ。縮小の段も使わない（跳ぶ所だけぼけた段を引いて、縦線になる）
    vec4 mura(vec2 p){ return ${renderer.capabilities.isWebGL2 ? 'textureLod(uNoise, p, 0.0)' : 'texture2D(uNoise, p)'}; }
    float n1(float x, float k){ return mura(vec2(x, k)).r; }
    void main(){
      vec3 d = normalize(vD); float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z), e = el*57.2958, a = az*57.2958;
      vec3 c = mix(hex(240.,196.,170.), hex(251.,199.,150.), smoothstep(2.0, 7.0, e));
      c = mix(c, hex(232.,163.,160.), smoothstep(8.0, 11.5, e)); c = mix(c, hex(160.,134.,184.), smoothstep(10.5, 14.5, e));
      c = mix(c, hex(98.,112.,178.), smoothstep(13.0, 18.5, e)); c = mix(c, hex(62.,80.,148.), smoothstep(17.0, 34.0, e)); c = mix(c, hex(46.,58.,118.), smoothstep(34.0, 80.0, e));
      // 横に長い雲
      float w = mura(vec2(az*.63662 + uT*.0011, el*4.2)).r*.62 + mura(vec2(az*1.75070 - uT*.0016, el*9.5 + .3)).b*.38;
      float cl = smoothstep(.50, .68, w)*smoothstep(8.0, 11.0, e)*smoothstep(34.0, 16.0, e);
      c = mix(c, mix(hex(255.,206.,180.), hex(168.,156.,206.), smoothstep(11.0, 20.0, e)), cl*.66);
      // 朝日：富士の頂にかかる
      vec2 q = vec2((az - uSun.x)*cos(el), el - uSun.y); float r = length(q)*57.2958/uDai, big = clamp(uDai - 1.0, 0.0, 1.0);
      c = mix(c, c*vec3(1.06, .97, .86) + vec3(.15, .085, .02), uKin*exp(-r*r*.012));
      c += hex(255.,168.,92.)*(.34*exp(-r*r*.030) + .42*exp(-r*r*.30))*mix(1.0, .62, big);
      c = mix(c, mix(hex(255.,247.,226.), hex(255.,206.,140.), big*smoothstep(.25, 1.0, r)), smoothstep(1.02, mix(.92, .985, big), r));
      // 富士：なだらかに広がる裾、平らな頂、雪
      float x = a - uSun.x*57.2958 - .2, ax = max(abs(x) - .78, 0.0), top = 13.05 + (n1(a*.11, .33) - .5)*.55*smoothstep(1.4, .2, abs(x)), h = top*pow(clamp(1.0 - ax/22.0, 0.0, 1.0), 1.55);
      float fuji = smoothstep(.07, -.07, e - h), side = smoothstep(-1.3, 2.6, x + (n1(e*.085, .9) - .5)*5.0);
      vec3 fc = mix(hex(112.,116.,180.), hex(140.,132.,188.), side);
      float jag = (n1(a*.052, .41) - .5)*4.6 + (n1(a*.17, .62) - .5)*1.7 + abs(x)*.16;
      fc = mix(fc, mix(hex(196.,196.,232.), hex(250.,220.,216.), side), smoothstep(-.22, .22, e - 10.1 - jag));
      fc += hex(255.,170.,100.)*.34*exp(-r*r*.55); fc = mix(hex(232.,176.,170.), fc, smoothstep(3.5, 9.5, e)); c = mix(c, fc, fuji);
      // 遠い山なみ
      float h2 = 7.0 + (n1(a*.0138889, .77) - .5)*6.0 + (n1(a*.05, .21) - .5)*1.4; c = mix(c, mix(hex(206.,160.,178.), hex(122.,120.,178.), smoothstep(4.0, 9.0, e)), smoothstep(.10, -.10, e - h2));
      c = mix(c, hex(150.,146.,190.), smoothstep(3.0, -1.0, e));
      c *= .976 + .05*mura(vec2(az, el)*2.22817).g;   // 紙の目
      c = mix(c, c*vec3(.30, .36, .60) + hex(255.,140.,84.)*(.42*exp(-r*r*.010))*smoothstep(4.0, 12.0, e), uYo);
      /*水彩*/ gl_FragColor = vec4(c, 1.0); }`}));
sky.frustumCulled = false; sky.renderOrder = -100; scene.add(sky);
onTick(dt=>{ skyU.uT.value += dt; });

/* ---- 半透明の絵の元：白一色で、アルファだけを書く（canvas は通さない） ---- */
function softTex(n, f){ const d = new Uint8Array(n*n*4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){ const i = (y*n + x)*4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255*clamp(f((x + .5)/n*2 - 1, (y + .5)/n*2 - 1))); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.premultiplyAlpha = false; t.needsUpdate = true; return t; }
const flakeTex = softTex(32, (x, y)=>1.35*(1 - sstep(.25, .95, Math.hypot(x, y))));
const glowTex = softTex(64, (x, y)=>Math.pow(clamp(1 - Math.hypot(x, y)), 2.2));

/* ---- 雪：カメラのまわりの箱の中だけを、ゆっくり落ちる ---- */
const snowfall = (()=>{
  const N = 150, B = v3(3.6, 3.2, 5), pos = new Float32Array(N*3), k = new Float32Array(N*2);
  for (let i = 0; i < N; i++){ pos[i*3] = hash(i*5); pos[i*3 + 1] = hash(i*5 + 1); pos[i*3 + 2] = hash(i*5 + 2); k[i*2] = hash(i*5 + 3); k[i*2 + 1] = hash(i*5 + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 2));
  const u = {uT:{value:0}, uB:{value:B}, uO:{value:v3()}, uH:{value:800}, uMap:{value:flakeTex}};
  const p = new THREE.Points(g, new THREE.ShaderMaterial({uniforms:u, transparent:true, depthWrite:false,
    vertexShader:`attribute vec2 aK; uniform float uT, uH; uniform vec3 uB, uO; varying float vA;
      void main(){ vec3 p = position*uB; p.y -= uT*(.10 + .09*aK.x); p.x += sin(uT*(.35 + .4*aK.y) + aK.x*40.0)*.10 - uT*.03; p.z += cos(uT*.31 + aK.y*40.0)*.06;
        p = mod(p - uO + uB*.5, uB) - uB*.5 + uO;
        vec4 mv = viewMatrix*vec4(p, 1.0); gl_Position = projectionMatrix*mv; float s = .0085 + .0095*aK.x;
        gl_PointSize = s*projectionMatrix[1][1]*uH*.5/-mv.z; vA = smoothstep(.25, .7, -mv.z)*(1.0 - smoothstep(4.5, 7.5, -mv.z))*(.55 + .45*aK.y); }`,
    fragmentShader:'precision highp float; uniform sampler2D uMap; varying float vA; void main(){ gl_FragColor = vec4(1.0, .985, .96, texture2D(uMap, gl_PointCoord).a*vA); }'}));
  p.frustumCulled = false; p.renderOrder = 50; scene.add(p);
  onTick(dt=>{ u.uT.value += dt; });
  return {u, B};
})();
