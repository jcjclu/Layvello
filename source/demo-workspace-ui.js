/* presentation and manual image handoff; no content/storage schema changes. */
(()=>{
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const el=id=>document.getElementById(id),make=(tag,cls)=>{const x=document.createElement(tag);if(cls)x.className=cls;return x};
 const literal=x=>{x.dataset.wesLiteral='';return x};
 const localized=(x,fn)=>{literal(x);labels.push(()=>{const t=fn();if(x.textContent!==t)x.textContent=t});return x};const labels=[];
 const svg=(d,size=18)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');for(const [k,v] of Object.entries({width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))s.setAttribute(k,v);const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',d);s.append(p);return s};
 const imageIcon='M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8h.01';
 // Version next to the product name, details on hover/focus, not in version history.
 const title=document.querySelector('.brandrow h1'),badge=document.querySelector('.brandrow .version');title.after(badge);badge.tabIndex=0;badge.classList.add('release-badge');badge.dataset.wesLiteral='';
 function versionLabels(){const version=document.title.split(' · ').at(-1);const s=tr(`版本 ${version}`,`Version ${version}`,`Version ${version}`);badge.title=s;badge.setAttribute('aria-label',s);title.title=s;}
 const list=el('versionList'),panel=el('leftVersions');
 const heading=panel.querySelector('.version-label');
 heading.id='wesVersionHistoryHeading';
 panel.classList.add('history-refined');
 const empty=localized(make('p','history-empty'),()=>tr('还没有历史版本。创建一个版本，保留当前文章快照。','No versions yet. Create a snapshot of the current article.','Aucune version. Créez un instantané de l’article.'));
 // The draft controller still owns the version IDs and the selected version.
 // Native select popups can outgrow their CSS width, so present the choices inside the panel.
 const choicesList=literal(make('div','wes-version-choices'));
 choicesList.id='wesVersionChoices';
 choicesList.setAttribute('role','radiogroup');
 choicesList.setAttribute('aria-labelledby',heading.id);
 list.before(empty,choicesList);
 list.hidden=true;
 let versionChoiceSignature='';
 function syncVersionSelection(){
  for(const radio of choicesList.querySelectorAll('input'))radio.checked=radio.value===list.value;
 }
 function historyState(){
  const versions=active()?.versions||[];
  const no=versions.length===0;
  panel.classList.toggle('history-is-empty',no);
  empty.hidden=!no;choicesList.hidden=no;el('restoreVersion').hidden=no;
  const signature=JSON.stringify([WESLocale.language,versions.map(({id,label,created})=>[id,label,created])]);
  if(signature===versionChoiceSignature){syncVersionSelection();return;}
  versionChoiceSignature=signature;
  const focused=choicesList.contains(document.activeElement)?document.activeElement.value:null;
  const scrollTop=choicesList.scrollTop;
  const rows=versions.map(version=>{
   const row=make('label','wes-version-choice'),radio=make('input'),name=make('span','wes-version-name'),time=make('time');
   radio.type='radio';radio.name='wes-version-choice';radio.value=version.id;radio.checked=version.id===list.value;
   name.textContent=version.label;time.dateTime=version.created;
   time.textContent=new Date(version.created).toLocaleString(document.documentElement.lang);
   row.append(radio,name,time);
   return row;
  });
  choicesList.replaceChildren(...rows);
  if(focused)rows.find(row=>row.firstElementChild.value===focused)?.firstElementChild.focus({preventScroll:true});
  choicesList.scrollTop=scrollTop;
 }
 choicesList.addEventListener('change',event=>{
  list.value=event.target.value;
  list.dispatchEvent(new Event('change'));
 });
 list.addEventListener('change',syncVersionSelection);
 el('uiLanguage').addEventListener('change',historyState);
 new MutationObserver(historyState).observe(list,{childList:true});
 historyState();
 // Image picker: a gallery, accessible file names, explicit footer and close.
 const picker=el('visualInsertDialog'),ph=picker.querySelector('h2'),choices=picker.querySelector('.visual-image-choices'),oldClose=el('visualInsertCancel'),head=make('div','media-dialog-head'),foot=make('div','media-dialog-foot');
 const x=literal(make('button','media-close wes-image-dialog-close'));x.id='visualInsertClose';x.type='button';x.append(svg('M6 6l12 12M18 6L6 18'));x.onclick=()=>{if(!x.disabled)picker.close()};head.append(ph,x);picker.prepend(head);foot.append(el('visualInsertStatus'),oldClose,el('visualInsertConfirm'));picker.append(foot);ph.id='visualInsertTitle';picker.setAttribute('aria-labelledby',ph.id);oldClose.classList.add('media-cancel');picker.addEventListener('close',()=>{if(picker.dataset.mode==='replace'||!el('visualAssets').classList.contains('hidden'))return;el('visualInsert').focus({preventScroll:true})});
 function decoratePicker(){const plan=WESDeliveryPlan.forArticle(snapshot(),WESPreviewAssets());const locations=new Map(plan.rows.map(r=>[r.asset.id,r.locations]));const buttons=[...choices.querySelectorAll('button')].filter(b=>b.querySelector('img'));choices.classList.toggle('media-empty',!buttons.length);for(const b of buttons){const name=b.querySelector('span')?.textContent||'',a=WESPreviewAssets().find(x=>x.id===b.dataset.assetId),placed=!!a&&WESVisual.anchorValid(a.anchor,$('body').value);b.classList.add('media-tile');const inGallery=!!locations.get(a?.id)?.some(p=>p.gallery);const state=picker.dataset.mode==='replace'&&a?.anchor?tr('已有正文位置 · 不移动','Has a placement · kept in place','Déjà positionnée · conservée en place'):placed?tr('已插入 · 可移动','Placed · can move','Insérée · déplacement possible'):inGallery?tr('已在图集 · 可另插单图','In gallery · insert separately','Dans la galerie · insérer séparément'):tr('未插入','Not placed','Non insérée');const meta=a?`${a.w} × ${a.h} px · ${a.mime.split('/')[1].toUpperCase()}`:'';b.title=[name,meta,state].filter(Boolean).join(' · ');b.setAttribute('aria-label',b.title);let details=b.querySelector('.picker-details');if(!details){details=literal(make('small','picker-details'));b.append(details)}const detailText=[meta,state].filter(Boolean).join(' · ');if(details.textContent!==detailText)details.textContent=detailText;b.classList.toggle('is-placed',placed);}

 }
 // openInsert builds synchronously, so decoration runs before the next paint.
 el('visualInsert').addEventListener('click',decoratePicker);new MutationObserver(decoratePicker).observe(choices,{childList:true});
 // Reorganise existing asset workspace, retaining the same IDs and event handlers.
 const grid=document.querySelector('#visualAssets .asset-grid'),[library,meta,tools]=[...grid.children];grid.classList.add('media-workspace-grid');library.classList.add('media-library');meta.classList.add('media-inspector');const h=library.querySelector('h3'),mh=meta.querySelector('h3');localized(h,()=>tr('当前草稿素材','Draft images','Images du brouillon'));localized(mh,()=>tr('图片与插图位置','Image & placement','Image et emplacement'));
 const native=el('assetList'),gallery=literal(make('div','media-gallery'));gallery.id='mediaGallery';gallery.setAttribute('role','group');native.before(gallery);const listDisclosure=make('details','media-disclosure');const ls=localized(make('summary'),()=>tr('列表视图与恢复素材','List view & recover assets','Vue liste et récupération'));native.before(listDisclosure);listDisclosure.append(ls,native,el('assetRecover'));
 const selected=make('div','media-selected');selected.id='mediaSelected';const selectedName=literal(make('strong'));selectedName.id='mediaSelectedName';selected.append(selectedName);const selectedRisk=literal(make('p','wes-tiny-advisory'));selectedRisk.id='assetTinyAdvisory';selectedRisk.setAttribute('role','status');selectedRisk.hidden=true;selected.append(selectedRisk);mh.after(selected);
 const placementHelp=el('assetPlacementCard').nextElementSibling; if(placementHelp?.classList.contains('hint'))el('placementNotes').append(placementHelp);
 const row=el('assetUp').parentElement;row.classList.add('media-action-row');const placement=el('assetPlacementCard');selected.after(placement);
 function disclosure(parent,titleFn,nodes){const d=make('details','media-disclosure');d.append(localized(make('summary'),titleFn));for(const n of nodes)if(n)d.append(n);parent.append(d);return d;}
 const detail=disclosure(meta,()=>tr('图片详情与素材操作','Image details & asset actions','Détails et actions sur l’image'),[el('assetThumb'),el('assetDetails'),row]);detail.id='assetImageDetails';
 // Keep the chosen image and positioning above secondary operations. Empty
 // libraries still show planned-media and missing-image review where relevant.
 // Source and permission metadata remain available, but not required for routine placement.
 const field=id=>[meta.querySelector(`label[for="${id}"]`),el(id)];disclosure(meta,()=>tr('来源、授权与备注','Source, rights & notes','Source, droits et notes'),['assetSource','assetRights','assetNote'].flatMap(field));
 const backupHead=[...meta.querySelectorAll('h3')].find(a=>a!==mh),backupRow=el('assetManifest').parentElement;backupHead?.remove();meta.querySelector('.divider')?.remove();disclosure(meta,()=>tr('素材备份与交付','Backup & export','Sauvegarde et export'),[backupRow]);
 const stitchLabel=el('assetInclude').closest('label');const toolsTitle=tools.querySelector('h3');toolsTitle?.remove();const toolDisclosure=disclosure(meta,()=>tr('高级图片工具 · 尺寸 / 裁切 / 长图','Advanced image tools · Resize / Crop / Stitch','Outils avancés · Taille / Recadrage / Assemblage'),[stitchLabel,tools]);toolDisclosure.classList.add('media-tools-disclosure');
 // Gallery mirrors existing native selection, not a second data model.
 let signature='';window.WESMediaGalleryRefresh=()=>{const assets=WESPreviewAssets(),key=assets.map(a=>`${a.id}:${a.name}:${a.w}:${a.h}`).join('|')+'|'+native.value+'|'+native.disabled+'|'+WESLocale.language;const a=assets.find(a=>a.id===native.value);detail.hidden=!a;selected.hidden=!a;placement.hidden=!a;selectedName.textContent=a?.name||tr('未选择图片','No image selected','Aucune image sélectionnée');WESMediaPicker.riskLabel(selectedRisk,a?[a]:[]);if(key===signature)return;signature=key;const focus=gallery.contains(document.activeElement)?document.activeElement.dataset.assetId:null;gallery.replaceChildren();gallery.setAttribute('aria-label',tr('当前草稿图片','Draft images','Images du brouillon'));if(!assets.length){const e=make('div','gallery-empty');e.append(svg(imageIcon,30),document.createTextNode(tr('导入图片后，在这里选择并定位。','Import images, then select and place them here.','Importez puis sélectionnez les images ici.')));gallery.append(e);}for(const a of assets){const b=make('button','media-tile');b.type='button';b.dataset.assetId=a.id;b.title=`${a.name} · ${a.w}×${a.h}`;b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(a.id===native.value));b.disabled=native.disabled;const im=make('img');im.src=a.data;im.alt='';const cap=make('span');cap.textContent=a.name;b.append(im,cap);b.onclick=()=>{if(native.disabled)return;native.value=a.id;native.dispatchEvent(new Event('change',{bubbles:true}));};gallery.append(b);if(focus===a.id)b.focus({preventScroll:true});}};
 // Refresh after the asset transaction and language changes. Observe only the native list.
 new MutationObserver(()=>window.WESMediaGalleryRefresh()).observe(native,{childList:true,attributes:true,attributeFilter:['disabled']});
 // Render both handoff lists from the same numbering and file order as the ZIP.
 const handoff=el('qaImageHandoff'),order=literal(make('details','media-disclosure handoff-order'));order.id='imageDeliveryOrder';
 const os=localized(make('summary'),()=>tr('图片交付清单','Image delivery checklist','Liste des images à livrer'));
 const ol=make('div','handoff-rows');order.append(os,ol);handoff.append(order);
 // One active compatibility save across both delivery entry points.
 let compatRun=null,compatFeedback=null;
 const folderSupported=()=>window.isSecureContext&&typeof window.showDirectoryPicker==='function';
 function showCompatFeedback(){
  if(compatFeedback?.replacement&&compatFeedback.draft===active()?.id&&!WESPreviewAssets().some(a=>a.id===compatFeedback.replacement.id&&a.data===compatFeedback.replacement.data))compatFeedback=null;
  const current=compatFeedback?.draft===active()?.id?compatFeedback:null;
  for(const node of document.querySelectorAll('.wes-compat-feedback')){
   node.hidden=!current;node.textContent=current?.text||'';node.dataset.tone=current?.tone||'';
  }
  for(const b of document.querySelectorAll('.wes-compat-replace')){
   b.disabled=!!compatRun||!WESVisualAssets.available();
   b.setAttribute('aria-busy',String(!!compatRun));
  }
 }
 function feedback(draft,text,tone='info'){compatFeedback={draft,text,tone};showCompatFeedback()}
 async function saveAndReplace(asset,locations){
  if(compatRun||!folderSupported()||!WESVisualAssets.available())return;
  const draft=active()?.id,source={...asset},position=JSON.stringify(locations);
  const current=()=>active()?.id===draft&&WESPreviewAssets().some(a=>a.id===source.id&&a.data===source.data&&a.name===source.name)
   &&WESDeliveryPlan.forArticle(snapshot(),WESPreviewAssets()).rows.some(row=>row.asset.id===source.id&&row.placement==='placed'&&JSON.stringify(row.locations)===position);
  if(!current())return;
  compatRun={draft,id:source.id};feedback(draft,tr('请选择保存文件夹…','Choose a folder…','Choisissez un dossier…'));
  let folder,result;
  try{
   // Keep the user gesture: open picker before asynchronous image work.
   folder=await window.showDirectoryPicker({id:'wes-compat-images',mode:'readwrite'});
   if(!current()||!WESVisualAssets.available())throw Error(tr('稿件或图片已变化。','The draft or image changed.','Le brouillon ou l’image a changé.'));
   feedback(draft,tr('正在保存原图和兼容副本…','Saving original and compatible copy…','Enregistrement de l’original et de la copie…'));
   const output=await WESMediaPicker.compatibilityPng(source);
   result=await WESCompatDelivery.savePair(folder,WESAssets.normalizeStoredImage(source),output,current);
   if(!current()||!WESVisualAssets.available())throw Error(tr('稿件或图片已变化。','The draft or image changed.','Le brouillon ou l’image a changé.'));
   await WESReplaceRenderedAsset(result.copy,source,draft,{name:result.outputName,w:output.w,h:output.h,current});
   feedback(draft,tr(
    '已保存至「'+result.folder+'」：'+result.outputName+'；原图已另外留存。已替换稿件内该图（含图集），可撤销；请在微信重新验证。',
    'Saved in “'+result.folder+'”: '+result.outputName+'. Original saved separately. Article and gallery references replaced; Undo available. Verify in WeChat.',
    'Enregistré dans « '+result.folder+' » : '+result.outputName+'. Original conservé séparément. Références remplacées ; annulation possible. Vérifiez dans WeChat.'
   ),'success');
   compatFeedback.replacement={id:source.id,data:WESPreviewAssets().find(a=>a.id===source.id)?.data};
  }catch(e){
   if(!folder&&e.name==='AbortError')feedback(draft,tr('已取消，原图与稿件不变。','Cancelled; original and article unchanged.','Annulé ; original et article inchangés.'));
   else{
    const saved=result||e.delivery;
    const detail=saved?.saved?.length?tr(' 已核验保存：',' Verified saved: ',' Enregistrement vérifié : ')+saved.saved.join(' · '):'';
    const partial=saved?.attempted?.length>saved?.saved?.length?tr(' 请检查文件夹中可能不完整的文件。',' Check the folder for partial files.',' Vérifiez les fichiers éventuellement incomplets.'):'';
    feedback(draft,tr('未替换稿件图片。','Article image not replaced.','Image du brouillon non remplacée.')+(folder?' '+tr('文件夹：','Folder: ','Dossier : ')+folder.name+'。':'')+detail+partial+' '+e.message,'danger');
   }
  }finally{compatRun=null;showCompatFeedback();window.WESQARefresh?.();window.WESRefreshDeliveryCenter?.()}
 }
 window.WESRenderImageDeliveryList=(host,plan)=>{
  host.replaceChildren();
  const status=literal(make('p','wes-compat-feedback'));status.setAttribute('role','status');status.hidden=true;host.append(status);
  for(const {asset,number,locations} of plan.rows){
   const row=make('div','handoff-image-row'),image=make('img');image.src=asset.data;image.alt='';image.loading='lazy';
   const label=make('div'),name=make('strong'),where=make('small');
   name.textContent=number+' · '+asset.name;
   where.textContent=WESDeliveryPlan.locationText(locations,WESLocale.language);
   label.append(name,where);
   const download=make('button');download.type='button';download.textContent=tr('下载原图','Download original','Télécharger l’original');
   download.setAttribute('aria-label',download.textContent+' · '+number+' · '+asset.name);
   download.onclick=()=>{const link=make('a');link.href=asset.data;link.download=asset.name;link.click()};
   row.append(image,label,download);
   if(WESAssets.tinyImageRisk(asset)){
    const note=literal(make('small','wes-tiny-advisory'));note.textContent=WESMediaPicker.tinyAdvisory([asset]);label.append(note);
    const size=WESAssets.compatibleSize(asset),backup=make('button','wes-compat-png');backup.type='button';
    backup.dataset.wesLiteral='';backup.textContent=tr('仅下载放大 PNG 副本','Download enlarged PNG only','Télécharger uniquement le PNG agrandi')+' · '+size.w+' × '+size.h;
    const placed=locations.length>0;
    if(placed&&folderSupported()){
     const replace=literal(make('button','wes-compat-replace primary'));replace.type='button';
     replace.textContent=tr('保存放大副本并替换','Save enlarged copy & replace','Enregistrer la copie et remplacer')+' · '+size.w+' × '+size.h;
     const hint=literal(make('small','wes-compat-help'));
     hint.textContent=tr('选择文件夹，保留原图；替换当前稿件中该图及其图集引用。','Choose a folder, keep the original; replace this image and its gallery references in this draft.','Choisissez un dossier, conservez l’original ; remplacez l’image et ses références dans ce brouillon.');
     replace.setAttribute('aria-label',replace.textContent+' · '+asset.name);replace.onclick=()=>saveAndReplace(asset,locations);
     row.append(replace,hint);
    }else if(placed){
     const hint=literal(make('small','wes-compat-help'));hint.textContent=tr('当前浏览器无法确认保存文件夹；请下载副本后手动替换。','Folder confirmation unavailable in this browser; download and replace manually.','Dossier non vérifiable ; téléchargez puis remplacez manuellement.');
     row.append(hint);
    }
    const message=make('small','wes-compat-result');message.setAttribute('role','status');message.dataset.wesLiteral='';
    backup.onclick=async()=>{
     backup.disabled=true;message.textContent='';
     const draft=active()?.id;
     try{
      const output=await WESMediaPicker.compatibilityPng(asset);
      if(!backup.isConnected||active()?.id!==draft||!WESPreviewAssets().some(a=>a.id===asset.id&&a.data===asset.data))return;
      const link=make('a');link.href=output.data;link.download=asset.name.replace(/\.[^.]+$/,'')+'-compat-'+output.w+'x'+output.h+'.png';link.click();
      message.textContent=tr('已请求下载；请在浏览器下载记录查看位置。原图不变。','Download requested; check browser downloads for the location. Original unchanged.','Téléchargement demandé ; consultez les téléchargements pour l’emplacement. Original inchangé.');
     }catch{message.textContent=tr('无法生成兼容副本，请重试或另行转换。','Unable to generate copy. Retry or convert separately.','Impossible de générer la copie. Réessayez ou convertissez séparément.')}
     finally{backup.disabled=false}
    };
    row.append(backup,message);
   }
   host.append(row);
  }
  showCompatFeedback();
 };
 const oldRefresh=window.WESImageHandoffRefresh;
 window.WESImageHandoffRefresh=()=>{
  oldRefresh();
  const plan=WESDeliveryPlan.forArticle(snapshot(),WESPreviewAssets());
  order.hidden=!plan.rows.length;
  if(order.open)WESRenderImageDeliveryList(ol,plan);
 };
 order.addEventListener('toggle',()=>{if(order.open)window.WESImageHandoffRefresh()});
 function refresh(){for(const f of labels)f();versionLabels();if(window.WESIcons&&!x.querySelector('[data-wes-icon]'))x.replaceChildren(WESIcons.create('close',18));x.setAttribute('aria-label',tr('关闭','Close','Fermer'));x.title=x.getAttribute('aria-label');window.WESMediaGalleryRefresh();window.WESImageHandoffRefresh();}
 el('uiLanguage').addEventListener('change',refresh);refresh();
})();
