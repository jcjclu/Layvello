/* Optional workflow guide and delivery center. */
(()=>{
 'use strict';
 const el=id=>document.getElementById(id),tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||en);
 function make(tag,id,owner){const n=document.createElement(tag);if(id)n.id=id;n.dataset.wesLiteral='';if(owner)owner.append(n);return n}
 const button=(id,owner)=>{const b=make('button',id,owner);b.type='button';return b};
 function deliveryIcon(size){
  const svg=WESIcons.create('package',size);
  svg.classList.add('wes-delivery-glyph');
  svg.firstElementChild.setAttribute('d','M4 7v10l8 4 8-4V7M12 11v10');
  for(const [css,path] of [
   ['wes-delivery-lid','M4 7l8-4 8 4-8 4zM8 5l8 4'],
   ['wes-delivery-arrow','M12 9V2m-3 3 3-3 3 3']
  ]){
   const part=document.createElementNS(svg.namespaceURI,'path');
   part.setAttribute('class',css);part.setAttribute('d',path);svg.append(part);
  }
  return svg;
 }
 const delivery=make('dialog','wesDeliveryCenter',document.body);delivery.className='wes-delivery-center';delivery.setAttribute('aria-labelledby','wesDeliveryTitle');
 const hd=make('div','',delivery);hd.className='wes-guide-head';const dt=make('h2','wesDeliveryTitle',hd),dc=button('wesDeliveryClose',hd);
 const deliveryHeading=make('span','',dt);dt.prepend(deliveryIcon(23));
 dc.className='wes-panel-close';
 const stat=make('p','wesDeliveryAssets',delivery);stat.className='wes-delivery-count';stat.setAttribute('role','status');
 const repair=button('wesDeliveryRepair',delivery);
 repair.hidden=true;
 const qaStatus=make('div','wesDeliveryQAStatus',delivery);qaStatus.className='wes-delivery-qa-status';qaStatus.setAttribute('role','status');
 const resolve=button('wesDeliveryResolve',delivery);resolve.className='wes-delivery-qa';resolve.hidden=true;
 const risk=button('wesDeliveryCompatibility',delivery);risk.className='wes-tiny-advisory';risk.hidden=true;
 const list=make('div','',delivery);list.className='wes-delivery-cards';
 function action(id,icon){const b=button(id,list);b.className='wes-delivery-card';b.append(WESIcons.create(icon,22));const col=make('span','',b),name=make('strong','',col),desc=make('small','',col);return {b,name,desc}}
 const text=action('wesDeliverCopy','copy'),images=action('wesDeliverImages','image'),post=action('wesDeliverPost','package');
 text.b.classList.add('wes-delivery-primary');
 const metadata=make('div','wesDeliveryMetadata',list);metadata.className='wes-delivery-metadata';
 const copyTitle=button('wesDeliverTitle',metadata),copySummary=button('wesDeliverSummary',metadata);
 copyTitle.append(WESIcons.create('copy',16),make('span'));copySummary.append(WESIcons.create('copy',16),make('span'));

 const exports=make('div','wesDeliveryDownloads',list);exports.className='wes-delivery-downloads';exports.append(images.b,post.b);
 const preview=make('details','wesPostContents',delivery);preview.className='wes-post-contents';
 const previewTitle=make('summary','',preview);
 const previewNote=make('p','',preview);previewNote.className='hint';
 const previewFiles=make('ul','wesPostFiles',preview);
 const qa=button('wesDeliverQA',delivery);qa.className='wes-delivery-qa';
 const phone=button('wesDeliverPhone',delivery);phone.className='wes-delivery-qa';phone.setAttribute('aria-haspopup','dialog');phone.setAttribute('aria-controls','mobilePreviewDialog');
 const manual=make('p','wesDeliveryNote',delivery);manual.className='hint';
 const fallback=make('details','wesDeliveryFallback',delivery);fallback.className='wes-post-contents';
 const fallbackTitle=make('span','',make('summary','',fallback));
 const fallbackIntro=make('p','',fallback);fallbackIntro.className='hint';
 const fallbackActions=make('div','',fallback);fallbackActions.className='wes-delivery-fallback-actions';
 const markers=button('wesDeliverMarkers',fallbackActions),compat=button('wesDeliverCompat',fallbackActions);
 fallbackActions.append(images.b);
 const checklist=make('div','wesDeliveryChecklist',fallback);checklist.className='handoff-rows';
 const launch=button('wesDeliveryOpen');launch.className='wes-icon-action wes-delivery-entry';launch.append(deliveryIcon(17),make('span'));launch.setAttribute('aria-haspopup','dialog');launch.setAttribute('aria-controls',delivery.id);el('copy').before(launch);
 function refresh(){
  deliveryHeading.textContent=tr('交付与导出','Delivery & export','Livraison et export');dc.title=tr('关闭交付','Close delivery','Fermer la livraison');dc.setAttribute('aria-label',dc.title);launch.lastChild.textContent=deliveryHeading.textContent;launch.title=deliveryHeading.textContent;launch.setAttribute('aria-label',launch.title);
  text.name.textContent=tr('复制排版正文','Copy formatted body','Copier le texte mis en forme');text.desc.textContent=tr('复制排版正文、指标、已定位图片和图集。标题与摘要可单独复制。','Copy formatted body, metrics, placed images and galleries. Copy the title and summary separately.','Copiez le texte, les indicateurs, les images placées et les galeries. Copiez le titre et le résumé séparément.');
  copyTitle.lastElementChild.textContent=tr('复制标题','Copy title','Copier le titre');
  copySummary.lastElementChild.textContent=tr('复制摘要','Copy summary','Copier le résumé');
  copyTitle.disabled=!$('title').value.trim();copySummary.disabled=!$('digest').value.trim();
  images.name.textContent=tr('下载图片 ZIP','Download image ZIP','Télécharger les images ZIP');images.b.setAttribute('aria-label',images.name.textContent);images.desc.textContent=tr('按文章顺序保存图片与位置清单。','Images in article order, with a placement manifest.','Images dans l’ordre du texte, avec manifeste.');
  post.name.textContent=tr('导出完整 Post ZIP','Export full Post ZIP','Exporter le dossier Post ZIP');post.desc.textContent=tr('正文、标题、摘要、图片及交付记录。','Body, title, summary, assets and handoff records.','Texte, titre, résumé, images et dossier de livraison.');
  qa.textContent=tr('查看发布前检查（推荐）','Review publication checks (recommended)','Vérifications avant publication (recommandées)');
  phone.textContent=tr('手机预览（可选）','Phone preview (optional)','Aperçu mobile (facultatif)');
  manual.textContent=tr('在微信后台粘贴后，请核对图片与位置。','Verify images and placement after pasting into WeChat.','Vérifiez les images et leurs emplacements après le collage dans WeChat.');
  fallbackTitle.textContent=tr('兼容与补传','Compatibility & image recovery','Compatibilité et ajout d’images');
  fallbackIntro.textContent=tr('遇到粘贴异常时，可用兼容复制，或按相同编号和位置补传图片。','If pasting fails, try compatibility copy or upload images using the numbers and positions below.','En cas d’échec du collage, essayez la copie de compatibilité ou ajoutez les images selon les numéros et emplacements ci-dessous.');
  compat.textContent=tr('兼容方式复制正文','Copy body · compatibility','Copier le corps · compatibilité');
  markers.textContent=tr('用编号占位复制单图','Copy with numbered image markers','Copier avec des repères numérotés');
  repair.textContent=tr('前往补回图片','Go to image repair','Rattacher les images manquantes');
  repair.hidden=risk.hidden=true;
  const result=window.WESQARefresh?.().result;
  qaStatus.textContent=result?(result.blocks.length?tr('需处理 '+result.blocks.length+' 项',''+result.blocks.length+' blocker(s) to address',''+result.blocks.length+' blocage(s) à traiter'):tr('本地检查无阻断 · 微信效果仍需实测','No local blockers · verify in WeChat','Aucun blocage local · vérifiez dans WeChat')):'';
  qaStatus.dataset.state=result?.blocks.length?'danger':'info';
  resolve.hidden=!result?.blocks.length;resolve.textContent=tr('查看需处理的问题','Review blockers','Examiner les blocages');
  previewTitle.textContent=tr('查看 Post ZIP 文件清单','Preview Post ZIP contents','Aperçu du contenu du Post ZIP');
  previewFiles.replaceChildren();
  previewNote.textContent=tr('素材库尚未就绪，暂时无法预览。','Preview unavailable while the asset library is loading.','Aperçu indisponible pendant le chargement des images.');
  try{
   const plan=WESDeliveryPlan.forArticle(snapshot(),window.WESPreviewAssets()||[]);
   const ready=WESVisualAssets.available();
   stat.dataset.state=!ready?'info':plan.missing?'danger':plan.unplaced.length?'warning':'info';
   stat.textContent=ready?tr(`已定位 ${plan.placed.length} · 待定位 ${plan.unplaced.length} · 关联文件缺失 ${plan.missing}`,`${plan.placed.length} placed · ${plan.unplaced.length} unplaced · ${plan.missing} missing files`,`${plan.placed.length} placées · ${plan.unplaced.length} non placées · ${plan.missing} fichiers manquants`):tr('素材库尚未就绪','Asset library not ready','Médiathèque indisponible');
   const tiny=plan.placed.filter(WESAssets.tinyImageRisk).length;
   risk.hidden=!ready||!tiny;
   risk.textContent=tr('⚠ '+tiny+' 张极小图片 · 查看兼容副本','⚠ '+tiny+' tiny image(s) · View compatibility copies','⚠ '+tiny+' très petite(s) image(s) · Voir les copies');
   images.b.disabled=!ready||!plan.all.length||!!plan.missing||el('imageDownloadAll').disabled;
   markers.disabled=!ready||!plan.sequence.some(entry=>entry.kind==='image');
   if(fallback.open)WESRenderImageDeliveryList(checklist,plan);
   repair.hidden=!ready||!plan.missing||!window.WESMissingImageOptions().length;
   if(!ready||!preview.open)return;
   if(plan.missing){
    previewNote.textContent=tr('请先恢复缺失的关联图片，再导出 Post ZIP。','Restore missing linked images before exporting the Post ZIP.','Restaurez les images liées manquantes avant d’exporter le Post ZIP.');
    return;
   }
   const imageFiles=WESDeliveryPlan.postImages(plan,WESAssets.normalizeStoredImage);
   previewNote.textContent=tr('预览当前稿件的文件。已定位图片按正文顺序排列，待定位图片列在末尾。','Files for the current draft. Placed images follow article order, with unplaced images last.','Fichiers du brouillon actuel. Les images placées suivent l’ordre du texte, puis viennent les images non placées.');
   for(const path of WESDeliveryPlan.postFilePaths(imageFiles))make('li','',previewFiles).textContent=path;
   for(const {asset,path,placement} of imageFiles){
    const status=placement==='placed'?tr('已定位','Placed','Placée'):tr('待定位','Unplaced','Non placée');
    make('li','',previewFiles).textContent=`${path} · ${asset.name||''} · ${status}`;
   }
  }catch{
   risk.hidden=true;
   stat.dataset.state='warning';stat.textContent=tr('暂时无法读取素材清单','Asset list unavailable','Liste des images indisponible');
   previewNote.textContent=stat.textContent;
   images.b.disabled=markers.disabled=true;
   checklist.replaceChildren();
  }
 }
 window.WESRefreshDeliveryCenter=()=>{if(delivery.open)refresh()};
 launch.onclick=()=>{if(document.querySelector('dialog[open]'))return;fallback.open=false;checklist.replaceChildren();window.WESQARefresh?.();refresh();window.WESMediaReview('delivery');delivery.showModal();dc.focus()};
 preview.addEventListener('toggle',()=>{if(preview.open&&delivery.open)refresh()});
 fallback.addEventListener('toggle',()=>{if(fallback.open&&delivery.open)refresh()});
 resolve.onclick=()=>qa.click();
 risk.onclick=()=>{fallback.open=true;refresh();fallback.scrollIntoView({block:'nearest'});fallback.querySelector('summary').focus({preventScroll:true})};
 dc.onclick=()=>delivery.close();
 delivery.addEventListener('close',()=>{
  const focused=document.activeElement;
  if(!document.querySelector('dialog[open]')&&(focused===document.body||delivery.contains(focused))){
   tourTarget(launch.id).focus({preventScroll:true});
  }
 });
 repair.onclick=()=>{
  delivery.close();
  if(!window.WESOpenMissingImageRepair()){
   refresh();
   delivery.showModal();
   dc.focus();
  }
 };
 function run(id){delivery.close();el(id).click()}
 copyTitle.onclick=()=>$('ct').click();copySummary.onclick=()=>$('cd').click();
 text.b.onclick=()=>{
  // Keep the delivery hub open for successive metadata/body copies. When QA
  // finds a blocker, use the existing guarded transition, never bypass QA.
  if(window.WESQARefresh?.().result?.exportReady)el('copy').click();else run('copy');
 };images.b.onclick=()=>run('imageDownloadAll');post.b.onclick=()=>run('exportPost');qa.onclick=()=>{delivery.close();openQA(tourTarget(launch.id));};
 compat.onclick=()=>run('legacy');
 markers.onclick=()=>{delivery.close();openQA(tourTarget(launch.id),true);};
 phone.onclick=()=>window.WESOpenMobilePreview(phone);
 // The sample uses the same validated restore as a workspace backup.
 const sampleDialog=make('dialog','wesMediaSample',document.body);
 sampleDialog.className='wes-workspace-dialog';
 sampleDialog.setAttribute('aria-labelledby','wesMediaSampleTitle');
 const sampleHead=make('div','',sampleDialog);sampleHead.className='workspace-dialog-head';
 const sampleTitle=make('h2','wesMediaSampleTitle',sampleHead);
 const sampleClose=button('wesMediaSampleClose',sampleHead);
 sampleClose.className='workspace-close';sampleClose.append(WESIcons.create('close',18));
 sampleClose.onclick=()=>sampleDialog.close();
 const sampleBody=make('div','',sampleDialog);sampleBody.className='workspace-dialog-body';
 const sampleCover=make('img','wesMediaSampleCover',sampleBody);
 sampleCover.alt='';sampleCover.src=WESMediaSample.cover.data;
 const sampleDescription=make('p','wesMediaSampleDescription',sampleBody);
 const sampleStatus=make('p','wesMediaSampleStatus',sampleBody);sampleStatus.setAttribute('role','status');
 const sampleLink=make('a','wesMediaSampleOpen',sampleBody);
 sampleLink.className='workspace-open-copy';sampleLink.target='_blank';sampleLink.rel='noopener';
 const sampleRetry=button('wesMediaSampleRetry',sampleBody);
 let sampleOpener=null,sampleTicket=0;
 async function prepareSample(){
  const ticket=++sampleTicket;
  sampleLink.hidden=sampleRetry.hidden=true;sampleLink.removeAttribute('href');
  sampleStatus.textContent=tr('正在准备示例工作区…','Preparing the sample workspace…','Préparation de l’espace d’exemple…');
  try{
   const scope=await WESGetMediaSample();
   if(ticket!==sampleTicket||!sampleDialog.open)return;
   if(scope===WESScope.id){
    sampleStatus.textContent=tr('当前已打开这份示例。','This sample is already open here.','Cet exemple est déjà ouvert ici.');
    return;
   }
   sampleLink.href='#workspace='+scope;
   sampleLink.hidden=false;
   sampleStatus.textContent=tr('示例已准备好，将在新标签页打开。','Sample ready to open in a new tab.','L’exemple est prêt à s’ouvrir dans un nouvel onglet.');
  }catch(error){
   if(ticket!==sampleTicket||!sampleDialog.open)return;
   sampleStatus.textContent=tr('未能创建示例工作区。','The sample workspace could not be created.','Impossible de créer l’espace d’exemple.')+' '+error.message;
   sampleRetry.hidden=false;
  }
 }
 sampleRetry.onclick=prepareSample;
 sampleDialog.addEventListener('close',()=>{
  sampleTicket++;
  const target=sampleOpener?.getClientRects().length?sampleOpener:el('quickHelpTrigger');
  target.focus({preventScroll:true});
  sampleOpener=null;
 });
 window.WESOpenMediaSample=opener=>{
  if(document.querySelector('dialog[open]'))return;
  sampleOpener=opener;
  window.WESSetQuickHelpOpen(false);
  sampleDialog.showModal();
  sampleClose.focus();
  prepareSample();
 };
 // Optional product tour. Highlight current real control, no automatic document operations.
 const KEY='wes.onboarding.tour.v1',tour=make('dialog','wesProductTour',document.body);tour.className='wes-product-tour';tour.setAttribute('aria-labelledby','wesTourTitle');
 const spotlight=make('div','wesTourSpotlight',tour);spotlight.setAttribute('aria-hidden','true');
 const card=make('div','wesTourCard',tour),tourHead=make('div','',card);tourHead.className='wes-tour-head';
 const step=make('div','wesTourStep',tourHead),closeTour=button('wesTourClose',tourHead);
 closeTour.append(WESIcons.create('close',18));closeTour.setAttribute('aria-haspopup','dialog');
 const title=make('h2','wesTourTitle',card),body=make('p','wesTourDescription',card);
 const completionHint=make('p','wesTourCompletionHint',card);completionHint.className='hint';
 const controls=make('div','',card);controls.className='wes-tour-controls';const prev=button('wesTourBack',controls),next=button('wesTourNext',controls);next.className='primary';
 const tryBtn=button('wesTourTry',card);tryBtn.className='wes-tour-try';
 const exit=make('dialog','wesTourExitConfirm',document.body);exit.className='wes-tour-confirm';
 exit.setAttribute('aria-labelledby','wesTourExitTitle');exit.setAttribute('aria-describedby','wesTourExitHint');
 closeTour.setAttribute('aria-controls',exit.id);
 const exitTitle=make('h2','wesTourExitTitle',exit),exitHint=make('p','wesTourExitHint',exit);
 const exitActions=make('div','',exit);exitActions.className='wes-tour-confirm-actions';
 const stay=button('wesTourStay',exitActions),leave=button('wesTourLeave',exitActions);
 leave.className='primary';
 const replayHint=()=>tr(
  '需要时，点顶部的圆形 ⓘ「帮助与示例」，打开「工作流程与引导」。',
  'To return, select the circled i in the header, then choose Workflow guide.',
  'Pour y revenir, cliquez sur le i entouré en haut de la fenêtre, puis sur Guide de prise en main.'
 );
 const chapters=[
  {
   name:['导入','Import','Importer'],
   summary:['选文件、粘贴内容，或打开示例。','Bring in a file, paste content or open the sample.','Ouvrez un fichier, collez du contenu ou essayez l’exemple.'],
   steps:[
    ['gptImport',['导入文章','Import an article','Importer un article'],[
     '选 Word、HTML、Markdown 或文本文件，也可以粘贴内容。提交前先核对预览，留意哪些图片需要另补。',
     'Open a Word, HTML, Markdown or text file, or paste your content. Review the preview and any image warnings before importing.',
     'Ouvrez un fichier Word, HTML, Markdown ou texte, ou collez votre contenu. Vérifiez l’aperçu et les alertes sur les images avant de valider.'
    ],true]
   ]
  },{
   name:['排版','Style','Mettre en page'],
   summary:['选模板、调整段落，按需锁定原文。','Choose a template, style paragraphs and protect the text when needed.','Choisissez un modèle, ajustez les paragraphes et verrouillez le texte au besoin.'],
   steps:[
    ['navTemplates',['模板和组件','Templates and components','Modèles et composants'],[
     '先预览模板，再选套用当前稿件或新建独立草稿。用组件复用标题、引文和其他排版区块。',
     'Preview a template, then apply it to this draft or create a separate one. Reuse headings, quotations and other layout blocks with components.',
     'Prévisualisez un modèle, puis appliquez-le au brouillon ou créez-en un autre. Les composants permettent de réutiliser les titres, citations et autres blocs.'
    ],true],
    ['metricsDelivery',['双列排版','Two columns','Deux colonnes'],[
     '在示例中找到距离和用时，点击右上角的笔即可编辑。新建时，选中两段正文并右键转换，或点击双列按钮插入。',
     'In the sample, use the pencil on the distance and time block to edit it. To create a pair, right-click two selected paragraphs or use the two-column button.',
     'Dans l’exemple, cliquez sur le crayon du bloc distance et durée. Pour créer deux colonnes, faites un clic droit sur deux paragraphes sélectionnés ou utilisez le bouton dédié.'
    ],true],
    ['lock',['保护原文','Protect source text','Protéger le texte'],[
     '原文确认后可锁定标题、摘要和正文。排版和图片仍可调整，点击同一按钮可解锁。',
     'Once the copy is final, lock the title, summary and body. Formatting and images remain editable. Use the same button to unlock.',
     'Une fois le texte validé, verrouillez le titre, le résumé et le corps de l’article. Vous pouvez encore ajuster la mise en page et les images. Le même bouton déverrouille le texte.'
    ],false]
   ]
  },{
   name:['图片与图集','Add media','Ajouter des images'],
   summary:['把单图和横滑图集放到对应段落。','Place single images and swipeable galleries next to the right paragraphs.','Placez des images seules et des galeries à faire défiler aux bons endroits.'],
   steps:[
    ['navAssets',['插入单图','Place a single image','Insérer une image'],[
     '在图片工作台导入本地图。选中正文段落，再把图片定位在段落之前或之后。',
     'Import a local image in the image workspace. Select a paragraph, then place the image before or after it.',
     'Importez une image locale dans l’espace images. Sélectionnez un paragraphe, puis placez l’image avant ou après celui-ci.'
    ],true],
    ['galleryAdd',['插入横滑图集','Add a swipeable gallery','Insérer une galerie à faire défiler'],[
     '先选段落，再按阅读顺序选择图片。可在图集编辑中调整顺序、添加图注或开启滑动提示。',
     'Select a paragraph, then choose images in reading order. In the gallery editor you can reorder them, add captions or turn on the swipe cue.',
     'Sélectionnez un paragraphe, puis choisissez les images dans l’ordre de lecture. Dans l’éditeur de galerie, vous pouvez les réorganiser, ajouter des légendes ou afficher une indication de défilement.'
    ],true]
   ]
  },{
   name:['预览与核对','Review','Prévisualiser et vérifier'],
   summary:['在手机预览看效果，再检查图片定位。','Check the phone layout, then confirm image placement.','Vérifiez le rendu sur téléphone, puis l’emplacement des images.'],
   steps:[
    ['openMobilePreview',['查看手机预览','Open the phone preview','Ouvrir l’aperçu mobile'],[
     '切换手机尺寸，检查换行、图片和图集。横滑到图集末尾，看看最后一张图的图注是否完整。',
     'Try different phone sizes and check line breaks, images and galleries. Swipe to the final card and make sure you can read its caption.',
     'Essayez plusieurs tailles d’écran et vérifiez les retours à la ligne, les images et les galeries. Faites défiler jusqu’à la dernière image et vérifiez que sa légende est lisible en entier.'
    ],true],
    ['navQA',['检查交付内容','Review the draft for delivery','Vérifier le brouillon avant le transfert'],[
     '确认图片都在预期位置，处理缺失文件和待定位图片。粘贴到微信后，再用真实手机复核。',
     'Confirm image placement and resolve missing or unplaced images. After pasting into WeChat, check the result on a real phone.',
     'Vérifiez l’emplacement des images et traitez les fichiers manquants ou les images non placées. Après le collage dans WeChat, contrôlez le résultat sur un vrai téléphone.'
    ],true]
   ]
  },{
   name:['交付与备份','Deliver and back up','Transférer et sauvegarder'],
   summary:['复制到微信、导出交付文件，或备份本地工作区。','Copy to WeChat, export a handoff package or back up this workspace.','Copiez dans WeChat, exportez les fichiers ou sauvegardez votre espace de travail.'],
   steps:[
    ['wesDeliveryOpen',['复制正文或导出','Copy or export your article','Copier ou exporter l’article'],[
     '复制排版正文可带上已定位单图和图集。需要交付文件时选完整 Post ZIP；粘贴后请保存并重开微信草稿核对。',
     'Copy the formatted body with placed images and galleries, or export the full Post ZIP. After pasting, save and reopen the WeChat draft to check it.',
     'Copiez le corps mis en forme avec ses images et galeries, ou exportez le Post ZIP complet. Après le collage, enregistrez puis rouvrez le brouillon WeChat pour le vérifier.'
    ],true],
    ['workspaceTools',['备份本地工作区','Back up your workspace','Sauvegarder l’espace de travail'],[
     '需要迁移或留存时，打开工作区备份与恢复，导出包含草稿、版本和素材的统一备份。',
     'To move or keep a copy of your work, open Workspace backup and restore, then export a full backup with drafts, versions and assets.',
     'Pour déplacer ou conserver une copie de votre travail, ouvrez la sauvegarde de l’espace et exportez une sauvegarde complète avec les brouillons, leurs versions et les médias.'
    ],true]
   ]
  }
 ];
 const steps=chapters.flatMap(chapter=>chapter.steps.map(tool=>({tool,chapter})));
 const route=make('div','wesWorkflowStages',card);
 route.className='wes-workflow-stages';
 card.insertBefore(route,controls);
 const stageButtons=chapters.map(chapter=>{
  const stage=button('',route);
  stage.className='wes-workflow-stage';
  const name=make('strong','',stage),summary=make('span','',stage);
  stage.append(WESIcons.create('chevronRight',16));
  stage.onclick=()=>showStep(steps.findIndex(item=>item.chapter===chapter));
  return {chapter,stage,name,summary};
 });
 const overviewActions=make('div','wesWorkflowActions',card);
 const startWorkflow=button('wesWorkflowStart',overviewActions);
 startWorkflow.className='primary';
 const sampleWorkflow=button('wesWorkflowSample',overviewActions);
 const allStages=button('wesWorkflowOverview',controls);
 controls.append(tryBtn);
 let i=null,returnFocus=null,confirmFocus=null,exitTool=null;
 const welcome=make('div','wesTourWelcome');welcome.className='wes-tour-welcome';document.querySelector('.workspace-header').after(welcome);const wt=make('span','',welcome),sample=button('wesTourSample',welcome),start=button('wesTourStart',welcome),later=button('wesTourLater',welcome);
 function record(){try{WESScope.storage.setItem(KEY,'seen')}catch{}welcome.hidden=true}
 document.addEventListener('wes-import-completed',record);
 function first(){try{return WESScope.storage.getItem(KEY)!=='seen'}catch{return false}}
 welcome.hidden=!first();
 const replay=button('wesTourReplay',el('quickHelpPanel'));const settingsHelp=el('wesHelpDemo')?.parentNode;const replay2=settingsHelp?button('wesTourSettingsReplay',settingsHelp):null;
 const helpHint=settingsHelp?make('p','wesTourSettingsHint',settingsHelp):null;if(helpHint)helpHint.className='hint';
 const helpTrigger=el('quickHelpTrigger');
 function label(){wt.textContent=tr('从上方「导入 / 粘贴」开始，或先试用示例。','Use Import / Paste above, or try a sample.','Utilisez Importer / Coller ci-dessus, ou essayez un exemple.');sample.textContent=tr('试用示例','Try sample','Essayer un exemple');start.textContent=tr('工作流程与引导','Workflow guide','Guide de prise en main');later.textContent=tr('跳过','Skip','Ignorer');replay.textContent=start.textContent;if(replay2)replay2.textContent=replay.textContent;if(helpHint)helpHint.textContent=replayHint();
  for(const {chapter,name,summary} of stageButtons){
   name.textContent=tr(...chapter.name);
   summary.textContent=tr(...chapter.summary);
  }
  startWorkflow.textContent=tr('从导入开始','Start with import','Commencer par l’import');
  sampleWorkflow.textContent=tr('试用多媒体示例','Try the multimedia sample','Essayer l’exemple multimédia');
  allStages.textContent=tr('所有阶段','All stages','Toutes les étapes');
  closeTour.setAttribute('aria-label',tr('退出引导','Exit tour','Quitter la visite'));
  sampleTitle.textContent=tr('多媒体示例','Multimedia sample','Exemple multimédia');
  sampleClose.setAttribute('aria-label',tr('关闭示例','Close sample','Fermer l’exemple'));
  sampleDescription.textContent=tr(
   '试着编辑一篇带双列数据、单图、横滑图集和引文的虚构散步手记。',
   'Edit a fictional walking journal with two columns, a standalone image, a swipe gallery and a quotation.',
   'Modifiez un carnet de promenade fictif avec deux colonnes, une image, une galerie à faire défiler et une citation.'
  );
  sampleLink.textContent=tr('打开示例工作区','Open sample workspace','Ouvrir l’espace d’exemple');
  sampleRetry.textContent=tr('重试','Retry','Réessayer');
  stay.textContent=tr('继续学习','Continue tour','Continuer la visite');labelExit();
  refresh();if(tour.open)render()}
 function tourTarget(id){
  const command=el(id),menu=command?.closest('details');
  return menu&&!menu.open?menu.querySelector('summary'):command;
 }
 function place(){
  if(!tour.open)return;const r=i===null?null:tourTarget(steps[i].tool[0])?.getBoundingClientRect();const visible=r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
  spotlight.hidden=!visible;
  if(visible){
   const round=Math.max(r.width,r.height)/Math.min(r.width,r.height)<=1.25;
   spotlight.toggleAttribute('data-round',round);
   const diameter=Math.min(Math.max(r.width,r.height)+10,innerWidth-4,innerHeight-4);
   const left=round?Math.max(2,Math.min(r.left+(r.width-diameter)/2,innerWidth-diameter-2)):Math.max(2,r.left-5);
   const top=round?Math.max(2,Math.min(r.top+(r.height-diameter)/2,innerHeight-diameter-2)):Math.max(2,r.top-5);
   const width=round?diameter:Math.min(innerWidth-2,r.right+5)-left;
   const height=round?diameter:Math.min(innerHeight-2,r.bottom+5)-top;
   Object.assign(spotlight.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  }
  const w=card.offsetWidth,h=card.offsetHeight,clamp=(v,max)=>Math.max(8,Math.min(v,Math.max(8,max-8)));
  let x=visible?clamp(r.left,innerWidth-w):clamp((innerWidth-w)/2,innerWidth-w),y=visible&&r.bottom+h+16<=innerHeight?r.bottom+12:visible&&r.top-h-16>=0?r.top-h-12:clamp((innerHeight-h)/2,innerHeight-h);
  // If target is a rail item, prefer right-side card at desktop.
  if(visible&&r.width<65&&r.right+w+20<innerWidth&&r.top>110){x=r.right+12;y=clamp(r.top,innerHeight-h)}
  Object.assign(card.style,{left:x+'px',top:clamp(y,innerHeight-h)+'px'});
 }
 function render(){
  const overview=i===null;
  card.toggleAttribute('data-workflow-overview',overview);
  route.hidden=overviewActions.hidden=!overview;
  step.hidden=controls.hidden=overview;
  completionHint.hidden=tryBtn.hidden=true;
  if(overview){
   title.textContent=tr('工作流程与引导','Workflow guide','Guide de prise en main');
   body.textContent=tr('选一个阶段，或从导入开始。','Choose a stage or start with import.','Choisissez une étape ou commencez par l’import.');
  }else{
   const {chapter,tool:[id,name,description,action]}=steps[i];
   const last=i===steps.length-1;
   step.textContent=tr(...chapter.name)+' · '+(i+1)+' / '+steps.length;
   title.textContent=tr(...name);
   body.textContent=tr(...description);
   prev.textContent=tr('上一步','Back','Précédent');
   prev.disabled=i===0;
   next.textContent=last?tr('完成','Done','Terminé'):tr('下一步','Next','Suivant');
   tryBtn.textContent=tr('打开此功能','Open this tool','Ouvrir cet outil');
   tryBtn.hidden=!action||!tourTarget(id)?.getClientRects().length;
   tryBtn.disabled=!!el(id)?.disabled;
   allStages.classList.toggle('only-action',tryBtn.hidden);
   completionHint.hidden=!last;
   completionHint.textContent=replayHint();
  }
  place();
 }
 function showStep(index){
  const previousChapter=steps[i]?.chapter;
  i=index;
  render();
  card.scrollTop=0;
  const target=i===null?(stageButtons.find(item=>item.chapter===previousChapter)||stageButtons[0]).stage:next;
  target.focus();
 }
 function begin(opener){
  if(document.querySelector('dialog[open]'))return;
  returnFocus=opener;
  record();
  window.WESSetQuickHelpOpen(false);
  tour.showModal();
  showStep(null);
 }
 function finish(){record();tour.close()}
 function labelExit(){
  exitTitle.textContent=exitTool?tr('退出引导并打开此功能？','Exit the tour and open this tool?','Quitter la visite et ouvrir cet outil ?'):tr('退出操作引导？','Exit the tour?','Quitter la visite ?');
  exitHint.textContent=replayHint();
  leave.textContent=exitTool?tr('退出并打开','Exit and open','Quitter et ouvrir'):tr('直接退出','Exit guide','Quitter la visite');
 }
 function askExit(tool=null){if(!tour.open||exit.open)return;exitTool=tool;confirmFocus=document.activeElement;labelExit();exit.showModal();(tool?stay:leave).focus();}
 function keepLearning(){
  const focus=confirmFocus||closeTour;exitTool=null;confirmFocus=null;
  exit.close();focus.focus({preventScroll:true});
 }
 sample.onclick=()=>{record();window.WESOpenMediaSample(helpTrigger)};
 start.onclick=()=>begin(helpTrigger);
 later.onclick=record;
 replay.onclick=()=>begin(helpTrigger);
 if(replay2)replay2.onclick=()=>{el('wesSettings').close();begin(el('wesSettingsButton'))};
 startWorkflow.onclick=()=>showStep(0);
 sampleWorkflow.onclick=()=>{finish();window.WESOpenMediaSample(returnFocus||helpTrigger);};
 allStages.onclick=()=>showStep(null);
 prev.onclick=()=>{if(i>0)showStep(i-1);};
 next.onclick=()=>{if(i===steps.length-1)finish();else showStep(i+1);};
 closeTour.onclick=()=>askExit();stay.onclick=keepLearning;
 exit.addEventListener('cancel',event=>{event.preventDefault();keepLearning();});
 leave.onclick=()=>{
  const tool=exitTool?el(exitTool):null;exitTool=null;confirmFocus=null;
  if(tool)returnFocus=tourTarget(tool.id);
  exit.close();finish();tool?.click();
 };
 tryBtn.onclick=()=>{if(i!==null&&!tryBtn.disabled)askExit(steps[i].tool[0]);};
 tour.addEventListener('cancel',e=>{e.preventDefault();askExit()});tour.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))(returnFocus?.isConnected&&!returnFocus.closest('[hidden]')?returnFocus:helpTrigger).focus({preventScroll:true})});
 window.addEventListener('resize',place);document.addEventListener('scroll',place,true);el('uiLanguage').addEventListener('change',label);label();
})();
