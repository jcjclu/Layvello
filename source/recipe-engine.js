const WESRecipes=(()=>{
'use strict';
const T=typeof module==='object'&&module.exports?require('./template-engine.js'):WESTemplates,S=typeof module==='object'&&module.exports?require('./style-engine.js'):WESStyle,D=typeof module==='object'&&module.exports?require('./draft-engine.js'):WESDrafts,W=typeof module==='object'&&module.exports?require('./studio-engine.js'):WES;
const SCHEMA='wes-article-recipe-v1', MAX=500000;
const clone=x=>JSON.parse(JSON.stringify(x));
function fail(s){throw Error(s)}
function obj(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x))}
function keys(x,allowed){if(!obj(x)||Object.keys(x).some(k=>!allowed.includes(k)))fail('Unknown or invalid record fields');}
function str(x,max=200){if(typeof x!=='string'||!x.trim()||x.length>max||/[\u0000-\u001f\u007f]/.test(x))fail('Invalid bounded text');return x;}
function id(x){if(typeof x!=='string'||! /^[A-Za-z0-9_-]{1,100}$/.test(x))fail('Invalid ID');return x;}
function validate(x){keys(x,['schema','id','version','name','brand','language','mode','source','approval','compatibility','preset','fields','components','slots','notes']);
 if(x.schema!==SCHEMA||!['0.1.0-draft','0.2.0-draft'].includes(x.version)||x.approval!=='Draft'||!['E5.14.1-validation-only','T0.2-dev-native-mapping'].includes(x.compatibility))fail('Unsupported version or status');
 id(x.id);str(x.name,80);str(x.brand,80);if(!['zh','en','fr','mul'].includes(x.language)||!['Editorial','Hybrid','Visual Story','Video-led'].includes(x.mode))fail('Invalid category');
 keys(x.source,['kind','reference','benchmarks']);if(!['notion-proposal-reconstruction','trial-kit-html-extraction','local-custom-scaffold','generic-editorial-scaffold'].includes(x.source.kind)||!Array.isArray(x.source.benchmarks)||x.source.benchmarks.length>20)fail('Invalid source');str(x.source.reference,500);x.source.benchmarks.forEach(v=>str(v,120));str(x.notes,1000);
 keys(x.preset,['id','name','base','global']);if(x.preset.id!==x.id)fail('Preset ID mismatch');const preset=T.record(x.preset);
 if(!Array.isArray(x.fields)||!Array.isArray(x.components)||!Array.isArray(x.slots)||x.fields.length>100||x.components.length>100||x.slots.length>100)fail('Invalid record lists');
 const fields=new Set();for(const f of x.fields){keys(f,['id','label','required','sourceText','defaultText']);id(f.id);str(f.label,150);if(f.sourceText!==undefined)str(f.sourceText,500);if(f.defaultText!==undefined){str(f.defaultText,f.id==='title'?64:f.id==='digest'?120:5000);if(f.defaultText!==f.sourceText)fail('Default/source mismatch');}if(fields.has(f.id)||typeof f.required!=='boolean')fail('Invalid/duplicate field');fields.add(f.id);}
 if(!fields.has('title')||!fields.has('digest')||!x.fields.find(f=>f.id==='title').required)fail('Metadata fields required');
 const comps=new Set(),used=new Set(['title','digest']);for(const c of x.components){keys(c,['id','kind','field','role','style']);id(c.id);if(comps.has(c.id)||!fields.has(c.field)||used.has(c.field)||!['body','heading','bold','quote'].includes(c.role))fail('Invalid component or field reference');str(c.kind,80);comps.add(c.id);used.add(c.field);if(c.style!==undefined){keys(c.style,[...S.roleFields,'rules']);S.validate({global:{},blocks:{0:c.style},leading:0},'x');}}
 if(used.size!==fields.size||!x.components.some(c=>x.fields.find(f=>f.id===c.field).required))fail('Unused fields or no required body');
 const slots=new Set();for(const m of x.slots){keys(m,['id','type','label','after','required','delivery']);id(m.id);if(slots.has(m.id)||!['image','video','qr','gif'].includes(m.type)||!(m.after==='metadata'||comps.has(m.after))||typeof m.required!=='boolean'||m.delivery!=='manual')fail('Invalid media slot');str(m.label,180);slots.add(m.id);}
 return {...clone(x),preset};}
