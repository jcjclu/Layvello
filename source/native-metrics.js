/* Native typed metric blocks. Stored as draft schema 9; no HTML/URL persisted. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./metrics-model.js'));
 else root.WESNativeMetrics=factory(root.WESDualMetrics);
})(globalThis,function(M){
 'use strict';
 const ID=/^[A-Za-z0-9_-]{1,100}$/,MAX=20;
 const err=m=>{throw Error(m)};
 const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 function validate(items){
  if(!Array.isArray(items)||items.length>MAX)err('Invalid metrics component count');
  const ids=new Set();let formatTotal=0;
  return items.map(c=>{
   const hasPlacement=Object.hasOwn(c||{},'placement');
   if(!exact(c,hasPlacement?['id','anchor','mode','groups','placement']:['id','anchor','mode','groups'])||hasPlacement&&!(c.placement==='start'&&c.anchor===null||c.placement==='after-table'&&typeof c.anchor==='string')||typeof c.id!=='string'||!ID.test(c.id)||ids.has(c.id)||!(c.anchor===null||typeof c.anchor==='string'&&ID.test(c.anchor))||!['single','dual'].includes(c.mode))err('Invalid metrics component');
   ids.add(c.id);const groups=M.validate(c.groups);formatTotal+=M.formatCount(groups);if(formatTotal>10000)err('Too many component formatting ranges');
   if(M.missing(groups).length)err('Each card needs a value');
   return {id:c.id,anchor:c.anchor,mode:c.mode,groups,...(hasPlacement?{placement:c.placement}:{})};
  });
 }
 // A table boundary is explicit and must remain the last visible row of
 // a contiguous table run. Never infer a position between adjacent table rows.
 function tableBoundary(s,i){
  const lines=s.body.split('\n'),row=s.style?.blocks?.[i]?.tableRow;
  if(!lines[i]?.trim()||!row)return false;
  try{const S=typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js');if(!S.validate({global:{},blocks:{0:{tableRow:row}},leading:0},lines[i]).blocks[0]?.tableRow)return false}catch{return false}
  const next=lines.findIndex((line,j)=>j>i&&line!=='');return next<0||!s.style?.blocks?.[next]?.tableRow;
 }
 function orphan(s,c){
  if(c.anchor===null)return false;const i=s.blockIds?.indexOf(c.anchor)??-1;
  if(i<0||!s.body.split('\n')[i]?.trim())return true;
  return c.placement==='after-table'?!tableBoundary(s,i):!!s.style?.blocks?.[i]?.tableRow;
 }
 function check(s){const comps=validate(s.metrics||[]);if(comps.some(c=>orphan(s,c)))err('Metrics placement needs review');return comps;}
 function same(a,b){return JSON.stringify(validate(a||[]))===JSON.stringify(validate(b||[]))}
 function apply(s,items){if(s.locked)err('Source is locked');const out=validate(items);if(out.some(c=>orphan(s,c)))err('Metrics placement needs review');return out}
 function plain(s,i){const map=new Map(),end=[],start=[];for(const c of validate(s.metrics||[])){const value=M.plain(c.groups);if(c.placement==='start'){start.push(value);continue}const index=c.anchor===null?-1:s.blockIds.indexOf(c.anchor);if(index<0||orphan(s,c))end.push(value);else map.set(index,[...(map.get(index)||[]),value]);}return {map,end,start}}
 // Exact structured input only. Markdown table rows stay in reading order,
 // including its header row. Unsupported rich text is refused, never dropped.
 function fromRows(rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>M.MAX_GROUPS)err('Unsupported row count');
  return M.validate(rows.map(row=>{
   if(!Array.isArray(row)||row.length!==2)err('Exactly two columns required');
   const group=M.empty();
   group.cards=row.map(cell=>{
    if(!Array.isArray(cell)||!cell.length||cell.length>3||cell.some(x=>typeof x!=='string'||!x.trim()))err('Each cell must have 1–3 nonempty lines');
    const [label,value,desc]=cell.length===1?['',cell[0],'']:cell.length===2?[cell[0],cell[1],'']:cell;
    return {label,value,desc,border:M.defaultBorder()};
   });if(group.cards.some(c=>M.longText(c.value)))group.presentation='body';return group;
  }));
 }
 function fromText(raw){
  if(typeof raw!=='string'||raw.length>200000)err('Invalid paste');
  const text=raw.replace(/\r\n/g,'\n').trim(),lines=text.split('\n');
  if(lines.length>=3&&/^\s*\|?\s*:?-{3,}:?\s*\|\s*:?-{3,}:?\s*\|?\s*$/.test(lines[1])){
   const rows=lines.filter((_,i)=>i!==1).map(l=>{
    if(/\\\||<[^>]+>/.test(l))err('Complex Markdown not supported');
    const cols=l.replace(/^\s*\|/,'').replace(/\|\s*$/,'').split('|').map(v=>v.trim());
    if(cols.length!==2||cols.some(v=>!v||/\*\*|__|\x60|\[[^\]]+\]\(/.test(v)))err('Only plain two-column Markdown cells supported');
    return cols.map(x=>[x]);
   });return fromRows(rows);
  }
  if(lines.every(l=>l.split('\t').length===2))return fromRows(lines.map(l=>l.split('\t').map(x=>[x])));
  err('No clear two-column table; use two fields or supported HTML/Markdown/TSV');
 }
 // New clipboard route: retain the old strict API for historical templates.
 // A single header/data pair becomes one group; otherwise preserve every row.
 function structuredGrid(rows,header=false){
  if(header&&rows.length===2&&rows.every(r=>r.length===2&&r.every(c=>c.length===1)))return {groups:fromRows([[...rows[0].map((c,i)=>[c[0],rows[1][i][0]])]]),header:true};
  return {groups:fromRows(rows),header:false};
 }
 // Typed rich rows use the same structure as plain rows, with optional field formats.
 function structuredRichGrid(rows,header=false){
  if(header&&rows.length===2&&rows.every(r=>r.length===2&&r.every(c=>c.length===1)))rows=[[...rows[0].map((c,i)=>[c[0],rows[1][i][0]])]];
  const groups=fromRows(rows.map(r=>r.map(c=>c.map(x=>x.text))));
  for(const [i,row] of rows.entries())for(const [j,cell] of row.entries()){
   const c=groups[i].cards[j],keys=cell.length===1?['value']:cell.length===2?['label','value']:['label','value','desc'];
   cell.forEach((v,k)=>{if(v.format)c[M.fieldFormat(keys[k])]=v.format});
   if(c.format)groups[i].presentation='body';
  }
  return M.validate(groups);
 }
 function markdownCell(input){
  if(!input.trim()||/[`<>]|!\[|\[[^\]]+\]\(|\\/.test(input))err('Unsupported rich Markdown cell');
  const parser=typeof WESImport!=='undefined'?WESImport:require('./gpt-import-engine.js');
  const {text,ranges}=parser.emphasis(input,true),marks={};
  for(const [a,b,k] of ranges)(marks[k]??=[]).push([a,b,true]);
  if(!text.trim())err('Empty cell');
  return {text,format:M.format(text,{block:{},marks})};
 }
 function recognizeText(raw){
  if(typeof raw!=='string'||raw.length>200000)err('Invalid paste');
  const ls=raw.replace(/\r\n/g,'\n').trim().split('\n');
  const split=line=>{
   let cells=[],buf='';for(let i=0;i<line.length;i++){const c=line[i];if(c==='\\'&&line[i+1]==='|'){buf+='|';i++;continue}if(c==='|'){cells.push(buf);buf=''}else buf+=c}cells.push(buf);
   if(/^\s*\|/.test(line))cells.shift();if(/\|\s*$/.test(line)&&!(/\\\|\s*$/.test(line)))cells.pop();return cells.map(c=>c.trim());
  };
  if(ls.length>=3&&/^\s*\|?\s*:?-{3,}:?\s*\|\s*:?-{3,}:?\s*\|?\s*$/.test(ls[1])){
   const rows=ls.filter((_,i)=>i!==1).map(l=>{
    if(!l.trim()||/^```|<[^>]+>/.test(l))err('Mixed or complex content');
    const cells=split(l);if(cells.length!==2)err('Exactly two columns required');
    return cells.map(v=>[markdownCell(v)]);
   });
   return {groups:structuredRichGrid(rows,true),header:rows.length===2,kind:'markdown'};
  }
  return {groups:fromText(raw),header:false,kind:'tsv'};
 }
 // Guarded source-to-component transaction. Exact text, stable order and
 // explicit typography only; unsupported structure remains in the source.
 function reading(s){const p=plain(s);return [...p.start,...(s.body===''&&p.start.length?[]:s.body.split('\n')).flatMap((l,i)=>[l,...(p.map.get(i)||[])]),...p.end].join('\n')}
 function sourceFormat(s,i,line){
  const role=s.roles?.[i]||'body', local=s.style?.blocks?.[i]||{}, inherited=s.style?.global?.roleStyles?.[role]||{};
  if(!['body','bold'].includes(role)||[local,inherited].some(b=>Object.keys(b).some(k=>!M.FORMAT_FIELDS.includes(k)))||s.inlineMarks?.[i]?.link?.length)err('Unsupported paragraph structure or formatting');
  const global=s.style?.global||{},base=Object.fromEntries(M.FORMAT_FIELDS.filter(k=>Object.hasOwn(global,k)).map(k=>[k,global[k]]));
  const block={...base,...(role==='bold'?{bold:true}:{}),...inherited,...local};
  const R=typeof WESRich!=='undefined'?WESRich:require('./rich-engine.js'),U=typeof WESUX!=='undefined'?WESUX:require('./ux-engine.js');
  const marks={...(s.inlineMarks?.[i]||{}),...(s.marks?.[i]?.length?R.fromLegacy(line,U.normalize(s.marks[i],line.length)):{})};
  return M.format(line,{block,marks});
 }
 function replacePair(s,ids,id,groups=null,mode='dual'){
  if(s.locked)err('Source is locked');
  if(s.galleries?.length||s.assetAnchors?.length)err('Media placement requires review');
  const indices=ids?.map(x=>s.blockIds?.indexOf(x));
  if(!Array.isArray(indices)||indices.length!==2||indices[0]<0||indices[1]<=indices[0])err('Choose two consecutive paragraphs');
  const [a,b]=indices,lines=s.body.split('\n');
  if(lines.slice(a+1,b).some(x=>x!==''))err('Choose two consecutive paragraphs');
  let start=a,end=b;
  while(start>0&&lines[start-1]==='')start--;
  const atStart=start===0;
  if(atStart&&lines.slice(b+1).every(x=>x===''))end=lines.length-1;
  if(atStart&&s.style?.leading)err('Leading structural divider requires review');
  if(!atStart&&(!lines[start-1]?.trim()||s.style?.blocks?.[start-1]?.tableRow))err('Invalid preceding anchor');
  for(const i of indices)if(!lines[i]?.trim()||lines[i]!==lines[i].trim())err('Only plain, unformatted paragraphs supported');
  for(let i=start;i<=end;i++)if(i!==a&&i!==b&&(s.roles?.[i]&&s.roles[i]!=='body'||s.marks?.[i]?.length||Object.keys(s.inlineMarks?.[i]||{}).length||Object.keys(s.style?.blocks?.[i]||{}).length))err('Unsupported paragraph structure or formatting');
  const formats=indices.map(i=>sourceFormat(s,i,lines[i]));
  const prev=atStart?null:s.blockIds[start-1],items=check(s);
  if(items.some(c=>s.blockIds.slice(start,end+1).includes(c.anchor)||(!atStart&&c.anchor===prev)||(atStart&&c.placement==='start')))err('Existing component in the conversion range');
  const original=fromRows([[[lines[a]],[lines[b]]]]);
  original[0].cards.forEach((c,j)=>{if(formats[j])c.format=formats[j]});
  if(formats.some(Boolean))original[0].presentation='body';
  const spacing={before:a-start,between:b-a-1,after:end-b};if(Object.values(spacing).some(Boolean))original[0].sourceSpacing=spacing;
  const proposed=M.validate(groups===null?original:groups);
  if(proposed.length!==1||proposed[0].intro||proposed[0].note||JSON.stringify(proposed[0].sourceSpacing)!==JSON.stringify(original[0].sourceSpacing)||proposed[0].cards.some((c,j)=>c.label||c.desc||c.labelFormat||c.descFormat||c.value!==lines[indices[j]]||JSON.stringify(c.format)!==JSON.stringify(formats[j])))err('Original text and formatting must stay exact');
  const remap=o=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>+k<start||+k>end).map(([k,v])=>[+k>end?+k-(end-start+1):+k,v]));
  const remaining=s.blockIds.filter((_,i)=>i<start||i>end);
  const next={...s,body:lines.filter((_,i)=>i<start||i>end).join('\n'),blockIds:remaining.length?remaining:[ids[0]],roles:remap(s.roles),marks:remap(s.marks),selected:Math.max(0,start-1),metrics:validate([...items,{id,anchor:prev,mode,groups:proposed,...(atStart?{placement:'start'}:{})}])};
  if(s.style)next.style={...s.style,blocks:remap(s.style.blocks)};
  if(s.inlineMarks){next.inlineMarks=remap(s.inlineMarks);if(!Object.keys(next.inlineMarks).length){delete next.inlineMarks;delete next.inlineVersion}}
  check(next);if(reading(next)!==reading(s))err('Reading order would change');
  return next;
 }
 // Apply only explicit fields to the selected cards. No selection is persisted.
 function batchEdit(raw,targets,patch,allowText=false){
  const groups=M.validate(raw);
  if(!Array.isArray(targets)||!targets.length)err('Select cards');
  const keys=new Set();
  for(const t of targets){if(!Array.isArray(t)||t.length!==2||!t.every(Number.isInteger)||!groups[t[0]]?.cards[t[1]])err('Invalid card target');const k=t.join(':');if(keys.has(k))err('Duplicate card target');keys.add(k)}
  if(!patch||Array.isArray(patch)||!Object.keys(patch).length||Object.keys(patch).some(k=>!['sides','color','width','inner','text'].includes(k)))err('Invalid batch patch');
  if(patch.sides&&(!Object.keys(patch.sides).length||Object.entries(patch.sides).some(([k,v])=>!M.SIDES.includes(k)||typeof v!=='boolean')))err('Invalid border sides');
  if(Object.hasOwn(patch,'inner')&&(typeof patch.inner!=='boolean'||targets.some(([i,j])=>!keys.has(i+':'+(1-j)))))err('Divider requires both cards in each selected group');
  if(Object.hasOwn(patch,'text')&&(!allowText||!patch.text||!Object.keys(patch.text).length||Object.entries(patch.text).some(([k,v])=>!['label','value','desc'].includes(k)||typeof v!=='string'||k==='value'&&!v.trim())))err('Explicit text choice required');
  for(const [i,j] of targets){const c=groups[i].cards[j];if(patch.sides)Object.assign(c.border.sides,patch.sides);if(Object.hasOwn(patch,'width'))c.border.width=patch.width;if(Object.hasOwn(patch,'color'))c.border.color=patch.color;if(Object.hasOwn(patch,'inner'))c.border.sides[j===0?'right':'left']=j===0&&patch.inner;if(patch.text){for(const [k,v] of Object.entries(patch.text)){const f=M.fieldFormat(k);if(v!==c[k]&&c[f]){c[f].marks={};if(!Object.keys(c[f].block).length)delete c[f]}}Object.assign(c,patch.text)}}
  return M.validate(groups);
 }
 // The regular parser receives a unique plain marker in place of each explicitly
 // selected table. Reattach typed components without modifying other parsed rows.
 function assembleMixed(parsed,picks,make){
  if(!parsed||typeof parsed.body!=='string'||parsed.media?.length||!Array.isArray(picks)||!picks.length||picks.length>MAX)err('Invalid mixed input');
  const map=new Map();
  for(const p of picks){if(!p||typeof p.marker!=='string'||!/^WESMIXED[A-Z0-9]+X$/.test(p.marker)||map.has(p.marker))err('Invalid table marker');map.set(p.marker,M.validate(p.groups))}
  const src=parsed.body.split('\n'),rows=[],ids=[],index=new Map(),components=[],seen=new Set();let anchor=null,table=false,pending=[];
  const metadata=i=>parsed.roles?.[i]&&parsed.roles[i]!=='body'||parsed.marks?.[i]?.length||Object.keys(parsed.inlineMarks?.[i]||{}).length||Object.keys(parsed.style?.blocks?.[i]||{}).length;
  const keep=i=>{const line=src[i];index.set(i,rows.length);rows.push(line);ids.push(make());if(line!==''){anchor=line.trim()?ids.at(-1):null;table=!!parsed.style?.blocks?.[i]?.tableRow;}};
  const flush=()=>{pending.forEach(keep);pending=[]};
  const space=(groups,edge,count)=>{if(!count)return;const g=edge==='before'?groups[0]:groups.at(-1);g.sourceSpacing={before:0,between:0,after:0,...g.sourceSpacing};g.sourceSpacing[edge]+=count};
  for(const [i,line] of src.entries()){
   if(map.has(line)){
    if(seen.has(line)||metadata(i)||pending.some(metadata)||!anchor&&rows.length||!anchor&&parsed.style?.leading)err('Unsupported table placement');
    const groups=M.validate(map.get(line));space(groups,'before',pending.length);pending=[];
    seen.add(line);components.push({id:make(),anchor,mode:'dual',groups,...(!anchor?{placement:'start'}:table?{placement:'after-table'}:{})});continue;
   }
   if(line===''){pending.push(i);continue}flush();keep(i);
  }
  if(seen.size!==map.size)err('Unmatched table marker');
  // A metrics-only document needs one editor slot, but no synthetic empty line
  // in delivery. Preserve real trailing source empty rows in the last component.
  if(!rows.length&&components.length){if(pending.some(metadata))err('Unsupported table placement');space(components.at(-1).groups,'after',pending.length);pending=[]}else flush();
  const remap=x=>Object.fromEntries(Object.entries(x||{}).filter(([i])=>index.has(+i)).map(([i,v])=>[index.get(+i),v]));
  const inline=remap(parsed.inlineMarks),out={title:parsed.title||'',digest:parsed.digest||'',body:rows.join('\n'),template:'standard',roles:remap(parsed.roles),marks:remap(parsed.marks),locked:null,selected:0,blockIds:ids.length?ids:[make()],metrics:validate(components)};
  if(parsed.style)out.style={...parsed.style,blocks:remap(parsed.style.blocks)};
  if(Object.keys(inline).length){out.inlineVersion=1;out.inlineMarks=inline}
  check(out);
  const expanded=src.map(x=>map.has(x)?M.plain(map.get(x)):x).join('\n');
  if(expanded!==reading(out))err('Mixed reading order changed');return out;
 }
 // Style-only portable recipes. Deliberately separate from content template JSON
 // and the draft schema; no author text, IDs, anchors or external references.
 const LAYOUT_SCHEMA='wes-metrics-layout-v1';
 const projectLayout=(g,includePresentation=true)=>({layout:g.layout,borders:g.cards.map(c=>c.border),...(includePresentation?{presentation:g.presentation==='body'?'body':'metric'}:{})});
 const captureLayout=(groups,mode)=>{
  if(!['dual','single'].includes(mode))err('Invalid layout mode');
  return {schema:LAYOUT_SCHEMA,mode,groups:M.validate(groups).map(g=>projectLayout(g))};
 };
 function validateLayout(raw){
  if(!exact(raw,['schema','mode','groups'])||raw.schema!==LAYOUT_SCHEMA||!['dual','single'].includes(raw.mode)||!Array.isArray(raw.groups)||!raw.groups.length||raw.groups.length>M.MAX_GROUPS)err('Invalid layout file');
  const blanks=raw.groups.map(g=>{
   const presented=Object.hasOwn(g||{},'presentation');
   if(!exact(g,presented?['layout','borders','presentation']:['layout','borders'])||!Array.isArray(g.borders)||g.borders.length!==2)err('Invalid layout group');
   const blank=M.empty();blank.layout=g.layout;blank.cards.forEach((c,i)=>c.border=g.borders[i]);if(presented)blank.presentation=g.presentation;return blank;
  });
  return {schema:LAYOUT_SCHEMA,mode:raw.mode,groups:M.validate(blanks).map((g,i)=>projectLayout(g,Object.hasOwn(raw.groups[i],'presentation')))};
 }
 function decodeLayout(text){
  if(typeof text!=='string'||text.length>32000)err('Invalid layout file size');
  return validateLayout(JSON.parse(text));
 }
 const hasText=g=>[g.intro,g.note,...g.cards.flatMap(c=>[c.label,c.value,c.desc])].some(t=>t.length>0);
 function applyLayout(raw,recipe){
  const next=M.validate(raw),v=validateLayout(recipe);
  // Whole module style maps by group. Single-group layouts may repeat.
  // Expanding a brand-new one-group blank editor is safe; never remove a group.
  if(next.length===1&&!hasText(next[0])&&v.groups.length>1)while(next.length<v.groups.length)next.push(M.empty());
  if(v.groups.length!==1&&v.groups.length!==next.length)err('Layout group count does not match');
  const result=next.map((g,i)=>{const a=v.groups[v.groups.length===1?0:i];const result={...g,layout:a.layout,cards:g.cards.map((c,j)=>({...c,border:a.borders[j]}))};if(a.presentation==='body')result.presentation='body';else if(a.presentation==='metric')delete result.presentation;return result});
  return {groups:M.validate(result),mode:v.mode};
 }
 function repeatLayoutGroup(raw,i){
  const next=M.validate(raw);if(!Number.isInteger(i)||!next[i])err('Invalid group');
  const v=projectLayout(next[i]),blank=M.empty();blank.layout=v.layout;blank.cards.forEach((c,j)=>c.border=v.borders[j]);if(v.presentation==='body')blank.presentation='body';
  const added=M.add(next);added[added.length-1]=blank;return M.validate(added);
 }
 return Object.freeze({MAX,validate,tableBoundary,orphan,check,same,apply,plain,fromRows,fromText,structuredGrid,structuredRichGrid,recognizeText,reading,sourceFormat,replacePair,batchEdit,assembleMixed,LAYOUT_SCHEMA,captureLayout,validateLayout,decodeLayout,applyLayout,repeatLayoutGroup});
});
