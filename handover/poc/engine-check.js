const E = require('./engine.js');
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd = mulberry(12345);
for (const lvl of Object.keys(E.LEVELS)) {
  const want = (lvl==='expert'||lvl==='master')?150:200; let got=0, tries=0, bad=0, clueSum=0, minC=99,maxC=0; const tiers={}, techs={};
  const t0=Date.now(); let worstTries=0, cur=0;
  while (got<want && tries<400000) {
    tries++; cur++;
    const p = E.attempt(lvl, rnd);
    if (!p) continue;
    got++; worstTries=Math.max(worstTries,cur); cur=0;
    clueSum+=p.clues; minC=Math.min(minC,p.clues); maxC=Math.max(maxC,p.clues);
    tiers[p.tier]=(tiers[p.tier]||0)+1;
    for (const k in p.counts) techs[k]=(techs[k]||0)+1;
    // checks: unique, solution matches, floor really required
    if (E.countSolutions(p.puzzle)!==1) bad++;
    const full=E.solve(p.puzzle,E.MAX_TIER,true);
    if (!full.solved || full.grid.join('')!==p.solution.join('')) bad++;
    if (full.tier!==p.tier) bad++;
    const L=E.LEVELS[lvl];
    if (L.floor>1 && E.solve(p.puzzle,L.floor-1).solved) bad++;
    if (!E.hint(p.puzzle)) bad++;
  }
  const ms=Date.now()-t0;
  console.log(lvl, {got, tries, perPuzzle:(tries/got).toFixed(1), worstTries, msPerPuzzle:(ms/got).toFixed(1), bad, avgClues:(clueSum/got).toFixed(1), minC, maxC, tiers, techs});
}
// play every puzzle to the end using only hints
let hintBad=0, n=0;
for (const lvl of Object.keys(E.LEVELS)) for (let i=0;i<25;){ const p=E.attempt(lvl,rnd); if(!p) continue; i++; n++;
  const g=p.puzzle.slice(); let guard=0;
  while(g.includes(0) && guard++<40){ const h=E.hint(g); if(!h||!h[h.length-1].place){hintBad++;break;} const {cell,digit}=h[h.length-1].place; if(p.solution[cell]!==digit){hintBad++;break;} g[cell]=digit; }
  if(g.includes(0)) hintBad++;
}
console.log('hint playthroughs', n, 'bad', hintBad);
const p=E.attempt('expert',rnd)||E.attempt('hard',rnd)||E.attempt('easy',rnd);
let m;while(!(m=E.attempt('master',rnd)));console.log(E.solve(m.puzzle,6,true).steps.filter(s=>s.tier>2).map(s=>s.name+' | '+s.text).join('\n'));
