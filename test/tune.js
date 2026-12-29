const G=D.G, R=D.ROSTER; D.setup('base','day','clear'); D.Input.apply=()=>{};
for(const id of R) if(!D.BAL[id]) D.BAL[id]=[1,1];
const pairs=[]; for(let i=0;i<R.length;i++) for(let j=i+1;j<R.length;j++) pairs.push([R[i],R[j]]);
function round(){ const wins={}, dur=[]; let k=0;
  for(const [a0,b0] of pairs){ const flip=(k++)%2, a=flip?b0:a0, b=flip?a0:b0;
    for(const m of G.mons) m.dispose(); G.mons.length=0; D.Proj.clear(); D.FX.clear(); D.Sched.clear(); D.Game.ais.length=0;
    const A=D.spawn(a,-180,40,1.57,0), B=D.spawn(b,180,-40,-1.57,1); G.player=A; D.Game.ais.push(new D.AI(A,1), new D.AI(B,1)); let n=0;
    while(!A.dead&&!B.dead&&n<30*400){ D.step(1/30,1); n++; }
    if(!A.dead&&!B.dead) to.push([a,b,(A.hp/A.hpMax).toFixed(2),(B.hp/B.hpMax).toFixed(2)]); const w = A.dead? b : B.dead? a : (A.hp/A.hpMax>B.hp/B.hpMax? a:b); wins[w]=(wins[w]||0)+1; dur.push(n/30); }
  dur.sort((x,y)=>x-y); return {wins, med:dur[dur.length>>1]|0, p10:dur[(dur.length*.1)|0]|0, p90:dur[(dur.length*.9)|0]|0, max:dur[dur.length-1]|0}; }
const to=[]; const hist=[]; const IT=4;
for(let it=0;it<IT;it++){ const r=round(); const wr={}; for(const id of R){ wr[id]=(r.wins[id]||0)/17; if(!window.__noTune){ const e=.5-wr[id]; D.BAL[id][0]=Math.min(1.7,Math.max(.6,D.BAL[id][0]*(1+.26*e))); D.BAL[id][1]=Math.min(1.5,Math.max(.7,D.BAL[id][1]*(1+.15*e))); } }
  hist.push({med:r.med,p10:r.p10,p90:r.p90,max:r.max, wr:Object.fromEntries(R.map(id=>[id,+wr[id].toFixed(2)]))}); }
return {to, hist, BAL:Object.fromEntries(R.map(id=>[id,D.BAL[id].map(v=>+v.toFixed(3))]))};
