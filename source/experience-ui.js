/* Existing commands retain their handlers. Only their visual and semantic grouping changes. */
(()=>{
 const el=id=>document.getElementById(id);
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const make=(tag,cls)=>{const node=document.createElement(tag);node.className=cls;return node};
 const group=document.createElement('div');
 group.className='wes-verify-actions';group.setAttribute('role','group');
 const protect=el('lock');
 protect.before(group);
 const assistant=make('button','wes-icon-action');
 assistant.id='formatGuideOpen';assistant.type='button';assistant.dataset.wesLiteral='';
 group.append(assistant,protect,el('navQA'),el('wesDeliveryOpen'),el('copy'),el('moreMenu'));
 const brand=document.querySelector('.brandrow');
 const identity=make('div','wes-header-identity');
 const product=brand.querySelector('h1'),badge=brand.querySelector('.version');
 product.before(identity);
 identity.append(product,el('activeDraftName'));
 badge.hidden=true;badge.removeAttribute('tabindex');
 const utilities=make('div','wes-header-utilities');
 const backup=el('workspaceTools');
 brand.append(utilities);
 utilities.append(el('storageState'),el('gettingStarted'),backup,el('wesSettingsButton'));
 const draftControls=el('saveDraft').closest('.commandgroup');
 draftControls.classList.add('wes-draft-commands');
 const authorActions=make('div','wes-author-actions');
 authorActions.setAttribute('role','group');
 draftControls.before(authorActions);
 draftControls.append(el('historyMenu'));
 const studio=make('div','wes-workshop-actions commandgroup');
 studio.append(el('openCanvasStudio'));
 const revisionControls=el('undo').closest('.commandgroup');
 authorActions.append(draftControls,studio,revisionControls);
 el('rail').prepend(el('toggleLeft'));

 const more=el('moreMenu'),moreTrigger=more.querySelector('summary');
 const overflow=make('div','wes-command-overflow');
 const menuSection=()=>{
  const section=make('section','wes-delivery-group');
  const heading=make('h3','wes-delivery-heading');
  heading.dataset.wesLiteral='';
  section.append(heading);overflow.append(section);
  return {section,heading};
 };
 const overflowEditing=menuSection(),overflowDelivery=menuSection();
 more.querySelector('.menu').prepend(overflow);
 const narrow=matchMedia('(max-width: 679px)');
 const editingCommands=['openCanvasStudio','undo','redo','articleOperationHistory'].map(el);
 const deliveryCommands=['lock','navQA'].map(el);const primaryDelivery=el('wesDeliveryOpen');
 const editingLabels=[
  ['撤销','Undo','Annuler'],['重做','Redo','Rétablir'],['操作记录','Operation log','Journal des actions']
 ];
 let menuCommand=null;
 more.addEventListener('click',event=>{
  const command=event.target.closest('.wes-command-overflow button');
  if(!command||command.disabled)return;
  menuCommand=command;
  queueMicrotask(()=>{
   if(document.querySelector('dialog[open]'))return;
   menuCommand=null;
   moreTrigger.focus({preventScroll:true});
  });
 },true);
 document.addEventListener('close',()=>{
  if(!menuCommand)return;
  queueMicrotask(()=>{
   if(document.querySelector('dialog[open]'))return;
   const target=menuCommand?.getClientRects().length?menuCommand:moreTrigger;
   menuCommand=null;
   target.focus({preventScroll:true});
  });
 },true);
 function fitCommandbar(){
  const focus=document.activeElement;
  const moved=[...editingCommands,...deliveryCommands].includes(focus);
  if(narrow.matches){
   overflowEditing.section.append(...editingCommands);
   overflowDelivery.section.append(...deliveryCommands);assistant.after(primaryDelivery);
  }else{
   studio.append(editingCommands[0]);revisionControls.prepend(...editingCommands.slice(1));
   assistant.after(...deliveryCommands,primaryDelivery);
  }
  overflow.hidden=!narrow.matches;
  if(moved)(focus.getClientRects().length?focus:moreTrigger).focus({preventScroll:true});
 }
 narrow.addEventListener('change',fitCommandbar);
 fitCommandbar();

 const editorbar=document.querySelector('.editorbar');
 const editViews=make('div','wes-editor-views'),previewTools=make('div','wes-preview-tools');
 const modes=make('div','wes-editor-modes');
 editViews.setAttribute('role','group');previewTools.setAttribute('role','group');
 const meta=el('articleMeta'),metaTrigger=meta.querySelector(':scope > summary');
 const width=el('width'),widthLabel=editorbar.querySelector('label[for=width]');
 const widthControl=make('div','wes-preview-width');
 widthControl.append(widthLabel,width);
 modes.append(el('visualtab'),el('sourcetab'));
 editViews.append(meta,modes,el('galleryAdd'),el('visualInsert'));
 previewTools.append(el('jointPreview'),el('openMobilePreview'),widthControl);
 const previewMore=make('details','wes-preview-more');
 const previewMoreTrigger=make('summary','wes-tool-control');
 previewMoreTrigger.append(WESIcons.create('more',18));
 const previewMoreMenu=make('div','wes-preview-more-menu');previewMoreMenu.id='wesPreviewMoreMenu';
 previewMoreTrigger.setAttribute('aria-controls',previewMoreMenu.id);
 previewMore.append(previewMoreTrigger,previewMoreMenu);previewMore.hidden=true;
 previewTools.append(previewMore);
 editorbar.append(editViews,previewTools);
 function fitPreviewBar(){
  const narrow=editorbar.clientWidth<410;
  if(narrow===!previewMore.hidden)return;
  const moved=[el('jointPreview'),widthControl];
  const focus=document.activeElement,wasInMenu=previewMore.contains(focus);
  previewMore.open=false;previewMore.hidden=!narrow;
  if(narrow)previewMoreMenu.append(...moved);
  else{previewTools.prepend(moved[0]);previewMore.before(moved[1]);}
  if(narrow&&moved.some(node=>node.contains(focus)))previewMoreTrigger.focus({preventScroll:true});
  if(!narrow&&wasInMenu)(focus.getClientRects().length?focus:el('openMobilePreview')).focus({preventScroll:true});
 }
 new ResizeObserver(fitPreviewBar).observe(editorbar);fitPreviewBar();
 previewMore.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!previewMore.open)return;
  event.preventDefault();event.stopPropagation();previewMore.open=false;previewMoreTrigger.focus();
 });
 document.addEventListener('pointerdown',event=>{if(previewMore.open&&!previewMore.contains(event.target)&&!event.target.closest('dialog[open]'))previewMore.open=false});
 meta.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.isComposing||!meta.open)return;
  event.preventDefault();event.stopPropagation();meta.open=false;metaTrigger.focus();
 });
 document.addEventListener('pointerdown',event=>{if(meta.open&&!meta.contains(event.target))meta.open=false});

 const draftPicker=el('draftPickerTrigger').parentElement;
 const draftSelection=document.createElement('div');draftSelection.className='wes-draft-selection';
 draftPicker.before(draftSelection);
 const draftActions=document.createElement('details');
 draftActions.className='wes-draft-actions';draftActions.id='wesDraftActions';
 const draftActionTrigger=make('summary','wes-draft-actions-trigger');
 draftActionTrigger.append(WESIcons.create('more',20));
 const draftCommands=el('deleteDraft').closest('.row');
 draftCommands.id='wesDraftCommands';
 draftActionTrigger.setAttribute('aria-controls',draftCommands.id);
 draftCommands.append(el('leftDrafts').querySelector(':scope > .hint'));
 draftActions.append(draftActionTrigger,draftCommands);
 draftSelection.append(draftPicker,draftActions);
 draftActions.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!draftActions.open)return;
  event.preventDefault();event.stopPropagation();draftActions.open=false;draftActionTrigger.focus();
 });
 document.addEventListener('pointerdown',event=>{
  if(draftActions.open&&!draftActions.contains(event.target))draftActions.open=false;
 });
 draftCommands.addEventListener('click',event=>{
  if(!event.target.closest('button:not(:disabled)'))return;
  draftActions.open=false;
  if(!document.querySelector('dialog[open]'))draftActionTrigger.focus({preventScroll:true});
 });
 el('batchDraftDialog').addEventListener('close',()=>{
  if(draftActionTrigger.getClientRects().length)draftActionTrigger.focus({preventScroll:true});
 });

 const toolLabels=[
  ['visualtab','layout',['排版','Layout','Mise en page']],
  ['sourcetab','text',['全文','Full text','Texte intégral']],
  ['visualInsert','imagePlus',['插入图片','Insert image','Insérer une image']],
  ['jointPreview','compare',['图文预览','Preview with images','Aperçu avec images'],true],
  ['openMobilePreview','phone',['手机预览','Phone preview','Aperçu mobile'],true],
  ['openCanvasStudio','artboard',['视觉工作台','Visual Studio','Studio visuel'],true],
 ];
 const ruleControls=make('div','wes-paragraph-divider-actions');
 const paragraphGrid=el('styleBlockReset').parentElement;
 paragraphGrid.classList.add('wes-paragraph-grid');
 paragraphGrid.append(ruleControls);
 for(const id of ['styleBlockReset','copySelected','addRule','removeRule'])el(id).classList.remove('iconbtn');
 ruleControls.append(el('addRule'),el('removeRule'));
 function toolLabel(node,icon,words,compact=false){
  const name=tr(...words);
  let label=node.querySelector(':scope > .wes-tool-label');
  if(!label){
   label=make('span','wes-tool-label');
   label.dataset.wesLiteral='';
   node.replaceChildren(WESIcons.create(icon,16),label);
  }
  label.textContent=name;node.title=name;node.setAttribute('aria-label',name);
  node.dataset.wesLiteral='';
  node.classList.add('wes-tool-control');
  if(compact)node.classList.add('wes-tool-compact');
 }
 function actionName(control,name){
  control.title=name;
  control.setAttribute('aria-label',name);
 }
 function glyph(node,icon,words){
  const name=tr(...words);
  if(!node.querySelector(':scope > svg'))node.replaceChildren(WESIcons.create(icon,16));
  node.title=name;node.setAttribute('aria-label',name);
  node.dataset.wesLiteral='';
 }

 const assets=el('visualAssets');
 const assetTitle=assets.querySelector('h2'),assetHelp=assets.querySelector(':scope > .hint');
 assetTitle.dataset.wesLiteral=assetHelp.dataset.wesLiteral='';
 const files=el('assetFiles'),fileLabel=assets.querySelector('label[for=assetFiles]'),limits=files.nextElementSibling;
 const assetActions=make('div','wes-asset-actions');
 const importButton=make('button','primary wes-icon-action');
 importButton.id='assetPickFiles';importButton.type='button';
 const importName=make('span','wes-asset-action-label');
 importButton.append(WESIcons.create('import',16),importName);
 importButton.addEventListener('click',()=>{if(!files.disabled)files.click()});
 const syncPicker=()=>{importButton.disabled=files.disabled};
 new MutationObserver(syncPicker).observe(files,{attributes:true,attributeFilter:['disabled']});
 fileLabel.before(assetActions);
 assetActions.append(importButton,el('newVisualFromAssets'));
 files.hidden=fileLabel.hidden=true;
 limits.classList.add('wes-asset-limits');
 const assetMetadata=document.createElement('div');
 assetMetadata.className='wes-asset-metadata';
 el('mediaGallery').after(assetMetadata);
 assetMetadata.append(el('assetScope'),el('assetCount'),el('assetPersist'));
 const selected=el('mediaSelectedName'),selectionHead=make('div','wes-asset-selection-head');
 selected.before(selectionHead);selectionHead.append(selected,el('editAssetInStudio'));
 syncPicker();

 const library=el('leftTemplates');
 const resources=document.createElement('div');
 resources.className='wes-resource-tools';
 const kits=el('designKitLibrary');
 kits.before(resources);
 resources.append(kits,el('componentLibrary'));
 const custom=el('customTemplateList').closest('.custom-library');
 const customDisclosure=make('details','wes-custom-style-library');
 customDisclosure.id='wesCustomStyleLibrary';
 const customLabel=make('summary','wes-custom-style-heading');
 const originalCustomHeading=custom.querySelector(':scope > h3');
 custom.before(customDisclosure);customDisclosure.append(customLabel,custom);
 if(originalCustomHeading)originalCustomHeading.hidden=true;

 const visualTools=document.querySelector('#visualAdvanced .visual-actions');
 const direct=el('directMode');
 visualTools.append(direct);
 direct.setAttribute('aria-describedby','directHint');

 function localize(){
  authorActions.setAttribute('aria-label',tr('草稿与编辑工具','Draft and editing tools','Brouillon et outils d’édition'));
  group.setAttribute('aria-label',tr('核对和交付','Verify and deliver','Vérifier et livrer'));
  overflowEditing.heading.textContent=tr('编辑','Edit','Édition');
  overflowDelivery.heading.textContent=tr('核对与交付','Review and deliver','Vérification et livraison');
  actionName(el('newDraft'),tr('新建草稿','New draft','Nouveau brouillon'));
  actionName(el('importDraft'),tr('导入 JSON 草稿或备份（Ctrl/Cmd+O）','Import draft or backup JSON (Ctrl/Cmd+O)','Importer un brouillon ou une sauvegarde JSON (Ctrl/Cmd+O)'));
  actionName(el('exportLibrary'),tr('仅备份草稿与版本（不含图片原文件）','Back up drafts and versions only (no original images)','Sauvegarder seulement les brouillons et versions (sans images originales)'));
  actionName(el('ct'),tr('复制标题','Copy title','Copier le titre'));
  actionName(el('cd'),tr('复制摘要','Copy summary','Copier le résumé'));
  el('tabBlock').title=tr('当前段落','Paragraph','Paragraphe');
  el('tabGlobal').title=tr('整篇样式','Article style','Style de l’article');
  editingCommands.slice(1).forEach((control,i)=>{
   let label=control.querySelector('.wes-command-label');
   if(!label){label=make('span','wes-command-label');label.dataset.wesLiteral='';control.append(label);}
   label.textContent=tr(...editingLabels[i]);
  });
  actionName(el('undo'),tr('撤销（Ctrl/Cmd+Z）','Undo (Ctrl/Cmd+Z)','Annuler (Ctrl/Cmd+Z)'));
  actionName(el('redo'),tr('重做（Ctrl/Cmd+Shift+Z 或 Ctrl+Y）','Redo (Ctrl/Cmd+Shift+Z or Ctrl+Y)','Rétablir (Ctrl/Cmd+Maj+Z ou Ctrl+Y)'));
  editViews.setAttribute('aria-label',tr('编辑视图与插入','Editing views and insert','Vues d’édition et insertion'));
  previewTools.setAttribute('aria-label',tr('预览','Preview','Aperçu'));
  for(const [id,icon,words,compact] of toolLabels)toolLabel(el(id),icon,words,compact);
  toolLabel(el('galleryAdd'),'galleryStack',['插入图集','Insert gallery','Insérer une galerie'],true);
  actionName(previewMoreTrigger,tr('更多编辑与预览操作','More editing and preview actions','Autres actions d’édition et d’aperçu'));
  for(const [id,icon,short,full] of [
   ['gptImport','import',['导入 / 粘贴','Import / paste','Importer / coller'],['导入文件或粘贴 GPT 内容','Import a file or paste GPT content','Importer un fichier ou coller le contenu GPT']],
   ['navQA','check',['预检','Checks','Contrôle'],['发布前检查','Pre-publication checks','Contrôle avant publication']],
   ['copy','copy',['复制正文','Copy','Copier'],['复制排版正文','Copy formatted body','Copier le texte mis en forme']]
  ]){
   const control=el(id);toolLabel(control,icon,short);
   const label=tr(...full);
   control.title=label;control.setAttribute('aria-label',label);
  }
  for(const [id,icon,short,full] of [
   ['styleBlockReset','reset',['重置样式','Reset style','Réinitialiser'],['恢复当前段落默认样式','Reset this paragraph to its default style','Rétablir le style initial de ce paragraphe']],
   ['copySelected','copy',['复制段落','Copy text','Copier le texte'],['复制当前段落富文本','Copy this paragraph with formatting','Copier ce paragraphe avec sa mise en forme']],
   ['addRule','rule',['添加分隔线','Add divider','Ajouter un trait'],['添加段后分隔线','Add a divider after this paragraph','Ajouter un trait après ce paragraphe']],
   ['removeRule','removeRule',['移除分隔线','Remove divider','Retirer le trait'],['移除段后分隔线','Remove the divider after this paragraph','Retirer le trait après ce paragraphe']]
  ]){
   const control=el(id);
   toolLabel(control,icon,short);
   const label=tr(...full);
   control.title=label;control.setAttribute('aria-label',label);
  }
  toolLabel(metaTrigger,'list',['文章信息','Article details','Détails de l’article']);
  metaTrigger.title=tr('编辑标题与摘要','Edit title and summary','Modifier le titre et le résumé');
  const widthName=WESLocale.text('预览宽度');
  widthLabel.textContent=widthName;width.setAttribute('aria-label',widthName);
  width.title=widthName;
  const draftActionsName=tr('草稿操作','Draft actions','Actions du brouillon');
  draftActionTrigger.title=draftActionsName;draftActionTrigger.setAttribute('aria-label',draftActionsName);
  for(const [key,words] of [
   ['color',[['文字色板','Text color palette','Palette de texte'],['应用文字色','Apply text color','Appliquer la couleur du texte'],['清除文字色','Clear text color','Effacer la couleur du texte']]],
   ['background',[['背景色板','Highlight palette','Palette de surlignage'],['应用背景色','Apply highlight','Appliquer le surlignage'],['清除背景色','Clear highlight','Effacer le surlignage']]],
  ]){
   glyph(el('inline-'+key+'-palette-toggle'),'palette',words[0]);
   glyph(el('inline-'+key),'checkmark',words[1]);
   glyph(el('inline-'+key+'-reset'),'reset',words[2]);
  }
  const moreText=document.querySelector('#inlineToolbar .inline-more > summary');
  toolLabel(moreText,'chevronRight',['更多文字操作','More text actions','Autres actions de texte']);
  toolLabel(el('componentManagementLabel'),'chevronRight',['管理组件','Manage components','Gérer les composants']);
  assetTitle.textContent=tr('图片素材库','Image library','Médiathèque');
  assetHelp.textContent=tr('管理当前草稿的素材、插图位置和原文件。','Manage this draft’s images, their placement, and original files.','Gérez les images du brouillon, leur placement et les fichiers d’origine.');
  importName.textContent=tr('导入图片','Import images','Importer des images');
  customLabel.textContent=tr('自定义样式模板','Custom style templates','Modèles de style personnels');
  library.setAttribute('aria-label',tr('模板和设计资源','Templates and design resources','Modèles et ressources de design'));
 }
 el('uiLanguage').addEventListener('change',localize);
 localize();
})();
