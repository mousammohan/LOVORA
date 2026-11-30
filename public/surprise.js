// LoveNote gift experience. Pages: pull -> bloom -> cake -> balloons -> memories -> letter -> video -> finale.
const defaults={name:'Birthday Star',sender:'Someone special',age:'',cake:'strawberry',captions:[],photos:[],video:'',
  reasons:['You make ordinary days feel special','Your smile makes everything brighter','You make the world kinder','You are always worth celebrating','Life is better with you in it'],
  letter:'Wishing you a day filled with love, happiness and beautiful moments. May this year bring you endless reasons to smile and all the success you deserve. Never stop being yourself. Happy birthday! 💗'};
const COLORS=['#f58db0','#ffcf63','#a58aff','#54d7c7','#ff946e'];
const CAKES={chocolate:{base:'#6b3d2e',top:'#8a5440',ice:'#3d2018',dot:['#ffd36c','#ff8fb0','#9fe3d6']},strawberry:{base:'#f4a9c0',top:'#fde2ea',ice:'#fff',dot:['#ff5d8f','#ffd36c','#8f7bff']},vanilla:{base:'#f2d98a',top:'#fff3c9',ice:'#fff',dot:['#ff8a65','#ff5d8f','#7fd1c4']}};
const gift=window.__LOVE_GIFT__,isPreview=location.search==='?preview=1';
let d={...defaults},order=[],step=0,popped=[],photo=0,cake=-1,letterOpen=false,typed=false,typeTimer=0;
const app=document.getElementById('app'),stars=document.getElementById('stars'),bar=document.getElementById('progress');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n||12)}catch{}};
function merge(src){if(!src||typeof src!=='object')return;
  for(const k of['name','sender','age','letter','video','cake'])if(typeof src[k]==='string'&&src[k])d[k]=src[k];
  for(const k of['photos','reasons','captions'])if(Array.isArray(src[k])&&src[k].every(x=>typeof x==='string')&&(k!=='reasons'||src[k].length))d[k]=src[k];
  if(!CAKES[d.cake])d.cake='strawberry'}
