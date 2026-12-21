/* Two-image cover master with a square crop from the same pixels. */
(()=>{
 const el=id=>document.getElementById(id);
 const quick=el('imageQuickStudio'),list=el('assetList');
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const make=(tag,id)=>{const node=document.createElement(tag);node.dataset.wesLiteral='';if(id)node.id=id;return node};
 const labels=[];
 function label(node,words){labels.push(()=>node.textContent=tr(...words));return node}
 function button(id,words,action){const node=label(make('button',id),words);node.type='button';node.onclick=action;return node}
 function select(labelText,id){
  const field=make('label'),input=make('select',id);field.htmlFor=id;
  field.append(label(make('span'),labelText),input);input.addEventListener('change',()=>{invalidate();refresh()});
  return {field,input};
 }

 const width=1410,height=600,half=width/2,travel=width-height;
 const settings=make('section','coverLayoutSettings'),stage=make('section','coverLayoutStage');
 const heading=label(make('h3'),['双图封面拼版','Two-image cover layout','Montage avec deux images']);
 const instructions=label(make('p'),['选择左右两张素材，生成 1410 × 600 横版母图和 600 × 600 方形封面。','Choose left and right images to generate a 1410 × 600 master and a 600 × 600 square cover.','Choisissez deux images pour générer un montage de 1410 × 600 et une couverture carrée de 600 × 600.']);
 const left=select(['左侧素材','Left image','Image de gauche'],'coverLayoutLeft');
 const right=select(['右侧素材','Right image','Image de droite'],'coverLayoutRight');
 const swap=button('coverLayoutSwap',['交换左右','Swap sides','Inverser les images'],()=>{
  [left.input.value,right.input.value]=[right.input.value,left.input.value];invalidate();refresh();
 });
 const generate=button('coverLayoutGenerate',['生成封面','Generate covers','Générer les couvertures'],render);
 generate.className='primary';
 const status=make('p','coverLayoutStatus');status.setAttribute('role','status');
 const downloads=make('div');downloads.className='cover-layout-actions';
 const wideDownload=button('coverLayoutDownloadWide',['下载横版 PNG','Download wide PNG','Télécharger le PNG paysage'],()=>download(master,'cover-wide-1410x600.png'));
 const squareDownload=button('coverLayoutDownloadSquare',['下载方形 PNG','Download square PNG','Télécharger le PNG carré'],()=>download(square,'cover-square-600x600.png'));
 downloads.append(wideDownload,squareDownload);
 const positionLabel=make('label'),position=make('input','coverLayoutPosition');
 position.type='range';position.min=0;position.max=travel;position.step=1;position.value=travel/2;
 positionLabel.htmlFor=position.id;
 positionLabel.append(label(make('span'),['方形取景位置','Square crop position','Position du carré']),position);
 position.addEventListener('input',paintSquare);
 const disclaimer=label(make('p'),['横向拖动白框或使用滑杆选择方形导出范围。请在微信后台核对实际取景。','Drag the white frame sideways or use the slider to position the square. Check the final crop in WeChat.','Déplacez le cadre blanc ou utilisez le curseur pour cadrer le carré. Vérifiez le résultat dans WeChat.']);
 disclaimer.className='hint';
 settings.append(heading,instructions,left.field,right.field,swap,generate,positionLabel,status,downloads,disclaimer);
 const empty=label(make('p'),['先在右侧选择两张素材，再生成封面。','Choose two images, then generate covers.','Choisissez deux images, puis générez les couvertures.']);
 empty.className='hint';
 function canvas(w,h,id){const node=make('canvas',id);node.width=w;node.height=h;return node}
 const master=canvas(width,height,'coverLayoutWide'),square=canvas(height,height,'coverLayoutSquare');
 const guide=make('span','coverLayoutGuide');guide.className='cover-layout-guide';guide.setAttribute('aria-hidden','true');
 const preview=make('div','coverLayoutPreviews'),wideFrame=make('div');wideFrame.className='cover-layout-frame';
 wideFrame.append(master,guide);
 preview.append(label(make('h3'),['横版母图 · 2.35:1','Wide master · 2.35:1','Montage paysage · 2.35:1']),wideFrame,
  label(make('h3'),['方形封面 · 1:1','Square cover · 1:1','Couverture carrée · 1:1']),square);
 const sources=make('div','coverLayoutSources');sources.className='cover-layout-sources';
 const thumbnails=[
  ['coverLayoutSourceLeft',['左侧素材','Left image','Image de gauche']],
  ['coverLayoutSourceRight',['右侧素材','Right image','Image de droite']]
 ].map(([id,words])=>{
  const card=make('figure'),mat=make('div');mat.className='image-preview-mat';
  const image=make('img',id);mat.append(image);
  card.append(label(make('figcaption'),words),mat);sources.append(card);return image;
 });
 stage.append(sources,empty,preview);
 quick.querySelector('.image-quick-stage').append(stage);
 quick.querySelector('.image-quick-controls').prepend(settings);

 let draft,optionsKey,selection=[],ready=false,generating=false,error=false,revision=0,drag=null;
 const on=()=>quick.open&&quick.dataset.mode==='cover';
 function assets(){
  const available=WESPreviewAssets();
  return [left,right].map(({input})=>available.find(asset=>asset.id===input.value));
 }
 function invalidate(){
  endDrag();revision++;ready=false;generating=false;error=false;
 }
 function refresh(){
  const available=WESPreviewAssets(),currentDraft=active()?.id,key=JSON.stringify(available.map(({id,name})=>[id,name]));
  if(currentDraft!==draft){draft=currentDraft;optionsKey=null;left.input.value='';right.input.value='';position.value=travel/2;invalidate()}
  if(key!==optionsKey){
   optionsKey=key;
   const previous=[left.input.value,right.input.value],first=available[0]?.id;
   const chosenLeft=available.some(a=>a.id===previous[0])?previous[0]:first;
   const other=available.find(a=>a.id!==chosenLeft)?.id;
   for(const [{input},value] of [[left,chosenLeft],[right,available.some(a=>a.id===previous[1])?previous[1]:other]]){
    input.replaceChildren(...available.map(a=>new Option(a.name,a.id)));
    if(value)input.value=value;
   }
  }
  const next=assets();
  if(next.some((asset,i)=>asset?.id!==selection[i]?.id||asset?.data!==selection[i]?.data)){selection=next;invalidate()}
  const same=next[0]?.id===next[1]?.id,valid=available.length>=2&&!same&&!list.disabled;
  settings.hidden=stage.hidden=!on();
  preview.hidden=!ready;empty.hidden=ready;sources.hidden=ready||!next.some(Boolean);
  for(const [index,image] of thumbnails.entries()){
   const asset=next[index];image.closest('figure').hidden=!asset;
   if(asset){if(image.getAttribute('src')!==asset.data)image.src=asset.data;image.alt=asset.name}
   else image.removeAttribute('src');
  }
  left.input.disabled=right.input.disabled=available.length<2||list.disabled;
  generate.disabled=swap.disabled=!valid||generating;
  position.disabled=wideDownload.disabled=squareDownload.disabled=!ready||!valid;
  status.textContent=available.length<2?tr('请先在素材库添加至少两张图片。','Add at least two images to the library.','Ajoutez au moins deux images à la bibliothèque.'):
   same?tr('请选择两张不同的图片。','Choose two distinct images.','Choisissez deux images distinctes.'):
   generating?tr('正在生成…','Generating…','Génération…'):
   error?tr('无法生成封面。请重新选择图片后重试。','Could not generate the covers. Choose the images again and retry.','Impossible de générer les couvertures. Sélectionnez de nouveau les images.'):
   ready?tr('封面已生成。','Covers ready.','Couvertures prêtes.'):'';
 }
 function paintSquare(){
  if(!ready)return;
  const x=Number(position.value);
  square.getContext('2d').drawImage(master,x,0,height,height,0,0,height,height);
  guide.style.left=`${x/width*100}%`;
  position.setAttribute('aria-valuetext',`${x} px`);
 }
 function sourceX(event){
  const bounds=master.getBoundingClientRect();
  return (event.clientX-bounds.left)*width/bounds.width;
 }
 function endDrag(){
  if(!drag)return;
  const {pointerId}=drag;drag=null;guide.classList.remove('is-dragging');
  if(guide.hasPointerCapture(pointerId))guide.releasePointerCapture(pointerId);
 }
 guide.addEventListener('pointerdown',event=>{
  if(position.disabled||drag||!event.isPrimary||event.button!==0)return;
  event.preventDefault();
  const x=Number(position.value);
  drag={pointerId:event.pointerId,offset:sourceX(event)-x,start:x};
  guide.setPointerCapture(event.pointerId);guide.classList.add('is-dragging');
 });
 guide.addEventListener('pointermove',event=>{
  if(event.pointerId!==drag?.pointerId||!on()||position.disabled)return;
  position.value=Math.round(sourceX(event)-drag.offset);
  paintSquare();
 });
 guide.addEventListener('pointerup',event=>{if(event.pointerId===drag?.pointerId)endDrag()});
 guide.addEventListener('pointercancel',event=>{
  if(event.pointerId!==drag?.pointerId)return;
  position.value=drag.start;endDrag();paintSquare();
 });
 guide.addEventListener('lostpointercapture',event=>{if(event.pointerId===drag?.pointerId)endDrag()});
 async function render(){
  if(generate.disabled)return;
  const token=++revision,inputs=assets();
  generating=true;error=ready=false;refresh();
  try{
   const images=await Promise.all(inputs.map(async asset=>{const image=new Image();image.src=asset.data;await image.decode();return image}));
   if(token!==revision||!on())return;
   const ctx=master.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.imageSmoothingQuality='high';
   images.forEach((image,index)=>{
    const crop=WESAssets.crop(image.naturalWidth,image.naturalHeight,half/height);
    ctx.drawImage(image,crop.x,crop.y,crop.w,crop.h,index*half,0,half,height);
   });
   ready=true;paintSquare();
  }catch{if(token===revision)error=true}
  finally{if(token===revision){generating=false;refresh()}}
 }
 function download(canvas,name){
  if(!ready)return;
  const token=revision;
  canvas.toBlob(blob=>{
   if(token!==revision||!on())return;
   if(!blob){error=true;refresh();return}
   const url=URL.createObjectURL(blob),link=make('a');
   link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  },'image/png');
 }
 new MutationObserver(refresh).observe(list,{childList:true,attributes:true,attributeFilter:['disabled']});
 new MutationObserver(()=>{if(!on()){endDrag();if(generating)invalidate()}refresh()}).observe(quick,{attributes:true,attributeFilter:['open','data-mode']});
 quick.addEventListener('close',()=>{invalidate();position.value=travel/2;refresh()});
 function localize(){labels.forEach(update=>update());refresh()}
 el('uiLanguage').addEventListener('change',localize);
 localize();
})();
