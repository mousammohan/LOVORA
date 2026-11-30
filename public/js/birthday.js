// Birthday builder: 6-step wizard -> crafting -> preview -> pay sheet -> link.
const $$=s=>[...document.querySelectorAll(s)];
const form=$('#gift'),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k.filter(Boolean));return e};
const MAX_PHOTOS=5,REASON_MAX=80;
const RCHIPS=['Your laugh is my favourite sound','You make ordinary days feel special','You believed in me when I didn’t','The world is kinder with you in it','You remember the little things I forget','My worst days get shorter when you call','You make me braver','Home feels like wherever you are'];
const LCHIPS=['I keep thinking about how lucky I got with you.','Every year I try to find the perfect words and every year I fall short, so here is the honest version.','You have seen me at my worst and stayed anyway.','Thank you for being exactly who you are.','I hope this year is gentle with you.'];
const CAKE_NAMES={chocolate:'Midnight Chocolate',strawberry:'Strawberry Blush',vanilla:'Vanilla Gold'};
const BALLOON=['#f58db0','#ffcf63','#a58aff','#54d7c7','#ff946e'];
let stepN=1,price=9900,enabled=true,songs=[],defaultSong=null,sample=null,photos=[],pinLen=4,pinOn=true,pinHidden=false,pending=null,lastReason=0;
let draft=crypto.randomUUID(),requestId=crypto.randomUUID();
const price$=()=>'₹'+(price/100).toLocaleString('en-IN');
const nameOf=()=>form.name.value.trim();

/* ---------- small bits ---------- */
const qn=new URLSearchParams(location.search).get('name');if(qn)form.name.value=qn.slice(0,80);
const syncWho=()=>$$('.who').forEach(w=>{w.dataset.d=w.dataset.d||w.textContent;w.textContent=nameOf()||w.dataset.d});
form.name.addEventListener('input',syncWho);syncWho();

/* ---------- balloons ---------- */
const rin=[];
$('#reasons').append(...Array.from({length:5},(_,i)=>{const inp=el('input',{name:'r'+i,maxlength:REASON_MAX,placeholder:['e.g. You make bad days better','e.g. Nobody listens like you do','e.g. You inspire me every day','e.g. Life with you is a celebration','e.g. You make me laugh'][i]}),cnt=el('small',{textContent:'0/'+REASON_MAX}),ic=el('i',{textContent:'🎈'});ic.style.color=BALLOON[i];
  const row=el('div',{className:'rrow'},ic,inp,cnt);rin.push(inp);
  inp.addEventListener('focus',()=>lastReason=i);inp.addEventListener('input',()=>{cnt.textContent=inp.value.length+'/'+REASON_MAX;row.classList.toggle('full',!!inp.value.trim());inp.classList.remove('bad');markChips()});return row}));
const rch=RCHIPS.map(t=>{const b=el('button',{type:'button',textContent:t});b.onclick=()=>{const free=rin[lastReason]&&!rin[lastReason].value.trim()?rin[lastReason]:rin.find(x=>!x.value.trim());
  if(!free)return toast('All 5 balloons are full. Edit one to swap it.');free.value=t.slice(0,REASON_MAX);free.dispatchEvent(new Event('input'))};return b});
$('#rchips').append(...rch);
function markChips(){const v=rin.map(x=>x.value.trim());rch.forEach((b,i)=>b.classList.toggle('used',v.includes(RCHIPS[i])))}

/* ---------- letter ---------- */
const letter=form.letter;
letter.addEventListener('input',()=>{$('#count').textContent=letter.value.length+' / 1500';letter.classList.remove('bad');markL()});
const lch=LCHIPS.map(t=>{const b=el('button',{type:'button',textContent:t});b.onclick=()=>{const cur=letter.value.trimEnd();letter.value=(cur?cur+' ':'')+t;letter.dispatchEvent(new Event('input'))};return b});
$('#lchips').append(...lch);function markL(){lch.forEach((b,i)=>b.classList.toggle('used',letter.value.includes(LCHIPS[i])))}

