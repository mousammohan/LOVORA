(()=>{'use strict';
const root=document.getElementById('gf-builder'),$g=s=>root.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opts={occasion:['Just because','I love you','Our anniversary','Her birthday','Valentine’s','Girlfriend’s Day'],relation:['My girlfriend','Love of my life','Long distance','Best friend too','My fiancée','My partner'],vibe:['Soft & quiet','Silly & loud','Still butterflies','Ride or die']};
const step2Icons={occasion:['💌','❤️','🥂','🎂','🌹','💕'],relation:['💕','💘','🌍','🤍','💍','🤝'],vibe:['🌙','🤪','🔥','🛡️']};
const vibeDescriptions=['Long hugs and late-night talks','Inside jokes nobody else gets','You still make me nervous','One call and I am already there'];
const step2Choices=key=>`<div class="gf-options gf-step2-options gf-step2-${key}" role="group" aria-label="${({occasion:'Occasion',relation:'Relationship',vibe:'Relationship mood'})[key]}">${opts[key].map((x,i)=>`<button type="button" class="gf-choice gf-step2-choice" data-choice="${key}" data-value="${esc(x)}" aria-pressed="${state[key]===x}"><span class="gf-step2-icon" aria-hidden="true">${step2Icons[key][i]}</span><span class="gf-step2-copy"><span class="gf-step2-title">${esc(x)}</span>${key==='vibe'?'<span class="gf-step2-description">'+esc(vibeDescriptions[i])+'</span>':''}</span></button>`).join('')}</div>`;
const defaults=['You make ordinary days feel like something','The way you laugh at your own jokes','You always know when something is off','You feel like home','You never make me earn your kindness','The way you look at me when I am not looking','You are the best part of my day','You make me want to be better'];
const reasonMarkup=()=>`<div class="gf-step4-selected" aria-label="Selected reasons">${state.reasons.map((x,i)=>`<div class="gf-step4-selected-row"><span title="${esc(x)}">${esc(x)}</span><button type="button" data-remove="reasons" data-index="${i}" aria-label="Remove reason ${i+1}">×</button></div>`).join('')}</div><p class="gf-step4-count" role="status">${state.reasons.length} / 5 reasons added</p><div class="gf-step4-suggestions">${defaults.map(x=>`<button class="gf-step4-reason" type="button" data-add="reasons" data-value="${esc(x)}" aria-pressed="${state.reasons.includes(x)}"><span class="gf-step4-plus" aria-hidden="true">${state.reasons.includes(x)?'✓':'+'}</span><span>${esc(x)}</span></button>`).join('')}</div>`;
const step4Symbols=(key,items)=>`<div class="gf-step4-symbols" role="group" aria-label="${key==='seal'?'Wax seal':'Letter sticker'}">${items.map(([value,icon,label])=>`<button type="button" class="gf-choice gf-step4-symbol" data-choice="${key}" data-value="${esc(value)}" aria-label="${esc(label)}" aria-pressed="${state[key]===value}">${icon}</button>`).join('')}</div>`;
function syncReasons(){
 const area=$g('#gf-step4-reasons');if(!area)return;
 area.innerHTML=reasonMarkup();
}
function syncLetterCount(){
 const el=$g('#gf-letter-count');if(el)el.textContent=state.letter.length+' / 500';
}
const pledge=['Never go to bed angry','Say the hard thing, gently','Always share the last bite','Hold your hand in every crowd','Choose you again, every ordinary morning','Answer the phone at 3am, always','Pick you first. Every time.'];
const promiseMarkup=()=>`<div class="gf-step4-selected">${state.promises.map((x,i)=>`<div class="gf-step4-selected-row"><span title="${esc(x)}">${esc(x)}</span><button type="button" data-remove="promises" data-index="${i}" aria-label="Remove promise ${i+1}">×</button></div>`).join('')}</div><p class="gf-step4-count" role="status">${state.promises.length} / 5 promises added</p><div class="gf-step4-suggestions">${pledge.map(x=>`<button class="gf-step4-reason" type="button" data-promise-choice="${esc(x)}" aria-pressed="${state.promises.includes(x)}"><span class="gf-step4-plus" aria-hidden="true">${state.promises.includes(x)?'✓':'+'}</span><span>${esc(x)}</span></button>`).join('')}</div>`;
function syncPromises(){const area=$g('#gf-step6-promises');if(area)area.innerHTML=promiseMarkup()}
let pinVisible=true;
function syncPinBoxes(){const input=$g('#gf-pin-entry');if(!input)return;root.querySelectorAll('.gf-pin-cell').forEach((cell,i)=>{cell.textContent=state.pin[i]?(pinVisible?state.pin[i]:'•'):'';cell.classList.toggle('is-current',i===Math.min(state.pin.length,state.pinLen-1))});input.type=pinVisible?'text':'password';const toggle=$g('#gf-pin-toggle');if(toggle){toggle.textContent=pinVisible?'◉ Hide':'◉ Show';toggle.setAttribute('aria-pressed',String(!pinVisible))}}
const state={name:new URLSearchParams(location.search).get('name')?.slice(0,80)||'',sender:'',first:'I was thinking about you.',occasion:'Just because',relation:'My girlfriend',vibe:'Soft & quiet',month:'',year:'',reasons:[],letter:'',seal:'♡',sticker:'🥰',promises:[],pin:'',hint:'',pinOn:true,pinLen:4,songId:'',photos:[],voice:null};
let step=1,price=9900,enabled=true,songs=[],defaultSong='',draft=crypto.randomUUID(),requestId=crypto.randomUUID(),pending=null,recorder=null,stream=null,recordTimer=0,voiceURL='',preview=null,checkoutBusy=false,previewURLs=[];
const money=n=>'₹'+(n/100).toLocaleString('en-IN');const clearToast=()=>{const t=document.getElementById('gf-toast');clearTimeout(toast.t);t.classList.remove('gf-toast-visible');t.textContent=''};
const toast=msg=>{const t=document.getElementById('gf-toast');clearTimeout(toast.t);t.textContent=String(msg||'Something went wrong. Please try again.');t.classList.add('gf-toast-visible');toast.t=setTimeout(clearToast,1800)};
const field=(key,label,placeholder='',max=80)=>`<label class="gf-field gf-tab-field"><span class="gf-field-label">${label}</span><input data-key="${key}" maxlength="${max}" value="${esc(state[key])}" placeholder="${esc(placeholder)}"></label>`;
const choices=(key,list)=>`<div class="gf-options ${key==='first'?'gf-suggestions':''}">${list.map(x=>`<button type="button" class="gf-choice" data-choice="${key}" data-value="${esc(x)}" aria-pressed="${state[key]===x}">${key==='first'?'<span class="gf-plus" aria-hidden="true">+</span>':''}${esc(x)}</button>`).join('')}</div>`;
const list=(key,max,suggestions)=>`<div class="gf-tags">${state[key].map((x,i)=>`<button class="gf-tag" type="button" data-remove="${key}" data-index="${i}">${esc(x)} ×</button>`).join('')}</div><div class="gf-options">${suggestions.map(x=>`<button type="button" class="gf-choice" data-add="${key}" data-value="${esc(x)}" aria-pressed="${state[key].includes(x)}">${esc(x)}</button>`).join('')}</div><div class="gf-row"><input class="gf-input" id="custom-${key}" maxlength="300" placeholder="Write your own…" style="flex:1;width:auto"><button class="gf-primary" type="button" data-custom="${key}">Add</button></div><small>${state[key].length} / ${max}</small>`;
const headers=[['Make The Best GIFT She Will Remember Forever','The first thing she sees is written by you.'],['What is this for?','Any day works. This just sets the words she opens it with.'],['Add your favourite photos.','Up to 8 photos. One becomes a puzzle she has to put back together.'],['Now the part only you can write.','Two things: a few reasons, and the letter.'],['Say it out loud.','Optional — but it is the one thing a typed letter can never do. She hears it inside the envelope, right under your letter.'],['The things you’ll keep doing.','She ticks each one near the end of the walk, then it seals.'],['Lock your gift','Only she can open it with this PIN.']];
let recordTick=0,recordStarted=0,recordDuration=0,recordPending=false,recordStopping=false,recordRequest=0;

/* Local draft: save actual blobs in IndexedDB, never temporary object URLs. */
const draftKey='girlfriend-v1',draftTTL=10*60*1000,resumeKey='lovnote:girlfriend:resume';
const draftExpiry=s=>Number.isFinite(s?.updated)?s.updated+draftTTL:0;
let draftExpiryTimer=0;
function removeExpiredDraft(now=Date.now()){
 if(!db)return Promise.resolve(false);
 return new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readwrite'),store=tx.objectStore('drafts'),read=store.get(draftKey);let removed=false;
 read.onsuccess=()=>{if(read.result&&draftExpiry(read.result)<=now){store.delete(draftKey);removed=true}};
 tx.oncomplete=()=>resolve(removed);tx.onerror=tx.onabort=()=>reject(tx.error||Error('Draft cleanup failed'))});
}
function scheduleDraftExpiry(expires){
 clearTimeout(draftExpiryTimer);
 draftExpiryTimer=setTimeout(async()=>{try{const removed=await removeExpiredDraft();if(removed){try{if(Number(localStorage.getItem(resumeKey))<=Date.now())localStorage.removeItem(resumeKey)}catch{}setDraftStatus('Saved draft expired — you can keep editing here')}}catch{}},Math.max(0,expires-Date.now())+25);
}
let db=null,restoring=true,view='step',paidId='',saveSerial=0,storageWarned=false;
const initialState={...state,reasons:[],promises:[],photos:[]};
const uuidLike=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
function openDraftDB(){return new Promise((resolve,reject)=>{
 const r=indexedDB.open('lovnote-private-drafts',1);
 r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('drafts'))r.result.createObjectStore('drafts')};
 r.onsuccess=()=>{const c=r.result;c.onversionchange=()=>{c.close();if(db===c)db=null};resolve(c)};
 r.onerror=r.onblocked=()=>reject(Error('Draft storage unavailable'));
})}
function readDraft(){return new Promise((resolve,reject)=>{const r=db.transaction('drafts','readonly').objectStore('drafts').get(draftKey);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function writeDraft(value){return new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(value,draftKey);tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('Save failed'))})}
function setDraftStatus(message){const el=document.getElementById('gf-draft-status');if(el)el.textContent=message}
function snapshot(){const {photos,voice,...fields}=state;return {version:1,step,view,paidId,draft,requestId,pending:pending?JSON.parse(JSON.stringify(pending)):null,fields:{...fields,reasons:[...fields.reasons],promises:[...fields.promises]},photos:photos.map(p=>({file:p.file,caption:p.caption})),voice,recordDuration,updated:Date.now()}}
function valueHasProgress(){return step>1||view!=='step'||!!(state.name.trim()||state.sender.trim()||state.photos.length||state.voice)}
let draftSaveTimer=0;
function queueDraftSave(){clearTimeout(draftSaveTimer);draftSaveTimer=setTimeout(()=>{draftSaveTimer=0;saveProgress()},180)}
function saveProgress(){
 clearTimeout(draftSaveTimer);draftSaveTimer=0;
 if(restoring||!db)return Promise.resolve(false);
 const serial=++saveSerial,value=snapshot(),expires=draftExpiry(value);
 return writeDraft(value).then(()=>{if(serial===saveSerial){try{if(valueHasProgress())localStorage.setItem(resumeKey,String(expires));else localStorage.removeItem(resumeKey)}catch{}scheduleDraftExpiry(expires);setDraftStatus('Progress saved for 10 minutes')}return true}).catch(()=>{if(!storageWarned){storageWarned=true;toast('Draft could not be saved. Keep this page open.')}setDraftStatus('Progress not saved — storage unavailable');return false});
}
function restoreFields(s){
 if(!s||draftExpiry(s)<=Date.now()||s.version!==1||!s.fields||!uuidLike(s.draft)||!uuidLike(s.requestId))return false;
 const f=s.fields;for(const k of ['name','sender','first','occasion','relation','vibe','month','year','letter','seal','sticker','pin','hint','songId'])if(typeof f[k]==='string')state[k]=f[k];
 for(const k of ['reasons','promises'])if(Array.isArray(f[k]))state[k]=f[k].filter(x=>typeof x==='string').slice(0,5);
 state.pinOn=f.pinOn!==false;state.pinLen=f.pinLen===6?6:4;state.pin=state.pin.replace(/\D/g,'').slice(0,state.pinLen);
 state.photos=Array.isArray(s.photos)?s.photos.filter(p=>p?.file instanceof Blob).slice(0,8).map(p=>({file:p.file,caption:typeof p.caption==='string'?p.caption.slice(0,80):'',url:URL.createObjectURL(p.file)})):[];
 state.voice=s.voice instanceof Blob?s.voice:null;if(state.voice)voiceURL=URL.createObjectURL(state.voice);
 recordDuration=Number.isFinite(s.recordDuration)?Math.max(0,Math.min(45,s.recordDuration)):0;
 step=Number.isInteger(s.step)?Math.max(1,Math.min(7,s.step)):1;draft=s.draft;requestId=s.requestId;
 pending=s.pending?.requestId===requestId&&s.pending?.draft===draft&&s.pending?.template==='girlfriend'?s.pending:null;
 paidId=uuidLike(s.paidId)?s.paidId:'';view=paidId?'done':s.view==='review'||s.view==='preview'?'review':'step';return true;
}
async function startDraft(){
 let restored=false;
 try{db=await openDraftDB();await removeExpiredDraft();restored=restoreFields(await readDraft());if(!restored){try{localStorage.removeItem(resumeKey)}catch{}}}catch(e){storageWarned=true;toast('Automatic draft saving is unavailable on this browser.')}
 restoring=false;
 if(view==='done'&&paidId)done(paidId);else if(view==='review')summary();else screen();
 setDraftStatus(db?(restored?'Draft restored — saved for 10 minutes':'Progress saves for 10 minutes'):'Draft storage unavailable');
}
async function startFresh(){
 if(restoring||checkoutBusy||voiceBusy())return toast('Finish the current action first');
 if(!confirm('Start a new gift? This replaces the saved draft on this browser. Paid links remain in your gift history.'))return;
 closePreview();discardWarmPreview();state.photos.forEach(p=>URL.revokeObjectURL(p.url));if(voiceURL)URL.revokeObjectURL(voiceURL);
 Object.assign(state,{...initialState,reasons:[],promises:[],photos:[],voice:null});voiceURL='';recordDuration=0;step=1;paidId='';pending=null;draft=crypto.randomUUID();requestId=crypto.randomUUID();screen();scrollTo(0,0);
}
document.getElementById('gf-new-draft')?.addEventListener('click',startFresh);

