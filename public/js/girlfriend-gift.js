(()=>{'use strict';
const root=document.getElementById('gf-gift'),fx=document.getElementById('gf-fx'),preview=new URLSearchParams(location.search).has('preview'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeURL=s=>{try{const u=new URL(s,location.origin);return u.protocol==='https:'||preview&&u.protocol==='blob:'||u.origin===location.origin?u.href:''}catch{return ''}};
let d=null,g={},scene=0,gen=0,busy=false,muted=false,music=null,ctx=null,knocks=0,opened=new Set(),checked=new Set(),galleryIndex=0,pieces=[],selected=-1,letterOpen=false;
let previewSession='';
function previewAction(action,extra={}){if(preview&&parent!==window)parent.postMessage({gfPreviewAction:action,gfPreviewSession:previewSession,...extra},location.origin)}
const pause=ms=>new Promise(r=>setTimeout(r,reduced?0:ms));
const animate=async(el,frames,opts)=>{if(!el||reduced||!el.animate)return;let timer=0,a;try{a=el.animate(frames,{...opts,fill:'forwards'});await Promise.race([a.finished.catch(()=>{}),new Promise(r=>{timer=setTimeout(r,(opts.duration||300)+120)})])}catch{}finally{clearTimeout(timer);a?.cancel()}};
const heartPath='M60 100C20 70 4 48 4 30 4 14 16 4 31 4c12 0 22 6 29 16C67 10 77 4 89 4c15 0 27 10 27 26 0 18-16 40-56 70z';
const heartSVG=`<svg viewBox="0 0 120 110" aria-hidden="true"><defs><radialGradient id="gf-heart-grad" cx="32%" cy="24%" r="85%"><stop stop-color="#ffc6d7"/><stop offset=".45" stop-color="#ed548f"/><stop offset="1" stop-color="#b21d58"/></radialGradient></defs><path d="${heartPath}" fill="url(#gf-heart-grad)"/><ellipse cx="33" cy="25" rx="13" ry="6" fill="#fff" opacity=".72" transform="rotate(-27 33 25)"/></svg>`;
const roseAssets=['/images/gf-rose-pink-v1.svg','/images/gf-rose-peach-v1.svg','/images/gf-rose-ivory-v1.svg'];
const coupleFallback='/images/gf-seated-couple-v1.svg',coupleArtwork='/images/gf-seated-couple-handdrawn.webp';
const introAssets=[...roseAssets,coupleArtwork,coupleFallback];
const introPreload=introAssets.map(src=>{const img=new Image();img.src=src;return img});
async function floral(){
 if(reduced){setScene(1);return}
 const layer=document.createElement('div');layer.className='gf-flowers gf-floral-curtain gf-rose-rain';layer.setAttribute('aria-hidden','true');
 const generation=gen,w=document.documentElement.clientWidth||innerWidth,h=innerHeight;
 const size=Math.max(66,Math.min(132,w/4.55),Math.sqrt(w*h/105)/.68),dx=size*.68,dy=size*.68,cols=Math.ceil(w/dx)+2,rows=Math.ceil(h/dy)+2;
 const fragment=document.createDocumentFragment();
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const i=y*cols+x,el=document.createElement('span'),r=((i*73)%80)-40,delay=y/(rows-1)*820+(i%7)*24;
  el.className='gf-rose';el.style.cssText='width:'+size+'px;left:'+((x-.65+(y%2)*.45)*dx)+'px;top:'+((y-.65)*dy)+'px;--delay:'+delay+'ms;--r:'+r+'deg;--drop:'+Math.max(size*2,(y+.7)*dy)+'px';
  el.style.backgroundImage='url("'+roseAssets[(i*7+y)%3]+'")';fragment.append(el);
 }
 layer.append(fragment);fx.append(layer);document.body.classList.add('gf-floral-active');
 const oldScene=root.querySelector('.gf-scene');if(oldScene)oldScene.classList.add('gf-opening-leave');
 try{
  await pause(1650);if(gen!==generation)return;
  setScene(1);busy=true;document.body.classList.add('gf-intro-await');
  // Open the rose curtain from its middle, moving petals toward the nearest edge.
  const flowers=[...layer.children];layer.classList.add('gf-rose-clearing');
  flowers.forEach((el,i)=>{const x=i%cols,y=Math.floor(i/cols);const center=(x-.65+(y%2)*.45)*dx+size/2;el.style.setProperty('--exit-x',((center<w/2?-1:1)*(w*.65+size))+'px');el.style.setProperty('--exit-delay',Math.abs(center-w/2)/w*180+'ms')});
  await pause(720);
  document.body.classList.remove('gf-intro-await');
 }finally{layer.remove();document.body.classList.remove('gf-floral-active','gf-intro-await');busy=false;const back=document.getElementById('gf-back');if(back)back.disabled=false}
}
function couple(){return '<img class="gf-couple gf-handdrawn" src="'+coupleArtwork+'" width="1254" height="1254" alt="A boy and girl sitting together, holding hands beneath a small heart" decoding="async">'}
/* Birthday heart tree renderer, reused with its original geometry, sprites and growth timing. */
const gfHeartTree=(()=>{
 const reduce=reduced;
 const mk=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
 function lighten(hex,a){const n=parseInt(hex.slice(1),16),c=i=>{let v=n>>i&255;v=a>0?v+(255-v)*a:v*(1+a);return Math.max(0,Math.min(255,v|0))};return`rgb(${c(16)},${c(8)},${c(0)})`}
 let treeRaf=0,leafSprites=null,treeResize=null;
function stopTree(){cancelAnimationFrame(treeRaf);treeRaf=0;if(treeResize){removeEventListener('resize',treeResize);treeResize=null}}
function startTree(cv,onComplete){
  let completed=false;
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
    if(t<5.05){raf=requestAnimationFrame(draw);treeRaf=raf}else{raf=0;treeRaf=0;if(!completed){completed=true;onComplete?.()}} // fully grown and still: stop repainting
  }
  treeResize=()=>{if(!treeRaf&&cv.isConnected){raf=requestAnimationFrame(draw);treeRaf=raf}};addEventListener('resize',treeResize);
  raf=requestAnimationFrame(draw);treeRaf=raf;
}
 return {start:startTree,stop:stopTree};
})();

function armMusic(){if(music&&!muted)music.arm(true)}
function startMusic(){music?.land()}
function soundIcon(){
 return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/>'+(muted?'<path d="m16 9 5 6m0-6-5 6"/>':'<path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>')+'</svg>';
}
function syncSoundButton(){
 const b=document.getElementById('gf-mute');if(!b)return;
 b.innerHTML=soundIcon();b.setAttribute('aria-label',muted?'Unmute sound':'Mute sound');b.setAttribute('aria-pressed',String(muted));b.title=muted?'Sound off':'Sound on';
}
function toggleMusic(){muted=!muted;music?.setMuted(muted);syncSoundButton()}
function controls(){return '<div class="gf-controls"><button id="gf-back" type="button" aria-label="Previous scene"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Back</span></button><button id="gf-mute" type="button" aria-label="'+(muted?'Unmute sound':'Mute sound')+'" aria-pressed="'+String(muted)+'" title="'+(muted?'Sound off':'Sound on')+'">'+soundIcon()+'</button></div>'}
function btn(label,action='next',disabled=false){return `<button class="gf-primary" data-action="${action}" ${disabled?'disabled':''}>${esc(label)} →</button>`}
function progress(n){return '<div class="gf-progress" aria-label="Room '+n+' of 6">'+['♡','▧','✉','♡','✓','✦'].map((icon,i)=>'<i class="'+(i<n?'on':'')+'" aria-hidden="true">'+icon+'</i>').join('')+'</div>'}
function room(n,title,body,action='Continue'){return `<p class="gf-kicker">${n===5?'ROOM 5 · THE PROMISES':n===6?'':'ROOM '+n+' / 6'}</p><h2>${title}</h2>${body}${action?btn(action):''}${progress(n)}`}
let introScrollCleanup=null,bowCleanup=null,treeTapCleanup=null;
function nextMuseumScene(n,dir=1){if(dir>0&&n===3)return 5;if(dir<0&&n===5)return 3;if(!d?.photos?.length){if(dir>0&&n===5)return 8;if(dir<0&&n===8)return 5}return Math.max(0,Math.min(11,n+dir))}
function setScene(n){if(n===4)n=5;if(n===5&&scene!==5)knocks=0;gfHeartTree.stop();treeTapCleanup?.();treeTapCleanup=null;introScrollCleanup?.();introScrollCleanup=null;bowCleanup?.();bowCleanup=null;gen++;busy=false;scene=n;render();window.scrollTo({top:0,behavior:'instant'})}
function render(){
 if(!d)return;
 document.body.classList.toggle('gf-door-scene',scene===5);
 document.body.classList.toggle('gf-promises-scene',scene===10);
 document.body.classList.toggle('gf-keepsake-scene',scene===11);
 document.body.classList.toggle('gf-museum-room',scene>=6);
 document.body.classList.toggle('gf-note-wall-scene',scene===8);
 document.body.classList.toggle('gf-intro-scene',scene===0||scene===1);
 document.body.classList.toggle('gf-postcard-scene',scene===0);
 document.body.classList.toggle('gf-couple-scene',scene===1);
 document.body.classList.toggle('gf-archery-scene',scene===2);
 document.body.classList.toggle('gf-tree-scene',scene===3);
 let x='';
 if(scene===0)x=`<div class="gf-opening-heading"><span aria-hidden="true"></span><p>A little something for you</p><span aria-hidden="true"></span></div><article class="gf-paper gf-post gf-opening-post"><div class="gf-post-top"><div class="gf-post-address"><small>To my favourite person</small><h1 class="gf-script">${esc(d.name)}</h1></div><div class="gf-post-mark" aria-hidden="true"><span class="gf-stamp gf-love-stamp"><svg viewBox="0 0 64 76" fill="none"><rect x="2" y="2" width="60" height="72" stroke="#bca48c" stroke-width=".65"/><path d="M34 57C24 43 38 30 30 15M32 43C22 37 13 42 17 47Q23 53 32 43M32 49Q47 38 50 44Q47 53 32 53" stroke="#849078" stroke-width="1.4" stroke-linecap="round" fill="#9da68a" fill-opacity=".3"/><path d="M31 30C15 26 15 13 25 10C29 3 42 7 43 15C53 22 43 33 31 30Z" fill="#c88c98" stroke="#a86c7c" stroke-width=".8"/><path d="M31 27C19 22 24 12 33 14C43 12 44 25 31 27Z" fill="#e5b6bc" stroke="#ad7181" stroke-width=".6"/><path d="M28 20Q32 15 37 19Q38 25 30 24" stroke="#a66378" stroke-width="1.2" stroke-linecap="round"/><path d="M16 63H48" stroke="#bca48c" stroke-width=".6"/><text x="32" y="70" text-anchor="middle" font-size="5" letter-spacing="1.5" fill="#866653">LOVE</text></svg></span><span class="gf-post-seal">SENT<br>WITH ♡</span></div></div><div class="gf-post-divider" aria-hidden="true"><i></i><svg viewBox="0 0 20 20"><path d="M10 16S2 11 2 6.5C2 2.5 7 1.5 10 5C13 1.5 18 2.5 18 6.5C18 11 10 16 10 16Z" fill="#ad7181"/></svg><i></i></div><div class="gf-post-message"><p>${esc(d.name)},<br>something is waiting for you.<br>Open it with the sound on.</p><div class="gf-post-signature"><small>With love,</small><p class="gf-post-sender">${esc(d.sender)}</p></div></div><span class="gf-paper-corner" aria-hidden="true"></span></article>${btn('Open your gift','open')}<p class="gf-opening-foot">Made just for you ♡</p>`;
 if(scene===1)x=`<section class="gf-intro-first"><div class="gf-intro-bloom" aria-hidden="true"><img src="/images/gf-rose-peach-v1.svg" alt=""><img src="/images/gf-rose-pink-v1.svg" alt=""><img src="/images/gf-rose-ivory-v1.svg" alt=""></div><div class="gf-intro-couple"><p class="gf-script">From me to you.</p><p class="gf-intro-sub">This is how much I love you.</p><div class="gf-intro-art">${couple()}</div><div class="gf-intro-ornament" aria-hidden="true"><span>✦</span><span>♡</span><span>✦</span></div></div><button class="gf-intro-scroll" type="button" data-action="intro-scroll" aria-label="Scroll to the love note"><span>scroll</span><span aria-hidden="true">⌄</span></button></section><section class="gf-intro-note-section" aria-label="A little love note"><article class="gf-intro-note"><span class="gf-note-heart gf-note-heart-top" aria-hidden="true">♥</span><p>In your <em class="gf-note-smile">smile</em>, I found my<br><em class="gf-note-peace">peace.</em></p><p>In your <em class="gf-note-love">love</em>, I found my<br><em class="gf-note-home">home.</em></p><span class="gf-note-heart gf-note-heart-bottom" aria-hidden="true">♥</span></article><button class="gf-intro-enter" type="button" data-action="intro-enter"><span class="gf-intro-enter-script">See what ${esc(d.sender)} built for you</span><span class="gf-intro-tap" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 20V10a2 2 0 0 1 4 0v7l2-1 3 2 3 1v6l-4 4H14l-5-7a2 2 0 0 1 3-2l2 2M9 10a7 7 0 0 1 14 0M6 8a10 10 0 0 1 20 0"/></svg></span><small>tap anywhere to go in</small></button></section>`;
 if(scene===2)x=`<div class="gf-archery-stage"><p class="gf-kicker gf-archery-heading">someone made this, just for you</p><div class="gf-heart-wrap"><div class="gf-heart" id="gf-heart">${heartSVG}</div></div><button class="gf-bow" id="gf-bow" aria-label="Pull and release the bow"><svg viewBox="0 0 180 200" id="gf-bow-art"><path d="M25 36Q30 82 90 100Q150 82 155 36" fill="none" stroke="#68432e" stroke-width="4.8" stroke-linecap="round"/><path d="M25 36Q30 82 90 100Q150 82 155 36" fill="none" stroke="#b18a64" stroke-width="1.1" stroke-linecap="round"/><path id="gf-string" d="M25 36L90 36 155 36" fill="none" stroke="#8f7770" stroke-width="1.2"/><rect x="85" y="88" width="10" height="26" rx="3" fill="#493024"/><g id="gf-shaft"><path d="M90 40V-30" stroke="#825d42" stroke-width="2.4"/><path d="M90-35q-10-8-4-10q4-2 4 3q4-5 8-2q6 5-8 9Z" fill="#d6a340"/><path d="M90 19q-12 8-8 22l8-7 8 7q4-14-8-22Z" fill="#b83c68"/></g></svg></button><p class="gf-kicker gf-archery-hint">PULL &amp; LET GO</p><div class="gf-archery-message" aria-hidden="true"><p>${esc(g.first||'I was thinking about you.')}</p><span aria-hidden="true">— ♡ —</span></div><button class="gf-archery-continue" type="button" data-action="archery-continue" hidden>tap to keep going</button></div>`;
 if(scene===3)x=`<div class="gf-tree-stage"><div class="gf-tree-rays" aria-hidden="true"></div><div class="gf-tree-canvas-wrap"><canvas id="gf-heart-tree" class="gf-tree-canvas" aria-hidden="true"></canvas></div><div class="gf-tree-copy"><p class="gf-kicker">MADE FOR YOU, BY HAND</p><h1 class="gf-hand">It's always been you</h1><p>and every ordinary day with you</p><button class="gf-tree-tap" type="button" id="gf-tree-tap" disabled>tap anywhere to enter <span aria-hidden="true">♡</span></button></div></div>`;

 if(scene===5)x=`<div class="gf-museum"><div class="gf-museum-head"><p class="gf-museum-badge"><span>♥</span> Someone wanted you to know</p><p class="gf-kicker">CLOSED TO EVERYONE. EXCEPT YOU.</p><h1>${esc(d.sender)} built you a <em>museum</em>.</h1><p class="gf-museum-rule">Knock three times. That's the rule.</p></div><div class="gf-museum-door-slot"><div class="gf-museum-arch" id="gf-museum-arch"><div class="gf-museum-light"><div class="gf-museum-welcome"><h2>Come in, ${esc(d.name)}.</h2><p>6 rooms, and every one of them is about you.</p></div></div><div class="gf-door gf-museum-door" id="gf-door"><span class="gf-door-panel gf-door-panel-top"></span><span class="gf-door-panel gf-door-panel-bottom"></span><span class="plate">The Museum of ${esc(d.name)}<br>one visitor only</span><button class="gf-knocker" id="gf-brass-ring" type="button" aria-label="Knock on the brass ring, ${knocks} of 3 knocks"><i aria-hidden="true"></i></button><span class="gf-knock-ripples" aria-hidden="true"></span><span class="gf-door-gold" aria-hidden="true"></span></div></div></div><div class="gf-museum-status" role="status"><span class="gf-knock-dots">${[0,1,2].map(i=>`<i class="${i<knocks?'on':''}"></i>`).join('')}</span><small id="knock-count">${knocks===0?'Tap the brass ring ☚':knocks+' / 3 knocks'}</small></div></div>`;
 if(scene===6)x=room(1,'A little gallery',d.photos.length?`<div class="gf-gallery">${d.photos.map((u,i)=>`<figure class="gf-polaroid"><img src="${esc(safeURL(u))}" alt="Memory ${i+1}" loading="lazy" decoding="async"><figcaption>${esc(d.captions?.[i]||'A little memory')}</figcaption></figure>`).join('')}</div>`:'<div class="gf-paper"><p class="gf-hand">All the memories still to make together ♡</p></div>');
 if(scene===7){if(d.photos.length){if(!pieces.length)pieces=[4,0,2,6,1,8,3,7,5];const solved=pieces.every((v,i)=>v===i);x=room(2,'Put us back together',`<p>Tap two tiles to swap them.</p><div class="gf-puzzle">${pieces.map((v,i)=>`<button class="gf-piece ${selected===i?'selected':''}" data-piece="${i}" aria-label="Puzzle tile ${i+1}" style="background-image:url('${esc(safeURL(d.photos[0]).replace(/'/g,'%27'))}');background-position:${v%3*50}% ${Math.floor(v/3)*50}%"></button>`).join('')}</div><p id="gf-puzzle-status" role="status">${solved?'You did it! ♡':'Put the picture together, one piece at a time.'}</p>`+(solved?btn('Continue'):'<button class="gf-secondary" data-action="next">Skip puzzle</button>'),null)}else x=room(2,'Our little moments','<p>Every day with you is a memory worth keeping.</p>')}
 if(scene===9)x=room(4,'A letter from the heart',letterOpen?`<div class="gf-paper gf-letter-wrap"><p class="gf-hand">My dearest ${esc(d.name)},</p><p class="gf-letter">${esc(d.letter)}</p><p>${esc(g.sticker||'♡')} · ${esc(d.sender)}</p>${d.voice?`<audio controls preload="none" src="${esc(safeURL(d.voice))}"></audio>`:''}</div>`:`<button class="gf-envelope" data-action="letter" aria-label="Break the wax seal"><span class="seal">${esc(g.seal||'♡')}</span></button><p>Tap the seal to open your letter.</p>`,letterOpen?'Continue':null);
 if(scene===8)x=`<div class="gf-note-wall"><p class="gf-kicker">ROOM 3 · THE NOTE WALL</p><h2>${esc(d.sender)} wrote these <em>about you</em></h2><p class="gf-note-instruction">Tap each note to open it.</p><div class="gf-room-grid" data-note-count="${d.reasons.length}">${d.reasons.map((v,i)=>`<button type="button" class="gf-note-card ${opened.has(i)?'open':''}" data-note="${i}" aria-pressed="${opened.has(i)}"><span class="gf-note-inner"><span class="gf-note-front"><svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><rect x="7" y="4" width="18" height="24" rx="2" fill="#d9b8c3" stroke="#aa7a91"/><path d="M11 10h10m-10 4h10m-10 4h7" stroke="#956678" stroke-linecap="round"/></svg><small>NOTE ${i+1}</small></span><span class="gf-note-back">${esc(v)}</span></span></button>`).join('')}</div><p class="gf-note-count" role="status">${opened.size} of ${d.reasons.length} opened</p>${btn(opened.size===d.reasons.length?'Next room':'Open every note first','next',opened.size!==d.reasons.length)}${progress(3)}</div>`;
 if(scene===10)x=room(5,"Tick the ones you'll <em>hold on to.</em>",`<div class="gf-paper gf-promise-paper"><h2>Our promises</h2><p class="gf-kicker">BETWEEN ${esc(d.sender)} AND ${esc(d.name)}</p><div class="gf-checklist">${g.promises.map((v,i)=>`<label><input type="checkbox" data-promise="${i}" ${checked.has(i)?'checked':''}><span>${esc(v)}</span></label>`).join('')}</div></div>${btn(checked.size===g.promises.length?'Make it official':'Tick every promise ('+checked.size+'/'+g.promises.length+')','seal',checked.size!==g.promises.length)}`,null);
 if(scene===11){const days=g.year&&g.month?Math.max(0,Math.floor((Date.now()-new Date(g.year,g.month-1,1))/86400000)):null;const hearts=Array.from({length:22},(_,i)=>`<span style="--hx:${(i*37+9)%96}%;--hy:${(i*47+8)%95}%;--hs:${12+i%5*6}px;--hr:${i*19%45-22}deg">♥</span>`).join('');x=`<div class="gf-finale"><div class="gf-final-hearts" aria-hidden="true"><span>♥</span><span>♥</span><span>♥</span></div><h2>I love you, <em>${esc(d.name)}</em>.</h2><div class="gf-paper gf-keep gf-final-card"><div class="gf-final-pattern" aria-hidden="true">${hearts}</div><div class="gf-final-names"><p class="gf-kicker">I LOVE YOU</p><p class="gf-script">${esc(d.name)} &amp; ${esc(d.sender)}</p></div><span class="gf-final-rule" aria-hidden="true"></span>${days!==null?`<div class="gf-final-days"><p class="gf-count">${days}</p><p>Days of us, and counting</p></div>`:''}<p class="gf-final-quote">“${esc(d.reasons[0]||g.first||'You are my favourite person.')}”</p><div class="gf-final-sign"><span aria-hidden="true">♥</span><small>made by hand, for one person</small></div></div>${preview?`<p class="gf-final-caption">That is the whole thing — end to end, exactly as ${esc(d.name)} will get it.</p><section class="gf-final-checkout"><h3>Happy with it? <span aria-hidden="true">👌</span></h3><p>Get the link and send it to ${esc(d.name)}. Use ← Back at the top if you want to change something first.</p><button type="button" class="gf-primary" data-action="final-checkout">Create the link for ${esc(d.name)} →</button><small>🔒 One-time payment · no account needed</small></section>`:`<p class="gf-final-caption">That is the whole thing — and to me, exactly as it will always be.</p><button class="gf-secondary gf-final-replay" data-action="replay">Replay surprise</button><p class="gf-footer">Made with LovNote</p>`}<div class="gf-final-progress" aria-label="Gift experience complete">${['🎀','🏹','🚪','📝','🤞','🎁'].map((icon,i)=>`<span class="${i===5?'current':'complete'}" aria-hidden="true">${icon}</span>`).join('')}</div></div>`}
 root.innerHTML=controls()+'<section class="gf-scene">'+x+'</section>';document.getElementById('gf-back').disabled=(!preview&&scene===0)||busy;document.getElementById('gf-back').onclick=()=>{if(busy)return;if(scene>0)setScene(nextMuseumScene(scene,-1));else if(preview)previewAction('review')};document.getElementById('gf-mute').onclick=toggleMusic;
 if(scene===1)wireIntroSwipe();
 if(scene===3){const canvas=document.getElementById('gf-heart-tree'),complete=wireTreeTap();if(canvas&&canvas.getContext('2d'))gfHeartTree.start(canvas,complete);else complete?.()}
 if(scene===2)wireBow();if(scene===5)document.getElementById('gf-brass-ring').onclick=knock;
}
function updatePuzzle(n){
 if(scene!==7||!Number.isInteger(n)||n<0||n>=pieces.length)return;
 if(selected<0)selected=n;else{[pieces[selected],pieces[n]]=[pieces[n],pieces[selected]];selected=-1}
 root.querySelectorAll('[data-piece]').forEach(tile=>{const i=Number(tile.dataset.piece),v=pieces[i];tile.classList.toggle('selected',i===selected);tile.setAttribute('aria-pressed',String(i===selected));tile.style.backgroundPosition=(v%3*50)+'% '+(Math.floor(v/3)*50)+'%'});
 const solved=pieces.every((v,i)=>v===i),status=document.getElementById('gf-puzzle-status'),next=root.querySelector('[data-action="next"]');
 if(status)status.textContent=solved?'You did it! ♡':'Put the picture together, one piece at a time.';
 if(next){next.className=solved?'gf-primary':'gf-secondary';next.textContent=solved?'Continue →':'Skip puzzle'}
}
root.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t||busy)return;if(t.dataset.note!==undefined){openMuseumNote(t);return}if(t.dataset.piece!==undefined){updatePuzzle(Number(t.dataset.piece));return}switch(t.dataset.action){case 'open':busy=true;t.disabled=true;armMusic();if(reduced)setScene(1);else await floral();break;case 'intro-scroll':if(scene===1)scrollIntroNote();break;case 'intro-enter':if(scene===1)await enterFromIntro();break;case 'archery-continue':if(scene===2)await revealLoveTitle();break;case 'next':setScene(nextMuseumScene(scene));break;case 'letter':letterOpen=true;render();break;case 'seal':await sealPromises();break;case 'final-checkout':if(preview&&scene===11){if(parent!==window)previewAction('checkout');else location.href='/girlfriend'}break;case 'replay':opened.clear();checked.clear();pieces=[];selected=-1;letterOpen=false;knocks=0;music?.reset();setScene(0);break}});
root.addEventListener('change',e=>{if(e.target.dataset.promise===undefined)return;if(busy)return;const i=Number(e.target.dataset.promise);e.target.checked?checked.add(i):checked.delete(i);const b=root.querySelector('[data-action="seal"]');b.disabled=checked.size!==g.promises.length;b.textContent=checked.size===g.promises.length?'Make it official →':'Tick every promise ('+checked.size+'/'+g.promises.length+') →'});
/* The full-screen tree is tappable, without hijacking pinch zoom or a swipe. */
async function sealPromises(){
 if(busy||scene!==10||checked.size!==g.promises.length)return;
 const paper=root.querySelector('.gf-promise-paper'),button=root.querySelector('[data-action="seal"]'),back=document.getElementById('gf-back');
 if(!paper||!button)return;busy=true;const generation=gen,live=()=>scene===10&&gen===generation;
 button.disabled=true;button.textContent='Sealing your promises…';if(back)back.disabled=true;
 paper.querySelectorAll('input').forEach(i=>i.disabled=true);
 let confetti=null;
 try{
  const seal=document.createElement('div');seal.className='gf-promise-stamp';seal.setAttribute('role','status');
  seal.innerHTML='<strong>SEALED</strong><span>♡ &nbsp; WITH LOVE &nbsp; ♡</span>';
  paper.append(seal);await pause(320);if(!live())return;
  navigator.vibrate?.(24);paper.classList.add('gf-promise-pressed');button.textContent='Sealed ♡';
  if(!reduced){confetti=document.createElement('div');confetti.className='gf-seal-confetti';confetti.setAttribute('aria-hidden','true');for(let i=0;i<36;i++){const el=document.createElement('i');el.style.cssText='--x:'+((i*71)%100)+'%;--dx:'+((i*31)%180-90)+'px;--rot:'+((i*97)%650-325)+'deg;--delay:'+(i%9*35)+'ms;--duration:'+(900+i%7*130)+'ms;--c:'+['#b93d6c','#e995ae','#d3a252','#f0cb7a'][i%4];confetti.append(el)}fx.append(confetti)}
  await pause(1050);if(live()){setScene(11);await pause(1350)}
 }finally{confetti?.remove();if(live()){busy=false;if(back)back.disabled=false;button.disabled=false;paper.querySelectorAll('input').forEach(i=>i.disabled=false)}}
}
function wireTreeTap(){
 const stage=root.querySelector('.gf-tree-stage'),hint=document.getElementById('gf-tree-tap');if(!stage||!hint)return;
 const abort=new AbortController(),signal=abort.signal,generation=gen;
 let ready=false,down=null,tapped=false;
 const zoomed=()=>Math.abs((window.visualViewport?.scale||1)-1)>.06;
 let timer=0,done=false;
 const go=()=>{if(!ready||busy||scene!==3||gen!==generation||zoomed()||document.hidden)return false;done=true;clearTimeout(timer);setScene(5);return true};
 const auto=()=>{if(done||scene!==3||gen!==generation)return;if(!go())timer=setTimeout(auto,350)};
 const enable=()=>{if(!ready&&scene===3&&gen===generation){ready=true;hint.disabled=false;stage.classList.add('gf-tree-ready');timer=setTimeout(auto,reduced?900:1900)}};
 stage.addEventListener('pointerdown',e=>{tapped=false;down=e.isPrimary&&!zoomed()?{id:e.pointerId,x:e.clientX,y:e.clientY}:null},{passive:true,signal});
 stage.addEventListener('pointercancel',()=>{down=null;tapped=false},{passive:true,signal});
 stage.addEventListener('pointerup',e=>{tapped=!!(down&&e.pointerId===down.id&&!zoomed()&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<12);down=null},{passive:true,signal});
 stage.addEventListener('touchstart',e=>{if(e.touches.length>1){down=null;tapped=false}},{passive:true,signal});
 stage.addEventListener('click',e=>{if(e.target.closest('button'))return;if(tapped)go();tapped=false},{signal});
 hint.addEventListener('click',e=>{e.stopPropagation();go()},{signal});
 treeTapCleanup=()=>{done=true;clearTimeout(timer);abort.abort()};return enable;
}
function openMuseumNote(card){
 const n=Number(card.dataset.note);if(!Number.isInteger(n)||n<0||n>=d.reasons.length||opened.has(n))return;
 opened.add(n);card.classList.add('open');card.setAttribute('aria-pressed','true');navigator.vibrate?.(9);
 const count=root.querySelector('.gf-note-count'),next=root.querySelector('[data-action="next"]');
 if(count)count.textContent=opened.size+' of '+d.reasons.length+' opened';
 if(next){const all=opened.size===d.reasons.length;next.disabled=!all;next.textContent=all?'Next room →':'Open every note first →'}
}
let lastKnock=0;
async function knock(){
 if(busy||scene!==5||knocks>=3)return;
 const now=performance.now();if(knocks&&now-lastKnock<260)return;lastKnock=now;
 const door=document.getElementById('gf-door'),ring=document.getElementById('gf-brass-ring'),arch=document.getElementById('gf-museum-arch'),count=document.getElementById('knock-count'),back=document.getElementById('gf-back'),generation=gen,live=()=>gen===generation&&scene===5;
 if(!door||!ring||!arch||!count)return;
 knocks++;count.textContent=knocks+' / 3 knocks';ring.setAttribute('aria-label','Knock on the brass ring, '+knocks+' of 3 knocks');
 root.querySelectorAll('.gf-knock-dots i').forEach((el,i)=>el.classList.toggle('on',i<knocks));
 navigator.vibrate?.(18);door.classList.remove('knock');void door.offsetWidth;door.classList.add('knock');
 if(!reduced){const ripple=document.createElement('i');ripple.className='gf-knock-wave';door.querySelector('.gf-knock-ripples').append(ripple);ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});setTimeout(()=>ripple.remove(),850)}
 if(knocks<3)return;
 busy=true;ring.disabled=true;if(back)back.disabled=true;
 try{
  arch.classList.add('gf-door-unlock');count.textContent='Opening your museum…';
  await pause(480);if(!live())return;
  arch.classList.add('gf-door-opening');
  await pause(850);if(!live())return;
  arch.classList.add('gf-door-open');count.textContent='Walking you in…';
  await pause(1250);if(!live())return;
  root.querySelector('.gf-museum')?.classList.add('gf-museum-entering');
  await pause(420);if(live())setScene(nextMuseumScene(5));
 }finally{if(live()){busy=false;if(back)back.disabled=false}}
}
function scrollIntroNote(){
 const section=root.querySelector('.gf-intro-note-section');if(section) section.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
}
async function enterFromIntro(){
 if(busy||scene!==1)return;busy=true;armMusic();
 const generation=gen,panel=root.querySelector('.gf-intro-note-section');
 if(panel&&!reduced){panel.classList.add('gf-intro-exit');await pause(310)}
 if(gen===generation&&scene===1){setScene(2);document.body.classList.add('gf-archery-enter');requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove('gf-archery-enter')))}
}
function wireIntroSwipe(){
 const first=root.querySelector('.gf-intro-first'),note=root.querySelector('.gf-intro-note-section'),art=root.querySelector('.gf-couple');
 if(!first||!note)return;
 const abort=new AbortController(),signal=abort.signal;let frame=0;
 if(art){const fallback=()=>{if(!art.isConnected||art.src.endsWith(coupleFallback))return;art.src=coupleFallback;art.width=420;art.height=300;art.classList.remove('gf-handdrawn')};art.addEventListener('error',fallback,{once:true,signal});if(art.complete&&!art.naturalWidth)fallback()}

 const zoomed=()=>Math.abs((window.visualViewport?.scale||1)-1)>.06;
 const update=()=>{frame=0;if(scene!==1||zoomed())return;const bounds=note.getBoundingClientRect(),vh=innerHeight;const p=Math.max(0,Math.min(1,(vh-bounds.top)/(vh*.48)));note.style.setProperty('--note-progress',String(p));const fade=Math.max(0,Math.min(1,(bounds.top-vh*.2)/(vh*.8)));first.style.setProperty('--intro-away',String(1-fade));if(p>.12)note.classList.add('gf-note-visible')};
 const scroll=()=>{if(!frame)frame=requestAnimationFrame(update)};
 addEventListener('scroll',scroll,{passive:true,signal});addEventListener('resize',scroll,{passive:true,signal});
 // A real tap on the second screen is the final step, never a swipe or pinch.
 let touch=null;
 note.addEventListener('pointerdown',e=>{touch=e.isPrimary&&!zoomed()?{id:e.pointerId,x:e.clientX,y:e.clientY}:null},{passive:true,signal});
 note.addEventListener('pointercancel',()=>{touch=null},{passive:true,signal});
 note.addEventListener('pointerup',e=>{const t=touch;touch=null;if(!t||t.id!==e.pointerId||zoomed()||busy||e.target.closest('button'))return;if(Math.hypot(e.clientX-t.x,e.clientY-t.y)<10&&note.getBoundingClientRect().top<innerHeight*.35)enterFromIntro()},{passive:true,signal});
 introScrollCleanup?.();introScrollCleanup=()=>{abort.abort();cancelAnimationFrame(frame)};
 scroll();
}
function bowPoint(svg,x,y){
 const m=svg.getScreenCTM();if(!m)return null;const pt=svg.createSVGPoint();pt.x=x;pt.y=y;return pt.matrixTransform(m);
}
function wireBow(){
 const b=document.getElementById('gf-bow'),svg=document.getElementById('gf-bow-art'),str=document.getElementById('gf-string'),shaft=document.getElementById('gf-shaft'),heart=document.getElementById('gf-heart');
 if(!b||!svg||!str||!shaft||!heart)return;
 const abort=new AbortController(),signal=abort.signal;let drag=null,frame=0,pull=0,queued=0,aimAngle=0;
 const zoomed=()=>Math.abs((window.visualViewport?.scale||1)-1)>.06;
 const pose=p=>{pull=p;str.setAttribute('d','M25 36L90 '+(36+p)+' 155 36');shaft.setAttribute('transform','translate(0 '+p+')')};
 const aim=()=>{if(busy||drag||zoomed())return;const r=b.getBoundingClientRect(),h=heart.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height*.18;aimAngle=Math.atan2(h.left+h.width/2-x,y-(h.top+h.height/2));svg.style.transform='rotate('+aimAngle+'rad)'};
 const localY=e=>{try{const m=svg.getScreenCTM();if(!m)return NaN;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(m.inverse()).y}catch{return NaN}};
 const clear=()=>{if(frame)cancelAnimationFrame(frame);frame=0};
 const cancel=()=>{drag=null;clear();b.classList.remove('gf-pulling');pose(0)};
 b.onpointerdown=e=>{if(busy||b.disabled||!e.isPrimary||zoomed()||(e.pointerType==='mouse'&&e.button!==0))return;aim();const y=localY(e);if(!Number.isFinite(y))return;drag={id:e.pointerId,y};queued=0;b.classList.add('gf-pulling');try{b.setPointerCapture(e.pointerId)}catch{}armMusic()};
 b.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;if(zoomed())return cancel();const y=localY(e);if(!Number.isFinite(y))return;queued=Math.max(0,Math.min(65,y-drag.y));if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(drag)pose(queued)})};
 b.onpointercancel=cancel;b.onlostpointercapture=()=>{if(drag)cancel()};
 b.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;const y=localY(e),p=Number.isFinite(y)?Math.max(0,Math.min(65,y-drag.y)):pull;drag=null;clear();b.classList.remove('gf-pulling');if(zoomed()||p<8){pose(0);return}pose(p);armMusic();shoot(p)};
 b.onclick=e=>{if(e.detail===0&&!busy&&!b.disabled&&!zoomed()){armMusic();pose(30);shoot(30)}};
 b.addEventListener('touchstart',e=>{if(e.touches.length>1)cancel()},{passive:true,signal});
 addEventListener('resize',aim,{passive:true,signal});window.visualViewport?.addEventListener('resize',()=>{if(zoomed())cancel();else aim()},{passive:true,signal});
 bowCleanup=()=>{abort.abort();cancel();b.onpointerdown=b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=b.onclick=null};
 aim();requestAnimationFrame(aim);
}
/* All timings below follow the reference: hit, burst, shrink, message, tap, title, gold wipe. */
function gfBurst(x,y){
 if(reduced)return;
 const colors=['#c52f63','#ed81a9','#dcac4b','#ecbc66','#a52c59'];
 for(let i=0;i<24;i++){
  const e=document.createElement('span');e.className='gf-hit-particle';e.textContent='♥';
  const angle=(i*137.508)*Math.PI/180,r=30+(i*17%100),dx=Math.cos(angle)*r,dy=Math.sin(angle)*r-55;
  e.style.cssText='left:'+x+'px;top:'+y+'px;color:'+colors[i%colors.length]+';font-size:'+(9+i%5*3)+'px';fx.append(e);
  animate(e,[{transform:'translate(-50%,-50%) scale(.15)',opacity:0},{transform:'translate('+dx*.35+'px,'+dy*.35+'px) scale(1)',opacity:1,offset:.18},{transform:'translate('+dx+'px,'+(dy-35)+'px) rotate('+((i*31)%120-60)+'deg) scale(.65)',opacity:0}],{duration:700+i%7*90,easing:'cubic-bezier(.18,.65,.28,1)'}).finally(()=>e.remove());
 }
}
async function shoot(pull){
 if(busy)return;busy=true;armMusic();const generation=gen,live=()=>gen===generation&&scene===2;
 const heart=document.getElementById('gf-heart'),bow=document.getElementById('gf-bow'),svg=document.getElementById('gf-bow-art'),shaft=document.getElementById('gf-shaft'),str=document.getElementById('gf-string'),stage=root.querySelector('.gf-archery-stage'),back=document.getElementById('gf-back'),hint=stage.querySelector('.gf-archery-hint'),next=stage.querySelector('.gf-archery-continue');
 if(back)back.disabled=true;
 if(music&&!muted&&!music.prepared){hint.textContent='PREPARING YOUR SURPRISE…';try{await music.waitUntilPrepared(1600)}catch{}}
 if(!live())return;let arrow=null;
 try{
  const launch=bowPoint(svg,90,-35+pull);
  const pulse=getComputedStyle(heart).transform;heart.style.animation='none';heart.style.transform='none';
  const h=heart.getBoundingClientRect(),cx=h.left+h.width/2,cy=h.top+h.height/2;
  if(!reduced&&pulse!=='none')heart.animate([{transform:pulse},{transform:'none'}],{duration:150,easing:'ease-out'});
  hint.style.opacity='0';stage.classList.add('gf-firing');
  const br=bow.getBoundingClientRect(),x=launch?.x??br.left+br.width/2,y=launch?.y??br.top;
  const angle=Math.atan2(cy-y,cx-x),ux=Math.cos(angle),uy=Math.sin(angle),length=Math.max(45,Math.min(82,br.width*.62)),half=length*.48;
  const startX=x-half*ux,startY=y-half*uy,endX=cx-half*ux,endY=cy-half*uy;
  arrow=document.createElement('div');arrow.className='gf-arrow';arrow.innerHTML='<svg viewBox="0 0 100 26"><path d="M7 13h85" stroke="#765139" stroke-width="2.5"/><path d="M99 13q-9-14-12-4q-5-5-8 1q-2 5 20 3Z" fill="#d7aa43"/><path d="M4 13 0 4q13 0 20 9Q13 26 0 22Z" fill="#b63b64"/></svg>';
  arrow.style.cssText='width:'+length+'px;height:'+length*.26+'px;left:'+(startX-length/2)+'px;top:'+(startY-length*.13)+'px';fx.append(arrow);shaft.style.visibility='hidden';bow.disabled=true;
  const T=(dx,dy)=>'translate3d('+dx+'px,'+dy+'px,0) rotate('+angle+'rad)';
  arrow.style.transform=T(0,0);
  const snap=performance.now(),release=now=>{if(!live())return;const t=(now-snap)/1000,v=t<.26?pull*Math.exp(-22*t)*Math.cos(28*t):0;str.setAttribute('d','M25 36L90 '+(36+v)+' 155 36');if(t<.26)requestAnimationFrame(release)};
  if(reduced)str.setAttribute('d','M25 36L90 36 155 36');else requestAnimationFrame(release);
  const flight=T(endX-startX,endY-startY);
  await animate(arrow,[{transform:T(0,0)},{transform:flight}],{duration:Math.max(190,Math.min(330,Math.hypot(cx-x,cy-y)/1.5)),easing:'cubic-bezier(.32,.65,.52,1)'});
  if(!live())return;arrow.style.transform=flight;stage.classList.add('gf-heart-struck');gfBurst(cx,cy);
  // The arrow remains visibly embedded for the impact bounce.
  await Promise.all([animate(heart,[{transform:'scale(1)'},{transform:'scale(1.12)',offset:.22},{transform:'scale(.98)',offset:.57},{transform:'scale(1.13)',offset:.88},{transform:'scale(1.1)'}],{duration:490,easing:'ease-in-out'}),animate(arrow,[{opacity:1},{opacity:1,offset:.65},{opacity:0}],{duration:490,easing:'ease-out'})]);
  if(!live())return;arrow.remove();arrow=null;heart.style.transform='scale(1.1)';
  // This reference has no falling heart: play on completion of its in-place collapse.
  await animate(heart,[{transform:'scale(1.1)',opacity:1},{transform:'scale(.66)',opacity:1,offset:.48},{transform:'scale(.08)',opacity:0}],{duration:280,easing:'cubic-bezier(.4,0,.5,1)'});
  if(!live())return;heart.style.opacity='0';heart.style.transform='scale(.08)';startMusic();stage.classList.add('gf-contact-message');
  stage.querySelector('.gf-archery-message').removeAttribute('aria-hidden');
  await pause(850);if(!live())return;next.hidden=false;
  // Require a fresh tap, never auto advance or require a sound-button press.
  stage.addEventListener('click',e=>{if(live()&&!busy&&!e.target.closest('button')&&!next.hidden)revealLoveTitle()});
 }catch(err){console.warn('Girlfriend archery recovery',err);if(live()){heart.style.opacity='0';stage.classList.add('gf-contact-message');next.hidden=false;stage.querySelector('.gf-archery-message').removeAttribute('aria-hidden')}}
 finally{arrow?.remove();if(live()){busy=false;if(back)back.disabled=false}}
}
async function revealLoveTitle(){
 if(busy||scene!==2)return;const stage=root.querySelector('.gf-archery-stage'),next=stage?.querySelector('.gf-archery-continue');if(!stage||!next||next.hidden)return;
 busy=true;armMusic();const generation=gen,live=()=>gen===generation&&scene===2,back=document.getElementById('gf-back');if(back)back.disabled=true;next.disabled=true;
 let orb=null,title=null,flash=null;
 try{
  const h=document.getElementById('gf-heart').getBoundingClientRect(),ox=h.left+h.width/2,oy=h.top+h.height/2,size=90;
  const radius=Math.max(...[[0,0],[innerWidth,0],[0,innerHeight],[innerWidth,innerHeight]].map(([x,y])=>Math.hypot(x-ox,y-oy))),cover=2.12*radius/size;
  orb=document.createElement('div');orb.className='gf-orb gf-reference-orb';orb.style.cssText='width:'+size+'px;height:'+size+'px;left:'+(ox-size/2)+'px;top:'+(oy-size/2)+'px;transform:scale(.03)';fx.append(orb);
  const grow=!reduced&&orb.animate?orb.animate([{transform:'scale(.03)'},{transform:'scale('+cover+')'}],{duration:490,easing:'cubic-bezier(.28,.05,.25,1)',fill:'forwards'}):null;
  if(grow)await Promise.race([grow.finished.catch(()=>{}),pause(610)]);
  if(!live())return;orb.style.transform='scale('+cover+')';grow?.cancel();
  title=document.createElement('div');title.className='gf-title-scene gf-reference-title';title.innerHTML=(preview?'<span class="gf-title-preview-badge">PREVIEW</span>':'')+'<div class="gf-title-card"><p class="gf-title-kicker">this one is for you...</p><h1><span>I Love</span><span>You</span></h1><svg class="gf-title-underline" viewBox="0 0 180 18" aria-hidden="true"><path d="M5 11Q85 -3 175 12Q135 14 70 14" fill="none" stroke="#f3d17c" stroke-width="2" stroke-linecap="round" pathLength="1"/></svg><p class="gf-title-dedication">to the best thing that ever happened to me</p></div>';fx.append(title);document.body.classList.add('gf-love-title-active');orb.remove();orb=null;
  await pause(2050);if(!live())return;
  flash=document.createElement('div');flash.className='gf-golden-wipe';fx.append(flash);
  await animate(flash,[{transform:'scale(.04)',opacity:0},{transform:'scale(.3)',opacity:1,offset:.18},{transform:'scale(1.7)',opacity:1}],{duration:440,easing:'cubic-bezier(.3,.05,.3,1)'});
  if(!live())return;flash.style.transform='scale(1.7)';flash.style.opacity='1';
  music?.finishLanding();document.body.classList.remove('gf-love-title-active');setScene(3);title.remove();title=null;
  await animate(flash,[{opacity:1},{opacity:0}],{duration:430,easing:'ease-out'});
 }catch(err){console.warn('Girlfriend title recovery',err);if(live()){music?.finishLanding();setScene(3)}}
 finally{document.body.classList.remove('gf-love-title-active');orb?.remove();title?.remove();flash?.remove();if(live()){busy=false;if(back)back.disabled=false;next.disabled=false}}
}
function gate(data,localPreview=null){
 const isLocal=!!(preview&&localPreview),len=Number(data.len)===6?6:4;
 document.body.classList.add('gf-locked-gift');
 const envelope='<svg class="gf-lock-envelope" viewBox="0 0 240 150" aria-hidden="true"><rect x="3" y="3" width="234" height="144" rx="11" fill="#fffaf6" stroke="#dec2ca" stroke-width="2.5"/><path d="M4 13 120 94 236 13" fill="none" stroke="#dec2ca" stroke-width="2.5" stroke-linejoin="round"/><circle cx="120" cy="90" r="30" fill="#a52c59"/><g fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="107" y="88" width="26" height="17" rx="3"/><path d="M112 88v-5a8 8 0 0 1 16 0v5"/></g></svg>';
 root.innerHTML=`<section class="gf-lock-screen" aria-labelledby="gf-lock-title">${isLocal?'<span class="gf-lock-preview-label">Preview</span>':''}<div class="gf-lock-main">${envelope}<p class="gf-lock-kicker">A private gift</p><h1 id="gf-lock-title">For ${esc(data.name)}</h1><p class="gf-lock-copy">${esc(data.sender||'Someone special')} locked this gift. Enter the ${len}-digit PIN to open it.</p><form class="gf-lock-form"><div class="gf-lock-input" style="--digits:${len}"><div class="gf-lock-digits" aria-hidden="true">${Array.from({length:len},()=>'<span></span>').join('')}</div><input id="gf-pin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="${len}" autocomplete="off" aria-label="Enter ${len}-digit gift PIN" value=""></div><p class="gf-lock-help">${data.hint?'Hint: '+esc(data.hint):'Ask '+esc(data.sender||'the sender')+' if you do not have it.'}</p><button class="gf-primary" id="unlock" type="submit">Open the gift</button><p id="pin-error" class="gf-lock-error" role="status" aria-live="polite"></p></form>${isLocal?'<div class="gf-lock-links"><button type="button" data-lock-action="edit">Back to edit</button><button type="button" data-lock-action="pin">Change PIN</button></div>':''}</div></section>`;
 const input=root.querySelector('#gf-pin'),button=root.querySelector('#unlock'),error=root.querySelector('#pin-error'),form=root.querySelector('.gf-lock-form');let errorTimer=0;
 function sync(){const value=input.value.replace(/\D/g,'').slice(0,len);if(input.value!==value)input.value=value;root.querySelectorAll('.gf-lock-digits span').forEach((cell,i)=>{cell.textContent=value[i]||'';cell.classList.toggle('is-current',i===Math.min(value.length,len-1))})}
 function showError(message){clearTimeout(errorTimer);error.textContent=message;errorTimer=setTimeout(()=>{error.textContent=''},1800)}
 input.addEventListener('input',sync);sync();
 form.onsubmit=async e=>{e.preventDefault();if(button.disabled)return;const pin=input.value;if(pin.length!==len){showError('Enter the full '+len+'-digit PIN first 🔒');return}button.disabled=true;
 try{if(isLocal){if(pin!==localPreview.pin)throw Error('That PIN doesn’t match. Try again 💕');clearTimeout(errorTimer);input.blur();form.classList.add('is-verified');button.textContent='Opening your gift…';await pause(430);begin(localPreview.gift);previewAction('unlocked')}
 else{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:data.id,pin})});const j=await r.json();if(!r.ok)throw Error(j.error||'Could not unlock');clearTimeout(errorTimer);input.blur();form.classList.add('is-verified');button.textContent='Opening your gift…';await pause(430);begin(j)}}
 catch(e){showError(e.message||'Could not unlock');button.disabled=false}
 };
 if(isLocal)root.querySelectorAll('[data-lock-action]').forEach(b=>b.onclick=()=>previewAction(b.dataset.lockAction));
}
function begin(data){if(data.pinRequired)return gate(data);document.body.classList.remove('gf-locked-gift');if(data.locked){root.textContent='Your gift opens on '+new Date(data.unlockAt).toLocaleString();return}d={...data,photos:Array.isArray(data.photos)?data.photos:[],reasons:Array.isArray(data.reasons)?data.reasons:[]};g={promises:[],...data.gf};if(data.song?.url&&data.songId!=='none'&&typeof window.LovNoteMusic==='function'){music=new window.LovNoteMusic(()=>{if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(C)ctx=new C()}return ctx},()=>{},()=>.55);music.catalog=async id=>{const r=await fetch('/api/songs?template=girlfriend',{cache:'no-store'});if(!r.ok)throw Error('Song unavailable');const j=await r.json();const song=id?j.songs?.find(s=>s.id===id):j.songs?.find(s=>s.id===j.defaultSong)||j.songs?.[0];if(!song?.url)throw Error('Song unavailable');return song.url};music.load(data.song,data.songId)} setScene(0)}
if(preview){
 root.innerHTML='<p>Preparing your gift…</p>';
 let received=false,locked=false;
 addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent||!e.data?.preview||typeof e.data.gfPreviewSession!=='string')return;
  if(received){if(e.data.gfPreviewSession===previewSession)previewAction('loaded',{locked});return}
  previewSession=e.data.gfPreviewSession;
  try{
   const p=e.data.preview,pin=e.data.previewPin;
   locked=typeof pin==='string'&&/^(\d{4}|\d{6})$/.test(pin);
   if(locked)gate({name:p.name,sender:p.sender,len:pin.length,hint:e.data.previewHint||''},{pin,gift:p});
   else begin(p);
   received=true;previewAction('loaded',{locked});
  }catch(err){console.error('Gift preview could not initialize',err);previewAction('failed')}
 });
 previewAction('ready');
}else if(window.__LOVE_GIFT__)begin(window.__LOVE_GIFT__);else root.innerHTML='<p>This is a private LovNote gift.</p><a href="/girlfriend">Make your own gift</a>';
addEventListener('pagehide',()=>{gfHeartTree.stop();treeTapCleanup?.();music?.dispose();ctx?.close().catch(()=>{})});
})();