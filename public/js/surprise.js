// LoveNote gift experience. Pages: pull -> bloom -> cake -> balloons -> memories -> letter -> video -> finale.
const defaults={name:'Birthday Star',sender:'Someone special',age:'',cake:'strawberry',captions:[],photos:[],video:'',voice:'',
  reasons:['You make ordinary days feel special','Your smile makes everything brighter','You make the world kinder','You are always worth celebrating','Life is better with you in it'],
  letter:'Wishing you a day filled with love, happiness and beautiful moments. May this year bring you endless reasons to smile and all the success you deserve. Never stop being yourself. Happy birthday! 💗'};
const COLORS=['#e99ab3','#e8bb52','#a693dd','#58c7b5','#eb947a'];
const CAKE_INTERACTIVE=true; // true: tap the flame to blow it out, then swipe to cut. false: exactly like the reference (make a wish, then tap anywhere to continue)
const CAKES={
  chocolate:{base:'#6a4031',top:'#8a5a47',ice:'#8a5a47',fill:'#2d160e',crumb:'#a07058',candle:'#ffedc4',stripe:'#e3b255',dot:['#ffd36c','#ff8fb0','#9fe3d6'],garnish:'gold'},
  strawberry:{base:'#e8abc4',top:'#f8e3ea',ice:'#fff',fill:'#c95f8c',crumb:'#c27594',candle:'#fff6f9',stripe:'#ff7aa8',dot:['#ff5d8f','#ffd36c','#8f7bff'],garnish:'berry'},
  vanilla:{base:'#eed990',top:'#fcf3cf',ice:'#fff',fill:'#d1a944',crumb:'#c8a44f',candle:'#fffaf0',stripe:'#f0b84e',dot:['#ff8a65','#ff5d8f','#7fd1c4'],garnish:'pearl'}};
function flavorKey(v){const t=String(v||'').toLowerCase();return/choc|midnight|cocoa|dark/.test(t)?'chocolate':/straw|blush|berry|pink|rose/.test(t)?'strawberry':/van|gold|cream/.test(t)?'vanilla':''}
const gift=window.__LOVE_GIFT__,isPreview=new URLSearchParams(location.search).get('preview')==='1';
let d={...defaults},order=[],step=0,popped=[],photo=0,cake=-1,letterOpen=false,typed=false,typeTimer=0;
const app=document.getElementById('app'),stars=document.getElementById('stars');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Pinch is a browser gesture, not a bow pull, cake cut or photo swipe. */
let giftPinching=false,giftGestureUntil=0;
const giftZoomed=()=> (window.visualViewport?.scale||1)>1.015;
function syncGiftZoom(){document.body.classList.toggle('gift-zoomed',giftZoomed());}
function cancelGiftDrag(){
  const bow=document.getElementById('bow'),cakeEl=document.getElementById('cake');
  if(bow&&bow.onpointercancel)bow.onpointercancel();
  if(cakeEl&&cakeEl.onpointercancel)cakeEl.onpointercancel();
}
window.visualViewport?.addEventListener('resize',()=>{syncGiftZoom();if(giftZoomed())cancelGiftDrag();},{passive:true});
syncGiftZoom();
document.addEventListener('touchstart',e=>{if(e.touches.length>1){giftPinching=true;giftGestureUntil=Date.now()+400;cancelGiftDrag();}},{capture:true,passive:true});
function giftTouchEnd(e){if(giftPinching){giftGestureUntil=Date.now()+400;if(!e.touches.length)giftPinching=false;}}
document.addEventListener('touchend',giftTouchEnd,{capture:true,passive:true});
document.addEventListener('touchcancel',giftTouchEnd,{capture:true,passive:true});
document.addEventListener('click',e=>{if(e.detail!==0&&(giftPinching||Date.now()<giftGestureUntil)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
const giftDragBlocked=()=>giftPinching||giftZoomed();

const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n||12)}catch{}};
function merge(src){if(!src||typeof src!=='object')return;
  for(const k of['name','sender','age','letter','video','cake'])if(typeof src[k]==='string'&&src[k])d[k]=src[k];
  try{const u=new URL(src.voice||'',location.origin);d.voice=src.voice&&(u.protocol==='https:'||u.origin===location.origin||isPreview&&u.protocol==='blob:')?u.href:''}catch{d.voice=''}
  for(const k of['photos','reasons','captions'])if(Array.isArray(src[k])&&src[k].every(x=>typeof x==='string')&&(k!=='reasons'||src[k].length))d[k]=src[k];
  const fk=flavorKey(src.cake||src.flavor||src.flavour||src.cakeFlavor||src.cakeFlavour);if(fk)d.cake=fk;
  if(!CAKES[d.cake])d.cake=flavorKey(d.cake)||'strawberry'}
