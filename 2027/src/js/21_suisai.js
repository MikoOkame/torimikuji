/* =====================================================================
   水彩（左上の「水彩 ON／OFF」）
   塗りの式は羽結び（hanemusubi の PAINT_GLSL・paintBgMat）のまま。tomarigi の looks.js も同じ式。光は「絵の具の濃さ」だけを決める：
   日なたは薄くて紙が透け、陰は溜まる。にじみ・乾いた縁・紙の目・かすれ・輪郭の溜まり
   羽結びと違う所
   ・模様：羽結びは画素ごとに計算する（鳥が画面で小さいから足りる）。ここは鳥が画面いっぱいに来るので、同じ模様を立体のテクスチャに一度だけ焼いて引く
   ・落ち影：羽結びの塗りは影を捨てる。ここは影で地面に立っているので、薄い青を上からもう一度重ねる。社の中の灯りも足す
   ・白と黒：雪は絵の具をほとんど置かず、紙の白で残す。鳥の白は半分だけ残す（全部残すと、シマエナガの丸みが消える）。黒は日なたでも薄めない（ウソとヤマガラの頭が灰色になる）
   ・色味：羽結びの数字のままだと、朱が紅に、縄がオリーブ色に寄る。元の色を下に敷いて止める
   ・空、画面全体の紙の目、周りの暗がり：羽結びは空を塗らず、紙の目は CSS で重ねる。ここは画像にも乗るように、舞台の中で描く
   ===================================================================== */
