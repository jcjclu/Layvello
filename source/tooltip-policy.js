/* App chrome only. Names remain accessible even when redundant tooltips are omitted. */
const WESTooltipPolicy=(()=>{
 const clean=s=>String(s||'').trim().replace(/\s+/g,' ').replace(/[·：:。.!！?？]+$/,'').toLowerCase();
 const same=(a,b)=>!!clean(a)&&clean(a)===clean(b);
 const shortcuts=/\b(?:ctrl|cmd|alt|shift|esc|enter)\b|⌘|⌥|⇧/i;
 function choose({title='',explicit='',label='',visible='',iconOnly=false,close=false,clipped=false,disabled=false,detail=false}={}){
  const supplied=String(explicit||title||'').trim(),name=String(label||supplied).trim();
  if(close&&!disabled&&!detail)return '';
  if(clipped&&supplied)return supplied;
  if(explicit&&!same(explicit,visible))return String(explicit).trim();
  if(iconOnly)return supplied||name;
  if(!supplied||same(supplied,visible))return '';
  if(disabled&&!same(supplied,label))return supplied;
  if(detail||shortcuts.test(supplied))return supplied;
  return '';
 }
 return Object.freeze({choose});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESTooltipPolicy;