if(!reduce)for(let i=0;i<14;i++){const s=document.createElement('span');s.className='star';s.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*100}%;width:${2+Math.random()*3}px;height:${2+Math.random()*3}px;animation-delay:${Math.random()*3}s`;stars.append(s)}

/* ---------- FX engine: ONE canvas for every particle (confetti, sparkles, ambient). Runs only while something is alive. ---------- */
const fx=document.getElementById('fx'),fc=fx.getContext('2d');let FW=0,FH=0,fdpr=1,parts=[],fraf=0,flast=0,ambient=null,ambAcc=0;
function sizeFx(){fdpr=Math.min(devicePixelRatio||1,1.75,Math.sqrt(4500000/Math.max(1,innerWidth*innerHeight)));FW=innerWidth;FH=innerHeight;const w=Math.round(FW*fdpr),h=Math.round(FH*fdpr);if(fx.width!==w)fx.width=w;if(fx.height!==h)fx.height=h}
let fxResizeFrame=0;sizeFx();addEventListener('resize',()=>{if(!fxResizeFrame)fxResizeFrame=requestAnimationFrame(()=>{fxResizeFrame=0;sizeFx()})},{passive:true});
const mk=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
const heartPath=(g,cx,cy,r)=>{g.beginPath();g.moveTo(cx,cy+r*.9);g.bezierCurveTo(cx-r*1.7,cy-r*.1,cx-r*.9,cy-r*1.35,cx,cy-r*.45);g.bezierCurveTo(cx+r*.9,cy-r*1.35,cx+r*1.7,cy-r*.1,cx,cy+r*.9);g.closePath()};
const heartSprite=(col,hi='#fff')=>mk(64,64,(g,w,h)=>{const gr=g.createRadialGradient(24,22,2,32,34,34);gr.addColorStop(0,lighten(col,.45));gr.addColorStop(.5,col);gr.addColorStop(1,lighten(col,-.28));heartPath(g,32,32,20);g.fillStyle=gr;g.fill();
  g.save();g.clip();g.beginPath();g.ellipse(23,20,8,4.6,-.55,0,6.3);g.fillStyle=hi;g.globalAlpha=.6;g.fill();g.restore()});
function lighten(hex,a){const n=parseInt(hex.slice(1),16),c=i=>{let v=n>>i&255;v=a>0?v+(255-v)*a:v*(1+a);return Math.max(0,Math.min(255,v|0))};return`rgb(${c(16)},${c(8)},${c(0)})`}
const HC=['#ff6f9c','#ff8fb0','#ffb347','#ffd36c','#f45b8d','#ff8a65','#ff5d8f'];const HS=HC.map(c=>heartSprite(c));
const STAR=mk(40,40,(g)=>{const gr=g.createRadialGradient(20,20,0,20,20,20);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'#ffe9a8cc');gr.addColorStop(1,'#ffe9a800');g.fillStyle=gr;g.fillRect(0,0,40,40);g.fillStyle='#fff';g.beginPath();for(let i=0;i<8;i++){const r=i%2?2.2:12,a=i*Math.PI/4-Math.PI/2;g.lineTo(20+Math.cos(a)*r,20+Math.sin(a)*r)}g.closePath();g.fill()});
const BOKEH=mk(64,64,g=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#ffffffcc');gr.addColorStop(.55,'#ffd9e6aa');gr.addColorStop(.85,'#ffc2d855');gr.addColorStop(1,'#ffc2d800');g.fillStyle=gr;g.fillRect(0,0,64,64)});
const CONF=['#ff779d','#ffd36c','#80dfd2','#ffb27a','#c5a6ff'];
const DOT=CONF.map(c=>mk(32,32,(g)=>{const gr=g.createRadialGradient(11,10,1,16,16,16);gr.addColorStop(0,lighten(c,.5));gr.addColorStop(.55,c);gr.addColorStop(1,lighten(c,-.16));g.fillStyle=gr;g.beginPath();g.arc(16,16,15,0,6.283);g.fill()}));
const rnd=(a,b)=>a+Math.random()*(b-a);
function addP(p){if(parts.length>=220)parts.shift();parts.push(p);if(!fraf&&!document.hidden){flast=performance.now();fraf=requestAnimationFrame(ftick)}}
function ftick(t){if(document.hidden){fraf=0;return}const dt=Math.max(0,Math.min(3,(t-flast)/16.67));flast=t;fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,fx.width,fx.height);fc.scale(fdpr,fdpr);
  if(ambient){ambAcc+=dt*ambient.rate;while(ambAcc>=1){ambAcc--;ambient.spawn()}}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.age+=dt;if(p.age>=p.life||p.y>FH+30||p.y<-60){parts.splice(i,1);continue}
    p.vy+=p.g*dt;p.vx*=p.drag**dt;p.vy*=p.drag**dt;p.x+=(p.vx+Math.sin((p.age+p.ph)*p.sw)*p.sa)*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
    const k=p.age/p.life,a=p.alpha*(k<.12?k/.12:k>.7?(1-k)/.3:1);if(a<=.01)continue;fc.globalAlpha=a;fc.setTransform(fdpr,0,0,fdpr,0,0);fc.translate(p.x,p.y);fc.rotate(p.rot);
    if(p.kind==='h'||p.kind==='d')fc.drawImage(p.img,-p.s/2,-p.s/2,p.s,p.s);else if(p.kind==='o'){fc.fillStyle=p.col;fc.beginPath();fc.arc(0,0,p.s/2,0,6.283);fc.fill()}else if(p.kind==='s')fc.drawImage(STAR,-p.s/2,-p.s/2,p.s,p.s);else if(p.kind==='b')fc.drawImage(BOKEH,-p.s/2,-p.s/2,p.s,p.s);
    else{fc.fillStyle=p.col;fc.fillRect(-p.s/2,-p.s/4,p.s,p.s/2)}}
  fc.globalAlpha=1;if(parts.length||ambient)fraf=requestAnimationFrame(ftick);else{fraf=0;fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,fx.width,fx.height)}}
const base=o=>({x:0,y:0,vx:0,vy:0,g:0,drag:1,rot:0,vr:0,sw:0,sa:0,ph:Math.random()*6,age:0,life:200,alpha:1,s:12,kind:'r',...o});
function confetti(n=70,glyphs){if(reduce)return;for(let i=0;i<n;i++){const k=i%3,hearts=glyphs&&glyphs.length===1;
  addP(base({x:rnd(0,FW),y:rnd(-120,-10),vy:rnd(1.2,2.8),vx:rnd(-.4,.4),g:.004,sw:rnd(.03,.07),sa:rnd(.2,.9),rot:rnd(0,6),vr:rnd(-.08,.08),life:rnd(200,340),s:hearts||k===0?rnd(10,18):k===1?rnd(8,13):rnd(7,11),kind:hearts||k===0?'h':k===1?'s':'r',img:HS[i%HS.length],col:CONF[i%CONF.length]}))}}
function balloonBurst(x,y,i){if(reduce)return;for(let n=0;n<15;n++){const a=rnd(0,Math.PI*2),v=rnd(1.7,5.5);addP(base({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.7,g:.08,drag:.955,kind:n%5===0?'s':'d',img:DOT[(i+n)%DOT.length],s:rnd(5,12),life:rnd(27,49),alpha:.92}))}}
function sparkles(x,y,n=14){if(reduce)return;for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(2,6.5);addP(base({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.2,g:.07,drag:.955,kind:i%3?'s':'h',img:HS[i%HS.length],s:rnd(12,24),life:rnd(34,56),rot:rnd(0,6),vr:rnd(-.1,.1)}))}}
function lightBurst(x,y){if(reduce)return;for(let i=0;i<34;i++){const a=rnd(-Math.PI*.96,-Math.PI*.04),v=rnd(1.8,5.4);addP(base({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.045,drag:.965,kind:'d',img:DOT[i%DOT.length],s:rnd(7,17),life:rnd(70,130),alpha:.92,sw:.05,sa:.15}))}
  for(let i=0;i<10;i++){const a=rnd(0,6.28),v=rnd(1,3.2);addP(base({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.8,g:.02,drag:.96,kind:'s',s:rnd(10,20),life:rnd(40,70)}))}}
function setAmbient(kind){ambient=null;ambAcc=0;if(reduce||!kind)return;
  if(kind==='rise')ambient={rate:.05,spawn:()=>addP(base({x:rnd(10,FW-10),y:FH+10,vy:rnd(-1.5,-.8),sw:rnd(.02,.04),sa:rnd(.2,.6),kind:'h',img:HS[Math.random()*HS.length|0],s:rnd(8,16),life:rnd(260,420),alpha:rnd(.35,.7),rot:rnd(-.5,.5)}))};
  if(kind==='petals')ambient={rate:.06,spawn:()=>addP(base({x:rnd(0,FW),y:-12,vy:rnd(.5,1.1),vx:rnd(-.2,.2),sw:rnd(.02,.05),sa:rnd(.3,.8),kind:'h',img:HS[Math.random()*HS.length|0],s:rnd(7,13),life:rnd(420,640),alpha:rnd(.45,.8),rot:rnd(-1,1),vr:rnd(-.02,.02)}))};
  if(kind==='paper')ambient={rate:.06,spawn:()=>{const k=Math.random()<.62;addP(base({x:rnd(0,FW),y:-14,vy:rnd(.7,1.5),vx:rnd(-.25,.25),sw:rnd(.02,.06),sa:rnd(.2,.7),rot:rnd(0,6),vr:rnd(-.06,.06),life:rnd(360,620),alpha:rnd(.55,.9),kind:k?'r':'o',s:k?rnd(7,12):rnd(4,8),col:CONF[Math.random()*CONF.length|0]}))}};
  if(kind==='glints')ambient={rate:.035,spawn:()=>addP(base({x:rnd(0,FW),y:rnd(FH*.1,FH*.95),vy:rnd(-.25,-.05),kind:'s',s:rnd(8,18),life:rnd(90,170),alpha:rnd(.4,.9),sw:.05,sa:.1}))};
  if(kind==='bokeh'){const bk=y=>base({x:rnd(0,FW),y,vy:rnd(-.55,-.2),vx:rnd(-.15,.15),sw:rnd(.01,.02),sa:rnd(.1,.3),kind:'b',s:rnd(18,72),life:rnd(380,620),alpha:rnd(.16,.38)});
    ambient={rate:.03,spawn:()=>addP(bk(FH+40))};for(let i=0;i<14;i++){const q=bk(rnd(0,FH));q.age=rnd(0,q.life*.6);addP(q)}}
  if(ambient&&!fraf&&!document.hidden){flast=performance.now();fraf=requestAnimationFrame(ftick)}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(fraf)cancelAnimationFrame(fraf);fraf=0}else if(!fraf&&(parts.length||ambient)){flast=performance.now();fraf=requestAnimationFrame(ftick)}});

/* ---------- Cinematic heart tree growth: curved trunk, animated branches, dense glossy 3D heart canopy, falling hearts ---------- */
let treeRaf=0,leafSprites=null,treeResize=null;
function stopTree(){cancelAnimationFrame(treeRaf);treeRaf=0;if(treeResize){removeEventListener('resize',treeResize);treeResize=null}}
function startTree(cv){
  stopTree();
  const ctx=cv.getContext('2d');let raf=0;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const ease=v=>{v=clamp(v);return v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2};
  const backOut=v=>{v=clamp(v);const c=.65;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
  let seed=89123;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  /* ---- glossy heart sprites: rendered once, drawn many times (cheap) ---- */
  const SP=144,HW=119; // sprite size, width of the heart body inside the sprite
  const heartP=()=>{const p=new Path2D();p.moveTo(0,20);p.bezierCurveTo(-31,2,-29,-19,-14,-20);p.bezierCurveTo(-5,-21,0,-12,0,-7);p.bezierCurveTo(4,-19,17,-24,24,-13);p.bezierCurveTo(34,2,19,14,0,20);p.closePath();return p};
  const makeSprite=hex=>{const c=document.createElement('canvas');c.width=c.height=SP;const g=c.getContext('2d'),P=heartP(),s=2.05;
    g.translate(SP/2-2.5*s,SP/2+2*s);g.scale(s,s);
    // 1) soft contact shadow, offset down-right like the reference
    g.save();g.shadowColor='rgba(168,34,92,.42)';g.shadowBlur=11;g.shadowOffsetX=2.5;g.shadowOffsetY=5.5;g.fillStyle=hex;g.fill(P);g.restore();
    // 2) satin body gradient (light top-left, deep bottom-right)
    const body=g.createLinearGradient(-20,-24,22,24);body.addColorStop(0,lighten(hex,.46));body.addColorStop(.32,lighten(hex,.12));body.addColorStop(.62,hex);body.addColorStop(1,lighten(hex,-.3));g.fillStyle=body;g.fill(P);
    g.save();g.clip(P);
    // 3) volume: darker core shade at the rim, warm bounce light low on the right
    const rim=g.createRadialGradient(3,-3,8,3,-2,31);rim.addColorStop(0,'rgba(120,8,60,0)');rim.addColorStop(.72,'rgba(120,8,60,0)');rim.addColorStop(1,'rgba(120,8,60,.34)');g.fillStyle=rim;g.fillRect(-40,-40,80,80);
    const bounce=g.createRadialGradient(12,16,0,12,16,16);bounce.addColorStop(0,'rgba(255,220,200,.34)');bounce.addColorStop(1,'rgba(255,220,200,0)');g.fillStyle=bounce;g.fillRect(-40,-40,80,80);
    // 4) clean upper-edge catch light
    const edge=g.createLinearGradient(-26,-22,10,-4);edge.addColorStop(0,'rgba(255,255,255,.75)');edge.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=edge;g.lineWidth=2.2;g.stroke(P);
    // 5) specular: big soft oval + pin dot + faint twin on the right lobe
    const sp=g.createLinearGradient(-16,-16,-4,-9);sp.addColorStop(0,'rgba(255,255,255,.98)');sp.addColorStop(1,'rgba(255,255,255,.55)');
    g.fillStyle=sp;g.beginPath();g.ellipse(-9.5,-12.5,7.4,3.9,-.5,0,Math.PI*2);g.fill();
    g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.ellipse(-16.2,-7.2,2.2,1.4,-.55,0,Math.PI*2);g.fill();
    g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(13.5,-15.5,4.2,2.2,.42,0,Math.PI*2);g.fill();
    g.restore();return c};
  const PALS=['#f2649a','#f2649a','#f2649a','#ff8db6','#ff8db6','#ff8db6','#e8458a','#e8458a','#c93480','#ee3f6b','#f79a6e','#f79a6e','#ff8a65','#f6c453','#f6c453','#ffd86e','#ffc3d8','#ffd0c0'];
  const FALLC=['#b3202f','#c0392b','#a61c3c','#d34a5c','#ffc9d6','#ffd6b8'];
  if(!leafSprites){leafSprites={};for(const h of new Set([...PALS,...FALLC]))leafSprites[h]=makeSprite(h)}
  const GLINT=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.translate(48,48);
    const halo=g.createRadialGradient(0,0,0,0,0,40);halo.addColorStop(0,'rgba(255,255,255,.95)');halo.addColorStop(.25,'rgba(255,238,210,.5)');halo.addColorStop(1,'rgba(255,238,210,0)');g.fillStyle=halo;g.fillRect(-48,-48,96,96);
    g.fillStyle='#fff';for(const r of[0,Math.PI/2]){g.save();g.rotate(r);g.beginPath();g.moveTo(-34,0);g.quadraticCurveTo(-3,-2.6,0,-34);g.quadraticCurveTo(3,-2.6,34,0);g.quadraticCurveTo(3,2.6,0,34);g.quadraticCurveTo(-3,2.6,-34,0);g.fill();g.restore()}
    g.save();g.rotate(Math.PI/4);g.globalAlpha=.55;g.beginPath();g.moveTo(-15,0);g.quadraticCurveTo(-1.5,-1.5,0,-15);g.quadraticCurveTo(1.5,-1.5,15,0);g.quadraticCurveTo(1.5,1.5,0,15);g.quadraticCurveTo(-1.5,1.5,-15,0);g.fill();g.restore();return c})();
  /* ---- heart-shaped canopy: true heart curve, packed evenly in size passes so it reads dense, layered and symmetrical ---- */
  const heartEq=(x,y)=>(x*x+y*y-1)**3-x*x*y*y*y;
  const CX=250,CY=213,AX=172,BY=140; // canopy centre + half-extents (heart spans x 54..446, y 38..353 in the 500x700 stage)
  const hearts=[];
  const fill=(pass,minD,w0,w1,tries,cap)=>{let n=0;
    for(let k=0;k<tries&&n<cap;k++){
      const x=(rand()*2-1)*1.14,y=-1+rand()*2.24;if(heartEq(x,y)>-.004)continue;
      const px=CX+x*AX,py=CY-y*BY;let ok=true;
      for(let j=0;j<hearts.length;j++){const q=hearts[j],dx=q.x-px,dy=q.y-py,m=(minD+q.md)*.5;if(dx*dx+dy*dy<m*m){ok=false;break}}
      if(!ok)continue;
      const edge=clamp((1-Math.sqrt(x*x+(y-.15)*(y-.15)))/.5);
      const w=(w0+rand()*(w1-w0))*(1-.12*(1-edge)); // hearts near the rim run a touch smaller so the outline stays crisp
      hearts.push({x:px,y:py,w,md:minD,spr:leafSprites[PALS[Math.floor(rand()*PALS.length)]],flip:rand()<.28?-1:1,rot:(rand()-.5)*.5,
        alpha:rand()<.1?.62+rand()*.2:1,z:rand()*.6+(pass>=2?.4:0),
        delay:1.9+Math.pow(Math.min(1,Math.hypot(px-250,(py-376)*.92)/372),.9)*1.12+rand()*.2,phase:rand()*6.28,depth:.9+rand()*.2});n++}};
  fill(0,16.5,27,35,4000,150);fill(1,12,21,27,6000,230);fill(2,8.4,15,21,9000,300);fill(3,5.6,10,14,9000,200);
  // hearts spill down the trunk like the reference, shrinking as they fall away from the crown
  for(let i=0;i<15;i++){const f=i/14,py=338+f*92,dx=(rand()-.5)*(34-f*26)*(1-f*.45);
    hearts.push({x:CX+dx+(i%2?3:-3),y:py,w:(21-f*10)*(.85+rand()*.3),md:0,spr:leafSprites[PALS[Math.floor(rand()*PALS.length)]],flip:rand()<.4?-1:1,rot:(rand()-.5)*.6,alpha:1,z:.5+rand()*.4,
      delay:2.3+f*.6+rand()*.25,phase:rand()*6.28,depth:.9+rand()*.2})}
  hearts.sort((a,b)=>a.z-b.z);
  /* ---- branch skeleton: parent-linked, so every limb starts growing as its parent's tip arrives (like the reference) ---- */
  const mir=p=>p.map(([x,y])=>[500-x,y]);
  const defs=[];const add=(par,pts,w0,w1)=>(defs.push({pts,par,w0,w1}),defs.length-1);
  const C=add(-1,[[250,390],[246,352],[252,300],[250,250]],6.6,4.2);
  for(const m of[p=>p,mir]){
    const A=add(-1,m([[250,390],[232,358],[206,318],[172,282]]),6.6,4.2);
    const A1=add(A,m([[172,282],[150,268],[130,252],[118,232]]),4.2,2.7),A2=add(A,m([[172,282],[166,262],[158,240],[160,222]]),4.2,2.7);
    add(A1,m([[118,232],[112,236],[106,238],[98,244]]),2.7,1.4);
    const A1a=add(A1,m([[118,232],[104,212],[94,186],[96,162]]),2.7,1.9),A2a=add(A2,m([[160,222],[152,200],[140,180],[138,160]]),2.7,1.9),A2b=add(A2,m([[160,222],[164,204],[170,186],[176,168]]),2.7,1.9);
    add(A1a,m([[96,162],[88,138],[80,108],[84,80]]),1.9,1.1);add(A1a,m([[96,162],[104,134],[112,104],[120,72]]),1.9,1.1);
    add(A2a,m([[138,160],[134,130],[134,96],[144,64]]),1.9,1.1);add(A2b,m([[176,168],[172,136],[170,104],[176,66]]),1.9,1.1);
    const Cf=add(C,m([[250,250],[238,230],[222,214],[212,196]]),4.2,2.7);
    const Cf1=add(Cf,m([[212,196],[196,176],[190,158],[190,140]]),2.7,1.9),Cf2=add(Cf,m([[212,196],[216,176],[220,156],[222,136]]),2.7,1.9);
    add(Cf1,m([[190,140],[182,118],[180,96],[184,76]]),1.9,1.1);add(Cf2,m([[222,136],[224,116],[226,102],[227,88]]),1.9,1.1);
  }
  const bezPts=(P,n)=>{const o=[];for(let i=0;i<=n;i++){const u=i/n,m=1-u,a=m*m*m,b=3*m*m*u,c=3*m*u*u,d=u*u*u;o.push([a*P[0][0]+b*P[1][0]+c*P[2][0]+d*P[3][0],a*P[0][1]+b*P[1][1]+c*P[2][1]+d*P[3][1]])}return o};
  const measure=(pts)=>{const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return cum};
  // short forked twigs on the outermost tips, only where they stay inside the heart
  const hasKid=new Set(defs.map(d=>d.par));const base0=defs.length;
  for(let i=0;i<base0;i++){if(hasKid.has(i))continue;const d=defs[i],P=d.pts,dx=P[3][0]-P[2][0],dy=P[3][1]-P[2][1],ang=Math.atan2(dy,dx);
    for(const s of[-1,1]){const a=ang+s*(.5+rand()*.35),L=15+rand()*10,ex=P[3][0]+Math.cos(a)*L,ey=P[3][1]+Math.sin(a)*L;
      const nx=(ex-CX)/AX,ny=(CY-ey)/BY;if(heartEq(nx,ny)>-.012)continue;
      add(i,[P[3],[P[3][0]+Math.cos(ang+s*.2)*L*.35,P[3][1]+Math.sin(ang+s*.2)*L*.35],[ex-Math.cos(a)*L*.3,ey-Math.sin(a)*L*.3],[ex,ey]],1.1,.55)}}
  // trunk: one curved stroke, tapering up to the fork
  const trunkPts=[...bezPts([[246,735],[242,620],[252,520],[238,450]],30),...bezPts([[238,450],[228,420],[242,402],[250,390]],14).slice(1)];
  const TR={pts:trunkPts,cum:measure(trunkPts),w0:15,w1:9};TR.len=TR.cum[TR.cum.length-1];
  const T0=.1,TD=.78; // trunk starts almost immediately and reaches the fork in under a second
  const branches=defs.map(d=>{const pts=bezPts(d.pts,14),cum=measure(pts);return{pts,cum,len:cum[cum.length-1],par:d.par,w0:d.w0,w1:d.w1,delay:0,dur:0}});
  for(const b of branches){b.dur=.3+b.len/470;const par=b.par<0?null:branches[b.par];b.delay=(par?par.delay+par.dur*.56:T0+TD*.9)+rand()*.04}
  const falling=Array.from({length:24},()=>({x:rand()*500,y:rand()*700,sz:7+rand()*11,speed:18+rand()*48,drift:12+rand()*24,phase:rand()*6.28,spr:leafSprites[FALLC[Math.floor(rand()*FALLC.length)]]}));
  const glintSpots=hearts.filter(h=>h.y<300&&h.w>14).map(h=>[h.x-h.w*.18,h.y-h.w*.2]);
  /* visible part [0..frac] of a polyline as a tapered, round-capped ribbon; returns the tip so a soft glow can ride it */
  const ribbon=(S,frac,w0,w1)=>{const target=S.len*frac,pts=S.pts,cum=S.cum;let n=1;while(n<pts.length-1&&cum[n]<target)n++;
    const seg=cum[n]-cum[n-1]||1,u=clamp((target-cum[n-1])/seg),tip=[pts[n-1][0]+(pts[n][0]-pts[n-1][0])*u,pts[n-1][1]+(pts[n][1]-pts[n-1][1])*u];
    const vis=pts.slice(0,n).concat([tip]),vc=cum.slice(0,n).concat([target]),L=[],R=[];
    for(let i=0;i<vis.length;i++){const a=vis[Math.max(0,i-1)],b=vis[Math.min(vis.length-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const m=Math.hypot(tx,ty)||1;tx/=m;ty/=m;
      const hw=(w0+(w1-w0)*(vc[i]/S.len))/2;L.push([vis[i][0]-ty*hw,vis[i][1]+tx*hw]);R.push([vis[i][0]+ty*hw,vis[i][1]-tx*hw])}
    const p=new Path2D(),e=vis.length-1,he=(w0+(w1-w0)*frac)/2,ta=Math.atan2(vis[e][1]-vis[e-1][1],vis[e][0]-vis[e-1][0]);
    p.moveTo(L[0][0],L[0][1]);for(let i=1;i<L.length;i++)p.lineTo(L[i][0],L[i][1]);
    p.arc(vis[e][0],vis[e][1],he,ta-Math.PI/2,ta+Math.PI/2);
    for(let i=R.length-1;i>=0;i--)p.lineTo(R[i][0],R[i][1]);p.closePath();return{path:p,tip,w:he*2,vis}};
  const finishedRibbons=new WeakMap();
  const cachedRibbon=(shape,frac,w0,w1)=>{if(frac<1)return ribbon(shape,frac,w0,w1);let result=finishedRibbons.get(shape);if(!result){result=ribbon(shape,1,w0,w1);finishedRibbons.set(shape,result)}return result};
  const tipGlow=(x,y,w,k)=>{const r=w*2.4+7,ga=ctx.globalAlpha;ctx.globalAlpha=ga*(1-k*.75);ctx.drawImage(TIPG,x-r,y-r,r*2,r*2);ctx.globalAlpha=ga};
  const HALO=mk(270,270,(g,w,h)=>{const hg=g.createRadialGradient(135,135,5,135,135,135);hg.addColorStop(0,'rgba(255,255,255,.95)');hg.addColorStop(.45,'rgba(255,246,228,.6)');hg.addColorStop(1,'rgba(255,236,212,0)');g.fillStyle=hg;g.fillRect(0,0,w,h)});
  const TIPG=mk(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,236,232,.62)');gr.addColorStop(1,'rgba(255,236,232,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
  const t0=performance.now();let lastW=0,lastH=0,lastDpr=0,bark=null;
  function draw(now){
    const t=(now-t0)/1000-.35+(reduce?9:0),w=cv.clientWidth||300,h=cv.clientHeight||380,dpr=Math.min(devicePixelRatio||1,1.5);
    const pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const scale=Math.min(w/500,h/700);ctx.translate((w-500*scale)/2,(h-700*scale)/2);ctx.scale(scale,scale);
    // Warm light blooming behind the crown as the hearts arrive
    const halo=ease((t-1.8)/1.6);if(halo>0){ctx.save();ctx.globalAlpha=halo*.9;ctx.drawImage(HALO,-20,-70,540,540);ctx.restore()}
    // Trunk rises as one tapered stroke with a soft glowing tip, easing to a stop at the fork.
    const tk=clamp((t-T0)/TD),tf=1-Math.pow(1-tk,1.9);
    if(tf>0){const R=cachedRibbon(TR,tf,TR.w0,TR.w1);ctx.save();
      if(!bark||lastW!==w||lastH!==h||lastDpr!==dpr){bark=ctx.createLinearGradient(232,0,263,0);bark.addColorStop(0,'#4b241e');bark.addColorStop(.45,'#925342');bark.addColorStop(1,'#552a22');lastW=w;lastH=h;lastDpr=dpr}ctx.fillStyle=bark;ctx.fill(R.path);
      const baseY=(h-(h-700*scale)/2)/scale; if(baseY>734){ctx.fillRect(238.5,733,15,baseY-733+2)}
      ctx.beginPath();R.vis.forEach((q,i)=>i?ctx.lineTo(q[0]-2.6,q[1]):ctx.moveTo(q[0]-2.6,q[1]));ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=3.2;ctx.strokeStyle='rgba(222,160,138,.4)';ctx.stroke();ctx.restore();
      if(tk<1)tipGlow(R.tip[0],R.tip[1],R.w,tk)}
    // Limbs: each starts as its parent's tip arrives, grows thick-to-thin, and leaves a fading glow at the growing tip.
    for(const b of branches){const u=clamp((t-b.delay)/b.dur);if(u<=0)continue;const k=1-Math.pow(1-u,1.9),R=cachedRibbon(b,Math.max(.02,k),b.w0,b.w1);
      ctx.save();ctx.globalAlpha=Math.min(1,u*5)*.94;ctx.fillStyle='#6b3d3c';ctx.fill(R.path);ctx.restore();if(u<1)tipGlow(R.tip[0],R.tip[1],R.w,u)}
    // Heart blossoms: the bloom front leaves the fork and fans up and out; each heart starts as a pale ghost, springs to size, then bobs.
    {const sx=dpr*scale,tx=dpr*(w-500*scale)/2,ty=dpr*(h-700*scale)/2; // one setTransform per heart instead of save/translate/rotate/scale/restore
    for(const p of hearts){const k=clamp((t-p.delay)/.62);if(k<=0)continue;const sc=.18+.82*backOut(k);
      const wd=p.w*sc*p.depth*(SP/HW),r=p.rot*(1-.55*ease(k)),co=Math.cos(r)*sx,si=Math.sin(r)*sx;
      ctx.globalAlpha=Math.pow(clamp(k*1.3),1.5)*p.alpha;ctx.setTransform(co*p.flip,si*p.flip,-si,co,tx+sx*p.x,ty+sx*p.y);
      ctx.drawImage(p.spr,-wd/2,-wd/2,wd,wd)}
    ctx.globalAlpha=1;ctx.setTransform(sx,0,0,sx,tx,ty)}
    // Floating hearts drift down the whole time, even while the trunk grows.
    const ft=Math.max(0,t+.35);
    if(t<5&&!reduce)for(const p of falling){const yy=((p.y+ft*p.speed)%760)-30,xx=p.x+Math.sin(ft*.7+p.phase)*p.drift,wd=p.sz*(SP/HW);ctx.save();ctx.globalAlpha=(.3+.6*Math.sin(ft*.8+p.phase)**2)*clamp(5-t);ctx.translate(xx,yy);ctx.rotate(Math.sin(ft+p.phase)*.25);ctx.drawImage(p.spr,-wd/2,-wd/2,wd,wd);ctx.restore()}
    // Star glints drift across the crown once it has bloomed.
    if(t>3.3&&t<5&&!reduce&&glintSpots.length){for(let i=0;i<5;i++){const ph=t*1.25+i*1.7,phase=ph%6.2,cyc=Math.floor(ph/6.2),a=Math.max(0,Math.sin(phase));if(a<=.01)continue;
      const sp=glintSpots[(i*37+cyc*53+7)%glintSpots.length],sz=(15+a*13)*(i%2?.85:1.1);ctx.save();ctx.globalAlpha=Math.min(1,a*1.1)*clamp(5-t);ctx.translate(sp[0],sp[1]);ctx.rotate(Math.sin(t*.9+i)*.12);ctx.drawImage(GLINT,-sz,-sz,sz*2,sz*2);ctx.restore()}}
    if(t<5.05){raf=requestAnimationFrame(draw);treeRaf=raf}else{raf=0;treeRaf=0} // fully grown and still: stop repainting
  }
  treeResize=()=>{if(!treeRaf&&cv.isConnected){raf=requestAnimationFrame(draw);treeRaf=raf}};addEventListener('resize',treeResize);
  raf=requestAnimationFrame(draw);treeRaf=raf;
}

/* ---------- SVG pieces ---------- */
const heartD='M60 100C20 70 4 48 4 30 4 14 16 4 31 4c12 0 22 6 29 16C67 10 77 4 89 4c15 0 27 10 27 26 0 18-16 40-56 70z';
const heartSVG=`<svg viewBox="0 0 120 110" aria-hidden="true"><defs><radialGradient id="hg" cx="34%" cy="26%" r="86%"><stop offset="0" stop-color="#ffb6d1"/><stop offset=".42" stop-color="#ff5c9d"/><stop offset="1" stop-color="#e2287a"/></radialGradient><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#9c0f4a" stop-opacity="0"/><stop offset="1" stop-color="#9c0f4a" stop-opacity=".4"/></linearGradient></defs><path d="${heartD}" fill="url(#hg)"/><path d="${heartD}" fill="url(#hs)"/><ellipse cx="36" cy="26" rx="15" ry="7.5" fill="#fff" opacity=".8" transform="rotate(-28 36 26)"/><ellipse cx="21" cy="41" rx="3.2" ry="2" fill="#fff" opacity=".55" transform="rotate(-50 21 41)"/></svg>`;

