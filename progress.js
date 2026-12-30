// Progress log. Every game is one small record that only ever grows:
//   {id, t: start time, m: mode, a: "Int111:1+,Gov112:5-", s: score}
// All figures are worked out from these records, so merging two devices is
// just putting their records together. Records live in this browser and, where
// the page runs inside Claude, also in the owner's private storage there.
{
const PRE='xd-s-',RESET='xd-reset';
function createProgress(onChange){
  const log=new Map();let since=0,coll=null,state='local',timer,busy=false;const dirty=new Set();
  const ls={set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
  const valid=r=>r&&typeof r.id==='string'&&typeof r.t==='number'&&typeof r.a==='string';
  try{
    since=JSON.parse(localStorage.getItem(RESET)||'0');
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(PRE)){const r=JSON.parse(localStorage.getItem(k));if(valid(r)&&r.t>since)log.set(r.id,r)}}
  }catch(e){}

  function record(r){log.set(r.id,r);ls.set(PRE+r.id,r);dirty.add(r.id);if(coll&&!timer)timer=setTimeout(flush,4000)}
  async function flush(){
    clearTimeout(timer);timer=null;if(!coll||busy)return;busy=true;
    try{for(const id of[...dirty]){const r=log.get(id);dirty.delete(id);if(r)try{await coll.doc(id).set(r)}catch(e){dirty.add(id);throw e}}if(state==='error'){state='synced';onChange()}}
    catch(e){state='error';onChange();timer=setTimeout(flush,30000)}
    busy=false;if(dirty.size&&!timer)timer=setTimeout(flush,4000);
  }
  function applyReset(t){if(!(t>since))return;since=t;ls.set(RESET,t);for(const[id,r]of log)if(r.t<=t){log.delete(id);dirty.delete(id);ls.del(PRE+id)}}
  async function connect(){
    const c=window.claude;if(!c?.use)return;
    try{
      const[db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;
      const me=await user.id();if(!me)return;
      const col=db.collection('data/users/'+me),snap=await col.get(),far=new Map();
      for(const d of snap.docs){const r=d.data();if(typeof r?.reset==='number')applyReset(r.reset);else if(valid(r))far.set(r.id,r)}
      for(const[id,r]of far)if(r.t>since&&(log.get(id)?.a.length??-1)<r.a.length){log.set(id,{...r});ls.set(PRE+id,r)}
      for(const[id,r]of log)if((far.get(id)?.a.length??-1)<r.a.length)dirty.add(id);
      coll=col;state='synced';onChange();flush();
    }catch(e){state='error';onChange()}
  }
  async function reset(){
    const old=[...log.keys()],t=Date.now();applyReset(t);onChange();
    if(!coll)return;
    try{await coll.doc('reset').set({reset:t});for(const id of old)await coll.doc(id).delete()}catch(e){state='error';onChange()}
  }

  const answers=r=>r.a?r.a.split(',').map(x=>[x.slice(0,-1),x.endsWith('+')]):[];
  const games=()=>[...log.values()].filter(r=>r.a).sort((a,b)=>a.t-b.t);
  // per card: n answers, r right, run of right answers in a row, last result
  function cards(){const m=new Map();for(const g of games())for(const[k,ok]of answers(g)){const c=m.get(k)||{n:0,r:0,run:0,last:false};c.n++;if(ok){c.r++;c.run++}else c.run=0;c.last=ok;m.set(k,c)}return m}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
  return{record,flush,connect,reset,games,answers,cards,get state(){return state}};
}
window.ExamProgress={createProgress};
}