if(!reduce)for(let i=0;i<26;i++){const s=document.createElement('span');s.className='star';s.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;width:${2+Math.random()*3}px;height:${2+Math.random()*3}px;animation-delay:${Math.random()*3}s`;stars.append(s)}

/* ---------- FX engine: ONE canvas for every particle (confetti, sparkles, ambient). Runs only while something is alive. ---------- */
const fx=document.getElementById('fx'),fc=fx.getContext('2d');let FW=0,FH=0,fdpr=1,parts=[],fraf=0,flast=0,ambient=null,ambAcc=0;
function sizeFx(){fdpr=Math.min(devicePixelRatio||1,1.75);FW=innerWidth;FH=innerHeight;fx.width=Math.round(FW*fdpr);fx.height=Math.round(FH*fdpr)}
sizeFx();addEventListener('resize',sizeFx);
const mk=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
const heartPath=(g,cx,cy,r)=>{g.beginPath();g.moveTo(cx,cy+r*.9);g.bezierCurveTo(cx-r*1.7,cy-r*.1,cx-r*.9,cy-r*1.35,cx,cy-r*.45);g.bezierCurveTo(cx+r*.9,cy-r*1.35,cx+r*1.7,cy-r*.1,cx,cy+r*.9);g.closePath()};
const heartSprite=(col,hi='#fff')=>mk(64,64,(g,w,h)=>{const gr=g.createRadialGradient(24,22,2,32,34,34);gr.addColorStop(0,lighten(col,.45));gr.addColorStop(.5,col);gr.addColorStop(1,lighten(col,-.28));heartPath(g,32,32,20);g.fillStyle=gr;g.fill();
  g.save();g.clip();g.beginPath();g.ellipse(23,20,8,4.6,-.55,0,6.3);g.fillStyle=hi;g.globalAlpha=.6;g.fill();g.restore()});
function lighten(hex,a){const n=parseInt(hex.slice(1),16),c=i=>{let v=n>>i&255;v=a>0?v+(255-v)*a:v*(1+a);return Math.max(0,Math.min(255,v|0))};return`rgb(${c(16)},${c(8)},${c(0)})`}
const HC=['#ff6f9c','#ff8fb0','#ffb347','#ffd36c','#f45b8d','#ff8a65','#ff5d8f'];const HS=HC.map(c=>heartSprite(c));
const STAR=mk(40,40,(g)=>{const gr=g.createRadialGradient(20,20,0,20,20,20);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'#ffe9a8cc');gr.addColorStop(1,'#ffe9a800');g.fillStyle=gr;g.fillRect(0,0,40,40);g.fillStyle='#fff';g.beginPath();for(let i=0;i<8;i++){const r=i%2?2.2:12,a=i*Math.PI/4-Math.PI/2;g.lineTo(20+Math.cos(a)*r,20+Math.sin(a)*r)}g.closePath();g.fill()});
const BOKEH=mk(64,64,g=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#ffffffcc');gr.addColorStop(.55,'#ffd9e6aa');gr.addColorStop(.85,'#ffc2d855');gr.addColorStop(1,'#ffc2d800');g.fillStyle=gr;g.fillRect(0,0,64,64)});
const CONF=['#ff779d','#ffd36c','#80dfd2','#ffb27a','#c5a6ff'];
const rnd=(a,b)=>a+Math.random()*(b-a);
function addP(p){if(parts.length>220)parts.shift();parts.push(p);if(!fraf){flast=performance.now();fraf=requestAnimationFrame(ftick)}}
function ftick(t){const dt=Math.min(3,(t-flast)/16.67);flast=t;fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,fx.width,fx.height);fc.scale(fdpr,fdpr);
  if(ambient){ambAcc+=dt*ambient.rate;while(ambAcc>=1){ambAcc--;ambient.spawn()}}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.age+=dt;if(p.age>=p.life||p.y>FH+30||p.y<-60){parts.splice(i,1);continue}
    p.vy+=p.g*dt;p.vx*=p.drag**dt;p.vy*=p.drag**dt;p.x+=(p.vx+Math.sin((p.age+p.ph)*p.sw)*p.sa)*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
    const k=p.age/p.life,a=p.alpha*(k<.12?k/.12:k>.7?(1-k)/.3:1);if(a<=.01)continue;fc.globalAlpha=a;fc.setTransform(fdpr,0,0,fdpr,0,0);fc.translate(p.x,p.y);fc.rotate(p.rot);
    if(p.kind==='h')fc.drawImage(p.img,-p.s/2,-p.s/2,p.s,p.s);else if(p.kind==='s')fc.drawImage(STAR,-p.s/2,-p.s/2,p.s,p.s);else if(p.kind==='b')fc.drawImage(BOKEH,-p.s/2,-p.s/2,p.s,p.s);
    else{fc.fillStyle=p.col;fc.fillRect(-p.s/2,-p.s/4,p.s,p.s/2)}}
  fc.globalAlpha=1;if(parts.length||ambient)fraf=requestAnimationFrame(ftick);else{fraf=0;fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,fx.width,fx.height)}}
const base=o=>({x:0,y:0,vx:0,vy:0,g:0,drag:1,rot:0,vr:0,sw:0,sa:0,ph:Math.random()*6,age:0,life:200,alpha:1,s:12,kind:'r',...o});
function confetti(n=70,glyphs){if(reduce)return;for(let i=0;i<n;i++){const k=i%3,hearts=glyphs&&glyphs.length===1;
  addP(base({x:rnd(0,FW),y:rnd(-120,-10),vy:rnd(1.2,2.8),vx:rnd(-.4,.4),g:.004,sw:rnd(.03,.07),sa:rnd(.2,.9),rot:rnd(0,6),vr:rnd(-.08,.08),life:rnd(200,340),s:hearts||k===0?rnd(10,18):k===1?rnd(8,13):rnd(7,11),kind:hearts||k===0?'h':k===1?'s':'r',img:HS[i%HS.length],col:CONF[i%CONF.length]}))}}
function sparkles(x,y,n=14){if(reduce)return;for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(2,6.5);addP(base({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.2,g:.07,drag:.955,kind:i%3?'s':'h',img:HS[i%HS.length],s:rnd(12,24),life:rnd(34,56),rot:rnd(0,6),vr:rnd(-.1,.1)}))}}
function setAmbient(kind){ambient=null;ambAcc=0;if(reduce||!kind)return;
  if(kind==='rise')ambient={rate:.05,spawn:()=>addP(base({x:rnd(10,FW-10),y:FH+10,vy:rnd(-1.5,-.8),sw:rnd(.02,.04),sa:rnd(.2,.6),kind:'h',img:HS[Math.random()*HS.length|0],s:rnd(8,16),life:rnd(260,420),alpha:rnd(.35,.7),rot:rnd(-.5,.5)}))};
  if(kind==='petals')ambient={rate:.06,spawn:()=>addP(base({x:rnd(0,FW),y:-12,vy:rnd(.5,1.1),vx:rnd(-.2,.2),sw:rnd(.02,.05),sa:rnd(.3,.8),kind:'h',img:HS[Math.random()*HS.length|0],s:rnd(7,13),life:rnd(420,640),alpha:rnd(.45,.8),rot:rnd(-1,1),vr:rnd(-.02,.02)}))};
  if(kind==='glints')ambient={rate:.035,spawn:()=>addP(base({x:rnd(0,FW),y:rnd(FH*.1,FH*.95),vy:rnd(-.25,-.05),kind:'s',s:rnd(8,18),life:rnd(90,170),alpha:rnd(.4,.9),sw:.05,sa:.1}))};
  if(kind==='bokeh'){const bk=y=>base({x:rnd(0,FW),y,vy:rnd(-.55,-.2),vx:rnd(-.15,.15),sw:rnd(.01,.02),sa:rnd(.1,.3),kind:'b',s:rnd(18,72),life:rnd(380,620),alpha:rnd(.16,.38)});
    ambient={rate:.03,spawn:()=>addP(bk(FH+40))};for(let i=0;i<14;i++){const q=bk(rnd(0,FH));q.age=rnd(0,q.life*.6);addP(q)}}
  if(ambient&&!fraf){flast=performance.now();fraf=requestAnimationFrame(ftick)}}

/* ---------- Heart tree: trunk -> Y-fork -> fine twig tangle -> small hearts bloom outward from the middle ---------- */
let treeRaf=0,leafSprites=null;
function stopTree(){cancelAnimationFrame(treeRaf);treeRaf=0}
const leafHeart=col=>mk(64,64,c=>{const gr=c.createRadialGradient(20,15,2,34,35,39);gr.addColorStop(0,lighten(col,.62));gr.addColorStop(.25,lighten(col,.22));gr.addColorStop(.62,col);gr.addColorStop(1,lighten(col,-.32));c.beginPath();c.moveTo(32,55);c.bezierCurveTo(9,39,3,23,12,13);c.bezierCurveTo(20,5,28,11,32,20);c.bezierCurveTo(36,11,44,5,52,13);c.bezierCurveTo(61,23,55,39,32,55);c.closePath();c.fillStyle=gr;c.shadowColor=lighten(col,-.18);c.shadowBlur=2;c.fill();c.shadowBlur=0;c.save();c.clip();const shine=c.createLinearGradient(8,8,48,42);shine.addColorStop(0,'#ffffffbb');shine.addColorStop(.35,'#ffffff35');shine.addColorStop(.7,'#ffffff00');c.fillStyle=shine;c.beginPath();c.ellipse(23,19,12,6,-.5,0,Math.PI*2);c.fill();c.fillStyle='#ffffff88';c.beginPath();c.ellipse(20,16,5,2.5,-.5,0,Math.PI*2);c.fill();c.restore();c.lineWidth=1.2;c.strokeStyle=lighten(col,-.24);c.globalAlpha=.3;c.stroke()});
function startTree(cv){
  stopTree();const g=cv.getContext('2d');let seed=2;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const branches=[],leaves=[];const clamp=x=>Math.max(0,Math.min(1,x));
  const phone=matchMedia('(max-width:700px) and (orientation:portrait)').matches,X=phone?Math.max(60,Math.round(500*(cv.clientHeight||700)/(cv.clientWidth||350))-510):0,TH=510+X; /* phones: trunk grows long enough to fill the tall canvas, base at the bottom */ /* phones: long trunk running down behind the text panel */
  const hv=(x,y)=>(x*x+y*y-1)**3-x*x*y*y*y; /* heart curve, unit coords; crown is centred at (250,183), 157px wide x 129px tall per unit */
  const W=[12,8,5.4,3.7,2.6,1.8,1.3],DUR=[.8,.55,.42,.36,.3,.26,.22];
  function branch(x,y,ang,len,lvl,delay,max,free){
    let L=len,ex,ey;
    for(let i=0;i<4;i++){ex=x+Math.cos(ang)*L;ey=y+Math.sin(ang)*L;if(free||lvl<3||hv((ex-250)/172,(183-ey)/142)<=0)break;L*=.74} /* keep twigs inside the heart */
    const bend=(rand()-.5)*L*.16,cx=(x+ex)/2-Math.sin(ang)*bend,cy=(y+ey)/2+Math.cos(ang)*bend;
    branches.push({x,y,ex,ey,cx,cy,w:W[lvl],delay,dur:DUR[lvl]});
    if(lvl>=max)return;
    const nd=delay+DUR[lvl]*.82,sp=lvl===0?.27:.4+rand()*.2,r=lvl===0?.82:.76;
    branch(ex,ey,ang-sp*(.85+rand()*.3),L*(r+rand()*.08),lvl+1,nd,max,free);
    branch(ex,ey,ang+sp*(.85+rand()*.3),L*(r+rand()*.08),lvl+1,nd,max,free);
    if(lvl>=2&&rand()<.3)branch(ex,ey,ang+(rand()-.5)*.35,L*.55,lvl+1,nd+.05,max,free);
  }
  if(X)branches.push({x:250,y:485+X,ex:250,ey:485,cx:250.8,cy:485+X/2,w:12,delay:0,dur:.45});
  branch(250,485,-Math.PI/2-.04,125,0,X?.35:0,6);
  const arm=branches[X?2:1]; /* the one bare low twig that reaches out to the left */
  branch(arm.x+(arm.ex-arm.x)*.55,arm.y+(arm.ey-arm.y)*.55,-Math.PI+.6,64,3,arm.delay+arm.dur*.55,5,true);
  if(!leafSprites)leafSprites=['#e23a7c','#e23a7c','#e8467f','#ee5f99','#ee5f99','#ee5f99','#f58db5','#f58db5','#f9b4cc','#f9b4cc','#f3a88f','#e9c552','#f0d062'].map(leafHeart);
  for(let i=0,N=X?720:760;i<N;){let x=rand()*2.4-1.2,y=rand()*2.35-1.05;if(hv(x,y)>0)continue;
    if(rand()<.28){let lo=1,hi=1.6;for(let j=0;j<12;j++){const m=(lo+hi)/2;hv(x*m,y*m)>0?hi=m:lo=m}x*=lo*.96;y*=lo*.96} /* some hearts hug the outline so the heart reads crisply */
    const px=250+x*(X?141:157),py=183-y*129,d=Math.hypot((px-250)/185,(py-215)/170);
    leaves.push({x:px,y:py,s:21+Math.pow(rand(),1.25)*21,rot:(rand()-.5)*1.15,img:leafSprites[Math.floor(rand()*leafSprites.length)],delay:2.15+d*1.35+rand()*.5,phase:rand()*6.28});i++}
  const t0=performance.now();let last=0;
  function draw(now){const t=reduce?9:(now-t0)/1000;if(t>5.5&&now-last<33){treeRaf=requestAnimationFrame(draw);return}last=now;
    const w=cv.clientWidth||300,h=cv.clientHeight||380,dp=Math.min(devicePixelRatio||1,2),pw=Math.round(w*dp),ph=Math.round(h*dp);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
    const u=Math.min(w/500,h/TH);g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,w,h);g.translate((w-500*u)/2,h-TH*u);g.scale(u,u);
    g.globalAlpha=clamp(t/.8);g.fillStyle='#a2786f2e';g.beginPath();g.ellipse(250,489+X,62,6.5,0,0,Math.PI*2);g.fill();g.globalAlpha=1;g.lineCap='round';
    g.save();if(X){g.translate(250,0);g.scale(.9,1);g.translate(-250,0)} /* phones: a slightly narrower, taller crown */
    for(const b of branches){const k=clamp((t-b.delay)/b.dur);if(!k)continue;const e=1-(1-k)*(1-k),a=1-e,ex=a*a*b.x+2*a*e*b.cx+e*e*b.ex,ey=a*a*b.y+2*a*e*b.cy+e*e*b.ey;
      g.beginPath();g.moveTo(b.x,b.y);g.quadraticCurveTo(b.x+(b.cx-b.x)*e,b.y+(b.cy-b.y)*e,ex,ey);
      if(b.w>=3.7){g.strokeStyle='#6e3d31';g.lineWidth=b.w;g.stroke();g.strokeStyle='#b97a60';g.lineWidth=b.w*.4;g.stroke()}else{g.strokeStyle='#7d4b3e';g.lineWidth=b.w;g.stroke()}}
    g.restore();
    for(const p of leaves){const k=clamp((t-p.delay)/.5);if(!k)continue;const q=k-1,s=p.s*(1+2.2*q*q*q+1.2*q*q);g.save();g.globalAlpha=Math.min(.98,k*2.2);g.translate(p.x,p.y);g.rotate(p.rot+(reduce?0:Math.sin(t*1.1+p.phase)*.05));g.drawImage(p.img,-s/2,-s/2,s,s);g.restore()}
    if(!reduce)treeRaf=requestAnimationFrame(draw);
  }treeRaf=requestAnimationFrame(draw);
}

/* ---------- SVG pieces ---------- */
const heartD='M60 100C20 70 4 48 4 30 4 14 16 4 31 4c12 0 22 6 29 16C67 10 77 4 89 4c15 0 27 10 27 26 0 18-16 40-56 70z';
const heartSVG=`<svg viewBox="0 0 120 110" aria-hidden="true"><defs><radialGradient id="hg" cx="34%" cy="26%" r="86%"><stop offset="0" stop-color="#ffb6d1"/><stop offset=".42" stop-color="#ff5c9d"/><stop offset="1" stop-color="#e2287a"/></radialGradient><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#9c0f4a" stop-opacity="0"/><stop offset="1" stop-color="#9c0f4a" stop-opacity=".4"/></linearGradient></defs><path d="${heartD}" fill="url(#hg)"/><path d="${heartD}" fill="url(#hs)"/><ellipse cx="36" cy="26" rx="15" ry="7.5" fill="#fff" opacity=".8" transform="rotate(-28 36 26)"/><ellipse cx="21" cy="41" rx="3.2" ry="2" fill="#fff" opacity=".55" transform="rotate(-50 21 41)"/></svg>`;

/* ---------- Cupid bow: arrow markup is in local coords, nock at (0,0), tip toward -y ---------- */
const ARROW=`<g class="ashaft"><rect x="-1.6" y="-76" width="3.2" height="76" rx="1.6" fill="#6b4326"/><rect x="-.7" y="-76" width=".9" height="76" fill="#b48457" opacity=".75"/></g><g class="afl"><path d="M0 -3C-9 -7 -11 -19 -4.5 -26 -2 -19 -1 -11 0 -3Z" fill="#e5306c"/><path d="M0 -3C9 -7 11 -19 4.5 -26 2 -19 1 -11 0 -3Z" fill="#ff5c93"/></g><g class="ahead"><path d="M-.8 -73C-4 -77 -11 -78 -15 -74.5 -9.5 -71 -4 -70.5 -.8 -73Z" fill="#fff7ec" stroke="#e8d6c2" stroke-width=".6"/><path d="M.8 -73C4 -77 11 -78 15 -74.5 9.5 -71 4 -70.5 .8 -73Z" fill="#fff7ec" stroke="#e8d6c2" stroke-width=".6"/><path d="M0 -75C-8 -82 -5 -90 0 -86 5 -90 8 -82 0 -75Z" fill="#ffb21f"/><path d="M-2.4 -83.5C-3.4 -85.5 -1.8 -87 -.6 -86" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".8"/></g>`;
const NOCK0=103,AIM_MAX=104;
const bowSVG=`<svg viewBox="0 0 200 250" aria-hidden="true"><defs><linearGradient id="aimg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6f9c" stop-opacity=".7"/><stop offset="1" stop-color="#ff6f9c" stop-opacity="0"/></linearGradient></defs><g id="arrowg" transform="translate(100 ${NOCK0})"><rect class="aim" x="-1.2" y="-430" width="2.4" height="340" fill="url(#aimg)" opacity="0"/>${ARROW}</g><polyline class="bstring" points="30,103 100,103 170,103" fill="none" stroke="#a99b95" stroke-width="1.3" stroke-linejoin="round"/><path class="bp" d="" fill="none" stroke="#6a3f22" stroke-width="6.5" stroke-linecap="round"/><path class="bp" d="" fill="none" stroke="#b58157" stroke-width="1.6" stroke-linecap="round" opacity=".7" transform="translate(-1.4 -1.2)"/><circle class="bk" r="3.4" fill="#5a3319"/><circle class="bk" r="3.4" fill="#5a3319"/><rect x="93.5" y="186" width="13" height="32" rx="3.5" fill="#46280f"/><rect x="95.6" y="188" width="2.2" height="28" rx="1.1" fill="#8a5a34" opacity=".85"/></svg>`;
function drawBow(e,p){const k=Math.max(-.2,p/AIM_MAX),tx=8*k,ty=6*k,L=34+tx,R=166-tx,Y=112+ty;
  const dd=`M${L-5} ${Y-13}Q${L-1} ${Y-5} ${L+1} ${Y+3}C${L+6} 168 72 201 100 205C128 201 ${R-6} 168 ${R-1} ${Y+3}Q${R+1} ${Y-5} ${R+5} ${Y-13}`;
  e.bp.forEach(x=>x.setAttribute('d',dd));e.string.setAttribute('points',`${L-4},${Y-9} 100,${NOCK0+p} ${R+4},${Y-9}`);
  e.arrow.setAttribute('transform',`translate(100 ${NOCK0+p})`);e.aim.style.opacity=clamp(k*1.7,0,.95);
  e.bk[0].setAttribute('cx',L-5);e.bk[0].setAttribute('cy',Y-13);e.bk[1].setAttribute('cx',R+5);e.bk[1].setAttribute('cy',Y-13)}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let pullGen=0,pullHintT=0,pullResize=null;addEventListener('resize',()=>pullResize&&pullResize());
function tween(from,to,ms,fn,alive=()=>true,ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2){return new Promise(res=>{const t0=performance.now();const step=now=>{if(!alive())return res();const t=clamp((now-t0)/ms,0,1);fn(from+(to-from)*ease(t));t<1?requestAnimationFrame(step):res()};requestAnimationFrame(step)})}
const FILT='drop-shadow(0 16px 18px #c2386c55)';
function fxEl(cls,css){const e=document.createElement('div');e.className=cls;e.style.cssText=css;document.body.append(e);return e}
function fxAnim(e,kf,o){const k=()=>e.remove();e.animate(kf,{fill:'forwards',...o}).finished.then(k,k)}
function ringAt(x,y,d,delay=0,to=2.6,dur=650){if(reduce)return;const e=fxEl('cine-ring',`left:${x}px;top:${y}px;width:${d}px;height:${d}px`);fxAnim(e,[{transform:'scale(.35)',opacity:.95},{transform:`scale(${to})`,opacity:0}],{duration:dur,delay,easing:'cubic-bezier(.2,.7,.3,1)'})}
function camera(kf,dur){if(reduce)return;app.animate(kf,{duration:dur,easing:'ease-out'})}
function impactFX(H,u,w){if(reduce)return;
  const fl=fxEl('cine-flash',`background:radial-gradient(circle at ${H.x}px ${H.y}px,#fffaf6 0%,#ffd3e3d0 20%,#ff9fc000 62%)`);fxAnim(fl,[{opacity:0},{opacity:.9,offset:.12},{opacity:0}],{duration:460,easing:'ease-out'});
  const ry=fxEl('burstrays',`left:${H.x}px;top:${H.y}px`);fxAnim(ry,[{transform:'rotate(0deg)',opacity:0},{transform:'rotate(8deg)',opacity:.75,offset:.18},{transform:'rotate(26deg)',opacity:0}],{duration:900,easing:'ease-out'});
  ringAt(H.x,H.y,w,0,2.5,620);ringAt(H.x,H.y,w,120,3.4,760);
  camera([{transform:'translate(0,0) scale(1)'},{transform:`translate(${-u.x*10}px,${-u.y*10}px) scale(1.035)`,offset:.1},{transform:'translate(7px,-5px) scale(1.014)',offset:.3},{transform:'translate(-5px,4px) scale(1.006)',offset:.5},{transform:'translate(3px,-2px) scale(1.002)',offset:.72},{transform:'none'}],540)}
function landFX(x,y,w){if(reduce)return;const e=fxEl('cine-dust',`left:${x}px;top:${y}px;width:${w*1.5}px;height:${w*.34}px`);fxAnim(e,[{transform:'scale(.4,.5)',opacity:.9},{transform:'scale(1.7,1.2)',opacity:0}],{duration:520,easing:'ease-out'});
  camera([{transform:'translateY(0)'},{transform:'translateY(7px)',offset:.35},{transform:'translateY(-2px)',offset:.7},{transform:'none'}],260)}
function loveBurst(x,y){if(reduce)return;for(let i=0;i<24;i++){const ang=rnd(0,6.283),v=rnd(2.2,6.4);addP(base({x:x+rnd(-14,14),y:y+rnd(-14,10),vx:Math.cos(ang)*v,vy:Math.sin(ang)*v-rnd(.6,1.8),g:.028,drag:.968,sw:rnd(.04,.09),sa:rnd(.1,.45),kind:'h',img:HS[i%HS.length],s:rnd(9,19),life:rnd(80,150),rot:rnd(-.6,.6),vr:rnd(-.04,.04)}))}sparkles(x,y,10)}
function cakeSVG(c,p){return`<svg class="${c}" viewBox="0 0 200 180" aria-hidden="true"><ellipse cx="100" cy="166" rx="88" ry="9" fill="#0005"/><g class="b1"><rect x="26" y="100" width="148" height="62" rx="10" fill="${p.base}"/><rect x="26" y="100" width="148" height="12" fill="#fff" opacity=".3"/><circle cx="70" cy="132" r="5" fill="${p.dot[0]}"/><circle cx="100" cy="140" r="5" fill="${p.dot[1]}"/><circle cx="130" cy="132" r="5" fill="${p.dot[2]}"/></g><g class="b2"><rect x="44" y="60" width="112" height="46" rx="9" fill="${p.top}"/><path d="M44 74q14 14 28 0t28 0 28 0 28 0" fill="none" stroke="${p.ice}" stroke-width="6" stroke-linecap="round"/></g><g class="b3"><rect x="96" y="30" width="8" height="32" rx="2" fill="#ffd36c"/><path class="flame" d="M100 10c7 9 7 16 0 20-7-4-7-11 0-20z" fill="#ff9a3c"/></g></svg>`}
const keep='<button data-a="next" class="cta">Keep going ✨</button>';

/* ---------- Pages ---------- */
const PAGES={
intro:()=>{const word=(w,o)=>[...w].map((c,i)=>`<i style="--d:${(o+i*.07).toFixed(2)}s">${c}</i>`).join('');
  return`<div class="intro" id="intro" role="button" tabindex="0" aria-label="Tap to open your birthday surprise"><div class="i-glow"></div><p class="i-wish">make a wish...</p><h1 class="i-title" aria-label="Happy Birthday"><span class="ln" aria-hidden="true">${word('Happy',.35)}</span><span class="ln" aria-hidden="true">${word('Birthday',.85)}</span></h1><p class="i-sub">to someone worth celebrating</p><p class="i-tap">tap to open</p></div>`},
pull:()=>`<p class="kicker" id="pkick">a little something, for you</p><div class="heartwrap" id="hw"><div class="heartglow"></div><div class="bigheart" id="bigheart">${heartSVG}</div></div>
  <div class="bowwrap"><button class="bow" id="bow" aria-label="Pull the arrow back and release to open your gift">${bowSVG}</button></div><p class="kicker caps" id="pcaps">pull &amp; release</p>`,
bloom:()=>`<div class="rays"></div><div class="bloom-layout"><div class="tree"><canvas id="tree" aria-hidden="true"></canvas></div>
  <div class="bloomtxt"><p class="kicker">it's officially your day</p><h1 class="script">Happy Birthday, ${esc(d.name)}</h1><p class="kicker">${d.age?'and just like that, you’re turning '+esc(d.age)+' ✨':'a little surprise, just for you ✨'}</p><p class="tapnext">tap anywhere to continue</p></div></div>`,
cake:()=>{const p=CAKES[d.cake]||CAKES.strawberry;
  const head=cake<0?'<h2>First things first 🎂</h2>':'<h2>First things first 🎂</h2>';
  const foot=cake<0?'<p class="soft">Baking something sweet…</p>':cake===0?'<h2 class="gold">Happy Birthday, '+esc(d.name)+'</h2><p>Make a wish ✨ tap the flame to blow it out.</p><button data-a="mic" class="ghost">🎤 or blow into your mic</button>':cake===1?'<h2>Wish made! ✨</h2><p class="hintswipe">Now swipe across the cake to cut it 🔪</p><button data-a="cut" class="ghost">or tap to cut</button>':'<h2>Delicious! 🍰</h2><p>May every wish come true.</p>'+keep;
  return head+`<div class="cakewrap ${cake<0?'baking':cake===0?'lit':cake===1?'blown':'blown cut'}" id="cake" ${cake===0?'role="button" tabindex="0" aria-label="Blow out the candle"':''}>${cakeSVG('l',p)}${cakeSVG('r',p)}<div class="cutline" id="cutline"></div><div class="knife" id="knife">🔪</div></div>`+foot},
balloons:()=>`<h2>Pop the balloons 🎈</h2><p>${d.reasons.length} balloons. Each one holds a reason you're loved. Pop them all.</p><div class="balloons">${d.reasons.map((r,i)=>popped.includes(i)?'':`<button class="balloon" data-a="pop" data-i="${i}" aria-label="Pop balloon ${i+1}" style="background:${COLORS[i%5]}"></button>`).join('')}</div>${popped.map(i=>`<div class="reason"><small>REASON NO.${i+1} ♥</small>${esc(d.reasons[i])}<span>✨</span></div>`).join('')}${popped.length===d.reasons.length?keep:''}`,
memories:()=>{const n=d.photos.length,cap=(d.captions[photo]||'').trim();
  return`<h2>A walk down memory lane</h2><p>a moment worth keeping 📷</p><div class="lights">${Array.from({length:6},(_,i)=>`<b style="animation-delay:${i*.3}s"></b>`).join('')}</div>
  <figure class="pol" id="photo" key="${photo}"><i class="tape"></i><img src="${esc(d.photos[photo])}" alt="Memory ${photo+1}"><figcaption>${cap?esc(cap):'♡ our memories'}</figcaption><span class="hrt">♥</span></figure>
  ${n>1?`<div class="pager"><button class="ghost sm" data-a="prev" aria-label="Previous photo">‹</button>${d.photos.map((_,i)=>`<u class="${i===photo?'on':''}"></u>`).join('')}<button class="ghost sm" data-a="nxt" aria-label="Next photo">›</button></div>`:''}${keep}`},
letter:()=>{const n=esc(d.name);
  if(!letterOpen)return`<h2>One last thing, ${n}…</h2><p>${esc(d.sender)} wrote you a letter.</p><div class="envelope" id="env" role="button" tabindex="0" aria-label="Open the letter"><div class="flap"></div><div class="pocket"></div><div class="seal">${esc([...d.sender][0]||'♥').toUpperCase()}</div></div><p class="tap">tap the seal to open</p>`;
  return`<div class="note" id="note"><b class="dear">Dear ${n},</b><div id="lt"></div><button class="orb2" data-a="next" id="lnext" aria-label="Continue" ${typed?'':'hidden'}>🎂</button></div><p class="tap" id="lhint">${typed?'':'tap the paper to skip the typing'}</p>`},
video:()=>`<h2>One more little surprise 🎁</h2><video controls playsinline src="${esc(d.video)}"></video>${keep}`,
finale:()=>`<div class="heart">🎉</div><h1 class="hb"><span>HAPPY</span><span>BIRTHDAY</span></h1><h2 class="gold">${esc(d.name)}!</h2><p>Made with love, just for you — ${esc(d.sender)} 💛</p><button data-a="party" class="cta">Celebrate again 🎊</button><button data-a="replay" class="ghost">Replay surprise</button>`
};
const LIGHT=new Set(['pull','bloom']);
function buildOrder(){order=['pull','bloom','cake','balloons'];if(d.photos.length)order.push('memories');order.push('letter');if(d.video)order.push('video');order.push('finale')}

function render(animate=true){
  clearInterval(typeTimer);stopTree();pullGen++;clearInterval(pullHintT);pullResize=null;app.style.transform='';app.style.transformOrigin='';const id=order[step];document.body.classList.toggle('pullpage',id==='pull');document.body.classList.toggle('introp',id==='intro');document.body.classList.toggle('bloomp',id==='bloom');
  document.body.classList.toggle('light',LIGHT.has(id)); document.body.classList.toggle('cinematic',LIGHT.has(id));
  const brand=isPreview?'<p class="preview-label"><small>PREVIEW · Not a purchased gift</small></p>':'<p><small>Made with LoveNote</small></p>';
  app.innerHTML=(step>0?'<button class="back" data-a="back">‹ Back</button>':'')+`<section class="page ${id}"${animate?'':' style="animation:none"'}>${PAGES[id]()}</section><small class="count">${step+1} / ${order.length}</small>${brand}`;
  bar.style.width=((step+1)/order.length*100)+'%';
  setAmbient(id==='intro'?null:id==='pull'?'bokeh':id==='bloom'?'petals':id==='finale'?null:'glints');
  if(id==='finale')confetti(70);
  if(id==='bloom'){startTree(document.getElementById('tree'));typeBloom()}
  if(id==='cake'&&cake<0){setTimeout(()=>{if(order[step]==='cake'&&cake<0){cake=0;buzz(12);render(false)}},reduce?200:3200)}
  if(id==='letter'&&letterOpen)typeLetter();
  wire(id)}
function typeBloom(){const h=document.querySelector('.bloomtxt .script');if(!h||reduce)return;
  const full=h.textContent;h.classList.toggle('s1',full.length>20&&full.length<=28);h.classList.toggle('s2',full.length>28);h.style.minHeight=h.offsetHeight+'px';h.textContent='';h.classList.add('typing');
  setTimeout(()=>{if(!h.isConnected)return;let n=0;clearInterval(typeTimer);
    typeTimer=setInterval(()=>{if(!h.isConnected){clearInterval(typeTimer);return}n++;h.textContent=full.slice(0,n);
      if(n>=full.length){clearInterval(typeTimer);setTimeout(()=>h.classList.remove('typing'),1400)}},45)},250)}
let transitioning=false;
function to(n){if(transitioning)return;transitioning=true;sfx(order[n]==='bloom'?'bloom':order[n]==='finale'?'party':'tap');buzz();const s=app.querySelector('section.page');const go=()=>{step=Math.max(0,Math.min(order.length-1,n));render();if(started)playMusic();transitioning=false};if(reduce||!s)return go();s.classList.add('leave');setTimeout(go,200)}

function typeLetter(){
  const el=document.getElementById('lt'),full=d.letter+'\n\nWith love,\n'+d.sender+' 💗';if(!el)return;
  const fin=()=>{clearInterval(typeTimer);typed=true;el.textContent=full;const b=document.getElementById('lnext'),h=document.getElementById('lhint');if(b)b.hidden=false;if(h)h.textContent='';const n=document.getElementById('note');if(n)n.scrollTop=n.scrollHeight};
  if(typed||reduce){fin();return}
  const chars=[...full];let i=0;
  typeTimer=setInterval(()=>{sfx('type');i=Math.min(chars.length,i+2);el.textContent=chars.slice(0,i).join('');const n=document.getElementById('note');if(n)n.scrollTop=n.scrollHeight;if(i>=chars.length)fin()},32);
  document.getElementById('note').onclick=e=>{if(!e.target.closest('button'))fin()}}

function wire(id){
  if(id==='bloom'){const pg=app.querySelector('section.page'),t0=performance.now();
    pg.addEventListener('click',e=>{if(performance.now()-t0>3200&&!e.target.closest('button'))actions.next()})}
  if(id==='intro'){
    const el=document.getElementById('intro');let went=false;
    const open=e=>{if(went||transitioning)return;went=true;
      const r=el.getBoundingClientRect(),x=e&&e.clientX?e.clientX:r.width/2,y=e&&e.clientY?e.clientY:r.height*.45;
      unlockSound();primeMusic();buzz([14,30,14]);
      el.classList.add('opening');
      document.body.classList.add('nofade','light','cinematic');setTimeout(()=>document.body.classList.remove('nofade'),1800);
      if(reduce){to(1);return}
      /* a warm cream orb blooms from the title and floods the screen, then melts into the tree page */
      const orb=fxEl('intro-orb',`left:${r.width/2}px;top:${r.height*.45}px`);
      orb.animate([{transform:'translate(-50%,-50%) scale(.12)',opacity:0},{transform:'translate(-50%,-50%) scale(.5)',opacity:1,offset:.3},{transform:'translate(-50%,-50%) scale(1.5)',opacity:1,offset:.7},{transform:'translate(-50%,-50%) scale(1.7)',opacity:1,offset:.82},{transform:'translate(-50%,-50%) scale(1.9)',opacity:0}],{duration:1700,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).finished.then(()=>orb.remove(),()=>orb.remove());
      setTimeout(()=>{transitioning=false;if(order[step]==='intro')to(1)},780)};
    el.addEventListener('click',open);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}});
    try{el.focus({preventScroll:true})}catch{}
    return}
  if(id==='pull'){
    const bow=document.getElementById('bow'),svg=bow.querySelector('svg'),heart=document.getElementById('bigheart'),hw=document.getElementById('hw'),kick=document.getElementById('pkick'),caps=document.getElementById('pcaps');
    const gen=pullGen,live=()=>gen===pullGen&&document.body.contains(heart);
    const els={arrow:svg.querySelector('#arrowg'),aim:svg.querySelector('.aim'),string:svg.querySelector('.bstring'),bp:[...svg.querySelectorAll('.bp')],bk:[...svg.querySelectorAll('.bk')]};
    let a=0,pull=0,dragPull=0,drag=null,done=false,shooting=false,armed=false;
    const sPx=()=>bow.offsetWidth/200;
    const setPull=p=>{pull=p;drawBow(els,p);if(!done&&!reduce)app.style.transform=p>0?`scale(${1+clamp(p,0,AIM_MAX)/AIM_MAX*.018})`:''};
    const aim=()=>{const b=bow.getBoundingClientRect(),h=heart.getBoundingClientRect();if(!b.width||!h.width)return;a=clamp(Math.atan2(h.left+h.width/2-(b.left+b.width/2),-((h.top+h.height/2)-(b.top+b.height/2))),-1.05,1.05);svg.style.transform=`rotate(${a}rad)`;if(!app.style.transform){const r=app.getBoundingClientRect();app.style.transformOrigin=`${h.left+h.width/2-r.left}px ${h.top+h.height/2-r.top}px`}};
    const scr=(x,y)=>{const b=bow.getBoundingClientRect(),s=sPx(),lx=(x-100)*s,ly=(y-125)*s,c=Math.cos(a),n=Math.sin(a);return{x:b.left+b.width/2+lx*c-ly*n,y:b.top+b.height/2+lx*n+ly*c}};
    pullResize=()=>{if(!done)aim()};setPull(0);aim();requestAnimationFrame(()=>requestAnimationFrame(aim));
    const fire=async p0=>{
      if(done)return;done=true;drag=null;clearInterval(pullHintT);aim();primeMusic();buzz([14,30,14]);
      app.style.transform='';kick.style.opacity=0;caps.style.opacity=0;heart.style.animation='none';els.arrow.style.visibility='hidden';
      const s=sPx(),u={x:Math.sin(a),y:-Math.cos(a)},N0=scr(100,NOCK0+p0),hr=heart.getBoundingClientRect(),H={x:hr.left+hr.width/2,y:hr.top+hr.height/2},NE={x:H.x-u.x*74*s,y:H.y-u.y*74*s};
      const fa=document.createElement('div');fa.className='flyarrow go';
      fa.innerHTML=`<svg viewBox="-15 -100 30 300" aria-hidden="true"><defs><linearGradient id="trg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7aa6" stop-opacity=".75"/><stop offset="1" stop-color="#ff7aa6" stop-opacity="0"/></linearGradient></defs><path class="trail" d="M-1.8 4L1.8 4L.4 200Z" fill="url(#trg)"/>${ARROW}</svg>`;
      fa.style.cssText=`width:${30*s}px;height:${300*s}px;margin:${-100*s}px 0 0 ${-15*s}px;transform-origin:${15*s}px ${100*s}px`;
      document.body.append(fa);let ball=null;
      try{
        const T=(P,r)=>`translate(${P.x}px,${P.y}px) rotate(${r}rad)`,dist=Math.hypot(NE.x-N0.x,NE.y-N0.y);
        const fl=fa.animate([{transform:T(N0,a)},{transform:T(NE,a)}],{duration:reduce?10:clamp(dist/1.7,230,430),easing:'cubic-bezier(.3,.1,.8,.6)',fill:'forwards'});
        const t0=performance.now(),snap=now=>{const t=(now-t0)/1000;if(t<.45&&live()){setPull(p0*Math.exp(-14*t)*Math.cos(24*t));requestAnimationFrame(snap)}else if(live())setPull(0)};requestAnimationFrame(snap);
        await fl.finished.catch(()=>{});if(!live())return;
        /* impact: arrow sticks in the heart, hearts burst out, heart wobbles */
        fl.cancel();fa.classList.remove('go');fa.classList.add('stuck');
        Object.assign(fa.style,{position:'absolute',left:(NE.x-hr.left)+'px',top:(NE.y-hr.top)+'px',transform:`rotate(${a}rad)`});heart.append(fa);
        buzz(28);loveBurst(H.x,H.y);impactFX(H,u,hr.width*.7);
        const sg=Math.sign(u.x)||1;
        heart.animate([{transform:'translate(0,0) rotate(0) scale(1)'},{transform:`translate(${u.x*9}px,${u.y*9}px) rotate(${3.5*sg}deg) scale(1.12)`,offset:.16},{transform:`translate(${-u.x*5}px,${-u.y*5}px) rotate(${-3*sg}deg) scale(.97)`,offset:.42},{transform:`translate(${u.x*3}px,${u.y*3}px) rotate(${1.6*sg}deg) scale(1.03)`,offset:.66},{transform:'translate(0,0) rotate(0) scale(1)'}],{duration:reduce?10:560,easing:'ease-out'});
        hw.querySelector('.heartglow').animate([{opacity:1},{opacity:0}],{duration:reduce?10:1250,fill:'forwards'});
        await wait(reduce?20:300);fa.classList.add('gone');await wait(reduce?20:150);if(!live())return;
        /* the heart drops, squashes flat, turns into a ball ... */
        musicImpact();
        const hh=hr.height,landY=Math.min(Math.max(H.y+hh*.9,innerHeight*.7),innerHeight-hh*.7),fall=landY-H.y;
        await heart.animate([{transform:'translateY(0) scale(1,1)',filter:FILT+' blur(0px)'},{transform:`translateY(${fall*.5}px) scale(.95,1.08)`,filter:FILT+' blur(2.8px)',offset:.55},{transform:`translateY(${fall}px) scale(.97,1.05)`,filter:FILT+' blur(.6px)'}],{duration:reduce?10:430,easing:'cubic-bezier(.5,0,.9,.55)',fill:'forwards'}).finished.catch(()=>{});if(!live())return;
        landFX(H.x,H.y+fall+hh*.42,hr.width);
        await heart.animate([{transform:`translateY(${fall}px) scale(.97,1.05)`,filter:FILT},{transform:`translateY(${fall+hh*.2}px) scale(1.55,.5)`,filter:FILT}],{duration:reduce?10:100,easing:'ease-out',fill:'forwards'}).finished.catch(()=>{});if(!live())return;
        const cx=H.x,cy=H.y+fall+hh*.2,D=hr.width*.78;
        ball=document.createElement('div');ball.className='orbball';ball.style.cssText=`left:${cx-D/2}px;top:${cy-D/2}px;width:${D}px;height:${D}px`;document.body.append(ball);heart.style.visibility='hidden';ringAt(cx,cy,D,0,2.2,520);
        await ball.animate([{transform:'scale(1.55,.5)'},{transform:'scale(1)'}],{duration:reduce?10:170,easing:'cubic-bezier(.3,1.6,.5,1)',fill:'forwards'}).finished.catch(()=>{});await wait(reduce?10:90);if(!live())return;
        /* ... and the ball floods the screen pink, handing over to the birthday reveal */
        const R=Math.max(...[[0,0],[innerWidth,0],[0,innerHeight],[innerWidth,innerHeight]].map(([x,y])=>Math.hypot(x-cx,y-cy)));
        await ball.animate([{transform:'scale(1)'},{transform:`scale(${2*R*1.04/D})`}],{duration:reduce?10:480,easing:'cubic-bezier(.65,0,.3,1)',fill:'forwards'}).finished.catch(()=>{});
        if(live())birthdayReveal();
      }finally{setTimeout(()=>{fa.remove();ball&&ball.remove()},700)}};
    const autoShot=async()=>{if(done||shooting)return;shooting=true;primeMusic();clearInterval(pullHintT);aim();await tween(pull,82,240,setPull,live);if(live())fire(82)};
    const back=()=>tween(pull,0,220,setPull,()=>live()&&!done);
    bow.onpointerdown=e=>{if(done||shooting)return;unlockSound();primeMusic();aim();drag={x:e.clientX,y:e.clientY};dragPull=0;armed=false;bow.setPointerCapture(e.pointerId);bow.classList.add('drag')};
    bow.onpointermove=e=>{if(!drag||done||shooting)return;dragPull=clamp(((e.clientX-drag.x)*-Math.sin(a)+(e.clientY-drag.y)*Math.cos(a))/sPx(),0,AIM_MAX);setPull(dragPull);if(dragPull>=46&&!armed){armed=true;buzz(8)}};
    bow.onpointercancel=()=>{if(!drag)return;drag=null;bow.classList.remove('drag');back()};
    bow.onpointerup=e=>{if(!drag)return;const dp=dragPull;drag=null;bow.classList.remove('drag');try{bow.releasePointerCapture(e.pointerId)}catch{}if(dp>=46){primeMusic();fire(dp)}else if(dp<8){primeMusic();autoShot()}else back()};
    bow.onclick=e=>{if(e.detail===0)autoShot()};
    if(!reduce){const ok=()=>!done&&!drag&&!shooting&&live(),hint=async()=>{if(!ok())return;await tween(0,34,460,setPull,ok);if(ok())await tween(34,0,420,setPull,ok)};pullHintT=setInterval(hint,3400);setTimeout(hint,900)}}
  if(id==='cake'){
    const ck=document.getElementById('cake');
    if(ck&&cake===0){const blow=()=>actions.blow();ck.onclick=blow;ck.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')blow()}}
    if(ck&&cake===1){let x0=null,w=ck.offsetWidth;const kn=document.getElementById('knife'),cl=document.getElementById('cutline');
      ck.onpointerdown=e=>{x0=e.clientX;ck.setPointerCapture(e.pointerId);kn.style.opacity=1;kn.style.left=(e.clientX-ck.getBoundingClientRect().left)+'px'};
      ck.onpointermove=e=>{if(x0===null)return;const r=ck.getBoundingClientRect();kn.style.left=(e.clientX-r.left)+'px';const p=Math.min(1,Math.abs(e.clientX-x0)/(w*.55));kn.style.top=(p*130)+'px';cl.style.height=(p*150)+'px';if(p>=1){x0=null;actions.cut()}};
      ck.onpointerup=()=>{if(x0!==null){x0=null;kn.style.opacity=0;cl.style.height=0;kn.style.top=0}}}}
  if(id==='memories'){const el=document.getElementById('photo');
    if(el&&d.photos.length>1){let x=0;el.ontouchstart=e=>x=e.touches[0].clientX;el.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>30)go(dx<0?1:-1)}}}
  if(id==='letter'&&!letterOpen){const env=document.getElementById('env');
    const open=()=>{if(letterOpen)return;letterOpen=true;sfx('letter');buzz([15,30,15]);env.classList.add('open');sparkles(env.getBoundingClientRect().left+env.offsetWidth/2,env.getBoundingClientRect().top+40,12);setTimeout(()=>render(),reduce?10:900)};
    env.onclick=open;env.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')open()}}
}
function birthdayReveal(){
  const word=w=>[...w].map((c,i)=>`<rv-l><rv-c style="--i:${i}">${c}</rv-c></rv-l>`).join('');
  const who=d.name&&d.name!==defaults.name?esc(d.name):'someone worth celebrating';
  const overlay=document.createElement('div');overlay.className='birthday-reveal';overlay.setAttribute('role','status');
  overlay.innerHTML=`<div class="rv-grid" aria-hidden="true"></div><div class="rv-vig" aria-hidden="true"></div><div class="rv-bar t" aria-hidden="true"></div><div class="rv-bar b" aria-hidden="true"></div><div class="reveal-copy"><p class="rv-kick">make a wish…</p><h1 class="rv-title" aria-label="Happy Birthday"><rv-w aria-hidden="true">${word('Happy')}</rv-w><rv-w class="w2" aria-hidden="true">${word('Birthday')}</rv-w></h1><svg class="rv-swoosh" viewBox="0 0 240 20" aria-hidden="true"><path d="M6 13C50 4 120 3 234 9" pathLength="1"/></svg><p class="rv-sub">to ${who}</p></div><div class="rv-flash" aria-hidden="true"></div>`;
  document.body.append(overlay);let finished=false,timer;
  /* gold light burst washes the title out, the scene swaps underneath, then the light fades off the growing tree */
  const finish=()=>{if(finished)return;finished=true;clearTimeout(timer);
    if(reduce){overlay.remove();to(step+1);return}
    overlay.classList.add('flash');buzz([12,50,24]);
    setTimeout(()=>to(step+1),400);
    setTimeout(()=>overlay.classList.add('out'),700);
    setTimeout(()=>overlay.remove(),1800)};
  timer=setTimeout(finish,reduce?50:2200);
}
function go(dir){sfx('photo');photo=(photo+dir+d.photos.length)%d.photos.length;render(false)}
const actions={
  next(){to(step+1)},back(){to(step-1)},
  blow(){if(cake!==0)return;cake=1;sfx('blow');buzz(15);confetti(30);const c=document.getElementById('cake');if(c){c.classList.remove('lit');c.classList.add('blown');const r=c.getBoundingClientRect();sparkles(r.left+r.width/2,r.top+30,10)}setTimeout(()=>render(false),500)},
  cut(){if(cake!==1)return;cake=2;sfx('cut');buzz([20,30,20]);const c=document.getElementById('cake');if(c)c.classList.add('cut');confetti(60);setTimeout(()=>render(false),900)},
  mic:async()=>{try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),ac=new AudioContext(),an=ac.createAnalyser(),src=ac.createMediaStreamSource(s);an.fftSize=256;src.connect(an);const buf=new Uint8Array(an.frequencyBinCount);let hits=0;const stop=()=>{s.getTracks().forEach(t=>t.stop());ac.close()};const loop=()=>{if(cake!==0){stop();return}an.getByteTimeDomainData(buf);let m=0;for(const v of buf)m=Math.max(m,Math.abs(v-128));hits=m>60?hits+1:0;if(hits>6){stop();actions.blow()}else requestAnimationFrame(loop)};loop()}catch{actions.blow()}},
  pop(t){const i=+t.dataset.i;if(t.disabled||popped.includes(i))return;t.disabled=true;sfx('pop');t.classList.add('pop');buzz(10);setTimeout(()=>{popped.push(i);confetti(25);render(false)},280)},
  prev(){go(-1)},nxt(){go(1)},party(){sfx('party');confetti(70)},
  replay(){popped=[];cake=-1;letterOpen=false;typed=false;photo=0;to(0)}
};
app.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t&&actions[t.dataset.a])actions[t.dataset.a](t)});
document.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'&&step>0&&!e.target.closest('video'))to(step-1)});

