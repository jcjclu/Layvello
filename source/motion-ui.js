/* Motion reflects completed UI actions only; no data or exporter changes. */
(()=>{
 const preview=$('preview'),save=$('storageState'),status=$('status');
 let pulse=null;
 function stop(){pulse?.cancel();pulse=null;save.classList.remove('wes-save-confirm')}
 WESMotion.onChange(()=>{if(WESMotion.reduced())stop()});
 function flash(node,kind='select'){
  if(WESMotion.reduced()||!node||!node.isConnected||!node.animate)return;
  pulse?.cancel();const color=getComputedStyle(document.documentElement).getPropertyValue('--wes-chrome-focus').trim()||'#477ea4';
  // Inset outline via shadow only: no layout, scroll, position or serialized styles are altered.
  pulse=node.animate([{boxShadow:`inset 0 0 0 2px ${color}`},{boxShadow:'inset 0 0 0 0 transparent'}],{duration:kind==='select'?800:300,easing:'ease-out'});
 }
 const node=()=>preview.querySelector('.visual-image-selected')||preview.querySelector('.selected');
 // Explicit paragraph selection only, not every keystroke or render.
 const priorSelect=select;select=function(i){const old=selected;const r=priorSelect(i);if(selected===i&&old!==selected)flash(node());return r};
 // Images can be selected without invoking select().
 preview.addEventListener('click',e=>{if(e.target.closest('[data-wes-preview-image]'))flash(node())});
 // A successful move or formatting change sets a completion status in visual-ui.js.
 // Do not pulse on failed operations, ordinary typing, or repeated status translations.
 let lastStatus=status.textContent;
 new MutationObserver(()=>{const s=status.textContent;if(s===lastStatus)return;lastStatus=s;if(/^(区块位置已更新|已应用区块格式|已刷入格式|Block position updated|Block format applied|Format painted)/.test(s))flash(node(),'done')}).observe(status,{childList:true,characterData:true,subtree:true});
 let previous=save.dataset.state;
 new MutationObserver(()=>{const next=save.dataset.state;if(previous==='pending'&&next==='ok'&&!WESMotion.reduced()){save.classList.remove('wes-save-confirm');void save.offsetWidth;save.classList.add('wes-save-confirm')}else if(next!=='ok')save.classList.remove('wes-save-confirm');previous=next}).observe(save,{attributes:true,attributeFilter:['data-state']});
 save.addEventListener('animationend',e=>{if(e.animationName==='wes-save-confirm')save.classList.remove('wes-save-confirm')});
})();
