/* interaction layer. No network, no data schema changes. */
(()=>{
 const work=$('workspace'),preview=$('visualpane'),source=$('sourcepane'),left=$('leftside'),right=$('rightside');
 const leftMap={navDrafts:'leftDrafts',navOutline:'leftOutline',navTemplates:'leftTemplates'}, rightMap={tabBlock:'rightBlock',tabGlobal:'rightGlobal'};
 let leftKey='navOutline',rightKey='tabBlock',assetMode=false,split=false;
 const compact=matchMedia('(max-width: 1000px)');
 const editor=$('editor'),panels={left,right},toggles={left:$('toggleLeft'),right:$('toggleRight')};
 const panelLabels={
  left:{open:['隐藏导航面板','Hide navigation panel','Masquer le volet de navigation'],closed:['显示导航面板','Show navigation panel','Afficher le volet de navigation']},
  right:{open:['隐藏编辑面板','Hide editing inspector','Masquer l’inspecteur'],closed:['显示编辑面板','Show editing inspector','Afficher l’inspecteur']},
 };
 const scrim=document.createElement('div');scrim.className='wes-sidebar-scrim';scrim.setAttribute('aria-hidden','true');work.append(scrim);
 let drawerOpener=null;
 const setPressed=(id,v)=>$(id).setAttribute('aria-pressed',String(v));
 function leftTab(key){leftKey=key;for(const [k,id] of Object.entries(leftMap)){setPressed(k,!assetMode&&k===key);$(id).classList.toggle('hidden',k!==key);}left.scrollTop=0;}
 function rightTab(key){rightKey=key;for(const [k,id] of Object.entries(rightMap)){setPressed(k,k===key);$(id).classList.toggle('hidden',k!==key);} $('rightScroll').scrollTop=0;}
 function activeDrawer(){
  if(!compact.matches||assetMode)return null;
  if(!work.classList.contains('left-collapsed'))return 'left';
  return work.classList.contains('right-collapsed')?null:'right';
 }
 function syncDrawer(){
  const drawer=activeDrawer();work.dataset.panelOverlay=drawer||'';editor.inert=!!drawer;
 }
 function setPanel(which,closed){
  work.classList.toggle(which+'-collapsed',closed);
  panels[which].inert=closed;
  const b=toggles[which];
  b.setAttribute('aria-expanded',String(!closed));
  b.setAttribute('aria-controls',panels[which].id);
  const labels=panelLabels[which][closed?'closed':'open'];
  b.dataset.wesLiteral='';b.title=labels[{zh:0,en:1,fr:2}[window.WESLocale?.language]??0];b.setAttribute('aria-label',b.title);
 }
 function togglePanel(which,closed,opener=toggles[which]){
  if(!closed&&compact.matches){setPanel(which==='left'?'right':'left',true);drawerOpener=opener;}
  setPanel(which,closed);syncDrawer();
 }
 function dismissDrawer(){
  const which=activeDrawer();if(!which)return false;
  const opener=drawerOpener?.getClientRects().length?drawerOpener:toggles[which];
  togglePanel(which,true);drawerOpener=null;
  opener.focus({preventScroll:true});return true;
 }
 scrim.addEventListener('click',dismissDrawer);
 document.addEventListener('pointerdown',event=>{
  const drawer=activeDrawer();
  if(!drawer||work.contains(event.target)||event.target.closest('dialog[open]'))return;
  togglePanel(drawer,true);drawerOpener=null;
 });
 function mode(assets){
  const drawer=activeDrawer();if(assets&&drawer){setPanel(drawer,true);drawerOpener=null;}
  assetMode=assets;work.classList.toggle('assets-mode',assets);$('visualAssets').classList.toggle('hidden',!assets);setPressed('navAssets',assets);for(const k of Object.keys(leftMap))setPressed(k,!assets&&k===leftKey);toggles.left.disabled=toggles.right.disabled=assets;syncDrawer();
 }
 for(const k of Object.keys(leftMap))$(k).onclick=()=>{const same=!assetMode&&leftKey===k;mode(false);if(same&&!work.classList.contains('left-collapsed')){togglePanel('left',true);return;}leftTab(k);togglePanel('left',false,$(k));};
 for(const k of Object.keys(rightMap))$(k).onclick=()=>{rightTab(k);};
 $('navAssets').onclick=()=>mode(!assetMode);$('toggleLeft').onclick=()=>togglePanel('left',!work.classList.contains('left-collapsed'));$('toggleRight').onclick=()=>togglePanel('right',!work.classList.contains('right-collapsed'));
 function viewSplit(v){split=v;source.classList.toggle('hidden',!v);preview.classList.remove('hidden');$('wholeText').classList.toggle('hidden',!v);$('rightText').classList.toggle('hidden',v);$('editorContent').classList.toggle('split',v);setPressed('visualtab',!v);setPressed('sourcetab',v);setPressed('editParagraph',!v);setPressed('editWhole',v);if(!v){if(!compact.matches)togglePanel('right',false);rightTab('tabBlock');}}
 window.WESFullTextView=function(v){if(!pendingGuard())return false;viewSplit(v);return true;};
 $('visualtab').onclick=()=>window.WESFullTextView(false);$('sourcetab').onclick=()=>{if(window.WESFullTextView(true)&&innerWidth<1100){togglePanel('left',true);togglePanel('right',true);}};
 // Only used after an explicit media checklist jump. Leave tablet drawers out of the way.
 window.WESRevealMediaLine=line=>{
  if(assetMode)mode(false);
  if(compact.matches)dismissDrawer();
  viewSplit(false);
  select(line);
  const target=$('preview').querySelector('[data-visual-line="'+line+'"]');
  if(!target||selected!==line)return;
  if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
 };
 // Make the selected paragraph visible on explicit navigation; do not jump on style changes.
 function selectedNode(){return preview.querySelector('#preview .selected');}
 function scrollSelected(){const n=selectedNode();if(!n)return;const a=preview.getBoundingClientRect(),b=n.getBoundingClientRect();if(b.top<a.top+12||b.bottom>a.bottom-12){preview.scrollTop+=b.top-a.top-28;}}
 $('blocks').addEventListener('click',e=>{if(!e.target.closest('button.block'))return;requestAnimationFrame(scrollSelected);if(innerWidth<900)togglePanel('left',true);});
 preview.addEventListener('click',e=>{if(!e.target.closest('#preview'))return;if(!compact.matches)togglePanel('right',false);if(!split&&rightKey!=='tabBlock')rightTab('tabBlock');const n=$('blocks').querySelector('[aria-pressed="true"]');if(n&&!work.classList.contains('left-collapsed')&&leftKey==='navOutline'){const b=n.getBoundingClientRect(),a=left.getBoundingClientRect();if(b.top<a.top||b.bottom>a.bottom)left.scrollTop+=b.top-a.top-30;}});
 // Keep scroll positions through existing synchronous re-render. This preserves serializer behavior.
 const originalUpdate=update;update=function(){
   const panes=[preview,left,$('rightScroll'),source],positions=panes.map(p=>[p.scrollTop,p.scrollLeft]);
   const previous=selectedNode(),rect=preview.getBoundingClientRect(),offset=previous?previous.getBoundingClientRect().top-rect.top:null;
   const priorLine=previous?.dataset.visualLine,activeNode=document.activeElement;
   const keyboardLine=activeNode?.closest?.('#preview [data-visual-line]')?.dataset.visualLine;
   const canAnchor=offset!==null&&offset>=-5&&offset<rect.height&&priorLine!==undefined&&Number(priorLine)===selected;
   const r=originalUpdate();
   // Restore only after image placement: the old observer ran after this restoration,
   // so the temporary text-only height could clamp scrollTop and move the viewport.
   window.WESRefreshImages?.();
   panes.forEach((p,i)=>{p.scrollTop=positions[i][0];p.scrollLeft=positions[i][1]});
   const next=selectedNode();if(canAnchor&&next){preview.scrollTop+=next.getBoundingClientRect().top-preview.getBoundingClientRect().top-offset;}
   if(keyboardLine!==undefined&&!preview.querySelector('.direct-mode')&&!$('preview').classList.contains('direct-mode')&&!activeNode.isConnected){
     const replacement=[...$('preview').querySelectorAll('[data-visual-line]')].find(n=>n.dataset.visualLine===keyboardLine);replacement?.focus({preventScroll:true});
   }
   $('applyText').disabled=!!locked||selected<0||$('paraText').value===(WES.bodyLines($('body').value)[selected]??'');return r;
 };

 // Useful status remains visible even with a different workspace or collapsed panel.
 const draftHeading=$('activeDraftName');draftHeading.dataset.wesLiteral='';
 function refreshHeader(){
  const name=$('title').value.trim()||active()?.name||'';
  if(draftHeading.textContent!==name)draftHeading.textContent=name;
  draftHeading.title=name;$('workspaceCount').textContent=$('body').value.length+' 字符 · '+$('width').value+'px · 本地工作区';$('storageState').title=$('storageState').textContent;$('status').title=$('status').textContent;$('lock').classList.toggle('toolbar-pending',!!locked);}
 const obs=new MutationObserver(refreshHeader);for(const id of ['storageState','status','lockState','draftList'])obs.observe($(id),{childList:true,subtree:true,characterData:true});
 $('body').addEventListener('input',refreshHeader);$('title').addEventListener('input',refreshHeader);$('width').addEventListener('change',refreshHeader);$('paraText').addEventListener('input',()=>{$('applyText').disabled=!!locked||selected<0||$('paraText').value===(WES.bodyLines($('body').value)[selected]??'');});
 // Native tooltip on hover; all compact controls have names. Keep dangerous actions textual.
 document.querySelectorAll('button').forEach(b=>{
  if(!b.title&&!b.closest('[data-wes-literal]')&&b.textContent.trim())b.title=b.textContent.trim();
 });
 const more=$('moreMenu');more.addEventListener('click',e=>{if(e.target.closest('button'))more.open=false;});document.addEventListener('click',e=>{if(!more.contains(e.target))more.open=false;});
 // Existing text handlers own their history; dropdowns/non-text controls use document history.
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){more.open=false;return;}if(e.defaultPrevented||e.isComposing||e.keyCode===229||window.WESE1b?.isComposing()||!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase(),t=e.target,editing=t.isContentEditable||t.closest?.('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=color]):not([type=range])');let id;if(k==='s')id='saveDraft';else if(k==='o')id='importDraft';else if((k==='z'||k==='y'&&!e.metaKey&&!e.shiftKey)&&!editing&&!document.querySelector('dialog[open],.wes-color-popover')&&!work.classList.contains('assets-mode'))id=k==='y'||e.shiftKey?'redo':'undo';else if(k==='b'&&t===$('paraText'))id='boldMark';if(id){e.preventDefault();$(id).click();}});
 function closeCompactPanels(){if(compact.matches){setPanel('left',true);setPanel('right',true);drawerOpener=null;}syncDrawer();}
 compact.addEventListener('change',closeCompactPanels);
 $('uiLanguage').addEventListener('change',()=>{
  setPanel('left',work.classList.contains('left-collapsed'));
  setPanel('right',work.classList.contains('right-collapsed'));
 });
 document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||event.key!=='Escape'||!compact.matches||
     assetMode||document.querySelector('dialog[open],.wes-color-popover'))return;
  if(dismissDrawer())event.preventDefault();
 });
 leftTab(leftKey);rightTab(rightKey);setPanel('left',false);mode(false);viewSplit(false);closeCompactPanels();refreshHeader();
})();