/* ---------- photos ---------- */
function drawPhotos(){const box=$('#photos');box.replaceChildren(...photos.map((p,i)=>{const rm=el('button',{type:'button',className:'rm',textContent:'✕'});rm.setAttribute('aria-label','Remove photo '+(i+1));rm.onclick=()=>{URL.revokeObjectURL(p.url);photos.splice(i,1);drawPhotos()};
  const cap=el('input',{maxLength:80,placeholder:'Caption, e.g. Goa, 2023',value:p.caption});cap.oninput=()=>p.caption=cap.value;return el('div',{className:'pcard'},el('img',{src:p.url,alt:'Photo '+(i+1)}),cap,rm)}));
  if(photos.length<MAX_PHOTOS){const add=el('button',{type:'button',className:'add'},el('span',{className:'ic',textContent:'📸'}),'Add '+(photos.length?'another ':'a photo ')+(photos.length?`(${photos.length}/${MAX_PHOTOS})`:''),el('small',{textContent:'JPG, PNG or WebP · under 10 MB each'}));add.onclick=()=>$('#file').click();box.append(add)}
  $('#skip').hidden=photos.length>0}
$('#file').onchange=e=>{for(const f of e.target.files){if(photos.length>=MAX_PHOTOS){toast('Maximum '+MAX_PHOTOS+' photos.');break}
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)){toast(f.name+': use JPG, PNG or WebP','error');continue}if(f.size>10485760){toast(f.name+' is over 10 MB','error');continue}
  photos.push({file:f,url:URL.createObjectURL(f),caption:''})}e.target.value='';drawPhotos()};
$('#skip').onclick=()=>go(5);drawPhotos();

/* Optional birthday call: local recording until checkout. */
let bcVoice=null,bcURL='',bcRecorder=null,bcStream=null,bcBusy=false,bcToken=0,bcTimer=0,bcTick=0,bcStarted=0,bcDuration=0;
const bcTime=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
function bcPaint(message){const active=bcRecorder?.state==='recording';$('#bc-record').textContent=active?'Stop recording':bcBusy?'Please wait…':bcVoice?'Record again':'Record voice';$('#bc-record').disabled=bcBusy&&!active;$('#bc-upload').disabled=bcBusy;$('#bc-remove').hidden=!bcVoice||bcBusy;$('#bc-record-time').textContent=bcTime(active?Math.min(60,(performance.now()-bcStarted)/1000):bcDuration)+' / 1:00';if(message)$('#bc-record-status').textContent=message}
function bcStore(blob,duration){if(bcURL)URL.revokeObjectURL(bcURL);bcVoice=blob;bcDuration=Math.max(1,Math.min(60,Math.ceil(duration)));bcURL=URL.createObjectURL(blob);const a=$('#bc-sample');a.src=bcURL;a.hidden=false;bcPaint('Your voice message is ready. Listen before continuing.')}
function bcStop(){if(bcRecorder?.state==='recording'){clearTimeout(bcTimer);clearInterval(bcTick);bcRecorder.stop();bcPaint('Saving recording…')}}
function bcCancel(){bcToken++;clearTimeout(bcTimer);clearInterval(bcTick);if(bcRecorder){bcRecorder.onstop=null;if(bcRecorder.state!=='inactive')try{bcRecorder.stop()}catch{}}bcStream?.getTracks().forEach(t=>t.stop());bcRecorder=null;bcStream=null;bcBusy=false;bcPaint(bcVoice?'Your voice message is ready.':'Record a wish or upload a short voice message.')}
$('#bc-record').onclick=async()=>{if(bcRecorder?.state==='recording'){bcStop();return}if(bcBusy)return;if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){bcPaint('Recording is unavailable here. Upload an audio file instead.');return}const token=++bcToken;bcBusy=true;$('#bc-sample').pause();bcPaint('Waiting for microphone permission…');let stream;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:true});if(token!==bcToken||stepN!==5){stream.getTracks().forEach(t=>t.stop());return}const mimeType=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));if(!mimeType)throw Error('Unsupported recording format. Try uploading a file.');const rec=new MediaRecorder(stream,{mimeType});bcStream=stream;bcRecorder=rec;const chunks=[];let failed=false;
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onerror=()=>{failed=true;bcStop();bcPaint('Recording failed. Please try again.')};rec.onstop=()=>{clearTimeout(bcTimer);clearInterval(bcTick);stream.getTracks().forEach(t=>t.stop());if(token!==bcToken)return;const elapsed=(performance.now()-bcStarted)/1000;bcRecorder=null;bcStream=null;bcBusy=false;const blob=new Blob(chunks,{type:rec.mimeType.split(';')[0]});if(!failed&&blob.size&&blob.size<=10485760)bcStore(blob,elapsed);else bcPaint('Could not save this recording. Try again.')};rec.start();bcStarted=performance.now();bcPaint('Recording your birthday wish…');bcTick=setInterval(()=>bcPaint(),200);bcTimer=setTimeout(bcStop,60000);
 }catch(e){stream?.getTracks().forEach(t=>t.stop());if(token===bcToken){bcBusy=false;bcRecorder=null;bcStream=null;bcPaint(e.message||'Microphone unavailable. Try uploading audio.')}}};
