/* Feedback is requested at successful action boundaries, including keyboard history. */
(()=>{
 const words={undo:['已撤销','Undone','Action annulée'],redo:['已重做','Redone','Action rétablie'],
  reset:['已重置','Reset applied','Réinitialisation effectuée'],restore:['版本已恢复','Version restored','Version restaurée']};
 const effects=new WeakMap();
 const status=document.createElement('div');status.id='wesActionFeedback';status.dataset.wesLiteral='';
 status.setAttribute('role','status');status.setAttribute('aria-atomic','true');document.body.append(status);
 let statusTimer;
 function show(id,kind){
  const control=$(id);if(!control)return;
  const modal=control.closest('dialog[open]');
  if(status.parentElement!==(modal||document.body))(modal||document.body).append(status);
  status.textContent=words[kind][{zh:0,en:1,fr:2}[WESLocale.language]??0];
  clearTimeout(statusTimer);statusTimer=setTimeout(()=>{status.textContent=''},1700);
  const visible=control.getClientRects().length?control:$('moreMenu').querySelector(':scope > summary');
  const old=effects.get(visible);if(old){clearTimeout(old.timer);}
  visible.classList.add('wes-action-complete');
  const entry={timer:setTimeout(()=>{visible.classList.remove('wes-action-complete');effects.delete(visible)},300)};
  effects.set(visible,entry);

 }
 function after(id,read,action){
  const before=JSON.stringify(read());const result=action();
  if(result!==false&&before!==JSON.stringify(read()))show(id,'reset');
  return result;
 }
 window.WESActionFeedback=Object.freeze({show,after});
})();
