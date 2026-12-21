/* T0.4: Version-pinned design kits and editable template revisions. */
const WESDesignKits=(()=>{
 'use strict';
 const S=typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js'),W=typeof WES!=='undefined'?WES:require('./studio-engine.js'),D=typeof WESDrafts!=='undefined'?WESDrafts:require('./draft-engine.js'),R=typeof WESRecipes!=='undefined'?WESRecipes:require('./recipe-engine.js');
 const KEY='wes.design.kits.v1',SCHEMA='wes-design-library-v1',MAX=2000000,roles=['body','heading','quote','bold'];
 const clone=x=>JSON.parse(JSON.stringify(x)),fail=x=>{throw Error(x)},plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 function keys(x,required,optional=[]){if(!plain(x)||Object.keys(x).some(k=>!required.includes(k)&&!optional.includes(k))||required.some(k=>!Object.hasOwn(x,k)))fail('Invalid design record');}
 function id(x){if(typeof x!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(x))fail('Invalid design ID');return x}
 function name(x){if(typeof x!=='string'||!x.trim()||x.length>80||/[\u0000-\u001f\u007f]/.test(x))fail('Invalid design name');return x.trim()}
 function stamp(x){if(typeof x!=='string'||!Number.isFinite(Date.parse(x))||x.length>40)fail('Invalid revision date');return x}
 const neutral={font:'sans',size:15,heading:20,quoteSize:15,line:1.75,letter:0.5,before:0,after:8,padding:12,align:'left',ink:'#333333',accent:'#365E8D',paper:'#FFFFFF',quote:'#EDF3F9',block:'#EDF3F9',method:'section',quoteMode:'panel'};
 function tokens(x){keys(x,['global','roleStyles']);if(!plain(x.global)||!plain(x.roleStyles)||Object.keys(x.roleStyles).some(r=>!roles.includes(r)))fail('Invalid design tokens');
  const g=S.validate({global:x.global,blocks:{},leading:0},'').global,roleStyles=S.roleStyles(x.roleStyles);
  if(Object.hasOwn(g,'roleStyles'))fail('Role styles must be stored separately in a design kit');
  if(Object.keys(g).length===0)fail('Design kit has no global tokens');
  return {global:g,roleStyles};
 }
 function empty(){return {schema:SCHEMA,kits:[{id:'KIT-NEUTRAL',name:'Neutral Editorial',revisions:[{n:1,created:'2026-12-05T00:00:00.000Z',tokens:tokens({global:neutral,roleStyles:{}})}]}],templates:[]}}
 function seq(xs,fn){if(!Array.isArray(xs)||xs.length<1||xs.length>20)fail('Revision limit (1–20)');return xs.map((r,i)=>{if(r.n!==i+1)fail('Invalid revision sequence');return fn(r)})}
 function library(x){keys(x,['schema','kits','templates']);if(x.schema!==SCHEMA||!Array.isArray(x.kits)||x.kits.length>30||!Array.isArray(x.templates)||x.templates.length>30)fail('Design library limit (30 kits / 30 templates)');
  const kits=x.kits.map(k=>{
   keys(k,['id','name','revisions']);
   const revisions=seq(k.revisions,r=>{
    keys(r,['n','created','tokens'],['label','archived']);
    if(Object.hasOwn(r,'archived')&&typeof r.archived!=='boolean')fail('Invalid revision archive status');
    return {n:r.n,created:stamp(r.created),tokens:tokens(r.tokens),...(Object.hasOwn(r,'label')?{label:name(r.label)}:{}),...(r.archived?{archived:true}:{})};
   });
   if(revisions.every(r=>r.archived))fail('Keep at least one active kit revision');
   return {id:id(k.id),name:name(k.name),revisions};
  });
  if(new Set(kits.map(k=>k.id)).size!==kits.length)fail('Duplicate kit ID');
  const templates=x.templates.map(t=>{keys(t,['id','name','revisions']);return {id:id(t.id),name:name(t.name),revisions:seq(t.revisions,r=>{keys(r,['n','created','source','kitId','kitRevision','overrides']);if(!kits.find(k=>k.id===r.kitId)?.revisions.some(v=>v.n===r.kitRevision))fail('Missing pinned design revision');if(!Array.isArray(r.overrides)||new Set(r.overrides).size!==r.overrides.length||r.overrides.some(k=>typeof k!=='string'||!Object.hasOwn(neutral,k)&&k!=='joinBackground'))fail('Invalid override keys');return {n:r.n,created:stamp(r.created),source:R.validate(r.source),kitId:r.kitId,kitRevision:r.kitRevision,overrides:[...r.overrides]}})}});
  if(new Set(templates.map(t=>t.id)).size!==templates.length)fail('Duplicate template history ID');
  for(const kit of kits)for(const rev of kit.revisions)if(rev.archived&&isPinned({templates},kit.id,rev.n))fail('A template pins this kit revision');
  const out={schema:SCHEMA,kits,templates};if(new TextEncoder().encode(JSON.stringify(out)).length>MAX)fail('Design library too large (2 MB)');return out;
 }
 function getKit(lib,kid,n){const k=lib.kits.find(k=>k.id===kid),r=k?.revisions.find(r=>r.n===n);if(!r)fail('Missing pinned design revision');return r}
 function addKit(lib,kid,nm,t,created){const x=library(lib);if(x.kits.some(k=>k.id===kid))fail('Duplicate kit ID');x.kits.push({id:kid,name:nm,revisions:[{n:1,created,tokens:t}]});return library(x)}
 function reviseKit(lib,kid,t,created,label=''){
  const x=library(lib),k=x.kits.find(k=>k.id===kid);if(!k)fail('Kit not found');
  k.revisions.push({n:k.revisions.length+1,created,tokens:t,...(label.trim()?{label:name(label)}:{})});
  return library(x);
 }
 function isPinned(lib,kid,n){return lib.templates.some(t=>t.revisions.some(r=>r.kitId===kid&&r.kitRevision===n));}
 function renameRevision(lib,kid,n,label){
  const x=library(lib),rev=getKit(x,kid,n);
  if(label.trim())rev.label=name(label);else delete rev.label;
  return library(x);
 }
 function setRevisionArchived(lib,kid,n,archived){
  const x=library(lib),rev=getKit(x,kid,n);
  if(archived)rev.archived=true;else delete rev.archived;
  return library(x);
 }
 function capture(state){const s=D.state(state),{roleStyles={},...global}=s.style?.global||{};return tokens({global:{...S.defaults(s.template,W.presets[s.template]),...global},roleStyles})}
 function captureRole(t,state,role){const s=D.state(state);if(!roles.includes(role)||s.selected<0||!s.body.split('\n')[s.selected])fail('Select a nonempty paragraph');const b=s.style?.blocks?.[s.selected]||{},allowed=S.roleFields;return tokens({...t,roleStyles:{...t.roleStyles,[role]:Object.fromEntries(Object.entries(b).filter(([k])=>allowed.includes(k)))}})}
 function apply(state,t){const s=D.state(state),v=tokens(t),blocks=clone(s.style?.blocks||{});
  const out={...clone(state),style:S.validate({global:{...v.global,...(Object.keys(v.roleStyles).length?{roleStyles:v.roleStyles}:{})},blocks,leading:s.style?.leading||0},s.body)};if(!W.assertLocked(state.locked,out.title,out.body,out.digest))fail('Source lock violation');D.state(out);return out;
 }
 function addTemplate(lib,tid,nm,source,kid,kn,overrides,created){const x=library(lib);if(x.templates.some(t=>t.id===tid))fail('Duplicate history ID');x.templates.push({id:tid,name:nm,revisions:[{n:1,created,source,kitId:kid,kitRevision:kn,overrides}]});return library(x)}
 function reviseTemplate(lib,tid,source,kid,kn,overrides,created){const x=library(lib),t=x.templates.find(t=>t.id===tid);if(!t)fail('Template history not found');t.revisions.push({n:t.revisions.length+1,created,source,kitId:kid,kitRevision:kn,overrides});return library(x)}
 function materialize(lib,tid,n,newId,newName){const x=library(lib),t=x.templates.find(t=>t.id===tid),r=t?.revisions.find(r=>r.n===n);if(!r)fail('Template revision not found');const kit=getKit(x,r.kitId,r.kitRevision).tokens,source=clone(r.source),global=clone(kit.global);
  for(const k of r.overrides)if(Object.hasOwn(source.preset.global,k))global[k]=source.preset.global[k];
  const roleStyles={};
  for(const role of S.styleRoles){const defaults={...source.preset.global.roleStyles?.[role],...kit.roleStyles[role]};if(Object.keys(defaults).length)roleStyles[role]=defaults;}
  if(Object.keys(roleStyles).length)global.roleStyles=roleStyles;
  return R.validate({...source,id:newId,name:newName,preset:{...source.preset,id:newId,name:newName,global}});
 }
 function component(c,t,newId,newName){const C=typeof WESComponents!=='undefined'?WESComponents:require('./component-engine.js'),v=tokens(t),x=C.validate(c),g=v.global;return C.validate({...x,id:newId,name:newName,blocks:x.blocks.map(b=>({...b,style:{...(g.font?{font:g.font}:{}),...(g.align?{align:g.align}:{}),...(b.role==='heading'&&g.accent?{ink:g.accent}:g.ink?{ink:g.ink}:{}),...((b.role==='heading'?g.heading:b.role==='quote'?g.quoteSize:g.size)!==undefined?{size:b.role==='heading'?g.heading:b.role==='quote'?g.quoteSize:g.size}:{}),...v.roleStyles[b.role],...b.style}}))})}
 function merge(a,b){const x=library(a),y=library(b);for(const field of ['kits','templates'])for(const incoming of y[field]){const i=x[field].findIndex(q=>q.id===incoming.id);if(i<0){x[field].push(incoming);continue}const prior=x[field][i];if(prior.name!==incoming.name||prior.revisions.slice(0,Math.min(prior.revisions.length,incoming.revisions.length)).some((r,j)=>JSON.stringify(r)!==JSON.stringify(incoming.revisions[j])))fail('Conflicting revision history; no overwrite');if(incoming.revisions.length>prior.revisions.length)x[field][i]=incoming;}return library(x)}
 function write(storage,next,expected){const val=JSON.stringify(library(next));if(storage.getItem(KEY)!==expected)fail('Design library changed; export then reopen');storage.setItem(KEY,val);return val;}
 return Object.freeze({KEY,SCHEMA,MAX,roles,empty,tokens,library,getKit,addKit,reviseKit,isPinned,renameRevision,setRevisionArchived,capture,captureRole,apply,addTemplate,reviseTemplate,materialize,component,merge,write});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESDesignKits;
