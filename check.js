const {SONGS,UNITS,loadPiece}=require('./data.js');let bad=0;
for(const p of [...SONGS,...UNITS.flatMap(u=>u.ls)]){for(const one of [false,true]){const q=loadPiece(p,one);
 for(const h of ['R','L'])q[h]&&q[h].bars.forEach((b,i)=>{const w=i==0&&q.pick?q.pick:q.beats;if(Math.abs(b-w)>1e-6){bad++;console.log(p.id,h,i,b,w)}});
 if(q.R&&q.L&&q.R.len!==q.L.len){bad++;console.log(p.id,'len',q.R.len,q.L.len)}}}
console.log(SONGS.length,'obras',UNITS.flatMap(u=>u.ls).length,'lecciones; errores',bad)
