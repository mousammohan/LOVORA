if(new URLSearchParams(location.search).has('password'))history.replaceState(null,'',location.pathname+location.hash);
const $=s=>document.querySelector(s);
let token=sessionStorage.getItem('token')||'';
const plans=[['basic','Basic',99,['5 photos','Personal letter','Interactive surprise']],['premium','Premium',199,['20 photos','Video message','Interactive surprise'],'Popular'],['luxury','Luxury',399,['20 photos','Video message','No LoveNote branding']]];

// ---------- UI helpers ----------
function toast(msg,type=''){const t=document.createElement('div');t.className='toast '+type;t.textContent=msg;$('#toasts').append(t);setTimeout(()=>t.remove(),4500)}
const status=(s,type)=>{$('#status').textContent=s;if(s)toast(s,type)};
const authStatus=(m,error=false)=>{const el=$('#auth-status');el.textContent=m;el.style.color=error?'var(--err)':'var(--ok)'};
function busy(btn,on){if(!btn)return;btn.disabled=on;if(on){btn.dataset.l=btn.innerHTML;btn.innerHTML='<span class="spin"></span>'}else if(btn.dataset.l){btn.innerHTML=btn.dataset.l}}
function selectPlan(id){$('[name=plan]').value=id;document.querySelectorAll('.plan').forEach(c=>c.classList.toggle('selected',c.dataset.id===id))}

// ---------- Render static parts ----------
$('#plans').innerHTML=plans.map(([id,n,p,f,b])=>`<div class="card plan" data-id="${id}">${b?`<span class="badge">${b}</span>`:''}<h3>${n}</h3><div class="price">₹${p}</div><ul>${f.map(x=>`<li>${x}</li>`).join('')}</ul><button type="button" data-plan="${id}">Choose ${n}</button></div>`).join('');
$('#plans').addEventListener('click',e=>{const b=e.target.closest('[data-plan]');if(b){selectPlan(b.dataset.plan);$('#create').scrollIntoView({behavior:'smooth'})}});
$('[name=plan]').addEventListener('change',e=>selectPlan(e.target.value));
$('#reasons').innerHTML='<div class="row">'+Array.from({length:5},(_,i)=>`<label>Reason ${i+1}<input name="r${i}" required maxlength="300"></label>`).join('')+'</div>';
selectPlan('basic');
$('[name=letter]').addEventListener('input',e=>$('#count').textContent=e.target.value.length+' / 5000');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

// ---------- API ----------
async function api(path,body){
  const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch{}
  if(r.status===401&&!['login','register'].includes(path)){token='';sessionStorage.removeItem('token');authStatus('Session expired. Please log in again.',true);syncAuthUI()}
  if(!r.ok)throw Error(j.error||'Request failed');return j}
async function upload(file){const r=await fetch('/api/upload',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':file.type},body:file});const j=await r.json();if(!r.ok)throw Error(j.error);return j.key}

// ---------- Gift form ----------
function gift(){const f=new FormData($('#gift'));return{plan:f.get('plan'),name:f.get('name'),sender:f.get('sender'),age:f.get('age'),letter:f.get('letter'),reasons:Array.from({length:5},(_,i)=>f.get('r'+i)),photos:[],video:''}}
function files(){const photos=[...$('#gift [name=photos]').files],video=$('#gift [name=video]').files[0],plan=gift().plan;
  if(photos.length>(plan==='basic'?5:20)||video&&plan==='basic')throw Error('Media exceeds your plan limits.');
  if([...photos,...(video?[video]:[])].some(f=>f.size>10485760))throw Error('Maximum 10 MB per file.');return{photos,video}}
$('#gift [name=photos]').addEventListener('change',e=>{const box=$('#thumbs');box.replaceChildren();[...e.target.files].slice(0,20).forEach(f=>{const i=document.createElement('img');i.src=URL.createObjectURL(f);i.alt='';i.onload=()=>URL.revokeObjectURL(i.src);box.append(i)})});
$('#preview').onclick=()=>{try{if(!$('#gift').reportValidity())return;const f=files(),d=gift();const frame=document.createElement('iframe');frame.src='/surprise.html?preview=1';frame.title='Gift preview';frame.style.cssText='width:100%;height:75vh;border:0';$('#status').replaceChildren(frame);d.photos=f.photos.map(x=>URL.createObjectURL(x));d.video=f.video?URL.createObjectURL(f.video):'';frame.onload=()=>frame.contentWindow.postMessage({preview:d},location.origin);frame.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){status(e.message,'error')}};
let pending=null;
$('#gift').onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b.disabled)return;busy(b,true);
  try{if(!token){location.hash='account';throw Error('Please log in first.')}
    if(!pending){const f=files(),d=gift();status('Uploading media…');for(const x of f.photos)d.photos.push(await upload(x));if(f.video)d.video=await upload(f.video);d.requestId=crypto.randomUUID();pending=d}
    const o=await api('checkout',pending);pending=null;await refresh();await checkout(o)}
  catch(e){status(e.message,'error')}finally{busy(b,false)}};

