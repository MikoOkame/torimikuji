// GLB から、使うメッシュと動きだけを残す（元のファイルは直さない。書き出す HTML を軽くするため）
//   slim(buf, {mesh:名前 => 残すか, clip:名前 => 残すか})
export function slim(buf, { mesh, clip }){
  const jl = buf.readUInt32LE(12), J = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8')), bin = buf.subarray(28 + jl);
  const names = J.nodes.filter(n=>n.mesh !== undefined).map(n=>n.name);
  J.nodes.forEach((n, i)=>{ if (n.mesh === undefined || mesh(n.name)) return; delete n.mesh; delete n.skin; for (const p of J.nodes) if (p.children) p.children = p.children.filter(c=>c !== i); });
  J.animations = J.animations.filter(a=>clip(a.name));
  const pick = (key, field)=>{ const map = new Map(), out = []; for (const n of J.nodes) if (n[field] !== undefined){ if (!map.has(n[field])){ map.set(n[field], out.length); out.push(J[key][n[field]]); } n[field] = map.get(n[field]); } J[key] = out; };
  pick('meshes', 'mesh'); pick('skins', 'skin');
  const acc = new Map(), A = [], V = [], parts = []; let at = 0;
  const use = i=>{ if (acc.has(i)) return acc.get(i);
    const a = { ...J.accessors[i] }, v = { ...J.bufferViews[a.bufferView] }, b = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    v.byteOffset = at; v.buffer = 0; parts.push(b); at += b.length; if (at % 4){ parts.push(Buffer.alloc(4 - at % 4)); at += 4 - at % 4; }
    a.bufferView = V.push(v) - 1; acc.set(i, A.push(a) - 1); return A.length - 1; };
  for (const m of J.meshes) for (const p of m.primitives){ for (const k in p.attributes) p.attributes[k] = use(p.attributes[k]); if (p.indices !== undefined) p.indices = use(p.indices); }
  for (const s of J.skins) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = use(s.inverseBindMatrices);
  for (const a of J.animations) for (const s of a.samplers){ s.input = use(s.input); s.output = use(s.output); }
  J.accessors = A; J.bufferViews = V; J.buffers = [{ byteLength:at }];
  let js = Buffer.from(JSON.stringify(J)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 32)]);
  const body = Buffer.concat(parts), out = Buffer.alloc(28 + js.length + body.length);
  out.writeUInt32LE(0x46546C67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(js.length, 12); out.writeUInt32LE(0x4E4F534A, 16); js.copy(out, 20);
  out.writeUInt32LE(body.length, 20 + js.length); out.writeUInt32LE(0x004E4942, 24 + js.length); body.copy(out, 28 + js.length);
  return { glb:out, names, clips:J.animations.map(a=>a.name) };
}
