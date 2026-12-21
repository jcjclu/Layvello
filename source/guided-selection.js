/* Read a validated, detached E1 document. Return style facts only.
   Intersect normalized inline ranges with visible table cells in one pass. */
const WESGuidedSelection=(()=>{
  'use strict';
  const Style=typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js');
  const Studio=typeof WES!=='undefined'?WES:require('./studio-engine.js');
  const Scope=typeof WESFormattingScope!=='undefined'?WESFormattingScope:require('./formatting-scope-engine.js');

  function values(block,key,base,set){
    const ranges=block.inline?.[key]||[],cuts=block.style?.tableRow?.cuts||[];
    let start=0,i=0;
    for(const end of [...cuts,block.text.length]){
      let at=start;
      while(i<ranges.length&&ranges[i][1]<=start)i++;
      for(;i<ranges.length&&ranges[i][0]<end;i++){
        const [from,to,value]=ranges[i];
        if(at<from)set.add(base);
        if(Math.max(start,from)<Math.min(end,to))set.add(value);
        at=Math.max(at,to);
        if(to>end)break;
      }
      if(at<end)set.add(base);
      start=end+3;
    }
  }

  function summarize(blocks,g){
    const sizes=new Set(),colors=new Set(),roles=new Set();
    let linked=false,table=false;
    for(const block of blocks){
      const role=block.role||'body',style=Style.blockStyle(g,role,block.style);
      const heading=role==='heading';
      roles.add(role);
      table||=!!style.tableRow;
      linked||=!!block.inline?.link?.length;
      values(block,'size',style.size??(heading?g.heading:role==='quote'?g.quoteSize:g.size),sizes);
      values(block,'color',style.ink||(heading&&!style.tableRow?g.accent:g.ink),colors);
    }
    const one=set=>set.size===1?set.values().next().value:null;
    return Object.freeze({count:blocks.length,role:one(roles),size:one(sizes),mixedSize:sizes.size>1,
      color:linked?null:one(colors),mixedColor:colors.size>1,linked,table});
  }

  function read(doc,scope,ids=[]){
    const blocks=Scope.targets(doc,scope,doc.selectedId,ids);
    const g=globalStyle(doc);
    const current=summarize(blocks,g);
    let above=null;
    if(scope==='block'&&current.count===1&&!current.table){
      let i=doc.blocks.indexOf(blocks[0])-1;
      while(i>=0&&!doc.blocks[i].text.trim())i--;
      if(i>=0)above=summarize([doc.blocks[i]],g);
    }
    let sizeOrigin=null;
    if(current.count===1&&current.role==='body'&&!current.table&&!current.mixedSize){
      const b=blocks[0],runs=b.inline?.size||[];
      sizeOrigin=runs.length?(runs.length===1&&runs[0][0]===0&&runs[0][1]===b.text.length?'inline':'partial'):
        b.style?.size!=null?'paragraph':bodyOrigin(doc,g);
    }
    return Object.freeze({...current,scope,above,sizeOrigin});
  }
  function globalStyle(doc){
    return {...Style.defaults(doc.meta.template,Studio.presets[doc.meta.template]),...doc.style?.global};
  }

  function bodyOrigin(doc,g){
    return g.roleStyles?.body?.size!=null?'role':doc.style?.global?.size!=null?'global':'template';
  }

  // Line numbers refer to source lines, including omitted blank lines.
  function audit(doc){
    const g=globalStyle(doc),size=Style.blockStyle(g,'body',{}).size??g.size;
    const rows=[],pinned=[];
    const origin=bodyOrigin(doc,g);
    let total=0;
    doc.blocks.forEach((b,index)=>{
      if((b.role||'body')!=='body'||b.style?.tableRow||!b.text.trim())return;
      total++;
      const sizes=new Set();
      values(b,'size',Style.blockStyle(g,'body',b.style).size??g.size,sizes);
      const matches=sizes.size===1&&sizes.has(size);
      const paragraph=b.style?.size!=null;
      if(matches&&!paragraph&&!b.inline?.size?.length)return;
      const spans=b.inline?.size||[];
      const partial=spans.length&&(spans.length!==1||spans[0][0]!==0||spans[0][1]!==b.text.length);
      const kind=sizes.size!==1?'mixed':b.inline?.link?.length?'link':partial?'local':
        !Number.isInteger(size)||size<10||size>48?'precision':'whole';
      const source=spans.length?(paragraph?'both':'inline'):'paragraph';
      const row=Object.freeze({id:b.id,line:index+1,kind,source,matches,sizes:Object.freeze([...sizes].sort((a,b)=>a-b))});
      // Matching explicit sizes are not visual differences. Only expose safe whole overrides.
      if(!matches)rows.push(row);
      else if(kind==='whole'||kind==='precision')pinned.push(row);
    });
    return Object.freeze({size,origin,total,pinned:Object.freeze(pinned),matching:total-rows.length,excluded:doc.blocks.length-total,
      eligible:rows.filter(r=>r.kind==='whole').length,rows:Object.freeze(rows)});
  }
  // Keep the conservative read-only audit exclusions consistent across metrics.
  const plainBody=b=>(b.role||'body')==='body'&&!b.style?.tableRow&&!!b.text.trim();
  const protectedBody=b=>!!(b.inline?.link?.length||b.marks?.length||b.style?.bold||
    ['bold','italic','underline','strike','background'].some(key=>b.inline?.[key]?.length));
  const decoratedBody=b=>!!(b.box||b.bg||(b.fill&&b.fill!=='none')||b.padding>0||b.rules);
  // Color review never returns a patch or any draft text. Use the same
  // role -> paragraph -> inline precedence as rendering. Ignore blank runs.
  function auditColors(doc){
    const g=globalStyle(doc),baseline=(Style.blockStyle(g,'body',{}).ink||g.ink).toUpperCase();
    const rows=[];
    let total=0,mixed=0,protectedCount=0;
    doc.blocks.forEach((b,index)=>{
      if(!plainBody(b))return;
      if(protectedBody(b)){
        protectedCount++;return;
      }
      total++;
      const base=Style.blockStyle(g,'body',b.style).ink||g.ink;
      const colors=new Set();
      const add=(start,end,color)=>{
        if(end>start&&b.text.slice(start,end).trim())colors.add(color.toUpperCase());
      };
      let pos=0;
      for(const [a,z,color] of b.inline?.color||[]){
        add(pos,a,base);add(a,z,color);pos=z;
      }
      add(pos,b.text.length,base);
      if(colors.size===1&&colors.has(baseline))return;
      const kind=colors.size>1?'mixed':'different';
      if(kind==='mixed')mixed++;
      rows.push(Object.freeze({id:b.id,line:index+1,kind,colors:Object.freeze([...colors])}));
    });
    return Object.freeze({type:'color',baseline,total,matching:total-rows.length,mixed,
      different:rows.length-mixed,protectedCount,excluded:doc.blocks.length-total,rows:Object.freeze(rows)});
  }
  // The renderer uses a unitless line-height (ratio, not a pixel measurement).
  // Compare that exact setting; font size and inter-paragraph gaps are separate.
  function auditLineSpacing(doc){
    const g=globalStyle(doc),baseline=Style.blockStyle(g,'body',{}).line??g.line;
    const origin=g.roleStyles?.body?.line!=null?'role':doc.style?.global?.line!=null?'global':'template';
    const rows=[];
    let total=0,protectedCount=0;
    doc.blocks.forEach((b,index)=>{
      if(!plainBody(b))return;
      if(protectedBody(b)){protectedCount++;return;}
      total++;
      const lineHeight=Style.blockStyle(g,'body',b.style).line??g.line;
      if(lineHeight!==baseline)rows.push(Object.freeze({id:b.id,line:index+1,lineHeight}));
    });
    return Object.freeze({type:'line',baseline,origin,total,matching:total-rows.length,
      protectedCount,excluded:doc.blocks.length-total,rows:Object.freeze(rows)});
  }
  // Keep the accepted line report unchanged. Additional write authorization is
  // narrower: decorated or inherited emphasized paragraphs remain review-only.
  function auditLineRepair(doc){
    const report=auditLineSpacing(doc),g=globalStyle(doc);
    const repairable=report.rows.filter(row=>{
      const b=doc.blocks[row.line-1],effective=Style.blockStyle(g,'body',b.style);
      return b.id===row.id&&Object.hasOwn(b.style||{},'line')&&!decoratedBody(effective)&&!effective.bold;
    }).map(r=>r.id);
    return Object.freeze({...report,repairable:Object.freeze(repairable)});
  }
  // Compare configured paragraph margins, not measured distance between lines.
  // Decorative boxes may intentionally join adjacent margins to zero. Do not
  // report such blocks or protected text as ordinary paragraph inconsistencies.
  function auditParagraphSpacing(doc){
    const g=globalStyle(doc),role=Style.blockStyle(g,'body',{});
    const pair=b=>Object.freeze({before:b.before??g.before,after:b.after??g.after});
    const baseline=pair(role),origin=Object.freeze(Object.fromEntries(['before','after'].map(key=>[
      key,g.roleStyles?.body?.[key]!=null?'role':doc.style?.global?.[key]!=null?'global':'template'
    ])));
    const rows=[];
    let total=0,beforeCount=0,afterCount=0,protectedCount=0,decoratedCount=0;
    doc.blocks.forEach((b,index)=>{
      if(!plainBody(b))return;
      if(protectedBody(b)){protectedCount++;return;}
      const effective=Style.blockStyle(g,'body',b.style);
      if(decoratedBody(effective)){
        decoratedCount++;return;
      }
      total++;
      const spacing=pair(effective),before=spacing.before!==baseline.before,after=spacing.after!==baseline.after;
      if(before)beforeCount++;
      if(after)afterCount++;
      if(before||after)rows.push(Object.freeze({id:b.id,line:index+1,...spacing,beforeDiff:before,afterDiff:after}));
    });
    return Object.freeze({type:'gap',baseline,origin,total,matching:total-rows.length,beforeCount,afterCount,
      protectedCount,decoratedCount,excluded:doc.blocks.length-total,rows:Object.freeze(rows)});
  }
  // Preserve the accepted read-only report. Write permissions are limited to
  // explicit, differing margin fields, not whole paragraphs or measured gaps.
  const gapKey=(id,field)=>JSON.stringify([id,field]);
  function auditGapRepair(doc){
    const report=auditParagraphSpacing(doc),g=globalStyle(doc),repairable=[];
    for(const row of report.rows){
      const b=doc.blocks[row.line-1],effective=Style.blockStyle(g,'body',b.style);
      if(b.id!==row.id||decoratedBody(effective)||effective.bold)continue;
      for(const field of ['before','after']){
        if(row[field+'Diff']&&Object.hasOwn(b.style||{},field))repairable.push(gapKey(row.id,field));
      }
    }
    return Object.freeze({...report,repairable:Object.freeze(repairable)});
  }
  // Compare the effective configured alignment, not visual text geometry.
  // An intentional local alignment is a review item, not an automatic error.
  function auditAlignment(doc){
    const g=globalStyle(doc),baseline=Style.blockStyle(g,'body',{}).align??g.align;
    const origin=g.roleStyles?.body?.align!=null?'role':doc.style?.global?.align!=null?'global':'template';
    const rows=[];
    let total=0,protectedCount=0,decoratedCount=0;
    doc.blocks.forEach((b,index)=>{
      if(!plainBody(b))return;
      if(protectedBody(b)){protectedCount++;return;}
      const effective=Style.blockStyle(g,'body',b.style);
      if(decoratedBody(effective)){decoratedCount++;return;}
      total++;
      const align=effective.align??g.align;
      if(align!==baseline)rows.push(Object.freeze({id:b.id,line:index+1,align}));
    });
    return Object.freeze({type:'align',baseline,origin,total,matching:total-rows.length,
      protectedCount,decoratedCount,excluded:doc.blocks.length-total,rows:Object.freeze(rows)});
  }
  // Match audit exclusions. Linked paragraphs are kept intact even with overwrite.
  // Presence matters even when the value equals the inherited or requested size.
  function bodyTargets(doc,skipSized=false){
    return doc.blocks.filter(b=>(b.role||'body')==='body'&&b.text.trim()&&!b.style?.tableRow&&!b.inline?.link?.length&&
      (!skipSized||(b.style?.size==null&&!b.inline?.size?.length)));
  }
  // Exclusions can only narrow the existing eligible set. Validate again at patch time.
  function remainingBody(doc,excluded,skipSized){
    const ids=bodyTargets(doc,skipSized).map(b=>b.id),safe=new Set(ids);
    if(!ids.length||safe.size!==ids.length)throw Error('scope');
    if(excluded===null)return ids;
    if(!Array.isArray(excluded)||!excluded.length||excluded.length>=ids.length)throw Error('exceptions');
    for(const id of excluded)if(!safe.delete(id))throw Error('invalid exception');
    return [...safe];
  }
  async function bodyPreview(doc,steps,options,beforeStep,excluded=null,skipSized=false){
    if(steps.length!==1||steps[0].key!=='size'||options.pin)throw Error('body size only');
    const ids=remainingBody(doc,excluded,skipSized),single=ids.length===1;
    const target=single?{...doc,selectedId:ids[0]}:doc;
    const result=await WESFormatPlan.previewConfirmed(target,steps,{status:'propose',actions:steps},
      {...options,scope:single?'block':'multi',ids},beforeStep);
    if(result?.status!=='ready')return result;
    return {...result,doc:{...result.doc,selectedId:doc.selectedId}};
  }
  // Patch just size on the original raw data and require the complete projected
  // preview to match. Never round-trip normalized bold, links or unrelated spans.
  function bodyPatch(state,doc,projected,changed,excluded=null,skipSized=false){
    const safe=new Set(remainingBody(doc,excluded,skipSized)),inline=structuredClone(state.inlineMarks||{});
    const ids=new Set(changed);
    if(!ids.size||ids.size!==changed.length)throw Error('invalid targets');
    state.blockIds.forEach((id,i)=>{
      if(!ids.delete(id))return;
      const size=projected.inlineMarks?.[i]?.size;
      if(!safe.has(id)||!size?.length)throw Error('unsafe size');
      inline[i]={...inline[i],size:structuredClone(size)};
    });
    const check=WESE1.project(WESE1.fromLegacy({...state,inlineMarks:inline,inlineVersion:1}));
    if(ids.size||JSON.stringify(check)!==JSON.stringify(projected))throw Error('unexpected body change');
    return {marks:state.marks,inline};
  }
  return Object.freeze({read,audit,auditColors,auditLineSpacing,auditLineRepair,auditParagraphSpacing,auditGapRepair,gapKey,auditAlignment,bodyTargets,bodyPreview,bodyPatch});
})();
if(typeof module!=='undefined')module.exports=WESGuidedSelection;