/* ---------- Cupid bow: arrow markup is in local coords, nock at (0,0), tip toward -y ---------- */
const ARROW=`<g class="ashaft"><rect x="-1.6" y="-76" width="3.2" height="76" rx="1.6" fill="#6b4326"/><rect x="-.7" y="-76" width=".9" height="76" fill="#b48457" opacity=".75"/></g><g class="afl"><path d="M0 -3C-9 -7 -11 -19 -4.5 -26 -2 -19 -1 -11 0 -3Z" fill="#e5306c"/><path d="M0 -3C9 -7 11 -19 4.5 -26 2 -19 1 -11 0 -3Z" fill="#ff5c93"/></g><g class="ahead"><path d="M-.8 -73C-4 -77 -11 -78 -15 -74.5 -9.5 -71 -4 -70.5 -.8 -73Z" fill="#fff7ec" stroke="#e8d6c2" stroke-width=".6"/><path d="M.8 -73C4 -77 11 -78 15 -74.5 9.5 -71 4 -70.5 .8 -73Z" fill="#fff7ec" stroke="#e8d6c2" stroke-width=".6"/><path d="M0 -75C-8 -82 -5 -90 0 -86 5 -90 8 -82 0 -75Z" fill="#ffb21f"/><path d="M-2.4 -83.5C-3.4 -85.5 -1.8 -87 -.6 -86" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".8"/></g>`;
const NOCK0=103,AIM_MAX=104;
const bowSVG=`<svg viewBox="0 0 200 250" aria-hidden="true"><defs><linearGradient id="aimg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6f9c" stop-opacity=".7"/><stop offset="1" stop-color="#ff6f9c" stop-opacity="0"/></linearGradient></defs><g id="arrowg" transform="translate(100 ${NOCK0})"><rect class="aim" x="-1.2" y="-430" width="2.4" height="340" fill="url(#aimg)" opacity="0"/>${ARROW}</g><polyline class="bstring" points="30,103 100,103 170,103" fill="none" stroke="#a99b95" stroke-width="1.3" stroke-linejoin="round"/><path class="bp" d="" fill="none" stroke="#654024" stroke-width="6.2" stroke-linecap="round"/><path class="bp" d="" fill="none" stroke="#c18c57" stroke-width="1.65" stroke-linecap="round" opacity=".78" transform="translate(-1.4 -1.2)"/><circle class="bk" r="1.65" fill="#8b684a"/><circle class="bk" r="1.65" fill="#8b684a"/><rect x="94" y="172" width="12" height="30" rx="3.5" fill="#422a1e" stroke="#36251c" stroke-width=".7"/><path d="M95 177H105M95 182H105M95 187H105M95 192H105M95 197H105" stroke="#79543b" stroke-width="1.1" opacity=".7"/><rect x="96" y="175" width="2" height="24" rx="1" fill="#b88b64" opacity=".23"/></svg>`;
function drawBow(e,p){const k=Math.max(-.2,p/AIM_MAX),tx=10*k,ty=12*k,L=17+tx,R=183-tx,Y=103+ty;
  const dd=`M${L+5} ${Y-5}Q${L-4} ${Y-9} ${L-2} ${Y+1}C${L+6} ${Y+22} 64 184 100 187C136 184 ${R-6} ${Y+22} ${R+2} ${Y+1}Q${R+4} ${Y-9} ${R-5} ${Y-5}`;
  e.bp.forEach(x=>x.setAttribute('d',dd));e.string.setAttribute('points',`${L+5},${Y-5} 100,${NOCK0+p} ${R-5},${Y-5}`);
  e.arrow.setAttribute('transform',`translate(100 ${NOCK0+p})`);e.aim.style.opacity=clamp(k*1.7,0,.95);
  e.bk[0].setAttribute('cx',L+5);e.bk[0].setAttribute('cy',Y-5);e.bk[1].setAttribute('cx',R-5);e.bk[1].setAttribute('cy',Y-5)}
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
  /* Impact motion belongs to the heart itself, not the whole page. */}