const SUI = {uTori:{value:v3(.46, .82, .45)}, uWater:{value:0}, uWaterPx:{value:1}, uPaintSun:{value:v3(0, 1, 0)}, uPaintLight:{value:v3(1, 1, 1)}, uPaint3:{value:null}};
const NURI = `
precision highp sampler3D; uniform sampler3D uPaint3; uniform float uWater, uWaterPx; uniform vec3 uTori; uniform vec3 uPaintSun, uPaintLight;
float wNoise(vec3 p){ return texture(uPaint3, p/32., -.6).g; }
float wFbm(vec3 p){ return texture(uPaint3, p/8.).r; }
// 細かい目は、寄っても画面の上での大きさを変えない（羽結びの wZoomN・wZoomF）
float wZoomN(vec3 p, float f, float z){ float l = log2(z), l0 = floor(l), a = l - l0, f0 = f*exp2(l0); return (mix(wNoise(p*f0), wNoise(p*f0*2. + 7.3), a) - .5)/sqrt(a*a + (1. - a)*(1. - a)) + .5; }
float wZoomF(vec3 p, float f, float z){ float l = log2(z), l0 = floor(l), a = l - l0, f0 = f*exp2(l0); return (mix(wFbm(p*f0), wFbm(p*f0*2. + 7.3), a) - .5)/sqrt(a*a + (1. - a)*(1. - a)) + .5; }
// c 色、n 面の向き、v 目の方、p 模様の場所、sun 光の来る方。k・k2 は羽結びと同じ並び（濃さ・色・日なたの薄さ・乾いた縁／にじみが縁を崩す量・にじみの跡・かすれ・紙の目）。kage 落ち影、ten 灯り、yuki 白を紙で残すか
vec3 paintIt(vec3 c, vec3 n, vec3 v, vec3 p, vec3 sun, float rimK, vec4 k, vec4 k2, float kage, vec3 ten, float yuki){
  float fw = max(length(dFdx(p)), length(dFdy(p)))*uWaterPx, z = max(1., 1./(85.*max(fw, 1e-6)));
  float bloom = wFbm(p*1.1 + vec3(1.7, .3, .9)), grain = wZoomF(p, 5.5, z), dry = smoothstep(.42, .7, wFbm(p*2.4 + 4.1)), tint = wFbm(p*.8 + vec3(5.3, 2.1, .7)), fine = wZoomN(p, 26., z), tooth = wZoomN(p, 60., z);
  vec3 paper = vec3(.93, .89, .82); float lum = dot(c, vec3(.3, .59, .11));
  vec3 pig = clamp(vec3(lum*k.x) + (c - vec3(lum))*k.y, .015, 1.); pig = max(pig, c*k.x*.72);      // 濃くしても、色味（朱の橙・藁の黄）が片寄らないように、元の色を下に敷く
  pig *= 1. + (tint - .5)*vec3(.3, .02, -.26);
  float shiro = yuki*smoothstep(.34, .78, lum); pig = mix(pig, min(c*1.12, vec3(1.)), shiro*.85);
  float lit = dot(n, sun)*.5 + .5 + (bloom - .5)*k2.x + (grain - .5)*.09, w1 = smoothstep(.56, .6, lit), w2 = smoothstep(.3, .34, lit);
  float dens = mix(mix(1.3, .82, w2), mix(k.z, max(k.z, .60), 1. - smoothstep(.07, .30, lum)), w1);        // 黒は、日なたでも薄めない（ウソとヤマガラの頭）
  dens += ((1. - smoothstep(.0, .035, abs(lit - .58))) + (1. - smoothstep(.0, .035, abs(lit - .32)))*.8)*k.w;
  dens += (1. - smoothstep(.02, .1, abs(bloom - .55)))*k2.y;
  dens *= 1. + (grain - .5)*k2.w; dens *= .82 + .36*fine; dens *= 1. - dry*k2.z*w1;
  dens += smoothstep(.35, .9, pow(1. - max(dot(n, v), 0.), 1.6))*rimK;
  vec3 col = paper*pow(min(pig/paper, vec3(1.)), vec3(clamp(dens, 0., 1.9)));
  col *= .94 + .1*tooth;
  float s = smoothstep(.22, .60, 1. - kage + (bloom - .5)*.30 + (grain - .5)*.24);        // 影：薄い青を一度重ねる。縁は紙の目で崩れて、少し濃く乾く
  col *= mix(vec3(1.), vec3(.70, .73, .90), s)*(1. - .10*(1. - smoothstep(.0, .5, abs(s - .5))));
  return col*(uPaintLight + ten);
}`;
// 光の計算から、落ち影の濃さ（wKage）と、灯り（wTen。向きのある光より先に足される点の光）を取り出す
const HIKARIF = (()=>{ let s = THREE.ShaderChunk.lights_fragment_begin; const r = (a, b)=>{ if (s.split(a).length !== 2) throw new Error('水彩：three の光の式が変わった'); s = s.replace(a, b); };
  r('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', 'wKage = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]'); r('vDirectionalShadowCoord[ i ] ) : 1.0;', 'vDirectionalShadowCoord[ i ] ) : 1.0; directLight.color *= wKage;');
  r('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', 'wTen = reflectedLight.directDiffuse/max(diffuseColor.rgb, vec3(.02))*.785;\n#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'); return 'float wKage = 1.0; vec3 wTen = vec3(0.0);\n' + s; })();
