const status=(s,type)=>{$('#status').textContent=s;if(s)toast(s,type)};
$('#login-note').hidden=!!token;
document.addEventListener('session-expired',()=>{$('#login-note').hidden=false});
const qp=new URLSearchParams(location.search).get('plan');if(['basic','premium','luxury'].includes(qp))$('[name=plan]').value=qp;
$('#reasons').innerHTML='<div class="row">'+Array.from({length:5},(_,i)=>`<label>Reason ${i+1}<input name="r${i}" required maxlength="300"></label>`).join('')+'</div>';
$('[name=letter]').addEventListener('input',e=>$('#count').textContent=e.target.value.length+' / 5000');
function gift(){const f=new FormData($('#gift'));return{plan:f.get('plan'),name:f.get('name'),sender:f.get('sender'),age:f.get('age'),letter:f.get('letter'),reasons:Array.from({length:5},(_,i)=>f.get('r'+i)),photos:[],video:''}}
function files(){const photos=[...$('#gift [name=photos]').files],video=$('#gift [name=video]').files[0],plan=gift().plan;
  if(photos.length>(plan==='basic'?5:20)||video&&plan==='basic')throw Error('Media exceeds your plan limits.');
  if([...photos,...(video?[video]:[])].some(f=>f.size>10485760))throw Error('Maximum 10 MB per file.');return{photos,video}}
$('#gift [name=photos]').addEventListener('change',e=>{const box=$('#thumbs');box.replaceChildren();[...e.target.files].slice(0,20).forEach(f=>{const i=document.createElement('img');i.src=URL.createObjectURL(f);i.alt='';i.onload=()=>URL.revokeObjectURL(i.src);box.append(i)})});
async function upload(file){const r=await fetch('/api/upload',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':file.type},body:file});const j=await r.json();if(!r.ok)throw Error(j.error);return j.key}
$('#preview').onclick=()=>{try{if(!$('#gift').reportValidity())return;const f=files(),d=gift();const frame=document.createElement('iframe');frame.src='/surprise.html?preview=1';frame.title='Gift preview';frame.style.cssText='width:100%;height:75vh;border:0';$('#status').replaceChildren(frame);d.photos=f.photos.map(x=>URL.createObjectURL(x));d.video=f.video?URL.createObjectURL(f.video):'';frame.onload=()=>frame.contentWindow.postMessage({preview:d},location.origin);frame.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){status(e.message,'error')}};
let pending=null;
$('#gift').onsubmit=async e=>{e.preventDefault();const b=e.submitter;if(b.disabled)return;busy(b,true);
  try{if(!token)throw Error('Please log in first.');
    if(!pending){const f=files(),d=gift();status('Uploading media…');for(const x of f.photos)d.photos.push(await upload(x));if(f.video)d.video=await upload(f.video);d.requestId=crypto.randomUUID();pending=d}
    const o=await api('checkout',pending);pending=null;await checkout(o)}
  catch(e){status(e.message,'error')}finally{busy(b,false)}};
