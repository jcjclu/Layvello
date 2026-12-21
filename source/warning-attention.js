/* Ephemeral, per-draft attention state. No storage or changes to delivery plans. */
const WESWarningAttention=(()=>{
 function tracker(){
  const previous=new Map();
  return {update(draft,plan){
   if(!draft||!plan)return {cue:false,changed:false};
   const next=new Set([...plan.unplaced.map(a=>'unplaced:'+a.id),...plan.missingIds.map(id=>'missing:'+id)]);
   const before=previous.get(draft)||new Set();
   const cue=[...next].some(id=>!before.has(id));
   const changed=cue||next.size!==before.size;
   previous.set(draft,next);
   return {cue,changed};
  }};
 }
 function bind(button){
  const state=tracker();let current=null,timer,pending=false;
  const stop=()=>{clearTimeout(timer);delete button.dataset.wesAttention;};
  const dismiss=()=>{pending=false;stop();};
  function play(){
   if(!pending)return;
   if(WESMotion.reduced()||document.hidden||button.hidden||button.matches(':hover,:focus')){dismiss();return;}
   // A modal obscures the status cluster. Wait for its actual close instead of
   // consuming a new-image cue behind the picker. A resolved issue cancels it.
   if(document.querySelector('dialog[open]'))return;
   pending=false;void button.offsetWidth;
   button.dataset.wesAttention='true';
   timer=setTimeout(stop,3650);
  }
  for(const name of ['pointerenter','focus','click'])button.addEventListener(name,dismiss);
  button.addEventListener('animationend',e=>{if(e.target===button&&e.animationName==='wmWarningPulse')stop()});
  document.addEventListener('close',e=>{if(e.target instanceof HTMLDialogElement)setTimeout(play,0)},true);
  // Losing window foreground or enabling reduced motion consumes the cue, not the warning.
  document.addEventListener('visibilitychange',()=>{if(document.hidden)dismiss()});
  WESMotion.onChange(()=>{if(WESMotion.reduced())dismiss()});
  return (draft,plan)=>{
   if(current!==draft||!plan){dismiss();current=draft;}
   const {cue,changed}=state.update(draft,plan);
   if(changed)dismiss();
   if(cue){pending=true;play();}
  };
 }

 return Object.freeze({tracker,bind});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESWarningAttention;
