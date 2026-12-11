
"use strict";
// The scene encodes effects in RGB. The article shows the same paths in visible colors.
function randomSource(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
const rng=randomSource(4017),W=1344,H=756;
const drops=Array.from({length:2550},()=>{
 const z=rng()**1.7;
 return [rng()*1490,rng(),.33+z*.69+rng()*.1,3+z*19+rng()*5,z,rng()];
});
function bank(y){
 const d=y-421;
 return [Math.max(0,678-d*2.55),Math.min(W,747+d*(d<115?.4:1.65))];
}
const rings=Array.from({length:420},(_,i)=>{
 const d=rng(),y=443+306*d,[lo,hi]=bank(y);
 const x=i%4===0?545+rng()*242:lo+rng()*(hi-lo);
 return [x,i%4===0?607+rng()*76:y,rng(),.39+rng()*.64,.6+rng()*.78];
});
const extra=[],eaves=[[135,130],[381,181],[453,207],[519,278],[620,311],[751,327],[903,241],[963,214],[1190,95],[1250,94],[234,131]];
const effects=document.createElement('canvas');
effects.width=W;effects.height=H;
const ctx=effects.getContext('2d',{alpha:false});
const frac=n=>n-Math.floor(n);
function isRoad(x,y){
 const [lo,hi]=bank(y);
 return y>445&&x>lo&&x<hi;
}
function ripple(x,y,k,f,power,diagram){
 const z=(y-415)/335;
 const r=(1+Math.sqrt(k)*f*(4+z*19)),h=r*(.11+.14*z);
 ctx.lineWidth=.46+z*.69;
 ctx.globalAlpha=power*(1-k)**1.45;
 ctx.strokeStyle=diagram?'#9cf6ff':'#00ef00';
 ctx.beginPath();ctx.ellipse(x,y,r,h,0,.12,6.11);ctx.stroke();
 ctx.strokeStyle=diagram?'#4cc9ef':'#0000ff';
 ctx.beginPath();ctx.ellipse(x,y+.8,r*.91,h*.86,0,.25,5.43);ctx.stroke();
 if(k<.17){
  ctx.globalAlpha=power*(1-k/.17);ctx.fillStyle=diagram?'#e2ffff':'#ff0000';
  ctx.fillRect(x-1,y-z*3.4,1+z,1+z*3.4);
 }
}
function weather(t,rain,diagram){
 const air=diagram?.air??true,drips=diagram?.drips??true,water=diagram?.water??true;
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle='black';ctx.fillRect(0,0,W,H);
 ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.strokeStyle=diagram?'#d1e5ff':'#f00';
 const wind=.105+.051*Math.sin(t*.93)+.019*Math.sin(t*2.7);
 for(let i=0;air&&i<Math.floor(rain*drops.length);i++){
  const [u,v,s,len,z,r]=drops[i],speed=s*(.72+.38*rain);
  const h=484+z*310,phase=frac(v+t*speed*943/h);
  const y=phase*h-24,x=((u+1490-45*t*s-phase*h*(wind-.052)+8*Math.sin(2*t+v*44)*s)%1490+1490)%1490-72;
  const l=len*(.73+rain*.47);
  ctx.globalAlpha=(.061+.20*r)*(.72+.28*z)*(.73+rain*.35);
  ctx.lineWidth=.48+z*.72;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-l*(wind+r*.04),y+l);ctx.stroke();
 }
 if(diagram)ctx.strokeStyle="#ffc36b";
 for(let i=0;drips&&i<eaves.length&&rain>.014;i++){
  const [x,y]=eaves[i],rate=.21+.49*rain+i*.022;
  const k=frac(t*rate+i*.67)/rate;
  if(k>.7)continue;
  const h=k*k*1140,dx=k*18;
  ctx.globalAlpha=.18+rain*.27;ctx.lineWidth=1.25;
  ctx.beginPath();ctx.moveTo(x-dx,y+h);ctx.lineTo(x-dx-.7,y+h+2+18*k);ctx.stroke();
 }
 for(let i=0;water&&i<rings.length*rain;i++){
  const [x,y,b,d,f]=rings[i],k=frac(t/(1.68*d)+b);
  if(k<.57)ripple(x,y,k/.57,f,.31+.44*rain,diagram);
 }
 for(let i=extra.length-1;i>=0;i--){
  const [x,y,time]=extra[i],age=(t-time)/1.22;
  if(age>=1.27){extra.splice(i,1);continue}
  for(const delay of [0,.15,.27])if(age>=delay&&age<1+delay)ripple(x,y,age-delay,3.25,1-delay,diagram);
 }
 ctx.globalAlpha=1;
}
