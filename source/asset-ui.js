/* Draft-scoped persistent visual library. Back up separately from text drafts. */
(()=>{
 const E=WESAssets;let assets=[],chosen=null,dirtyAssets=false,busy=false,lastStitch=null,revision=0,backupRevision=-1,shownAsset=null;
 let groups=Object.create(null),groupId=active()?.id||'',db=null,storeRev=null,ready=false,failed=false,pendingWrites=0,writeChain=Promise.resolve(),switchPending=false,cropToken=0,segmentsReady=[];
 const el=id=>document.getElementById(id),say=t=>el('assetStatus').textContent=t;
 function dataURL(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('读取图片失败'));r.readAsDataURL(file)})}
 function decode(data){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('图片解码失败'));im.src=data})}
 function byteCount(data,mime){const prefix='data:'+mime+';base64,';if(typeof data!=='string'||!data.startsWith(prefix))throw Error('仅接受 PNG/JPEG/WebP 图片数据');const s=data.slice(prefix.length);if(!s.length||s.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error('无效图片数据');return s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0)}
 const persistStatus=t=>el('assetPersist').textContent=t;
 const review=document.createElement('small');review.id='e1PlacementReview';review.setAttribute('role','status');review.dataset.wesLiteral='';review.style.cssText='display:block;color:#8a5100;margin:5px 0';el('assetPersist').after(review);
 const relinkText=(zh,en,fr)=>({zh,en,fr}[window.WESLocale?.language]||zh);
 const missingPanel=document.createElement('div');
 missingPanel.className='asset-tools-card';
 missingPanel.hidden=true;
 missingPanel.dataset.wesLiteral='';
 const missingLabel=document.createElement('label');
 missingLabel.htmlFor='missingImageSlot';
 const missingSlot=document.createElement('select');
 missingSlot.id='missingImageSlot';
 const missingChoose=document.createElement('button');
 missingChoose.id='missingImageChoose';
 missingChoose.type='button';
 const missingHint=document.createElement('p');
 missingHint.id='missingImageHint';
 missingHint.className='hint';
 missingChoose.setAttribute('aria-describedby',missingHint.id);
 const missingFile=document.createElement('input');
 missingFile.id='missingImageFile';
 missingFile.type='file';
 missingFile.accept=E.mime.join(',');
 missingFile.hidden=true;
 const missingControls=document.createElement('div');
 missingControls.className='row';
 missingControls.append(missingSlot,missingChoose);
 missingPanel.append(missingLabel,missingControls,missingHint,missingFile);
 el('assetBusy').after(missingPanel);
 let relinkRequest=null,relinkOptions='';
 function reviewStatus(){const refs=stableAnchors||[];const plan=ready&&groupId===active()?.id&&window.WESDeliveryPlan?WESDeliveryPlan.forArticle(snapshot(),assets):null;const pendingIds=new Set(plan?.unplaced.map(a=>a.id)||[]);const missing=plan?.missing||0,unresolved=refs.filter(r=>pendingIds.has(r.assetId)&&r.status==='unresolved').length;const lang=window.WESLocale?.language;review.textContent=missing||unresolved?(lang==='fr'?`${missing} image(s) manquante(s), ${unresolved} position(s) à vérifier`:lang==='en'?`${missing} missing image(s), ${unresolved} placement(s) to review`:`${missing} 张素材缺失 · ${unresolved} 个插入位置待核对`):'';review.hidden=!(missing||unresolved);refreshMissingImages();}
 window.WESRefreshAssetReview=()=>{reviewStatus();window.WESRefreshPlacement?.();};
 function allAssets(){return Object.values(groups).flatMap(g=>g.assets)}
 function capacity(add){E.validateCapacity([...allAssets(),...add])}
 async function readLocalAsset(file,id,additional=[]){
  if(file.size>E.MAX_FILE)throw Object.assign(Error(relinkText(
   '图片文件大小超限。','Image file is too large.','Le fichier image est trop volumineux.'
  )),{imageLimit:{kind:'bytes',name:file.name,bytes:file.size}});
  if(!E.mime.includes(file.type)||!file.size)throw Error(relinkText(
   '请选择每张不超过 12 MiB 的 PNG、JPEG 或 WebP。',
   'Choose a PNG, JPEG or WebP of up to 12 MiB.',
   'Choisissez un fichier PNG, JPEG ou WebP de 12 Mio maximum.'
  ));
  capacity([...additional,{bytes:file.size}]);
  const header=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const actualMime=E.rasterMime(header);
  if(!actualMime)throw Error(relinkText('图片解码失败：无法识别文件格式。','Unable to decode the image format.','Impossible de décoder le format de l’image.'));
  if(actualMime!==file.type)throw Error(relinkText(
   '图片实际格式与文件类型不一致，请选择正确的原图。',
   'The image contents do not match its file type. Choose the correct original.',
   'Le contenu de l’image ne correspond pas au type de fichier. Choisissez le bon original.'
  ));
  const data=await dataURL(file);
  const image=await decode(data);
  const {naturalWidth:w,naturalHeight:h}=image;
  if(w*h>E.MAX_PIXELS)throw Object.assign(Error(relinkText(
   '图片尺寸超出安全限制','Image dimensions exceed the safe limit','Les dimensions de l’image dépassent la limite autorisée'
  )),{imageLimit:{kind:'pixels',name:file.name,bytes:file.size,w,h}});
  return {...E.validateMeta({
   name:file.name.slice(0,250),mime:file.type,bytes:file.size,w,h,
   source:'',rights:'unknown',note:'',placement:'',stitch:true,
  }),id,data};
 }
 function missingRefs(){
  if(!ready||storeRev===null||groupId!==active()?.id)return [];
  const present=new Set(assets.map(asset=>asset.id));
  return (stableAnchors||[]).filter(ref=>!present.has(ref.assetId));
 }
 function missingImageOptions(){
  const refs=missingRefs();
  if(!refs.length)return [];
  const lines=WESVisual.lines(el('body').value);
  const options=refs.map(ref=>{
   const index=ref.status==='placed'?stableIds.indexOf(ref.blockId):-1;
   const side=ref.side==='before';
   const label=index>=0&&lines[index]
    ? relinkText(
       `第 ${index+1} 段${side?'前':'后'} · 顺序 ${ref.order+1} · ${brief(lines[index])}`,
       `Paragraph ${index+1}, ${side?'before':'after'} · order ${ref.order+1} · ${brief(lines[index])}`,
       `Paragraphe ${index+1}, ${side?'avant':'après'} · ordre ${ref.order+1} · ${brief(lines[index])}`
      )
    : relinkText('缺少可用定位','No saved placement','Emplacement indisponible')+' · '+ref.assetId.slice(-8);
   return {id:ref.assetId,label};
  });
  const labels=new Map();
  for(const {label} of options)labels.set(label,(labels.get(label)||0)+1);
  const position=new Map();
  return options.map(option=>{
   const count=labels.get(option.label);
   if(count===1)return option;
   const ordinal=(position.get(option.label)||0)+1;
   position.set(option.label,ordinal);
   return {...option,label:option.label+' · '+ordinal+'/'+count};
  });
 }
 window.WESMissingImageOptions=missingImageOptions;
 window.WESOpenMissingImageRepair=(assetId)=>{
  const options=missingImageOptions();
  if(busy||!options.length||(assetId&&!options.some(option=>option.id===assetId)))return false;
  if(!el('workspace').classList.contains('assets-mode'))el('navAssets').click();
  refreshMissingImages();
  missingSlot.value=assetId||(options.length===1?options[0].id:'');
  refreshMissingImages();
  missingSlot.focus();
  return true;
 };
 function refreshMissingImages(){
  const options=missingImageOptions();
  missingPanel.hidden=!options.length;
  if(!options.length){relinkOptions='';return;}
  const selected=missingSlot.value;
  const prompt=relinkText('选择一个缺图位置','Choose a missing image slot','Choisissez un emplacement manquant');
  const key=JSON.stringify([groupId,prompt,options]);
  if(key!==relinkOptions){
   missingSlot.replaceChildren(...(options.length>1?[new Option(prompt,'')]:[]),
    ...options.map(({id,label})=>new Option(label,id)));
   missingSlot.value=options.length===1?options[0].id:options.some(({id})=>id===selected)?selected:'';
   relinkOptions=key;
  }
  missingLabel.textContent=relinkText('补回缺失图片','Relink a missing image','Rattacher une image manquante');
  missingChoose.textContent=relinkText('选择本地原图…','Choose local original…','Choisir l’image locale d’origine…');
  const owned=!!missingSlot.value&&allAssets().some(asset=>asset.id===missingSlot.value);
  missingSlot.disabled=busy;
  missingChoose.disabled=busy||failed||blocked||!db||storeRev===null||!missingSlot.value||owned;
  missingHint.textContent=owned?relinkText(
   '此图片编号已在另一稿件中使用，无法从这里补回。',
   'Another draft already uses this image ID. Relinking here is unavailable.',
   'Un autre brouillon utilise cet identifiant. Le rattachement ici est indisponible.'
  ):relinkText(
   '为所选位置选择原图。补图后会沿用已保存的定位；无可用定位的图片会留在素材库中。',
   'Choose the original file for this slot. A saved position is reused. Images without a saved position stay unplaced.',
   'Choisissez le fichier d’origine pour cet emplacement. Une position enregistrée est réutilisée. Les autres images restent sans position.'
  );
 }
 function checkRelink(request){
  const currentRef=missingRefs().find(ref=>ref.assetId===request.ref.assetId);
  if(!db||storeRev===null||failed||blocked||groupId!==request.draft||
      JSON.stringify(currentRef)!==JSON.stringify(request.ref)||allAssets().some(asset=>asset.id===request.ref.assetId)){
   throw Error(relinkText(
    '缺图位置或素材库已变更，请重新选择。',
    'The missing slot or asset library changed. Select the slot again.',
    'L’emplacement ou la bibliothèque a changé. Sélectionnez de nouveau l’emplacement.'
   ));
  }
 }
 missingSlot.onchange=refreshMissingImages;
 missingChoose.onclick=()=>{
  const ref=missingRefs().find(item=>item.assetId===missingSlot.value);
  if(!ref||missingChoose.disabled)return;
  relinkRequest={draft:groupId,ref:{...ref}};
  missingFile.click();
 };
 missingFile.onchange=()=>{
  const file=missingFile.files[0],request=relinkRequest;
  missingFile.value='';
  relinkRequest=null;
  if(!request||!file)return;
  act(async()=>{
   await writeChain;
   checkRelink(request);
   const asset=await readLocalAsset(file,request.ref.assetId);
   checkRelink(request);
   const [position]=WESAnchorLedger.project(snapshot(),[asset],stableAnchors).records;
   if(position.anchor)asset.anchor=position.anchor;
   asset.placement=position.placement;
   remember();
   const next=structuredClone(groups);
   const list=next[request.draft].assets;
   // Equal-position images use their stored ledger order as a tie-breaker.
   const peers=stableAnchors.filter(ref=>ref.status==='placed'&&ref.blockId===request.ref.blockId&&
    ref.side===request.ref.side&&ref.order===request.ref.order);
   const index=peers.findIndex(ref=>ref.assetId===asset.id);
   const following=new Set(index>=0?peers.slice(index+1).map(ref=>ref.assetId):[]);
   const nextPeer=list.findIndex(image=>following.has(image.id));
   list.splice(nextPeer<0?list.length:nextPeer,0,asset);
   storeRev=await WESAssetStore.write(db,storeRev,next);
   groups=next;
   assets=groups[groupId].assets;
   chosen=asset.id;
   invalidate();
   say(position.anchor?relinkText(
    '已补回图片并恢复插图位置。','Image relinked with its saved position.','Image rattachée à sa position enregistrée.'
   ):relinkText(
    '已补回图片。请在素材库核对插图位置。','Image relinked. Review its placement in Images.','Image rattachée. Vérifiez sa position dans Images.'
   ));
  });
 };
 el('uiLanguage').addEventListener('change',reviewStatus);
 function remember(){if(groupId)groups[groupId]={name:lib.drafts.find(d=>d.id===groupId)?.name||groups[groupId]?.name||'未关联草稿',assets};}
 function queueStore(){remember();if(!db||failed){persistStatus('未写入本地数据库 · 请导出素材备份');return}const copy=structuredClone(groups);pendingWrites++;persistStatus('正在保存图片…');writeChain=writeChain.then(async()=>{if(failed)return;try{storeRev=await WESAssetStore.write(db,storeRev,copy)}catch(e){failed=true;persistStatus('素材未保存：'+e.message+'。请备份当前草稿素材。')}}).finally(()=>{pendingWrites--;if(!failed&&!pendingWrites)persistStatus('素材已保存到本地 · 建议定期备份')});}
 function switchGroup(){if(!ready||busy){switchPending=true;return}switchPending=false;const next=active()?.id||'';if(next===groupId){reconcile();display();return}remember();groupId=next;assets=groups[next]?.assets||[];chosen=null;backupRevision=-1;dirtyAssets=false;revision++;lastStitch=null;segmentsReady=[];el('stitchPreview').replaceChildren();el('stitchDownload').disabled=true;el('segmentResults').textContent='请重新生成分段。';el('stitchReport').textContent='请选择素材并生成预览。';reconcile();display();say('已切换至当前草稿的独立素材库。')}
 window.WESAssetsSwitch=switchGroup;
 window.WESWorkspaceAssets=()=>{
  if(!ready||busy)throw Error('Asset library is busy / 素材库正在处理');
  if(!db||storeRev===null)throw Error('Asset storage could not be read / 无法读取素材库');
  remember();
  return structuredClone(groups);
 };
 window.WESAssetBackupState=()=>{
  if(!ready||busy||pendingWrites)return 'busy';
  return failed||!db||storeRev===null?'unavailable':'ready';
 };
 window.WESAssetBackupIsCurrent=async()=>{
  const revision=storeRev;
  return (await WESAssetStore.read(db)).rev===revision&&storeRev===revision;
 };
 window.WESPreviewAssets=()=>ready&&groupId===active()?.id?assets:[];
 // Only change placement metadata; leave original image, rights, stitch order and notes untouched.
 window.WESVisualAssets={available:()=>ready&&!busy&&groupId===active()?.id,read:()=>assets.map(a=>({id:a.id,anchor:a.anchor?clone(a.anchor):null,placement:a.placement})),apply(records){if(!this.available())throw Error('Image library busy / 素材库正忙');if(records.some(r=>!assets.some(a=>a.id===r.id)))throw Error('Image no longer exists / 素材不存在');for(const r of records){const a=assets.find(a=>a.id===r.id);if(r.anchor)a.anchor=clone(r.anchor);else delete a.anchor;a.placement=r.placement;}if(records.length)changed(true);}};

 // E3.04B2: create a new image-bearing draft only after image bytes commit.
 window.WESCommitImportedDraft=async function(name,state,items){
  if(!ready||busy||failed||!db||storeRev===null)throw Error('Asset storage unavailable; no draft created / 素材存储不可用');
  if(!pendingGuard()||!persist())throw Error('Save current draft before importing / 请先保存当前草稿');
  if(lib.drafts.length>=WESDrafts.MAX_DRAFTS)throw Error('Draft library full');
  const baseActive=lib.active,baseRaw=lastRaw;busy=true;try{
   await writeChain;if(failed)throw Error('Asset storage failed');
   const d=WESDrafts.makeDraft(name,{...state,blockIds:state.body.split('\n').map(uid),assetAnchors:[]},uid(),now());const added=[];
   for(const [order,item] of items.entries()){const line=d.state.body.split('\n')[item.line];if(!line)throw Error('Image placement no longer valid');const data=await dataURL(item.blob);const a={id:uid(),name:item.name.slice(0,250),mime:item.blob.type,bytes:item.blob.size,w:item.w,h:item.h,data,source:item.source==='HTML'?'HTML':'DOCX',rights:'unknown',note:'Imported image; verify usage rights.',placement:`${item.source==='HTML'?'HTML':'DOCX'} · ${item.side} line ${item.line+1}`,stitch:true,anchor:WESVisual.position(d.state.body,item.line,item.side,order)};E.validateMeta(a);added.push(a);d.state.assetAnchors.push({assetId:a.id,blockId:d.state.blockIds[item.line],side:item.side,order,status:'placed'});}
   capacity(added);d.state=WESDrafts.state(d.state);if(lib.active!==baseActive||lastRaw!==baseRaw)throw Error('Draft changed during import; retry');
   remember();const before=structuredClone(groups),next=structuredClone(groups);next[d.id]={name:d.name,assets:added};const proposed=WESDrafts.library({...lib,active:d.id,drafts:[d,...lib.drafts]});
   storeRev=await WESAssetStore.write(db,storeRev,next);try{lastRaw=WESDrafts.write(storage,proposed,baseRaw);}catch(e){try{storeRev=await WESAssetStore.write(db,storeRev,before);}catch(rollback){groups=next;failed=true;persistStatus('Imported image bytes remain in recoverable orphan group; export backup.');throw Error('Draft save failed; image rollback failed. Recover orphan assets after reopening. '+rollback.message);}throw Error('Draft save failed; image write rolled back. '+e.message);}
   groups=next;lib=proposed;dirty=false;loadDraft(d.id);return d.id;
  }finally{busy=false;if(switchPending||groupId!==active()?.id)switchGroup();else display();}
 };
 // explicitly save a rendered derivative as an independent, unplaced asset.
 window.WESSaveRenderedAsset=async function(blob,name,draftId=active()?.id){
  if(!ready||busy||failed||!db||storeRev===null||draftId!==groupId||draftId!==active()?.id)throw Error('Asset storage unavailable or draft changed / 素材库不可用或草稿已切换');
  busy=true;try{await writeChain;if(failed)throw Error('Asset storage failed');if(!E.mime.includes(blob.type)||!blob.size||blob.size>E.MAX_FILE)throw Error('Unsupported image or file too large');
   const data=await dataURL(blob),im=await decode(data),a={id:uid(),name:String(name).slice(0,250),mime:blob.type,bytes:blob.size,w:im.naturalWidth,h:im.naturalHeight,data,source:'',rights:'unknown',note:'Rendered derivative; verify usage rights.',placement:'',stitch:false};E.validateMeta(a);capacity([a]);
   if(draftId!==active()?.id||draftId!==groupId)throw Error('Draft changed; retry');remember();const next=structuredClone(groups);next[draftId].assets.push(a);storeRev=await WESAssetStore.write(db,storeRev,next);groups=next;assets=groups[groupId].assets;chosen=a.id;invalidate();say('已保存新图片副本 / New image copy saved');return a.id;
  }finally{busy=false;if(switchPending||groupId!==active()?.id)switchGroup();else display();}
 };
 // replace only bytes/format of an existing asset; retain identity and placement.
 window.WESReplaceRenderedAsset=async function(blob,source,draftId,compat=null){
  if(!ready||busy||failed||!db||storeRev===null||draftId!==groupId||draftId!==active()?.id)throw Error('Asset storage unavailable or draft changed');
  const old=assets.find(a=>a.id===source.id);if(!old||old.data!==source.data)throw Error('Source image changed; reopen editor');
  const compatValid=()=>!compat||(E.tinyImageRisk(old)&&WESDeliveryPlan.forArticle(snapshot(),assets).placed.some(a=>a===old)&&compat.current());if(!compatValid())throw Error('Delivery image or draft changed');
  busy=true;try{await writeChain;if(failed)throw Error('Asset storage failed');if(!['image/png','image/jpeg'].includes(blob.type)||!blob.size||blob.size>E.MAX_FILE)throw Error('Invalid PNG/JPEG or file too large');
   const data=await dataURL(blob),im=await decode(data),a={...old,name:compat?compat.name:old.name.replace(/\.[^.]+$/,'').slice(0,246)+(blob.type==='image/jpeg'?'.jpg':'.png'),mime:blob.type,bytes:blob.size,w:im.naturalWidth,h:im.naturalHeight,data,rights:'unknown'};E.validateMeta(a);
   E.validateCapacity([...allAssets().filter(x=>x!==old),a]);if(compat&&(blob.type!=='image/png'||a.w!==compat.w||a.h!==compat.h))throw Error('Compatibility image dimensions changed');if(draftId!==active()?.id||draftId!==groupId||assets.find(x=>x.id===old.id)!==old||!compatValid())throw Error('Source or draft changed; retry');
   remember();const next=structuredClone(groups),idx=next[draftId].assets.findIndex(x=>x.id===old.id);next[draftId].assets[idx]=a;storeRev=await WESAssetStore.write(db,storeRev,next);groups=next;assets=groups[groupId].assets;chosen=a.id;invalidate();cropToken++;shownAsset=null;window.WESRecordImageReplacement?.(old,a,draftId);say('已替换当前素材，原插图位置保留 · 可撤销 / Image replaced, placement preserved · Undo available');return a.id;
  }finally{busy=false;if(switchPending||groupId!==active()?.id)switchGroup();else display()}
 };
 // image history changes pixels/format only; placement, notes and ordering stay current.
 const imageFields=['name','mime','bytes','w','h','data','rights'];
 window.WESImagePayload=a=>Object.fromEntries(imageFields.map(k=>[k,a[k]]));
 window.WESRestoreImagePayload=async function(patch){
  const {draftId,id,before,after}=patch;
  if(!ready||busy||failed||!db||storeRev===null||draftId!==groupId||draftId!==active()?.id)throw Error('Image storage unavailable or draft changed');
  const old=assets.find(a=>a.id===id);if(!old||imageFields.some(k=>old[k]!==after[k]))throw Error('Image changed elsewhere; history stopped / 素材已另行修改，停止历史恢复');
  busy=true;try{await writeChain;if(failed)throw Error('Asset storage failed');const a={...old,...before};E.validateMeta(a);E.validateCapacity([...allAssets().filter(x=>x!==old),a]);
   if(draftId!==active()?.id||draftId!==groupId||assets.find(x=>x.id===id)!==old)throw Error('Source or draft changed');
   remember();const next=structuredClone(groups);next[draftId].assets[next[draftId].assets.findIndex(x=>x.id===id)]=a;storeRev=await WESAssetStore.write(db,storeRev,next);groups=next;assets=groups[groupId].assets;chosen=id;invalidate();cropToken++;shownAsset=null;
  }finally{busy=false;if(switchPending||groupId!==active()?.id)switchGroup();else display()}
 };
 // Generated stitch/split results are invalidated on source or parameter changes.
 window.WESGeneratedImages=mode=>mode==='stitch'?(lastStitch?[{blob:lastStitch.blob,name:`wechat-long-${lastStitch.p.width}x${lastStitch.p.height}.png`,w:lastStitch.p.width,h:lastStitch.p.height}]:[]):segmentsReady.map(({p,blob},i)=>({blob,name:`wechat-part-${String(i+1).padStart(2,'0')}-${p.width}x${p.height}.png`,w:p.width,h:p.height}));
 window.WESSaveGeneratedImages=async function(mode,draftId){
  if(!ready||busy||failed||!db||storeRev===null||draftId!==groupId||draftId!==active()?.id)throw Error('Asset storage unavailable or draft changed');const rev=revision,items=WESGeneratedImages(mode);if(!items.length)throw Error('Generate the preview first');busy=true;try{await writeChain;if(failed)throw Error('Asset storage failed');const added=[];for(const item of items){const blob=item.blob;if(blob.type!=='image/png'||!blob.size||blob.size>E.MAX_FILE)throw Error('Invalid PNG or file too large');const data=await dataURL(blob),im=await decode(data),a={id:uid(),name:item.name,mime:blob.type,bytes:blob.size,w:im.naturalWidth,h:im.naturalHeight,data,source:'',rights:'unknown',note:'Rendered derivative; verify usage rights.',placement:'',stitch:false};E.validateMeta(a);added.push(a)}capacity(added);if(rev!==revision||draftId!==active()?.id||draftId!==groupId)throw Error('Source or draft changed; retry');remember();const next=structuredClone(groups);next[draftId].assets.push(...added);storeRev=await WESAssetStore.write(db,storeRev,next);groups=next;assets=groups[groupId].assets;chosen=added[0].id;invalidate();say('已保存新图片副本 / New image copies saved');return added.map(a=>a.id);
  }finally{busy=false;if(switchPending||groupId!==active()?.id)switchGroup();else display()}
 };
 window.WESRenderSelectedImage=async function(mode){if(!ready||busy||!current())throw Error('Select an image');const a=current(),draftId=active()?.id,w=Number(el('assetWidth').value);let h,rect;if(mode==='crop'){const p=cropParams(a);h=Math.max(1,Math.round(w/p.ratio));E.plan([{id:a.id,w,h}],w);rect=[p.x,p.y,p.w,p.h];}else{const p=E.plan([a],w);h=p.height;rect=[0,0,a.w,a.h];}const [c,x]=canvas(w,h);x.drawImage(await decode(a.data),...rect,0,0,w,h);const blob=await png(c);return {blob,name:mode+'-'+w+'x'+h+'-'+a.name.replace(/\.[^.]+$/,'').slice(0,190)+'.png',draftId};};
 function current(){return assets.find(a=>a.id===chosen)}
 function invalidate(){revision++;dirtyAssets=true;lastStitch=null;segmentsReady=[];el('segmentResults').textContent='素材或配置已变化，请重新分段。';el('stitchPreview').replaceChildren();el('stitchDownload').disabled=true;el('stitchReport').textContent='素材或配置已变化，请重新生成拼接预览。';window.WESQAReset?.()}
 function display(){reviewStatus();window.WESRefreshImages?.();el('assetScope').textContent='当前草稿：'+(lib.drafts.find(d=>d.id===groupId)?.name||groups[groupId]?.name||'未关联');el('assetRecover').disabled=busy||!ready||!Object.keys(groups).some(id=>!lib.drafts.some(d=>d.id===id)&&groups[id].assets.length);const list=el('assetList');list.replaceChildren();for(const a of assets){const o=document.createElement('option');o.value=a.id;o.textContent=`${a.stitch?'✓ ':''}${a.name} · ${a.w}×${a.h}`;list.append(o)}if(!current())chosen=assets[0]?.id||null;list.value=chosen||'';const a=current();for(const id of ['assetSource','assetRights','assetNote','assetPlacement','assetInclude','assetAnchor','assetAnchorBefore','assetAnchorPick','assetUp','assetDown','assetRemove','assetOriginal','assetResize','assetCrop','cropExport','cropRatio','cropX','cropY','cropReset'])el(id).disabled=!a||busy;el('assetSource').value=a?.source||'';el('assetRights').value=a?.rights||'unknown';el('assetNote').value=a?.note||'';el('assetPlacement').value=a?.placement||'';el('assetInclude').checked=!!a?.stitch;el('assetThumb').replaceChildren();if(shownAsset!==chosen){el('cropPreview').replaceChildren();shownAsset=chosen}if(a){const im=document.createElement('img');im.src=a.data;im.alt=a.name;el('assetThumb').append(im);el('assetDetails').textContent=`${a.w} × ${a.h}px · ${a.w/a.h>=1?'横图':'竖图'} · 比例 ${(a.w/a.h).toFixed(3)}:1 · ${(a.bytes/1024).toFixed(0)} KB`}else el('assetDetails').textContent='尚无素材';refreshPlacement();el('assetCount').textContent=`${assets.length} 张当前草稿素材 · 全库 ${allAssets().length}/30 张 · ${(allAssets().reduce((n,a)=>n+a.bytes,0)/1048576).toFixed(2)}/40 MB`;window.WESMediaGalleryRefresh?.()}
 async function act(fn,propagate=false){if(busy||!ready){if(propagate)throw Error('Asset library is busy / 素材库正在处理');return;}busy=true;el("assetBusy").hidden=false;el("visualAssets").setAttribute("aria-busy","true");display();for(const id of ['assetFiles','assetList','assetImport','assetWidth','stitchMake','assetBackup','assetBackupConfirm','segmentMake','assetRecover'])el(id).disabled=true;try{return await fn()}catch(e){if(propagate)throw e;say('操作未完成：'+e.message)}finally{busy=false;el("assetBusy").hidden=true;el("visualAssets").setAttribute("aria-busy","false");for(const id of ['assetFiles','assetList','assetImport','assetWidth','stitchMake','assetBackup','assetBackupConfirm','segmentMake','assetRecover'])el(id).disabled=false;if(switchPending)switchGroup();else display()}}
 // The text state is authoritative for placement; image storage is only a projection.
 function sync(removed=[]){if(!ready||groupId!==active()?.id)return;const s=snapshot();stableAnchors=WESAnchorLedger.capture(s,WESVisualAssets.read(),stableAnchors||[],removed);queueDraftSave();reviewStatus();window.WESRefreshPlacement?.();}
 window.WESAnchorSync=sync;window.WESAnchorReview=reviewStatus;
 window.WESSelectPreviewAsset=id=>{if(!WESVisualAssets.available()||!assets.some(a=>a.id===id))return false;if(chosen!==id){chosen=id;display()}else refreshPlacement();return true};
 window.WESRefreshPlacement=()=>{if(!ready||groupId!==active()?.id)return;refreshPlacement();if(document.activeElement!==el('assetPlacement'))el('assetPlacement').value=current()?.placement||''};
 function reconcile(){if(!ready||groupId!==active()?.id||storeRev===null)return;const s=snapshot();if(stableAnchors===undefined){sync();last=snapshot();persist();return;}const r=WESAnchorLedger.project(s,WESVisualAssets.read(),stableAnchors);for(const p of r.records){const a=assets.find(a=>a.id===p.id);if(p.anchor)a.anchor=clone(p.anchor);else delete a.anchor;a.placement=p.placement;}if(r.missing.length||r.unresolved.length)say(`E1 placement review: ${r.missing.length} missing image(s), ${r.unresolved.length} unresolved / 请核对素材位置`);}
 function changed(skipLedger=false,removed=[],added=[]){
  invalidate();
  if(!skipLedger){
   const old=stableAnchors===undefined?undefined:clone(stableAnchors);sync(removed);
   if(JSON.stringify(old)!==JSON.stringify(stableAnchors)){
    const extension=added.length&&!removed.length?WESAnchorLedger.extendUnplaced(old,stableAnchors,added,history,future):null;
    if(extension){history=extension.history;future=extension.future;buttons();}
    else{history=[];future=[];buttons();$('status').textContent='素材库位置已变更 · 本轮文字撤销记录已重置 / Image library placement changed; editing history reset';}
   }
   last=snapshot();
  }
  queueStore();display()
 }
 async function importLocalFiles(files,expectedDraft){
  if(!expectedDraft||expectedDraft!==groupId||expectedDraft!==active()?.id)throw Error('Draft changed / 当前草稿已切换');
  const added=[];
  for(const file of files)added.push(await readLocalAsset(file,uid(),added));
  if(expectedDraft!==active()?.id)throw Error('Draft changed / 当前草稿已切换');
  if(added.length){assets.push(...added);chosen=added[0].id;changed(false,[],added.map(a=>a.id));say('导入 '+added.length+' 张。已加入当前草稿。');}
  return added.map(asset=>asset.id);
 }
 // Both inline pickers wait for the existing queued storage write. Memory-only
 // fallback is still available, but the picker explicitly warns instead of
 // treating the in-memory copy as durable.
 window.WESImportGalleryAssets=(files,expectedDraft)=>act(async()=>{
  const added=await importLocalFiles(files,expectedDraft);await writeChain;return added;
 },true);
 el('assetFiles').onchange=()=>{const files=[...el('assetFiles').files];el('assetFiles').value='';act(()=>importLocalFiles(files,active()?.id));};
 el('assetList').onchange=()=>{chosen=el('assetList').value;display()};
 for(const [id,key] of [['assetSource','source'],['assetRights','rights'],['assetNote','note'],['assetPlacement','placement']])el(id).onchange=()=>{const a=current();if(!a)return;a[key]=el(id).value.slice(0,4000);if(key==='placement')delete a.anchor;changed();say('已更新素材信息；本轮 QA 已重置。')};
 el('assetInclude').onchange=()=>{if(current()){current().stitch=el('assetInclude').checked;changed()}};
 // anchor placement controls use the canonical draft ledger, not editable text.
 const words={zh:{heading:'计划插图位置',none:'尚未定位',unresolved:'位置待核对',before:'段落前',after:'段落后',pick:'在原文预览中选择位置',context:'当前选中段落',noContext:'尚无可用段落',notes:'查看 / 编辑位置备注（手动编辑会解除结构化定位）',dialog:'选择插图位置',hint:'点击任意段落，再选择段前或段后；完成后自动返回素材库。',choose:'选择一个段落',cancel:'取消选位',stale:'草稿或素材已变化，请关闭后重新选位。'},en:{heading:'Image placement',none:'Not placed',unresolved:'Placement needs review',before:'Before paragraph',after:'After paragraph',pick:'Choose in article preview',context:'Selected paragraph',noContext:'No available paragraph',notes:'Placement notes (manual editing clears structured placement)',dialog:'Choose image placement',hint:'Select a paragraph, then choose before or after. You will return to the asset library.',choose:'Select a paragraph',cancel:'Cancel placement',stale:'Draft or asset changed. Close and choose again.'},fr:{heading:'Position de l’image',none:'Non placée',unresolved:'Position à vérifier',before:'Avant le paragraphe',after:'Après le paragraphe',pick:'Choisir dans l’aperçu',context:'Paragraphe sélectionné',noContext:'Aucun paragraphe disponible',notes:'Notes de position (la modification efface l’ancrage)',dialog:'Choisir la position de l’image',hint:'Sélectionnez un paragraphe, puis avant ou après. Retour automatique aux médias.',choose:'Sélectionnez un paragraphe',cancel:'Annuler la sélection',stale:'Le brouillon ou le média a changé. Fermez et recommencez.'}};
 const lang=()=>words[window.WESLocale?.language]||words.zh, brief=t=>t.length>100?t.slice(0,100)+'…':t;
 let pick=null;
 function refreshPlacement(){const t=lang(),a=current(),b=$('body').value,line=WES.bodyLines(b)[selected],available=!!a&&!busy&&ready&&groupId===active()?.id;for(const [id,key] of [['placementHeading','heading'],['assetAnchorBefore','before'],['assetAnchor','after'],['assetAnchorPick','pick'],['placementNotesLabel','notes']])el(id).textContent=t[key];el('assetPlacement').setAttribute('aria-label',t.notes);el('assetAnchorBefore').disabled=el('assetAnchor').disabled=!available||!line;el('assetAnchorPick').disabled=!available||!WES.bodyLines(b).some(Boolean);const ok=a&&WESVisual.anchorValid(a.anchor,b),inGallery=available&&window.WESDeliveryPlan?.forArticle(snapshot(),assets).rows.find(r=>r.asset.id===a.id)?.locations.some(p=>p.gallery);el('placementSummary').textContent=ok?`${t[a.anchor.side||'after']} · ${a.anchor.line+1} · ${brief(a.anchor.text)}`:inGallery?({zh:'已在图集 · 未另插单图',en:'In gallery · no separate image',fr:'Dans la galerie · pas d’image séparée'}[window.WESLocale?.language]||'已在图集 · 未另插单图'):a?.anchor?t.unresolved:t.none;el('placementSummary').dataset.placed=String(!!(ok||inGallery));el('placementContext').textContent=line?`${t.context} · ${selected+1} · ${brief(line)}`:t.noContext;}
 function setPlacement(id,blockId,side){if(!pendingGuard()||!WESVisualAssets.available())return false;const old=snapshot(),i=old.blockIds.indexOf(blockId),a=assets.find(x=>x.id===id),line=WESVisual.lines(old.body)[i];if(!a||!line)return false;const prev=WESVisualAssets.read().find(x=>x.id===id);if(WESVisual.anchorValid(prev.anchor,old.body)&&prev.anchor.line===i&&(prev.anchor.side||'after')===side)return true;const peers=(old.assetAnchors||[]).filter(r=>r.status==='placed'&&r.assetId!==id&&r.blockId===blockId&&r.side===side);const order=peers.length?Math.max(...peers.map(r=>r.order))+1:0;if(order>1000000)throw Error('Image order limit');const anchor=WESVisual.position(old.body,i,side,order),next={id,anchor,placement:`${side==='before'?'Before':'After'} paragraph ${i+1}: ${line.slice(0,160)}`};WESAnchorLedger.capture(old,WESVisualAssets.read().map(r=>r.id===id?next:r),old.assetAnchors||[]);WESVisualAssets.apply([next]);sync();old.visualUndo={before:[prev],after:[next]};history.push(old);if(history.length>100)history.shift();future=[];last=snapshot();buttons();queueDraftSave();refreshPlacement();const message='已更新插图位置，可撤销。';say(message);$('status').textContent=message;return true;}
 window.WESPlaceTemplateImage=(draftId,slotIndex,expectedSlot,assetId)=>{
  const d=active(),a=current();
  if(d?.id!==draftId||a?.id!==assetId||!WESVisualAssets.available()||
     JSON.stringify(d.mediaPlan?.[slotIndex])!==JSON.stringify(expectedSlot)||
     hasUnappliedParagraph()||window.WESE1b?.isComposing()||imageHistoryBusy||
     window.WESMulti?.active()||$('preview').classList.contains('direct-mode')||
     $('visualPaint').getAttribute('aria-pressed')==='true')return false;
  const target=WESDeliveryPlan.slotTarget(snapshot(),d.mediaPlan,assets,slotIndex,assetId);
  return !!target&&setPlacement(assetId,target.blockId,target.side);
 };
 function quickPlace(side){const a=current();if(!a)return;try{setPlacement(a.id,snapshot().blockIds[selected],side)}catch(e){say(e.message)}}
 el('assetAnchorBefore').onclick=()=>quickPlace('before');el('assetAnchor').onclick=()=>quickPlace('after');
 // Reuse the placement history transaction; no image bytes or gallery cards change.
 window.WESReplacePreviewImage=(target,id)=>{
  if(imageHistoryBusy||!WESVisualAssets.available()||!pendingGuard())return false;
  const old=snapshot(),records=WESVisualAssets.read();
  const patch=WESVisual.replacementPatch(target,active()?.id,old,records,id);
  if(!patch)return false;
  const changes=new Map(patch.after.map(r=>[r.id,r]));
  WESAnchorLedger.capture(old,records.map(r=>changes.get(r.id)||r),old.assetAnchors||[]);
  WESVisualAssets.apply(patch.after);
  sync();
  old.visualUndo=patch;
  history.push(old);if(history.length>100)history.shift();future=[];
  last=snapshot();buttons();queueDraftSave();window.WESSelectPreviewAsset(id);
  return true;
 };
 window.WESUnplacePreviewImage=id=>{
  if(!WESVisualAssets.available()||!pendingGuard())return false;
  const old=snapshot();
  const previous=WESVisualAssets.read().find(item=>item.id===id);
  if(!previous||!WESVisual.anchorValid(previous.anchor,old.body))return false;
  const next={id,anchor:null,placement:''};
  WESVisualAssets.apply([next]);
  sync();
  old.visualUndo={before:[previous],after:[next]};
  history.push(old);
  if(history.length>100)history.shift();
  future=[];
  last=snapshot();
  buttons();
  queueDraftSave();
  return true;
 };
 function selectPick(i){if(!pick)return;pick.line=i;const t=lang(),line=WESVisual.lines(pick.body)[i];for(const n of el('placementPreview').querySelectorAll('[data-placement-line]')){const yes=+n.dataset.placementLine===i;n.classList.toggle('placement-selected',yes);n.setAttribute('aria-pressed',String(yes));}el('placementChosen').textContent=line?`${t.context} · ${i+1} · ${brief(line)}`:t.choose;el('placementChooseBefore').disabled=el('placementChooseAfter').disabled=!line;}
 function openPick(){const a=current();if(!a||!pendingGuard()||!WESVisualAssets.available())return;const st=snapshot(),slots=WESVisual.slots(st.body);if(!slots.length)return;const t=lang(),host=el('placementPreview');pick={draft:active()?.id,id:a.id,body:st.body,ids:st.blockIds.slice(),line:-1};el('placementDialogTitle').textContent=t.dialog;el('placementDialogHint').textContent=t.hint;el('placementCancel').setAttribute('aria-label',t.cancel);el('placementChooseBefore').textContent=t.before;el('placementChooseAfter').textContent=t.after;el('placementImage').src=a.data;el('placementImageName').textContent=a.name;el('placementArticleTitle').textContent=st.title;const rendered=WES.render(st.body,template,roles,marks,styleConfig,inlineMarks);host.innerHTML=rendered.html;const nodes=[...(rendered.advanced?host.querySelectorAll('[data-wes-line]'):host.children)];if(nodes.length!==slots.length){host.replaceChildren();pick=null;say(t.stale);return;}for(const link of host.querySelectorAll('a'))link.removeAttribute('href');nodes.forEach((n,j)=>{const i=slots[j];n.dataset.placementLine=i;n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',`${i+1} · ${brief(WESVisual.lines(st.body)[i])}`);n.onclick=()=>selectPick(i);n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPick(i)}};});const byLine=new Map(slots.map((i,j)=>[i,nodes[j]])),byAsset=new Map(assets.map(x=>[x.id,x])),tails=new Map();for(const item of WESVisual.sequence(st.body,assets)){if(item.kind!=='image'||item.id===a.id)continue;const im=byAsset.get(item.id),node=byLine.get(im.anchor.line);if(!node)continue;const figure=document.createElement('figure');figure.className='placement-existing';const img=document.createElement('img');img.src=im.data;img.alt=im.name;const cap=document.createElement('figcaption');cap.textContent=im.name;figure.append(img,cap);if(im.anchor.side==='before')node.before(figure);else{(tails.get(node)||node).after(figure);tails.set(node,figure)}}el('placementDialog').showModal();const target=WESVisual.anchorValid(a.anchor,st.body)?a.anchor.line:slots.includes(selected)?selected:slots[0];selectPick(target);nodes[slots.indexOf(target)]?.focus({preventScroll:true});nodes[slots.indexOf(target)]?.scrollIntoView({block:'center'});}
 function finishPick(side){if(!pick)return;const st=snapshot(),p=pick;if(p.draft!==active()?.id||p.id!==current()?.id||p.body!==st.body||JSON.stringify(p.ids)!==JSON.stringify(st.blockIds)){el('placementChosen').textContent=lang().stale;return;}try{if(setPlacement(p.id,p.ids[p.line],side))el('placementDialog').close()}catch(e){el('placementChosen').textContent=e.message}}
 el('assetAnchorPick').onclick=openPick;el('placementCancel').onclick=()=>el('placementDialog').close();el('placementChooseBefore').onclick=()=>finishPick('before');el('placementChooseAfter').onclick=()=>finishPick('after');el('placementDialog').addEventListener('close',()=>{pick=null;el('placementPreview').replaceChildren();el('placementImage').removeAttribute('src');refreshPlacement();el('assetAnchorPick').focus({preventScroll:true});});el('uiLanguage').addEventListener('change',refreshPlacement);
 // Update quick-placement context after article selection, undo, or draft change.
 const placementUpdate=update;update=function(){const r=placementUpdate();refreshPlacement();return r;};
 function reorder(d){const i=assets.findIndex(a=>a.id===chosen),j=i+d;if(i<0||j<0||j>=assets.length)return;[assets[i],assets[j]]=[assets[j],assets[i]];changed()}
 el('assetUp').onclick=()=>reorder(-1);el('assetDown').onclick=()=>reorder(1);el('assetRemove').onclick=()=>{if(current()&&confirm('从当前草稿的本地素材库移除这张图？原文件不会删除。')){const removed=chosen;assets=assets.filter(a=>a.id!==chosen);chosen=null;changed(false,[removed])}};
 function downloadData(name,data){const a=document.createElement('a');a.download=name;a.href=data;a.click()}
 el('assetOriginal').onclick=()=>{const a=current();if(a)downloadData(a.name,a.data)};
 function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});if(!x)throw Error('画布不可用');x.fillStyle='#FFFFFF';x.fillRect(0,0,w,h);x.imageSmoothingQuality='high';return [c,x]}
 function png(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG 导出失败')),'image/png'))}
 function downloadBlob(name,b){const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 el('assetResize').onclick=()=>act(async()=>{const a=current();if(!a)return;const p=E.plan([a],Number(el('assetWidth').value)),[c,x]=canvas(p.width,p.height);x.drawImage(await decode(a.data),0,0,p.width,p.height);downloadBlob('resized-'+p.width+'-'+a.name.replace(/\.[^.]+$/,'')+'.png',await png(c));say('已生成等比缩放 PNG；透明区填白。'+(p.rows[0].upscale?' 注意：源图被放大。':''))});
 function cropParams(a){if(window.WESManualCrop)return window.WESManualCrop(a);const ratio=Number(el('cropRatio').value);return {ratio,...WESAssetAdvanced.crop(a.w,a.h,ratio,Number(el('cropX').value)/100,Number(el('cropY').value)/100)}}
 async function previewCrop(){const a=current(),token=++cropToken;if(!a)return;try{const im=await decode(a.data),p=cropParams(a),scale=320/Math.max(p.w,p.h),[c,x]=canvas(Math.max(1,Math.round(p.w*scale)),Math.max(1,Math.round(p.h*scale)));x.drawImage(im,p.x,p.y,p.w,p.h,0,0,c.width,c.height);if(token!==cropToken||a.id!==chosen)return;const label=document.createElement('div');label.textContent='裁切预览 · '+p.ratio.toFixed(2)+':1 · 原图保持不变';el('cropPreview').replaceChildren(label,c)}catch(e){say('裁切失败：'+e.message)}}
 el('assetCrop').onclick=()=>previewCrop();for(const id of ['cropRatio','cropX','cropY'])el(id).oninput=()=>previewCrop();el('cropReset').onclick=()=>WESActionFeedback.after('cropReset',()=>[el('cropX').value,el('cropY').value],()=>{el('cropX').value=el('cropY').value='50';previewCrop()});
 el('cropExport').onclick=()=>act(async()=>{const a=current(),p=cropParams(a),w=Number(el('assetWidth').value),h=Math.max(1,Math.round(w/p.ratio));E.plan([{id:a.id,w,h}],w);const [c,x]=canvas(w,h);x.drawImage(await decode(a.data),p.x,p.y,p.w,p.h,0,0,w,h);downloadBlob('crop-'+w+'x'+h+'-'+a.name.replace(/\.[^.]+$/,'')+'.png',await png(c));say('已生成独立裁切 PNG；原图未修改。')});
 el('segmentHeight').onchange=()=>{segmentsReady=[];el('segmentResults').textContent='分段高度已改变，请重新生成。'};
 el('segmentMake').onclick=()=>act(async()=>{const items=assets.filter(a=>a.stitch),plans=WESAssetAdvanced.segments(items,Number(el('assetWidth').value),Number(el('segmentHeight').value)),out=[];for(const p of plans){const [c,x]=canvas(p.width,p.height);for(const r of p.rows){const a=items.find(a=>a.id===r.id);x.drawImage(await decode(a.data),0,r.y,r.w,r.h)}const scale=Math.min(1,360/p.width,440/p.height),[pr,px]=canvas(Math.max(1,Math.round(p.width*scale)),Math.max(1,Math.round(p.height*scale)));px.drawImage(c,0,0,pr.width,pr.height);out.push({p,blob:await png(c),preview:pr})}segmentsReady=out;const dst=el('segmentResults');dst.replaceChildren();const report=document.createElement('div');report.textContent='已生成 '+out.length+' 段 · 保持原顺序、无额外间距 · 不切断单张图片';dst.append(report);out.forEach(({p,blob,preview},i)=>{const b=document.createElement('button');b.textContent='下载 '+String(i+1).padStart(2,'0')+' · '+p.width+'×'+p.height;b.onclick=()=>downloadBlob('wechat-part-'+String(i+1).padStart(2,'0')+'-'+p.width+'x'+p.height+'.png',blob);const card=document.createElement('div');card.className='segment-result-card';card.append(preview,b);dst.append(card)});say('分段 PNG 已准备，逐段点击下载；视觉接缝仍需核对。')});
 el('assetWidth').onchange=()=>{invalidate();display()};
 el('stitchMake').onclick=()=>act(async()=>{const selected=assets.filter(a=>a.stitch),p=E.plan(selected,Number(el('assetWidth').value)),rev=revision,[c,x]=canvas(p.width,p.height);for(let i=0;i<selected.length;i++){const r=p.rows[i];x.drawImage(await decode(selected[i].data),0,r.y,r.w,r.h)}const joins=p.rows.slice(1).map(r=>({y:r.y,...E.edge(x.getImageData(0,r.y-1,p.width,1).data,x.getImageData(0,r.y,p.width,1).data)}));const blob=await png(c);if(rev!==revision)throw Error('素材已变化，请重新生成');lastStitch={blob,p,joins};const [pr,px]=canvas(360,Math.max(1,Math.round(p.height*360/p.width)));px.drawImage(c,0,0,pr.width,pr.height);el('stitchPreview').replaceChildren(pr);el('stitchDownload').disabled=false;el('stitchReport').textContent=`${p.width} × ${p.height}px · ${p.rows.length} 张 · 0px 插入间距\n`+joins.map((j,i)=>`接缝 ${i+1}（y=${j.y}）：${j.exact?'边缘像素完全一致':j.differentPixels+'/'+j.totalPixels+' 像素颜色不同'}`).join('\n')+`\n${p.rows.some(r=>r.upscale)?'警告：有源图放大。\n':''}像素色差不等于拼接错误；视觉衔接与微信真机仍需人工检查。`;say('已生成拼接 PNG 预览。')});
 el('stitchDownload').onclick=()=>{if(lastStitch)downloadBlob('wechat-long-'+lastStitch.p.width+'x'+lastStitch.p.height+'.png',lastStitch.blob)};
 function metadata(a){const {data,...meta}=a;return meta}
 el('assetManifest').onclick=()=>save('wechat-asset-manifest.json',JSON.stringify({schema:'wes-asset-manifest-1',created:now(),assets:assets.map(metadata),stitch:lastStitch?{plan:lastStitch.p,joins:lastStitch.joins}:null,disclaimer:'Rights and placement are user notes, not approval. No image data included.'},null,2),'application/json');
 el('assetBackup').onclick=()=>{backupRevision=revision;save('wechat-assets-backup.json',JSON.stringify({schema:'wes-assets-1',draft:{id:groupId,name:groups[groupId]?.name||active()?.name||''},assets}), 'application/json');say('已请求下载素材备份，请确认文件已保存。草稿库需另行备份。');/* browser cannot verify download completion */};
 el('assetBackupConfirm').onclick=()=>{if(backupRevision!==revision){say('请先导出当前版本的素材备份。');return}if(confirm('确认已将最新素材备份 JSON 保存到电脑？')){dirtyAssets=false;display()}};
 el('assetImport').onclick=()=>el('assetImportFile').click();
 el('assetImportFile').onchange=()=>{
  const file=el('assetImportFile').files[0];
  el('assetImportFile').value='';
  if(!file)return;
  act(async()=>{
   if(file.size>60*1024*1024)throw Error('备份文件过大');
   const backup=JSON.parse(await file.text());
   if(backup.schema!=='wes-assets-1'||!Array.isArray(backup.assets)||!backup.assets.length||backup.assets.length>E.MAX_ITEMS)throw Error('无效素材备份');
   const added=[];
   let corrected=0;
   for(const original of backup.assets){
    E.validateMeta(original);
    const asset=E.normalizeStoredImage(original);
    if(byteCount(asset.data,asset.mime)!==asset.bytes)throw Error('图片数据大小不一致');
    capacity([...added,asset]);
    const image=await decode(asset.data);
    if(image.naturalWidth!==asset.w||image.naturalHeight!==asset.h)throw Error('备份图片尺寸不一致');
    added.push({id:uid(),name:asset.name,mime:asset.mime,bytes:asset.bytes,w:asset.w,h:asset.h,
     data:asset.data,source:asset.source,rights:asset.rights,note:asset.note,placement:asset.placement,stitch:asset.stitch===true});
    if(asset!==original)corrected++;
   }
   const formatNote=corrected?relinkText(
    ' 已校正 '+corrected+' 张图片的格式记录，并保留原图字节。',
    ' Corrected '+corrected+' image format labels and retained the original bytes.',
    ' '+corrected+' formats d’image corrigés. Les octets d’origine sont conservés.'
   ):'';
   if(!confirm('导入 '+added.length+' 张独立素材副本？不会覆盖已有素材。'+formatNote))return;
   assets.push(...added);
   chosen=added[0].id;
   changed();
   say('素材恢复完成；已导入当前草稿；旧草稿编号可能不同，插图位置须重新确认。'+formatNote);
  });
 };
 el('assetRecover').onclick=()=>{if(busy||!ready)return;const ids=Object.keys(groups).filter(id=>!lib.drafts.some(d=>d.id===id)&&groups[id].assets.length);if(!ids.length)return;const answer=prompt('选择要恢复到当前草稿的未关联素材组（原组将清空，插图位置须重新核对）：\n'+ids.map((id,i)=>(i+1)+'. '+groups[id].name+' · '+groups[id].assets.length+' 张').join('\n'),'1');if(answer===null)return;const id=ids[Number(answer)-1];if(!id||!confirm('将「'+groups[id].name+'」的素材移动到当前草稿？'))return;assets.push(...groups[id].assets.map(({anchor,...a})=>({...a,placement:''})));delete groups[id];chosen=assets[0]?.id||null;changed();say('已恢复未关联素材；请重新设置插图位置。')};
 window.addEventListener('beforeunload',e=>{if(pendingWrites||busy||(failed&&allAssets().length)){e.preventDefault();e.returnValue=''}});
 // Load before permitting asset edits; keep existing data if the database cannot be read.
 for(const id of ['assetFiles','assetImport','assetList','segmentMake','stitchMake','assetBackup'])el(id).disabled=true;display();
 (async()=>{try{db=await WESAssetStore.open();const record=await WESAssetStore.read(db);if(!Number.isInteger(record.rev)||record.rev<0)throw Error('无效素材存储版本');WESAssetAdvanced.validateGroups(record.groups);groups=Object.assign(Object.create(null),record.groups);storeRev=record.rev;persistStatus('本地素材库已读取 · 自动保存已启用')}catch(e){failed=true;persistStatus('本地素材存储不可用：'+e.message+'。仅会话模式，请备份。')}finally{groupId=active()?.id||'';assets=groups[groupId]?.assets||[];ready=true;switchPending=false;reconcile();for(const id of ['assetFiles','assetImport','assetList','segmentMake','stitchMake','assetBackup'])el(id).disabled=false;display()}})();
})();