$('#bc-upload').onclick=()=>$('#bc-file').click();
$('#bc-file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file||bcBusy)return;const type=({'audio/x-m4a':'audio/mp4','audio/mp4':'audio/mp4','audio/webm':'audio/webm','audio/ogg':'audio/ogg'})[file.type.split(';')[0]]||({m4a:'audio/mp4',webm:'audio/webm',ogg:'audio/ogg'})[file.name.split('.').pop().toLowerCase()];if(!type||file.size>10485760||!file.size){bcPaint('Choose an M4A, WebM or Ogg audio file under 10 MB.');return}const token=++bcToken;bcBusy=true;bcPaint('Checking audio…');const url=URL.createObjectURL(file),a=new Audio();let timer;try{const duration=await new Promise((resolve,reject)=>{a.onloadedmetadata=()=>resolve(a.duration);a.onerror=()=>reject(Error('This audio file cannot be played.'));timer=setTimeout(()=>reject(Error('Could not read audio duration. Try recording instead.')),5000);a.preload='metadata';a.src=url});if(token!==bcToken)return;if(!Number.isFinite(duration)||duration<=0||duration>60.5)throw Error('Choose a playable recording of 60 seconds or less.');bcBusy=false;bcStore(new Blob([file],{type}),duration)}catch(err){if(token===bcToken){bcBusy=false;bcPaint(err.message)}}finally{clearTimeout(timer);a.removeAttribute('src');a.load();URL.revokeObjectURL(url)}};
$('#bc-remove').onclick=()=>{if(bcBusy)return;$('#bc-sample').pause();$('#bc-sample').removeAttribute('src');$('#bc-sample').load();$('#bc-sample').hidden=true;if(bcURL)URL.revokeObjectURL(bcURL);bcURL='';bcVoice=null;bcDuration=0;bcPaint('Record a wish or upload a short voice message.')};
addEventListener('pagehide',()=>{bcCancel();$('#bc-sample').pause()});

/* ---------- PIN ---------- */
const pin=$('#pin');
function paintPin(){const boxes=[...$('#digits').children];boxes.forEach((b,i)=>{b.textContent=pin.value[i]?(pinHidden?'●':pin.value[i]):'';b.classList.toggle('on',document.activeElement===pin&&i===Math.min(pin.value.length,pinLen-1))});$('#eye').textContent=pinHidden?'Show':'Hide'}
function setLen(n){pinLen=n;pin.maxLength=n;pin.value=pin.value.slice(0,n);$('#digits').replaceChildren(...Array.from({length:n},()=>el('i')));$$('.seg button').forEach(b=>b.classList.toggle('on',+b.dataset.len===n));paintPin()}
$$('.seg button').forEach(b=>b.onclick=()=>setLen(+b.dataset.len));
pin.oninput=()=>{pin.value=pin.value.replace(/\D/g,'').slice(0,pinLen);$('#digits').classList.remove('bad');paintPin()};pin.onfocus=pin.onblur=paintPin;
$('#digits').onclick=()=>pin.focus();$('#eye').onclick=()=>{pinHidden=!pinHidden;paintPin()};
$('#pinon').onchange=e=>{pinOn=e.target.checked;$('#pinbox').hidden=!pinOn};setLen(4);

/* ---------- songs (curated in admin) ---------- */
function stopSample(){if(sample){sample.pause();sample=null;$$('#songs .play').forEach(b=>b.textContent='▶')}}
fetch('/api/songs?template=birthday',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Song list unavailable');return r.json()}).then(j=>{songs=j.songs||[];defaultSong=j.defaultSong||null;if(!songs.length)return;const box=$('#songs');
  const add=(id,title,artist,url)=>{const inp=el('input',{type:'radio',name:'song',value:id,checked:id===(songs.some(s=>s.id===j.defaultSong)?j.defaultSong:songs[0].id)});
    const row=el('label',{className:'song'},inp,el('span',{},el('b',{textContent:title}),artist&&el('small',{textContent:artist})));
    if(url){const p=el('button',{type:'button',className:'play',textContent:'▶'});p.setAttribute('aria-label','Play '+title);
      p.onclick=e=>{e.preventDefault();inp.checked=true;const was=sample&&sample.src===url&&!sample.paused;stopSample();if(was)return;sample=new Audio(url);sample.volume=.7;sample.play().catch(async e=>{let detail=e.name||'Playback error';try{const r=await fetch(url,{headers:{Range:'bytes=0-1'},cache:'no-store'});if(!r.ok)detail='Audio HTTP '+r.status;else{const type=r.headers.get('Content-Type')||'';if(/text\/html|application\/json/i.test(type))detail='Server returned '+type;await r.body?.cancel()}}catch{detail+=' — download unavailable'}toast('Could not play this song: '+detail,'error');stopSample()});sample.onended=stopSample;p.textContent='❚❚'};row.append(p)}
    box.append(row)};
  add('none','No music','','');songs.forEach(s=>add(s.id,s.title,s.artist,s.url));$('#songbox').hidden=false}).catch(()=>{toast('Could not load songs. The preview will retry the default song.','error')});
