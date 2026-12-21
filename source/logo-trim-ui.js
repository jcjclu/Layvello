/* Local preview and explicit PNG copy for logo margin trimming. */
(()=>{
 const el=id=>document.getElementById(id),quick=el('imageQuickStudio'),list=el('assetList');
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const make=(tag,id)=>{const node=document.createElement(tag);node.dataset.wesLiteral='';if(id)node.id=id;return node};
 const labels=[];
 function label(node,words){labels.push(()=>node.textContent=tr(...words));return node}
 function button(id,words,action){const node=label(make('button',id),words);node.type='button';node.onclick=action;return node}
 function figure(id,words,content){
  const node=make('figure'),mat=make('div');mat.className='image-preview-mat';
  if(id)mat.id=id;mat.append(content);node.append(label(make('figcaption'),words),mat);return node;
 }
 const panel=make('section','logoTrimControls'),stage=make('section','logoTrimStage');
 const image=make('img','logoTrimOriginal'),result=make('canvas','logoTrimResult'),guide=make('span','logoTrimGuide');
 guide.setAttribute('aria-hidden','true');
 const original=figure('logoTrimOriginalMat',['原图与裁切范围','Original and crop bounds','Original et zone de recadrage'],image);
 original.lastElementChild.append(guide);
 const preview=figure(null,['修剪结果','Trimmed preview','Aperçu recadré'],result);
 stage.append(original,preview);
 quick.querySelector('.image-quick-stage').append(stage);
 const title=label(make('h3'),['Logo 留白修剪','Logo margin trim','Marges du logo']);
 const help=label(make('p'),['自动识别透明或近白边缘。框内像素保留，可调整保留边距。','Detects transparent or near-white margins. Adjust padding to keep more of the original.','Détecte les marges transparentes ou presque blanches. Ajustez la marge à conserver.']);
 const padding=make('input','logoTrimPadding');padding.type='number';padding.min=0;padding.max=96;padding.step=1;padding.value=0;
 const paddingLabel=make('label');paddingLabel.htmlFor=padding.id;
 paddingLabel.append(label(make('span'),['保留边距（px）','Keep padding (px)','Marge à conserver (px)']),padding);
 const status=make('p','logoTrimStatus');status.setAttribute('role','status');
 const actions=make('div');actions.className='image-tool-actions';
 const download=button('logoTrimDownload',['下载 PNG','Download PNG','Télécharger le PNG'],()=>exportPng(false));
 const save=button('logoTrimSave',['保存新副本','Save new copy','Enregistrer une copie'],()=>exportPng(true));save.className='primary';
 actions.append(download,save);
 panel.append(title,help,paddingLabel,status,actions);
 quick.querySelector('.image-quick-controls').prepend(panel);

 let source=null,decoded=null,detection=null,crop=null,draft=null,revision=0,working=false,message='';
 const on=()=>quick.open&&quick.dataset.mode==='logo';
 const current=()=>WESPreviewAssets().find(asset=>asset.id===list.value);
 function reset(){
  revision++;source=decoded=detection=crop=null;message='';image.removeAttribute('src');result.width=result.height=1;
 }
 function refresh(){
  const visible=on();panel.hidden=stage.hidden=!visible;
  if(!visible){if(source)reset();return}
  const asset=current(),draftId=active()?.id;
  if(asset?.id!==source?.id||asset?.data!==source?.data||draftId!==draft){
   reset();draft=draftId;source=asset;
   if(asset){image.src=asset.data;image.alt=asset.name;void analyze(asset,revision)}
  }
  paint();
 }
 async function analyze(asset,token){
  const bitmap=new Image();bitmap.src=asset.data;
  let canvas;
  try{
   await bitmap.decode();
   if(token!==revision||!on())return;
   canvas=make('canvas');canvas.width=asset.w;canvas.height=asset.h;
   const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(bitmap,0,0);
   detection=WESLogoTrim.detect(context.getImageData(0,0,asset.w,asset.h));decoded=bitmap;
  }catch{if(token===revision)detection={state:'error'}}
  finally{if(canvas)canvas.width=canvas.height=1;if(token===revision&&on())previewCrop()}
 }
 function previewCrop(){
  crop=null;
  if(detection?.state==='detected'){
   const {w,h}=source,value=Math.max(0,Math.min(96,Math.round(Number(padding.value)||0)));
   const bounds=WESLogoTrim.padded(detection,w,h,value);
   if(bounds.w<w||bounds.h<h){
    crop=bounds;
    const scale=Math.min(1,660/Math.max(crop.w,crop.h));
    result.width=Math.max(1,Math.round(crop.w*scale));result.height=Math.max(1,Math.round(crop.h*scale));
    result.getContext('2d').drawImage(decoded,crop.x,crop.y,crop.w,crop.h,0,0,result.width,result.height);
    for(const [key,n] of Object.entries({left:crop.x/w,top:crop.y/h,width:crop.w/w,height:crop.h/h}))guide.style[key]=(n*100)+'%';
   }
  }
  paint();
 }
 function paint(){
  original.hidden=!source;preview.hidden=guide.hidden=!crop;
  padding.disabled=working||detection?.state!=='detected';download.disabled=save.disabled=working||list.disabled||!crop;
  const kind=detection?.state;
  const border=detection?.background==='transparent'?tr('透明边缘','Transparent margin','Marge transparente'):tr('近白边缘','Near-white margin','Marge presque blanche');
  status.textContent=message==='saved'?tr('已保存新副本。','New copy saved.','Nouvelle copie enregistrée.'):
   message==='error'?tr('无法输出，请检查素材库空间或重试下载。','Could not save. Check library capacity or retry the download.','Impossible d’enregistrer. Vérifiez la capacité ou réessayez le téléchargement.'):
   working?tr('正在输出…','Exporting…','Export en cours…'):
   !source?tr('先添加并选择一张素材。','Add and choose an image first.','Ajoutez et choisissez une image.'):
   !kind?tr('正在识别边缘…','Detecting margins…','Détection des marges…'):
   kind==='empty'?tr('未发现可保留的主体。','No visible subject found.','Aucun sujet visible.'):
   kind==='error'?tr('无法读取图片，请重新选择素材。','Could not read the image. Choose a different asset.','Impossible de lire l’image. Choisissez un autre fichier.'):
   kind==='unsupported'?tr('未识别出透明或近白边缘，可使用手动裁切。','No transparent or near-white margins detected. Use manual crop for this image.','Aucune marge transparente ou presque blanche détectée. Utilisez le recadrage manuel.'):
   crop?`${border} · ${source.w} × ${source.h} → ${crop.w} × ${crop.h} px`:
   tr('当前边距保留后无需修剪。','No trim needed at the current padding.','Aucun recadrage nécessaire avec cette marge.');
 }
 async function exportPng(toLibrary){
  if(working||!crop||!on()||list.disabled)return;
  const token=revision,sourceDraft=draft,output=make('canvas');
  const name=source.name.replace(/\.[^.]+$/,'').slice(0,233)+'-trimmed.png';
  working=true;message='';paint();
  try{
   output.width=crop.w;output.height=crop.h;
   output.getContext('2d').drawImage(decoded,crop.x,crop.y,crop.w,crop.h,0,0,crop.w,crop.h);
   const blob=await new Promise((resolve,reject)=>output.toBlob(value=>value?resolve(value):reject(new Error('PNG encoding failed')),'image/png'));
   if(token!==revision||!on()||current()?.id!==source.id||active()?.id!==sourceDraft)return;
   if(toLibrary){await WESSaveRenderedAsset(blob,name,sourceDraft);if(on())message='saved'}
   else{
    const url=URL.createObjectURL(blob),link=make('a');
    link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   }
  }catch{if(token===revision)message='error'}
  finally{output.width=output.height=1;working=false;refresh()}
 }
 padding.addEventListener('input',()=>{message='';previewCrop()});
 padding.addEventListener('change',()=>padding.value=String(Math.max(0,Math.min(96,Math.round(Number(padding.value)||0)))));
 list.addEventListener('change',refresh);
 new MutationObserver(refresh).observe(list,{childList:true,attributes:true,attributeFilter:['disabled']});
 new MutationObserver(refresh).observe(quick,{attributes:true,attributeFilter:['open','data-mode']});
 function localize(){labels.forEach(update=>update());refresh()}
 el('uiLanguage').addEventListener('change',localize);
 localize();
})();