function landFX(x,y,w){if(reduce)return;const e=fxEl('cine-dust',`left:${x}px;top:${y}px;width:${w*1.5}px;height:${w*.34}px`);fxAnim(e,[{transform:'scale(.4,.5)',opacity:.9},{transform:'scale(1.7,1.2)',opacity:0}],{duration:520,easing:'ease-out'});
  /* The heart and orb use viewport geometry; do not shake their containing block at landing. */}
function loveBurst(x,y){if(reduce)return;for(let i=0;i<24;i++){const ang=rnd(0,6.283),v=rnd(2.2,6.4);addP(base({x:x+rnd(-14,14),y:y+rnd(-14,10),vx:Math.cos(ang)*v,vy:Math.sin(ang)*v-rnd(.6,1.8),g:.028,drag:.968,sw:rnd(.04,.09),sa:rnd(.1,.45),kind:'h',img:HS[i%HS.length],s:rnd(9,19),life:rnd(80,150),rot:rnd(-.6,.6),vr:rnd(-.04,.04)}))}sparkles(x,y,10)}
function cakeSVG(c,p){
  const L=lighten,u=n=>n+'-'+c,base=p.base,top=p.top;
  const CR=[[52,9,1.2],[68,19,1],[84,8,1.4],[101,17,1.1],[118,10,1],[137,20,1.3],[154,9,1.1],[171,18,1.4],[188,8,1],[203,19,1.2],[76,14,.9],[146,14,.9]];
  const crumbs=(y,k)=>`<g fill="${p.crumb}" opacity=".34">${CR.map(([x,o,r])=>`<circle cx="${48+(x-48+k*41)%164}" cy="${y+(o+k*5)%24+2}" r="${r}"/>`).join('')}</g>`;
  const layer=(cls,y,k)=>`<g class="k-layer ${cls}"><rect x="40" y="${y}" width="180" height="28" rx="7" fill="url(#${u('sp')})"/>${crumbs(y,k)}<rect x="40" y="${y}" width="180" height="28" rx="7" fill="url(#${u('sh')})"/><rect x="46" y="${y+1.2}" width="168" height="2" rx="1" fill="#fff" opacity=".24"/></g>`;
  const band=(cls,y)=>`<g class="k-fill ${cls}"><rect x="37" y="${y}" width="186" height="8" rx="4" fill="${p.fill}"/><rect x="42" y="${y+1.2}" width="176" height="1.8" rx=".9" fill="#fff" opacity=".2"/></g>`;
  const dollop=(cls,y)=>`<path class="k-dollop ${cls}" d="M118 ${y} C118 ${y-11} 126 ${y-17} 130 ${y-27} C134 ${y-17} 142 ${y-11} 142 ${y} Z" fill="${p.fill}"/>`;
  const drips=[[56,38,10],[84,18,9],[110,28,10],[150,14,9],[174,46,11],[204,24,10],[221,34,8]].map(([x,len,w],i)=>`<rect class="k-drip" style="--i:${i}" x="${x-w/2}" y="100" width="${w}" height="${len+6}" rx="${w/2}" fill="url(#${u('fr')})"/>`).join('');
  const spr=[[58,96,-30],[78,99,40],[98,94,10],[120,98,-50],[150,95,25],[168,99,-20],[190,94,55],[206,98,-35]].map(([x,y,r],i)=>`<g transform="rotate(${r} ${x} ${y})"><rect class="k-pop" style="--i:${i}" x="${x-3}" y="${y-1.1}" width="6" height="2.2" rx="1.1" fill="${p.dot[i%3]}"/></g>`).join('');
  const berry=(x,i)=>`<g transform="translate(${x} 90)"><g class="k-pop" style="--i:${i+3}"><path d="M0 0 C-9 -2 -10 -11 -4 -15 C-1 -17 1 -17 4 -15 C10 -11 9 -2 0 0Z" fill="#e8365d"/><path d="M-5 -13 C-6 -9 -4 -5 -2 -3" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" fill="none" stroke-linecap="round"/><g fill="#ffe08a"><circle cx="-2.6" cy="-9" r=".7"/><circle cx="2.4" cy="-10" r=".7"/><circle cx="0" cy="-5.5" r=".7"/><circle cx="3.4" cy="-6" r=".6"/></g><path d="M-5 -15 L-2 -19.5 L0 -16.5 L2 -19.5 L5 -15 L1.4 -16 L0 -13.4 L-1.4 -16Z" fill="#5fae6a"/></g></g>`;
  const pearl=(x,y,r,i)=>`<g class="k-pop" style="--i:${i}"><circle cx="${x}" cy="${y}" r="${r}" fill="#f6e5ac"/><circle cx="${x-r*.3}" cy="${y-r*.35}" r="${r*.38}" fill="#fff" opacity=".85"/></g>`;
  const flake=(x,y,i)=>`<g class="k-pop" style="--i:${i}"><path d="M${x} ${y} l3.2 -3.4 l3.2 3.4 l-3.2 3.4z" fill="#f5c96a"/><path d="M${x} ${y} l3.2 -3.4 l3.2 3.4z" fill="#fff" opacity=".4"/></g>`;
  const garnish=p.garnish==='berry'?berry(84,0)+berry(176,1):p.garnish==='pearl'?pearl(66,86,3.4,0)+pearl(75,83,3,1)+pearl(84,86.5,3.6,2)+pearl(170,86.5,3.6,3)+pearl(179,83,3,4)+pearl(188,86,3.4,5):[[62,85],[74,81],[90,86],[168,84],[184,80],[198,86]].map(([x,y],i)=>flake(x,y,i)).join('');
  const stripes=[58,67,76,85].map(y=>`M127 ${y} l6 -3`).join(' ');
  return`<svg class="${c}" viewBox="0 0 260 220" aria-hidden="true"><defs>
<linearGradient id="${u('sp')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L(base,.16)}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${L(base,-.14)}"/></linearGradient>
<linearGradient id="${u('sh')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".84" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>
<linearGradient id="${u('fr')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L(top,.22)}"/><stop offset=".5" stop-color="${top}"/><stop offset="1" stop-color="${L(top,-.1)}"/></linearGradient>
<linearGradient id="${u('pl')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6ecf4"/><stop offset="1" stop-color="#b3a2b5"/></linearGradient>
<linearGradient id="${u('cd')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${L(p.candle,-.12)}"/><stop offset=".45" stop-color="${p.candle}"/><stop offset="1" stop-color="${L(p.candle,-.2)}"/></linearGradient>
<radialGradient id="${u('fg')}"><stop offset="0" stop-color="#ffd27a" stop-opacity=".85"/><stop offset=".5" stop-color="#ffb347" stop-opacity=".28"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<radialGradient id="${u('sd')}"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
<ellipse class="k-plate" cx="130" cy="207" rx="104" ry="7" fill="url(#${u('sd')})"/>
<g class="k-plate"><rect x="14" y="196" width="232" height="6" rx="3" fill="url(#${u('pl')})"/><rect x="22" y="196.6" width="216" height="1.3" rx=".65" fill="#fff" opacity=".6"/></g>
${layer('k-a',168,0)}${dollop('k-d1',168)}${band('k-f1',161)}${layer('k-b',134,1)}${dollop('k-d2',134)}${band('k-f2',126)}${layer('k-c',100,2)}
${drips}
<g class="k-candle"><rect x="127" y="52" width="6" height="42" rx="2" fill="url(#${u('cd')})"/><path d="${stripes}" stroke="${p.stripe}" stroke-width="1.7" opacity=".9" fill="none"/><rect x="128" y="52" width="1.3" height="40" rx=".6" fill="#fff" opacity=".45"/><rect x="129.2" y="47" width="1.6" height="5.4" rx=".8" fill="#3b2a24"/></g>
<g class="k-frost"><path d="M36 98 Q36 89 47 89 L213 89 Q224 89 224 98 L224 104 Q212 114 200 106 T176 106 T152 106 T128 106 T104 106 T80 106 T56 106 T36 104 Z" fill="url(#${u('fr')})"/><path d="M52 92.2 L208 92.2" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>${spr}</g>
<path class="k-blob" d="M114 91 C114 76 124 70 130 56 C136 70 146 76 146 91 Z" fill="url(#${u('fr')})"/>
${garnish}
<g class="k-flame"><circle class="k-halo" cx="130" cy="38" r="32" fill="url(#${u('fg')})"/><g class="k-flick"><path d="M130 27 C137 35 139 42 130 50 C121 42 123 35 130 27Z" fill="#ff9a3c"/><path d="M130 33 C134 38 135 43 130 48 C125 43 126 38 130 33Z" fill="#ffd36c"/><path d="M130 39 C132 42 132 45 130 47.5 C128 45 128 42 130 39Z" fill="#fffbe0"/></g></g>
<path class="k-smoke" d="M130 46 C124 36 136 30 130 20 C126 12 134 8 131 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
</svg>`}
const keep='<button data-a="next" class="cta">Keep going ✨</button>';
const balloonFinish='<p class="reason-finish">…and a thousand more reasons 💛</p>'+keep;
const reasonCard=(i,fresh=false)=>`<div class="reason${fresh?' reason-new':''}" data-reason="${i}" style="--reason-accent:${COLORS[i%5]}"><small>REASON NO.${i+1} ♥</small>${esc(d.reasons[i])}<span>✨</span></div>`;