fetch('/api/config').then(r=>r.json()).then(j=>{const t=j.templates&&j.templates.birthday;if(t){if(t.price)price=t.price;enabled=t.enabled!==false}}).catch(()=>{});

/* ---------- navigation + validation ---------- */
function bad(node,msg){node.classList.add('bad');node.focus&&node.focus();node.scrollIntoView({block:'center',behavior:'smooth'});toast(msg,'error');return false}
function valid(n){
  if(n===1){if(!nameOf())return bad(form.name,'Enter their name');if(!form.sender.value.trim())return bad(form.sender,'Enter your name');
    if(form.lock.checked){if(!form.date.value)return bad(form.date,'Pick their birthday to lock the gift until midnight');if(new Date(form.date.value+'T00:00:00')<=new Date())return bad(form.date,'That midnight has already passed. Pick a future date or untick the lock.')}}
  if(n===3){const e=rin.find(x=>!x.value.trim());if(e)return bad(e,'Fill all 5 balloons')}
  if(n===5&&bcBusy){toast('Finish recording or uploading first.','error');return false}
  if(n===6&&!letter.value.trim())return bad(letter,'Write a few words for the letter');
  if(n===7){if(pinOn&&pin.value.length!==pinLen)return bad($('#digits'),'Enter a '+pinLen+'-digit PIN, or turn the PIN off');}
  return true}
function show(n,back){stopSample();if(stepN===5&&n!==5){if(bcBusy)bcCancel();$('#bc-sample').pause()}stepN=n;$$('.step').forEach(s=>{const on=+s.dataset.step===n;s.hidden=!on;if(on){s.classList.toggle('back',!!back);}});
  $('#next').innerHTML=n===7?'See the preview <span>→</span>':'Continue <span>→</span>';scrollTo({top:0});if(n===7)paintPin()}