/* Original cinematic sound design, separate from selected background music. */
let soundCtx=null, soundBus=null, lastTick=0, lastDrag=0, soundQueue=[];
function unlockSound(){if(muted)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!soundCtx){soundCtx=new C();soundBus=soundCtx.createDynamicsCompressor();soundBus.threshold.value=-18;soundBus.connect(soundCtx.destination)}if(soundCtx.state!=='running')soundCtx.resume().then(()=>{const q=soundQueue.splice(0);if(!muted)q.forEach(k=>playEffect(k))}).catch(()=>{})}catch{}}
function tone(freq,delay=0,dur=.18,vol=.045,end=freq,type='sine'){
 if(muted||!soundCtx||soundCtx.state!=='running'||document.hidden)return;
 const t=soundCtx.currentTime+delay,o=soundCtx.createOscillator(),g=soundCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.018,dur/3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(soundBus);o.start(t);o.stop(t+dur+.02);o.onended=()=>{o.disconnect();g.disconnect()};
}
function noise(dur=.12,vol=.035,filter=1500,delay=0,end=filter){if(muted||!soundCtx||soundCtx.state!=='running'||document.hidden)return;const t=soundCtx.currentTime+delay,b=soundCtx.createBuffer(1,Math.ceil(soundCtx.sampleRate*dur),soundCtx.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1);const n=soundCtx.createBufferSource(),f=soundCtx.createBiquadFilter(),g=soundCtx.createGain();n.buffer=b;f.type='bandpass';f.Q.value=.7;f.frequency.setValueAtTime(filter,t);f.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.025,dur/3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(f);f.connect(g);g.connect(soundBus);n.start(t);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect()}}
function bell(f,t=0,v=.045,d=.65){tone(f,t,d,v);tone(f*2.01,t,d*.65,v*.22);tone(f*3.98,t,d*.4,v*.09)}
function sfx(kind){if(muted||document.hidden)return;if(kind==='reveal'||(kind==='bloom'&&audio&&(!audio.paused||decodedSource)))return;unlockSound();if(!soundCtx)return;if(soundCtx.state!=='running'){if(kind!=='type'&&kind!=='drag'&&soundQueue.length<4)soundQueue.push(kind);return}playEffect(kind)}
function playEffect(kind){switch(kind){
 case 'drag':if(performance.now()-lastDrag>90){lastDrag=performance.now();tone(220,0,.09,.025,340,'triangle')}break;
 case 'pull':noise(.48,.19,420,0,6500);tone(170,0,.48,.065,1050,'triangle');break;
 case 'impact':noise(.24,.15,3200,0,900);tone(115,0,.32,.11,45);bell(1174,0,.05);bell(1760,.07,.035);break;
 case 'reveal':[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>bell(f,i*.12,.055,1.15));noise(.85,.08,700,0,5000);break;
 case 'bloom':[784,988,1175,1568,1976,2349].forEach((f,i)=>bell(f,i*.11,.035,.8));break;
 case 'party':[523,784,1047,1319,1568].forEach((f,i)=>bell(f,i*.10,.055,.95));noise(.45,.1,2800);break;
 case 'pop':noise(.11,.25,2800,0,500);tone(240,0,.12,.11,55);break;
 case 'blow':noise(.55,.16,1000,0,2100);bell(880,.42,.035);break;
 case 'cut':noise(.28,.12,3500,0,1100);bell(880,.2,.035);break;
 case 'letter':noise(.22,.11,3200,0,1700);noise(.18,.07,2400,.19,4000);bell(1047,.3,.035);break;
 case 'photo':noise(.06,.1,4000);noise(.04,.06,2300,.075);break;
 case 'type':if(performance.now()-lastTick>110){lastTick=performance.now();noise(.035,.055,2400);tone(370,0,.035,.012,190)}break;
 default:bell(740,0,.027,.22);
}}
addEventListener('pointerdown',unlockSound,{passive:true});addEventListener('keydown',unlockSound);