// ---------- Auth ----------
function syncAuthUI(){$('#logout').hidden=!token}
$('#auth').onsubmit=async e=>{e.preventDefault();const form=e.target,action=e.submitter?.value||'login',b=e.submitter;form.querySelectorAll('button').forEach(x=>x.disabled=true);authStatus(action==='register'?'Registering…':'Signing in…');
  try{const f=new FormData(form);const j=await api(action,{email:f.get('email'),password:f.get('password')});
    if(j.confirmationRequired){authStatus(j.message);return}
    if(!j.token)throw Error('No login session received.');
    token=j.token;sessionStorage.setItem('token',token);form.elements.password.value='';authStatus('Signed in successfully.');toast('Welcome back ♡','ok');syncAuthUI();await refresh()}
  catch(e){authStatus(e.message,true)}finally{form.querySelectorAll('button').forEach(x=>x.disabled=false);syncAuthUI()}};
$('#logout').onclick=()=>{token='';sessionStorage.removeItem('token');authStatus('Signed out.');syncAuthUI();refresh()};

// ---------- Orders ----------
async function refresh(){const el=$('#orders');el.replaceChildren();if(!token)return;
  try{for(const o of await api('gifts')){const row=document.createElement('div');row.className='order';
      const meta=document.createElement('div');meta.className='meta';const nm=document.createElement('b');nm.textContent=o.name;const sub=document.createElement('span');sub.className='hint';sub.textContent=o.plan+' · ₹'+o.amount/100;meta.append(nm,sub);
      const pill=document.createElement('span');pill.className='pill '+o.status;pill.textContent=o.status;row.append(meta,pill);
      const button=(label,fn,cls='secondary')=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){status(e.message,'error')}finally{b.disabled=false}};row.append(b)};
      if(o.status==='paid'){const a=document.createElement('a');a.className='btn';a.href='/g/'+o.id;a.textContent='Open gift';row.append(a);
        const url=location.origin+'/g/'+o.id;
        button('Copy link',async()=>{await navigator.clipboard.writeText(url);toast('Link copied','ok')});
        const w=document.createElement('a');w.className='btn secondary';w.href='https://wa.me/?text='+encodeURIComponent(url);w.target='_blank';w.rel='noreferrer';w.textContent='WhatsApp';row.append(w)}
      else button('Resume payment',async()=>{const r=await api('recover',{id:o.id});if(r.status==='paid'){toast('Payment recovered','ok');await refresh()}else await checkout(r)},'');
      el.append(row)}}
  catch(e){el.textContent=e.message}}

// ---------- Razorpay ----------
async function checkout(o){if(o.status==='paid'){await refresh();return}
  if(typeof Razorpay!=='function')await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=res;s.onerror=()=>rej(Error('Checkout could not load'));document.head.append(s)});
  new Razorpay({key:o.key,order_id:o.order,amount:o.amount,currency:'INR',name:'LoveNote',theme:{color:'#b83c68'},
    handler:async p=>{try{await api('verify',{...p,id:o.id});toast('Payment verified 🎉 Open your gift in Your account.','ok');await refresh();location.hash='account'}catch(e){status(e.message+' — use Resume payment in Your account.','error')}},
    modal:{ondismiss:()=>{status('Payment closed. Resume from Your account.');refresh()}}}).open()}
syncAuthUI();refresh();