const KAGIF = 'getDirectionalLightInfo( directionalLight, directLight );'; if (HIKARIF.split(KAGIF).length !== 2) throw new Error('水彩：three の光の式が変わった');
/* 鳥に当たる光の向き。止まり木の高さにいる間は、日の向きより真上に寄せる。下に降りるにつれて、地面の影と合う元の向きに戻る。水彩の ON／OFF に関わらず、鳥だけに効く */
const TAKAI = v3(-.22, 1, .62).normalize(), TORIHI = new Set();          // userData.taka：1 止まり木、0 地面。Bird.tick が高さから決める
/* 材質に水彩を足す。tori：鳥（羽結びの鳥の数字）、それ以外は景色（羽結びの景色の数字） */
function nuru(mat, tori = false){
  const f = mat.onBeforeCompile, key = mat.customProgramCacheKey, hi = tori ? {uHi:{value:v3(0, 1, 0)}, uHiP:{value:v3(0, 1, 0)}} : null; if (tori){ mat.userData.hi = hi; mat.userData.taka = 1; TORIHI.add(mat); }
  mat.onBeforeCompile = function(sh, r){ f.call(this, sh, r); Object.assign(sh.uniforms, SUI, hi);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMizu;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMizu = position;\n#ifdef USE_INSTANCING\n  vMizu += instanceMatrix[3].xyz*3.1;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMizu;\n' + NURI + (tori ? 'uniform vec3 uHi, uHiP;' : '')).replace('#include <lights_fragment_begin>', tori ? HIKARIF.replace(KAGIF, KAGIF + '\n#if UNROLLED_LOOP_INDEX == 0\n    directLight.direction = uHi;\n#endif') : HIKARIF).replace('#include <opaque_fragment>', `if (uWater > .001){
#ifdef FLAT_SHADED
      vec3 pN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
#else
      vec3 pN = normalize(vNormal)*faceDirection;
#endif
      outgoingLight = mix(outgoingLight, paintIt(diffuseColor.rgb, pN, normalize(vViewPosition), vMizu*2.8, ${tori ? 'uHiP, .8, vec4(uTori.x, uTori.y, .36, .34), vec4(.42, .3, .75, .6), 1., wTen, uTori.z' : 'uPaintSun, .15, vec4(.62, .74, .62, .12), vec4(.2, .1, .18, .28), wKage, wTen, 1.'}) + totalEmissiveRadiance, uWater); }
#include <opaque_fragment>`); };
  mat.customProgramCacheKey = function(){ return (key === THREE.Material.prototype.customProgramCacheKey ? '' : key.call(this)) + (tori ? '-tori' : '-mizu'); }; return mat;
}

/* 模様：一辺 64 の立体。R 八目で繰り返す三重のむら（羽結びの wFbm）、G 三十二目の細かいむら（wNoise）。初めて ON にした時に作る */
function moyou(){
  const N = 64, d = new Uint8Array(N*N*N*2), grid = (p, s)=>{ const r = mulberry(s), g = new Float32Array(p*p*p); for (let i = 0; i < g.length; i++) g[i] = r(); return {p, g}; }, G = [grid(8, 31), grid(16, 32), grid(32, 33), grid(32, 34)];
  const ax = G.map(({p})=>Array.from({length:N}, (_, i)=>{ const x = (i + .5)/N*p, a = Math.floor(x); return [a%p, (a + 1)%p, smooth(x - a)]; }));
  const at = (k, x, y, z)=>{ const {p, g} = G[k], [x0, x1, fx] = ax[k][x], [y0, y1, fy] = ax[k][y], [z0, z1, fz] = ax[k][z], L = (yy, zz)=>{ const o = (zz*p + yy)*p, a = g[o + x0]; return a + (g[o + x1] - a)*fx; }, a = L(y0, z0), b = L(y0, z1), c = a + (L(y1, z0) - a)*fy; return c + (b + (L(y1, z1) - b)*fy - c)*fz; };
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ d[i++] = 255*(at(0, x, y, z)*4 + at(1, x, y, z)*2 + at(2, x, y, z))/7; d[i++] = 255*at(3, x, y, z); }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/* 空：同じ紙に、水を引いてから落とした色。sky の式の最後に差し込む */
const SORA = `if (uWater > .001){ vec3 p = d*5.2, paper = vec3(1., .985, .95); float bl = wFbm(p*1.1 + 2.3), gr = wFbm(p*5.5), fi = wNoise(p*26.), to = wNoise(p*60.);
        float dn = .90 + (bl - .5)*.60 + (1. - smoothstep(.0, .06, abs(bl - .56)))*.08 + (gr - .5)*.05 + (fi - .5)*.05; vec3 w = clamp(mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.12), .02, 1.); c = mix(c, paper*pow(min(w/paper, vec3(1.)), vec3(dn))*(.975 + .05*to), uWater); }`;
{ const m = sky.material, s = m.fragmentShader, a = 'uniform sampler2D uNoise;'; if (!s.includes('/*水彩*/') || !s.includes(a)) throw new Error('水彩：空の式が変わった'); m.fragmentShader = s.replace(a, a + NURI).replace('/*水彩*/', SORA); Object.assign(skyU, SUI); }
/* 紙の目と、周りの暗がり（羽結びの #paper・#vign）。出来上がった絵に掛ける */
const kamime = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms:{uNoise:{value:noiseTex}, uWater:SUI.uWater, uPx:{value:1}}, transparent:true, depthTest:false, depthWrite:false, blending:THREE.MultiplyBlending, fog:false,
  vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader:`precision highp float; varying vec2 vUv; uniform sampler2D uNoise; uniform float uWater, uPx;
    void main(){ vec2 p = gl_FragCoord.xy/uPx; float g = texture2D(uNoise, p/149.).g*.5 + texture2D(uNoise, p/83. + .31).g*.5, b = texture2D(uNoise, p/1500. + .17).r;
      vec3 m = mix(vec3(1.0), vec3(.42, .36, .28), .20*max(g - .42, .0))*mix(vec3(1.0), vec3(.60, .50, .42), clamp(.9*b - .42, .0, 1.0)*.26); vec2 q = (vUv - vec2(.5, .55))/vec2(.707, .778);
      m *= mix(vec3(1.0), vec3(.62, .52, .44), .16*smoothstep(.55, 1.0, length(q))); gl_FragColor = vec4(mix(vec3(1.0), m, uWater), 1.0); }`}));
