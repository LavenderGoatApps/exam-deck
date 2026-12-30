// Original generative jazz combo, played live with Web Audio (no audio files).
// 32-bar AABA tune: the first chorus states the melody, then vibes and muted
// trumpet take turns improvising, so it never repeats exactly.
{
const BPM=118,BEAT=60/BPM,BAR=4*BEAT,SWING=.64;
const hz=m=>440*2**((m-69)/12),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];

// root: bass note (MIDI) · tones: chord tones · scale: solo scale · v: piano voicing
const C={
  Dm9:{root:38,tones:[2,5,9,0],scale:[2,4,5,7,9,11,0],v:[53,57,60,64]},
  G13:{root:43,tones:[7,11,2,5],scale:[7,9,11,0,2,4,5],v:[53,57,59,64]},
  Cmaj9:{root:36,tones:[0,4,7,11],scale:[0,2,4,7,9,11],v:[52,55,59,62]},
  A7:{root:45,tones:[9,1,4,7],scale:[9,10,1,2,4,5,7],v:[55,58,61,65]},
  Em9:{root:40,tones:[4,7,11,2],scale:[4,6,7,9,11,1,2],v:[55,59,62,66]},
  Fmaj9:{root:41,tones:[5,9,0,4],scale:[5,7,9,11,0,2,4],v:[52,57,60,67]},
  Bb13:{root:46,tones:[10,2,5,8],scale:[10,0,2,4,5,7,8],v:[56,60,62,67]},
  Ebmaj9:{root:39,tones:[3,7,10,2],scale:[3,5,7,9,10,0,2],v:[55,58,62,65]},
  Abmaj9:{root:44,tones:[8,0,3,7],scale:[8,10,0,2,3,5,7],v:[55,58,60,63]},
};
const A=['Dm9','G13','Cmaj9','A7','Dm9','G13','Em9','A7'],B=['Fmaj9','Bb13','Em9','A7','Ebmaj9','Abmaj9','Dm9','G13'];
const FORM=[...A,...A,...B,...A];

// Melody, one list per bar: [eighth, MIDI note, length in eighths]
const HA=[[[1,69,1],[2,72,1],[3,76,2],[5,74,3]],[[1,71,1],[2,74,1],[3,76,4]],[[0,74,2],[2,71,1],[3,67,4]],[[3,67,1],[4,70,1],[5,73,2],[7,76,1]],
  [[0,77,3],[4,76,1],[5,72,3]],[[1,69,1],[2,71,1],[3,74,2],[5,77,1],[6,76,2]],[[0,74,3],[3,71,2],[5,67,3]],[[2,73,1],[3,70,1],[4,67,1],[5,65,3]]];
const HB=[[[0,72,3],[3,76,1],[4,79,4]],[[1,80,2],[3,77,1],[4,74,2],[6,72,2]],[[0,71,3],[3,74,1],[4,78,4]],[[2,76,1],[3,73,2],[5,70,1],[6,67,2]],
  [[0,70,3],[3,74,1],[4,77,4]],[[1,75,2],[3,72,1],[4,70,2],[6,67,2]],[[0,69,1],[1,72,1],[2,76,1],[3,77,2],[5,74,3]],[[1,71,2],[3,68,1],[4,67,4]]];
const HEAD=[...HA,...HA,...HB,...HA];

