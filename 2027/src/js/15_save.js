/* =====================================================================
   覚えておくもの：引いたくじ（日・鳥・運勢・結んだか）、五羽そろったお祝い（日・演目・見たか・これまでに見た演目）、音の ON/OFF
   ===================================================================== */
const SAVE = (()=>{
  const KEY = 'tori-mikuji-' + DATA.nen; let d = {log:[], snd:1, mita:[]}, mae = null;           // mae：最後に読み書きした中身
  /* お祝い：iwai はその日の分 {day, k, mi}、mita は見た演目（新しい物が後ろ）。四つとも見たら、最後の一つだけを残して一巡りやり直す */
  const hitomawari = l=>ENMOKU.every(k=>l.includes(k)) ? l.slice(-1) : l, iwai = o=>{ const w = o.iwai; if (w && ENMOKU.includes(w.k) && /^\d{4}-\d\d-\d\d$/.test(w.day)) d.iwai = {day:w.day, k:w.k, mi:w.mi ? 1 : 0}; d.mita = hitomawari((Array.isArray(o.mita) ? o.mita : []).filter(k=>ENMOKU.includes(k))); };
  if (Q.has('reset')) try { localStorage.removeItem(KEY); } catch (e) {}
  try { const o = JSON.parse(mae = localStorage.getItem(KEY)); if (o && Array.isArray(o.log)) d = {log:o.log.filter(r=>r && BIRDS[r.b] && UN[r.un] && /^\d{4}-\d\d-\d\d$/.test(r.day)), snd:o.snd === 0 ? 0 : 1, mita:[]}, iwai(o); } catch (e) {}
  const put = ()=>{ try { const s = JSON.stringify(d); localStorage.setItem(KEY, s); mae = s; } catch (e) {} };   // 使えない所（一部のアプリの中など）では、開いている間だけ覚える
  return {
    get hoka(){ try { const s = localStorage.getItem(KEY); return s !== null && s !== mae; } catch (e) { return false; } },      // 別のタブが書きかえたか
    get log(){ return d.log; }, get snd(){ return d.snd; }, set snd(v){ d.snd = v; put(); },
    of:id=>d.log.find(r=>r.b === id && r.day === today()),                                  // きょう、その鳥が引いた分
    add:(id, un)=>{ const r = {day:today(), b:id, un, tied:0}; d.log.push(r); put(); return r; },
    tie:r=>{ r.tied = 1; put(); },
    /* 五羽とも引いて結んだか／きょうの演目（無ければ、ここで決める）／見終わった */
    get sorotta(){ return IDS.every(id=>(this.of(id) || {}).tied); },
    get iwai(){ const w = d.iwai; if (!w || w.day !== today() || (KIME && w.k !== KIME)){ d.iwai = {day:today(), k:erabuEnmoku(d.mita), mi:0}; put(); } return d.iwai; },
    mita(w){ w.mi = 1; d.mita = hitomawari([...d.mita.filter(k=>k !== w.k), w.k]); put(); },
  };
})();