kamime.frustumCulled = false; kamime.renderOrder = 1000; kamime.visible = false; scene.add(kamime);

const SUISAI = {can:renderer.capabilities.isWebGL2, on:false, set(v, now){ this.on = !!v && this.can; if (this.on && !SUI.uPaint3.value) SUI.uPaint3.value = moyou(); if (now) SUI.uWater.value = this.on ? 1 : 0; }};
onTick(dt=>{ const u = SUI.uWater, to = SUISAI.on ? 1 : 0; if (u.value !== to) u.value = clamp(u.value + Math.sign(to - u.value)*dt/CLK.speed*2.2); kamime.visible = u.value > 0; });
/* 塗りが従う光：日の向きと、見ている側の左上とを半々（どこから見ても陰の側が残る）。明るさは空と日から、色は 35% だけ（羽結びと同じ）。ふだんの光で 1.03 にそろえる */
const HIKARIK = 1.03/(hemi.intensity*.3*(.3*hemi.color.r + .59*hemi.color.g + .11*hemi.color.b) + key.intensity*.25*(.3*key.color.r + .59*key.color.g + .11*key.color.b));
const _s = v3(), _me = v3(); scene.onBeforeRender = (r, sc, cam)=>{ const me = d=>_me.copy(d).transformDirection(cam.matrixWorldInverse);
  me(KEYDIR); SUI.uPaintSun.value.copy(_me).add(_s.set(-.45, .7, .55).normalize()).normalize(); for (const m of TORIHI){ const {hi, taka} = m.userData; _s.copy(KEYDIR).lerp(TAKAI, taka); hi.uHi.value.copy(me(_s)); hi.uHiP.value.copy(SUI.uPaintSun.value).lerp(me(TAKAI), taka).normalize(); }
  if (!SUI.uWater.value) return; const L = SUI.uPaintLight.value, W = r.domElement; SUI.uWaterPx.value = Math.min(W.width, W.height)/585; kamime.material.uniforms.uPx.value = Math.min(W.width, W.height)/390;
  L.set(hemi.color.r, hemi.color.g, hemi.color.b).multiplyScalar(hemi.intensity*.3*HIKARIK).add(_s.set(key.color.r, key.color.g, key.color.b).multiplyScalar(key.intensity*.25*HIKARIK)); const g = .3*L.x + .59*L.y + .11*L.z; for (const k of ['x', 'y', 'z']) L[k] = Math.min(1.1, g + (L[k] - g)*.35); };
