const cv=document.getElementById('c'),cx=cv.getContext('2d');
const $=id=>document.getElementById(id);
let W,H,S,DPR;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;S=Math.min(W/400,H/560)*DPR}
addEventListener('resize',resize);resize();

let best=0;try{best=+localStorage.getItem('orbithop-best')||0}catch(e){}

let audioOn=true,audioCtx=null;
try{audioOn=localStorage.getItem('orbit-hops-sound')!=='off'}catch(e){}
function tone(freq,duration,type='sine',volume=.045,endFreq=null){
  if(!audioOn)return;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    if(!audioCtx)audioCtx=new AC();
    if(audioCtx.state==='suspended')audioCtx.resume();
    const now=audioCtx.currentTime,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,now);
    if(endFreq)osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFreq),now+duration);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(volume,now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(gain);gain.connect(audioCtx.destination);
    osc.start(now);osc.stop(now+duration+.025);
  }catch(e){}
}
function sfx(kind){
  if(!audioOn)return;
  if(kind==='start'){tone(440,.12,'sine',.045,660);setTimeout(()=>tone(660,.16,'sine',.035,880),75)}
  else if(kind==='fling'){tone(260,.16,'triangle',.045,620)}
  else if(kind==='catch'){tone(520,.09,'sine',.035,780)}
  else if(kind==='star'){tone(740,.12,'sine',.05,1100);setTimeout(()=>tone(990,.16,'sine',.035,1320),65)}
  else if(kind==='over'){tone(330,.24,'sawtooth',.035,220);setTimeout(()=>tone(220,.35,'triangle',.04,110),150)}
  else if(kind==='click'){tone(600,.07,'sine',.025,760)}
}
function updateSoundButton(){
  const btn=$('snd');if(!btn)return;
  btn.textContent=audioOn?'♫ Sound: ON':'♫ Sound: OFF';
  btn.setAttribute('aria-pressed',String(audioOn));
}

updateSoundButton();
$('bs').textContent=best;

const COLS=['#ff6f59','#5eead4','#ffd166','#c084fc','#7dd3fc'];
let st='menu',pl,planets,stars,parts,P,camY,tide,score,t0,lastY,reached,shake;
const rnd=(a,b)=>a+Math.random()*(b-a);

function addPlanet(){
  const prev=planets[planets.length-1];
  const y=lastY-rnd(150,215);
  let x=prev?prev.x+rnd(-190,190):200;x=Math.max(70,Math.min(330,x));
  const r=rnd(15,26);
  const p={x,y,r,o:r+40,c:COLS[Math.floor(rnd(0,COLS.length))],i:planets.length};
  planets.push(p);
  if(prev&&Math.random()<.7)stars.push({x:(x+prev.x)/2+rnd(-20,20),y:(y+prev.y)/2,on:true});
  lastY=y;
}
function reset(){
  planets=[];stars=[];parts=[];lastY=400;score=0;reached=0;shake=0;
  addPlanet();planets[0].x=200;planets[0].y=380;planets[0].r=24;planets[0].o=64;planets[0].c=COLS[0];
  lastY=380;
  P={mode:'orbit',pl:planets[0],a:Math.PI/2,dir:1,rad:64,x:0,y:0,vx:0,vy:0,skip:null,skipT:0,trail:[]};
  P.x=200+Math.cos(P.a)*64;P.y=380+Math.sin(P.a)*64;
  camY=P.y-60;tide=camY+H/S*0.5+300;
  $('sc').textContent=0;
}
function start(){reset();st='play';t0=performance.now();$('ov').classList.add('hide');$('hud').classList.remove('hide');sfx('start')}
function die(){
  if(st!=='play')return;
  st='over';shake=14;sfx('over');
  for(let i=0;i<30;i++)parts.push({x:P.x,y:P.y,vx:rnd(-160,160),vy:rnd(-160,160),l:1,c:'#fff4e0'});
  if(score>best){best=score;try{localStorage.setItem('orbithop-best',best)}catch(e){}$('bs').textContent=best;$('m').textContent='New best: '+score+'!'}
  else $('m').textContent='You scored '+score+'. Best is '+best+'.';
  $('t').innerHTML='Swamped!';$('go').textContent='Again';
  setTimeout(()=>{if(st==='over')$('ov').classList.remove('hide')},700);
  try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
}
function fling(){
  if(st!=='play'||P.mode!=='orbit')return;
  sfx('fling');
  const tx=-Math.sin(P.a)*P.dir,ty=Math.cos(P.a)*P.dir,sp=330;
  P.vx=tx*sp;P.vy=ty*sp;P.mode='fly';P.skip=P.pl;P.skipT=.35;
  for(let i=0;i<8;i++)parts.push({x:P.x,y:P.y,vx:rnd(-60,60)-tx*80,vy:rnd(-60,60)-ty*80,l:.6,c:P.pl.c});
}
function press(e){e&&e.preventDefault();if(st==='play')fling()}
cv.addEventListener('pointerdown',press);
addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();if(st==='play')fling();else if(!$('ov').classList.contains('hide'))start()}});
$('go').addEventListener('click',()=>{sfx('click');start()});
$('snd').addEventListener('click',()=>{audioOn=!audioOn;try{localStorage.setItem('orbit-hops-sound',audioOn?'on':'off')}catch(e){}updateSoundButton();if(audioOn)sfx('click')});

