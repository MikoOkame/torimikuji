/* 鳥 v2 の部位・目・まばたき・ぜんまいを、どのゲームでも使えるようにしたもの（出どころは羽結び、2026-12-25）。
   使い方は birds の docs/v2_howto.md。このファイルは birds から写す。ゲーム側で直さず、birds で直して写し直す。
     const V2 = BirdV2(THREE, gltf, {clone:SkeletonUtils.clone, eye:目のシートの画像});
     const root = V2.make({body:2, crest:1}, 材質);   部位の番号。書かなければ体・くちばし・足が 1、付属物なし
     V2.blink(root, dt);  毎フレーム、mixer.update の後。V2.blink(root, dt, 'shut') で閉じたまま
       三つ目は目の名前：open half shut smile（目のシートの一段目）、blank sad flat cool（二段目）、yarare（三段目）。その目のまま、まばたきしない
     V2.wind(root, 角度);  ぜんまい（key:1 を着た鳥）。毎フレーム、mixer.update の後。角度は合計（ラジアン）
   目は別のメッシュ（userData.eye）。鳥の材質・色・光を全メッシュに当てる処理では飛ばす */
function BirdV2(T, gltf, {clone, eye}){
  const MUST = {body:1, beak:1, foot:1}, geo = {}, worn = new Map();
  const nameOf = (k, n)=>k + '_' + String(n).padStart(2, '0');
  let body = null, eyeMesh = null;
  gltf.scene.traverse(o=>{ if (!o.isSkinnedMesh) return; if (/^eye_/.test(o.name)) eyeMesh = o; else { geo[o.name] = o.geometry; if (o.name === 'body_01') body = o; } });
  if (!body || !eyeMesh) throw new Error('鳥 v2 のモデル（Bird_02.glb）ではない');
  const skeleton = body.skeleton;
  /* 元のモデルから部位を外し、着せる用のメッシュ一つと目だけにする */
  const drop = []; gltf.scene.traverse(o=>{ if (o.isSkinnedMesh && o !== body && o !== eyeMesh) drop.push(o); }); for (const o of drop) o.removeFromParent();
  eyeMesh.bind(skeleton, eyeMesh.bindMatrix); body.name = 'bird';
  function join(names){
    const list = names.map(n=>geo[n]), g = new T.BufferGeometry(); let n = 0; const idx = [];
    for (const x of list){ for (const i of x.index.array) idx.push(i + n); n += x.attributes.position.count; }
    for (const a of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']){
      const f = list[0].attributes[a], out = new f.array.constructor(n*f.itemSize); let at = 0;
      for (const x of list){ out.set(x.attributes[a].array, at); at += x.attributes[a].array.length; }
      g.setAttribute(a, new T.BufferAttribute(out, f.itemSize, f.normalized));
    }
    g.setIndex(idx); return g;
  }
  function wornGeo(wears){
    const w = Object.assign({}, MUST, wears), names = [];
    for (const k of Object.keys(w).sort()){ const n = nameOf(k, w[k]); if (geo[n]) names.push(n); else { console.warn('鳥 v2：無い部位 ' + n); if (MUST[k]) names.push(nameOf(k, 1)); } }
    const key = names.join('+'); if (!worn.has(key)) worn.set(key, join(names)); return worn.get(key);
  }
  /* 目の材質：シート（4×4 のマス）。一段目は 開き・半目・閉じ・笑い、二段目は びっくり・しょんぼり・一文字・すまし、三段目は やられ目（＞＜）。笑いから後は 2026-12-31、鳥みくじのために足した。びっくり目とやられ目は N の呼び名、ほかは仮。絵は、左がくちばし側 */
  const EYES = {};
  [['open', 'half', 'shut', 'smile'], ['blank', 'sad', 'flat', 'cool'], ['yarare']].forEach((row, r)=>row.forEach((k, i)=>{
    const t = new T.Texture(eye); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.offset.set(i/4, r/4); t.needsUpdate = true;
    EYES[k] = new T.MeshStandardMaterial({map:t, metalness:0, roughness:.9, alphaTest:.5});
  }));
  function make(wears, mat){
    const root = clone(gltf.scene); let b = null, e = null;
    root.traverse(o=>{ if (!o.isSkinnedMesh) return; if (o.name === 'bird') b = o; else e = o; });
    e.bind(b.skeleton, e.bindMatrix); e.material = EYES.open; e.userData.eye = true;
    b.geometry = wornGeo(wears); if (mat) b.material = mat;
    b.boundingBox = b.boundingSphere = null; b.frustumCulled = e.frustumCulled = false;
    const key = root.getObjectByName('Key_pivot');
    root.userData.v2 = {bird:b, eye:e, next:1 + Math.random()*3, left:0, key, keyRest:key && key.quaternion.clone()};
    return root;
  }
  /* 初回 1〜4 秒後、以後 2〜6 秒おき、閉じ 0.13 秒。前後に半目 0.035 秒ずつ（layered-bloom の鳥の間合い） */
  const SHUT = .13, HALF = .035;
  function blink(root, dt, hold = null){
    const v = root.userData.v2; let look = hold;
    if (hold){ v.left = 0; v.next = 1 + Math.random()*3; }
    else {
      v.next -= dt; if (v.left > 0) v.left -= dt;
      if (v.next <= 0){ v.left = SHUT + HALF*2; v.next = 2 + Math.random()*4; }
      look = v.left <= 0 ? 'open' : v.left > SHUT + HALF || v.left <= HALF ? 'half' : 'shut';
    }
    v.eye.material = EYES[look];
  }
  /* ネジの軸は Key_pivot のローカル Y。元の向きから毎回計算する（足し込まない） */
  const Y = new T.Vector3(0, 1, 0), q = new T.Quaternion();
  function wind(root, angle){ const v = root.userData.v2; if (v.key) v.key.quaternion.copy(v.keyRest).multiply(q.setFromAxisAngle(Y, angle)); }
  return {make, blink, wind, EYES, parts:Object.keys(geo)};
}
