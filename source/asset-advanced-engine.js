/* Source-preserving crop and segment geometry. */
const WESAssetAdvanced=(()=>{
 function crop(w,h,r,fx=.5,fy=.5){const p=WESAssets.crop(w,h,r);if(![fx,fy].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error('取景位置无效');return {...p,x:(w-p.w)*fx,y:(h-p.h)*fy}}
 function segments(items,width,maxH){if(!Number.isInteger(width)||width<320||width>2160||!Number.isInteger(maxH)||maxH<320||maxH>WESAssets.MAX_HEIGHT)throw Error('输出宽度或分段高度无效');if(!items.length||items.length>WESAssets.MAX_ITEMS)throw Error('请选择素材');const cap=Math.min(maxH,Math.floor(WESAssets.MAX_PIXELS/width));const out=[];let chunk=[],height=0;for(const a of items){WESAssets.dimensions(a.w,a.h);const h=Math.max(1,Math.round(a.h*width/a.w));if(h>cap)throw Error('单张素材超过分段高度：'+a.name+'。提高分段高度或降低输出宽度。');if(height+h>cap){out.push(WESAssets.plan(chunk,width));chunk=[];height=0}chunk.push(a);height+=h}if(chunk.length)out.push(WESAssets.plan(chunk,width));return out}
 function validateGroups(groups,{deferImageData=false}={}){
  if(!groups||typeof groups!=='object'||Array.isArray(groups))throw Error('无效素材库');
  const all=[];
  for(const [id,group] of Object.entries(groups)){
   if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!group||typeof group.name!=='string'||!Array.isArray(group.assets))throw Error('无效素材分组');
   for(const asset of group.assets){
    WESAssets.validateMeta(asset);
    if(typeof asset.id!=='string')throw Error('无效素材 ID');
    if(!deferImageData&&(typeof asset.data!=='string'||!asset.data.startsWith('data:'+asset.mime+';base64,')))throw Error('无效图片内容');
    all.push(asset);
   }
  }
  WESAssets.validateCapacity(all);
  return groups;
 }
 return {crop,segments,validateGroups};
})();if(typeof module!=='undefined'&&module.exports)module.exports=WESAssetAdvanced;