function update(dt){
  if(st==='play'){
    if(P.mode==='orbit'){
      P.a+=P.dir*2.5*dt;
      P.rad+=(P.pl.o-P.rad)*Math.min(1,dt*8);
      P.x=P.pl.x+Math.cos(P.a)*P.rad;P.y=P.pl.y+Math.sin(P.a)*P.rad;
    }else{
      P.x+=P.vx*dt;P.y+=P.vy*dt;P.skipT-=dt;
      for(const p of planets){
        if(p===P.skip&&P.skipT>0)continue;
        const dx=P.x-p.x,dy=P.y-p.y,d=Math.hypot(dx,dy);
        if(d<p.o+8){
          const dot=(-dy*P.vx+dx*P.vy);
          P.mode='orbit';P.pl=p;P.a=Math.atan2(dy,dx);P.dir=dot>=0?1:-1;P.rad=d;sfx('catch');
          if(p.i>reached){score+=(p.i-reached)*(1);reached=p.i;pop('+1')}
          for(let i=0;i<12;i++){const an=rnd(0,6.28);parts.push({x:p.x,y:p.y,vx:Math.cos(an)*120,vy:Math.sin(an)*120,l:.6,c:p.c})}
          break;
        }
      }
      if(P.x<-30||P.x>430)die();
    }
    P.trail.push({x:P.x,y:P.y});if(P.trail.length>14)P.trail.shift();
    for(const s of stars){if(s.on&&Math.hypot(P.x-s.x,P.y-s.y)<20){s.on=false;score+=2;pop('+2');sfx('star');for(let i=0;i<8;i++)parts.push({x:s.x,y:s.y,vx:rnd(-90,90),vy:rnd(-90,90),l:.5,c:'#ffd166'})}}
    $('sc').textContent=score;
    const viewH=H/S;
    const target=P.y-viewH*0.15;if(target<camY)camY+=(target-camY)*Math.min(1,dt*5);
    const secs=(performance.now()-t0)/1000;
    tide-=(26+Math.min(secs,120)*0.45+reached*0.5)*dt;
    tide=Math.min(tide,camY+viewH/2+230);
    if(P.y>tide-6)die();
    while(lastY>camY-viewH)addPlanet();
    while(planets.length>8&&planets[0].y>tide+300){planets.shift()}
    stars=stars.filter(s=>s.y<tide+300);
  }
  for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt}
  parts=parts.filter(q=>q.l>0);
  shake=Math.max(0,shake-dt*30);
}
let pops=[];
function pop(txt){pops.push({txt,x:P.x,y:P.y,l:.8})}

