"use strict";
const photoURL="./alley.jpg";
function rumbleTime(t){
 const k=frac((t-7.4)/27)*27;
 return Math.exp(-k*5)*.48+Math.exp(-Math.abs(k-.37)*16)*.8;
}

function ambience(sr,n,channel){
 const rand=randomSource(63992+channel*5711),storm=randomSource(8310);
 const track=new Float32Array(n),thunder=new Float32Array(n);
 let bass=0,low=0,mid=0,high=0,r1=0,r2=0,r3=0;
 for(let i=0;i<n;i++){
  const t=i/sr,w=2*rand()-1;
  bass+=.009*(w-bass);low+=.068*(w-low);mid+=.29*(w-mid);high+=.68*(w-high);
  track[i]=(.14*(high-mid)+.235*mid+.31*low+.38*bass)*(.89+.052*Math.sin(t*1.7)+.046*Math.sin(t*3.03+channel)+.053*Math.cos(t*4.4));
  const u=storm()*2-1;
  r1+=.023*(u-r1);r2+=.013*(r1-r2);r3+=.0045*(r2-r3);
  const k=t-8.16;
  if(k>0)thunder[i]=(r2-r3)*3.6*(1-Math.exp(-12*k))*Math.exp(-.57*k)*(.78+.22*Math.cos(k*4.8)+.12*Math.sin(k*11));
 }
 for(let j=0;j<n/sr*245;j++){
  const start=Math.floor(rand()*n),duration=.006+.061*rand()**3;
  const a=(.02+rand()**3*.18)*(j%133===0?2.3:1),f=.075+rand()*.52;
  let q=0,r=0;
  for(let i=0;i<duration*sr;i++){
   const k=i/(duration*sr);q+=f*(rand()*2-1-q);r+=f*.4*(q-r);
   track[(start+i)%n]+=a*(q-r)*(1-k)**3*Math.min(1,k*31);
  }
 }
 return [track,thunder];
}
let audio=null,mix=null,stormMix=null,audible=false,startedAt=0;
function volume(){
 if(!audio)return;
 mix.gain.setTargetAtTime(audible?Math.pow(amount,.57)*.88:0,audio.currentTime,.14);
 stormMix.gain.setTargetAtTime(audible?Math.max(0,amount-.48)*1.9:0,audio.currentTime,.14);
}
function listen(){
 if(!audio){
  audio=new (window.AudioContext||window.webkitAudioContext)();
  const sr=24000,n=27*sr,channels=[ambience(sr,n,0),ambience(sr,n,1)];
  mix=audio.createGain();stormMix=audio.createGain();startedAt=audio.currentTime;
  [mix,stormMix].forEach((gain,i)=>{
   const buffer=audio.createBuffer(2,n,sr);
   for(let ch=0;ch<2;ch++)buffer.copyToChannel(channels[ch][i],ch);
   const source=audio.createBufferSource();source.buffer=buffer;source.loop=true;
   source.connect(gain);gain.gain.value=0;gain.connect(audio.destination);source.start(startedAt);
  });
 }
 audio.resume();audible=!audible;volume();$('#sound').setAttribute('aria-pressed',String(audible));
}

