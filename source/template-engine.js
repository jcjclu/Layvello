/* Reusable global formatting only. No content, positional styles, approval, or credentials. */
const WESTemplates=(()=>{
 const S=typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js');
 const W=typeof WES!=='undefined'?WES:require('./studio-engine.js');
 const KEY='wes.custom.templates.v1',MAX=50,copy=x=>JSON.parse(JSON.stringify(x));
 function record(x){if(!x||typeof x!=='object'||typeof x.id!=='string'||! /^[A-Za-z0-9_-]{1,100}$/.test(x.id)||typeof x.name!=='string'||!x.name.trim()||x.name.trim().length>80||!Object.hasOwn(W.presets,x.base))throw Error('模板名称、标识或基础模板无效');const global=S.validate({global:x.global,blocks:{},leading:0},'').global;return {id:x.id,name:x.name.trim(),base:x.base,global};}
 function library(x){if(x?.schema!=='wes-templates-v1'||!Array.isArray(x.templates)||x.templates.length>MAX)throw Error('不支持的模板库或超过 50 套');const templates=x.templates.map(record);if(new Set(templates.map(t=>t.id)).size!==templates.length)throw Error('模板标识重复');return {schema:'wes-templates-v1',templates};}
 function capture(s,name,id){return record({id,name,base:s.template,global:s.style?.global||{}});}
 function apply(s,t,keep=true){t=record(t);const blocks=keep?copy(s.style?.blocks||{}):{},leading=keep?s.style?.leading||0:0;const style=S.validate({global:copy(t.global),blocks,leading},s.body);const out={...copy(s),template:t.base};if(Object.keys(style.global).length||Object.keys(style.blocks).length||leading)out.style=style;else delete out.style;return out;}
 function merge(a,b,uid){a=library(a);b=library(b);if(a.templates.length+b.templates.length>MAX)throw Error('导入后超过 50 套模板');return library({schema:a.schema,templates:[...a.templates,...b.templates.map(t=>({...t,id:uid()}))]});}
 function write(storage,next,expected){if(storage.getItem(KEY)!==expected)throw Error('其他窗口已修改模板库，请备份后重新打开');const raw=JSON.stringify(library(next));storage.setItem(KEY,raw);return raw;}
 return Object.freeze({KEY,MAX,record,library,capture,apply,merge,write});})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESTemplates;