/* ---------- Pages ---------- */
/* Prerecorded call, entirely inside the gift. */
let birthdayCall=null;
const bcPhone=(off=false)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(off?'<path d="M3 15c5-6 13-6 18 0l-3 3-4-3v-3h-4v3l-4 3z"/>':'<path d="M6 3h3l2 5-3 2c2 3 3 4 6 6l2-3 5 2v3c0 2-2 3-4 2C9 18 6 15 3 7 2 5 4 3 6 3z"/>')+'</svg>';
function birthdayCallMarkup(){const initial=Array.from(d.sender.trim())[0]||'♡';return '<div class="bc-phone"><div class="bc-top"><span>LOVNOTE</span><span>PRIVATE AUDIO</span></div><div class="bc-identity"><span class="bc-incoming" id="bc-call-state">Incoming birthday call</span><div class="bc-avatar"><span>'+esc(initial.toUpperCase())+'</span></div><h1>'+esc(d.sender)+'</h1><p id="bc-call-sub">A little birthday message, just for you.</p></div><div class="bc-call-middle"><div class="bc-wave" aria-hidden="true">'+Array.from({length:13},(_,i)=>'<i style="--h:'+(12+(i*17)%38)+'px;--delay:'+(i*70)+'ms"></i>').join('')+'</div><div class="bc-duration" id="bc-call-duration" role="timer" hidden>00:00</div><p id="bc-call-error" role="status" hidden></p></div><div class="bc-call-controls"><div class="bc-call-action"><button type="button" id="bc-decline" class="bc-decline" aria-label="Decline call">'+bcPhone(true)+'</button><span id="bc-decline-label">Decline</span></div><div class="bc-call-action" id="bc-answer-wrap"><button type="button" id="bc-answer" class="bc-answer" aria-label="Answer call">'+bcPhone()+'</button><span id="bc-answer-label">Answer</span></div></div><p class="bc-disclaimer">A recorded message · not a live phone call</p><audio id="bc-call-audio" preload="none" playsinline></audio></div>'}
function callMusic(active){if(!birthdayCall)return;birthdayCall.active=active;const level=musicLevel();for(const node of [music?.gain,music?.mediaGain]){if(!node||!music.ctx)continue;try{const t=music.ctx.currentTime;node.gain.cancelScheduledValues(t);node.gain.setTargetAtTime(level,t,.09)}catch{}}if(music?.media&&!music.mediaGain)try{music.media.volume=level}catch{}}
function stopBirthdayCall(){const c=birthdayCall;if(!c)return;clearInterval(c.ring);clearInterval(c.tick);c.abort.abort();c.audio.pause();c.audio.removeAttribute('src');c.audio.load();callMusic(false);birthdayCall=null}
function wireBirthdayCall(){
 const audio=document.getElementById('bc-call-audio'),page=app.querySelector('.bc-phone'),abort=new AbortController(),signal=abort.signal;
 const c={audio,abort,ring:0,tick:0,active:false,answered:false,ending:false};birthdayCall=c;audio.src=d.voice;audio.preload='metadata';
 const decline=document.getElementById('bc-decline'),answer=document.getElementById('bc-answer'),wrap=document.getElementById('bc-answer-wrap'),duration=document.getElementById('bc-call-duration'),state=document.getElementById('bc-call-state'),sub=document.getElementById('bc-call-sub'),error=document.getElementById('bc-call-error');
 const live=()=>birthdayCall===c&&!c.ending&&page.isConnected;
 const ring=()=>{if(!live()||c.answered||document.hidden||muted)return;try{if(soundCtx?.state==='running'){const t=soundCtx.currentTime;for(const offset of [0,.34])for(const freq of [440,480]){const o=soundCtx.createOscillator(),g=soundCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,t+offset);g.gain.linearRampToValueAtTime(.045,t+offset+.025);g.gain.exponentialRampToValueAtTime(.001,t+offset+.27);o.connect(g);g.connect(soundBus||soundCtx.destination);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t+offset);o.stop(t+offset+.29)}}if(!reduce)navigator.vibrate?.([130,90,130])}catch{}};
 callMusic(true);ring();c.ring=setInterval(ring,2600);
 const finish=()=>{if(!live())return;c.ending=true;stopBirthdayCall();to(step+1)};
 const fail=()=>{if(!live())return;state.textContent='Message paused';error.hidden=false;error.textContent='Could not play the recording. Try again or end the call.';wrap.hidden=false;answer.disabled=false;answer.setAttribute('aria-label','Retry message');document.getElementById('bc-answer-label').textContent='Retry';page.classList.remove('bc-speaking')};
 const play=()=>{if(!live())return;clearInterval(c.ring);c.answered=true;callMusic(true);page.classList.add('bc-connected');state.textContent='Connecting…';sub.textContent='Birthday voice message';duration.hidden=false;document.getElementById('bc-decline-label').textContent='End call';decline.setAttribute('aria-label','End call');error.hidden=true;answer.disabled=true;audio.play().catch(fail)};
 answer.addEventListener('click',play,{signal});decline.addEventListener('click',finish,{signal});
 audio.addEventListener('playing',()=>{if(!live())return;state.textContent='Connected';page.classList.add('bc-speaking');error.hidden=true;wrap.hidden=true},{signal});
 audio.addEventListener('pause',()=>{page.classList.remove('bc-speaking')},{signal});
 audio.addEventListener('error',()=>{if(c.answered)fail()},{signal});audio.addEventListener('ended',finish,{signal});
 c.tick=setInterval(()=>{if(!live())return;const n=Math.floor(audio.currentTime||0);duration.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');if(n>=60)finish()},250);
 document.addEventListener('visibilitychange',()=>{if(!live())return;if(document.hidden&&c.answered&&!audio.paused){audio.pause();fail()}},{signal});
}

const PAGES={
intro:()=>{const word=(w,o)=>[...w].map((c,i)=>`<i style="--d:${(o+i*.07).toFixed(2)}s">${c}</i>`).join('');
  return`<div class="intro" id="intro" role="button" tabindex="0" aria-label="Tap to open your birthday surprise"><div class="i-glow"></div><p class="i-wish">make a wish...</p><h1 class="i-title" aria-label="Happy Birthday"><span class="ln" aria-hidden="true">${word('Happy',.35)}</span><span class="ln" aria-hidden="true">${word('Birthday',.85)}</span></h1><p class="i-sub">to someone worth celebrating</p><p class="i-tap">tap to open</p></div>`},
pull:()=>`<p class="kicker" id="pkick">a little something, for you</p><div class="heartwrap" id="hw"><div class="heartglow"></div><div class="bigheart" id="bigheart">${heartSVG}</div></div>
  <div class="bowwrap"><button class="bow" id="bow" aria-label="Pull the arrow back and release to open your gift">${bowSVG}</button></div><p class="kicker caps" id="pcaps">pull &amp; release</p>`,
bloom:()=>`<div class="rays"></div><div class="bloom-layout"><div class="tree"><canvas id="tree" aria-hidden="true"></canvas></div>
  <div class="bloomtxt"><p class="kicker">it's officially your day</p><h1 class="script">Happy Birthday, ${esc(d.name)}</h1><p class="kicker">${d.age?'and just like that, you’re turning '+esc(d.age)+' ✨':'a little surprise, just for you ✨'}</p><p class="tapnext">tap anywhere to continue</p></div></div>`,
cake:()=>{const p=CAKES[d.cake]||CAKES.strawberry;
  const head='<h2>First things first 🎂</h2>';
  const wish=CAKE_INTERACTIVE?'<p>Make a wish 🕯️ tap the flame to blow it out.</p>':'<p>Make a wish 🕯️</p><p class="tapnext">tap anywhere to continue</p>';
  const foot=cake<0?'<p class="soft">Baking something sweet…</p>':cake===0?'<h2 class="gold">Happy Birthday, '+esc(d.name)+'!</h2>'+wish:cake===1?'<h2>Wish made! ✨</h2><p class="hintswipe">Now swipe across the cake to cut it 🔪</p>':'<h2>Delicious! 🍰</h2><p>May every wish come true.</p>'+keep;
  return head+`<div class="cakewrap ${cake<0?'baking':cake===0?'lit':cake===1?'blown':'blown cut'}" id="cake" data-flavor="${CAKES[d.cake]?d.cake:'strawberry'}" ${cake===0&&CAKE_INTERACTIVE?'role="button" tabindex="0" aria-label="Blow out the candle"':''}>${cakeSVG('l',p)}${cakeSVG('r',p)}<div class="cutline" id="cutline"></div><div class="knife" id="knife">🔪</div></div><div class="cakefoot">`+foot+`</div>`},
balloons:()=>`<h2>Pop the balloons 🎈</h2><p>${d.reasons.length} balloons. Each one holds a reason you're loved. Pop them all.</p><div class="balloons${d.reasons.length<=5?' five-balloon-layout':''}">${d.reasons.map((r,i)=>popped.includes(i)?'':`<button class="balloon" data-a="pop" data-i="${i}" aria-label="Pop balloon ${i+1}" style="--balloon-color:${COLORS[i%5]};--slot:${i+1};--rise:${[8,42,22,0,29][i%5]}px;--float-delay:${[-.4,-1.2,-2.1,-.85,-1.65][i%5]}s;--float-duration:${[3.3,3.7,3.5,3.9,3.45][i%5]}s"><i class="balloon-art" aria-hidden="true"></i></button>`).join('')}</div><div class="reason-list" aria-live="polite">${popped.map(i=>reasonCard(i)).join('')}</div><div class="balloon-next">${popped.length===d.reasons.length?balloonFinish:''}</div>`,
memories:()=>{const n=d.photos.length,cap=(d.captions[photo]||'').trim();
  return`<h2>A walk down memory lane</h2><p>a moment worth keeping 📷</p><div class="lights">${Array.from({length:6},(_,i)=>`<b style="animation-delay:${i*.3}s"></b>`).join('')}</div>
  <figure class="pol" id="photo" key="${photo}"><i class="tape"></i><img src="${esc(d.photos[photo])}" alt="Memory ${photo+1}" decoding="async"><figcaption>${cap?esc(cap):'♡ our memories'}</figcaption><span class="hrt">♥</span></figure>
  ${n>1?`<div class="pager"><button class="ghost sm" data-a="prev" aria-label="Previous photo">‹</button>${d.photos.map((_,i)=>`<u class="${i===photo?'on':''}"></u>`).join('')}<button class="ghost sm" data-a="nxt" aria-label="Next photo">›</button></div>`:''}${keep}`},
call:()=>birthdayCallMarkup(),
letter:()=>{const n=esc(d.name);
  if(!letterOpen)return`<h2>One last thing, ${n}…</h2><p>${esc(d.sender)} wrote you a letter.</p><div class="envelope" id="env" role="button" tabindex="0" aria-label="Open the letter"><div class="flap"></div><div class="env-paper" aria-hidden="true"><span>🎂</span><i></i><i></i></div><div class="pocket"></div><div class="seal">${esc([...d.sender][0]||'♥').toUpperCase()}</div></div>`;
  return`<div class="letter-shell"><div class="note" id="note" tabindex="0" aria-label="Birthday letter"><b class="dear">Dear ${n},</b><div id="lt"></div><div class="signature" id="lsign">With love,<br>${esc(d.sender)} 💗</div><span class="paper-stamp" aria-hidden="true">🎂</span></div><button class="cta letter-next" data-a="next" id="lnext" ${typed?'':'hidden'}>Continue</button></div>`},
video:()=>`<h2>One more little surprise 🎁</h2><video controls playsinline src="${esc(d.video)}"></video>${keep}`,
finale:()=>`<h1 class="hb"><span>HAPPY</span><span>BIRTHDAY</span></h1><h2 class="gold">${esc(d.name)}!</h2><div class="finale-emoji-wrap finale-cat-wrap"><img class="finale-cat" src="/images/birthday-sticker.webp" width="387" height="480" alt="Cute sticker character holding a bouquet of lilies" decoding="async"></div><p>Made with love, just for you — ${esc(d.sender)} 💛</p><div class="finale-actions" role="group" aria-label="Celebration actions"><button type="button" data-a="party" class="cta">CELEBRATE AGAIN</button><button type="button" data-a="replay" class="ghost">REPLAY SURPRISE</button></div>`
};
const LIGHT=new Set(['pull','bloom']);
function buildOrder(){order=['pull','bloom','cake','balloons'];if(d.photos.length)order.push('memories');if(d.voice)order.push('call');order.push('letter');if(d.video)order.push('video');order.push('finale')}

function render(animate=true){
  stopBirthdayCall();
  clearInterval(typeTimer);stopTree();pullGen++;clearInterval(pullHintT);pullResize=null;app.style.transform='';app.style.transformOrigin='';const id=order[step];document.body.classList.toggle('pullpage',id==='pull');document.body.classList.toggle('introp',id==='intro');document.body.classList.toggle('bloomp',id==='bloom');
  document.body.classList.toggle('light',LIGHT.has(id)); document.body.classList.toggle('cinematic',LIGHT.has(id));
  const brand=id==='finale'?'<footer class="gift-footer">Made with LovNote</footer>':'';
  app.innerHTML=(step>0?'<button class="back" data-a="back">‹ Back</button>':'')+`<section class="page ${id}"${animate?'':' style="animation:none"'}>${PAGES[id]()}</section>${brand}`;
  document.body.classList.toggle('finalepage',id==='finale');document.body.classList.toggle('birthday-call-page',id==='call');
  if(isPreview)document.body.classList.add('previewing');
  if(id==='letter')parts=[];
  if(id==='balloons'&&popped.length===d.reasons.length){const group=app.querySelector('.balloons');if(group)group.hidden=true;}
  setAmbient(id==='intro'||id==='letter'||id==='call'?null:id==='pull'?'bokeh':id==='bloom'?'petals':id==='finale'?null:id==='cake'?'paper':'glints');
  if(id==='finale')confetti(70);
  if(id==='bloom'){startTree(document.getElementById('tree'));typeBloom()}
  if(id==='cake'&&cake<0){const generation=pullGen;setTimeout(()=>{if(generation===pullGen&&order[step]==='cake'&&cake<0){cake=0;buzz(12);render(false)}},reduce?200:5700)}
  if(id==='cake'&&cake===0){typeCake();cakeBurst()}
  if(id==='letter'&&letterOpen)typeLetter();
  wire(id);if(id==='call')wireBirthdayCall()}
function cakeBurst(){const c=document.getElementById('cake');if(!c)return;const r=c.getBoundingClientRect();lightBurst(r.left+r.width/2,r.top+r.height*.19)}
function typeCake(){const h=document.querySelector('.page.cake h2.gold');if(!h||reduce)return;const full=h.textContent;h.style.minHeight=h.offsetHeight+'px';h.textContent='';h.classList.add('typing');let n=0;clearInterval(typeTimer);
  typeTimer=setInterval(()=>{if(!h.isConnected){clearInterval(typeTimer);return}n++;h.textContent=full.slice(0,n);if(n>=full.length){clearInterval(typeTimer);setTimeout(()=>h.classList.remove('typing'),900)}},52)}
function typeBloom(){const h=document.querySelector('.bloomtxt .script');if(!h||reduce)return;
  const full=h.textContent;h.classList.toggle('s1',full.length>20&&full.length<=28);h.classList.toggle('s2',full.length>28);h.style.minHeight=h.offsetHeight+'px';h.textContent='';h.classList.add('typing');
  setTimeout(()=>{if(!h.isConnected)return;let n=0;clearInterval(typeTimer);
    typeTimer=setInterval(()=>{if(!h.isConnected){clearInterval(typeTimer);return}n++;h.textContent=full.slice(0,n);
      if(n>=full.length){clearInterval(typeTimer);setTimeout(()=>h.classList.remove('typing'),1400)}},42)},1450)}
let transitioning=false;
function to(n){if(transitioning)return;transitioning=true;sfx(order[n]==='bloom'?'bloom':order[n]==='finale'?'party':'tap');buzz();const s=app.querySelector('section.page');const go=()=>{step=Math.max(0,Math.min(order.length-1,n));render();if(landingReached&&!muted)playMusic();transitioning=false};if(reduce||!s)return go();s.classList.add('leave');setTimeout(go,200)}

function typeLetter(){
  const el=document.getElementById('lt'),note=document.getElementById('note'),sign=document.getElementById('lsign'),button=document.getElementById('lnext');if(!el)return;
  const full=d.letter;let done=false,scrollFrame=0,lastFollow=0,follow=true;
  const stopFollow=()=>{follow=false};note.addEventListener('wheel',stopFollow,{passive:true});note.addEventListener('touchmove',stopFollow,{passive:true});
  const fin=()=>{if(done||!el.isConnected)return;done=true;clearTimeout(typeTimer);if(scrollFrame)cancelAnimationFrame(scrollFrame);typed=true;el.textContent=full;sign.classList.remove('pending');button.hidden=false;note.onclick=null};
  if(typed||reduce){fin();return}
  // Reveal complete graphemes, allowing the paper to grow naturally as lines wrap.
  const chars=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(full)].map(x=>x.segment):Array.from(full);
  const node=document.createTextNode('');el.append(node);sign.classList.add('pending');
  const base=Math.min(38,Math.max(13,6400/Math.max(1,chars.length)));let i=0;
  const tick=()=>{if(!el.isConnected||done)return;if(i>=chars.length){fin();return}const c=chars[i++];node.appendData(c);if(i%3===0&&c.trim())sfx('type');
    if(follow&&!scrollFrame&&performance.now()-lastFollow>80)scrollFrame=requestAnimationFrame(now=>{scrollFrame=0;lastFollow=now;if(!follow||done||!note.isConnected)return;if(note.scrollHeight>note.clientHeight){const range=document.createRange();range.setStart(node,node.length);range.collapse(true);const r=range.getBoundingClientRect(),limit=note.getBoundingClientRect().bottom-64;if(r.bottom>limit)note.scrollTop+=r.bottom-limit;}});
    typeTimer=setTimeout(tick,base+(/[.!?]/.test(c)?125:/[,;:]/.test(c)?65:c==='\n'?90:0));};
  typeTimer=setTimeout(tick,280);note.onclick=fin;
}

