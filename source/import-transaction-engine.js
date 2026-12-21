/* validated block-level insertion/replacement, preserving stable IDs and article metadata. */
const WESImportTransaction=(()=>{
 function merge(old,incoming,action,make){if(old.locked)throw Error('Source Lock / 原文已锁定');if(!['insert','replace'].includes(action))throw Error('Invalid import action');const a=WESDrafts.state(old),b=WESDrafts.state(incoming),al=a.body.split('\n'),bl=b.body.split('\n');if(!a.blockIds)throw Error('Stable block IDs missing');const replace=action==='replace',at=replace||!a.body?0:Math.max(0,Math.min(al.length,a.selected+1)),before=replace||!a.body?[]:al.slice(0,at),after=replace||!a.body?[]:al.slice(at),body=[...before,...bl,...after].join('\n');WESSafeImport.validateBody(body);const offset=before.length,ids=[...(before.length?a.blockIds.slice(0,at):[]),...bl.map(make),...(after.length?a.blockIds.slice(at):[])];const remap=(x,y)=>{const o={};if(!replace&&a.body)for(const [i,v] of Object.entries(x||{}))o[+i<at?+i:+i+bl.length]=v;for(const [i,v] of Object.entries(y||{}))o[+i+offset]=v;return o};const blocks=remap(a.style?.blocks,b.style?.blocks);let leading=replace?0:a.style?.leading||0;if(b.style?.leading){let p=before.length-1;while(p>=0&&!before[p])p--;if(p<0)leading+=b.style.leading;else blocks[p]={...blocks[p],rules:(blocks[p]?.rules||0)+b.style.leading};}const inline=remap(a.inlineMarks,b.inlineMarks);const s={...a,body,blockIds:ids,roles:remap(a.roles,b.roles),marks:remap(a.marks,b.marks),selected:offset,style:a.style||b.style?{global:a.style?.global||{},blocks,leading}:null};delete s.inlineVersion;delete s.inlineMarks;if(Object.keys(inline).length){s.inlineVersion=1;s.inlineMarks=inline;}if(a.assetAnchors)s.assetAnchors=a.assetAnchors.map(r=>r.status==='placed'&&!ids.includes(r.blockId)?{...r,blockId:null,status:'unresolved'}:r);return WESDrafts.state(s);}
 // Only apply review edits whose paragraph position can be kept without guessing.
 function reviewBody(source,body){
  WESSafeImport.validateBody(body);
  if(body===source.body)return source;
  const hasStructure=source.style||source.media?.length||
   Object.keys(source.roles).length||Object.keys(source.marks).length||Object.keys(source.inlineMarks||{}).length;
  if(!hasStructure)return {...source,body};

  const before=source.body.split('\n'),after=body.split('\n');
  if(before.length!==after.length)throw Error('Import review changed the paragraph structure');
  const changed=before.flatMap((line,index)=>line===after[index]?[]:[index]);
  const [index]=changed;
  if(changed.length!==1||source.style?.blocks?.[index]?.tableRow||
      (!after[index].trim()&&source.media?.some(ref=>ref.line===index))){
   throw Error('Import review changed a table, image anchor or multiple paragraphs');
  }
  const marks={...source.marks},inlineMarks={...source.inlineMarks};
  if(marks[index]){
   const ranges=WESSelection.rebase(before[index],after[index],marks[index]);
   if(ranges.length)marks[index]=ranges;
   else delete marks[index];
  }
  if(inlineMarks[index]){
   const ranges=WESRich.rebase(before[index],after[index],inlineMarks[index]);
   if(Object.keys(ranges).length)inlineMarks[index]=ranges;
   else delete inlineMarks[index];
  }
  return {...source,body,marks,inlineMarks};
 }
 return {merge,reviewBody};})();
