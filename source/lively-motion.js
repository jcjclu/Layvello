/* One opt-in, event-driven lighting effect on app-owned action controls.
   No persistent frame loop, layout transforms, author paper, AI, warning or inputs. */
(()=>{
 const selector='button[data-wes-ui-role="quiet"],button[data-wes-ui-role="secondary"],button[data-wes-ui-role="primary"]';
 const excluded='#preview,#phone,#mobilePreviewReader,#mobilePreviewArticle,#fpPaper,.wm-paper,.fp-paper,[contenteditable=true],canvas,.wes-lock-attention,.wes-action-complete';
 let active=null,frame=0,point=null,previous=null;
 const forced=matchMedia('(forced-colors: active)');
 const enabled=()=>WESMotion.lively()&&!document.hidden&&!forced.matches;
 const paintProps=['background-image','box-shadow'];
 const eligible=node=>node?.isConnected&&node.matches(selector)&&!node.disabled&&
  node.getAttribute('aria-disabled')!=='true'&&!node.closest(excluded)&&node.getClientRects().length;
 function clear(){
  if(frame){cancelAnimationFrame(frame);frame=0}
  if(active){
   delete active.dataset.wesLivelyHover;
   for(const name of ['--wes-light-x','--wes-light-y'])active.style.removeProperty(name);
   if(previous)for(const [name,value,priority] of previous){
    const owned=name==='background-image'?'var(--wes-lively-gradient)':'var(--wes-lively-depth)';
    if(active.style.getPropertyValue(name)!==owned||active.style.getPropertyPriority(name)!=='important')continue;
    if(value)active.style.setProperty(name,value,priority);else active.style.removeProperty(name)
   }
  }
  active=null;point=null;previous=null;
 }
 function draw(){
  frame=0;if(!enabled()||!eligible(active)||!point){clear();return}
  const rect=active.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0||point.x<rect.left||point.x>rect.right||point.y<rect.top||point.y>rect.bottom){clear();return}
  active.style.setProperty('--wes-light-x',Math.round((point.x-rect.left)/rect.width*100)+'%');
  active.style.setProperty('--wes-light-y',Math.round((point.y-rect.top)/rect.height*100)+'%');
  // Some existing chrome backgrounds are ID-specific !important shorthands.
  // Change only these two paint longhands, keeping original inline values for cleanup.
  if(!previous){
   previous=paintProps.map(name=>[name,active.style.getPropertyValue(name),active.style.getPropertyPriority(name)]);
   active.style.setProperty('background-image','var(--wes-lively-gradient)','important');
   active.style.setProperty('box-shadow','var(--wes-lively-depth)','important');
  }
  active.dataset.wesLivelyHover='true';
 }
 function track(e){
  if(e.pointerType!=='mouse'||e.buttons||!enabled()){clear();return}
  const target=e.target instanceof Element?e.target.closest(selector):null;
  if(!eligible(target)){clear();return}
  if(target!==active){clear();active=target}
  point={x:e.clientX,y:e.clientY};
  if(!frame)frame=requestAnimationFrame(draw);
 }
 document.addEventListener('pointerover',track,{passive:true});
 document.addEventListener('pointermove',track,{passive:true});
 document.addEventListener('pointerout',e=>{if(active&&(!e.relatedTarget||!active.contains(e.relatedTarget)))clear()},{passive:true});
 for(const type of ['pointerdown','pointercancel','keydown','scroll','visibilitychange','close','cancel'])document.addEventListener(type,clear,{capture:true,passive:true});
 window.addEventListener('blur',clear);window.addEventListener('resize',clear);
 WESMotion.onChange(clear);
 forced.addEventListener('change',clear);
 // Active nodes may disappear or become unavailable without pointer movement.
 new MutationObserver(()=>{if(active&&!eligible(active))clear()}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','aria-disabled','hidden','open','class']});
})();