function parse(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX)fail('Recipe too large');return validate(JSON.parse(raw));}
function nativeStyle(recipe){return T.library({schema:'wes-templates-v1',templates:[validate(recipe).preset]});}
function compile(recipe,values={},opts={}){const r=validate(recipe);if(!obj(values)||Object.keys(values).some(k=>!r.fields.some(f=>f.id===k)))fail('Unknown field');const unresolved=[],rows=[],roles={},blocks={},ids=[],anchorByComponent=new Map();const get=f=>{if(Object.hasOwn(values,f.id)){const v=values[f.id];if(v===''){if(f.required)fail('Required empty: '+f.id);return null;}return str(v, f.id==='title'?64:f.id==='digest'?120:5000);}if(!f.required&&!opts.includeOptional)return null;if(f.defaultText!==undefined)return f.defaultText;unresolved.push(f.id);const prefix={zh:'待填写：',en:'To fill: ',fr:'À remplir : ',mul:'待填写：'}[r.language];return '【'+prefix+f.label+'】';};const f=id=>r.fields.find(q=>q.id===id);const title=get(f('title')),digest=get(f('digest'))||'';for(const c of r.components){const text=get(f(c.field));if(text===null)continue;const i=rows.length;rows.push(text);ids.push(c.id);roles[i]=c.role;if(c.style)blocks[i]=clone(c.style);anchorByComponent.set(c.id,i);}
 const body=rows.join('\n');let state=D.state({title,digest,body,template:r.preset.base,roles,marks:{},locked:null,selected:0,blockIds:ids,style:{global:r.preset.global,blocks,leading:0}});
 const media=r.slots.map(m=>({...m,line:m.after==='metadata'?null:anchorByComponent.get(m.after)??null,anchorMissing:m.after!=='metadata'&&!anchorByComponent.has(m.after),status:'unfilled'}));return {state,media,unresolved,ready:false};}
