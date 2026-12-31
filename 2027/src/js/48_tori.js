/* =====================================================================
   五羽の台本。どれも四つに分かれる
     kuru   呼ばれて、受け渡しの所に降りる（連れもここで来る）
     uke    五円玉を受け取る
     hiku   社へ行き、賽銭・鈴・二礼二拍手一礼・くじを引く
     kaeru  くじを持って戻り、差し出す
   お参りの順は五羽とも同じで、性格のちがいを所作に出す
   ===================================================================== */
const EDAKARA = {muki:.3, tobi:true, arc:.04};              // 枝の前（deru）から、下の受け渡しの所へ降りる時
const SCRIPT = {
  /* ヤマガラ：手際がいい。昔この芸をやっていた鳥。賽銭は、高く放ってすき間へまっすぐ落とす */
  yamagara:{ wide:.50,
    async kuru(c){ await c.b.fly(MARK, {sec:1.05, land:.75, ...EDAKARA}); },
    async uke(c){ const b = c.b; await ojigi(b, {d:.42, down:.26, hold:.10, up:.28, eye:null}); await tsumamu(b); await wait(.20); await unazuku(b, 1, .14); },
    async hiku(c){ const b = c.b; await ikuMichi(b, {stride:.25, pace:1.04}); hakogoshi({sec:3.4}); await wait(.55);
      const N = nageru(b, {hi:.30, sec:1.15, x0:0, hane:[], koro:0, mawaru:4, mita:[], ato:.25}); await wait(.72); b.eye = 'cool'; b.face(.16, -.85, 0, 6); await N; b.eye = null; b.face(0, 0, 0, 8); await wait(.12); await unazuku(b, 1, .17);      // 落ちる所を見ない
      soto(); yokokara(); await agaru(b, .46); await narasu(b, 2, {ma:.46}); await sagaru(b);
      await uchikara(); await nirei(b, {rei:{down:.36, hold:.20, up:.38}, saigo:{down:.50, hold:.55, up:.50}, uchi:.26, cut:temae}); await henji(c);
      soto(); await hairu(b, .38); await toru(b, .95); await miseru(b); },
    async kaeru(c){ const b = c.b; await oriru(b, .38); await kaeriMichi(b, 0, {stride:.27, pace:1.12}); await wait(.1); },
  },

  /* スズメ：三羽で取り合う。お参りも、三羽そろわない */
  suzume:{ wide:.80,
    async kuru(c){ const b = c.b, m = c.mates = [hatch('suzume', .94), hatch('suzume', 1.03)]; m[0].set(v3(-1.1, 1.05, 1.9), 1.2); m[1].set(v3(1.2, 1.25, 1.7), -1.2);
      const l = wait(.60).then(()=>m[0].fly(v3(-.43, 0, MARK.z + .02), {sec:.85, yaw:.45, land:.6, arc:.05})).then(()=>m[0].hop(v3(-.234, 0, MARK.z + .02), {sec:.28})).then(()=>{ m[0].play('idle'); m[0].naku(.8); }), r = wait(1.0).then(()=>m[1].fly(v3(.45, 0, MARK.z + .01), {sec:.85, yaw:-.45, land:.6, arc:.05})).then(()=>m[1].hop(v3(.242, 0, MARK.z + .01), {sec:.30})).then(()=>{ m[1].play('idle'); m[1].naku(.8); }); await b.fly(MARK, {sec:1.05, land:.7, ...EDAKARA}); c.later = Promise.all([l, r]); },
    async uke(c){ const [a, l, r] = minna(c), all = [a, l, r]; await c.later; for (const b of all) b.ou(()=>coin.position, 10); await wait(.35); a.ou(null, 14); await tsumamu(a, {ma:.18}); await wait(.18);
      const watasu = async (from, to)=>{ from.ou(null, 20); from.face(.36, 0, 0, 20); await wait(.11); from.ou(()=>coin.position, 12); wait(.26).then(()=>to.ou(null, 12)); await uketoru(to); };
      l.play('alert', {fade:.1}); r.play('alert', {fade:.1}); await watasu(a, l); a.naku(.8); a.play('alert', {fade:.08}); l.play('hop', {loop:false, fade:.05, speed:1.4}); await wait(.16); await watasu(l, r); l.naku(.8); l.play('hop_big', {loop:false, fade:.05, speed:1.4}); await wait(.20); await watasu(r, a); r.naku(.8); a.play('idle'); for (const b of all) b.ou(null); l.play('idle'); r.play('idle'); await wait(.2); },
    /* 先に二羽が駆けだし、五円玉をくわえた一羽が追う */
    async hiku(c){ const [a, l, r] = minna(c), all = [a, l, r], oi = (b, d, x)=>wait(d).then(()=>b.go(POS.ogamu(b.s, x).add(v3(0, 0, -.04)), {yaw:Math.PI, stride:.24, pace:1.06}));
      const L = oi(l, 0, -.234), R = oi(r, .14, .242); await wait(.55); await ikuMichi(a, {stride:.25, pace:1.14}); hakogoshi({w:.31, sec:6, tz:1.10}); await Promise.all([L, R, wait(.5)]);
      await nageru(a, {hi:.27, sec:.82, x0:.105, hane:[[.095, .40, -.075], [.050, .29, .030], [.018, .18, -.022]], x1:-.070, koro:1.15, mita:all, ato:.10}); for (const b of all) b.play('peer', {fade:.15}); await wait(.85); for (const b of all) b.play('idle');        // 三羽で、すき間をのぞく
      soto(); yokokara(); const U = wait(.22).then(()=>l.hop(POS.hako(l.s, -.216).add(v3(0, 0, .03)), {sec:.46, yaw:Math.PI - .30, big:true})).then(()=>{ l.play('alert'); l.ou(()=>HIMO.P[4], 6); }); await agaru(a, .46); r.ou(()=>HIMO.P[7], 6); const J = wait(.72).then(async ()=>{ await U; for (let i = 0; i < 2; i++){ haneru(l, .045, .36); haneru(r, .05, .40); await wait(.76); } l.play('idle'); r.play('idle'); }); await narasu(a, 2, {ma:.50}); await J; l.ou(null); r.ou(null); const S = [a, l, r].map((b, i)=>wait([0, .10, .30][i]).then(()=>b.hop(POS.ogamu(b.s, [0, -.234, .242][i]).add(v3(0, 0, i ? .10 : .13)), {sec:[.52, .52, .36][i], yaw:Math.PI, big:i < 2})).then(()=>b.play('idle'))); await Promise.all(S);
      /* 三羽そろわない。右の一羽は、一拍多く打って、あわてて頭を下げる */
      tonari(a, true, true); tonari(l, false, true); tonari(r, true, false); await uchikara({w:.33, tz:1.28, x:.055, y:.340, ty:.160}); const A = nirei(a), B = wait(.46).then(()=>nirei(l, {ma:.06, uchi:.34})), D = (async ()=>{ await wait(.18); await ojigi(r, {down:.34, hold:.14, up:.34}); r.face(0, .55, 0, 9); await wait(.62); r.face(0, 0, 0, 10); await kamae(r, .26); for (let i = 0; i < 4; i++){ await utsu(r, {open:.15, shut:.08}); await wait(.13); } await wait(.10); r.face(0, .75, 0, 12); await wait(.55); await orosu(r, .22); r.face(0, 0, 0, 14); await ojigi(r, {d:.60, down:.24, hold:1.15, up:.50}); })();
      await Promise.all([A, B, D]); for (const b of all) tonari(b, false, false); await henji(c);
      soto(); r.watch(v3(.1, .3, Z_SHA + .3)); l.go(v3(-.345, 0, Z_SHA + .95), {yaw:Math.PI - .45}).then(()=>l.watch(v3(0, .35, Z_SHA + .2))); r.go(v3(.36, 0, Z_SHA + 1.22), {yaw:Math.PI + .5}).then(()=>r.watch(v3(0, .35, Z_SHA + .2))); await hairu(a, .38); await toru(a); l.play('alert', {fade:.15}); r.play('alert', {fade:.15}); await miseru(a, .35);
      await oriru(a, .40); wait(.10).then(()=>l.hop(v3(-.02, Y_HAKO, Z_SHA + .80), {sec:.46, yaw:.1, big:true})).then(()=>l.play('alert'));        // 三羽目は、賽銭箱の上から見物する
      /* 端をくわえて引っぱり合う */
      l.play('idle'); r.play('idle'); r.face(); await Promise.all([a.hop(v3(-.135, 0, Z_SHA + 1.24), {sec:.34, yaw:.55}), r.hop(v3(.165, 0, Z_SHA + 1.24), {sec:.34, yaw:-.55})]); r.face(-.10, 0, 0, 12); camCut({p:v3(.24, .33, Z_SHA + 2.45), to:v3(.015, .135, Z_SHA + 1.24), w:.345, fov:24}, {p:v3(.14, .30, Z_SHA + 2.35), to:v3(.015, .135, Z_SHA + 1.24), w:.345, fov:24}, 2.6); await futari(a, r, .22); l.watch(v3(0, .2, Z_SHA + 1.3)); l.play('alert');
      for (let i = 0; i < 5; i++){ const s = i%2 ? 1 : -1; if (i%3 === 0) l.naku(.8); SND.kami(1); a.face(.10, 0, .34*s, 18); r.face(.10, 0, .34*s, 18); await Promise.all([a, r].map(b=>b.hop(b.pos.clone().add(v3((i ? .052 : .026)*s, 0, 0)), {sec:.24, sound:i%2}))); await wait(.05); } a.face(); r.face(); l.play('idle'); l.face(); wait(.42).then(()=>camBack(.95)); },
    async kaeru(c){ const [a, l, r] = minna(c), o = {stride:.24, pace:1.02}; const D = wait(.85).then(()=>{ l.naku(.7); return l.hop(v3(0, 0, Z_SHA + 1.27), {sec:.46, big:true}); }).then(()=>l.go(v3(0, 0, MARK.z - .31), {yaw:0, stride:.27, pace:1.30}));      // 二羽の間の、後ろをついてくる
      await Promise.all([a.go(v3(-.15, 0, MARK.z - .01), {yaw:.12, ...o}), r.go(v3(.15, 0, MARK.z - .01), {yaw:-.12, ...o})]); await D; await wait(.1); l.face(.25, 0, 0, 6); },
  },

  /* ウソ：ふくれて、すましている。神さまの前でも会釈で済ます。何でも大吉に替える（替える所は 70_nagare.js） */
  uso:{ wide:.52,
    async kuru(c){ await c.b.fly(MARK, {sec:1.25, land:.95, ...EDAKARA}); await wait(.15); },
    async uke(c){ const b = c.b; b.face(-.4, 0, 0, 7); await wait(.45); b.eye = 'half'; b.face(.05, 0, 0, 7); await wait(.35); await tsumamu(b, {ma:.26, sec:.34}); b.eye = 'cool'; b.face(.18, .28, .10, 6); await wait(.75); b.face(); b.eye = null; await wait(.15); },
    async hiku(c){ const b = c.b; await ikuMichi(b, {stride:.23, pace:.94}); hakogoshi({sec:5.4}); await wait(.65); b.eye = 'half';
      await nageru(b, {hi:.13, sec:.56, x0:.100, hane:[[.030, .23, -.022]], x1:-.060, koro:1.75, ato:.15}); b.eye = 'cool'; b.face(.24, 0, 0, 5); await wait(.55); b.face();
      soto(); yokokara(); await agaru(b, .56); await narasu(b, 1, {chikara:.72, ma:.85}); await sagaru(b, .56);
      /* 会釈が二つ。目は閉じず、まっすぐ見る */
      await uchikara({sec:3.0}); const eshaku = {d:.33, down:.42, hold:.10, up:.42, eye:null}; b.eye = 'half'; await ojigi(b, eshaku); await wait(.12); await ojigi(b, eshaku); await wait(.18); b.eye = 'cool'; temae(1.22, {x:-.15, y:.30, d:.54, ty:.14, w:.19}); await wait(.15); await kamae(b, .46); await te(b, AWASE, .26); await wait(.16); await utsu(b, {open:.24, oto:.8}); await wait(.44); await utsu(b, {open:.24, oto:.8}); await wait(.42); await orosu(b, .50); b.face(.26, 0, 0, 4); await wait(1.05); await henji(c); b.eye = null;
      soto(); await hairu(b, .44); b.play('peer', {fade:.2}); await wait(.75); await toru(b, 1.1); await miseru(b, .45); },
    /* 途中で止まって、くじを見る */
    async kaeru(c){ const b = c.b; await oriru(b, .46); await b.go(v3(.02, 0, .46), {stride:.24, pace:.98}); await wait(.18); b.face(-.42, 0, 0, 7); await wait(.75); b.eye = 'flat'; b.face(.05, 0, 0, 9); await wait(.80); b.eye = null; b.face(); await kaeriMichi(b, 0, {stride:.24, pace:1.0}); },
  },

  /* シマエナガ：小さい。賽銭箱の向こうが見えず、鈴緒には飛びつき、体より大きいくじを引きずる */
  shimaenaga:{ wide:.42,
    async kuru(c){ await c.b.fly(MARK, {sec:1.05, land:.7, ...EDAKARA, arc:.16}); c.b.watch(camera.position, 6); },
    /* 五円玉より人の顔を見る。腹に当ててみても、こっちを見ている */
    async uke(c){ const b = c.b; b.watch(camera.position, 8); await wait(.35); coin.userData.idle = 0; const p = coin.position.clone(), q = coin.quaternion.clone(), to = v3(0, .082*b.s + .012, MARK.z + .087*b.s + .0075);
      const tsuku = async k=>{ await tween(.28, t=>{ coin.position.lerpVectors(p, to, t); coin.quaternion.copy(q).slerp(new QT(), t); }); SND.coin(2); b.face(b.look.tp, b.look.ty, .28*k, 12); b.play('hop', {loop:false, fade:.05, speed:1.8}); await tween(.30, t=>coin.position.lerpVectors(to, p, t)); b.play('idle'); await wait(.26); };
      await tsuku(1); await tsuku(-1); b.face(-.9, 0, 0, 14); await wait(.32); haneru(b, .04, .32); await wait(.36); await tsumamu(b, {down:-.35, ma:.20}); b.play('idle'); b.face(-.12, 0, 0, 8); await wait(.40); },
    async hiku(c){ const b = c.b, mae = POS.mae(b.s); await b.go(v3(-.10, 0, -.05), {stride:.30, pace:1.0});
      /* 鳥居をくぐった所で、雪に見とれる */
      await b.turn(Math.PI + 1.55, .36); b.watch(v3(-1.6, 1.35, .3), 3); fly.burst('yuki', v3(-.42, .62, .02), 7, {wide:.16}); await wait(1.25); b.face(.35, .10, .30, 5); await wait(.80); b.eye = 'blank'; b.face(0, 0, 0, 14); await wait(.38); b.eye = null; await haneru(b, .05, .30);
      await ikuMichi(b, {stride:.33, pace:1.25});
      /* 箱の向こうから、跳んだ時だけ顔が出る。頑張る所は、やられ目（＞＜）になる（N、2026-12-31） */
      hakogoshi({sec:7.5, w:.17, yori:.09, ty:.15, tz:.98}); await wait(.70); await haneru(b, .080, .50); await wait(.30); await haneru(b, .105, .54); await wait(.45); b.face(.35, 0, 0, 10); await wait(.15);
      b.eye = 'yarare'; const J = haneru(b, .130, .62); await wait(.24); await nageru(b, {tame:0, hi:.13, sec:.66, x0:.078, hane:[[.055, .31, -.040], [.022, .19, -.014]], x1:-.052, koro:1.25, mita:[], ato:.05}); await J; b.eye = null; b.play('idle'); b.face(.2, .5, 0, 9); await wait(.22); await haneru(b, .100, .50); b.face(0, 0, 0, 8); await wait(.15);
      soto(); yokokara(); await agaru(b, .46); b.watch(HIMO.P[8], 8); await wait(.40); b.face(.55, 0, 0, 14); await haneru(b, .035, .34); await wait(.14); await haneru(b, .045, .34); await wait(.30); await burasagaru(b); await wait(.55); b.play('idle'); b.eye = 'yarare'; b.face(0, 0, .22, 8); await wait(.35); b.face(0, 0, -.22, 8); await wait(.35); b.eye = null; b.face(0, 0, 0, 12); await b.hop(v3(0, 0, Z_SHA + 1.13), {sec:.44, yaw:Math.PI, big:true}); await b.hop(v3(0, 0, Z_SHA + 1.32), {sec:.34, yaw:Math.PI}); b.play('idle');
      /* 最後の礼のまま、眠りかける */
      await uchikara({w:.20, y:.430, ty:.105, tz:1.32}); await ojigi(b, {d:.60, down:.34, hold:.22, up:.40}); await wait(.08); await ojigi(b, {d:.60, down:.34, hold:.22, up:.40}); await wait(.1); temae(1.32, {x:.12, y:.235, d:.50, ty:.120, w:.125, fov:38, sec:7, yori:.08}); await kamae(b, .30); await te(b, AWASE, .18); await utsu(b, {open:.16}); await wait(.24); await utsu(b, {open:.16}); await wait(.34); await orosu(b, .34);
      const a = b.play('peck', {loop:false, fade:.18, speed:0}); b.eye = 'shut'; await tween(.55, k=>{ a.time = .58*k; }); await tween(2.2, (_, k)=>{ a.time = .58 + .035*Math.sin(k*TAU*1.5); b.m.rotation.z = Math.sin(k*TAU)*.075; }); b.m.rotation.z = 0; const H = henji(c); b.eye = 'open'; await haneru(b, .05, .34); b.play('idle'); await H; b.eye = null;
      /* くじ：体を傾けて引く。動かない。もう一度 */
      soto(); await hairu(b, .38); await b.hop(POS.naka(b.s), {sec:.34}); b.play('peck', {loop:false, fade:.10, speed:1.2}); await wait(.42); SND.kami(0); await wait(.20); hiki(b); b.play('idle', {fade:.2}); await wait(.22); camCut({p:v3(.46, .43, Z_SHA + 1.12), to:v3(.045, .305, Z_SHA + .24), w:.23, fov:26}, {p:v3(.42, .42, Z_SHA + 1.06), to:v3(.075, .285, Z_SHA + .36), w:.23, fov:26}, 4.5); await funbaru(b, 3); b.eye = 'yarare'; const e = POS.en(b.s).add(v3(0, 0, .03)), s = b.pos.clone(); for (let i = 1; i <= 3; i++){ SND.kami(1); await b.hop(s.clone().lerp(e, i/3), {sec:.32}); await wait(.10); } b.eye = null; b.play('idle'); },
    async kaeru(c){ const b = c.b; await wait(.15); b.face(0, .35, 0, 8); await wait(.45); b.face(); await b.hop(v3(.143, Y_EN, Z_SHA + .52), {sec:.36, yaw:Math.PI + .08}); await funbaru(b, 1); camBack(0); await b.hop(v3(.140, Y_HAKO, Z_SHA + .80), {sec:.36, yaw:Math.PI + .05}); await wait(.12); await b.hop(v3(.10, 0, Z_SHA + 1.06), {sec:.40, yaw:Math.PI}); wait(.75).then(()=>tobira(0, 1.0));
      /* うしろ向きに、少しずつ。途中で一度、息をつく */
      const n = 8, a = b.pos.clone(), e = v3(0, 0, MARK.z - .20); for (let i = 1; i <= n; i++){ b.eye = 'yarare'; if (i === 2) camOikake(b, v3(.50, .31, -.60), v3(0, .070, -.05), {w:.20, fov:27, oy:-.05}); if (i === 7) camBack(.30); if (i%2) SND.kami(1); await b.hop(a.clone().lerp(e, i/n), {sec:.32, yaw:Math.PI + (i === n ? 0 : (i%2 ? .15 : -.15)), big:i%2 === 0}); if (i === 3 || i === 6){ b.play('idle'); if (i === 3){ b.play('sit', {fade:.2}); b.eye = 'half'; b.face(-.15, 0, 0, 6); await wait(1.0); b.eye = null; b.play('idle'); b.face(); await wait(.15); } await funbaru(b, i === 3 ? 2 : 1); } }
      b.eye = null; b.play('idle'); await wait(.15); await oku(); await wait(.10); await b.hop(v3(0, 0, MARK.z + .02), {sec:.46, yaw:0, big:true}); b.play('idle'); b.watch(camera.position, 6); await wait(.2); },
  },

  /* メジロ：二羽でくっついて来て、二羽で持って帰る。何をするのも、ぴったり同じ */
  mejiro:{ wide:.56,
    async kuru(c){ const b = c.b, m = hatch('mejiro', .97); c.mates = [m]; m.set(v3(1.1, 1.3, 1.6), -1.2); const M = wait(.5).then(()=>m.fly(v3(.20, 0, MARK.z), {sec:.95, yaw:-.1, land:.65, arc:.05})); await b.fly(v3(-.085, 0, MARK.z), {sec:1.0, land:.65, ...EDAKARA}); c.later = M.then(()=>m.hop(v3(.083, 0, MARK.z), {sec:.30, yaw:0})).then(()=>{ m.play('idle'); b.hop(v3(-.095, 0, MARK.z), {sec:.24}).then(()=>b.play('idle')); }); },   // 押し合って並ぶ
    async uke(c){ const [a, m] = minna(c); await c.later; await wait(.2); a.ou(()=>coin.position, 8); m.ou(()=>coin.position, 8); await wait(.45); a.ou(null, 12); a.face(-.42, .36, 0, 12); await tsumamu(a, {down:-.42, ma:.20}); m.ou(null); m.face(-.05, -.7, -.2, 8); a.face(0, .15, .2, 8); await wait(.55); a.face(); m.face(); await wait(.15); },
    /* X：行きは、立っている所より外へ。内側へ回ると、くわえた五円玉が隣に当たる */
    async hiku(c){ const [a, m] = minna(c), both = f=>Promise.all([a, m].map(f)), X = b=>b === a ? -.100 : .100; await both(b=>b.go(POS.mae(b.s, X(b)), {stride:.27, pace:1.0, yaw:Math.PI, mawari:b === a ? 1 : -1})); hakogoshi({w:.21, sec:5}); await wait(.55);
      await nageru(a, {hi:.22, sec:.74, x0:.090, x1:-.052, mita:[a, m], ato:.20}); await both(b=>unazuku(b, 1, .19));
      /* 鈴：連れは、立っていた側へそのまま上がる。反対へ回ると、二羽がすれ違って体を通り抜ける。だからメジロだけ、反対側から撮る */
      soto(); yokokara({x:-.44}); await both(b=>b.hop(POS.hako(b.s, b === a ? 0 : .174), {sec:.48, yaw:b === a ? Math.PI : Math.PI + .30, big:true})); a.play('idle'); m.play('idle'); const S = wait(.42).then(async ()=>{ for (let i = 0; i < 2; i++){ m.face(.34, 0, 0, 10); await wait(.26); m.face(-.62, 0, 0, 20); m.play('hop', {loop:false, fade:.06, speed:1.25}); await wait(.58); } m.face(); m.play('idle'); }); await narasu(a, 2, {ma:.48}); await S; await both(b=>b.hop(POS.ogamu(b.s, X(b)).add(v3(0, 0, .13)), {sec:.54, yaw:Math.PI, big:true})); a.play('idle'); m.play('idle');
      await uchikara({w:.225, x:.055, y:.336, ty:.150, tz:1.30}); await both(b=>ojigi(b)); await wait(.12); await both(b=>ojigi(b)); await wait(.18);
      /* 二拍手は、外側の翼だけを広げて、鏡映しに打つ */
      temae(1.315, {x:-.02, y:.27, d:.58, ty:.12, w:.30}); await both(b=>nirehane(b, b === a ? 0 : 1)); await wait(.05); await both(b=>ojigi(b, {d:.58, down:.60, hold:.62, up:.62})); await henji(c);
      soto(); m.go(v3(.26, 0, Z_SHA + 1.10), {yaw:Math.PI + .3}).then(()=>m.watch(v3(0, .35, Z_SHA + .2))); await hairu(a, .38); await toru(a); await miseru(a, .40); m.face(); await oriru(a, .40);
      await Promise.all([a.hop(v3(-.115, 0, Z_SHA + 1.22), {sec:.34, yaw:0}), m.hop(v3(.115, 0, Z_SHA + 1.22), {sec:.34, yaw:0})]); a.play('idle'); m.play('idle'); camCut({p:v3(-.26, .30, Z_SHA + 2.30), to:v3(0, .125, Z_SHA + 1.22), w:.27, fov:24}, {p:v3(-.18, .28, Z_SHA + 2.20), to:v3(0, .125, Z_SHA + 1.22), w:.27, fov:24}, 2.4); a.face(0, .5, 0, 9); m.face(-.2, -.5, 0, 9); await wait(.45); SND.kami(1); await futari(a, m, .40); a.face(); m.face(); await wait(.15); await both(b=>unazuku(b, 1, .19)); await wait(.15); wait(.42).then(()=>camBack(.95)); },
    async kaeru(c){ const [a, m] = minna(c), o = {stride:.25, pace:.98, yaw:0}; await Promise.all([a.go(v3(-.110, 0, MARK.z), o), m.go(v3(.110, 0, MARK.z), o)]); await wait(.1); },
  },
};
