/* Local draft model. No external dependencies or network. */
const WESDrafts=(()=>{
 const MAX_VERSIONS=20, MAX_DRAFTS=100, MAX_TEXT=300000, KEY='wes.phase07.library.v1';
 const own=(o,k)=>Object.hasOwn(o,k),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),copy=x=>JSON.parse(JSON.stringify(x));
 function fail(m){throw Error(m)}
 function str(x,name,max=MAX_TEXT){if(typeof x!=='string'||x.length>max)fail('无效或过长：'+name);return x}
 function state(s){if(!obj(s))fail('无效草稿数据');const title=str(s.title,'标题'),digest=str(s.digest,'摘要'),body=str(s.body,'正文');
 if(/[\r]/.test(title+digest+body)||/[\n]/.test(title))fail('文件含不兼容的换行；为保护原文，拒绝自动转换');
 if(!['standard','classic','newsroom','creative'].includes(s.template))fail('未知模板');
 const lines=body.split('\n'),roles={},marks={};if(!obj(s.roles)||!obj(s.marks))fail('无效段落样式');
 for(const [k,v] of Object.entries(s.roles)){if(!/^\d+$/.test(k)||String(Number(k))!==k||Number(k)>=lines.length||!['body','heading','bold','quote'].includes(v))fail('无效段落类型');roles[k]=v;}
 for(const [k,v] of Object.entries(s.marks)){if(!/^\d+$/.test(k)||String(Number(k))!==k||Number(k)>=lines.length||!Array.isArray(v)||v.some(r=>!Array.isArray(r)||r.length!==2||!r.every(Number.isInteger)||r[0]<0||r[1]>lines[Number(k)].length||r[0]>=r[1]))fail('无效加粗范围');marks[k]=v.map(r=>[...r]);}
 let locked=null;if(s.locked!==null){if(!obj(s.locked)||s.locked.title!==title||s.locked.body!==body)fail('锁定快照与原文不一致');locked={title,body};if(own(s.locked,'digest')){if(s.locked.digest!==digest)fail('锁定摘要不一致');locked.digest=digest;}}
 let selected=Number.isInteger(s.selected)&&s.selected>=0&&s.selected<lines.length?s.selected:0;
 const out={title,digest,body,roles,marks,locked,template:s.template,selected};if(s.style!=null)out.style=(typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js')).validate(s.style,body);if(own(s,'blockIds')){if(!Array.isArray(s.blockIds)||s.blockIds.length!==lines.length||s.blockIds.some(x=>typeof x!=='string'||! /^[A-Za-z0-9_-]{1,100}$/.test(x))||new Set(s.blockIds).size!==lines.length)fail('Invalid stable block IDs');out.blockIds=[...s.blockIds];}if(own(s,'inlineMarks')||own(s,'inlineVersion')){if(s.inlineVersion!==1)fail('Unsupported inline format version');const m=(typeof WESInline!=='undefined'?WESInline:require('./inline-engine.js')).validate(body,s.inlineMarks);if(Object.keys(m).length){const R=typeof WESRich!=='undefined'?WESRich:require('./rich-engine.js'),U=typeof WESUX!=='undefined'?WESUX:require('./ux-engine.js');for(const i of Object.keys(m))if(marks[i]?.length)R.fromLegacy(lines[i],U.normalize(marks[i],lines[i].length));out.inlineVersion=1;out.inlineMarks=m;}}if(own(s,'galleries')){const G=typeof WESGalleryModel!=='undefined'?WESGalleryModel:require('./gallery-model.js');const galleries=G.galleries(s.galleries);if(galleries.length)out.galleries=galleries;}if(own(s,'metrics')){const m=(typeof WESNativeMetrics!=='undefined'?WESNativeMetrics:require('./native-metrics.js')).validate(s.metrics);if(m.length){if(!out.blockIds)fail('Metrics need stable block IDs');out.metrics=m;}}if(own(s,'assetAnchors'))out.assetAnchors=(typeof WESAnchorLedger!=='undefined'?WESAnchorLedger:require('./anchor-ledger.js')).validate(out,s.assetAnchors);return out;}
 function timestamp(t){if(typeof t!=='string'||!Number.isFinite(Date.parse(t)))fail('无效时间');return t}
 function id(x){if(typeof x!=='string'||! /^[a-zA-Z0-9_-]{1,100}$/.test(x))fail('无效标识');return x}
 function version(v){if(!obj(v))fail('无效版本');return {id:id(v.id),label:str(v.label,'版本名称',150),created:timestamp(v.created),state:state(v.state),...(own(v,'mediaPlan')?{mediaPlan:mediaPlan(v.mediaPlan)}:{})}}
 // Optional positional instructions; stored separately from article text and preserved with new named versions.
 function mediaPlan(items){
  if(!Array.isArray(items)||items.length>100)fail('Invalid media plan');
  return items.map(m=>{
   if(!obj(m)||!['image','gif','video','qr'].includes(m.type)||typeof m.required!=='boolean')fail('Invalid media type');
   const label=str(m.label,'Media label',180);
   if(!label.trim()||/[\u0000-\u001f\u007f]/.test(label))fail('Invalid media label');
   return {type:m.type,label,required:m.required,blockId:m.blockId===null?null:id(m.blockId)};
  });
 }
 function draft(d){if(!obj(d)||!Array.isArray(d.versions)||d.versions.length>MAX_VERSIONS)fail('无效版本记录');const versions=d.versions.map(version);if(new Set(versions.map(v=>v.id)).size!==versions.length)fail('重复版本');return {id:id(d.id),name:str(d.name,'草稿名称',150),created:timestamp(d.created),updated:timestamp(d.updated),state:state(d.state),versions,...(own(d,'mediaPlan')?{mediaPlan:mediaPlan(d.mediaPlan)}:{})}}
 function hasRich(d){return !!d.state.inlineVersion||d.versions.some(v=>v.state.inlineVersion)}
 function hasMetrics(d){return !!d.state.metrics?.length||d.versions.some(v=>v.state.metrics?.length)}
 function library(l){if(!obj(l)||![4,7,8,9].includes(l.schema)||!Array.isArray(l.drafts)||l.drafts.length>MAX_DRAFTS)fail('不支持的草稿库');const drafts=l.drafts.map(draft);if(new Set(drafts.map(d=>d.id)).size!==drafts.length)fail('草稿 ID 重复');if(l.active!==null&&!drafts.some(d=>d.id===l.active))fail('当前草稿不存在');return {schema:drafts.some(hasMetrics)?9:drafts.some(hasRich)?8:7,active:l.active,drafts};}
 function empty(){return {schema:7,active:null,drafts:[]}}
 function makeDraft(name,s,uid,now){return draft({id:uid,name,created:now,updated:now,state:s,versions:[]})}
 function addVersion(d,label,uid,now){const v=version({id:uid,label,created:now,state:d.state,mediaPlan:d.mediaPlan||[]});return draft({...d,versions:[v,...d.versions].slice(0,MAX_VERSIONS)})}
 function canRestore(current,target){return !current.locked||(!!target.locked&&current.title===target.title&&current.body===target.body&&JSON.stringify(current.metrics||[])===JSON.stringify(target.metrics||[])&&(!own(current.locked,'digest')||(own(target.locked,'digest')&&current.digest===target.digest)))}
 function restoreVersion(d,vid,uid,now,label='恢复前备份'){const v=d.versions.find(x=>x.id===vid);if(!v)fail('版本不存在');if(!canRestore(d.state,v.state))fail('原文锁定：不能恢复会修改或解除锁定的版本');const safe=addVersion(d,label,uid,now);return draft({...safe,state:v.state,...(own(v,'mediaPlan')?{mediaPlan:v.mediaPlan}:{}),updated:now})}
 function backupKind(x){
  if(typeof x?.schema==='string'&&/^wes-workspace-v[0-9]+$/.test(x.schema))return 'workspace';
  if(x?.schema==='wes-folder-snapshot-v1')return 'verification';
  if((x?.version===1&&x.current)||[4,7,8,9,2,7.2,8.2,9.2].includes(x?.schema)||([4.1,8.1,9.1].includes(x?.schema)&&x.kind==='draft'))return 'draft';
  return 'unknown';
 }
 function parseImport(text){if(typeof text!=='string'||text.length>4500000)fail('备份太大（上限 4,500,000 字符）');let x;try{x=JSON.parse(text)}catch{fail('JSON 无法解析')};if(x?.version===1&&x.current){const S=typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js'),W=typeof WES!=='undefined'?WES:require('./studio-engine.js');const items=[x.current,...(Array.isArray(x.drafts)?x.drafts:[])];if(items.length>MAX_DRAFTS)fail('v0.1 草稿数过多');const time=new Date().toISOString();return {kind:'v01',drafts:items.map((d,i)=>makeDraft((i===0?'v0.1 当前工作稿 · ':'v0.1 命名稿 · ')+(d.title||'未命名').slice(0,100),S.migrate(d,W.presets),'legacy'+i,time))};}if(x?.schema===4||x?.schema===7||x?.schema===8||x?.schema===9)return {kind:'library',drafts:library(x).drafts};if(x?.schema===2||x?.schema===7.2||x?.schema===8.2||x?.schema===9.2)return {kind:'snapshot',state:state(x)};if([4.1,8.1,9.1].includes(x?.schema)&&x.kind==='draft')return {kind:'draft',draft:draft(x.draft)};fail('不支持的备份格式')}
 function write(storage,lib,expected){const raw=storage.getItem(KEY);if(raw!==expected)fail('检测到其他窗口修改草稿库。请先导出备份，再重新打开。');const json=JSON.stringify(library(lib));storage.setItem(KEY,json);return json}
 return Object.freeze({KEY,MAX_DRAFTS,MAX_VERSIONS,state,draft,mediaPlan,library,hasRich,hasMetrics,empty,makeDraft,addVersion,restoreVersion,canRestore,backupKind,parseImport,write,copy});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESDrafts;
