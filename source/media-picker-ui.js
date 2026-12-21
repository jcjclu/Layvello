/* Shared local-image picker presentation; import remains in asset-ui. */
window.WESMediaPicker=(()=>{
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const make=(tag,label)=>{const n=document.createElement(tag);n.dataset.wesLiteral='';n.textContent=label;return n};
 function targetLabel(target){
  if(target.blockId===null)return tr('插入位置：文章开头','Position: start of article','Position : début de l’article');
  const i=target.ids.indexOf(target.blockId),line=WESVisual.lines(target.body)[i]||'';
  const excerpt=line.length>72?line.slice(0,72)+'…':line;
  return tr('插入位置：第 '+(i+1)+' 段后 · ','Position: after paragraph '+(i+1)+' · ','Position : après le paragraphe '+(i+1)+' · ')+excerpt;
 }
 const stale=()=>tr('稿件或插入位置已变化。请关闭后重新选择位置；导入的图片仍保留在原草稿素材库。','The draft or target changed. Close and choose a position again; imported images remain in their original draft library.','Le brouillon ou la position a changé. Fermez puis choisissez de nouveau ; les images importées restent dans leur médiathèque d’origine.');
 const limits=()=>tr('PNG、JPEG、WebP · 每张最多 '+fileLimit()+'、'+WESAssets.MAX_PIXELS/1000000+' MP','PNG, JPEG, WebP · Up to '+fileLimit()+' and '+WESAssets.MAX_PIXELS/1000000+' MP each','PNG, JPEG, WebP · '+fileLimit()+' et '+WESAssets.MAX_PIXELS/1000000+' Mpx max. par image');
 const busy=()=>tr('正在读取本地图片…','Reading local images…','Lecture des images locales…');
 const retained=()=>tr('图片已加入素材库；取消不会删除原图或已导入素材。','Images added to your library. Cancel keeps the imported copies.','Images ajoutées à la médiathèque. Annuler conserve les copies importées.');
  const fileLimit=()=>`${WESAssets.MAX_FILE/1048576} ${tr('MiB','MiB','Mio')}`;
  function showImportError(pickerError,error){
    const issue=error.imageLimit;
    if(!issue){pickerError.textContent=error.message;return;}
    const {name,bytes,w,h}=issue;
    const number=new Intl.NumberFormat(WESLocale.language,{maximumFractionDigits:2});
    const unit=tr('MiB','MiB','Mio');
    const rawSize=`${number.format(bytes)} ${tr('字节','bytes','octets')}`;
    const size=bytes>=1048576?`${number.format(bytes/1048576)} ${unit} (${rawSize})`:rawSize;
    const isPixels=issue.kind==='pixels';
    pickerError.replaceChildren(
      make('strong',isPixels?tr('图片像素超过上限','Image exceeds the pixel limit','L’image dépasse la limite de pixels'):tr('图片文件大小超过上限','Image exceeds the file size limit','Le fichier dépasse la taille maximale')),
      make('p',isPixels?`${name} · ${w} × ${h} px · ${size}`:`${name} · ${size}`)
    );
    if(isPixels){
      const scale=Math.sqrt(WESAssets.MAX_PIXELS/(w*h));
      const suggested=`${Math.max(1,Math.floor(w*scale))} × ${Math.max(1,Math.floor(h*scale))} px`;
      const cap=number.format(WESAssets.MAX_PIXELS);
      pickerError.append(make('p',tr(
        `单张上限 ${cap} 像素。请按比例缩小到 ${suggested} 或更小，再重新选择这批图片。`,
        `Limit: ${cap} pixels per image. Resize to ${suggested} or smaller, then select the batch again.`,
        `Limite de ${cap} pixels par image. Réduisez à ${suggested} ou moins, puis resélectionnez les fichiers.`)));
    }else{
      pickerError.append(make('p',tr(
        `单张上限 ${fileLimit()}。请压缩或重新导出，再重新选择这批图片。`,
        `Limit: ${fileLimit()} per image. Compress or re-export the file, then select the batch again.`,
        `Limite de ${fileLimit()} par image. Compressez ou réexportez le fichier, puis resélectionnez les fichiers.`)));
    }
  }
 const storageWarning=()=>window.WESAssetBackupState?.()==='unavailable'?tr('图片尚未写入本地数据库。请先从图片工作台备份素材，勿关闭应用。','Images have not been saved to the local database. Back up the assets in the image workspace before closing the app.','Les images ne sont pas enregistrées dans la base locale. Sauvegardez-les dans l’espace médias avant de fermer l’application.'):null;
 function tinyAdvisory(assets){
  const risky=assets.filter(WESAssets.tinyImageRisk);
  if(!risky.length)return '';
  const params=risky.length===1?`${risky[0].w} × ${risky[0].h} px · ${risky[0].bytes} ${tr('字节','bytes','octets')}`:`${risky.length} ${tr('张极小图片','tiny images','très petites images')}`;
  return params+' · '+tr('微信可能无法解析极小图片；可继续，交付时可下载放大 PNG 副本。','WeChat may fail to parse tiny images. Continue if desired; an enlarged PNG copy is available at delivery.','WeChat peut échouer à lire les très petites images. Vous pouvez continuer et télécharger une copie PNG agrandie à la livraison.');
 }
 function riskLabel(node,assets){const label=tinyAdvisory(assets);if(node.textContent!==label)node.textContent=label;if(node.hidden!==!label)node.hidden=!label}
 async function compatibilityPng(asset){
  const source=WESAssets.normalizeStoredImage(asset),image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('decode'));image.src=source.data});
  if(image.naturalWidth!==asset.w||image.naturalHeight!==asset.h)throw Error('dimensions');
  const {w,h}=WESAssets.compatibleSize(asset),canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;const context=canvas.getContext('2d');if(!context)throw Error('canvas');
  context.imageSmoothingEnabled=false;context.drawImage(image,0,0,w,h);
  const data=canvas.toDataURL('image/png');if(!data.startsWith('data:image/png;base64,')||data.length<40)throw Error('encode');
  return {data,w,h,mime:'image/png'};
 }
 return {targetLabel,stale,limits,busy,retained,storageWarning,showImportError,tinyAdvisory,riskLabel,compatibilityPng};
})();
