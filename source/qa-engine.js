/* Publication QA is local and advisory; no approval or publication actions. */
const WESQA=(()=>{
 const ITEMS=Object.freeze([
  ['source','已核对最终正文、标题与原始来源'],
  ['approval','已取得本篇所需的内部及外部批准'],
  ['assets','已确认图片、Logo、肖像及其他素材使用权限（或无素材）'],
  ['links','已核对外链、二维码及平台使用要求（或无链接）'],
  ['mobile','已在微信手机端预览本版本']
 ]);
 const modes=['standard','pr','locked-pr'];
 const TINY_IMAGE_WARNING='极小尺寸图片可能无法被微信解析 / Tiny images may fail WeChat parsing: ';
 const PRE=Object.freeze(['source','assets','links']),POST=Object.freeze(['approval','mobile']);
 const cache=new WeakMap();
 function imageToken(a){const data=a.data||'',old=cache.get(a);if(old&&old.data===data)return old.token;let x=2166136261,y=5381;for(let i=0;i<data.length;i++){const c=data.charCodeAt(i);x=Math.imul(x^c,16777619);y=Math.imul(y,33)^c;}const token=[data.length,x>>>0,y>>>0];cache.set(a,{data,token});return token;}
 function mediaSignature(assets=[]){return assets.map(a=>[a.id,a.name,a.mime,a.bytes,a.w,a.h,a.rights,a.source,a.note,a.placement,a.anchor||null,imageToken(a)]);}
 const count=s=>String(s).length; // conservative UTF-16 count, not a claim about WeChat counting algorithm
 function recommendMode(state){return ['classic','newsroom'].includes(state.template)?'pr':'standard';}
 function signature(id,s,mode,media=[]){return JSON.stringify([id,s.title,s.digest,s.body,s.template,s.roles,s.marks,s.inlineMarks||{},s.style||null,s.locked,s.blockIds||[],s.assetAnchors||[],s.metrics||[],mode,media]);}
 function evaluate({state:s,mode,checks={},renderValid=true,pending=false,media=null}){
  const blocks=[],warnings=[];const title=count(s.title),digest=count(s.digest),body=count(s.body)+count((s.metrics||[]).flatMap(c=>c.groups.flatMap(g=>[g.intro,...g.cards.flatMap(c=>[c.label,c.value,c.desc]),g.note])).join(''));
  if(/【(?:待填写：|To fill: |À remplir : )[^】]*】/.test([s.title,s.digest,s.body].join('\n')))blocks.push('模板占位字段尚未替换 / Unresolved template fields');
  if(!s.title.trim())blocks.push('缺少标题');if(!s.body.trim()&&!s.metrics?.length)blocks.push('缺少正文');
  if(title>64)blocks.push('标题超过本工具参考上限 64 字符');if(digest>120)blocks.push('摘要超过本工具参考上限 120 字符');
  if(!s.digest.trim())warnings.push('摘要为空：可按实际发布要求填写');
  if(!modes.includes(mode))blocks.push('内容类型未确认');
  if(s.locked&&(s.title!==s.locked.title||s.body!==s.locked.body||(Object.hasOwn(s.locked,'digest')&&s.digest!==s.locked.digest)))blocks.push('原文锁定快照不一致');
  if(mode==='locked-pr'&&!s.locked)blocks.push('此内容类型需要先锁定原文');
  if(!renderValid)blocks.push('富文本序列化与原文不一致');
  if(pending)blocks.push('存在未应用的段落文字修改');
  if(media){if(!media.available)blocks.push('素材库未就绪 / Asset library not ready');if(media.missing)blocks.push('缺失关联图片 / Missing linked images: '+media.missing);if(media.unplaced)warnings.push('待定位图片 / Unplaced images: '+media.unplaced);if(media.tinyImages)warnings.push(TINY_IMAGE_WARNING+media.tinyImages);if(media.unknownRights)warnings.push('图片权限待人工核实 / Verify image rights: '+media.unknownRights);}
  const missing=ITEMS.filter(([id])=>checks[id]!==true).map(([id,label])=>({id,label}));
  if(/https?:\/\/|二维码|QR code/i.test(s.body))warnings.push('检测到链接或二维码相关文字：需人工检查，不代表通过平台审核');
  if(s.locked)warnings.push('Source Lock 仅验证本地快照，不证明原文已获批准；'+(Object.hasOwn(s.locked,'digest')?'摘要也已锁定':'旧版快照未锁定摘要'));
  const exportMissing=missing.filter(x=>PRE.includes(x.id)),publishMissing=missing.filter(x=>POST.includes(x.id)),exportReady=blocks.length===0,exportReviewed=exportReady&&exportMissing.length===0;
  return {exportReady,exportReviewed,publishReady:exportReviewed&&publishMissing.length===0,ready:exportReviewed&&publishMissing.length===0,blocks,warnings,missing,exportMissing,publishMissing,counts:{title,digest,body},checked:ITEMS.length-missing.length,total:ITEMS.length};
 }
 function report({state,mode,checks={},renderValid,pending,draftName,created,media}){const result=evaluate({state,mode,checks,renderValid,pending,media});return {schema:'wes-qa-2',created,draftName,title:state.title,template:state.template,mode,phaseSchema:'wes-qa-phases-v2',...(media?{media}:{}),sourceLocked:!!state.locked,checks:ITEMS.map(([id,label])=>({id,label,confirmed:checks[id]===true})),...result,disclaimer:'Local QA record only. No independent approval, WeChat verification or publication. Counts are UTF-16 reference counts. No full body or approval evidence included.'}}
 return Object.freeze({ITEMS,modes,PRE,POST,TINY_IMAGE_WARNING,mediaSignature,count,recommendMode,signature,evaluate,report});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESQA;