function wire(id){
  if(id==='bloom'){const pg=app.querySelector('section.page'),t0=performance.now();
    pg.addEventListener('click',e=>{if(performance.now()-t0>(reduce?100:4300)&&!e.target.closest('button'))actions.next()})}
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
    let a=0,pull=0,dragPull=0,drag=null,done=false,shooting=false,armed=false,bowMotion=0,dragFrame=0,unit=bow.offsetWidth/200;
    const sPx=()=>unit||bow.offsetWidth/200;
    const stopDragFrame=()=>{if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0}};
    const setPull=p=>{pull=p;drawBow(els,p);if(!done&&!reduce)app.style.transform=p>0?`scale(${1+clamp(p,0,AIM_MAX)/AIM_MAX*.018})`:''};
    const aim=()=>{const b=bow.getBoundingClientRect(),h=heart.getBoundingClientRect();if(!b.width||!h.width)return;a=clamp(Math.atan2(h.left+h.width/2-(b.left+b.width/2),-((h.top+h.height/2)-(b.top+b.height/2))),-1.05,1.05);svg.style.transform=`rotate(${a}rad)`;if(!app.style.transform){const r=app.getBoundingClientRect();app.style.transformOrigin=`${h.left+h.width/2-r.left}px ${h.top+h.height/2-r.top}px`}};
    const scr=(x,y)=>{const b=bow.getBoundingClientRect(),s=sPx(),lx=(x-100)*s,ly=(y-125)*s,c=Math.cos(a),n=Math.sin(a);return{x:b.left+b.width/2+lx*c-ly*n,y:b.top+b.height/2+lx*n+ly*c}};
    pullResize=()=>{if(!done){unit=bow.offsetWidth/200;aim()}};setPull(0);aim();requestAnimationFrame(()=>requestAnimationFrame(aim));
    const finishMotion=async(animation,duration)=>{
      let timer;try{await Promise.race([Promise.resolve(animation.finished).catch(()=>{}),new Promise(resolve=>{timer=setTimeout(()=>{try{animation.finish()}catch{}resolve()},duration+120)})])}finally{clearTimeout(timer)}
    };
    const fire=async p0=>{
      if(done||!live())return;done=true;drag=null;stopDragFrame();clearInterval(pullHintT);
      // Permission was acquired synchronously on release. If bytes are still loading,
      // prepare BEFORE launching the arrow, not during the heart/circle animation.
      if(music?.wanted&&!muted&&!music.prepared){
        caps.textContent='preparing your surprise…';
        try{await music.waitUntilPrepared(3500)}catch(e){reportMusic('Audio preparation: '+e.message,true)}
        if(!live())return;
      }
      // Measure the real drawn arrow before resetting the pull scale. Keep that
      // starting point fixed in viewport space so it never jumps on release.
      const N0=scr(100,NOCK0+p0),pulse=getComputedStyle(heart).transform;
      app.style.transform='';unit=bow.offsetWidth/200;heart.style.animation='none';
      heart.style.transform='none';aim();buzz([14,30,14]);
      kick.style.opacity=0;caps.style.opacity=0;els.arrow.style.visibility='hidden';
      heart.classList.add('heart-in-flight');
      const s=sPx(),u={x:Math.sin(a),y:-Math.cos(a)},hr=heart.getBoundingClientRect(),H={x:hr.left+hr.width/2,y:hr.top+hr.height/2},NE={x:H.x-u.x*74*s,y:H.y-u.y*74*s};
      if(!reduce&&pulse!=='none')heart.animate([{transform:pulse},{transform:'none'}],{duration:170,easing:'cubic-bezier(.22,.61,.36,1)'});
      const fa=document.createElement('div');fa.className='flyarrow go';
      fa.innerHTML=`<svg viewBox="-15 -100 30 300" aria-hidden="true"><defs><linearGradient id="trg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7aa6" stop-opacity=".75"/><stop offset="1" stop-color="#ff7aa6" stop-opacity="0"/></linearGradient></defs><path class="trail" d="M-1.8 4L1.8 4L.4 200Z" fill="url(#trg)"/>${ARROW}</svg>`;
      fa.style.cssText=`width:${30*s}px;height:${300*s}px;margin:${-100*s}px 0 0 ${-15*s}px;transform-origin:${15*s}px ${100*s}px`;
      document.body.append(fa);let ball=null;
      try{
        const T=(P,r)=>`translate(${P.x}px,${P.y}px) rotate(${r}rad)`,dist=Math.hypot(NE.x-N0.x,NE.y-N0.y);
        const flightMs=reduce?10:clamp(dist/1.8,230,410);
        const fl=fa.animate([{transform:T(N0,a)},{transform:T(NE,a)}],{duration:flightMs,easing:'cubic-bezier(.28,.54,.5,1)',fill:'forwards'});
        if(reduce)setPull(0);else{const t0=performance.now(),snap=now=>{const t=(now-t0)/1000;if(t<.38&&live()){setPull(p0*Math.exp(-17*t)*Math.cos(22*t));requestAnimationFrame(snap)}else if(live())setPull(0)};requestAnimationFrame(snap)}
        await finishMotion(fl,flightMs);if(!live())return;
        /* impact: arrow sticks in the heart, hearts burst out, heart wobbles */
        fl.cancel();fa.classList.remove('go');fa.classList.add('stuck');
        Object.assign(fa.style,{position:'absolute',left:(NE.x-hr.left)+'px',top:(NE.y-hr.top)+'px',transform:`rotate(${a}rad)`});heart.append(fa);
        buzz(28);loveBurst(H.x,H.y);impactFX(H,u,hr.width*.7);
        const sg=Math.sign(u.x)||1;
        const impact=heart.animate([{transform:'translate(0,0) rotate(0) scale(1)'},{transform:`translate(${u.x*8}px,${u.y*8}px) rotate(${2.8*sg}deg) scale(1.09)`,offset:.22},{transform:`translate(${-u.x*3}px,${-u.y*3}px) rotate(${-1.4*sg}deg) scale(.985)`,offset:.58},{transform:'translate(0,0) rotate(0) scale(1)'}],{duration:reduce?10:510,easing:'cubic-bezier(.22,.61,.36,1)'});
        hw.querySelector('.heartglow').animate([{opacity:1},{opacity:0}],{duration:reduce?10:1250,fill:'forwards'});
        const fadeArrow=wait(reduce?5:330).then(()=>{if(live())fa.classList.add('gone')});
        await Promise.all([finishMotion(impact,reduce?10:510),fadeArrow]);if(!live())return;
        /* the heart drops, squashes flat, turns into a ball ... */
        const hh=hr.height,landY=Math.min(Math.max(H.y+hh*.9,innerHeight*.7),innerHeight-hh*.7),fall=Math.max(0,landY-H.y);
        const fallMs=reduce?10:570,landPose=`translate3d(0,${fall}px,0) scale(.97,1.05)`;
        const falling=heart.animate([{transform:'translate3d(0,0,0) scale(1,1)'},{transform:`translate3d(0,${fall*.23}px,0) scale(.98,1.035)`,offset:.48},{transform:landPose}],{duration:fallMs,easing:'cubic-bezier(.48,.02,.8,.65)',fill:'forwards'});
        await finishMotion(falling,fallMs);if(!live())return;
        // The reference: the original heart compresses, then a tiny pink circle
        // emerges from its center and grows continuously into the title reveal.
        // First contact remains the sole initial song trigger.
        musicLanding();
        const contact=heart.getBoundingClientRect(),cx=contact.left+contact.width/2;
        const ground=contact.top+contact.height*100/110;
        landFX(cx,ground,hr.width);
        heart.style.transform=landPose;falling.cancel();
        // Retain the heart artwork and keep its visible bottom anchored on the ground.
        const squashScaleX=1.34,squashScaleY=.46;
        const squashY=fall+hh*(1.05-squashScaleY)*(100/110-.5);
        const flatPose=`translate3d(0,${squashY}px,0) scale(${squashScaleX},${squashScaleY})`;
        const squashMs=reduce?10:115;
        const squash=heart.animate([{transform:landPose},{transform:flatPose}],{duration:squashMs,easing:'cubic-bezier(.12,.72,.26,1)',fill:'forwards'});
        await finishMotion(squash,squashMs);if(!live())return;
        heart.style.transform=flatPose;squash.cancel();
        const flat=heart.getBoundingClientRect(),cy=flat.top+flat.height/2,D=Math.max(1,hr.width*.78);
        // A tiny circle appears inside the flattened heart, rather than stretching
        // the whole heart into a large oval. Both overlap during the handoff.
        ball=document.createElement('div');ball.className='orbball reference-orb';
        ball.style.cssText=`left:${cx-D/2}px;top:${cy-D/2}px;width:${D}px;height:${D}px;transform:scale(.045);opacity:0`;
        document.body.append(ball);
        const R=Math.max(...[[0,0],[innerWidth,0],[0,innerHeight],[innerWidth,innerHeight]].map(([x,y])=>Math.hypot(x-cx,y-cy)));
        const cover=2*R*1.08/D;
        const expandMs=reduce?10:470;
        const growing=ball.animate([
          {transform:'scale(.045)',opacity:0,offset:0,easing:'ease-out'},
          {transform:'scale(.17)',opacity:1,offset:.13,easing:'cubic-bezier(.42,0,.6,1)'},
          {transform:`scale(${Math.max(.5,cover*.22)})`,opacity:1,offset:.43,easing:'cubic-bezier(.3,.15,.45,1)'},
          {transform:`scale(${cover})`,opacity:1,offset:1}
        ],{duration:expandMs,fill:'forwards'});
        const fade=heart.animate([{opacity:1},{opacity:1,offset:.22},{opacity:0}],{duration:reduce?10:150,easing:'ease-in-out',fill:'forwards'});
        await finishMotion(growing,expandMs);if(!live())return;
        heart.style.visibility='hidden';fade.cancel();
        if(live()){music?.finishLanding();birthdayReveal();} /* Visual timing stays independent of audio readiness. */
      }catch(err){if(live()){console.warn('Birthday transition recovered',err);if(landingReached)music?.finishLanding();birthdayReveal()}}finally{setTimeout(()=>{fa.remove();ball&&ball.remove()},700)}};
    const autoShot=async()=>{if(done||shooting)return;shooting=true;++bowMotion;primeMusic(true);clearInterval(pullHintT);aim();await tween(pull,82,240,setPull,live);if(live())fire(82)};
    const back=()=>{stopDragFrame();const motion=++bowMotion;return tween(pull,0,230,setPull,()=>live()&&!done&&!drag&&motion===bowMotion,t=>1-Math.pow(1-t,3))};
    bow.onpointerdown=e=>{if(done||shooting||drag||!e.isPrimary||e.button!==0||giftDragBlocked())return;++bowMotion;if(e.pointerType==='mouse')resumeMusicContext(true);unit=bow.offsetWidth/200;aim();drag={id:e.pointerId,x:e.clientX,y:e.clientY};dragPull=0;armed=false;bow.setPointerCapture(e.pointerId);bow.classList.add('drag')};
    bow.onpointermove=e=>{if(!drag||drag.id!==e.pointerId||done||shooting||giftDragBlocked())return;dragPull=clamp(((e.clientX-drag.x)*-Math.sin(a)+(e.clientY-drag.y)*Math.cos(a))/sPx(),0,AIM_MAX);if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;if(drag&&!done&&live())setPull(dragPull)});if(dragPull>=46&&!armed){armed=true;buzz(8)}};
    bow.onpointercancel=bow.onlostpointercapture=()=>{if(!drag)return;const id=drag.id;drag=null;bow.classList.remove('drag');try{if(bow.hasPointerCapture(id))bow.releasePointerCapture(id)}catch{}back()};
    bow.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;if(giftDragBlocked()){bow.onpointercancel();return;}const dp=clamp(((e.clientX-drag.x)*-Math.sin(a)+(e.clientY-drag.y)*Math.cos(a))/sPx(),0,AIM_MAX);stopDragFrame();setPull(dp);drag=null;bow.classList.remove('drag');try{bow.releasePointerCapture(e.pointerId)}catch{}if(dp>=46){primeMusic(true);fire(dp)}else if(dp<8){primeMusic(true);autoShot()}else back()};
    bow.onclick=e=>{if(e.detail===0)autoShot()};
    if(!reduce){const ok=()=>!done&&!drag&&!shooting&&live(),hint=async()=>{if(!ok())return;const motion=++bowMotion,alive=()=>ok()&&motion===bowMotion;await tween(pull,34,460,setPull,alive);if(alive())await tween(34,0,420,setPull,alive)};pullHintT=setInterval(hint,3400);setTimeout(hint,900)}}
  if(id==='cake'){
    const ck=document.getElementById('cake');
    if(ck&&cake===0&&CAKE_INTERACTIVE){const blow=()=>actions.blow();ck.onclick=blow;ck.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();blow()}}}
    if(cake===0&&!CAKE_INTERACTIVE){const pg=app.querySelector('section.page'),t0=performance.now();pg.addEventListener('click',e=>{if(performance.now()-t0>1800&&!e.target.closest('button'))actions.next()})}
    if(ck&&cake===1){let drag=null,frame=0,queued=null;const kn=document.getElementById('knife'),cl=document.getElementById('cutline');
      const reset=()=>{const id=drag?.id;drag=null;queued=null;if(frame)cancelAnimationFrame(frame);frame=0;try{if(id!=null&&ck.hasPointerCapture(id))ck.releasePointerCapture(id)}catch{}kn.style.opacity=0;cl.style.height='0';kn.style.top='0'};
      const paint=()=>{frame=0;const q=queued;queued=null;if(!q||!drag||!ck.isConnected||giftDragBlocked())return;const r=drag.rect,dx=Math.abs(q.x-drag.x),dy=Math.abs(q.y-drag.y),p=Math.min(1,Math.max(dx/(r.width*.45),dy/(r.height*.42)));kn.style.left=clamp(q.x-r.left,r.width*.12,r.width*.88)+'px';kn.style.top=(r.height*(.38+p*.48))+'px';cl.style.height=(p*r.height*.48)+'px';if(p>=1){const id=drag.id;drag=null;try{if(ck.hasPointerCapture(id))ck.releasePointerCapture(id)}catch{}kn.style.opacity=0;actions.cut()}};
      ck.onpointerdown=e=>{if(cake!==1||drag||!e.isPrimary||e.button!==0||giftDragBlocked())return;const r=ck.getBoundingClientRect();if(!r.width||!r.height)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,rect:r};ck.setPointerCapture(e.pointerId);kn.style.opacity=1;kn.style.left=(e.clientX-r.left)+'px'};
      ck.onpointermove=e=>{if(!drag||drag.id!==e.pointerId||giftDragBlocked())return;queued={x:e.clientX,y:e.clientY};if(!frame)frame=requestAnimationFrame(paint)};
      ck.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;if(frame)cancelAnimationFrame(frame);frame=0;queued={x:e.clientX,y:e.clientY};paint();if(drag)reset()};
      ck.onpointercancel=ck.onlostpointercapture=()=>{if(drag)reset()};}}
  if(id==='memories'){const el=document.getElementById('photo');
    if(el&&d.photos.length>1){let start=null;el.ontouchstart=e=>{start=e.touches.length===1&&!giftDragBlocked()?{x:e.touches[0].clientX,y:e.touches[0].clientY,id:e.touches[0].identifier}:null};el.ontouchcancel=()=>{start=null};el.ontouchend=e=>{const p=start;start=null;if(!p||giftDragBlocked()||Date.now()<giftGestureUntil||e.touches.length)return;const t=Array.from(e.changedTouches).find(t=>t.identifier===p.id);if(!t)return;const dx=t.clientX-p.x,dy=t.clientY-p.y;if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)*1.3)go(dx<0?1:-1)}}}
  if(id==='letter'&&!letterOpen){const env=document.getElementById('env');
    const open=()=>{if(letterOpen)return;letterOpen=true;sfx('letter');buzz([15,30,15]);env.closest('.page').classList.add('extracting');env.classList.add('open');sparkles(env.getBoundingClientRect().left+env.offsetWidth/2,env.getBoundingClientRect().top+40,12);setTimeout(()=>{if(!env.isConnected||order[step]!=='letter')return;env.classList.add('extracted');setTimeout(()=>{if(env.isConnected&&order[step]==='letter')render()},reduce?0:200)},reduce?0:1350)};
    env.onclick=open;env.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}}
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
  blow(){if(cake!==0)return;cake=1;sfx('blow');buzz(15);const c=document.getElementById('cake');if(c){c.classList.remove('lit');c.classList.add('blown');const r=c.getBoundingClientRect();sparkles(r.left+r.width/2,r.top+30,10)}setTimeout(()=>{if(c?.isConnected&&order[step]==='cake')render(false)},720)},
  cut(){if(cake!==1)return;cake=2;sfx('cut');buzz([20,30,20]);const c=document.getElementById('cake');if(c)c.classList.add('cut');confetti(30);setTimeout(()=>{if(c?.isConnected&&order[step]==='cake')render(false)},720)},
  pop(t){const i=+t.dataset.i;if(t.disabled||popped.includes(i)||!Number.isInteger(i)||i<0||i>=d.reasons.length)return;t.disabled=true;sfx('pop');const art=t.querySelector('.balloon-art'),r=(art||t).getBoundingClientRect();balloonBurst(r.left+r.width/2,r.top+r.height/2,i);if(art){const y=getComputedStyle(art).transform;art.style.setProperty('--pop-origin',y==='none'?'translateY(0)':y)}t.classList.add('pop');buzz(10);const generation=pullGen;setTimeout(()=>{if(generation!==pullGen||order[step]!=='balloons'||!t.isConnected||popped.includes(i))return;popped.push(i);const group=t.parentElement,list=app.querySelector('.reason-list'),oldCards=[...list.children],oldY=oldCards.map(el=>el.getBoundingClientRect().top);t.remove();if(!group.childElementCount)group.hidden=true;list.insertAdjacentHTML('beforeend',reasonCard(i,true));const card=list.lastElementChild;if(!reduce)oldCards.forEach((el,k)=>{const dy=oldY[k]-el.getBoundingClientRect().top;if(Math.abs(dy)>1)el.animate([{translate:`0 ${dy}px`},{translate:'0 0'}],{duration:320,easing:'cubic-bezier(.2,.7,.3,1)'})});if(popped.length===d.reasons.length){const slot=app.querySelector('.balloon-next');slot.innerHTML=balloonFinish;slot.classList.add('reason-new');}requestAnimationFrame(()=>{const r=card.getBoundingClientRect();if(r.bottom>innerHeight-18)card.scrollIntoView({block:'nearest',behavior:reduce?'instant':'smooth'})});},reduce?0:300)},
  prev(){go(-1)},nxt(){go(1)},party(){sfx('party');confetti(70);const el=app.querySelector('.finale-emoji-wrap');if(el&&!reduce){const copy=el.cloneNode(true);el.replaceWith(copy)}},
  replay(){resetMusic();popped=[];cake=-1;letterOpen=false;typed=false;photo=0;to(0)}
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
function sfx(kind){if(muted||document.hidden)return;if(kind==='reveal'||(kind==='bloom'&&musicRunning()))return;unlockSound();if(!soundCtx)return;if(soundCtx.state!=='running'){if(kind!=='type'&&kind!=='drag'&&soundQueue.length<4)soundQueue.push(kind);return}playEffect(kind)}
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