function makeBand(ctx){
  const out=ctx.createGain(),comp=ctx.createDynamicsCompressor(),wet=ctx.createGain(),rev=ctx.createConvolver();
  comp.threshold.value=-16;comp.ratio.value=3;out.gain.value=0;
  out.connect(comp);comp.connect(ctx.destination);
  // small-room reverb
  const n=Math.floor(ctx.sampleRate*1.6),ir=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3.5}
  rev.buffer=ir;wet.gain.value=.22;wet.connect(rev);rev.connect(out);
  const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=noise.getChannelData(0);
  for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;

  const bus=(pan,send)=>{const g=ctx.createGain(),p=ctx.createStereoPanner(),s=ctx.createGain();p.pan.value=pan;s.gain.value=send;g.connect(p);p.connect(out);p.connect(s);s.connect(wet);return g};
  const bBass=bus(0,.15),bKeys=bus(-.3,.8),bLead=bus(.2,1),bDrum=bus(.12,.35);

  // decaying sine or triangle partial
  function tone(to,type,f,t,a,peak,dur){
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+dur);
    o.connect(g);g.connect(to);o.start(t);o.stop(t+dur+.02);
  }
  function hiss(t,freq,q,type,peak,a,dur){
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+dur);
    s.connect(f);f.connect(g);g.connect(bDrum);s.start(t,Math.random()*.9);s.stop(t+dur+.02);
  }
  const bass=(m,t,v)=>{const f=hz(m);tone(bBass,'sine',f,t,.012,.42*v,BEAT*1.05);tone(bBass,'triangle',f*2,t,.006,.13*v,BEAT*.7);tone(bBass,'sine',f*3,t,.004,.06*v,.16)};
  const keys=(m,t,d,v)=>{const f=hz(m);tone(bKeys,'sine',f,t,.008,.085*v,d);tone(bKeys,'sine',f*2.003,t,.006,.022*v,d*.6);tone(bKeys,'sine',f*7,t,.002,.008*v,.12)};
  const vibes=(m,t,d,v)=>{const f=hz(m);tone(bLead,'sine',f,t,.004,.17*v,d+.9);tone(bLead,'sine',f*4,t,.002,.035*v,.35)};
  function trumpet(m,t,d,v){
    const o=ctx.createOscillator(),l=ctx.createOscillator(),lg=ctx.createGain(),f=ctx.createBiquadFilter(),g=ctx.createGain(),h=hz(m);
    o.type='sawtooth';o.frequency.setValueAtTime(h*.975,t);o.frequency.exponentialRampToValueAtTime(h,t+.06);
    l.frequency.value=5.3;lg.gain.setValueAtTime(0,t+.12);lg.gain.linearRampToValueAtTime(h*.008,t+.4);l.connect(lg);lg.connect(o.frequency);
    f.type='bandpass';f.frequency.value=1500;f.Q.value=1.1;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.15*v,t+.035);g.gain.setValueAtTime(.13*v,t+Math.max(.04,d-.05));g.gain.linearRampToValueAtTime(0,t+d+.05);
    o.connect(f);f.connect(g);g.connect(bLead);for(const x of[o,l]){x.start(t);x.stop(t+d+.08)}
  }
  const ride=(t,v)=>{hiss(t,8200,.7,'highpass',.055*v,.002,.32);tone(bDrum,'sine',5230,t,.001,.006*v,.18)};
  const hat=t=>hiss(t,7000,1,'highpass',.05,.002,.05);
  const brush=(t,v)=>hiss(t,2600,.6,'bandpass',.075*v,.05,.26);

  const at=(t,e)=>t+(Math.floor(e/2)+(e%2?SWING:0))*BEAT;
  let last=74,prevBass=38;

  function walk(c,next,t){
    // root, two chord or scale steps, then a half-step approach to the next root
    const near=pc=>{let m=pc+36;while(m-prevBass>6&&m>38)m-=12;while(prevBass-m>6&&m<46)m+=12;return m};
    const line=[c.root];prevBass=c.root;
    for(let i=0;i<2;i++){let m,k=0;do{m=near(pick(c.tones))}while(m===prevBass&&k++<8);line.push(m);prevBass=m}
    line.push(next.root+(prevBass>next.root?1:-1));
    line.forEach((m,i)=>bass(m,t+i*BEAT+rnd(0,.008),i%2?.95:.85));
    if(Math.random()<.15)bass(line[3],at(t,5),.4);
  }
  function solo(c,t,play){
    let e=pick([0,1,1,2]);const end=pick([5,6,7,8]);
    while(e<end){
      const strong=e%4===0,set=strong?c.tones:c.scale,o=[];
      for(let m=64;m<=82;m++)if(set.includes(m%12)&&m!==last&&Math.abs(m-last)<=(Math.random()<.15?9:4))o.push(m);
      const m=o.length?pick(o):last;last=m+(m>79?-2:m<66?2:0);
      const len=pick([1,1,1,2,2,3]);if(Math.random()<.88)play(m,at(t,e)+rnd(0,.012),at(t,e+len)-at(t,e),e%2?.95:.8);
      e+=len;
    }
  }
  function bar(i,t){
    const k=i%32,chorus=Math.floor(i/32)%4,c=C[FORM[k]],next=C[FORM[(k+1)%32]];
    walk(c,next,t);
    for(const[e,v]of[[0,.8],[2,1],[3,.55],[4,.8],[6,1],[7,.55]])ride(at(t,e),v*rnd(.85,1.1));
    hat(t+BEAT);hat(t+3*BEAT);for(let b=0;b<4;b++)brush(t+b*BEAT,b%2?1:.55);
    if(k%8===7)for(const e of[5,6,7])brush(at(t,e),1.2);
    for(const e of pick([[0,3],[1,4],[3],[0,5],[3,7]]))c.v.forEach((m,j)=>keys(m,at(t,e)+j*.006,e===3||e===4?1.1:.6,rnd(.8,1.05)));
    // chorus 0 melody on vibes · 1 vibes solo · 2 trumpet solo · 3 melody on trumpet
    const lead=chorus<2?vibes:trumpet;
    if(chorus===0||chorus===3)for(const[e,m,l]of HEAD[k])lead(m,at(t,e)+rnd(0,.01),at(t,e+l)-at(t,e)-.02,.95);
    else if(k%4!==3||Math.random()<.5)solo(c,t,lead);
  }
  return{out,bar};
}

function createJazz(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  let ctx,band,timer,i=0,t=0,on=false,vol=.5;
  const pump=()=>{if(ctx.state!=='running')return;if(t<ctx.currentTime)t=ctx.currentTime+.06;while(t<ctx.currentTime+BAR*.75){band.bar(i++,t);t+=BAR}};
  const fade=(v,s)=>{const g=band.out.gain,n=ctx.currentTime;g.cancelScheduledValues(n);g.setTargetAtTime(v,n,s)};
  let off;
  document.addEventListener('visibilitychange',()=>{if(!ctx||!on)return;document.hidden?ctx.suspend():ctx.resume().catch(()=>{})});
  return{
    get on(){return on},
    async start(){clearTimeout(off);if(!ctx){ctx=new AC();band=makeBand(ctx)}await ctx.resume();on=true;fade(vol,.15);clearInterval(timer);timer=setInterval(pump,120);pump()},
    stop(){if(!on)return;on=false;fade(0,.08);clearInterval(timer);off=setTimeout(()=>ctx.suspend(),500)},
    volume(v){vol=v;if(on)fade(v,.05)},
  };
}
window.ExamJazz={createJazz,makeBand,BAR};
}
