/* deterministic scoped inline formatting; no text, style, role or anchor mutation. */
const WESFormattingScope=(()=>{
 const R=typeof WESRich!=='undefined'?WESRich:require('./rich-engine.js'), E=typeof WESE1!=='undefined'?WESE1:require('./e1-engine.js'), U=typeof WESUX!=='undefined'?WESUX:require('./ux-engine.js');
 const fail=m=>{throw Error(m)}, copy=structuredClone;
 function targets(d,scope,id=d.selectedId,ids=[]){const b=d.blocks.find(x=>x.id===id);if(!b||!['block','type','article','multi'].includes(scope))fail('Invalid formatting scope');return d.blocks.filter(x=>x.text.length&&(scope==='article'||(scope==='multi'?ids.includes(x.id):scope==='block'?x.id===id:(x.role||'body')===(b.role||'body'))));}
 function ranges(b,k){return k==='bold'?R.fromLegacy(b.text,U.normalize(b.marks||[],b.text.length)).bold||[]:(b.inline||{})[k]||[];}
 function full(b,k){const a=ranges(b,k);return !!a.length&&a[0][0]===0&&a.at(-1)[1]===b.text.length&&a.every((r,i)=>!i||a[i-1][1]===r[0]);}
 function resolve(d,scope,id,k,v,overwrite,ids=[]){const bs=targets(d,scope,id,ids);if(!bs.length)fail('No target paragraphs');if(k==='reset')return null;if(!R.keys.includes(k))fail('Unknown format');if(v==='toggle'){if(!['bold','italic','underline','strike'].includes(k))fail('Invalid toggle');return overwrite&&bs.every(b=>full(b,k))?null:true;}return v===null?null:R.format('x',{},0,1,k,v)[k][0][2];}
 const Style=typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js');
 const own=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
 // Only quick formatting opts into inheritance-aware writes. Compare each property
 // with its rendered base before filling gaps, keeping explicit marks in place.
 function proposalRanges(b,g,key,value,overwrite,pin){
   const role=b.role||'body',local=b.style||{},style=Style.blockStyle(g,role,local);
   const prop=key==='color'?'ink':key;
   if(!overwrite&&own(local,prop)&&local[prop]!==value)return [];
   const heading=role==='heading',row=style.tableRow;
   const base={
     size:style.size??(heading?g.heading:role==='quote'?g.quoteSize:g.size),
     color:style.ink||(heading&&!row?g.accent:g.ink),
     bold:style.bold??(heading||role==='bold')
   };
   const existing=ranges(b,key),writes=[];
   function segment(start,end,header){
     if(start>=end)return;
     const inherited=key==='bold'&&header?true:base[key];
     const fill=pin||inherited!==value;
     let cursor=start;
     for(const [a,z,raw] of existing){
       if(z<=start)continue;
       if(a>=end)break;
       if(fill&&cursor<a)writes.push([cursor,a]);
       // Overwrite a conflict only where it exists. Matching gaps keep inheriting.
       if(overwrite&&raw!==value)writes.push([Math.max(start,a),Math.min(end,z)]);
       cursor=Math.max(cursor,z);
     }
     if(fill&&cursor<end)writes.push([cursor,end]);
   }
   if(row){
     let start=0;
     for(const [i,end] of [...row.cuts,b.text.length].entries()){
       segment(start,end,row.headers[i]);start=end+3;
     }
   }else segment(0,b.text.length,false);
   return writes;
 }
 function patchProposal(b,g,key,value,overwrite,pin){
   const writes=proposalRanges(b,g,key,value,overwrite,pin);
   if(!writes.length)return;
   const text=b.text;
   let m=key==='bold'?R.fromLegacy(text,U.normalize(b.marks||[],text.length)):R.normalize(text,b.inline||{});
   if(overwrite&&b.style?.tableRow){
     // Existing ranges may span cell separators. Preserve the untouched slices.
     for(const [start,end] of writes)m=R.format(text,m,start,end,key,value);
   }else{
     // Ordinary paragraphs replace whole conflicting ranges. Merge the gaps once.
     const retained=(m[key]||[]).filter(r=>!overwrite||r[2]===value);
     m=R.normalize(text,{...m,[key]:[...retained,...writes.map(([a,z])=>[a,z,value])]});
   }
   if(key==='bold')b.marks=m.bold.map(([a,z])=>[a,z]);
   else b.inline=m;
 }
 function globalStyle(d){
   return {...Style.defaults(d.meta.template,(typeof WES!=='undefined'?WES:require('./studio-engine.js')).presets[d.meta.template]),...d.style?.global};
 }
 // Probe remaining visible differences without applying them. A forced pass
 // would leave matching inheritance alone and ignore hidden table delimiters.
 function unresolved(d,ids,steps){
   const g=globalStyle(d),out=[];
   for(const block of d.blocks){
     if(!ids.has(block.id))continue;
     const keys=steps.filter(({key,value})=>
       proposalRanges(block,g,key,value,true,false).length>0
     ).map(step=>step.key);
     if(keys.length)out.push({id:block.id,keys});
   }
   return out;
 }
 function apply(doc,{scope,id=doc.selectedId,key,value,overwrite=false,ids=[]},proposal){E.validate(doc);const d=copy(doc),bs=targets(d,scope,id,ids),v=resolve(d,scope,id,key,value,overwrite,ids);
 const g=proposal?globalStyle(d):null;
 for(const b of bs){
 if(proposal){patchProposal(b,g,key,v,overwrite,proposal.pin);continue;}
 const t=b.text;if(key==='reset'){delete b.marks;delete b.inline;continue;}let m=key==='bold'?R.fromLegacy(t,U.normalize(b.marks||[],t.length)):R.normalize(t,b.inline||{});if(v===null||overwrite)m=R.format(t,m,0,t.length,key,v);else{const a=[...(m[key]||[])],gaps=[];let pos=0;for(const [x,y] of a){if(x>pos)gaps.push([pos,x,v]);pos=y;}if(pos<t.length)gaps.push([pos,t.length,v]);if(gaps.length)m=R.normalize(t,{...m,[key]:[...a,...gaps]});}
 if(key==='bold'){if(m.bold?.length)b.marks=m.bold.map(([a,z])=>[a,z]);else delete b.marks;}else{if(Object.keys(m).length)b.inline=m;else delete b.inline;}}
 E.validate(d);return d;}
 return {targets,resolve,apply,full,unresolved};
})();if(typeof module!=='undefined')module.exports=WESFormattingScope;
