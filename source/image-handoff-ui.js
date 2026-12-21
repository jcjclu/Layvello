/* Export-only standalone images and optional manual placement markers. */
(()=>{
 const tr=(zh,en,fr)=>({zh,en,fr}[window.WESLocale?.language]||zh);
 const notice=$('qaImageNotice'),box=$('qaImageHandoff'),choice=$('qaImageMarkers'),label=$('qaImageMarkerLabel');

 function plan(state){
  const assets=window.WESPreviewAssets?.()||[];

  const delivery=WESDeliveryPlan.forArticle(state,assets);
  const ordered=new Map(delivery.rows.map(row=>[row.asset.id,row]));
  return {...delivery,assets,images:delivery.sequence.filter(entry=>entry.kind==='image').map(entry=>ordered.get(entry.id))};
 }

 function marker(number,asset){
  const n=number;
  return tr('【待替换图片 '+n+'：'+asset.name+'】','[Replace image '+n+': '+asset.name+']','[Remplacer image '+n+' : '+asset.name+']');
 }

 window.WESImageHandoffRefresh=()=>{
  const p=plan(snapshot());
  box.hidden=!p.assets.length&&!p.missing;
  choice.disabled=!p.images.length||!WESVisualAssets.available();
  if(choice.disabled)choice.checked=false;
  $('qaImageFallbackLabel').textContent=tr('兼容与补传','Compatibility & image recovery','Compatibilité et ajout d’images');
  notice.textContent=tr(
   '复制会带上已定位图片和图集。粘贴后请核对；若图片未带入，使用图片 ZIP 和下方清单补传。',
   'Copy includes placed images and galleries. Check the paste and use the image ZIP and checklist to replace missing images.',
   'La copie inclut les images placées et les galeries. Vérifiez le collage et utilisez le ZIP et la liste pour ajouter les images manquantes.'
  );
  label.textContent=tr(
   '改用编号占位复制独立插图（在微信中替换并删除标记）',
   'Use numbered placeholders for standalone images (replace them in WeChat)',
   'Utiliser des repères numérotés pour les images indépendantes (à remplacer dans WeChat)'
  );
 };

 window.WESImageHandoffPayload=(target,rendered,state,mode)=>{
  const p=plan(state),before=new Map(),after=new Map();
  if(!p.images.length)return {plain:rendered.plain,before,after};
  if(!WESVisualAssets.available())throw Error(tr('素材库未就绪，请重试。','Asset library not ready; try again.','Médiathèque indisponible ; réessayez.'));
  const blocks=Array.from(rendered.advanced?target.content.querySelectorAll('[data-wes-line]'):target.content.children);
  const slots=WESVisual.slots(state.body);
  if(blocks.length!==slots.length||!WES.validateRendered(rendered,document))throw Error(tr(
   '图片位置无法核对，请检查插图位置。','Image placement could not be verified. Check the image anchors.','Vérifiez les emplacements des images.'
  ));
  const nodes=new Map(slots.map((line,index)=>[line,blocks[index]])),tails=new Map();
  for(const {asset,number} of p.images){
   const {line,side}=asset.anchor,block=nodes.get(line);
   const isBefore=side==='before';
   const node=document.createElement(mode==='markers'?'p':'section');
   if(mode==='markers'){
    node.setAttribute('style','font-size:14px;line-height:1.6;color:#596f8a;text-align:left;margin:8px 0;');
    node.textContent=marker(number,asset);
    const markers=isBefore?before:after;
    if(!markers.has(line))markers.set(line,[]);
    markers.get(line).push(node.textContent);
   }else{
    const image=WESAssets.normalizeStoredImage(asset);
    node.setAttribute('style','box-sizing:border-box;max-width:100%;margin:12px 0;');
    node.innerHTML=WESGallery.imageMarkup({data:image.data,alt:image.name});
   }
   node.__wesDeliveryImage=side;
   if(isBefore)block.before(node);
   else{(tails.get(line)||block).after(node);tails.set(line,node);}
  }
  const plain=mode==='markers'?WESVisual.lines(state.body)
   .flatMap((line,index)=>[...(before.get(index)||[]),line,...(after.get(index)||[])]).join('\n'):rendered.plain;
  return {plain,before,after};
 };
 $('uiLanguage').addEventListener('change',()=>window.WESImageHandoffRefresh());
 window.WESImageHandoffRefresh();
})();