function snapshot(recipe,values,opts){return {schema:7.2,...compile(recipe,values,opts).state};}
function applyStyleOnly(state,recipe){const out=T.apply(state,validate(recipe).preset,true);for(const k of Object.keys(state))if(!['style','template'].includes(k)){if(JSON.stringify(out[k])!==JSON.stringify(state[k]))fail(`Protected state ${k}`)};if(!W.assertLocked(state.locked,out.title,out.body,out.digest))fail('Source lock violation');D.state(out);return out;}
const professionalIds=Object.freeze(['GEN-T01','GEN-T02','GEN-T05']);
function professionalStyle(state,catalog,id){if(!professionalIds.includes(id))fail('Unknown professional template');const recipe=catalog.find(r=>r.id===id);if(!recipe)fail('Professional template unavailable');return applyStyleOnly(state,recipe);}
function mergeRecipes(existing,incoming){const a=existing.map(validate),b=incoming.map(validate),all=[...a];const ids=new Set(a.map(x=>x.id));if(ids.size!==a.length)fail('Duplicate existing ID');for(const r of b){if(ids.has(r.id))fail('Duplicate ID: explicit revision/duplicate required');ids.add(r.id);all.push(r);}return all;}
function preview(recipe,values={},opts={includeOptional:true}){const r=validate(recipe),{state,media}=compile(r,values,opts),render=W.render(state.body,state.template,state.roles,state.marks,state.style);const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+e(r.id+' '+r.name)+'</title><style>body{margin:0;background:#f0f3f6;color:#25354a;font-family:Arial,"Microsoft YaHei",sans-serif}main{width:min(100%,430px);margin:0 auto;background:#fff;box-sizing:border-box;padding:16px;overflow-wrap:anywhere}h1{font-size:23px;margin:12px 0}aside{font-size:12px;background:#e8f0fa;padding:12px;line-height:1.55;border-radius:6px}h2{font-size:15px;margin-top:24px}li{margin:8px 0}small{color:#53677e}article{margin-top:20px}</style></head><body><main><aside>PROTOTYPE · DRAFT / 未批准<br>'+e(r.id+' · '+r.mode)+'<br>来源：'+e(r.source.kind)+'；原生样式映射非像素级还原，不可直接发布。</aside><h1>'+e(state.title)+'</h1><small>'+e(state.digest)+'</small><article>'+render.html+'</article><h2>媒体交付槽位（不属于正文）</h2><ol>'+media.map(m=>'<li>'+e(m.type+' · '+m.label+' · '+(m.after==='metadata'?'文章起始位置（非自动封面）':m.after)+' · '+(m.required?'必需':'选填'))+'</li>').join('')+'</ol><aside>实际图片、GIF、视频及 QR 需审核并在微信后台单独上传；所有占位字段需替换。未验证真实微信兼容性。</aside></main></body></html>';}
const KEY='wes.article.recipes.v1',LIB='wes-article-recipe-library-v1';
function library(x){keys(x,['schema','recipes']);if(x.schema!==LIB||!Array.isArray(x.recipes)||x.recipes.length>50)fail('Invalid recipe library');const recipes=mergeRecipes([],x.recipes);if(new TextEncoder().encode(JSON.stringify(recipes)).length>2000000)fail('Recipe library too large');return {schema:LIB,recipes};}
function write(storage,next,expected){const val=JSON.stringify(library(next));if(storage.getItem(KEY)!==expected)fail('Recipe library changed in another window; export and reopen');storage.setItem(KEY,val);return val;}
// Capture a new content-free scaffold. The source draft's stable IDs are only
// used to resolve positions, never written to the reusable recipe.
function capture(state,name,newId,{mediaPlan=[],language='mul'}={}){
 const x=D.state(state),lines=x.body.split('\n'),rows=lines.map((text,i)=>({text,i})).filter(q=>q.text.trim());
 if(!rows.length||rows.length>98||x.style?.leading||Object.values(x.style?.blocks||{}).some(b=>b.tableRow))fail('Unsupported empty/long/table/leading-divider structure');
 if(!['zh','en','fr','mul'].includes(language))fail('Invalid language');
 const tr=(zh,en,fr)=>({zh,en,fr,mul:zh}[language]);
 const plan=D.mediaPlan(mediaPlan),fields=[{id:'title',label:tr('文章标题','Article title','Titre'),required:true},{id:'digest',label:tr('摘要','Summary','Résumé'),required:false}],components=[],anchorMap=new Map();
 const labels={body:tr('正文','Body','Texte'),heading:tr('小标题','Heading','Intertitre'),quote:tr('引用','Quote','Citation'),bold:tr('强调','Emphasis','Gras')};
 for(let i=0;i<rows.length;i++){
  const j=rows[i].i,id='block-'+(i+1),f='field-'+(i+1),role=x.roles[j]||'body';
  fields.push({id:f,label:labels[role]+' '+(i+1),required:true});
  const c={id,kind:'Paragraph',field:f,role};const st=x.style?.blocks?.[j];if(st)c.style=clone(st);components.push(c);
  if(x.blockIds)anchorMap.set(x.blockIds[j],id);
 }
 const types={image:tr('图片','Image','Image'),gif:'GIF',video:tr('视频','Video','Vidéo'),qr:tr('二维码','QR code','Code QR')};
 const slots=plan.flatMap((m,i)=>{
  const after=m.blockId===null?'metadata':anchorMap.get(m.blockId);
  if(!after)return []; // Detached or blank-block anchors cannot be guessed.
  return [{id:'media-'+(i+1),type:m.type,label:types[m.type]+' '+(i+1),after,required:m.required,delivery:'manual'}];
 });
 return validate({schema:SCHEMA,id:newId,version:'0.2.0-draft',name,brand:'Custom',language,mode:slots.length?'Hybrid':'Editorial',source:{kind:'local-custom-scaffold',reference:'Local text structure, typed styles and valid planned media positions only; no source content, marks, assets or links retained',benchmarks:[]},approval:'Draft',compatibility:'T0.2-dev-native-mapping',preset:{id:newId,name,base:x.template,global:x.style?.global||{}},fields,components,slots,notes:'User-created draft scaffold; all original content and asset references removed. Verify style and channel before reuse.'});
}

return Object.freeze({SCHEMA,KEY,LIB,validate,parse,nativeStyle,compile,snapshot,applyStyleOnly,professionalIds,professionalStyle,mergeRecipes,preview,library,write,capture});

})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESRecipes;
