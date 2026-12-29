const G=D.G, R=D.ROSTER; D.setup('base','day','clear'); D.Input.apply=()=>{};
const tot={}, oP=D.Proj.spawn; D.Proj.spawn=function(o){const p=oP.call(this,o); p.k=o.src&&o.src.ak; return p;}; const dmg={}, used={}, wins={}, games={}, dur=[], errs=[]; let stuck=[];
const oS=D.Mon.prototype.start; D.Mon.prototype.start=function(k){const r=oS.call(this,k); if(r){const key=this.id+'.'+k; used[key]=(used[key]||0)+1;} return r;};
const oT=D.Mon.prototype.takeHit; D.Mon.prototype.takeHit=function(h){const b=this.hp; const r=oT.call(this,h); const s=h.src&&h.src.def?h.src:null; if(s&&b>this.hp){const key=s.id+'.'+(h.proj&&h.proj.k||s.ak||'other'); tot[s.id]=(tot[s.id]||0)+(b-this.hp); dmg[key]=(dmg[key]||0)+(b-this.hp);} return r;};
const pairs=[]; for(let i=0;i<R.length;i++) for(let j=i+1;j<R.length;j++) pairs.push([R[i],R[j]]);
const sel = pairs; const res=[];
for(const [a,b] of sel){
  for(const m of G.mons) m.dispose(); G.mons.length=0; D.Proj.clear(); D.FX.clear(); D.Sched.clear(); D.Game.ais.length=0;
  const A=D.spawn(a,-180,40,1.57,0), B=D.spawn(b,180,-40,-1.57,1); G.player=A; D.Game.ais.push(new D.AI(A,1), new D.AI(B,1));
  let n=0, bad=null;
  try { while(!A.dead&&!B.dead&&n<30*420){ D.step(1/30,1); n++; if(!(A.hp===A.hp)||!(B.hp===B.hp)||!(A.pos.x===A.pos.x)||!(B.pos.x===B.pos.x)){bad='NaN';break;} } } catch(e){ bad=e.message+' '+(e.stack||'').split('\n').slice(1,3).join('|'); }
  if(bad) errs.push([a,b,bad]);
  const w = A.dead? b : B.dead? a : (A.hp/A.hpMax>B.hp/B.hpMax? a:b); if(!A.dead&&!B.dead) stuck.push([a,b,(A.hp/A.hpMax).toFixed(2),(B.hp/B.hpMax).toFixed(2)]);
  wins[w]=(wins[w]||0)+1; games[a]=(games[a]||0)+1; games[b]=(games[b]||0)+1; dur.push(n/30); res.push([a,b,w,(n/30)|0]);
}
dur.sort((x,y)=>x-y);
const wr={}; for(const id of R) if(games[id]) wr[id]=((wins[id]||0)/games[id]).toFixed(2);
const zero=[]; for(const id of R) for(const k of ['light','heavy','close','ranged','special','ult']){ const key=id+'.'+k; if(!used[key]) zero.push(key+' unused'); else if(!dmg[key]) zero.push(key+' used '+used[key]+' dmg 0'); }
const per={}; for(const k in dmg){ per[k]=Math.round(dmg[k]/(used[k]||1)); }
const tt={}; let T=0; for(const d of dur) T+=d; for(const id of R) tt[id]=Math.round((tot[id]||0)/games[id]); return {dealtPerGame:tt, n:sel.length, med:dur[dur.length>>1]|0, p10:dur[(dur.length*.1)|0]|0, p90:dur[(dur.length*.9)|0]|0, wr, timeouts:stuck, errs, zero, per};
