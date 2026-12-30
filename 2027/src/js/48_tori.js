/* =====================================================================
   五羽の台本。どれも四つに分かれる
     kuru   呼ばれて、受け渡しの所に降りる（連れもここで来る）
     uke    五円玉を受け取る
     hiku   社へ行き、賽銭・鈴・戸・くじを引く
     kaeru  くじを持って戻り、差し出す
   ===================================================================== */
const SCRIPT = {
  /* ヤマガラ：いちばん速い。寄り道なし。昔この芸をやっていた鳥 */
  yamagara:{ wide:.50,
    async kuru(c){ await c.b.fly(MARK, {sec:.80, land:.55}); },
    async uke(c){ const b = c.b; b.face(-.55, 0, 0, 20); await hook(b, .14); b.face(.12, 0, 0, 16); await wait(.10); },
    async hiku(c){ const b = c.b; await ikuMichi(b, {stride:.30, pace:1.32}); await saisen(b); await agaru(b, .28); await suzu(b, 1); tobira(1, .34); await enHe(b, .24);
      await b.hop(POS.naka(b.s), {sec:.24}); b.play('peck', {loop:false, fade:.06, speed:2.4}); SND.kami(0); await wait(.34); kuwae(b); await wait(.12); await b.hop(POS.en(b.s), {sec:.24}); },
    async kaeru(c){ const b = c.b; tobira(0, .5); await oriru(b, .24, .04); await kaeriMichi(b, 0, {stride:.31, pace:1.35}); },
  },

  /* スズメ：三羽で取り合う */
  suzume:{ wide:.80,
    async kuru(c){ const b = c.b, m = c.mates = [hatch('suzume', .94), hatch('suzume', 1.03)]; m[0].set(v3(-1.1, 1.05, 1.9), 1.2); m[1].set(v3(1.2, 1.25, 1.7), -1.2);
      const l = wait(.55).then(()=>m[0].fly(v3(-.215, 0, MARK.z + .02), {sec:.75, yaw:.45, land:.5, arc:.05})), r = wait(.85).then(()=>m[1].fly(v3(.225, 0, MARK.z + .01), {sec:.75, yaw:-.45, land:.5, arc:.05})); await b.fly(MARK, {sec:.95, land:.6}); c.later = Promise.all([l, r]); },
    async uke(c){ const [a, l, r] = minna(c); await c.later; a.face(-.5, 0, 0, 18); l.face(-.3, .3, 0, 14); r.face(-.3, -.3, 0, 14); await hook(a, .18); await wait(.16);
      const tobu = async (from, to, x)=>{ from.face(.3, 0, .3, 20); to.play('hop', {loop:false, fade:.05, speed:1.5}); await toss(to.tip.getWorldPosition(v3()).add(v3(0, .03, .01)), {sec:.30, up:.11}); await hook(to, .07); to.play('idle'); };
      l.play('alert', {fade:.1}); r.play('alert', {fade:.1}); a.watch(l.pos.clone().setY(.2), 12); await tobu(a, l); a.play('struggle', {loop:false, fade:.08, speed:1.8}); await tobu(l, r); a.play('idle'); l.play('hop_big', {loop:false, fade:.05, speed:1.4}); await wait(.10); await tobu(r, a); for (const b of [a, l, r]) b.face(); l.play('idle'); r.play('idle'); await wait(.12); },
    async hiku(c){ const [a, l, r] = minna(c), oi = (b, d, x, z)=>wait(d).then(()=>b.go(POS.mae(b.s, x).add(v3(0, 0, z)), {yaw:Math.PI, stride:.27, pace:1.12})); const L = oi(l, .16, -.27, .10), R = oi(r, .30, .27, .13); await ikuMichi(a, {stride:.27, pace:1.12}); await saisen(a); await Promise.all([L, R, agaru(a)]);
      l.watch(v3(0, .5, ROPE)); r.watch(v3(0, .5, ROPE)); await suzu(a, 2); tobira(1); const up = (b, x, d)=>wait(d).then(async ()=>{ b.face(); await b.hop(v3(x*.9, .222, Z_SHA + .62), {sec:.40, yaw:Math.PI, big:true}); await b.hop(POS.en(b.s, x*.66), {sec:.28, yaw:Math.PI + (x > 0 ? .5 : -.5)}); b.play('peer', {fade:.2}); });
      const U = up(l, -.27, .10); await enHe(a); await a.hop(POS.naka(a.s), {sec:.30}); const V = up(r, .27, 0); a.play('peck', {loop:false, fade:.08, speed:1.9}); SND.kami(0); await wait(.42); kuwae(a); a.play('idle'); await Promise.all([U, V]); await a.hop(POS.en(a.s, -.04).add(v3(0, 0, .03)), {sec:.30}); r.play('idle'); l.play('idle');
      /* 端をくわえて引っぱり合う */
      await Promise.all([a.hop(v3(-.13, .222, Z_SHA + .37), {sec:.28, yaw:.55}), r.hop(v3(.15, .222, Z_SHA + .37), {sec:.28, yaw:-.55})]); futari(a, r); for (let i = 0; i < 4; i++){ const s = i%2 ? 1 : -1; SND.kami(1); a.face(.12, 0, .35*s, 20); r.face(.12, 0, .35*s, 20); await Promise.all([a, r].map(b=>b.hop(b.pos.clone().add(v3(.035*s, 0, 0)), {sec:.19, sound:i%2}))); } a.face(); r.face(); },
    async kaeru(c){ const [a, l, r] = minna(c), down = (b, x, d = 0)=>wait(d).then(async ()=>{ await b.hop(v3(x, .10, Z_SHA + .72), {sec:.28, yaw:0}); await b.hop(v3(x*.9, 0, Z_SHA + 1.13), {sec:.32, yaw:0}); }); l.face(); const D = down(l, -.34, .30).then(()=>l.go(v3(-.30, 0, MARK.z - .05), {yaw:.4, stride:.29, pace:1.2}));
      await Promise.all([down(a, -.25), down(r, .25)]); tobira(0); await Promise.all([a.go(v3(-.15, 0, MARK.z - .01), {yaw:.12, stride:.25, pace:1.08}), r.go(v3(.15, 0, MARK.z - .01), {yaw:-.12, stride:.25, pace:1.08})]); await D; await wait(.1); a.face(-.2); r.face(-.2); l.watch(v3(0, .2, MARK.z)); },
  },

  /* ウソ：ふくれて、すましている。何でも大吉に替える（替える所は 70_nagare.js） */
  uso:{ wide:.52,
    async kuru(c){ await c.b.fly(MARK, {sec:1.10, land:.8}); await wait(.1); },
    async uke(c){ const b = c.b; b.face(-.4, 0, 0, 9); await wait(.2); await hook(b, .26); b.eye = 'cool'; b.face(.16, .28, .10, 6); await wait(.55); b.face(); b.eye = null; },
    async hiku(c){ const b = c.b; await ikuMichi(b, {stride:.25, pace:.98}); await saisen(b); await agaru(b, .40); await suzu(b, 1); await tobira(1, .8); await enHe(b, .34); b.play('peer'); await wait(.5); await b.hop(POS.naka(b.s), {sec:.34}); b.play('peck', {loop:false, fade:.10, speed:1.5}); SND.kami(0); await wait(.52); kuwae(b); b.play('idle'); await wait(.15); await b.hop(POS.en(b.s), {sec:.34}); },
    /* 途中で止まって、くじを見る */
    async kaeru(c){ const b = c.b; await oriru(b, .34, .06); tobira(0, .8); await b.go(v3(.02, 0, .52), {stride:.25, pace:1.0}); await wait(.12); b.face(-.42, 0, 0, 8); await wait(.55); b.eye = 'flat'; b.face(.05, 0, 0, 10); await wait(.55); b.eye = null; b.face(); await kaeriMichi(b, 0, {stride:.26, pace:1.05}); },
  },

  /* シマエナガ：五円玉より人の顔を見る。途中で雪を見る。体より大きいくじを、うしろ向きに引きずって戻る */
  shimaenaga:{ wide:.46,
    async kuru(c){ await c.b.fly(MARK, {sec:.90, land:.6, arc:.30}); c.b.watch(camera.position, 6); },
    async uke(c){ const b = c.b, h = COIN_AT(b.s); b.watch(camera.position, 8); coin.userData.idle = 0; const p = coin.position.clone(), to = v3(0, .115, MARK.z + .118);
      const fuku = async k=>{ await tween(.24, q=>coin.position.lerpVectors(p, to, q)); SND.coin(2); b.face(b.look.tp, b.look.ty, .28*k, 12); b.play('hop', {loop:false, fade:.05, speed:2.0}); await tween(.26, q=>coin.position.lerpVectors(to, p, q)); b.play('idle'); await wait(.12); };   // 腹に当ててみても、こっちを見ている
      await fuku(1); await fuku(-1); b.face(-.9, 0, 0, 16); await wait(.22); b.play('hop_big', {loop:false, fade:.04, speed:1.8}); await wait(.18); await hook(b, .20); b.play('idle'); b.face(); await wait(.15); },
    async hiku(c){ const b = c.b; await b.go(v3(-.10, 0, -.10), {stride:.30, pace:1.02});
      /* 鳥居をくぐった所で、雪に見とれる */
      await b.turn(Math.PI + .85); b.watch(v3(-1.6, 1.35, .3), 3); fly.burst('yuki', v3(-.42, .62, .02), 7, {wide:.16}); await wait(1.15); b.face(.35, .5, .35, 5); await wait(.75); b.eye = 'blank'; b.face(0, 0, 0, 14); await wait(.32); b.eye = null; b.play('hop_big', {loop:false, fade:.05, speed:1.7}); await wait(.26);
      await ikuMichi(b, {stride:.34, pace:1.35}); await saisen(b); await agaru(b, .36); await suzu(b, 1); tobira(1, .5); await enHe(b, .30); await b.hop(POS.naka(b.s), {sec:.30}); b.play('preen', {fade:.1, speed:1.7}); SND.kami(0); await wait(.45); SND.kami(1); await wait(.45); SND.kami(0); b.play('idle'); await wait(.10); hiki(b); 
      for (let i = 1; i <= 3; i++){ SND.kami(1); await b.hop(POS.naka(b.s).lerp(POS.en(b.s).add(v3(0, 0, .06)), i/3), {sec:.30, sound:true}); await wait(.07); } },
    async kaeru(c){ const b = c.b; b.play('idle'); await b.hop(v3(.13, .222, ROPE - .06), {sec:.30}); JIN.swing.w += .5; await b.hop(v3(.10, .176, Z_SHA + .80), {sec:.30}); await b.hop(v3(.04, 0, Z_SHA + 1.10), {sec:.36}); tobira(0);
      const n = 6, a = b.pos.clone(), e = v3(0, 0, MARK.z - .06); for (let i = 1; i <= n; i++){ if (i%2) SND.kami(1); await b.hop(a.clone().lerp(e, i/n), {sec:.30, yaw:Math.PI + (i === n ? 0 : (i%2 ? .16 : -.16)), big:i%2 === 0}); if (i === 3){ b.play('idle'); b.face(-.2, 0, 0, 8); await wait(.42); b.face(); } }
      b.play('idle'); await wait(.12); hanasu(); SND.kami(1); await wait(.10); await b.hop(v3(0, 0, MARK.z + .02), {sec:.36, yaw:0, big:true}); b.play('idle'); b.watch(camera.position, 6); await wait(.1); },
  },

  /* メジロ：二羽でくっついて来て、二羽で持って帰る */
  mejiro:{ wide:.56,
    async kuru(c){ const b = c.b, m = hatch('mejiro', .97); c.mates = [m]; m.set(v3(1.1, 1.3, 1.6), -1.2); const M = wait(.5).then(()=>m.fly(v3(.20, 0, MARK.z), {sec:.80, yaw:-.1, land:.55, arc:.05})); await b.fly(v3(-.085, 0, MARK.z), {sec:.85, land:.55}); c.later = M.then(()=>m.hop(v3(.083, 0, MARK.z), {sec:.26, yaw:0})).then(()=>{ m.play('idle'); b.hop(v3(-.095, 0, MARK.z), {sec:.22}).then(()=>b.play('idle')); JIN.osu = 1; }); },   // 押し合って並ぶ
    async uke(c){ const [a, m] = minna(c); await c.later; await wait(.1); a.face(-.35, .30, 0, 14); m.face(-.35, -.30, 0, 14); await wait(.12); await hook(a, .20); m.face(-.1, -.7, -.2, 10); a.face(0, .15, .2, 10); await wait(.35); a.face(); m.face(); },
    async hiku(c){ const [a, m] = minna(c), o = {stride:.29, pace:1.02, yaw:Math.PI}; await Promise.all([a.go(POS.mae(a.s, -.095), o), m.go(POS.mae(m.s, .095), o)]); await saisen(a); m.watch(v3(0, .5, ROPE)); await agaru(a); await suzu(a, 1); m.face(); tobira(1); const u = m.hop(POS.hako(m.s, .10), {sec:.36, yaw:Math.PI, big:true}); await enHe(a, .28, -.06); await u;
      await m.hop(POS.en(m.s, .19), {sec:.34, yaw:Math.PI + .55}); m.play('peer', {fade:.2}); await a.hop(POS.naka(a.s), {sec:.28}); a.play('peck', {loop:false, fade:.08, speed:1.8}); SND.kami(0); await wait(.46); kuwae(a); a.play('idle'); await a.hop(POS.en(a.s, -.02), {sec:.28}); m.play('idle');
      await Promise.all([a.hop(v3(-.115, .222, Z_SHA + .36), {sec:.26, yaw:.10}), m.hop(v3(.115, .222, Z_SHA + .36), {sec:.26, yaw:-.10})]); futari(a, m); SND.kami(1); await wait(.12); },
    async kaeru(c){ const [a, m] = minna(c), both = (z, y, sec)=>Promise.all([a.hop(v3(-.115, y, z), {sec, yaw:0}), m.hop(v3(.115, y, z), {sec, yaw:0})]); await both(Z_SHA + .62, .176, .30); await both(Z_SHA + 1.10, 0, .34); tobira(0); const o = {stride:.27, pace:1.0, yaw:0}; await Promise.all([a.go(v3(-.110, 0, MARK.z), o), m.go(v3(.110, 0, MARK.z), o)]); await wait(.08); },
  },
};
