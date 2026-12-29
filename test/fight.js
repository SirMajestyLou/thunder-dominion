const G=D.G; D.UI.act.mode.call(D.UI,'quick'); D.UI.sel='tempestrox';
await D.Game.start({mode:'quick',player:'tempestrox',enemy:'cindermaul',map:'city',time:'day',wx:'clear',diff:1});
await wait(()=>G.state==='play');
D.Game.ais.push(new D.AI(G.player,1));
const t0=performance.now(); let n=0; const used={};
const orig=D.Mon.prototype.start; D.Mon.prototype.start=function(k){const r=orig.call(this,k); if(r){const key=this.id+'.'+k; used[key]=(used[key]||0)+1;} return r;};
// AI drives the player through inp; Input.apply would overwrite, so lock via match.locked=false and neutralise Input.apply
D.Input.apply=()=>{};
while(G.state==='play' && n<60*60*5){ D.step(1/30,1); n++; if(n===600){ D.frame(performance.now()); window.__shot=1; } }
return {state:G.state, simSec:n/30, wall:(performance.now()-t0)|0, win:G.match&&G.match.win, how:G.match&&G.match.how, hp:G.mons.map(m=>[m.id,m.hp|0]), used, st:G.match&&G.match.st};
