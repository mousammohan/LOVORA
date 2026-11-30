const authStatus=(m,error=false)=>{const el=$('#auth-status');el.textContent=m;el.style.color=error?'var(--err)':'var(--ok)'};
function sync(){$('#login-card').hidden=!!token;$('#gifts-card').hidden=!token}
const next=()=>{const n=new URLSearchParams(location.search).get('next');return n&&/^\/[a-z]*$/.test(n)?n:null};
$('#auth').onsubmit=async e=>{e.preventDefault();const form=e.target,action=e.submitter?.value||'login';form.querySelectorAll('button').forEach(x=>x.disabled=true);authStatus(action==='register'?'Registering…':'Signing in…');
  try{const f=new FormData(form);const j=await api(action,{email:f.get('email'),password:f.get('password')});
    if(j.confirmationRequired){authStatus(j.message);return}
    if(!j.token)throw Error('No login session received.');
    setToken(j.token);form.elements.password.value='';toast('Welcome back ♡','ok');if(next()){location.href=next();return}sync();await refresh()}
  catch(e){authStatus(e.message,true)}finally{form.querySelectorAll('button').forEach(x=>x.disabled=false)}};
$('#logout').onclick=()=>{setToken('');authStatus('Signed out.');sync();$('#orders').replaceChildren()};
document.addEventListener('session-expired',()=>{sync();authStatus('Session expired. Please log in again.',true)});
async function refresh(){const el=$('#orders');el.replaceChildren();if(!token)return;
  try{const list=await api('gifts');if(!list.length){el.innerHTML='<p style="margin-top:16px">No gifts yet. <a href="/create" style="background:none;color:var(--rose);padding:0;box-shadow:none">Create your first one</a>.</p>';return}
    for(const o of list){const row=document.createElement('div');row.className='order';
      const meta=document.createElement('div');meta.className='meta';const nm=document.createElement('b');nm.textContent=o.name;const sub=document.createElement('span');sub.className='hint';sub.textContent=o.plan+' · ₹'+o.amount/100;meta.append(nm,sub);
      const pill=document.createElement('span');pill.className='pill '+o.status;pill.textContent=o.status;row.append(meta,pill);
      const button=(label,fn,cls='secondary')=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){toast(e.message,'error')}finally{b.disabled=false}};row.append(b)};
      if(o.status==='paid'){const url=location.origin+'/g/'+o.id;const a=document.createElement('a');a.className='btn';a.href='/g/'+o.id;a.textContent='Open gift';row.append(a);
        button('Copy link',async()=>{await navigator.clipboard.writeText(url);toast('Link copied','ok')});
        const w=document.createElement('a');w.className='btn secondary';w.href='https://wa.me/?text='+encodeURIComponent(url);w.target='_blank';w.rel='noreferrer';w.textContent='WhatsApp';row.append(w)}
      else button('Resume payment',async()=>{const r=await api('recover',{id:o.id});if(r.status==='paid'){toast('Payment recovered','ok');await refresh()}else await checkout(r,refresh)},'');
      el.append(row)}}
  catch(e){el.textContent=e.message}}
sync();refresh();