function go(n){show(n,n<stepN)}
$('#next').onclick=()=>{if(!valid(stepN))return;if(stepN===7)return craft();go(stepN+1)};
$('#back').onclick=()=>{if(stepN>1)go(stepN-1);else location.href='/'};
$$('input').forEach(i=>i.addEventListener('input',()=>i.classList.remove('bad')));
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();$('#next').click()}});

/* ---------- data ---------- */
function data(){const f=new FormData(form),d=f.get('date');let unlockAt='';
  if(f.get('lock')&&d)unlockAt=new Date(d+'T00:00:00').toISOString();
  const out={template:'birthday',name:nameOf(),sender:f.get('sender').trim(),age:f.get('age').trim(),letter:letter.value,cake:f.get('cake')||'strawberry',reasons:rin.map(x=>x.value.trim()),
    photos:[],captions:photos.map(p=>p.caption.trim()),video:'',unlockAt,songId:f.get('song')||defaultSong||songs[0]?.id||''};
  if(pinOn){out.pin=pin.value;out.hint=$('#hint').value.trim()}return out}

/* ---------- crafting -> preview ---------- */
let birthdayPreviewToken=0;
function prepareBirthdayPreview(d){const token=++birthdayPreviewToken,fr=$('#frame');let ready=false,payload=null,sent=false;const send=()=>{if(token!==birthdayPreviewToken||!ready||!payload||sent)return;try{fr.contentWindow.postMessage({preview:payload},location.origin);sent=true}catch{}};fr.onload=()=>{if(token!==birthdayPreviewToken)return;try{if(!/^\/surprise(?:\.html)?\/?$/.test(fr.contentWindow.location.pathname)||new URLSearchParams(fr.contentWindow.location.search).get('preview')!=='1')return}catch{return}ready=true;send()};fr.src='/surprise.html?preview=1&v=call-48';const songsReady=(async()=>{if(d.songId==='none')return;const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),3500);try{const r=await fetch('/api/songs?template=birthday',{cache:'no-store',signal:abort.signal});if(r.ok){const j=await r.json();if(token===birthdayPreviewToken){if(Array.isArray(j.songs))songs=j.songs;defaultSong=j.defaultSong||null}}}catch{}finally{clearTimeout(timer)}})();return {token,songsReady,send(data){payload=data;send()}}}
function craft(){if(!$('#craft').hidden||!$('#prev').hidden)return;stopSample();const d=data(),prep=prepareBirthdayPreview(d),n=d.name,items=[`Baking the ${CAKE_NAMES[d.cake]} 🎂`,d.age?`Lighting candles for turning ${d.age} 🕯️`:'Lighting the candles 🕯️',`Filling 5 balloons with your words 🎈`];
  if(photos.length)items.push(`Hanging ${photos.length} ${photos.length>1?'memories':'memory'} on fairy lights 📸`);items.push('Sealing your letter inside the card 💌',`Signing with love — ${d.sender} ✍️`);
  $('#crafttitle').textContent=`Crafting ${n}'s surprise…`;const ul=$('#craftlist');ul.replaceChildren(...items.map(t=>el('li',{textContent:t})));$('#pfill').style.width='0';$('#craft').hidden=false;
  const step=700;items.forEach((_,i)=>setTimeout(()=>{ul.children[i].classList.add('on');$('#pfill').style.width=((i+1)/items.length*100)+'%'},step*(i+1)));
  setTimeout(()=>{openPreview(d,prep)},step*(items.length+1)+200)}
let previewAudioFailure='',previewAudioStatus='';
addEventListener('message',e=>{const frame=$('#frame');if(e.origin!==location.origin||e.source!==frame.contentWindow||typeof e.data?.lovnoteAudioReport!=='string')return;previewAudioStatus=e.data.lovnoteAudioReport;if(e.data.failed)previewAudioFailure=previewAudioStatus;else if(previewAudioStatus.startsWith('Playing '))previewAudioFailure='';console.info('Gift preview audio:',previewAudioStatus)});
async function openPreview(d,prep){previewAudioFailure='';previewAudioStatus='';await prep.songsReady;if(prep.token!==birthdayPreviewToken)return;const pd={...d,photos:photos.map(p=>p.url),...(bcVoice?{voice:bcURL}:{})};delete pd.pin;delete pd.hint;const wanted=d.songId||defaultSong||songs[0]?.id;pd.songId=wanted||'';const sg=wanted!=='none'&&songs.find(x=>x.id===wanted);if(sg)pd.song={title:sg.title,url:sg.url};else if(wanted&&wanted!=='none'){pd.songUnavailable=true;toast('Selected song unavailable. Edit and choose another.','error');}
  $$('.who2').forEach(w=>w.textContent=d.name);prep.send(pd);$('#prev').hidden=false;$('#craft').hidden=true}