const voiceBusy=()=>recordPending||recordStopping||recorder?.state==='recording';
function refreshVoiceTimer(){
 const el=$g('#gf-voice-time');if(!el)return;
 const recording=recorder?.state==='recording';
 const secs=recording?Math.min(45,Math.floor((performance.now()-recordStarted)/1000)):recordDuration;
 el.textContent=recording?'0:'+String(secs).padStart(2,'0')+' / 0:45':state.voice?'0:'+String(secs).padStart(2,'0'):'up to 45s';
}
function syncVoiceCard(){
 const card=$g('.gf-voice-card'),button=$g('#record'),status=$g('#record-status');if(!card||!button)return;
 const recording=recorder?.state==='recording';
 card.classList.toggle('is-recording',recording);
 button.disabled=recordPending||recordStopping;
 button.querySelector('.gf-record-label').textContent=recordPending?'Connecting…':recordStopping?'Saving…':recording?'Stop':state.voice?'Re-record':'Record';
 if(status)status.textContent=recordPending?'Waiting for microphone permission…':recordStopping?'Saving your voice note…':recording?'Recording your voice…':state.voice?'Your voice note is ready. Play it back or delete it any time.':'Nothing is recorded until you tap Record, and you can delete it any time.';
 refreshVoiceTimer();
}
function cancelVoicePermission(){if(recordPending){recordRequest++;recordPending=false}}
function screen(){
 view='step';paidId='';
 if(step>=6)warmGiftPreview();else discardWarmPreview();
 const top=document.querySelector('.gf-top');
 if(!top.querySelector('.gf-step2-back')){const back=document.createElement('button');back.type='button';back.className='gf-step2-back';back.setAttribute('aria-label','Previous step');back.textContent='‹';back.onclick=()=>{if(![2,4,5,6,7].includes(step))return;if(step===5){cancelVoicePermission();if(recorder?.state==='recording')stopRecord()}clearToast();step--;screen();scrollTo(0,0)};top.prepend(back)}
 top.querySelector('.gf-step2-back').hidden=![2,4,5,6,7].includes(step);
 let x='';
 if(step===1)x=field('name','Her name','e.g. Ananya')+field('sender','Your name','e.g. Rohan')+field('first','The first thing she reads','I was thinking about you.',160)+choices('first',['I was thinking about you.','You are my favourite person.','Still you. Always you.','I made you something.','Every day, it is you.']);
 if(step===2)x=step2Choices('occasion')+`<h3 class="gf-step2-label">And what is ${esc(state.name.trim()||'she')} to you?</h3>`+step2Choices('relation')+'<h3 class="gf-step2-label">And how are you two together? <small>— this sets the colours.</small></h3>'+step2Choices('vibe')+`<fieldset class="gf-step2-date"><legend class="gf-visually-hidden">Relationship start date (optional)</legend><p class="gf-step2-date-label">When did you two get together? <small>— optional. We’ll count every day for her.</small></p><div class="gf-step2-date-row"><select data-key="month" aria-label="Relationship start month"><option value="">Month</option>${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${state.month==i+1?'selected':''}>${new Date(2000,i).toLocaleString('en',{month:'long'})}</option>`).join('')}</select><select data-key="year" aria-label="Relationship start year"><option value="">Year</option>${Array.from({length:60},(_,i)=>new Date().getFullYear()-i).map(y=>`<option ${state.year==y?'selected':''}>${y}</option>`).join('')}</select></div></fieldset><p class="gf-step2-days" role="status" aria-live="polite" aria-atomic="true" hidden></p>`;
 if(step===3)x=`<label class="gf-add" id="drop">♡ Tap to add photos or drop them here<small>JPG, PNG, WebP · 10 MB each</small><input id="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label><div class="gf-photo-grid">${state.photos.map((p,i)=>`<div class="gf-photo"><img src="${esc(p.url)}" alt="Memory ${i+1}"><input class="gf-input" data-caption="${i}" value="${esc(p.caption)}" maxlength="80" placeholder="Caption"><button class="gf-secondary" data-photo-remove="${i}">Remove</button></div>`).join('')}</div>`;
 if(step===4)x=`<h3 class="gf-step4-label">1 · What you love about her <small>— pick up to 5, or write your own.</small></h3><div id="gf-step4-reasons">${reasonMarkup()}</div><div class="gf-step4-custom"><input class="gf-input" id="custom-reasons" maxlength="300" placeholder="Write your own…" aria-label="Write your own reason"><button class="gf-primary" type="button" data-custom="reasons">Add</button></div><label class="gf-field gf-step4-letter"><span class="gf-step4-letter-label">2 · Your love letter <small>— it arrives sealed, so she has to break the wax to read it.</small></span><textarea data-key="letter" maxlength="500" placeholder="Three years in and you still make me nervous in the best way. I don’t say it enough, so here it is in writing.">${esc(state.letter)}</textarea></label><p class="gf-step4-count gf-step4-letter-count" id="gf-letter-count">${state.letter.length} / 500</p><h3 class="gf-step4-symbol-label">The wax seal she breaks</h3>`+step4Symbols('seal',[['♡','💕','Hearts'],['💋','💋','Kiss'],['🌹','🌹','Rose'],['🔥','🔥','Fire'],['∞','♾️','Infinity']])+'<h3 class="gf-step4-symbol-label">A sticker for the letter</h3>'+step4Symbols('sticker',[['🥰','🥰','Smiling face with hearts'],['😘','😘','Blowing a kiss'],['🥹','🥹','Holding back tears'],['😍','😍','Heart eyes'],['🧸','🧸','Teddy bear']]);
 if(step===5)x=`<div class="gf-voice-card"><button type="button" class="gf-record-button" id="record"><span class="gf-record-dot" aria-hidden="true"></span><span class="gf-record-label">Record</span></button><div class="gf-voice-wave" aria-hidden="true">${Array.from({length:7},(_,i)=>'<i style="--i:'+i+'"></i>').join('')}</div><span class="gf-voice-time" id="gf-voice-time">up to 45s</span></div><p class="gf-voice-note" id="record-status" role="status">Nothing is recorded until you tap Record, and you can delete it any time.</p>${voiceURL?`<div class="gf-voice-playback"><audio controls preload="metadata" src="${esc(voiceURL)}" aria-label="Preview your voice note"></audio><button type="button" class="gf-secondary" id="remove-voice">Delete recording</button></div>`:''}<details class="gf-voice-song"><summary>Background song <span>Optional</span></summary><label class="gf-field"><span class="gf-visually-hidden">Background song</span><select data-key="songId"><option value="">Default song</option><option value="none" ${state.songId==='none'?'selected':''}>No music</option>${songs.map(s=>`<option value="${esc(s.id)}" ${state.songId===s.id?'selected':''}>${esc(s.title)}</option>`).join('')}</select></label></details>`;
 if(step===6)x=`<h3 class="gf-step4-label">Your promises <small>— pick up to 5, or write your own.</small></h3><div id="gf-step6-promises">${promiseMarkup()}</div><div class="gf-step4-custom"><input class="gf-input" id="custom-promises" maxlength="300" placeholder="Write your own promise…" aria-label="Write your own promise"><button class="gf-primary" type="button" data-promise-custom>Add</button></div>`;
 if(step===7)x=`<label class="gf-pin-option"><input type="checkbox" id="pinon" ${state.pinOn?'checked':''}> Protect with a PIN</label><div ${state.pinOn?'':'hidden'}><div class="gf-pin-tab">Gift PIN</div><div class="gf-pin-panel"><div class="gf-pin-length" role="group" aria-label="PIN length"><button type="button" class="gf-choice" data-len="4" aria-pressed="${state.pinLen===4}">4 digits</button><button type="button" class="gf-choice" data-len="6" aria-pressed="${state.pinLen===6}">6 digits</button></div><div class="gf-pin-entry" style="--digits:${state.pinLen}"><div class="gf-pin-cells" aria-hidden="true">${Array.from({length:state.pinLen},()=>'<span class="gf-pin-cell"></span>').join('')}</div><input id="gf-pin-entry" data-key="pin" inputmode="numeric" pattern="[0-9]*" type="${pinVisible?'text':'password'}" maxlength="${state.pinLen}" value="${esc(state.pin)}" autocomplete="off" aria-label="Enter ${state.pinLen}-digit gift PIN"></div><button type="button" class="gf-secondary gf-pin-toggle" id="gf-pin-toggle">Hide</button><p class="gf-pin-help">${state.pinLen===4?'Easy to remember. Want more security? Pick 6.':'Six digits give your gift a little extra protection.'}</p></div><label class="gf-field gf-tab-field gf-pin-hint"><span class="gf-field-label">Hint for ${esc(state.name)} <small>optional</small></span><input data-key="hint" maxlength="80" value="${esc(state.hint)}" placeholder="e.g. the day we first met"></label><p class="gf-pin-info"><span aria-hidden="true">🔒</span><span>${esc(state.name)} will type this PIN to open the gift. You will see it again with your link.</span></p></div>`;
 root.innerHTML=`<section class="gf-step" data-step="${step}"><div class="gf-step-heading"><div class="gf-heading-row"><div class="gf-number">${String(step).padStart(2,'0')} <small>/ 07</small></div>${(step<=2||step>=4)?'<svg class="gf-heading-art" viewBox="0 0 112 88" aria-hidden="true"><g fill="#e891ad"><path d="M17 18C2 8 7-3 15 3l3 4c9-12 19-2 12 6l-13 12Z"/><path d="M37 32C23 23 28 12 35 17l3 4c9-11 18-2 11 6l-12 11Z" opacity=".78"/><path d="M96 21c-12-9-8-17-1-13l3 3c7-9 15-2 10 5l-10 10Z" opacity=".72"/><path d="M103 74c-11-7-7-15-1-11l3 3c6-8 13-1 8 5l-8 9Z"/><path d="M33 48c-12-8-7-16-1-12l3 3c7-9 14-2 9 5l-9 10Z" opacity=".62"/></g><g transform="rotate(-10 71 48)"><rect x="39" y="27" width="65" height="49" rx="4" fill="#190f14" opacity=".24" transform="translate(1 3)"/><rect x="39" y="27" width="65" height="49" rx="4" fill="#f6dbe4" stroke="#c38aa2"/><path d="M40 74l31-27 32 27M40 28l31 28 32-28" fill="#fdf0f1" stroke="#d0a4b5" stroke-linejoin="round"/><path d="M71 60c-14-10-7-17 0-10 7-7 14 0 0 10Z" fill="#c84b77"/></g></svg>':''}</div><h1>${headers[step-1][0]}</h1>${step===1?'':`<p class="gf-sub">${step===7&&state.pinOn?'Only '+esc(state.name)+' can open it, with this PIN.':step===7?'Choose whether to protect your gift with a PIN.':headers[step-1][1]}</p>`}</div><div class="gf-step-fields">${x}</div><div class="gf-actions">${step===3?'<button class="gf-secondary" id="back">Back</button>':''}<button class="gf-primary" id="next">${step===7?'See the preview':step===1?'Start building':'Next'} →</button></div></section>`;
 $g('#next').onclick=next;syncStart();syncRelationshipDays();if(step===7){syncPinBoxes();$g('#gf-pin-toggle')?.addEventListener('click',()=>{pinVisible=!pinVisible;syncPinBoxes()})}$g('#back')?.addEventListener('click',()=>{if(recorder?.state==='recording')stopRecord();clearToast();step--;screen();scrollTo(0,0)});
 if(step===3){$g('#photos').onchange=e=>addPhotos(e.target.files);const d=$g('#drop');d.ondragover=e=>e.preventDefault();d.ondrop=e=>{e.preventDefault();addPhotos(e.dataTransfer.files)}}
 if(step===5){$g('#record').onclick=record;$g('#remove-voice')?.addEventListener('click',()=>{if(voiceBusy())return toast('Stop recording first 💕');state.voice=null;URL.revokeObjectURL(voiceURL);voiceURL='';recordDuration=0;screen()});syncVoiceCard()}
 saveProgress();
}
function relationshipDays(year,month,now=new Date()){
 if(!year||!month)return null;
 const start=new Date(Number(year),Number(month)-1,1);
 if(!Number.isFinite(start.getTime())||start>now)return null;
 return Math.floor((now-start)/86400000);
}
function syncRelationshipDays(){
 const output=$g('.gf-step2-days');if(!output)return;
 const days=relationshipDays(state.year,state.month);
 output.hidden=days===null;
 const message=days===null?'':"That’s "+days.toLocaleString('en-US')+" "+(days===1?'day':'days')+" of us 💕";
 if(output.textContent!==message)output.textContent=message;
}
function syncStart(){const b=$g('#next');if(b&&step===1)b.dataset.ready=String(Boolean(state.name.trim()&&state.sender.trim()))}
root.addEventListener('input',e=>{const t=e.target;if(t.dataset.key){state[t.dataset.key]=t.dataset.key==='pin'?t.value.replace(/\D/g,'').slice(0,state.pinLen):t.value;if(t.dataset.key==='pin'){if(t.value!==state.pin)t.value=state.pin;syncPinBoxes()}}if(t.dataset.caption!==undefined)state.photos[Number(t.dataset.caption)].caption=t.value;if(t.dataset.key==='first')root.querySelectorAll('[data-choice="first"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===state.first)));syncStart();if(t.dataset.key==='month'||t.dataset.key==='year')syncRelationshipDays();if(t.dataset.key==='letter')syncLetterCount();queueDraftSave()});
root.addEventListener('change',e=>{const key=e.target.dataset.key;if(key==='month'||key==='year'){state[key]=e.target.value;syncRelationshipDays()}if(e.target.id==='pinon'){state.pinOn=e.target.checked;screen()}saveProgress()});
root.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;if(step===6){if(d.promiseChoice!==undefined){const value=d.promiseChoice,i=state.promises.indexOf(value);if(i>=0)state.promises.splice(i,1);else if(state.promises.length<5)state.promises.push(value);else return toast('You can add up to five promises 💕');syncPromises();$g('#gf-step6-promises').querySelectorAll('[data-promise-choice]').forEach(b=>{if(b.dataset.promiseChoice===value)b.focus({preventScroll:true})});return}if(d.promiseCustom!==undefined){const input=$g('#custom-promises'),value=input.value.trim();if(!value)return toast('Write a little promise first 💕');if(state.promises.includes(value))return toast('You already added that one 💕');if(state.promises.length>=5)return toast('You can add up to five promises 💕');state.promises.push(value.slice(0,300));input.value='';syncPromises();return}if(d.remove==='promises'){state.promises.splice(Number(d.index),1);syncPromises();return}}if(d.choice){state[d.choice]=d.value;if(d.choice==='first'){const input=$g('[data-key="first"]');if(input)input.value=d.value;root.querySelectorAll('[data-choice="first"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===d.value)))}else if(step===2||step===4){root.querySelectorAll('[data-choice]').forEach(b=>{if(b.dataset.choice===d.choice)b.setAttribute('aria-pressed',String(b.dataset.value===d.value))})}else screen()}else if(d.add){if(step===4&&d.add==='reasons'&&state.reasons.includes(d.value)){state.reasons.splice(state.reasons.indexOf(d.value),1);syncReasons();$g('#gf-step4-reasons').querySelectorAll('[data-add]').forEach(b=>{if(b.dataset.value===d.value)b.focus({preventScroll:true})})}else addItem(d.add,d.value)}else if(d.custom){const input=$g('#custom-'+d.custom);const v=input.value.trim();const count=state[d.custom].length;addItem(d.custom,v);if(step===4&&d.custom==='reasons'&&state.reasons.length>count)input.value=''}else if(d.remove){state[d.remove].splice(Number(d.index),1);if(step===4&&d.remove==='reasons'){syncReasons();$g('#custom-reasons').focus({preventScroll:true})}else screen()}else if(d.photoRemove!==undefined){const p=state.photos.splice(Number(d.photoRemove),1)[0];URL.revokeObjectURL(p.url);screen()}else if(d.len){state.pinLen=Number(d.len);state.pin='';screen()}});
root.addEventListener('click',e=>{if(e.target.closest('button'))queueDraftSave()});
root.addEventListener('keydown',e=>{if(step===6&&e.key==='Enter'&&e.target.id==='custom-promises'&&!e.isComposing){e.preventDefault();$g('[data-promise-custom]').click();return}if(step===4&&e.key==='Enter'&&e.target.id==='custom-reasons'&&!e.isComposing){e.preventDefault();$g('[data-custom="reasons"]').click()}});
function addItem(key,value){const max=key==='reasons'?5:4;if(!value)return toast(key==='reasons'?'Write a little reason first 💕':'Write a little promise first 💕');if(state[key].includes(value)){toast('You already added that one 💕');return}if(state[key].length>=max){toast('Remove one before adding another 💕');return}state[key].push(value.slice(0,300));if(step===4&&key==='reasons'){syncReasons();$g('#gf-step4-reasons').querySelectorAll('[data-add]').forEach(b=>{if(b.dataset.value===value)b.focus({preventScroll:true})})}else screen()}
function addPhotos(list){for(const file of list){if(state.photos.length>=8){toast('You can add up to 8 favourite photos 💕');break;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760){toast('Choose a JPG, PNG or WebP photo under 10 MB 💕');continue}state.photos.push({file,url:URL.createObjectURL(file),caption:''})}screen()}
async function record(){
 if(recorder?.state==='recording'){stopRecord();return}
 if(recordPending||recordStopping)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('Voice recording is not supported on this device');return}
 const request=++recordRequest;recordPending=true;syncVoiceCard();
 let localStream;
 try{
  localStream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(request!==recordRequest||step!==5){localStream.getTracks().forEach(t=>t.stop());return}
  const types=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'];
  const mimeType=types.find(t=>MediaRecorder.isTypeSupported(t));
  if(!mimeType)throw Error('No supported recording format');
  const active=new MediaRecorder(localStream,{mimeType});recorder=active;stream=localStream;
  const chunks=[];let failed=false;
  active.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  active.onerror=()=>{failed=true;if(active.state!=='inactive')active.stop();toast('Recording failed. Please try again 💕')};
  active.onstop=()=>{
   clearTimeout(recordTimer);clearInterval(recordTick);
   localStream.getTracks().forEach(t=>t.stop());
   if(recorder!==active)return;
   recordStopping=false;recordPending=false;recorder=null;stream=null;
   const blob=new Blob(chunks,{type:active.mimeType.split(';')[0]});
   if(!failed&&blob.size){if(voiceURL)URL.revokeObjectURL(voiceURL);state.voice=blob;voiceURL=URL.createObjectURL(blob);recordDuration=Math.min(45,Math.max(1,Math.round((performance.now()-recordStarted)/1000)))}
   else if(!failed)toast('No audio was captured. Try recording again 💕');
   if(step===5)screen();else saveProgress();
  };
  active.start();recordStarted=performance.now();recordPending=false;syncVoiceCard();
  recordTick=setInterval(refreshVoiceTimer,250);recordTimer=setTimeout(stopRecord,45000);
 }catch(err){localStream?.getTracks().forEach(t=>t.stop());if(request!==recordRequest)return;recordPending=false;recordStopping=false;recorder=null;stream=null;if(step===5){syncVoiceCard();toast(err.name==='NotAllowedError'?'Allow microphone access to record your voice 💕':err.message||'Microphone unavailable')}}
}
function stopRecord(){if(recorder?.state==='recording'){recordStopping=true;clearTimeout(recordTimer);clearInterval(recordTick);recorder.stop();syncVoiceCard()}}
function next(){
 if(step===1){
  if(!state.name.trim())return toast('Tell us her name first 💕');
  if(!state.sender.trim())return toast('Add your name too 💕');
 }
 if(step===2&&!!state.month!==!!state.year)return toast('Choose both month and year, or leave them blank 💕');
 if(step===2&&state.month&&new Date(Number(state.year),Number(state.month)-1)>new Date())return toast('Choose a month that has already started 💕');
 if(step===4){
  if(!state.reasons.length)return toast('Say one thing you love about her first 💕');
  if(state.reasons.length>5)return toast('You can add up to five reasons 💕');
  if(!state.letter.trim())return toast('Write a little love letter for her 💌');
  if(state.letter.length>500)return toast('Keep your love letter within 500 characters 💌');
 }
 if(step===5){if(recordPending){cancelVoicePermission();syncVoiceCard()}if(recorder?.state==='recording'){stopRecord();return toast('Saving your voice note. Tap Next again 💕')}if(recordStopping)return toast('Just saving your voice note 💕')}
 if(step===6&&!state.promises.length)return toast('Pick at least one promise first ✍️');
 if(step===7){
  if(state.pinOn&&state.pin.length!==state.pinLen)return toast('Enter the full '+state.pinLen+'-digit PIN first 🔒');
  clearToast();return summary();
 }
 clearToast();step++;screen();scrollTo(0,0);
}
function data(){return {template:'girlfriend',name:state.name.trim(),sender:state.sender.trim(),age:'',letter:state.letter.trim(),reasons:[...state.reasons],photos:[],captions:state.photos.map(p=>p.caption.trim()),songId:state.songId||defaultSong||'',pin:state.pinOn?state.pin:'',hint:state.pinOn?state.hint.trim():'',gf:{first:state.first.trim(),occasion:state.occasion,relation:state.relation,vibe:state.vibe,month:Number(state.month)||0,year:Number(state.year)||0,seal:state.seal,sticker:state.sticker,promises:[...state.promises]}}}
function summary(){
 view='review';paidId='';
 const d=data(),g=d.gf,photos=state.photos.length,notes=state.reasons.length,promises=state.promises.length;
 const stages=[['🎀','The gift',true],['🏹','The arrow',true],['🚪','The door',true],['🖼️','The gallery',photos>0],['🧩','The puzzle',photos>0],['📝','The note wall',notes>0],['✉️','The letter',!!d.letter],['🤞','The promises',promises>0],['🎁','Something to keep',true]];
 const occasionIcons=['💌','❤️','🥂','🎂','🌹','💕'],vibeIcons=['🌙','🤪','🔥','🛡️'];
 const facts=[[occasionIcons[opts.occasion.indexOf(g.occasion)]||'💌',g.occasion],[vibeIcons[opts.vibe.indexOf(g.vibe)]||'💕',g.vibe]];
 if(g.month&&g.year)facts.push(['📅','together since '+new Date(g.year,g.month-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'})]);
 if(photos)facts.push(['📷',photos+' '+(photos===1?'photo':'photos')]);
 if(notes)facts.push(['📝',notes+' '+(notes===1?'note':'notes')]);
 if(g.first)facts.push(['💘','a line in the heart']);
 if(promises)facts.push(['✍️',promises+' '+(promises===1?'promise':'promises')]);
 if(state.voice)facts.push(['🎙️','a voice note']);
 root.innerHTML=`<section class="gf-review" aria-labelledby="gf-review-title"><div class="gf-review-progress" role="img" aria-label="Step 7 of 7, complete">${Array.from({length:7},(_,i)=>'<i'+(i===6?' class="current"':'')+'></i>').join('')}</div><p class="gf-review-kicker">Step 7 · Have a look</p><h1 id="gf-review-title">It’s <em>ready.</em></h1><p class="gf-review-intro">Try it yourself first. This is exactly what ${esc(d.name)} will see.</p><div class="gf-review-gift"><svg class="gf-review-ribbon" viewBox="0 0 360 52" aria-hidden="true"><path d="M5 26 C45 0 80 52 125 26 S215 0 260 26 S325 52 355 26" fill="none" stroke="#e89ab6" stroke-width="5" stroke-linecap="round"/><path d="M5 26 C45 52 80 0 125 26 S215 52 260 26 S325 0 355 26" fill="none" stroke="#d9a761" stroke-width="5" stroke-linecap="round"/><path d="M5 26 Q85 36 180 26 T355 26" fill="none" stroke="#ac5478" stroke-width="2"/><circle cx="180" cy="26" r="14" fill="#d9a761" stroke="#f9e4cb" stroke-width="3"/></svg><h2>For ${esc(d.name)}</h2><p class="gf-review-from">from ${esc(d.sender)} — ${esc(g.relation.toLowerCase())}</p><div class="gf-review-stages" aria-label="Gift experience">${stages.map(([icon,label,on])=>`<span class="gf-review-stage${on?'':' is-muted'}" ${on?'':'aria-label="'+esc(label)+' (no content added)"'}><span aria-hidden="true">${icon}</span> ${esc(label)}</span>`).join('')}</div></div><div class="gf-review-facts" aria-label="Your gift details">${facts.map(([icon,label])=>`<span><span aria-hidden="true">${icon}</span> ${esc(label)}</span>`).join('')}</div><div class="gf-review-actions"><button class="gf-primary" type="button" id="preview">👀 See What You Made</button><button class="gf-secondary" type="button" id="edit">← Change something</button></div></section>`;
 $g('#preview').onclick=openPreview;
 $g('#edit').onclick=()=>{if(checkoutBusy)return toast('Your gift is being prepared 💕');if(pending){pending=null;draft=crypto.randomUUID();requestId=crypto.randomUUID()}step=1;screen();scrollTo(0,0)};
 scrollTo({top:0,behavior:'instant'});saveProgress();
}
let previewLink=null,warmPreview=null;
const previewPath='/girlfriend-gift.html?preview=1&v=gf-flow-46';
function updatePreviewPrice(button){
 if(!button)return;
 button.querySelectorAll('.gf-checkout-price').forEach(el=>el.remove());
 button.querySelector('.gf-checkout-label').textContent=enabled?'Checkout':'Unavailable';
 button.querySelector('svg').hidden=!enabled;
 button.setAttribute('aria-label',enabled?'Checkout':'Checkout unavailable');
}
function makePreview(){
 const el=document.createElement('div');el.className='gf-preview gf-preview-loading';el.hidden=true;
 el.innerHTML='<nav class="gf-preview-bar" aria-label="Gift preview controls"><button class="gf-secondary" id="gf-edit" type="button"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg><span>Edit</span></button><span class="gf-preview-title">Preview</span><button class="gf-primary" id="gf-checkout" type="button" disabled><span class="gf-checkout-copy"><span class="gf-checkout-label">Checkout</span></span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button></nav><iframe title="Girlfriend gift preview" allow="autoplay" loading="eager"></iframe><div class="gf-preview-wait" role="status"><p>Preparing your gift…</p><button type="button" class="gf-secondary" id="gf-preview-retry" hidden>Try again</button></div>';
 el.querySelector('iframe').src=previewPath;
 document.body.append(el);return el;
}
function warmGiftPreview(){
 if(preview||warmPreview)return;
 // Only the static shell is warmed. No names, PIN, media or gift data are sent.
 if(navigator.connection?.saveData||/^(slow-2g|2g)$/.test(navigator.connection?.effectiveType||''))return;
 warmPreview=makePreview();
}
function discardWarmPreview(){if(warmPreview){warmPreview.remove();warmPreview=null}}
let previewScrollY=0,previewScrollLocked=false;
function lockPreviewScroll(){if(previewScrollLocked)return;previewScrollY=window.scrollY;previewScrollLocked=true;document.documentElement.style.setProperty('--gf-preview-scroll-top',(-previewScrollY)+'px');document.documentElement.classList.add('gf-preview-open')}
function unlockPreviewScroll(){if(!previewScrollLocked)return;previewScrollLocked=false;document.documentElement.classList.remove('gf-preview-open');document.documentElement.style.removeProperty('--gf-preview-scroll-top');window.scrollTo({top:previewScrollY,behavior:'instant'})}
function closePreview(){
 closeOrderSummary(true);
 if(view==='preview'){view='review';saveProgress()}
 if(previewLink){clearInterval(previewLink.timer);clearTimeout(previewLink.timeout);previewLink=null}
 if(preview){preview.remove();preview=null}unlockPreviewScroll();
 previewURLs.forEach(u=>URL.revokeObjectURL(u));previewURLs=[];
}
function openPreview(){
 closePreview();view='preview';saveProgress();
 const d=data(),previewPin=d.pin||'',previewHint=d.hint||'';delete d.pin;delete d.hint;
 d.photos=state.photos.map(p=>p.url);
 if(state.voice){const u=URL.createObjectURL(state.voice);previewURLs.push(u);d.voice=u}
 const song=songs.find(s=>s.id===d.songId)||(!d.songId?songs[0]:null);if(song)d.song={url:song.url,title:song.title};
 preview=warmPreview||makePreview();warmPreview=null;preview.hidden=false;lockPreviewScroll();
 const current=preview,fr=current.querySelector('iframe'),checkout=current.querySelector('#gf-checkout'),wait=current.querySelector('.gf-preview-wait');
 const session=crypto.randomUUID(),payload={preview:d,previewPin,previewHint,gfPreviewSession:session};
 const link={session,frame:fr,ready:false,timer:0,timeout:0,send(){if(previewLink!==link||link.ready)return;try{fr.contentWindow?.postMessage(payload,location.origin)}catch{}}};
 previewLink=link;
 updatePreviewPrice(checkout);
 current.querySelector('#gf-edit').onclick=closePreview;
 current.querySelector('#gf-preview-retry').onclick=openPreview;
 checkout.onclick=()=>openOrderSummary();
 fr.addEventListener('load',()=>link.send());
 link.send();link.timer=setInterval(()=>link.send(),180);
 link.timeout=setTimeout(()=>{if(previewLink!==link||link.ready)return;clearInterval(link.timer);wait.querySelector('p').textContent='The preview could not load. Please try again.';current.querySelector('#gf-preview-retry').hidden=false},12000);
}
addEventListener('message',e=>{
 const link=previewLink;
 if(!preview||!link||e.origin!==location.origin||e.source!==link.frame.contentWindow)return;
 const action=e.data?.gfPreviewAction;
 if(action==='ready'){link.send();return}
 if(e.data?.gfPreviewSession!==link.session)return;
 if(action==='loaded'){
  link.ready=true;clearInterval(link.timer);clearTimeout(link.timeout);
  preview.classList.remove('gf-preview-loading');
  preview.classList.toggle('gf-preview-locked',!!e.data.locked);
  const checkout=preview.querySelector('#gf-checkout');checkout.disabled=!enabled||!!e.data.locked;updatePreviewPrice(checkout);
  return;
 }
 if(action==='failed'){
  clearInterval(link.timer);clearTimeout(link.timeout);
  preview.querySelector('.gf-preview-wait p').textContent='The preview could not load. Please try again.';
  preview.querySelector('#gf-preview-retry').hidden=false;return;
 }
 if(!link.ready)return;
 if(action==='checkout'){openOrderSummary();return}
 if(action==='unlocked'){preview.classList.remove('gf-preview-locked');preview.querySelector('#gf-checkout').disabled=!enabled}
 if(action==='review')closePreview();
 if(action==='edit'||action==='pin'){
  closePreview();if(checkoutBusy)return;
  if(pending){pending=null;draft=crypto.randomUUID();requestId=crypto.randomUUID()}
  step=action==='pin'?7:1;screen();scrollTo(0,0)
 }
});
async function upload(blob,voice=false){const res=await fetch('/api/upload?draft='+draft+(voice?'&kind=voice':''),{method:'POST',headers:{'Content-Type':blob.type},body:blob});const j=await res.json();if(!res.ok)throw Error(j.error||'Upload failed');return j.key}
async function call(path,body){const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j}
let orderSummary=null,orderFocus=null,orderInert=false,orderKeys=null;
function closeOrderSummary(force=false){
 if(!orderSummary||checkoutBusy&&!force)return;
 const overlay=orderSummary;orderSummary=null;orderKeys?.abort();orderKeys=null;
 if(preview)preview.inert=orderInert;
 overlay.remove();if(orderFocus?.isConnected)orderFocus.focus({preventScroll:true});orderFocus=null;
}
function syncOrderSummary(message=''){
 if(!orderSummary)return;
 const total=orderSummary.querySelector('[data-order-total]'),payButton=orderSummary.querySelector('[data-order-pay]'),notice=orderSummary.querySelector('[data-order-notice]');
 total.textContent='₹99';
 payButton.disabled=checkoutBusy||!enabled||price!==9900;
 payButton.textContent=checkoutBusy?'Preparing secure payment…':enabled&&price===9900?'Pay ₹99 & send to '+state.name:'Checkout unavailable';
 orderSummary.querySelector('.gf-order-close').disabled=checkoutBusy;
 notice.hidden=!message&&enabled&&price===9900;
 notice.textContent=message||(price!==9900?'The configured price is not ₹99. No payment can be started. Please contact support.':'This gift is temporarily unavailable.');
}
function openOrderSummary(){
 if(orderSummary){if(!checkoutBusy)syncOrderSummary();return}
 if(checkoutBusy){toast('Your payment is being prepared.');return}
 if(!preview||!previewLink?.ready||preview.classList.contains('gf-preview-locked')){toast('Open and unlock the gift preview first.');return}
 const overlay=document.createElement('div');overlay.className='gf-order-overlay';overlay.innerHTML=`<section class="gf-order-dialog" role="dialog" aria-modal="true" aria-labelledby="gf-order-title" tabindex="-1"><div class="gf-order-inner"><header class="gf-order-head"><span class="gf-order-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><rect x="5" y="12" width="38" height="27" rx="4" fill="#e5bdcc" stroke="#c593a8"/><path d="M6 14L24 28 42 14M6 38l13-13m23 13L29 25" stroke="#b47790" stroke-width="1.5"/><path d="M24 32C21 29 13 23 16 19c2-3 6-2 8 1 2-3 6-4 8-1 3 4-5 10-8 13Z" fill="#bc416b"/></svg></span><div><p>YOUR GIFT</p><h2 id="gf-order-title">Girlfriend gift for ${esc(state.name)}</h2></div><button type="button" class="gf-order-close" aria-label="Close order summary" autofocus><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><section class="gf-order-details"><h3>Girlfriend gift</h3><ul><li><span aria-hidden="true">✓</span>A private page made only for ${esc(state.name)}</li><li><span aria-hidden="true">✓</span>Opens on any phone, no app needed</li><li><span aria-hidden="true">✓</span>Stays live for 90 days</li></ul><div class="gf-order-total"><strong>To pay</strong><strong data-order-total></strong></div><p class="gf-order-notice" data-order-notice role="status" hidden></p></section><button type="button" class="gf-order-pay" data-order-pay></button><p class="gf-order-footer">Secure payment · Instant link · Live 90 days</p></div></section>`;
 orderFocus=document.activeElement;orderInert=!!preview.inert;preview.inert=true;
 orderSummary=overlay;document.body.append(overlay);syncOrderSummary();
 const panel=overlay.querySelector('.gf-order-dialog'),close=overlay.querySelector('.gf-order-close');
 close.onclick=()=>closeOrderSummary();
 overlay.addEventListener('click',e=>{if(e.target===overlay)closeOrderSummary()});
 orderKeys=new AbortController();
 document.addEventListener('keydown',e=>{
  if(!orderSummary)return;
  if(e.key==='Escape'){e.preventDefault();closeOrderSummary();return}
  if(e.key==='Tab'){const focusable=[...panel.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled)')];if(!focusable.length){e.preventDefault();panel.focus();return}const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&(document.activeElement===first||!panel.contains(document.activeElement))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||!panel.contains(document.activeElement))){e.preventDefault();first.focus()}}
 },{signal:orderKeys.signal});
 overlay.querySelector('[data-order-pay]').onclick=()=>{if(!enabled||checkoutBusy||price!==9900)return;pay(9900)};
 close.focus({preventScroll:true});
}
async function pay(confirmedAmount){if(checkoutBusy||!enabled||confirmedAmount!==9900||price!==9900)return;checkoutBusy=true;syncOrderSummary();try{if(!pending){const d=data();toast('Preparing your gift…');for(const p of state.photos)d.photos.push(await upload(p.file));if(state.voice)d.voice=await upload(state.voice,true);d.requestId=requestId;d.draft=draft;pending=d}await saveProgress();const o=await call('checkout',pending);if(o.status==='paid'){closePreview();done(o.id);return}if(o.amount!==confirmedAmount)throw Error('The payment amount has changed. No payment was started. Please contact support before retrying.');if(typeof Razorpay!=='function')await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=()=>no(Error('Checkout could not load'));document.head.append(s)});closeOrderSummary(true);new Razorpay({key:o.key,order_id:o.order,amount:o.amount,currency:'INR',name:'LovNote',description:'Girlfriend gift',theme:{color:'#a52c59'},handler:async p=>{try{await call('verify',{...p,id:o.id});closePreview();done(o.id)}catch(e){checkoutBusy=false;toast(e.message+' — use Find my link, do not pay again.')}},modal:{ondismiss:()=>{checkoutBusy=false;if(preview)openOrderSummary()}}}).open();return}catch(e){checkoutBusy=false;if(preview&&!orderSummary)openOrderSummary();if(orderSummary)syncOrderSummary(e.message);else toast(e.message)}}
function done(id){checkoutBusy=false;view='done';paidId=id;pending=null;saveGift(id,state.name);saveProgress();const url=location.origin+'/g/'+id;root.innerHTML=`<div class="gf-panel"><h1>Your gift is ready ♡</h1><p>Share your private link with ${esc(state.name)}.</p><input class="gf-input" readonly value="${esc(url)}"><p>${state.pinOn?'PIN: '+esc(state.pin):''}</p><div class="gf-row"><button id="copy" class="gf-primary">Copy link</button><a class="gf-secondary" href="${esc(url)}">Open gift</a><a class="gf-secondary" href="https://wa.me/?text=${encodeURIComponent(url)}" target="_blank" rel="noopener">WhatsApp</a></div></div>`;$g('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);toast('Copied')}catch{toast('Select and copy the link manually')}}}
fetch('/api/config',{cache:'no-store'}).then(r=>r.json()).then(j=>{const t=j.templates?.girlfriend;if(t){if(Number.isInteger(t.price))price=t.price;enabled=t.enabled!==false;const p=$g('#pay');if(p){p.disabled=!enabled;const amount=$g('.gf-total b');if(amount)amount.textContent=money(price)}const checkout=preview?.querySelector('#gf-checkout');if(checkout){checkout.disabled=!enabled||!previewLink?.ready||preview.classList.contains('gf-preview-locked');updatePreviewPrice(checkout)}syncOrderSummary()}}).catch(()=>{});
fetch('/api/songs?template=girlfriend',{cache:'no-store'}).then(r=>r.json()).then(j=>{songs=j.songs||[];defaultSong=j.defaultSong||'';if(!restoring&&view==='step'&&step===5&&!voiceBusy())screen()}).catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(draftSaveTimer)saveProgress()}else removeExpiredDraft().catch(()=>{})});
addEventListener('pagehide',()=>{if(draftSaveTimer)saveProgress();discardWarmPreview();cancelVoicePermission();if(recorder?.state==='recording')stopRecord();stream?.getTracks().forEach(t=>t.stop())});startDraft();
})();