/* ---------- Background music (admin-curated). Starts on first tap: browsers block autoplay. ---------- */
let musicGain=null, decodedSong=null, decodedSource=null, musicReady=null;
let audio=null,muted=false,started=false,mbtn=null,musicStatus=null,musicEvents=null,impactReached=false;
function initMusic(song){
  musicEvents?.abort();musicEvents=new AbortController();const signal=musicEvents.signal;
  if(audio){audio.pause();audio=null}musicGain=null;try{decodedSource?.stop()}catch{}decodedSource=null;decodedSong=null;musicReady=null;mbtn?.remove();musicStatus?.remove();started=false;muted=false;impactReached=false;
  const url=typeof song==='string'?song:song?.url;
  if(typeof url==='string'){try{const u=new URL(url,location.href);if(u.protocol==='https:'||u.origin===location.origin){audio=new Audio();audio.crossOrigin="anonymous";audio.src=u.href;audio.loop=true;audio.volume=.55;audio.preload='auto';}}catch{}}
  mbtn=document.createElement('button');mbtn.type='button';mbtn.className='mute';
  musicStatus=document.createElement('span');musicStatus.className='music-status';musicStatus.setAttribute('role','status');musicStatus.hidden=true;
  const paint=()=>{mbtn.innerHTML=`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>${muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>'}</svg>`;mbtn.setAttribute('aria-label',muted?'Unmute sound':'Mute sound');mbtn.setAttribute('aria-pressed',String(muted));mbtn.title=muted?'Enable sound':'Mute sound and music'};paint();
  mbtn.onclick=()=>{if(!muted&&audio&&impactReached&&!decodedSource&&(audio.paused||audio.muted)){unlockSound();playMusic();return}muted=!muted;paint();if(muted){soundQueue=[];audio?.pause();if(musicGain)musicGain.gain.value=0;soundCtx?.suspend().catch(()=>{});musicStatus.hidden=true}else{unlockSound();if(impactReached)playMusic();else primeMusic();sfx('tap')}};
  document.body.append(mbtn,musicStatus);
  if(audio){audio.addEventListener('error',()=>{}, {signal});audio.addEventListener('playing',()=>{if(impactReached)musicStatus.hidden=true},{signal});}
  /* Any tap/release starts the song (pointerdown is skipped: iOS does not count it as a gesture) */
  /* Music starts only at the arrow impact (musicImpact); taps on later pages no longer start it. */
  audio?.load();
  if(audio){const current=audio;musicReady=fetch(current.src,{signal}).then(r=>{if(!r.ok)throw Error('Song download failed');return r.arrayBuffer()}).then(async bytes=>{const C=window.AudioContext||window.webkitAudioContext;if(!C)return; if(!soundCtx){soundCtx=new C();soundBus=soundCtx.createDynamicsCompressor();soundBus.threshold.value=-18;soundBus.connect(soundCtx.destination)}const buffer=await soundCtx.decodeAudioData(bytes);if(audio===current)decodedSong=buffer;}).catch(()=>{});}

}
function showMusicStatus(message){console.warn(message);}
function primeMusic(){
  if(!audio||muted||impactReached)return;
  unlockSound();
  if(decodedSong)return;
  audio.muted=false;audio.volume=0;
  audio.play().catch(()=>{});
}
function musicImpact(){
  if(impactReached)return;
  impactReached=true;
  if(!audio||muted)return;
  try{audio.currentTime=0}catch{}
  playMusic();
}
function playMusic(){
  if(!impactReached||!audio||muted||[...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended))return;
  unlockSound();
  if(decodedSource){if(musicGain)musicGain.gain.value=.55;started=true;return;}
  if(decodedSong&&soundCtx&&!started){
    try{audio.pause();decodedSource=soundCtx.createBufferSource();decodedSource.buffer=decodedSong;decodedSource.loop=true;musicGain=soundCtx.createGain();musicGain.gain.value=.55;decodedSource.connect(musicGain);musicGain.connect(soundCtx.destination);decodedSource.start();started=true;return;}catch(e){decodedSource=null;console.warn(e);}
  }
  const current=audio;current.muted=false;current.volume=.55;
  current.play().then(()=>{if(audio===current)started=true}).catch(e=>console.warn('Music playback:',e));
}
document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO'&&audio){audio.pause();if(musicGain)musicGain.gain.value=0}},true);
for(const ev of['pause','ended'])document.addEventListener(ev,e=>{if(e.target.tagName==='VIDEO'&&started)playMusic()},true);

