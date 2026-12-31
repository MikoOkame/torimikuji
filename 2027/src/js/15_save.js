/* =====================================================================
   覚えておくもの：引いたくじ（日・鳥・運勢・結んだか）と、音と水彩の ON/OFF
   ===================================================================== */
const SAVE = (()=>{
  const KEY = 'tori-mikuji-v1'; let d = {log:[], snd:1, mizu:0};
  if (Q.has('reset')) try { localStorage.removeItem(KEY); } catch (e) {}
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.log)) d = {log:o.log.filter(r=>r && BIRDS[r.b] && UN[r.un] && /^\d{4}-\d\d-\d\d$/.test(r.day)), snd:o.snd === 0 ? 0 : 1, mizu:o.mizu ? 1 : 0}; } catch (e) {}
  const put = ()=>{ try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };   // 使えない所（一部のアプリの中など）では、開いている間だけ覚える
  return {
    get log(){ return d.log; }, get snd(){ return d.snd; }, set snd(v){ d.snd = v; put(); }, get mizu(){ return d.mizu; }, set mizu(v){ d.mizu = v; put(); },
    of:id=>d.log.find(r=>r.b === id && r.day === today()),                                  // きょう、その鳥が引いた分
    add:(id, un)=>{ const r = {day:today(), b:id, un, tied:0}; d.log.push(r); put(); return r; },
    tie:r=>{ r.tied = 1; put(); },
  };
})();
