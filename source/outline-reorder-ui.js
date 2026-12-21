/* stable-ID outline drag, recomputed on every render; content moves through existing transaction. */
(()=>{
 const outline=$('blocks'),preview=$('preview'),tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);let dragging=null;
 const allowed=()=>!locked&&!window.WESMulti?.active()&&!window.WESE1b?.isComposing()&&!preview.classList.contains('direct-mode')&&$('visualPaint').getAttribute('aria-pressed')!=='true'&&WESVisualAssets.available();
 const buttons=()=>[...outline.querySelectorAll('button.block')];
 const clear=()=>{dragging=null;for(const b of buttons())b.classList.remove('outline-dragging','outline-drop-before','outline-drop-after');};
 const row=e=>{const b=e.target.closest?.('button.block');return b&&outline.contains(b)?b:null;};
 const valid=()=>dragging&&allowed()&&dragging.draft===active()?.id&&dragging.body===$('body').value&&dragging.ids===JSON.stringify(stableIds);
 const hint=$('leftOutline').querySelector('.hint');
 function refresh(){clear();const can=allowed(),slots=WESVisual.slots($('body').value);buttons().forEach((b,j)=>{b.dataset.outlineId=stableIds[slots[j]]||'';b.draggable=can&&!!b.dataset.outlineId;});if(hint)hint.textContent=locked?tr('原文锁定 · 可选择段落，不可排序','Source locked · Select paragraphs; reordering disabled','Source verrouillée · Sélection possible, réorganisation désactivée'):can?tr('拖动排序 · Shift 范围 · Ctrl / ⌘ 多选','Drag to reorder · Shift range · Ctrl / ⌘ multi-select','Glisser pour réorganiser · Maj : plage · Ctrl / ⌘ : multisélection'):tr('点击选择 · 退出直接编辑、格式刷或多选后可排序','Select a paragraph · Exit direct edit, format painter or multi-select to reorder','Sélectionner · Quitter l’édition directe, le pinceau ou la multisélection pour réorganiser');}
 outline.addEventListener('dragstart',e=>{const b=row(e);if(!b||!b.draggable||!allowed()||!e.dataTransfer){e.preventDefault();clear();return;}dragging={id:b.dataset.outlineId,draft:active()?.id,body:$('body').value,ids:JSON.stringify(stableIds)};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','WES outline');b.classList.add('outline-dragging');});
 outline.addEventListener('dragover',e=>{const b=row(e);if(!valid()||!b||b.dataset.outlineId===dragging.id)return;e.preventDefault();e.dataTransfer.dropEffect='move';for(const n of buttons())n.classList.remove('outline-drop-before','outline-drop-after');const r=b.getBoundingClientRect();b.classList.add(e.clientY>r.top+r.height/2?'outline-drop-after':'outline-drop-before');});
 outline.addEventListener('dragleave',e=>{if(!outline.contains(e.relatedTarget))for(const b of buttons())b.classList.remove('outline-drop-before','outline-drop-after');});
 outline.addEventListener('drop',e=>{if(!dragging)return;e.preventDefault();const b=row(e),d=dragging,ok=valid();const r=b?.getBoundingClientRect();clear();if(ok&&b&&b.dataset.outlineId!==d.id)window.WESOutlineMove(d.id,b.dataset.outlineId,e.clientY>r.top+r.height/2);});
 document.addEventListener('dragend',clear);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dragging)clear();});
 const previous=update;update=function(){const r=previous();refresh();return r;};const oldImages=WESRefreshImages;window.WESRefreshImages=function(){oldImages();refresh();};$('uiLanguage').addEventListener('change',refresh);$('visualPaint').addEventListener('click',refresh);refresh();
})();