/* ---------- Start-up: locked by time, locked by PIN, or open ---------- */
function begin(src){merge(src);buildOrder();step=0;popped=[];cake=-1;letterOpen=false;typed=false;photo=0;render();initMusic(src&&src.song)}
function lockScreen(){const t=Date.parse(gift.unlockAt),n=esc(gift.name||'you');bar.style.width='0';document.body.classList.remove('light');
  const tick=()=>{const s=Math.max(0,Math.floor((t-Date.now())/1000));if(!s){location.reload();return}const p=x=>String(x).padStart(2,'0');
    app.innerHTML=`<section class="page"><div class="heart">🕛</div><h1>Not yet, ${n}…</h1><p>Your surprise opens at midnight.</p><h2 style="font-variant-numeric:tabular-nums">${Math.floor(s/86400)?Math.floor(s/86400)+'d ':''}${p(Math.floor(s%86400/3600))}:${p(Math.floor(s%3600/60))}:${p(s%60)}</h2><p><small>Come back when the clock strikes twelve ✨</small></p></section>`};
  tick();setInterval(tick,1000)}
function pinScreen(){
  const len=gift.len===6?6:4;bar.style.width='0';document.body.classList.add('light');
  app.innerHTML=`<section class="page pin"><div class="lockenv"><div class="flap"></div><div class="pocket"></div><b>🔒</b></div><p class="kicker caps">a private gift</p><h2 class="script2">For ${esc(gift.name)}</h2>
  <p>${esc(gift.sender)} locked this gift. Enter the ${len}-digit PIN to open it.</p>
  <form id="pf" autocomplete="off"><div class="digits" id="digits">${Array.from({length:len},()=>'<i></i>').join('')}</div><input id="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="${len}" autocomplete="one-time-code" aria-label="${len}-digit PIN" autofocus>
  <p class="err" id="perr" role="alert"></p>${gift.hint?`<p class="hintline">Hint: ${esc(gift.hint)}</p>`:''}<button class="cta" id="pgo" disabled>Open the gift</button></form><p><small>Ask ${esc(gift.sender)} if you do not have it.</small></p></section>`;
  const inp=document.getElementById('pin'),boxes=[...document.querySelectorAll('#digits i')],err=document.getElementById('perr'),go=document.getElementById('pgo');let busy=false;
  const paint=()=>{boxes.forEach((b,i)=>{b.textContent=inp.value[i]?'●':'';b.classList.toggle('on',i===inp.value.length)});go.disabled=inp.value.length!==len};
  inp.oninput=()=>{inp.value=inp.value.replace(/\D/g,'').slice(0,len);err.textContent='';paint();if(inp.value.length===len)submit()};
  document.getElementById('digits').onclick=()=>inp.focus();
  async function submit(e){if(e)e.preventDefault();if(busy||inp.value.length!==len)return;busy=true;go.disabled=true;
    try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:gift.id,pin:inp.value})}),j=await r.json().catch(()=>({}));
      if(!r.ok){err.textContent=j.error||'Could not open the gift';buzz([30,40,30]);boxes.forEach(b=>{b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')});inp.value='';paint();busy=false;return}
      begin(j)}
    catch{err.textContent='No connection. Try again.';busy=false;paint()}}
  document.getElementById('pf').onsubmit=submit;paint();setTimeout(()=>inp.focus(),50)}

if(isPreview){
  addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.preview){d={...defaults};begin(e.data.preview)}});
  d={...defaults};buildOrder();render()
}else if(gift&&gift.locked)lockScreen();
else if(gift&&gift.pinRequired)pinScreen();
else begin(gift&&typeof gift==='object'?gift:null);