/* ---------- Background music: one independent playback controller ---------- */
let music=null,muted=false,mbtn=null,landingReached=false;
function reportMusic(message,failed=false){
  console.info('LovNote audio:',message);
  if(isPreview&&parent!==window)parent.postMessage({lovnoteAudioReport:message,failed},location.origin);
}
function musicLevel(){return birthdayCall?.active ? .04 : [...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended)?.12:.55}
function musicRunning(){return !!music?.running}
function paintMusic(){
  if(!mbtn)return;
  mbtn.innerHTML=`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>${muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>'}</svg>`;
  mbtn.setAttribute('aria-label',muted?'Unmute sound':'Mute sound');mbtn.setAttribute('aria-pressed',String(muted));
}
function resetMusic(){landingReached=false;music?.reset();paintMusic()}
function initMusic(song,unavailable=false,songId=null){
  music?.dispose();landingReached=false;muted=false;mbtn?.remove();
  document.querySelectorAll('.music-status').forEach(e=>e.remove());
  music=new LovNoteMusic(()=>{unlockSound();return soundCtx},(message,failed)=>{reportMusic(message,failed);paintMusic()},musicLevel);
  mbtn=document.createElement('button');mbtn.type='button';mbtn.className='mute';document.body.append(mbtn);paintMusic();
  mbtn.onclick=()=>{
    muted=!muted;if(muted)soundQueue=[];music.setMuted(muted);paintMusic();
  };
  music.load(song,songId);
}
function resumeMusicContext(gesture=false){if(!muted){if(!landingReached)music?.arm(gesture);else if(gesture&&!musicRunning())playMusic(true)}}
function primeMusic(accepted=false){if(accepted&&!landingReached&&!muted)music?.arm(true)}
function musicLanding(){if(landingReached)return;landingReached=true;try{music?.land()}catch(e){reportMusic('Music start: '+e.message,true)}paintMusic()}
function playMusic(gesture=false){if(landingReached&&!muted)music?.play(gesture)}
// iOS grants audio permission on touchend; pointer capture can retarget it away from the bow.
document.addEventListener('touchend',e=>{if(e.isTrusted&&!giftPinching&&!giftZoomed()&&!e.target.closest?.('.mute')&&(order[step]==='pull'||landingReached&&!musicRunning()))resumeMusicContext(true)},{capture:true,passive:true});
document.addEventListener('pointerup',e=>{if(e.isTrusted&&e.isPrimary&&!giftPinching&&!giftZoomed()&&!e.target.closest?.('.mute')&&(order[step]==='pull'||landingReached&&!musicRunning()))resumeMusicContext(true)},{capture:true,passive:true});
// A genuine click is another activation on Safari; use it to unlock, not to play early.
document.addEventListener('click',e=>{if(!landingReached&&order[step]==='pull'&&e.isTrusted&&e.target.closest?.('#bow'))resumeMusicContext(true)},{capture:true,passive:true});
addEventListener('keydown',e=>{if(!landingReached&&order[step]==='pull'&&(e.key==='Enter'||e.key===' ')&&e.target.closest?.('#bow'))resumeMusicContext(true)},{capture:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&landingReached&&!muted)playMusic()});
// Release media resources when the recipient closes the gift or the preview iframe.
addEventListener('pagehide',e=>{stopBirthdayCall();if(!e.persisted)music?.dispose()});
for(const ev of ['play','pause','ended'])document.addEventListener(ev,e=>{if(e.target.tagName==='VIDEO'&&landingReached&&!muted)playMusic()},true);

