// Shared by every page: header, footer, toasts, helpers. No login anywhere.
const $=s=>document.querySelector(s);
const SITE={whatsapp:'',email:''};   // fill in e.g. whatsapp:'919876543210', email:'support@yourdomain.com'
const OCCASIONS=[['birthday','Birthday','🎂','A bow to pull, a cake, balloons and your letter.',true],['girlfriend','Girlfriend','💗','A romantic museum of your love, with notes and promises.',true],['friendship','Best friend','🤝','A museum of your friendship.'],['anniversary','Anniversary','💞','Your years together, as a timeline in gold.'],['proposal','Proposal','💍','Music, your photos and a question with a Yes button.'],['apology','Apology','🌹','Sorry, in your words, with one question at the end.'],['puzzle','Photo puzzle','🧩','Your photo, scrambled. They solve it to read your note.']];
function layout(){
  const h=$('#site-header');if(h)h.outerHTML=`<header class="nav"><div class="container"><a class="logo" href="/">lovenote ♡</a><div class="nav-actions"><a class="btn nav-make" href="/birthday">Make a gift</a><details class="nav-disclosure"><summary aria-label="Open navigation menu" aria-controls="lovnote-nav"><span class="nav-toggle-art" aria-hidden="true"><span></span><span></span></span></summary><nav id="lovnote-nav" class="nav-drawer" aria-label="Main navigation"><div class="nav-note-head"><span class="nav-note-title">Explore LovNote ♡</span></div><a href="/#gifts"><span class="nav-note-number" aria-hidden="true">01.</span><span class="nav-note-label">Gifts</span><svg class="nav-note-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 15 15 5M6 5h9v9"/></svg></a><a href="/#how"><span class="nav-note-number" aria-hidden="true">02.</span><span class="nav-note-label">How it works</span><svg class="nav-note-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 15 15 5M6 5h9v9"/></svg></a><a href="/#faq"><span class="nav-note-number" aria-hidden="true">03.</span><span class="nav-note-label">Help</span><svg class="nav-note-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 15 15 5M6 5h9v9"/></svg></a></nav></details></div></div></header>`;
  const menu=$('.nav-disclosure');
  if(menu){
    const toggle=menu.querySelector('summary');
    const close=()=>{menu.open=false;toggle.focus()};
    menu.addEventListener('toggle',()=>{toggle.setAttribute('aria-label',menu.open?'Close navigation menu':'Open navigation menu')});
    menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.open=false;toggle.focus({preventScroll:true})}));
    document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open)close()});
  }
  const contact=[SITE.whatsapp&&`<a href="https://wa.me/${SITE.whatsapp}">WhatsApp</a>`,SITE.email&&`<a href="mailto:${SITE.email}">${SITE.email}</a>`].filter(Boolean).join('');
  const f=$('#site-footer');if(f)f.outerHTML=`<footer class="site-footer"><div class="container footer-inner"><a class="logo footer-brand" href="/" aria-label="LoveNote home">lovenote <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 8.6c0 4.1-4.7 7.5-8.8 11-4.1-3.5-8.8-6.9-8.8-11a4.8 4.8 0 0 1 8.8-2.7 4.8 4.8 0 0 1 8.8 2.7Z"/></svg></a><p class="footer-description">Gifts you build on your phone and send as one link.</p><nav class="foot-links" aria-label="Footer navigation"><a href="/find">Paid but no link?</a><a href="/policies#privacy">Privacy</a><a href="/policies#terms">Terms</a><a href="/policies#refunds">Refunds</a>${contact}</nav><div class="footer-bottom"><p class="footer-copyright">© ${new Date().getFullYear()} LoveNote</p></div></div></footer>`;
  if(!$('#toasts')){const t=document.createElement('div');t.id='toasts';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.append(t)}
  if(!('IntersectionObserver' in window)){document.querySelectorAll('.reveal').forEach(el=>el.classList.add('in'));return}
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
