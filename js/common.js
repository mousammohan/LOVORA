// Shared by every page: header, footer, toasts, helpers. No login anywhere.
const $=s=>document.querySelector(s);
const SITE={whatsapp:'',email:''};   // fill in e.g. whatsapp:'919876543210', email:'support@yourdomain.com'
const OCCASIONS=[['birthday','Birthday','🎂','A bow to pull, a cake, balloons and your letter.',true],['girlfriend','Girlfriend','💗','Ten rooms of the two of you, opened one at a time.'],['friendship','Best friend','🤝','A museum of your friendship.'],['anniversary','Anniversary','💞','Your years together, as a timeline in gold.'],['proposal','Proposal','💍','Music, your photos and a question with a Yes button.'],['apology','Apology','🌹','Sorry, in your words, with one question at the end.'],['puzzle','Photo puzzle','🧩','Your photo, scrambled. They solve it to read your note.']];
function layout(){
  const h=$('#site-header');if(h)h.outerHTML=`<header class="nav"><div class="container"><a class="logo" href="/">lovenote ♡</a><nav class="menu" aria-label="Main"><a href="/#gifts">Gifts</a><a href="/#how">How it works</a><a href="/#faq">Help</a><a class="btn" href="/birthday">Make a gift</a></nav></div></header>`;
  const contact=[SITE.whatsapp&&`<a href="https://wa.me/${SITE.whatsapp}">WhatsApp</a>`,SITE.email&&`<a href="mailto:${SITE.email}">${SITE.email}</a>`].filter(Boolean).join('');
  const f=$('#site-footer');if(f)f.outerHTML=`<footer><strong class="logo" style="font-size:22px">lovenote ♡</strong><p>Gifts you build on your phone and send as one link.</p><div class="foot-links"><a href="/find">Paid but no link?</a><a href="/policies#privacy">Privacy</a><a href="/policies#terms">Terms</a><a href="/policies#refunds">Refunds</a>${contact}</div><p style="margin-top:14px;font-size:13px">© ${new Date().getFullYear()} LoveNote</p></footer>`;
  if(!$('#toasts')){const t=document.createElement('div');t.id='toasts';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.append(t)}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
}
function toast(msg,type=''){const t=document.createElement('div');t.className='toast '+type;t.textContent=msg;$('#toasts').append(t);setTimeout(()=>t.remove(),4500)}
function busy(btn,on){if(!btn)return;btn.disabled=on;if(on){btn.dataset.l=btn.innerHTML;btn.innerHTML='<span class="spin"></span>'}else if(btn.dataset.l){btn.innerHTML=btn.dataset.l}}
async function api(path,body){const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});let j={};try{j=await r.json()}catch{}if(!r.ok)throw Error(j.error||'Request failed');return j}
// Gifts bought on this device (so the buyer can find the link again without an account)
const saved=()=>{try{return JSON.parse(localStorage.getItem('ln_gifts')||'[]')}catch{return[]}};
function saveGift(id,name){try{const l=saved().filter(g=>g.id!==id);l.unshift({id,name,t:Date.now()});localStorage.setItem('ln_gifts',JSON.stringify(l.slice(0,30)))}catch{}}
document.addEventListener('DOMContentLoaded',layout);
