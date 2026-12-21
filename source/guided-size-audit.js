/* Guided, whole-draft body review. No access to editor state or storage. */
const WESSizeAudit=(()=>{
  'use strict';
  const matches=text=>typeof text==='string'&&text.length<=160&&
    /^(?:检查(?:全文|全稿)?(?:正文)?字号(?:是否统一|是否一致)?|统一正文字号|check body font sizes?|check font size consistency|vérifier la taille du (?:corps du )?texte)[?？。.]?$/iu.test(text.trim());

  async function preview(doc,ids,steps,signal,beforeStep){
    const report=WESGuidedSelection.audit(doc);
    const wanted=new Set(ids);
    if(!ids.length||wanted.size!==ids.length||steps.length!==1||
       steps[0].key!=='size'||steps[0].value!==report.size||
       report.rows.filter(r=>r.kind==='whole'&&wanted.has(r.id)).length!==ids.length)throw Error('scope');
    const single=ids.length===1;
    const target=single?{...doc,selectedId:ids[0]}:doc;
    const options={scope:single?'block':'multi',ids,signal,overwrite:true,pin:false};
    const out=await WESFormatPlan.previewConfirmed(target,steps,{status:'propose',actions:steps},options,beforeStep);
    if(!out||signal.aborted)return null;
    if(out.status!=='ready'||out.changedIds.length!==wanted.size||out.changedIds.some(id=>!wanted.has(id)))throw Error('partial');
    const next={...out.doc,selectedId:doc.selectedId};
    // Reject even incidental normalization outside the explicitly chosen size spans.
    const strip=d=>JSON.stringify({...d,blocks:d.blocks.map(b=>{
      if(!wanted.has(b.id))return b;
      const {inline={},...rest}=b,{size,...other}=inline;
      return {...rest,inline:other};
    })});
    if(strip(next)!==strip(doc)||WESGuidedSelection.audit(next).rows.some(r=>wanted.has(r.id)))throw Error('integrity');
    return {...out,doc:next};
  }

  // An inherited value is represented by absence, never by writing the current number.
  const canFollow=row=>row.kind==='whole'||row.kind==='precision';
  function removeSize(parent,key){
    const value=parent?.[key];
    if(!value||!Object.hasOwn(value,'size'))return false;
    delete value.size;
    if(!Object.keys(value).length)delete parent[key];
    return true;
  }
  async function follow(doc,ids,signal,beforeStep){
    if(signal.aborted)return null;
    if(!Array.isArray(ids)||!ids.length)throw Error('scope');
    const chosen=[...ids],wanted=new Set(chosen);
    if(chosen.length!==wanted.size)throw Error('scope');
    const before=JSON.stringify(doc),report=WESGuidedSelection.audit(doc);
    const rows=[...report.rows,...report.pinned].filter(r=>wanted.has(r.id)&&canFollow(r));
    if(rows.length!==wanted.size)throw Error('scope');
    if(beforeStep&&!await beforeStep(0,1))return null;
    if(signal.aborted||JSON.stringify(doc)!==before||JSON.stringify(chosen)!==JSON.stringify(ids))return null;
    const next=structuredClone(doc);
    for(const {id,line} of rows){
      const block=next.blocks[line-1];
      if(block.id!==id)throw Error('target');
      const inline=removeSize(block,'inline'),paragraph=removeSize(block,'style');
      if(!inline&&!paragraph)throw Error('missing');
    }
    WESE1.validate(next);
    const after=WESGuidedSelection.audit(next);
    if(report.size!==after.size||[...after.rows,...after.pinned].some(r=>wanted.has(r.id)))throw Error('inheritance');
    return {status:'ready',doc:next,changedIds:rows.map(r=>r.id),targetCount:rows.length,unresolved:[]};
  }
  // Recreate only the authorized deletions on the raw snapshot. Do not copy
  // normalized E1 styles to unrelated paragraphs. Confirm equivalence to preview.
  function patch(state,ids,projected){
    const style=state.style?structuredClone(state.style):null;
    const inline=structuredClone(state.inlineMarks||{}),wanted=new Set(ids);
    let count=0,styleChanged=false;
    state.blockIds.forEach((id,i)=>{
      if(!wanted.has(id))return;
      const a=removeSize(inline,i),b=removeSize(style?.blocks,i);
      if(!a&&!b)throw Error('missing');
      styleChanged||=b;count++;
    });
    if(!count||count!==ids.length)throw Error('scope');
    const raw={...state,inlineMarks:inline,inlineVersion:1,...(style?{style}:{})};
    const check=WESE1.project(WESE1.fromLegacy(raw));
    if(JSON.stringify(check)!==JSON.stringify(projected))throw Error('projection');
    return {inline,marks:state.marks,...(styleChanged?{style}:{})};
  }

  // Only the two explicitly supported single-property inheritance actions.
  // Local matching values and protected/decorated blocks are not candidates.
  function metric(kind){
    if(kind==='align')return {field:'align',report:WESGuidedSelection.auditAlignment};
    if(kind==='line')return {field:'line',report:WESGuidedSelection.auditLineRepair};
    throw Error('metric');
  }
  function metricRows(kind,doc,ids){
    if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('scope');
    const spec=metric(kind),report=spec.report(doc),wanted=new Set(ids);
    const allowed=kind==='line'?new Set(report.repairable):null;
    const rows=report.rows.filter(r=>wanted.has(r.id)&&(!allowed||allowed.has(r.id)));
    if(rows.length!==wanted.size)throw Error('scope');
    return {spec,report,rows,wanted};
  }
  function removeMetric(parent,key,field){
    const value=parent?.[key];
    if(!value||!Object.hasOwn(value,field))throw Error('missing override');
    delete value[field];
    if(!Object.keys(value).length)delete parent[key];
  }
  async function followMetric(kind,doc,ids,signal,beforeStep){
    if(signal.aborted)return null;
    const {spec,report,rows,wanted}=metricRows(kind,doc,ids),chosen=[...ids],before=JSON.stringify(doc);
    if(beforeStep&&!await beforeStep(0,1))return null;
    if(signal.aborted||JSON.stringify(doc)!==before||JSON.stringify(chosen)!==JSON.stringify(ids))return null;
    const next=structuredClone(doc);
    for(const {id,line} of rows){
      const block=next.blocks[line-1];
      if(block.id!==id)throw Error('target');
      removeMetric(block,'style',spec.field);
    }
    WESE1.validate(next);
    const after=spec.report(next);
    if(report.baseline!==after.baseline||report.origin!==after.origin||
       after.total!==report.total||after.excluded!==report.excluded||
       after.rows.some(r=>wanted.has(r.id))||
       JSON.stringify(after.rows)!==JSON.stringify(report.rows.filter(r=>!wanted.has(r.id)))||
       (kind==='line'&&JSON.stringify(after.repairable)!==JSON.stringify(report.repairable.filter(id=>!wanted.has(id)))))throw Error('inheritance');
    return {status:'ready',doc:next,changedIds:rows.map(r=>r.id),targetCount:rows.length,unresolved:[]};
  }
  // Patch the raw snapshot, not the normalized projected block map.
  // Re-authorize IDs against the same selection/report rules and verify the whole projection.
  function patchMetric(kind,state,ids,projected){
    const doc=WESE1.fromLegacy(state),{spec,rows}=metricRows(kind,doc,ids);
    const style=structuredClone(state.style);
    for(const {id,line} of rows){
      if(state.blockIds[line-1]!==id)throw Error('target');
      removeMetric(style.blocks,line-1,spec.field);
    }
    const check=WESE1.project(WESE1.fromLegacy({...state,style}));
    if(JSON.stringify(check)!==JSON.stringify(projected))throw Error('projection');
    return {style,marks:state.marks,inline:state.inlineMarks||{}};
  }
  const followAlignment=(...args)=>followMetric('align',...args);
  const patchAlignment=(...args)=>patchMetric('align',...args);
  const followLineSpacing=(...args)=>followMetric('line',...args);
  const patchLineSpacing=(...args)=>patchMetric('line',...args);

  // Gap actions use canonical (block id, field) tokens; a row can retain one
  // pinned margin while its other margin inherits. Validate the whole
  // selection atomically against the same report at preview and patch time.
  function gapRows(doc,keys){
    if(!Array.isArray(keys)||!keys.length||keys.some(k=>typeof k!=='string')||new Set(keys).size!==keys.length)throw Error('scope');
    const report=WESGuidedSelection.auditGapRepair(doc),allowed=new Set(report.repairable),wanted=new Set(keys);
    if(keys.some(k=>!allowed.has(k)))throw Error('scope');
    const rows=report.rows.map(row=>({row,fields:['before','after'].filter(field=>wanted.has(WESGuidedSelection.gapKey(row.id,field)))})).filter(r=>r.fields.length);
    if(rows.reduce((n,r)=>n+r.fields.length,0)!==keys.length)throw Error('scope');
    return {report,rows,wanted};
  }
  async function followGapSpacing(doc,keys,signal,beforeStep){
    if(signal.aborted)return null;
    const {report,rows,wanted}=gapRows(doc,keys),chosen=[...keys],before=JSON.stringify(doc);
    if(beforeStep&&!await beforeStep(0,1))return null;
    if(signal.aborted||JSON.stringify(doc)!==before||JSON.stringify(chosen)!==JSON.stringify(keys))return null;
    const next=structuredClone(doc);
    for(const {row:{id,line},fields} of rows){
      const block=next.blocks[line-1];
      if(block.id!==id)throw Error('target');
      for(const field of fields)removeMetric(block,'style',field);
    }
    WESE1.validate(next);
    const expectedRows=report.rows.map(row=>{
      const r={...row};
      for(const field of ['before','after'])if(wanted.has(WESGuidedSelection.gapKey(r.id,field))){
        r[field]=report.baseline[field];r[field+'Diff']=false;
      }
      return r;
    }).filter(r=>r.beforeDiff||r.afterDiff);
    const expected={...report,rows:expectedRows,matching:report.total-expectedRows.length,
      beforeCount:expectedRows.filter(r=>r.beforeDiff).length,afterCount:expectedRows.filter(r=>r.afterDiff).length,
      repairable:report.repairable.filter(k=>!wanted.has(k))};
    const after=WESGuidedSelection.auditGapRepair(next);
    if(JSON.stringify(expected)!==JSON.stringify(after))throw Error('inheritance');
    return {status:'ready',doc:next,changedIds:rows.map(r=>r.row.id),targetCount:rows.length,unresolved:[]};
  }
  function patchGapSpacing(state,keys,projected){
    const {rows}=gapRows(WESE1.fromLegacy(state),keys),style=structuredClone(state.style);
    for(const {row:{id,line},fields} of rows){
      if(state.blockIds[line-1]!==id)throw Error('target');
      for(const field of fields)removeMetric(style.blocks,line-1,field);
    }
    const check=WESE1.project(WESE1.fromLegacy({...state,style}));
    if(JSON.stringify(check)!==JSON.stringify(projected))throw Error('projection');
    return {style,marks:state.marks,inline:state.inlineMarks||{}};
  }

  function mount({el,tr,form,adjustment,dialog,change,exit}){
    const baselinePanel=el('section','fpAuditBaseline',adjustment);
    adjustment.insertBefore(baselinePanel,form);
    baselinePanel.hidden=true;baselinePanel.setAttribute('aria-labelledby','fpAuditTitle');
    const title=el('strong','fpAuditTitle',baselinePanel),baseValue=el('div','fpAuditValue',baselinePanel);
    title.tabIndex=-1;
    const box=el('section','fpAudit',form);
    box.hidden=true;box.setAttribute('aria-labelledby','fpAuditCurrentTitle');
    const currentTitle=el('strong','fpAuditCurrentTitle',box),stats=el('div','fpAuditCounts',box);
    const setDefault=(label,value,source='',color=false)=>{
      title.textContent=label;
      baseValue.replaceChildren();
      if(color){const dot=el('i','',baseValue);dot.className='fp-audit-swatch';dot.style.backgroundColor=value;dot.setAttribute('aria-hidden','true')}
      el('strong','fpAuditValueText',baseValue).textContent=value;
      if(source)el('small','',baseValue).textContent=source;
    };
    const currentHeading=(count)=>{currentTitle.textContent=tr('当前稿件 · '+count+' 段有差异','Current draft · '+count+' with differences','Brouillon actuel · '+count+' écart(s)');};

    const modes=el('div','fpAuditModes',box);
    modes.setAttribute('role','group');
    const inherit=el('button','fpAuditFollow',modes),fixed=el('button','fpAuditFixed',modes);
    const note=el('div','fpAuditNote',box),list=el('div','fpAuditRows',box);
    const nav=el('div','fpAuditNav',box);
    const page=el('span','fpAuditPage',nav),next=el('button','fpAuditNext',nav);
    const back=el('button','fpAuditBack',box);
    // Keep normal reports continuous. Large reports reveal additional rows
    // without replacing the visible range or introducing sideways pagination.
    const limit=50,picked=new Set();
    let report=null,shown=limit,following=true,rows=[],eligible=0,generation=0;
    const alignment=value=>({
      left:tr('左对齐','Left','Aligné à gauche'),
      center:tr('居中','Centered','Centré'),
      right:tr('右对齐','Right','Aligné à droite'),
      justify:tr('两端对齐','Justified','Justifié')
    }[value]);
    const selected=()=>Array.from(picked);
    function locateButton(item,row,unit,original){
      const locate=el('button','',item);
      locate.textContent=tr('定位','Locate','Repérer');
      locate.setAttribute('aria-label',locate.textContent+' · '+unit);
      locate.onclick=()=>{if(original===generation)change(row)};
    }
    function pickFollow(item,id,unit,original,label=tr('跟随正文','Follow body','Suivre le corps'),onSync=null,describedBy=''){
      const pick=el('button','',item);
      pick.textContent=label;
      pick.setAttribute('aria-label',pick.textContent+' · '+unit);
      if(describedBy)pick.setAttribute('aria-describedby',describedBy);
      const sync=()=>{const active=picked.has(id);pick.setAttribute('aria-pressed',String(active));onSync?.(active)};
      sync();
      pick.onclick=()=>{
        if(original!==generation)return;
        if(picked.has(id))picked.delete(id);else picked.add(id);
        sync();change();
      };
    }
    function draw(){
      const original=++generation;
      list.replaceChildren();
      for(const row of rows.slice(0,shown)){
        const {id,line,kind,sizes}=row,unit=tr('第 '+line+' 行','Line '+line,'Ligne '+line);
        const item=el('div','',list),info=el('div','',item);
        if(report.type==='color'){
          el('strong','',info).textContent=unit+' · '+(kind==='mixed'?
            tr('段内混色','Mixed colors','Plusieurs couleurs'):tr('整段异色','Different color','Couleur différente'));
          const palette=el('div','',info);palette.className='fp-palette';
          palette.setAttribute('aria-label',tr('当前字色','Current colors','Couleurs actuelles'));
          for(const color of row.colors.slice(0,3)){
            const chip=el('span','',palette);
            const dot=el('i','',chip);dot.setAttribute('aria-hidden','true');dot.style.backgroundColor=color;
            el('span','',chip).textContent=color;
          }
          if(row.colors.length>3)el('span','',palette).textContent='+'+(row.colors.length-3);
          const label=el('small','',info);label.textContent=tr('当前字色 · 仅复核','Current colors · Review only','Couleurs actuelles · À vérifier');
          info.insertBefore(label,palette);
          locateButton(item,row,unit,original);
          continue;
        }
        if(report.type==='line'){
          el('strong','',info).textContent=unit+' · '+tr('当前 ','Current ','Actuel ')+row.lineHeight+'×';
          const target=el('small','fpAuditTarget-'+line,info);
          const sync=active=>{target.className=active?'fp-audit-selected-target':'';target.textContent=(active?tr('采用后 ','After apply ','Après application '):tr('基准 ','Default ','Réf. '))+report.baseline+'×'};
          sync(false);
          locateButton(item,row,unit,original);
          if(report.repairable?.includes(id))pickFollow(item,id,unit,original,undefined,sync,target.id);
          else el('small','',info).textContent=tr('保护样式 · 仅复核','Protected style · Review only','Style protégé · À vérifier');
          continue;
        }
        if(report.type==='gap'){
          item.className='fp-gap-row';
          el('strong','',info).textContent=unit;
          const fields={};
          for(const [key,diff,label] of [['before','beforeDiff',tr('段前','Before','Avant')],['after','afterDiff',tr('段后','After','Après')]]){
            if(!row[diff])continue;
            const value=el('div','fpGapValue-'+line+'-'+key,info);value.className='fp-gap-value';
            const name=el('span','',value);name.className='fp-gap-field';name.textContent=label;
            const current=el('span','',value);current.className='fp-gap-current-value';
            current.textContent=tr('当前 ','Current ','Actuel ')+row[key]+' px';
            const target=el('span','',value);target.className='fp-gap-target';
            const sync=active=>{
              value.dataset.chosen=active?'yes':'no';
              target.textContent=(active?tr('采用后 ','After apply ','Après application '):tr('基准 ','Default ','Réf. '))+report.baseline[key]+' px';
            };
            sync(false);fields[key]={sync,id:value.id};
          }
          locateButton(item,row,unit,original);
          for(const [field,label] of [['before',tr('段前跟随','Before: follow','Avant : suivre')],['after',tr('段后跟随','After: follow','Après : suivre')]]){
            if(!row[field+'Diff'])continue;
            const key=WESGuidedSelection.gapKey(id,field);
            if(report.repairable?.includes(key))pickFollow(item,key,unit,original,label,fields[field].sync,fields[field].id);
            else el('small','',info).textContent=(field==='before'?tr('段前','Before','Avant'):tr('段后','After','Après'))+tr(' · 仅复核',' · Review only',' · À vérifier');
          }
          continue;
        }
        if(report.type==='align'){
          el('strong','',info).textContent=unit+' · '+tr('当前 ','Current ','Actuel ')+alignment(row.align);
          const target=el('small','fpAuditTarget-'+line,info);
          const sync=active=>{target.className=active?'fp-audit-selected-target':'';target.textContent=(active?tr('采用后 ','After apply ','Après application '):tr('基准 ','Default ','Réf. '))+alignment(report.baseline)};
          sync(false);
          locateButton(item,row,unit,original);
          pickFollow(item,id,unit,original,undefined,sync,target.id);
          continue;
        }
        const text=sizes.length>3?sizes[0]+'–'+sizes.at(-1):sizes.join(' / ');
        el('strong','',info).textContent=unit+' · '+tr('当前 ','Current ','Actuel ')+text+' px';
        const source={
          inline:tr('文字字号','Text override','Taille du texte'),
          paragraph:tr('段落字号','Paragraph override','Taille du paragraphe'),
          both:tr('文字及段落字号','Text + paragraph','Texte et paragraphe')
        }[row.source];
        if(canFollow(row))el('small','',info).textContent=source+(row.matches?
          tr(' · 与基准相同，已固定',' · Matches but fixed',' · Identique mais fixe'):'');
        const reason={
          mixed:tr('局部混排','Mixed sizes','Tailles mixtes'),link:tr('含链接','Link present','Lien présent'),
          local:tr('局部字号标记','Local size span','Taille locale'),
          precision:following?null:tr('基准超出可选整数范围','No exact size option','Taille exacte indisponible')
        }[kind];
        if(reason)el('small','',info).textContent=reason+tr(' · 仅复核',' · Review only',' · À vérifier');
        locateButton(item,row,unit,original);
        if(!canFollow(row)||(!following&&kind!=='whole'))continue;
        const pick=el('button','',item);
        pick.textContent=following?tr('跟随正文','Follow body','Suivre le corps'):tr('固定为 ','Set to ','Passer à ')+report.size+' px';
        pick.setAttribute('aria-label',pick.textContent+' · '+unit);
        const target=el('small','fpAuditTarget-'+line,info);
        pick.setAttribute('aria-describedby',target.id);
        const sync=()=>{const active=picked.has(id);pick.setAttribute('aria-pressed',String(active));target.hidden=!active;target.className=active?'fp-audit-selected-target':'';target.textContent=active?tr('采用后 ','After apply ','Après application ')+report.size+' px':'';};
        sync();
        pick.onclick=()=>{
          if(original!==generation)return;
          if(picked.has(id))picked.delete(id);else picked.add(id);
          sync();change();
        };
      }
      nav.hidden=rows.length<=shown;
      next.disabled=nav.hidden;
      page.textContent=nav.hidden?'':tr('已显示 '+shown+' / '+rows.length+' 段','Showing '+shown+' / '+rows.length+' paragraphs','Affichage : '+shown+' / '+rows.length+' paragraphes');
      next.textContent=tr('显示更多差异','Show more differences','Afficher plus d’écarts');
    }
    next.onclick=()=>{
      if(!report||shown>=rows.length)return;
      const start=shown;shown+=limit;draw();
      // The focused row is a stable target; old detached controls are inert.
      list.children[start]?.children[1]?.focus();
    };
    back.onclick=exit;
    function configure(followingBody){
      if(!report||(!followingBody&&!report.eligible))return;
      following=followingBody;shown=limit;picked.clear();
      inherit.setAttribute('aria-pressed',String(following));
      fixed.setAttribute('aria-pressed',String(!following));
      rows=following?[...report.rows,...report.pinned]:report.rows;
      eligible=following?rows.filter(canFollow).length:report.eligible;
      const {total,size,matching,origin}=report,review=rows.length-eligible;
      const source={
        role:tr('正文类型','Body role','Style du corps'),
        global:tr('全局字号','Article size','Taille globale'),
        template:tr('模板','Template','Modèle')
      }[origin];
      setDefault(tr('全稿 · 正文字号基准','Full draft · Body size default','Article · Taille de référence'),size+' px',source);
      currentHeading(report.rows.length);
      stats.textContent=tr('正文 '+total+' 段 · 一致 '+matching+' · 仅复核 '+review,
        'Body '+total+' · Matching '+matching+' · Review only '+review,
        'Corps '+total+' · Conformes '+matching+' · À vérifier '+review);
      if(following&&report.pinned.length){
        stats.textContent+=tr(' · 一致但固定 ',' · Matching but fixed ',' · Identiques mais fixes ')+report.pinned.length;
      }
      note.textContent=following?
        tr('只清除所选段的字号覆盖。正文基准变化时，这些段落会一起调整。',
          'Remove only size overrides in selected paragraphs. Future body size changes will apply.',
          'Seules les tailles locales choisies seront retirées. Ces paragraphes suivront le corps du texte.'):
        tr('所选段固定为当前基准字号，以后不随正文调整。',
          'Set selected paragraphs to '+size+' px even if the body default changes later.',
          'Fixer la sélection à '+size+' px, même si la taille du corps change ensuite.');
      draw();
    }
    function switchMode(value){
      if(!report||report.type==='color'||report.type==='line'||report.type==='gap'||report.type==='align'||value===following||(!value&&!report.eligible))return;
      configure(value);change(null,true);
    }
    inherit.onclick=()=>switchMode(true);fixed.onclick=()=>switchMode(false);
    function open(data){
      report=data;
      box.dataset.kind=data.type||'size';
      stats.replaceChildren();baseValue.replaceChildren();
      dialog.dataset.audit='yes';box.hidden=false;baselinePanel.hidden=false;
      if(data.type==='color'){
        const {baseline,total,matching,different,mixed,excluded}=data;
        picked.clear();following=false;eligible=0;shown=limit;rows=data.rows;
        modes.hidden=true;note.hidden=false;
        setDefault(tr('全稿 · 正文字色基准','Full draft · Body text color','Article · Couleur de référence'),baseline,'',true);
        currentHeading(rows.length);
        stats.textContent=tr('检查 '+total+' 段 · 一致 '+matching+' · 整段异色 '+different+' · 段内混色 '+mixed,
          'Checked '+total+' · Matching '+matching+' · Different '+different+' · Mixed '+mixed,
          'Vérifiés '+total+' · Conformes '+matching+' · Différents '+different+' · Mixtes '+mixed);
        note.textContent=tr('跳过 '+excluded+' 行。仅检查普通正文，跳过链接、局部强调、非正文、表格和空行。',
          'Skipped '+excluded+' lines. Only plain body paragraphs are checked. Links, emphasis, other roles, tables and blank lines are excluded.',
          'Lignes ignorées : '+excluded+'. Seul le texte courant est vérifié. Liens, emphases, autres styles de paragraphe, tableaux et lignes vides sont exclus.');
        draw();
      }else if(data.type==='line'){
        const {baseline,origin,total,matching,excluded}=data;
        picked.clear();following=false;shown=limit;rows=data.rows;eligible=data.repairable?.length||0;
        modes.hidden=true;note.hidden=false;
        const source={
          role:tr('正文类型','Body role','Style du corps'),
          global:tr('全局','Article','Article'),
          template:tr('模板','Template','Modèle')
        }[origin];
        setDefault(tr('全稿 · 正文行距基准','Full draft · Body line spacing','Article · Interligne du texte'),baseline+'×',source);
        currentHeading(rows.length);
        stats.textContent=tr('检查 '+total+' 段 · 一致 '+matching+' 段',
          'Checked '+total+' · Matching '+matching,
          'Vérifiés '+total+' · Conformes '+matching);
        if(rows.length>eligible)stats.textContent+=tr(' · 仅复核 '+(rows.length-eligible),' · Review only '+(rows.length-eligible),' · À vérifier '+(rows.length-eligible));
        note.textContent=tr('跳过 '+excluded+' 行。比较行高倍数。仅选择需跟随正文的段落，采用后清除其行距覆盖。保护装饰及强调样式；实际高度仍随字号变化。',
          'Skipped '+excluded+' lines. Compares line-height ratios. Select paragraphs to follow body line spacing; applying removes only that override. Decorated or emphasized styles are protected. Actual heights depend on font size.',
          'Lignes ignorées : '+excluded+'. Compare le rapport d’interligne. Sélectionnez les paragraphes devant suivre le corps ; seul l’interligne local sera retiré. Styles décorés et emphases protégés. La hauteur dépend de la taille.');
        draw();
      }else if(data.type==='gap'){
        const {baseline,origin,total,matching,excluded,beforeCount,afterCount}=data;
        picked.clear();following=false;shown=limit;rows=data.rows;eligible=data.repairable?.length||0;
        modes.hidden=true;note.hidden=false;
        const source={
          role:tr('正文类型','Body role','Style du corps'),
          global:tr('全局','Article','Article'),
          template:tr('模板','Template','Modèle')
        };
        title.textContent=tr('全稿 · 正文段距基准','Full draft · Body paragraph spacing','Article · Espacement de référence');
        currentHeading(rows.length);
        const defaults=el('div','fpGapDefaults',baseValue);
        const grid=el('div','',defaults);grid.className='fp-gap-default-grid';
        for(const [key,label] of [['before',tr('段前','Before','Avant')],['after',tr('段后','After','Après')]]){
          const value=el('div','',grid);
          el('span','',value).textContent=label;
          el('strong','',value).textContent=baseline[key]+' px';
          el('small','',value).textContent=source[origin[key]];
        }
        const current=el('div','fpGapStatus',stats);
        current.dataset.hasDifferences=rows.length?'yes':'no';
        const details=el('div','',current);details.className='fp-gap-detail';
        details.textContent=tr('检查 '+total+' 段 · 一致 '+matching+' 段 · 跳过 '+excluded+' 行',
          'Checked '+total+' · Matching '+matching+' · Skipped '+excluded+' lines',
          'Vérifiés '+total+' · Conformes '+matching+' · '+excluded+' lignes ignorées');
        const fields=el('div','',current);fields.className='fp-gap-detail';
        const readOnly=beforeCount+afterCount-eligible;
        fields.textContent=tr('段前 '+beforeCount+' 项 · 段后 '+afterCount+' 项','Before '+beforeCount+' · After '+afterCount,'Avant '+beforeCount+' · Après '+afterCount)
          +(readOnly?tr(' · 仅复核 '+readOnly+' 项',' · Review only '+readOnly,' · À vérifier '+readOnly):'');
        note.textContent=tr('仅清除所选覆盖。比较设置值而非可见间隔；保护链接、强调、装饰及非正文。',
          'Only selected overrides are removed. Compares set margins, not visible gaps. Links, emphasis, decorated and non-body blocks are protected.',
          'Seules les marges locales choisies seront retirées. Compare les réglages, pas l’écart visible. Liens, emphases, blocs décorés et hors corps protégés.');
        draw();
      }else if(data.type==='align'){
        const {baseline,origin,total,matching,excluded}=data;
        picked.clear();following=false;shown=limit;rows=data.rows;eligible=rows.length;
        modes.hidden=true;note.hidden=false;
        const source={
          role:tr('正文类型','Body role','Style du corps'),
          global:tr('全局','Article','Article'),
          template:tr('模板','Template','Modèle')
        }[origin];
        setDefault(tr('全稿 · 正文对齐基准','Full draft · Body alignment','Article · Alignement du texte'),alignment(baseline),source);
        currentHeading(rows.length);
        stats.textContent=tr('检查 '+total+' 段 · 一致 '+matching+' 段',
          'Checked '+total+' · Matching '+matching,
          'Vérifiés '+total+' · Conformes '+matching);
        note.textContent=tr('跳过 '+excluded+' 行。不同对齐可能是有意设计。只选择需要跟随正文的段落；采用后仅清除对齐覆盖，随正文基准变化。',
          'Skipped '+excluded+' lines. Differences may be intentional. Select only paragraphs that should follow body alignment; applying removes only that override.',
          'Lignes ignorées : '+excluded+'. Les écarts peuvent être volontaires. Choisissez les paragraphes devant suivre le corps ; seul leur alignement local sera retiré.');
        draw();
      }else{
        modes.setAttribute('aria-label',tr('字号处理方式','Size behavior','Gestion de la taille'));
        modes.hidden=!report.eligible;
        note.hidden=!report.pinned.length&&!report.rows.some(canFollow);
        inherit.textContent=tr('跟随正文','Follow body','Suivre le corps');
        fixed.textContent=tr('固定字号','Fixed size','Taille fixe');
        configure(true);
      }
      back.textContent=tr('返回排版','Back to formatting','Retour à la mise en forme');
      form.scrollTop=0;title.focus();
    }
    function clear(){
      generation++;report=null;rows=[];eligible=0;picked.clear();box.hidden=true;baselinePanel.hidden=true;dialog.dataset.audit='no';list.replaceChildren();baseValue.replaceChildren();
    }
    return {open,clear,selected,get report(){return report},get following(){return following},
      get rows(){return rows},get eligible(){return eligible}};
  }
  return Object.freeze({mount,matches,preview,follow,patch,followAlignment,patchAlignment,followLineSpacing,patchLineSpacing,followGapSpacing,patchGapSpacing});
})();