/* ---------- Start-up: locked by time, locked by PIN, or open ---------- */
function begin(src){app.removeAttribute('aria-busy');merge(src);buildOrder();step=0;popped=[];cake=-1;letterOpen=false;typed=false;photo=0;initMusic(src&&src.song,!!(src&&src.songUnavailable),src?.songId);render()}
function lockScreen(){const t=Date.parse(gift.unlockAt),n=esc(gift.name||'you');document.body.classList.remove('light');
  const tick=()=>{const s=Math.max(0,Math.floor((t-Date.now())/1000));if(!s){location.reload();return}const p=x=>String(x).padStart(2,'0');
    app.innerHTML=`<section class="page"><div class="heart">🕛</div><h1>Not yet, ${n}…</h1><p>Your surprise opens at midnight.</p><h2 style="font-variant-numeric:tabular-nums">${Math.floor(s/86400)?Math.floor(s/86400)+'d ':''}${p(Math.floor(s%86400/3600))}:${p(Math.floor(s%3600/60))}:${p(s%60)}</h2><p><small>Come back when the clock strikes twelve ✨</small></p></section>`};
  tick();setInterval(tick,1000)}
function pinScreen(){
  const len=gift.len===6?6:4;document.body.classList.add('light');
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
  app.setAttribute('aria-busy','true');app.innerHTML='<p role="status">Preparing your gift…</p>';
}else if(gift&&gift.locked)lockScreen();
else if(gift&&gift.pinRequired)pinScreen();
else begin(gift&&typeof gift==='object'?gift:null);
