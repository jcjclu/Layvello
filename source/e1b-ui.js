/* E1b-1: isolated integrated preview, stable IDs with the existing UI/serializer adapter. */
(()=>{
 const B=$('body'),P=$('paraText'),E=WESE1,V=WESVisual;
 const fresh=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16)).join('-');
 const message=(zh,en,fr)=>{const l=window.WESLocale?.language;$('status').textContent=l==='fr'?fr:l==='en'?en:zh;};
 const fail=s=>{throw Error(s)};
 const offsets=lines=>{let n=0;return lines.map(t=>{const p=n;n+=t.length+1;return p})};
 let before=null, composing=false, compositionBefore=null;
 const S=WESSelection;
 function change(old,next,hint,strict=false){return S.change(old,next,hint,strict);}
 function model(s){if(!WESVisualAssets.available())fail('Image library not ready / 素材库未就绪');return E.fromLegacy(s,WESVisualAssets.read(),fresh);}
 function transform(s,next,hint){
   if(s.locked)fail('Source Lock / 原文已锁定');if(/\r/.test(next))fail('Unsupported newline');
   const d=model(s),c=change(s.body,next,hint,d.blocks.some(b=>b.marks?.length||Object.keys(b.inline||{}).length||b.style||b.role&&b.role!=='body'||d.anchors.some(x=>x.blockId===b.id))),a=d.blocks.map(b=>b.text),z=next.split('\n'),ao=offsets(a),zo=offsets(z),delta=next.length-s.body.length;
   if(next===s.body)return d;
   if(next===''&&c.exact&&c.start===0&&c.end===s.body.length)
     return E.command(d,{type:'clear-body'},fresh);
   const at=(pos)=>{let i=ao.length-1;while(i>0&&ao[i]>pos)i--;return i;};
   const i=at(c.start),j=at(c.end);
   if(i===j&&!c.text.includes('\n')){const b=d.blocks[i],n=E.command(d,{type:'replace',id:b.id,start:c.start-ao[i],end:c.end-ao[i],text:c.text},fresh);const updated=n.blocks[i];if(updated.marks?.some(([a,z])=>!S.boundary(updated.text,a)||!S.boundary(updated.text,z)))fail('Formatting would split a grapheme');return n;}
   // Exact newline inside a paragraph: preserve the original ID and split marks/style.
   if(c.start===c.end&&c.text==='\n'&&c.start>ao[i]&&c.start<ao[i]+a[i].length)return E.command(d,{type:'split',id:d.blocks[i].id,at:c.start-ao[i]},fresh);
   if(c.text===''&&c.end===c.start+1&&s.body[c.start]==='\n'&&i+1===j&&a[i]&&a[j])return E.command(d,{type:'merge',id:d.blocks[i].id},fresh);
   // Preserve intact lines using their physical positions, not text matching.
   const byStart=new Map(zo.map((p,k)=>[p,k])),mapped=new Map(),used=new Set();
   for(let k=0;k<a.length;k++){
     const p=ao[k],end=p+a[k].length;
     let dest=null;if(end<=c.start)dest=p;else if(p>=c.end)dest=p+delta;
     if(dest!==null){const n=byStart.get(dest);if(n!==undefined&&z[n]===a[k]&&!used.has(n)){mapped.set(k,n);used.add(n);}}
   }
   // Ambiguous changes across styled/anchored blocks are not guessed.
   const protectedBlock=b=>b.style!==undefined||b.marks?.length||Object.keys(b.inline||{}).length||b.role&&b.role!=='body'||d.anchors.some(x=>x.blockId===b.id);
   for(let k=0;k<a.length;k++)if(!mapped.has(k)&&protectedBlock(d.blocks[k]))fail('Complex edit intersects formatting or image placement; use selected paragraph or detach image first. / 跨段修改涉及样式或图片，请分段处理。');
   // For non-exact whole replacements with repeated lines, do not silently remap protected content.
   if(!c.exact&&a.length!==z.length&&d.blocks.some(b=>protectedBlock(b)&&a.filter(x=>x===b.text).length>1))fail('Ambiguous repeated paragraphs; use a precise selection. / 重复段落位置不明确。');
   const blocks=z.map(text=>({id:fresh(),text}));for(const [k,n] of mapped)blocks[n]=d.blocks[k];
   const selection=blocks.find(b=>b.id===d.selectedId)||blocks[Math.min(i,blocks.length-1)];return E.validate({...d,blocks,selectedId:selection.id});
 }
 function commit(old,nextDoc){
   const projected=E.project(nextDoc),ids=nextDoc.blocks.map(b=>b.id),after={...projected,blockIds:ids};WESDrafts.state(after);WES.render(after.body,after.template,after.roles,after.marks,after.style,after.inlineMarks||{});
   const records=WESVisualAssets.read(),beforePatch=[],afterPatch=[];
   for(const r of records){const a=nextDoc.anchors.find(x=>x.assetId===r.id);
     if(a?.reason==='detached'&&r.anchor){beforePatch.push(r);afterPatch.push({id:r.id,anchor:null,placement:''});continue;}
     if(!a?.blockId)continue;const line=ids.indexOf(a.blockId);const anchor=V.position(after.body,line,a.side,a.order);const newRec={id:r.id,anchor,placement:`草稿：${active()?.name||''}（${active()?.id||''}）\n在第 ${line+1} 行${a.side==='before'?'前':'后'}插入：${anchor.text.slice(0,160)}`};
     if(JSON.stringify(r.anchor)!==JSON.stringify(anchor)){beforePatch.push(r);afterPatch.push(newRec);}}
   // Stale legacy placement is retained, but never silently reattached when text changes.
   for(const r of records){if(r.anchor&&!V.anchorValid(r.anchor,old.body)&&V.anchorValid(r.anchor,after.body)){beforePatch.push(r);afterPatch.push({...r,anchor:{...r.anchor,e1Unresolved:true},placement:r.placement+' · E1 placement needs review'});}}
   if(afterPatch.length)WESVisualAssets.apply(afterPatch);
   if(afterPatch.length)old.visualUndo={before:beforePatch,after:afterPatch};
   stableIds=ids;B.value=after.body;roles=after.roles;marks=after.marks;inlineMarks=after.inlineMarks||{};styleConfig=after.style||null;selected=after.selected;window.WESAnchorSync?.();history.push(old);if(history.length>100)history.shift();future=[];last=snapshot();update();buttons();queueDraftSave();WESQAReset?.();
 }
 function applyWhole(hint){const next=B.value,old=clone(last),caret=B.selectionStart;if(next===old.body)return;try{const doc=transform(old,next,hint),oldLines=old.body.split('\n'),oldIndex=new Map((old.blockIds||[]).map((id,i)=>[id,i]));for(const b of doc.blocks){const index=oldIndex.get(b.id)??-1;if(index>=0&&oldLines[index]===b.text&&JSON.stringify(old.marks[index]||[])===JSON.stringify(b.marks||[]))continue;if(b.marks?.some(([a,z])=>!S.boundary(b.text,a)||!S.boundary(b.text,z)))fail('Formatting would split a grapheme');}if(E.project(doc).body!==next)fail('Text round trip mismatch');commit(old,doc);B.setSelectionRange(Math.min(caret,next.length),Math.min(caret,next.length));}catch(e){B.value=old.body;B.setSelectionRange(Math.min(caret,old.body.length),Math.min(caret,old.body.length));message('操作未应用：'+e.message,'Edit not applied: '+e.message,'Modification non appliquée : '+e.message);}}
 const getHint=e=>({value:B.value,start:B.selectionStart,end:B.selectionEnd,type:e.inputType});
 B.addEventListener('beforeinput',e=>{if(composing||e.isComposing)return;if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){if(e.cancelable){e.preventDefault();$(e.inputType==='historyUndo'?'undo':'redo').click();return;}}before=getHint(e);});
 B.addEventListener('compositionstart',()=>{composing=true;compositionBefore={value:B.value,start:B.selectionStart,end:B.selectionEnd,type:'insertCompositionText'};});
 B.addEventListener('compositionend',()=>{composing=false;applyWhole(compositionBefore);compositionBefore=null;before=null;});
 B.oninput=e=>{if(composing||e.isComposing)return;const hint=before;before=null;applyWhole(hint);};
 // Paragraph editor keeps a staged, per-input journal until explicit Apply.
 let stage=null, pBefore=null, pComposing=false, pComposition=null;
 const msg=()=>message('无法安全应用该选区，请重新选择完整字符后重试。','Cannot apply this selection safely. Select complete characters and retry.','Sélection non applicable. Sélectionnez des caractères complets puis réessayez.');
 const hint=(el,e)=>({value:el.value,start:el.selectionStart,end:el.selectionEnd,type:e?.inputType});
 function base(){return {key:(active()?.id||'')+':'+stableIds[selected],text:WES.bodyLines(B.value)[selected]??'',marks:clone(marks[selected]||[]),inline:clone(inlineMarks[selected]||{})};}
 function ensure(){const b=base();if(!stage||stage.key!==b.key||stage.base!==b.text||JSON.stringify(stage.original)!==JSON.stringify(b.marks)||JSON.stringify(stage.originalInline)!==JSON.stringify(b.inline)){stage={key:b.key,base:b.text,original:b.marks,originalInline:b.inline,value:b.text,marks:b.marks,inline:b.inline,undo:[],redo:[]};}return stage;}
 function state(){const q=ensure();return {value:q.value,marks:clone(q.marks),inline:clone(q.inline)};}
 function reflect(){const q=ensure();P.value=q.value;$('applyText').disabled=!!locked||P.value===q.base;window.WESBoldState?.();}
 function stageInput(h){const q=ensure(),next=P.value;if(next===q.value)return true;try{if(locked||/[\r\n]/.test(next))fail('Read-only or multiline');const r=S.rebase(q.value,next,q.marks,h),ri=WESRich.rebase(q.value,next,q.inline,h);q.undo.push(state());if(q.undo.length>100)q.undo.shift();q.redo=[];q.value=next;q.marks=next===q.base?clone(q.original):r;q.inline=next===q.base?clone(q.originalInline):ri;return true;}catch(e){reflect();msg();return false;}}
 function stagedHistory(redo){const q=ensure(),from=redo?q.redo:q.undo,to=redo?q.undo:q.redo;if(!from.length)return false;to.push(state());const n=from.pop();q.value=n.value;q.marks=n.marks;q.inline=n.inline;reflect();P.setSelectionRange(P.value.length,P.value.length);return true;}
 P.addEventListener('beforeinput',e=>{if(pComposing||e.isComposing)return;ensure();if(['historyUndo','historyRedo'].includes(e.inputType)&&e.cancelable){e.preventDefault();const redo=e.inputType==='historyRedo';if(!stagedHistory(redo))$(redo?'redo':'undo').click();return;}pBefore=hint(P,e);});
 P.addEventListener('input',e=>{if(pComposing||e.isComposing)return;const h=pBefore;pBefore=null;stageInput(h);});
 P.addEventListener('compositionstart',()=>{ensure();pComposing=true;pComposition=hint(P,{inputType:'insertCompositionText'});});
 P.addEventListener('compositionend',()=>{pComposing=false;stageInput(pComposition);pComposition=null;pBefore=null;});
 P.addEventListener('keydown',e=>{if(pComposing||e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();if(k==='z'||k==='y'){e.preventDefault();e.stopPropagation();const redo=k==='y'||e.shiftKey;if(!stagedHistory(redo))$(redo?'redo':'undo').click();}});
 function applyParagraph(boldRange,format){if(pComposing||composing||selected<0)return false;const q=ensure();if(P.value!==q.value&&!stageInput(null))return false;const text=q.value;if(!text||/[\r\n]/.test(text)){msg();return false;}const old=snapshot();try{if(locked&&text!==q.base)fail('Locked');let r=q.marks,ri=q.inline;if(boldRange)r=S.toggle(text,r,...boldRange);if(format){const {a,z,key,value}=format;if(key==='reset'){if(!S.boundary(text,a)||!S.boundary(text,z)||a>=z)fail('Select text');r=WESRich.format(text,WESRich.fromLegacy(text,WESUX.normalize(r,text.length)),a,z,'bold',null).bold?.map(([x,y])=>[x,y])||[];for(const k of Object.keys(ri))ri=WESRich.format(text,ri,a,z,k,null);}else{const v=value==='toggle'?(ri[key]||[]).some(([x,y])=>x<=a&&y>=z)?null:true:value;ri=WESRich.format(text,ri,a,z,key,v);}}if(text===q.base&&JSON.stringify(r)===JSON.stringify(q.original)&&JSON.stringify(ri)===JSON.stringify(q.originalInline))return true;const d=model(old),id=stableIds[selected];let n=text===q.base?clone(d):E.command(d,{type:'replace',id,start:0,end:q.base.length,text},fresh);const b=n.blocks.find(x=>x.id===id);if(r.length)b.marks=r;else delete b.marks;if(Object.keys(ri).length)b.inline=ri;else delete b.inline;E.validate(n);commit(old,n);stage=null;return true;}catch(e){msg();return false;}}
 $('applyText').onclick=()=>applyParagraph();
 $('boldMark').onclick=()=>{const a=P.selectionStart,b=P.selectionEnd;if(!applyParagraph([a,b]))return;P.focus();P.setSelectionRange(a,b);window.WESBoldState?.();};
 // Re-rendered or discarded textarea contents invalidate staged history.
 const oldUpdate=update;update=function(){const previous=stage,pendingValue=P.value,a=P.selectionStart,b=P.selectionEnd;const r=oldUpdate();const now=base();if(previous&&previous.key===now.key&&previous.base===now.text&&JSON.stringify(previous.original)===JSON.stringify(now.marks)&&JSON.stringify(previous.originalInline)===JSON.stringify(now.inline)&&(pendingValue===previous.value||pComposing)&&pendingValue!==now.text){stage=previous;P.value=pendingValue;P.setSelectionRange(a,b);$('applyText').disabled=!!locked;window.WESBoldState?.();}else{stage=null;pBefore=null;}return r;};
 // Guard metadata against synthetic edits and hold IME text out of durable snapshots.
 let metadataComposing=false;
 for(const id of ['title','digest']){const el=$(id);const protectedField=()=>!!locked&&(id==='title'||Object.hasOwn(locked,'digest'));el.addEventListener('beforeinput',e=>{if(protectedField()&&e.cancelable)e.preventDefault();});el.addEventListener('compositionstart',()=>{metadataComposing=true;});el.addEventListener('compositionend',()=>{metadataComposing=false;el.dispatchEvent(new Event('input'));});const prior=el.oninput;el.oninput=e=>{if(protectedField()){el.value=locked[id];return;}if(metadataComposing||e.isComposing)return;if(!S.well(el.value)){el.value=last[id];msg();return;}prior?.call(el,e);};}
 // Guard commands while an IME composition is active, without intercepting IME's own keystrokes.
 document.addEventListener('click',e=>{if((composing||pComposing||metadataComposing)&&e.target.closest('button,select,a')&&!e.target.closest('#openCanvasStudio,#canvasStudio')){e.preventDefault();e.stopImmediatePropagation();message('请先完成输入法组字。','Finish composing text first.','Terminez d’abord la composition du texte.');}},true);
 document.addEventListener('keydown',e=>{if((composing||pComposing||metadataComposing)&&(e.ctrlKey||e.metaKey))e.stopPropagation();},true);
 // Whole-text input is committed at the transaction boundary; native textarea undo must not bypass it.
 B.addEventListener('keydown',e=>{if(composing||e.isComposing||!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();if(k==='z'||k==='y'){e.preventDefault();$(k==='y'||e.shiftKey?'redo':'undo').click();}});

 // Direct editor shares the existing model, validation, anchor projection and history boundary.
 function direct(id,expected,edit,format){try{
   if(composing||pComposing||metadataComposing||!pendingGuard())return false;
   const old=snapshot(),d=model(old),b=d.blocks.find(x=>x.id===id);if(!b||b.text!==expected)fail('Stale paragraph');
   let n=clone(d);if(edit){if(locked)fail('Source Lock');n=E.command(d,{type:'replace',id,start:edit.start,end:edit.end,text:edit.text},fresh);}
   const target=n.blocks.find(x=>x.id===id);if(!target.text)fail('Empty paragraph');
   if(format){const {a,z,key,value='toggle'}=format,text=target.text;if(!S.boundary(text,a)||!S.boundary(text,z)||a>=z)fail('Select complete characters');if(key==='bold')target.marks=S.toggle(text,target.marks||[],a,z);else if(key==='reset'){target.marks=WESRich.format(text,WESRich.fromLegacy(text,WESUX.normalize(target.marks||[],text.length)),a,z,'bold',null).bold?.map(([x,y])=>[x,y])||[];let ri=target.inline||{};for(const k of Object.keys(ri))ri=WESRich.format(text,ri,a,z,k,null);target.inline=ri;}else{const ri=target.inline||{},v=value==='toggle'?((ri[key]||[]).some(([x,y])=>x<=a&&y>=z)?null:true):value;target.inline=WESRich.format(text,ri,a,z,key,v);}}
   n.selectedId=id;E.validate(n);commit(old,n);stage=null;return true;
 }catch(e){message('操作未应用：'+e.message,'Edit not applied: '+e.message,'Modification non appliquée : '+e.message);return false;}}
 function scoped(scope,key,value,overwrite){try{
   if(window.WESE1b.isComposing())return false;
   // Bulk formatting never implicitly discards or commits a staged text edit.
   if(P.value!==WES.bodyLines(B.value)[selected]){message('请先应用或取消段落文字修改。','Apply or discard the pending paragraph edit first.','Appliquez ou annulez d’abord la modification du paragraphe.');return false;}
   const old=snapshot(),d=model(old),id=stableIds[selected],ids=(window.WESMulti?.indices()||[]).map(i=>stableIds[i]),bs=WESFormattingScope.targets(d,scope,id,ids),v=WESFormattingScope.resolve(d,scope,id,key,value,overwrite,ids);
   const next=WESFormattingScope.apply(d,{scope,id,key,value,overwrite,ids});
   if(JSON.stringify(d)===JSON.stringify(next)){message('没有需要变更的显式格式。','No explicit formatting to change.','Aucun format explicite à modifier.');return true;}
   if((overwrite||v===null)&&!confirm(({zh:`将修改 ${bs.length} 个段落中的已有显式格式。继续？`,en:`Change existing explicit formatting in ${bs.length} paragraphs?`,fr:`Modifier la mise en forme explicite de ${bs.length} paragraphes ?`})[WESLocale.language]))return false;
   commit(old,next);stage=null;message(`已应用至 ${bs.length} 个段落。`,`Applied to ${bs.length} paragraphs.`,`Appliqué à ${bs.length} paragraphes.`);return true;
 }catch(e){message('操作未应用：'+e.message,'Edit not applied: '+e.message,'Modification non appliquée : '+e.message);return false;}}
 window.WESE1b={direct,scoped,transform,applyInline:(key,value)=>{const a=P.selectionStart,z=P.selectionEnd;const ok=applyParagraph(null,{a,z,key,value});if(ok){P.focus();P.setSelectionRange(a,z);window.WESInlineRefresh?.();}return ok;},discardParagraph:()=>{stage=null;pBefore=null;},isComposing:()=>composing||pComposing||metadataComposing};
})();