$('#pback').onclick=()=>{birthdayPreviewToken++;$('#prev').hidden=true;$('#frame').onload=null;$('#frame').src='about:blank';if(previewAudioFailure)toast('Song preview: '+previewAudioFailure,'error');
  if(pending){pending=null;requestId=crypto.randomUUID();draft=crypto.randomUUID()}};   // edits after checkout need a fresh order

/* ---------- pay sheet ---------- */
$('#send').onclick=()=>{if(!enabled)return toast('Birthday gifts are paused right now. Please check back soon.','error');
  const d=data();$('#shtitle').textContent='Birthday surprise for '+d.name;
  $('#shlist').replaceChildren(...[`A private page made only for ${d.name}`,'Opens on any phone, no app needed',bcVoice?'Includes your recorded birthday call':null,d.pin?`Locked with a ${d.pin.length}-digit PIN`:null,d.unlockAt?'Opens at midnight on their birthday':null,'Stays live for 90 days'].filter(Boolean).map(t=>el('li',{textContent:t})));
  $('#shprice').textContent=price$();$('#pay').innerHTML='Pay '+price$()+' &amp; send to '+esc(d.name);$('#sheet').hidden=false};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
$('#shx').onclick=()=>$('#sheet').hidden=true;$('#sheet').onclick=e=>{if(e.target.id==='sheet')$('#sheet').hidden=true};

async function upload(file,voice=false){const r=await fetch('/api/upload?draft='+draft+(voice?'&kind=voice':''),{method:'POST',headers:{'Content-Type':file.type},body:file});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Upload failed');return j.key}
function showDone(id,name){saveGift(id,name);const url=location.origin+'/g/'+id;$('#who').textContent=name;$('#link').value=url;$('#open').href='/g/'+id;
  $('#wa').href='https://wa.me/?text='+encodeURIComponent('I made something for you 💗 '+url+(pending&&pending.pin?'\nPIN: '+pending.pin:''));
  $('#pinshow').hidden=!(pending&&pending.pin);if(pending&&pending.pin)$('#pinval').textContent=pending.pin;
  $('#sheet').hidden=true;$('#prev').hidden=true;$('#done').hidden=false;scrollTo({top:0})}
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('#link').value);toast('Link copied','ok')}catch{$('#link').select()}};
$('#pay').onclick=async()=>{const b=$('#pay');if(b.disabled)return;busy(b,true);
  try{if(!pending){const d=data();if(photos.length)toast('Uploading photos…');for(const p of photos)d.photos.push(await upload(p.file));if(bcVoice){toast('Uploading your birthday call…');d.voice=await upload(bcVoice,true)}d.draft=draft;d.requestId=requestId;pending=d}
    const o=await api('checkout',pending);
    if(o.status==='paid'){showDone(o.id,pending.name);return}
    if(typeof Razorpay!=='function')await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=res;s.onerror=()=>rej(Error('Checkout could not load'));document.head.append(s)});
    new Razorpay({key:o.key,order_id:o.order,amount:o.amount,currency:'INR',name:'LoveNote',description:'Birthday gift',theme:{color:'#e4572e'},
      handler:async p=>{try{await api('verify',{...p,id:o.id});showDone(o.id,pending.name)}catch(err){toast(err.message+' — do not pay again. Use Find my link with your payment ID: '+p.razorpay_payment_id,'error')}},
      modal:{ondismiss:()=>busy(b,false)}}).open()}
  catch(err){toast(err.message,'error');busy(b,false)}};
