/* Read-only reminders. Slot descriptions are user content, never HTML or export markers. */
(()=>{
 'use strict';
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el};
 function mount(id,anchor){
  const box=node('details');box.id=id;box.className='wes-media-review';box.hidden=true;box.dataset.wesLiteral='';
  const summary=node('summary');summary.className='wes-shared-disclosure';
  const label=node('span');summary.append(WESIcons.create('chevronRight',16),label);
  const items=node('ol'),hint=node('p');box.append(summary,items,hint);anchor.after(box);
  return {box,label,items,hint};
 }
 const panels={qa:mount('qaMediaReview',$('qaIssues')),delivery:mount('deliveryMediaReview',$('wesDeliveryRepair')),assets:mount('assetTemplateMediaReview',$('assetPlacementCard'))};
 let assetSignature='',assetDraft=null,queued=false;
 const assetPanel=panels.assets;
 assetPanel.box.addEventListener('toggle',()=>{if(assetPanel.box.open)window.WESRefreshTemplateMedia?.()});
 window.WESRefreshTemplateMedia=()=>{
  if(queued)return;queued=true;requestAnimationFrame(()=>{
   queued=false;const draft=active(),ready=WESVisualAssets.available();
   if(!draft?.mediaPlan?.length){assetPanel.box.hidden=true;assetPanel.box.open=false;assetSignature='';assetDraft=draft?.id;return;}
   const s=snapshot(),assets=WESPreviewAssets();
   const key=JSON.stringify([draft?.id,draft?.mediaPlan,WESLocale.language,ready,$('assetList').value,s.blockIds,s.body,assets.map(a=>[a.id,a.anchor]),s.galleries]);
   if(key===assetSignature)return;assetSignature=key;
   if(assetDraft!==draft?.id){assetPanel.box.open=false;assetDraft=draft?.id;}
   render('assets',false);
  });
 };
 $('assetList').addEventListener('change',window.WESRefreshTemplateMedia);
 new MutationObserver(window.WESRefreshTemplateMedia).observe($('assetList'),{childList:true});
 $('uiLanguage').addEventListener('change',window.WESRefreshTemplateMedia);
 window.WESRefreshTemplateMedia();
 // Resolve by stable paragraph ID again at click time. Never discard an edit to navigate.
 function jump(box,hint,slot,draftId){
  const dialog=box.closest('dialog');
  const state=snapshot(),line=slot.blockId===null?WESVisual.slots(state.body)[0]:state.blockIds.indexOf(slot.blockId);
  if(active()?.id!==draftId||!state.body.split('\n')[line]){
   hint.textContent=tr('原位置已变化，请重新打开清单。','The position changed. Reopen this list.','La position a changé. Rouvrez la liste.');
   return;
  }
  if(hasUnappliedParagraph()||window.WESE1b?.isComposing()||imageHistoryBusy||window.WESMulti?.active()||
     $('preview').classList.contains('direct-mode')||$('visualPaint').getAttribute('aria-pressed')==='true'){
   hint.textContent=tr('请先处理当前编辑或结束多选，再定位。','Finish the current edit or selection before navigating.','Terminez la modification ou la sélection en cours avant de continuer.');
   return;
  }
  if(!dialog){window.WESRevealMediaLine(line);return;}
  dialog.addEventListener('close',()=>{
   if(active()?.id!==draftId||document.querySelector('dialog[open]')||hasUnappliedParagraph())return;
   const now=snapshot();
   if(now.body===state.body&&now.blockIds[line]===state.blockIds[line])window.WESRevealMediaLine(line);
  },{once:true});
  dialog.close();
 }
 function render(where,reset=true){
  const {box,label,items,hint}=panels[where],slots=active()?.mediaPlan,draftId=active()?.id;
  hint.setAttribute('role','status');
  if(reset)box.open=false;box.hidden=!slots?.length;items.replaceChildren();hint.textContent='';
  if(box.hidden)return;
  const ready=WESVisualAssets.available(),state=snapshot(),assets=WESPreviewAssets(),rows=WESDeliveryPlan.review(state,slots,assets),assetId=$('assetList').value;
  const gaps=rows.filter(m=>m.required&&['empty','detached'].includes(m.status)).length;
  const manual=rows.filter(m=>m.required&&m.status==='manual').length;
  const optional=rows.filter(m=>!m.required&&m.status==='empty').length;
  const detached=rows.filter(m=>!m.required&&m.status==='detached').length;
  const heading=tr('计划媒体位置','Planned media','Médias prévus');
  box.dataset.warn=String(ready&&gaps>0);
  const status=!ready?tr('素材库未就绪','Library not ready','Médiathèque indisponible'):
   gaps?tr('有 '+gaps+' 处必需位置待核对','Required placements to check: '+gaps,'Emplacements requis à vérifier : '+gaps):
   manual?tr('需人工核对 '+manual,'Manual checks: '+manual,'À vérifier manuellement : '+manual):
   detached?tr('选填位置已变化 '+detached,'Optional positions changed: '+detached,'Emplacements facultatifs modifiés : '+detached):optional?tr('选填待放置 '+optional,'Optional placements: '+optional,'Emplacements facultatifs : '+optional):tr('查看清单','Review list','Voir la liste');
  label.textContent=heading+' · '+status;
  const types={image:tr('图片','Image','Image'),gif:'GIF',qr:tr('二维码','QR code','Code QR'),video:tr('视频','Video','Vidéo')};
  for(const [index,m] of rows.entries()){
   const li=node('li');li.dataset.status=ready?m.status:'pending';
   const position=m.gap===undefined?tr('原段落已变动','Original block unavailable','Bloc d’origine introuvable'):
    m.gap===0?tr('正文前','Before text','Avant le texte'):
     tr('第 '+m.gap+' 段后','After block '+m.gap,'Après le bloc '+m.gap);
   const desc=!ready?tr('待检查','Pending','En attente'):
    m.status==='detached'?tr('请重新核对位置','Check position','Vérifier la position'):
    m.status==='candidate'?tr('此处有图，请核对','Image present, verify content','Image présente, à vérifier'):
    m.status==='manual'?tr('在微信中核对','Check in WeChat','À vérifier dans WeChat'):
    m.required?tr('未找到图片','No image here','Image manquante'):tr('可留空','May be omitted','Facultatif');
   li.append(node('strong',m.label),node('span',[position,types[m.type],m.required?tr('必需','Required','Requis'):tr('选填','Optional','Facultatif'),desc].join(' · ')));
   if(m.gap!==undefined){
    const button=node('button',tr('定位','Locate','Localiser'));
    button.type='button';button.className='wes-media-locate';
    button.setAttribute('aria-label',[button.textContent,m.label,position].join(' · '));
    button.onclick=()=>jump(box,hint,m,draftId);
    li.append(button);
   }
   if(where==='assets'&&m.type==='image'&&m.status==='empty'){
    const place=node('button',tr('放置选中图片','Place selected image','Placer l’image sélectionnée'));
    place.type='button';place.className='wes-media-place';place.dataset.slot=String(index);
    place.disabled=!ready||!WESDeliveryPlan.slotTarget(state,slots,assets,index,assetId);
    const expected=structuredClone(slots[index]);
    place.onclick=()=>{try{
     if(!window.WESPlaceTemplateImage(draftId,index,expected,assetId))throw Error(tr('稿件、图片或位置已变化，请重新选择。','Draft, image or position changed. Select again.','Le brouillon, l’image ou la position a changé. Sélectionnez à nouveau.'));
     window.WESRefreshTemplateMedia();
    }catch(error){hint.textContent=error.message;}};
    li.append(place);
   }
   items.append(li);
  }
  hint.textContent=where==='assets'?tr('选择尚未定位的图片后放置；已有图片和图集不自动移动。位置正确仍需核对图片内容。','Select an unplaced image to place it; existing images and galleries never move automatically. Verify the content.','Sélectionnez une image non placée. Les images et galeries existantes ne sont pas déplacées automatiquement. Vérifiez le contenu.'):
   tr('只核对位置，不判断图片内容。缺图时返回编辑器插入，交付后在微信预览中确认。','Only placement is detected. Insert missing images in the editor and verify the WeChat preview.','Seul le placement est détecté. Ajoutez les images dans l’éditeur puis vérifiez l’aperçu WeChat.');
 }
 window.WESOpenPlannedMedia=()=>{const id=active()?.id;window.WESRefreshTemplateMedia?.();requestAnimationFrame(()=>{if(active()?.id!==id||assetPanel.box.hidden)return;assetPanel.box.open=true;assetPanel.box.scrollIntoView({block:'nearest'});assetPanel.box.querySelector('summary').focus({preventScroll:true});});};
 window.WESMediaReview=where=>render(where);
})();
