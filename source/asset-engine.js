/* Local visual asset planning. No network, no article mutation. */
const WESAssets=(()=>{
 const MAX_ITEMS=30, MAX_BYTES=40*1024*1024, MAX_FILE=12*1024*1024, MAX_PIXELS=16000000, MAX_HEIGHT=16000;
 const mime=['image/png','image/jpeg','image/webp'];
 const rights=['unknown','internal','cleared'];
 function rasterMime(bytes){
  if([137,80,78,71,13,10,26,10].every((value,index)=>bytes[index]===value))return 'image/png';
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if([82,73,70,70].every((value,index)=>bytes[index]===value)&&
     [87,69,66,80].every((value,index)=>bytes[index+8]===value))return 'image/webp';
  return null;
 }
 function normalizeStoredImage(asset){
  const prefix='data:'+asset.mime+';base64,';
  if(typeof asset.data!=='string'||!asset.data.startsWith(prefix))throw Error('Invalid image data / 图片数据无效');
  const header=asset.data.slice(prefix.length,prefix.length+16);
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(header)||header.length%4)throw Error('Invalid base64 image / 图片数据无效');
  const actual=rasterMime(Uint8Array.from(atob(header),c=>c.charCodeAt(0)));
  if(!actual)throw Error('Unsupported image encoding / 无法识别图片格式：'+asset.name);
  if(actual===asset.mime)return asset;
  return {...asset,mime:actual,data:'data:'+actual+';base64,'+asset.data.slice(prefix.length)};
 }
 // Observed WeChat counterexample: 32×24 RGB PNG, 93 bytes. This is a
 // WES advisory heuristic, not a platform limit or a PNG format rejection.
 function tinyImageRisk(a){return !!a&&Number.isInteger(a.w)&&Number.isInteger(a.h)&&a.w>0&&a.h>0&&a.w<=32&&a.h<=32}
 function compatibleSize(a){dimensions(a.w,a.h);const scale=tinyImageRisk(a)?320/Math.max(a.w,a.h):1;return dimensions(Math.max(1,Math.round(a.w*scale)),Math.max(1,Math.round(a.h*scale)))}
 function dimensions(w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>MAX_PIXELS)throw Error('图片尺寸超出安全限制');return {w,h,ratio:w/h}}
 function plan(items,width){if(!Number.isInteger(width)||width<320||width>2160)throw Error('输出宽度须为 320–2160px 的整数');if(!items.length||items.length>MAX_ITEMS)throw Error('请选择 1–30 张图片');let y=0;const rows=items.map(a=>{dimensions(a.w,a.h);const h=Math.max(1,Math.round(a.h*width/a.w));const r={id:a.id,x:0,y,w:width,h,upscale:width>a.w};y+=h;return r});if(y>MAX_HEIGHT||width*y>MAX_PIXELS)throw Error('拼接结果超出安全画布限制，请减少图片或降低宽度');return {width,height:y,rows}}
 function crop(w,h,ratio){dimensions(w,h);if(!Number.isFinite(ratio)||ratio<=0)throw Error('无效比例');const cw=Math.min(w,h*ratio),ch=cw/ratio;return {x:(w-cw)/2,y:(h-ch)/2,w:cw,h:ch}}
 function validateMeta(a){if(!a||typeof a!=='object'||!mime.includes(a.mime)||typeof a.name!=='string'||!a.name||a.name.length>250)throw Error('不支持的图片记录');dimensions(a.w,a.h);if(!Number.isInteger(a.bytes)||a.bytes<1||a.bytes>MAX_FILE)throw Error('图片文件大小超限');if(!rights.includes(a.rights))throw Error('无效授权状态');for(const k of ['source','note','placement'])if(typeof a[k]!=='string'||a[k].length>4000)throw Error('素材信息过长或无效');return a}
 function validateCapacity(items){if(items.length>MAX_ITEMS||items.reduce((n,a)=>n+a.bytes,0)>MAX_BYTES)throw Error('素材库上限 30 张 / 40 MB 原文件');return true}
 function edge(a,b){if(a.length!==b.length||a.length%4)throw Error('边缘尺寸不一致');let count=0;for(let i=0;i<a.length;i+=4){if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])count++}return {differentPixels:count,totalPixels:a.length/4,exact:count===0}}
 return Object.freeze({MAX_ITEMS,MAX_BYTES,MAX_FILE,MAX_PIXELS,MAX_HEIGHT,mime,rights,rasterMime,normalizeStoredImage,tinyImageRisk,compatibleSize,dimensions,plan,crop,validateMeta,validateCapacity,edge});
})();if(typeof module!=='undefined'&&module.exports)module.exports=WESAssets;