function draw(now){
  const w=cv.width,h=cv.height,viewH=H/S*DPR/DPR;
  const g=cx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2a1a63');g.addColorStop(1,'#1b1340');
  cx.fillStyle=g;cx.fillRect(0,0,w,h);
  if(!P)return;
  cx.save();
  const ox=(w-400*S)/2+(shake?rnd(-shake,shake):0),oy=h/2+(shake?rnd(-shake,shake):0);
  const X=x=>ox+x*S,Y=y=>oy+(y-camY)*S;
  // stars bg
  cx.fillStyle='rgba(255,244,224,.35)';
  for(let i=0;i<40;i++){const px=(i*97%400),py=((i*181+camY*.2*(1+i%3*.3))%560+560)%560;cx.fillRect(X(px),(py/560)*h,2*DPR,2*DPR)}
  // planets
  for(const p of planets){
    cx.beginPath();cx.arc(X(p.x),Y(p.y),p.o*S,0,6.283);cx.strokeStyle='rgba(255,244,224,.22)';cx.lineWidth=2*DPR;cx.setLineDash([6*DPR,8*DPR]);cx.stroke();cx.setLineDash([]);
    cx.beginPath();cx.arc(X(p.x),Y(p.y),p.r*S,0,6.283);cx.fillStyle=p.c;cx.fill();
    cx.beginPath();cx.arc(X(p.x-p.r*.3),Y(p.y-p.r*.3),p.r*.35*S,0,6.283);cx.fillStyle='rgba(255,255,255,.35)';cx.fill();
  }
  // collectible stars
  for(const s of stars){if(!s.on)continue;const r=(9+Math.sin(now/200+s.x)*1.5)*S;cx.save();cx.translate(X(s.x),Y(s.y));cx.rotate(now/600);cx.fillStyle='#ffd166';cx.beginPath();for(let i=0;i<8;i++){const rr=i%2?r*.45:r;const an=i*Math.PI/4;cx.lineTo(Math.cos(an)*rr,Math.sin(an)*rr)}cx.closePath();cx.fill();cx.restore()}
  // trail + player
  if(st!=='over'){
    P.trail.forEach((t,i)=>{cx.beginPath();cx.arc(X(t.x),Y(t.y),(i/14)*5*S,0,6.283);cx.fillStyle='rgba(255,244,224,'+(i/14*.5)+')';cx.fill()});
    cx.beginPath();cx.arc(X(P.x),Y(P.y),7*S,0,6.283);cx.fillStyle='#fff4e0';cx.shadowColor='#fff4e0';cx.shadowBlur=14*DPR;cx.fill();cx.shadowBlur=0;
    // eyes
    cx.fillStyle='#1b1340';const ex=P.mode==='fly'?Math.sign(P.vx)*1.5:0;cx.beginPath();cx.arc(X(P.x-2+ex),Y(P.y-1),1.3*S,0,6.283);cx.arc(X(P.x+2.5+ex),Y(P.y-1),1.3*S,0,6.283);cx.fill();
  }
  // particles
  for(const q of parts){cx.globalAlpha=Math.max(0,q.l);cx.fillStyle=q.c;cx.fillRect(X(q.x),Y(q.y),3*S,3*S)}
  cx.globalAlpha=1;
  // floating text
  for(const f of pops){f.l-=.016;f.y-=.6;cx.globalAlpha=Math.max(0,f.l);cx.fillStyle='#ffd166';cx.font='bold '+(18*S)+'px Fredoka,Trebuchet MS,sans-serif';cx.fillText(f.txt,X(f.x)+10*S,Y(f.y)-10*S)}
  pops=pops.filter(f=>f.l>0);cx.globalAlpha=1;
  // tide
  const ty=Y(tide);
  cx.beginPath();cx.moveTo(0,h);cx.lineTo(0,ty);
  for(let x=0;x<=w;x+=12*DPR)cx.lineTo(x,ty+Math.sin(x/(40*DPR)+now/350)*7*S+Math.sin(x/(17*DPR)-now/220)*3*S);
  cx.lineTo(w,h);cx.closePath();cx.fillStyle='#0a0620';cx.fill();
  cx.strokeStyle='#5eead4';cx.globalAlpha=.5;cx.lineWidth=2*DPR;cx.stroke();cx.globalAlpha=1;
  cx.restore();
}
let last=performance.now();
function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);draw(now);requestAnimationFrame(loop)}
reset();
requestAnimationFrame(loop);
