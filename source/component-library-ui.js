/* T0.3 — local reusable editable components. Masters read-only; user content stripped on capture. */
(()=>{
 const C=WESComponents,masters=C.builtins(),host=$('leftTemplates');
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||en);
 const panel=document.createElement('details');panel.id='componentLibrary';panel.className='custom-library';panel.dataset.wesLiteral='';panel.open=false;
 const summary=document.createElement('summary');summary.id='componentsTitle';panel.append(summary);
 const content=document.createElement('div');content.className='stack wes-component-content';panel.append(content);
 function el(tag,id,owner=content){const a=document.createElement(tag);if(id)a.id=id;owner.append(a);return a}
 const note=el('p','componentHint'),search=el('input','componentSearch'),filter=el('select','componentFilter'),select=el('select','componentSelect'),detail=el('p','componentDetail');detail.style.whiteSpace='pre-wrap';
 const mini=el('div','componentMiniPreview');mini.className='wes-library-preview';content.insertBefore(mini,detail);
 const row=el('div','componentActions');row.className='row';
 const insert=el('button','componentInsert',row),save=el('button','componentCapture',row);insert.classList.add('primary');
 const management=el('details','componentManagement'),manageLabel=el('summary','componentManagementLabel',management);
 const manageActions=el('div','componentManageActions',management);manageActions.className='row';
 const edit=el('button','componentEdit',manageActions),duplicate=el('button','componentDuplicate',manageActions),rename=el('button','componentRename',manageActions),remove=el('button','componentDelete',manageActions);
 const tools=el('div','componentTransfer',management);tools.className='row';
 const imp=el('button','componentImport',tools),exp=el('button','componentExport',tools),expAll=el('button','componentExportLibrary',tools);
 const file=el('input','componentFile');file.type='file';file.accept='.json,application/json';file.hidden=true;
 const message=el('p','componentStatus');message.setAttribute('role','status');message.className='hint';
 const nextMedia=el('button','componentPlanMedia');nextMedia.type='button';nextMedia.hidden=true;let nextDraft='';
 nextMedia.onclick=()=>{if(active()?.id!==nextDraft||!active()?.mediaPlan?.length||!safe()){nextMedia.hidden=true;return;}if($('navAssets').getAttribute('aria-pressed')!=='true')$('navAssets').click();window.WESOpenPlannedMedia?.();};
 document.addEventListener('wes-before-restore',()=>{nextMedia.hidden=true;nextDraft='';});

 host.insertBefore(panel,$('recipeCatalog'));
 let raw=WESScope.storage.getItem(C.KEY),custom=[],failed=false;const msg=s=>message.textContent=s;
 try{custom=raw===null?[]:C.library(JSON.parse(raw)).components;if(custom.some(x=>masters.some(m=>m.id===x.id)))throw Error('Built-in master ID collision')}catch(e){failed=true;custom=[];msg(e.message)}
 const all=()=>[...masters,...custom],get=()=>all().find(x=>x.id===select.value),own=c=>custom.some(x=>x.id===c?.id);
 // User-created components retain their exact chosen names/text. Only shipped
 // empty starter blocks are localized and visibly marked as editable fields.
 const translations={
 'CMP-HEADER':[['文章开头','Article header','En-tête d’article'],['文章标题','Article heading','Titre de l’article'],['简短介绍','Short introduction','Courte introduction']],
 'CMP-SECTION':[['章节标题','Section heading','Intertitre'],['章节标题','Section heading','Intertitre']],
 'CMP-QUOTE':[['引用','Quote','Citation'],['引用正文','Quotation text','Texte de la citation'],['来源或发言人','Source or speaker','Source ou intervenant']],
 'CMP-HIGHLIGHT':[['重点提示','Highlight panel','Encadré'],['核心观点','Key message','Message clé']],
 'CMP-IMAGE':[['图片与图注','Image & caption','Image et légende'],['图片说明','Image caption','Légende']],
 'CMP-COLLAGE':[['图片组','Image group','Groupe d’images'],['图片组说明','Group caption','Légende du groupe']],
 'CMP-COMPARE':[['对比内容','Comparison','Comparaison'],['对比标题','Comparison title','Titre de comparaison'],['选项 A','Option A','Option A'],['选项 B','Option B','Option B']],
 'CMP-INSIGHT':[['数据与洞察','Data & insight','Données et analyse'],['关键数据','Key data','Donnée clé'],['背景与来源','Context and source','Contexte et source']],
 'CMP-SPEAKER':[['人物介绍','Speaker profile','Profil'],['姓名及身份','Name and role','Nom et fonction'],['人物简介','Short bio','Courte biographie']],
 'CMP-AWARD':[['荣誉展示','Awards showcase','Distinction'],['荣誉名称','Award name','Nom de la distinction'],['项目及依据','Project and evidence','Projet et preuves']],
 'CMP-CTA':[['行动引导','Call to action','Appel à l’action'],['行动标题','Action heading','Titre de l’action'],['已核对的链接或说明','Verified link or instructions','Lien vérifié ou consignes']],
 'CMP-FOOTER':[['文章页脚','Article footer','Pied d’article'],['联系或署名信息','Contact or credits','Contact ou crédits']]
 };
 const mediaLabels={
 'CMP-IMAGE':[['图片','Image','Image']],
 'CMP-COLLAGE':[['图片 A','Image A','Image A'],['图片 B','Image B','Image B']],
 'CMP-SPEAKER':[['人物照片','Portrait','Portrait']],
 'CMP-CTA':[['可选二维码','Optional QR code','Code QR facultatif']]
 };
 function forUse(c){const labels=translations[c?.id];if(!labels||own(c))return c;return C.validate({...c,name:tr(...labels[0]),language:WESLocale.language,blocks:c.blocks.map((b,i)=>({...b,text:tr('【待填写：'+labels[i+1][0]+'】','【To fill: '+labels[i+1][1]+'】','【À remplir : '+labels[i+1][2]+'】')})),mediaSlots:c.mediaSlots.map((m,i)=>({...m,label:tr(...mediaLabels[c.id][i])}))});}
 const cats={Heading:['标题','Heading','Titre'],Quote:['引用','Quote','Citation'],Highlight:['强调','Highlight','Encadré'],Media:['媒体','Media','Média'],Data:['数据','Data','Données'],Profile:['人物','Profile','Profil'],Awards:['荣誉','Awards','Distinction'],CTA:['行动引导','Call to action','Appel à l’action'],Brand:['文章结构','Article structure','Structure d’article'],Comparison:['对比','Comparison','Comparaison']};

 const nextId=()=>('CUSTOM-CMP-'+uid()).replace(/[^A-Za-z0-9_-]/g,'').slice(0,100);
 function commit(next,id){if(failed)throw Error('Unreadable component library; export backup before changes');if(next.some(x=>masters.some(b=>b.id===x.id)))throw Error('Built-in master cannot be overwritten');raw=C.write(WESScope.storage,{schema:C.LIB,components:next},raw);custom=C.library(JSON.parse(raw)).components;search.value='';filter.value='all';list();if(id)select.value=id;inspect()}
 function inspect(){const c=forUse(get());try{WESLibraryPreview.show(mini,c?{body:c.blocks.map(b=>b.text).join('\n'),template:'standard',roles:Object.fromEntries(c.blocks.map((b,i)=>[i,b.role])),marks:{},style:{global:{},blocks:Object.fromEntries(c.blocks.flatMap((b,i)=>b.style?[[i,b.style]]:[])),leading:0}}:null)}catch{mini.replaceChildren()};const isOwn=own(c);insert.disabled=!c;for(const b of [edit,rename,remove])b.disabled=!isOwn||failed;duplicate.disabled=!c||failed;exp.disabled=!c;
 detail.textContent=c?tr(`${c.blocks.length} 个文字区块 · ${c.mediaSlots.length} 个素材槽位`,`${c.blocks.length} text blocks · ${c.mediaSlots.length} media slots`,`${c.blocks.length} blocs texte · ${c.mediaSlots.length} emplacements média`):'';}
 function list(){const old=select.value,q=search.value.toLowerCase(),f=filter.value;select.replaceChildren();for(const c of all().filter(x=>(forUse(x).name+' '+x.name+' '+x.id+' '+x.category+' '+tr(...cats[x.category])).toLowerCase().includes(q)&&(f==='all'||f==='custom'&&own(x)||f===x.category))){const o=new Option(forUse(c).name+(own(c)?tr(' · 自定义',' · Custom',' · Personnel'):tr(' · 内置',' · Built-in',' · Intégré')),c.id);select.append(o)}if([...select.options].some(o=>o.value===old))select.value=old;inspect()}
 function labels(){nextMedia.textContent=tr('安排图片','Place media','Placer les médias');summary.textContent=tr('组件库','Component library','Bibliothèque de composants');manageLabel.textContent=tr('管理组件','Manage components','Gérer les composants');note.textContent=tr('插入到当前段落之后；选填媒体位置列入素材清单。','Insert after the current paragraph; optional media positions appear in the media list.','Insertion après le paragraphe actuel ; les médias facultatifs figurent dans la liste.');search.placeholder=tr('搜索组件','Search components','Rechercher un composant');search.setAttribute('aria-label',search.placeholder);
  const chosen=filter.value||'all';filter.replaceChildren(new Option(tr('所有类别','All categories','Toutes les catégories'),'all'),new Option(tr('自定义','Custom','Personnalisés'),'custom'),...['Heading','Quote','Highlight','Media','Data','Profile','Awards','CTA','Brand','Comparison'].map(x=>new Option(tr(...cats[x]),x)));filter.value=chosen;
  for(const [b,z,e,f] of [[insert,'插入组件','Insert component','Insérer'],[save,'保存选中段落为组件','Save selected style','Enregistrer le style'],[edit,'编辑组件文字','Edit component text','Modifier le texte'],[duplicate,'复制组件','Duplicate','Dupliquer'],[rename,'重命名','Rename','Renommer'],[remove,'删除','Delete','Supprimer'],[imp,'导入 JSON','Import JSON','Importer JSON'],[exp,'导出组件','Export component','Exporter'],[expAll,'导出自定义库','Export custom library','Exporter la bibliothèque']]){b.textContent=tr(z,e,f);b.type='button'}list()}
 function download(name,value){const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
 const safe=()=>!imageHistoryBusy&&!window.WESMulti?.active()&&!$('preview').classList.contains('direct-mode')&&$('visualPaint').getAttribute('aria-pressed')!=='true'&&pendingGuard();
 insert.onclick=()=>{try{const c=forUse(get()),d=active();if(!c||!d||!safe())return;const before=snapshot(),ids=c.blocks.map(()=>uid());
  const previous=d.mediaPlan===undefined?null:clone(d.mediaPlan),{state:result,mediaPlan,added}=C.insertion(before,c,selected,ids,previous||[]);
  // Preflight everything before mutating live state or plans. History carries
  // a guarded before/after plan only on actual component media changes.
  if(added){before.mediaPlanUndo={draftId:d.id,before:previous,after:mediaPlan};d.mediaPlan=mediaPlan;}
  $('body').value=result.body;roles=result.roles;marks=result.marks;inlineMarks=result.inlineMarks||{};stableIds=result.blockIds;stableAnchors=result.assetAnchors;styleConfig=result.style||null;selected=result.selected;
  update();history.push(before);if(history.length>100)history.shift();future=[];last=snapshot();buttons();queueDraftSave();window.WESAnchorSync?.();window.WESRefreshTemplateMedia?.();
  nextDraft=d.id;nextMedia.hidden=!added;
  msg(added?tr('组件已插入；可在素材库中查看 '+added+' 个选填媒体位置。','Component inserted; '+added+' optional media position(s) in Image library.','Composant inséré ; '+added+' emplacement(s) média facultatif(s) dans la médiathèque.'):tr('组件已插入，可编辑文字。','Component inserted; edit its text.','Composant inséré ; modifiez son texte.'));
 }catch(e){msg(e.message)}};
 save.onclick=()=>{try{if(!safe())return;const name=prompt(tr('组件名称（默认不保存原文）','Component name (source text will NOT be saved)','Nom du composant (texte non conservé)'),tr('自定义组件','Custom component','Composant personnalisé'));if(name===null)return;const c=C.capture(snapshot(),name,nextId());commit([...custom,c],c.id);msg(tr('仅保存样式与段落角色，不含原文与素材。','Saved structure only, without article text or assets.','Structure enregistrée, sans texte ni ressources.'))}catch(e){msg(e.message)}};
 duplicate.onclick=()=>{try{const c=forUse(get());if(!c)return;const id=nextId();const copy=C.validate({...c,id,name:c.name+' Copy',status:'Draft'});commit([...custom,copy],id)}catch(e){msg(e.message)}};
 rename.onclick=()=>{try{const c=get();if(!own(c))return;const name=prompt(tr('组件名称','Component name','Nom du composant'),c.name);if(name===null)return;commit(custom.map(x=>x.id===c.id?C.validate({...x,name}):x),c.id)}catch(e){msg(e.message)}};
 edit.onclick=()=>{try{const c=get();if(!own(c))return;const text=prompt(tr('逐段编辑文字（换行分隔）','Edit block text (one line per block)','Texte de chaque bloc (une ligne par bloc)'),c.blocks.map(b=>b.text).join('\n'));if(text===null)return;const lines=text.replaceAll('\r','').split('\n');if(lines.length!==c.blocks.length)throw Error('Keep the same number of blocks / 保持段落数量');commit(custom.map(x=>x.id===c.id?C.validate({...x,blocks:x.blocks.map((b,i)=>({...b,text:lines[i]}))}):x),c.id)}catch(e){msg(e.message)}};
 remove.onclick=()=>{try{const c=get();if(!own(c)||!confirm(tr('永久删除此自定义组件？','Permanently delete this custom component?','Supprimer définitivement ce composant ?')))return;commit(custom.filter(x=>x.id!==c.id));msg('Deleted')}catch(e){msg(e.message)}};
 imp.onclick=()=>file.click();file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>650000)throw Error('Component file exceeds size limit');const x=JSON.parse(await f.text()),incoming=x.schema===C.LIB?C.library(x).components:[C.validate(x)];if(new Set(incoming.map(x=>x.id)).size!==incoming.length||incoming.some(x=>all().some(y=>y.id===x.id)))throw Error('Duplicate component ID');commit([...custom,...incoming],incoming[0]?.id);msg(tr('已导入自定义组件','Custom components imported','Composants importés'))}catch(e){msg(e.message)}finally{file.value=''}};
 exp.onclick=()=>{const c=get();if(c)download(c.id+'.component.json',c)};
 expAll.onclick=()=>download('wes-custom-components.json',C.library({schema:C.LIB,components:custom}));
 window.WESComponentLibrary=Object.freeze({open:()=>{if($('navTemplates').getAttribute('aria-pressed')!=='true'||$('workspace').classList.contains('left-collapsed'))$('navTemplates').click();panel.open=true;summary.scrollIntoView({block:'nearest'});summary.focus({preventScroll:true});},selected:()=>get()?structuredClone(get()):null,add:c=>commit([...custom,C.validate(c)],c.id)});
 search.oninput=list;filter.onchange=list;select.onchange=inspect;$('uiLanguage').addEventListener('change',labels);labels();
})();
