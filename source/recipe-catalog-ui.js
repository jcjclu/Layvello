/* T0.2 persistent draft recipe library. Built-in masters are read-only. */
(()=>{
 const R=WESRecipes,builtins=WESRecipeCatalog.map(R.validate),tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh),host=$('leftTemplates');
 const words={
  'GEN-T01':{fr:'Actualités et annonces',en:['Article title','Optional summary','News lead','Partnership or scope','Key facts','Full original quotation','Speaker name and role','Follow-up paragraphs in source order','Optional source note'],fq:['Titre','Résumé facultatif','Introduction','Partenariat ou périmètre','Faits principaux','Citation originale complète','Nom et fonction','Paragraphes dans l’ordre source','Source facultative'],media:[['Optional lead image','Image principale facultative']]},
  'GEN-T02':{fr:'Projet et retour d’expérience',en:['Project title','Challenge and confirmed contribution','Reader’s challenge','Challenge and objectives','Context, needs and scope','Our contribution','Work and approach','Image credit and description','Project results','Verifiable results','Optional contact or link'],fq:['Titre du projet','Défi et contribution confirmée','Problème du lecteur','Défi et objectifs','Contexte, besoins et périmètre','Notre contribution','Travail et méthode','Crédit et légende','Résultats','Résultats vérifiables','Contact ou lien facultatif'],media:[['Lead project image','Image principale du projet'],['Work or process image','Image du travail ou du processus']]},
  'GEN-T03':{fr:'Invitation à un événement',en:['Event title','Event value and date','Context and reason to attend','What we’ll cover','First topic','Second topic','Speakers','Name, role and expertise','Schedule and registration','Date, time, zone and format','Registration instructions'],fq:['Titre de l’événement','Intérêt et date','Contexte et intérêt','Au programme','Premier sujet','Deuxième sujet','Intervenants','Nom, fonction et expertise','Horaires et inscription','Date, heure, fuseau et format','Modalités d’inscription'],media:[['Speaker photo or card','Portrait ou fiche des intervenants'],['Registration QR code','QR code d’inscription']]},
  'GEN-T04':{fr:'Étapes et distinctions',en:['Award or milestone title','Award and distinction','Organizer, year, award and project','Award-winning project','Category and contribution','Optional acknowledgments','Optional official source'],fq:['Titre de la distinction','Prix et distinction','Organisateur, année, prix et projet','Projet primé','Catégorie et contribution','Remerciements facultatifs','Source officielle facultative'],media:[['Award certificate or event photo','Certificat ou photo de la cérémonie'],['Project or team photo','Photo du projet ou de l’équipe']]},
  'GEN-T05':{fr:'Récit illustré',en:['Illustrated story title','Reader benefit and story','Story or reader question','Service or case topic','Creative challenge and solution','Lessons learned','Optional next steps'],fq:['Titre du récit illustré','Intérêt et récit','Récit ou question du lecteur','Service ou étude de cas','Défi créatif et solution','Enseignements','Suites facultatives'],media:[['Opening image','Image d’ouverture'],['Concept image','Image du concept'],['Main image','Image principale'],['Process image','Image du processus'],['Optional closing image','Image finale facultative']]},
  'GEN-T06':{fr:'Récit vidéo',en:['Video title','Optional short summary','Context and reason to watch','Optional closing'],fq:['Titre de la vidéo','Bref résumé facultatif','Contexte et intérêt','Conclusion facultative'],media:[['Video added in WeChat','Vidéo à insérer dans WeChat']]}
 };
 function displayName(recipe){
  if(!recipe||!Object.hasOwn(words,recipe.id))return recipe?.name||'';
  const [zh,en]=recipe.name.split(' / ');
  return tr(zh,en,words[recipe.id].fr);
 }
 // The curated import choices reference the read-only recipe masters.
 // A style selection never compiles placeholder text or media slots.
 function updateImportChoices(select){
  const group=select.querySelector('[data-professional-templates]')||document.createElement('optgroup');
  const prior=select.value;
  group.dataset.professionalTemplates='1';group.dataset.wesLiteral='';
  group.label=tr('专业文章模板','Professional article templates','Modèles éditoriaux professionnels');
  group.replaceChildren(...R.professionalIds.map(id=>new Option(displayName(builtins.find(r=>r.id===id)),'recipe:'+id)));
  if(!group.parentElement)select.insertBefore(group,select.querySelector('[data-custom-templates]'));
  if([...select.options].some(o=>o.value===prior))select.value=prior;
 }
 function localizedRecipe(recipe){
  if(!recipe||!Object.hasOwn(words,recipe.id))return recipe;
  const lexicon=words[recipe.id],name=displayName(recipe);
  const fields=recipe.fields.map((field,i)=>{
   const label=tr(field.label,lexicon.en[i],lexicon.fq[i]);
   return {...field,label,...(field.defaultText===undefined?{sourceText:`【${label}】`}:{sourceText:label,defaultText:label})};
  });
  const slots=recipe.slots.map((slot,i)=>({...slot,label:tr(slot.label.replace(/^Panel \d+ · /,''),...lexicon.media[i])}));
  return {...recipe,name,language:WESLocale.language,fields,slots,preset:{...recipe.preset,name}};
 }
 const modes={Editorial:['编辑','Editorial','Éditorial'],Hybrid:['图文混合','Hybrid','Mixte'],'Visual Story':['图文故事','Illustrated story','Récit illustré'],'Video-led':['视频为主','Video-led','Vidéo']};
 const panel=document.createElement('section');panel.className='custom-library';panel.id='recipeCatalog';panel.dataset.wesLiteral='';host.querySelector('.custom-library').before(panel);
 function mk(tag,id){const e=document.createElement(tag);if(id)e.id=id;e.dataset.wesLiteral='';panel.append(e);return e;}
 const h=mk('h2'),note=mk('p'),search=mk('input','recipeSearch'),select=mk('select','recipeSelect'),info=mk('p','recipeInfo'),slots=mk('ol','recipeSlots'),create=mk('button','recipeCreate'),apply=mk('button','recipeApply'),imp=mk('button','recipeImport'),exp=mk('button','recipeExport'),plan=mk('button','recipePlan'),file=mk('input','recipeFile'),status=mk('p','recipeStatus');
 file.type='file';file.accept='.json,application/json';file.hidden=true;status.setAttribute('role','status');
 for(const b of [create,apply,imp,exp,plan])b.type='button';apply.className='primary';
 let raw=WESScope.storage.getItem(R.KEY),custom=[],failed=false;const msg=s=>status.textContent=s;
 try{custom=raw===null?[]:R.library(JSON.parse(raw)).recipes;R.mergeRecipes(builtins,custom)}catch(e){failed=true;custom=[];msg('Invalid custom library: '+e.message)}
 const all=()=>[...builtins,...custom],get=()=>all().find(x=>x.id===select.value);
 const mini=mk('div','recipeMiniPreview');mini.className='wes-library-preview';panel.insertBefore(mini,info);
 const filter=mk('select','recipeFilter'),searchField=mk('div','recipeSearchField');
 const categoryLabel=mk('label'),templateLabel=mk('label');categoryLabel.htmlFor=filter.id;templateLabel.htmlFor=select.id;
 searchField.append(WESIcons.create('search',16),search);search.type='search';
 const fields=mk('div','recipeFilters');fields.append(searchField,categoryLabel,filter,templateLabel,select);
 const editStructure=mk('button','recipeEditStructure');
 editStructure.type='button';editStructure.setAttribute('aria-haspopup','dialog');
 editStructure.onclick=()=>{
  const selected=localizedRecipe(get());
  if(!selected||failed)return;
  WESRecipeStructure.open(selected,editStructure,(recipe,name)=>{
   const copy=copyName(recipe,name,newId());
   R.compile(copy,{}, {includeOptional:true});
   commit([...custom,copy],copy.id);
   msg(tr('已另存为自定义模板。当前稿件未改动。','Custom template saved. Draft unchanged.','Modèle personnalisé enregistré. Brouillon inchangé.'));
   select.dispatchEvent(new Event('change'));
  });
 };
 const mediaHint=mk('p','recipeMediaHint');
 const actions=mk('div','recipeActions');actions.append(apply,note,create,mediaHint,editStructure,status);apply.setAttribute('aria-describedby',note.id='recipeApplyHint');
 panel.insertBefore(fields,mini);panel.insertBefore(actions,mini);
 const dup=mk('button','recipeDuplicate'),rename=mk('button','recipeRename'),capture=mk('button','recipeCapture'),remove=mk('button','recipeRemove'),previewBtn=mk('button','recipePreview'),exportLib=mk('button','recipeExportLibrary');
 for(const b of [dup,rename,capture,remove,previewBtn,exportLib])b.type='button';
 const extra=mk('details','recipeExtraActions');
 const extraSummary=document.createElement('summary'),extraTitle=document.createElement('span');
 extraSummary.className='wes-shared-disclosure';extraSummary.append(WESIcons.create('chevronRight',16),extraTitle);extra.append(extraSummary);
 function actionGroup(buttons){
  const group=document.createElement('div'),label=document.createElement('h3');
  group.className='recipe-action-group';group.append(label,...buttons);extra.append(group);return label;
 }
 actions.insertBefore(capture,status);
 const manageLabel=actionGroup([dup,rename]);
 const exportLabel=actionGroup([previewBtn,plan,imp,exp,exportLib]);
 const deleteLabel=actionGroup([remove]);
 function commit(next,id){if(failed)throw Error('Custom library unreadable; recover before editing');R.mergeRecipes(builtins,next);raw=R.write(WESScope.storage,{schema:R.LIB,recipes:next},raw);custom=R.library(JSON.parse(raw)).recipes;search.value='';filter.value='all';list();if(id)select.value=id;detail()}
 function newId(){return 'CUSTOM-'+uid()}
 function copyName(r,name,id){return R.validate({...r,id,name,preset:{...r.preset,id,name},approval:'Draft'})}

 function list(){const old=select.value,q=search.value.toLowerCase();select.replaceChildren(...all().filter(r=>(r.id+' '+displayName(r)+' '+tr(...modes[r.mode])).toLowerCase().includes(q)&&(filter.value==='all'||filter.value===r.mode||filter.value==='custom'&&custom.some(x=>x.id===r.id))).map(r=>new Option(displayName(r),r.id)));if([...select.options].some(o=>o.value===old))select.value=old;detail()}
 function detail(){
  const r=localizedRecipe(get());
  try{WESLibraryPreview.show(mini,r?R.compile(r,{}, {includeOptional:true}).state:null)}catch{mini.replaceChildren()}
  for(const b of [create,apply,exp,plan,previewBtn])b.disabled=!r;
  editStructure.disabled=!r||failed;
  dup.disabled=!r||failed;rename.disabled=remove.disabled=!r||failed||!custom.some(x=>x.id===r.id);capture.disabled=imp.disabled=failed;exportLib.disabled=failed;
  info.textContent=r?`${tr(...modes[r.mode])} · ${r.components.length} ${tr('组件','components','composants')} · ${r.slots.length} ${tr('媒体槽位','media slots','emplacements médias')}`:'';
  mediaHint.hidden=!r?.slots.length;
  mediaHint.textContent=mediaHint.hidden?'':tr(
   '新建草稿后，在「图片素材库 → 计划媒体位置」选择图片并定位。',
   'In the new draft, select images in Image library → Planned media and place them.',
   'Dans le nouveau brouillon, sélectionnez les images dans Médiathèque → Médias prévus puis placez-les.'
  );
  if(mediaHint.hidden)create.removeAttribute('aria-describedby');
  else create.setAttribute('aria-describedby',mediaHint.id);
  slots.replaceChildren(...(r?.slots||[]).map(m=>{const li=document.createElement('li');li.textContent=WESRecipeStructure.describe(r,m)+' · '+(m.required?tr('必需','required','requis'):tr('选填','optional','facultatif'));return li}));
 }
 function labels(){
  updateImportChoices($('gptTemplate'));
  if($('wmMixedDialog')?.open)updateImportChoices($('wmMixedTemplate'));
  editStructure.replaceChildren(WESIcons.create('sliders',16),document.createTextNode(tr('编辑结构与媒体槽位','Edit structure and media slots','Modifier la structure et les médias')));
  h.textContent=tr('文章模板','Article templates','Modèles d’article');note.textContent=tr('先预览，再确认','Preview before applying','Prévisualiser avant de confirmer');categoryLabel.textContent=tr('类别','Category','Catégorie');templateLabel.textContent=tr('选择模板','Select a template','Choisir un modèle');search.placeholder=tr('搜索模板','Search templates','Rechercher un modèle');search.setAttribute('aria-label',search.placeholder);select.setAttribute('aria-label',tr('文章模板','Article template','Modèle d’article'));create.textContent=tr('从模板新建独立草稿','Create separate draft','Créer un brouillon distinct');apply.textContent=tr('套用到当前稿件','Apply to this draft','Appliquer à ce brouillon');imp.textContent=tr('导入结构模板 JSON','Import recipe JSON','Importer le modèle JSON');exp.textContent=tr('导出结构模板 JSON','Export recipe JSON','Exporter le modèle JSON');plan.textContent=tr('下载初始媒体槽位清单','Download initial media plan','Exporter le plan média initial');const prior=filter.value;filter.replaceChildren(...[['all',tr('全部类别','All categories','Toutes catégories')],['custom',tr('自定义','Custom','Personnalisés')],...Object.entries(modes).map(([v,n])=>[v,tr(...n)])].map(([v,n])=>new Option(n,v)));filter.value=prior||'all';dup.textContent=tr('复制为自定义模板','Duplicate as custom','Dupliquer en modèle local');rename.textContent=tr('重命名自定义模板','Rename custom template','Renommer le modèle');capture.replaceChildren(WESIcons.create('save',16),document.createTextNode(tr('当前稿件另存模板','Save draft as template','Enregistrer le brouillon comme modèle')));capture.setAttribute('aria-haspopup','dialog');remove.textContent=tr('删除自定义模板','Delete custom template','Supprimer le modèle');previewBtn.textContent=tr('下载 HTML 预览','Download HTML preview','Télécharger aperçu HTML');exportLib.textContent=tr('导出自定义模板库','Export custom library','Exporter bibliothèque locale');extraTitle.textContent=tr('更多模板操作','More template actions','Autres actions du modèle');manageLabel.textContent=tr('模板管理','Manage templates','Gérer les modèles');exportLabel.textContent=tr('预览与文件','Preview and files','Aperçus et fichiers');deleteLabel.textContent=tr('删除','Delete','Suppression');list()}
 filter.onchange=list;search.oninput=list;select.onchange=detail; $('uiLanguage').addEventListener('change',labels);
 const safe=()=>!window.WESMulti?.active()&&!$('preview').classList.contains('direct-mode')&&$('visualPaint').getAttribute('aria-pressed')!=='true'&&pendingGuard();
 create.onclick=()=>{try{const r=localizedRecipe(get());if(!r||!safe()||!persist())return;if(!confirm(tr('新建独立草稿？占位文字需替换，媒体需手动插入。','Create a separate draft? Replace placeholders and insert media manually.','Créer un brouillon distinct ? Remplacez les champs et insérez les médias manuellement.')))return;const c=R.compile(r,{}, {includeOptional:true});const d=newRecord(r.name,c.state,[],r.slots);loadDraft(d.id);msg(tr('已创建草稿，请替换占位字段。','Draft created; replace placeholders.','Brouillon créé ; remplacez les champs.'))}catch(e){msg(e.message)}};
 const readyToPreview=()=>!imageHistoryBusy&&!window.WESMulti?.active()&&!$('preview').classList.contains('direct-mode')&&$('visualPaint').getAttribute('aria-pressed')!=='true'&&!window.WESE1b?.isComposing()&&!hasUnappliedParagraph();
 const previewBusy=()=>tr('请先处理当前段落的修改，或结束批量与画笔编辑。','Finish the current paragraph, batch or style-paint edit first.','Terminez la modification du paragraphe, la sélection multiple ou le pinceau de style.');
 const dialog=document.createElement('dialog');
 dialog.id='recipeApplyDialog';dialog.className='wes-workspace-dialog';dialog.dataset.wesLiteral='';
 dialog.setAttribute('aria-labelledby','recipeApplyTitle');dialog.setAttribute('aria-describedby','recipeApplyScope');
 document.body.append(dialog);
 apply.setAttribute('aria-haspopup','dialog');apply.setAttribute('aria-controls',dialog.id);
 function dialogNode(parent,tag,{className='',id='',text=''}={}){
  const node=document.createElement(tag);if(className)node.className=className;if(id)node.id=id;
  node.textContent=text;
  if(tag==='button')node.type='button';
  parent.append(node);return node;
 }
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('close',()=>{if(!dialog.open){dialog.replaceChildren();apply.focus({preventScroll:true})}});
 apply.onclick=()=>{
  if(dialog.open)return;
  const recipe=localizedRecipe(get());if(!recipe)return;
  if(!readyToPreview()){msg(previewBusy());return;}
  try{
   const before=snapshot(),draftId=active()?.id;
   const beforeKey=JSON.stringify(before),next=R.applyStyleOnly(before,recipe);
   const changed=before.template!==next.template||JSON.stringify(before.style)!==JSON.stringify(next.style);
   dialog.replaceChildren();
   const head=dialogNode(dialog,'div',{className:'workspace-dialog-head'});
   const title=dialogNode(head,'h2',{id:'recipeApplyTitle',text:tr('当前稿件套版预览','Preview template on this draft','Aperçu du modèle sur ce brouillon')});
   title.tabIndex=-1;title.autofocus=true;
   const close=dialogNode(head,'button',{className:'workspace-close'});
   close.setAttribute('aria-label',tr('关闭预览','Close preview','Fermer l’aperçu'));close.append(WESIcons.create('close',18));
   close.onclick=()=>dialog.close();
   const main=dialogNode(dialog,'div',{className:'workspace-dialog-body'});
   dialogNode(main,'strong',{text:recipe.name});
   dialogNode(main,'p',{id:'recipeApplyScope',className:'workspace-help',text:tr('对比标题、摘要和正文排版。应用后会更新全局样式，保留原文、段落顺序、局部样式和现有媒体。','Compare the title, summary and body layout. Applying updates the global style and keeps the source, paragraph order, local styles and existing media.','Comparez le titre, le résumé et la mise en page. L’application met à jour le style global et conserve le texte, l’ordre des paragraphes, les styles locaux et les médias existants.')});
   const comparison=dialogNode(main,'div',{className:'recipe-apply-comparison'});
   const currentPaper=dialogNode(comparison,'div',{id:'recipeApplyBefore',className:'wes-library-preview'});
   const nextPaper=dialogNode(comparison,'div',{id:'recipeApplyAfter',className:'wes-library-preview'});
   const currentOK=WESLibraryPreview.show(currentPaper,before,{metadata:true,label:tr('当前排版','Current layout','Mise en page actuelle')});
   const nextOK=WESLibraryPreview.show(nextPaper,next,{metadata:true,label:tr('套版后','With template style','Avec le style du modèle')});
   if(recipe.slots.length){
    const media=dialogNode(main,'section',{className:'workspace-task recipe-apply-media'});
    dialogNode(media,'h3',{text:tr('模板媒体清单','Template media checklist','Liste des médias du modèle')});
    dialogNode(media,'p',{className:'workspace-help',text:tr('图片和图集请在主预览中核对。以下槽位供手动核对与填充。','Review images and galleries in the main preview. Use this list to check and fill slots manually.','Vérifiez les images et galeries dans l’aperçu principal. Utilisez cette liste pour vérifier et renseigner les emplacements manuellement.')});
    const list=dialogNode(media,'ol');
    for(const slot of recipe.slots){
     const requirement=slot.required?tr('必需','required','requis'):tr('选填','optional','facultatif');
     dialogNode(list,'li',{text:`${WESRecipeStructure.describe(recipe,slot)} · ${requirement}`});
    }
   }
   const feedback=dialogNode(main,'p',{className:'workspace-help',id:'recipeApplyFeedback'});
   feedback.setAttribute('role','status');
   if(!changed)feedback.textContent=tr('当前稿件已使用这套全局样式。','This draft already uses this global style.','Ce brouillon utilise déjà ce style global.');
   const footer=dialogNode(dialog,'div',{className:'workspace-actions recipe-apply-footer'});
   const cancel=dialogNode(footer,'button',{id:'recipeApplyCancel',text:tr('取消','Cancel','Annuler')});
   cancel.onclick=()=>dialog.close();
   const confirm=dialogNode(footer,'button',{id:'recipeApplyConfirm',className:'primary',text:tr('应用全局样式','Apply global style','Appliquer le style global')});
   confirm.disabled=!changed||!currentOK||!nextOK;
   confirm.onclick=()=>{
    if(!readyToPreview()){feedback.textContent=previewBusy();return;}
    if(active()?.id!==draftId||JSON.stringify(snapshot())!==beforeKey){
     feedback.textContent=tr('稿件已变化。请关闭后重新预览。','The draft changed. Close and reopen the preview.','Le brouillon a changé. Fermez puis rouvrez l’aperçu.');
     confirm.disabled=true;return;
    }
    last=before;template=next.template;styleConfig=next.style||null;update();checkpoint();
    dialog.close();msg(tr('全局样式已应用。可用一次撤销恢复。','Global style applied. Undo once to restore the previous layout.','Style global appliqué. Annulez une fois pour retrouver la mise en page précédente.'));
   };
   msg('');dialog.showModal();dialog.scrollTop=0;title.focus({preventScroll:true});
  }catch(e){msg(e.message);}
 };
 imp.onclick=()=>file.click();file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>2100000)throw Error('Recipe file too large');const t=await f.text(),j=JSON.parse(t),incoming=j.schema===R.LIB?R.library(j).recipes:[R.parse(t)];R.mergeRecipes(all(),incoming);commit([...custom,...incoming],incoming[0]?.id);msg(tr('已保存至本地模板库','Saved to local library','Enregistré localement'))}catch(e){msg(e.message)}finally{file.value=''}};
 dup.onclick=()=>{try{const r=get();if(!r)return;const name=prompt(tr('新模板名称','New template name','Nom du modèle'),r.name+' copy');if(name===null)return;const id=newId();commit([...custom,copyName(r,name,id)],id);msg('Draft copy saved')}catch(e){msg(e.message)}};
 rename.onclick=()=>{try{const r=get();if(!custom.some(x=>x.id===r?.id))return;const name=prompt(tr('模板名称','Template name','Nom du modèle'),r.name);if(name===null)return;commit(custom.map(x=>x.id===r.id?copyName(x,name,x.id):x),r.id);msg('Name saved')}catch(e){msg(e.message)}};
 remove.onclick=()=>{try{const r=get();if(!custom.some(x=>x.id===r?.id)||!confirm(tr('删除此自定义模板？','Delete this custom template?','Supprimer ce modèle ?')))return;commit(custom.filter(x=>x.id!==r.id));msg('Deleted')}catch(e){msg(e.message)}};
 capture.onclick=()=>{
  if(failed)return;
  if(!readyToPreview()){msg(previewBusy());return;}
  try{
   const before=snapshot(),draft=active(),mediaPlan=structuredClone(draft?.mediaPlan||[]);
   if(!draft)return;
   const beforeKey=JSON.stringify(before),planKey=JSON.stringify(mediaPlan),draftId=draft.id;
   const name=tr('自定义文章模板','Custom article template','Modèle d’article personnalisé'),id=newId();
   const r=R.capture(before,name,id,{mediaPlan,language:WESLocale.language});
   const skipped=mediaPlan.length-r.slots.length,blank=before.body.split('\n').filter(t=>!t.trim()).length,metrics=before.metrics?.length||0,galleries=before.galleries?.length||0;
   const notices=[];
   if(skipped)notices.push(tr(skipped+' 个失效或空段媒体位置未复制，可重新添加。',skipped+' detached or blank-block media positions are not copied; add them again.',skipped+' positions médias détachées ou vides ne sont pas copiées ; ajoutez-les de nouveau.'));
   if(blank)notices.push(tr('空白行不生成占位段落。','Blank lines do not generate placeholders.','Les lignes vides ne créent pas de champs.'));
   if(metrics)notices.push(tr('双列指标版式需通过指标版式库单独保存。','Save metric layouts separately in the metric layout library.','Enregistrez les dispositions d’indicateurs séparément.'));
   if(galleries)notices.push(tr('图集结构不复制。','Gallery structures are not copied.','Les structures de galeries ne sont pas copiées.'));
   if(!mediaPlan.length)notices.push(tr('此稿件没有预设媒体计划，可在媒体槽位中添加。','No planned media positions yet; add them in Media slots.','Aucun média prévu ; ajoutez des emplacements.'));
   WESRecipeStructure.open(r,capture,(edited,newName)=>{
    if(!readyToPreview()||active()?.id!==draftId||JSON.stringify(snapshot())!==beforeKey||JSON.stringify(active()?.mediaPlan||[])!==planKey)throw Error('CAPTURE_STALE');
    const copy=copyName(edited,newName,id);
    R.compile(copy,{}, {includeOptional:true});commit([...custom,copy],copy.id);
    msg(tr('已保存结构模板，当前稿件未改动。','Structure template saved. Draft unchanged.','Modèle enregistré. Brouillon inchangé.'));
   },{capture:true,notice:notices.join(' ')});
   msg('');
  }catch(e){
   msg(e.message.includes('Unsupported empty/long/table/leading-divider')?tr('当前稿件为空、段落过多、含普通表格或前置分隔线，暂不能保存为完整结构模板。可在个人模板中单独保存全局样式。','This draft is empty, too long, or includes a table or leading divider. Save its global style in Personal templates instead.','Brouillon vide, trop long, avec tableau ou séparateur initial. Enregistrez plutôt son style global dans les modèles personnels.'):e.message);
  }
 };

 previewBtn.onclick=()=>{const r=get();if(r)save(r.id+'.preview.html',R.preview(r),'text/html')};exportLib.onclick=()=>save('custom-article-recipes.json',JSON.stringify(R.library({schema:R.LIB,recipes:custom}),null,2),'application/json');
 exp.onclick=()=>{const r=get();if(r)save(r.id+'.recipe.json',JSON.stringify(r,null,2),'application/json')};plan.onclick=()=>{const r=get();if(r)save(r.id+'.media-plan.json',JSON.stringify({note:'Initial template plan only; not live article anchors. Manual insertion and validation required.',slots:R.compile(r,{}, {includeOptional:true}).media},null,2),'application/json')};
 window.WESRecipeLibrary=Object.freeze({selected:()=>get()?structuredClone(get()):null,displayName,localizedRecipe,add:r=>commit([...custom,R.validate(r)],r.id)});
 labels();
})();
