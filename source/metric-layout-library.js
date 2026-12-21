/* Local style-only metric library. Existing portable recipe is the only style schema. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./native-metrics.js'));
 else root.WESMetricLayouts=factory(root.WESNativeMetrics);
})(globalThis,function(N){
 'use strict';
 const SCHEMA='wes-metric-layout-library-v1',KEY='wes.metrics.layouts.v1',MAX=40,MAX_BYTES=640000;
 const fail=m=>{throw Error(m)};
 const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 const name=v=>{if(typeof v!=='string')fail('Invalid layout name');const s=v.trim().normalize('NFC');if(!s||s.length>60||/[\x00-\x1f\x7f]/.test(s))fail('Invalid layout name');return s};
 const empty=()=>({schema:SCHEMA,layouts:[]});
 function record(r){
  if(!exact(r,['id','name','recipe'])||typeof r.id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(r.id))fail('Invalid layout record');
  return {id:r.id,name:name(r.name),recipe:N.validateLayout(r.recipe)};
 }
 function library(raw){
  if(!exact(raw,['schema','layouts'])||raw.schema!==SCHEMA||!Array.isArray(raw.layouts)||raw.layouts.length>MAX)fail('Invalid layout library');
  const layouts=Array.from(raw.layouts,record);
  if(new Set(layouts.map(x=>x.id)).size!==layouts.length||new Set(layouts.map(x=>x.name.toLowerCase())).size!==layouts.length)fail('Duplicate layout name or ID');
  const result={schema:SCHEMA,layouts};if(JSON.stringify(result).length>MAX_BYTES)fail('Layout library too large');
  return result;
 }
 function decode(raw){if(typeof raw!=='string'||raw.length>MAX_BYTES)fail('Invalid layout library size');return library(JSON.parse(raw))}
 function read(storage){const raw=storage.getItem(KEY);return {raw,library:raw===null?empty():decode(raw)}}
 function write(storage,next,expected){
  const value=JSON.stringify(library(next));
  if(storage.getItem(KEY)!==expected)fail('Layout library changed in another window');
  storage.setItem(KEY,value);
  if(storage.getItem(KEY)!==value)fail('Layout library write could not be verified');
  return value;
 }
 function add(raw,id,label,recipe){const v=library(raw);return library({...v,layouts:[...v.layouts,record({id,name:label,recipe})]})}
 function rename(raw,id,label){const v=library(raw);if(!v.layouts.some(x=>x.id===id))fail('Layout not found');return library({...v,layouts:v.layouts.map(x=>x.id===id?{...x,name:label}:x)})}
 function remove(raw,id){const v=library(raw);if(!v.layouts.some(x=>x.id===id))fail('Layout not found');return library({...v,layouts:v.layouts.filter(x=>x.id!==id)})}
 return Object.freeze({SCHEMA,KEY,MAX,empty,record,library,decode,read,write,add,rename,remove});
});
