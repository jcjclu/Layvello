/* Feedback for attempted edits on the existing read-only source fields. */
(()=>{
 const words={zh:'请先解锁原稿。',en:'Unlock the source first.',fr:'Déverrouillez le texte.'};
 const fields=['body','paraText','title','digest'].map(id=>$(id));
 const hint=document.createElement('p');hint.id='wesSourceLockedFeedback';hint.dataset.wesLiteral='';
 hint.setAttribute('role','status');hint.setAttribute('aria-atomic','true');
 const lock=$('lock'),more=$('moreMenu').querySelector(':scope > summary');
 // Only a committed user toggle plays. The editor may rebuild the glyph during update().
 let feedbackTimer;
 function stopFeedback(){clearTimeout(feedbackTimer);delete lock.dataset.lockMotion}
 window.WESLockFeedback=closed=>{
  stopFeedback();
  if(!WESMotion.lively()||document.hidden)return;
  lock.dataset.lockMotion=closed?'close':'open';
  feedbackTimer=setTimeout(stopFeedback,520);
 };
 WESMotion.onChange(stopFeedback);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFeedback()});
 window.addEventListener('blur',stopFeedback);
 let currentField=null,timer;
 function clear(){
  clearTimeout(timer);hint.textContent='';
  lock.classList.remove('wes-lock-attention');more.classList.remove('wes-lock-attention');
  if(currentField){
   const descriptions=(currentField.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==hint.id);
   if(descriptions.length)currentField.setAttribute('aria-describedby',descriptions.join(' '));
   else currentField.removeAttribute('aria-describedby');
  }
  currentField=null;
 }
 function show(field){
  if(!locked||!field.readOnly)return;
  if(currentField!==field){
   clear();currentField=field;field.after(hint);
   const descriptions=[field.getAttribute('aria-describedby'),hint.id].filter(Boolean);
   field.setAttribute('aria-describedby',descriptions.join(' '));
  }
  hint.textContent=words[WESLocale.language]||words.zh;
  const indicator=lock.getClientRects().length?lock:more;
  indicator.classList.add('wes-lock-attention');
  clearTimeout(timer);timer=setTimeout(clear,2400);
 }
 for(const field of fields){
  field.addEventListener('keydown',e=>{
   const command=e.ctrlKey||e.metaKey;
   if(['Backspace','Delete'].includes(e.key)||command&&['v','x'].includes(e.key.toLowerCase())||
     !command&&!e.altKey&&(e.key.length===1||e.key==='Enter'||e.isComposing))show(field);
  });
  for(const name of ['paste','cut','drop','compositionstart'])field.addEventListener(name,()=>show(field));
  field.addEventListener('beforeinput',e=>{if(/^(insert|delete)/.test(e.inputType))show(field)});
 }
 $('uiLanguage').addEventListener('change',()=>{if(currentField)hint.textContent=words[WESLocale.language]||words.zh});
 new MutationObserver(()=>{if(currentField&&(!locked||!currentField.readOnly))clear()}).observe(lock,{attributes:true,attributeFilter:['data-locked']});
})();