const $=s=>document.querySelector(s),world=$('#world'),canvas=$('#scene'),photo=new Image();
const veil=$('#veil'),haze=veil.getContext('2d');
let gpu=null,layer=0;
let program,uniforms={},sx=W,sy=H,scale=1,amount=.55,beam=false,clean=false,time=0,last=0,ready=false,exporting=false;
const lit=[1,1,1,1],target=[1,1,1,1],point=[688,524],spot=[688,524],look=[0,0];
let beamStrength=0,hintTimer;
function hint(s){
 $('#hint').textContent=s;$('#hint').classList.remove('fade');
 clearTimeout(hintTimer);hintTimer=setTimeout(()=>$('#hint').classList.add('fade'),4500);
}
async function init(){
 const sources=["./light0.png","./light1.png","./light2.png","./light3.png","./depth.jpg","./normal.jpg"];
 const images=await Promise.all(sources.map(async url=>{const im=new Image();im.src=url;await im.decode();return im}));
 gpu=await FZgpu(canvas,[photo,...images],effects);
 ready=true;layout();hint($('#hint').textContent);requestAnimationFrame(frame);
}
function draw(t,flash){
 weather(t,amount);
 if(veil.width>1&&!exporting){
  haze.clearRect(0,0,veil.width,veil.height);haze.strokeStyle='#bccfe3';haze.lineWidth=.85;
  for(let j=0;j<amount*440;j++){
   const [u,v,s,len,z,r]=drops[j],y=frac(v+t*s*.68)*veil.height,x=frac(u/1490-t*.048*s)*veil.width;
   haze.globalAlpha=.16+r*.48;haze.beginPath();haze.moveTo(x,y);haze.lineTo(x-len*.12,y+len);haze.stroke();
  }
 }
 gpu.render(t,sx,sy,look,spot,lit,amount,beamStrength,flash,layer);
}
function frame(ms){
 if(exporting)return;
 requestAnimationFrame(frame);
 const dt=Math.min(.06,(ms-last)/1000);
 if(dt<.015)return;
 last=ms;time+=dt;
 const ease=1-Math.exp(-dt*10);
 for(let i=0;i<4;i++)lit[i]+=(target[i]-lit[i])*ease;
 for(let i=0;i<2;i++){
  spot[i]+=(point[i]-spot[i])*ease;
  look[i]+=((point[i]/(i?H:W)*2-1)-look[i])*ease*.46;
 }
 beamStrength+=(Number(beam)-beamStrength)*ease;
 const clock=audio?audio.currentTime-startedAt:time;
 draw(time,Math.max(0,amount-.52)*1.85*rumbleTime(clock));
}
const lamps=[[308,244,108,80,'左侧近处'],[984,269,78,60,'右侧近处'],[583,334,43,39,'左侧远处'],[740,353,30,32,'右侧远处']].map(([x,y,w,h,name],i)=>{
 const b=document.createElement('button');b.className='lamp';b.setAttribute('aria-label',name+'的灯笼');
 b.addEventListener('click',()=>{target[i]=1-target[i];sync();});world.append(b);return {x,y,w,h,b};
});
function sync(){
 lamps.forEach(({b},i)=>b.setAttribute('aria-pressed',String(!!target[i])));
 const label=target.some(Boolean)?'关灯':'开灯';
 $('#lights span').textContent=label;$('#lights').setAttribute('aria-label','全部'+label);$('#lights').title='全部'+label+' (L)';
}
function layout(){
 if(exporting)return;
 const w=Math.min(innerWidth,innerHeight*2.36),h=Math.min(innerHeight,w/1.18);
 world.style.width=w+'px';world.style.height=h+'px';
 veil.width=h<innerHeight-1?Math.min(1024,innerWidth*2):1;veil.height=Math.round(veil.width*innerHeight/innerWidth);
 scale=Math.max(w/W,h/H);sx=w/scale;sy=h/scale;
 const d=Math.min(devicePixelRatio||1,Math.sqrt(1880000/(w*h)),1.55/scale);
 if(gpu)gpu.resize(Math.round(w*d),Math.round(h*d));
 for(const l of lamps){
  const x=(l.x-W/2)/.991*scale+w/2,y=(l.y-H/2)/.991*scale+h/2;
  Object.assign(l.b.style,{left:x+'px',top:y+'px',width:l.w*scale+'px',height:l.h*scale+'px'});
 }
}
function aim(e){
 const r=world.getBoundingClientRect();
 point[0]=(e.clientX-r.left-r.width*.5)/scale+W*.5;
 point[1]=(e.clientY-r.top-r.height*.5)/scale+H*.5;
}
function hide(){
 if(!$('#layers').hidden)toggleLayers();clean=!clean;document.body.classList.toggle('clean',clean);
 $('#utilities').inert=$('#dock').inert=clean;
 if(clean){$('#restore').focus({preventScroll:true});$('#restore').blur()}
 else hint('点灯笼开关灯，轻点积水泛起涟漪');
}
world.addEventListener('pointermove',aim);
world.addEventListener('pointerdown',e=>{
 aim(e);if(e.target!==canvas)return;
 const [x,y]=point;
 if(isRoad(x,y))extra.push([x,y,time]);
});
canvas.addEventListener('click',()=>{if(clean)hide()});
$('#hide').onclick=$('#restore').onclick=hide;
$('#lights').onclick=()=>{target.fill(target.some(Boolean)?0:1);sync()};
$('#beam').onclick=()=>{
 beam=!beam;$('#beam').setAttribute('aria-pressed',String(beam));
 if(beam)hint('在巷子里移动，看看灯光照到哪里');
};
$('#sound').onclick=listen;
$('#rain').oninput=e=>{
 amount=Number(e.target.value)/100;e.target.style.setProperty('--level',e.target.value+'%');
 $('#rainWord').textContent=amount===0?'停雨':amount<.33?'小雨':amount<.7?'中雨':amount<.92?'大雨':'暴雨';
 volume();
};
if(!document.fullscreenEnabled)$('#full').style.display='none';
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{hint('当前浏览器无法全屏，可点左侧按钮隐藏界面')}
};
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(e.key==='Escape'&&!$('#layers').hidden)toggleLayers();const id=({d:'layersToggle',m:'sound',l:'lights',t:'beam',f:'full',h:clean?'restore':'hide'})[e.key.toLowerCase()];
 if(id)$('#'+id).click();if(e.key==='Escape'&&clean)hide();
});
window.addEventListener('resize',layout);
document.addEventListener('visibilitychange',()=>{if(audio){if(document.hidden)audio.suspend();else if(audible)audio.resume()}});
function selectLayer(i){
 layer=i;document.body.classList.toggle('inspect',i!==0);
 document.querySelectorAll('#layers button').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
}
function toggleLayers(){
 const panel=$('#layers');panel.hidden=!panel.hidden;
 $('#layersToggle').setAttribute('aria-expanded',String(!panel.hidden));
 if(panel.hidden)selectLayer(0);
}
$('#layersToggle').onclick=toggleLayers;
document.querySelectorAll('#layers button').forEach((b,i)=>b.onclick=()=>selectLayer(i));
$('#backdrop').style.backgroundImage='url('+photoURL+')';
photo.onload=async()=>{try{await init()}catch(err){
 window.fault=String(err);console.error(err);layout();world.style.background='center / cover url('+photoURL+')';
 $('#notice').textContent='请用支持 WebGPU 或 WebGL 2 的浏览器打开互动版';$('#dock').style.display='none';
}};
sync();photo.src=photoURL;

