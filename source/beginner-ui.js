/* Progressive disclosure: keeps existing IDs and actions. */
(()=>{
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const header=document.querySelector('.workspace-header'),versions=$('leftVersions');
 const historyMenu=document.createElement('details');historyMenu.id='historyMenu';historyMenu.className='history-menu';const trigger=document.createElement('summary');trigger.dataset.wesLiteral='';trigger.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4-2v6l4 2"/></svg><span></span><span class="history-count"></span><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-hidden="true"><path d="m3 4 3 3 3-3"/></svg>';historyMenu.append(trigger,versions);header.querySelector('.locale-picker').before(historyMenu);header.classList.add('compact-history-header');
 const menu=$('moreMenu').querySelector('.menu');for(const id of ['importDraft','exportLibrary']){const b=$(id);const label=document.createElement('span');label.dataset.wesLiteral='';b.append(label);b.classList.add('menu-labeled');menu.prepend(b);}
 const unreadVersions=new Map();
 const dot=document.createElement('span');
 dot.className='wes-version-unread';dot.hidden=true;dot.setAttribute('aria-hidden','true');trigger.append(dot);
 trigger.setAttribute('aria-controls',versions.id);
 function labels(){
  const list=$('versionList'),count=list.options.length;
  const id=unreadVersions.get(active()?.id);
  const hasNew=!!id&&Array.from(list.options).some(option=>option.value===id);
  dot.hidden=!hasNew;
  trigger.querySelector('span').textContent=tr('版本历史','Versions','Versions');
  trigger.querySelector('.history-count').textContent=String(count);
  const name=tr(`版本历史（${count}）`,`Version history (${count})`,`Historique des versions (${count})`);
  const badge=hasNew?tr(' · 有新版本',' · New version',' · Nouvelle version'):'';
  trigger.title=name+badge;trigger.setAttribute('aria-label',name+badge);
  $('importDraft').lastElementChild.textContent=tr('导入 JSON / 恢复备份','Import JSON / restore backup','Importer JSON / restaurer');
  $('exportLibrary').lastElementChild.textContent=tr('仅备份草稿与版本','Back up drafts and versions only','Sauvegarder seulement les brouillons et versions');
 }
 document.addEventListener('wes-version-saved',event=>{
  const {draftId,versionId}=event.detail;
  unreadVersions.set(draftId,versionId);labels();
 });
 trigger.addEventListener('click',()=>{
  if(!historyMenu.open){unreadVersions.delete(active()?.id);labels();}
 });
 // A local workspace preference, not a document setting. Full mode retains existing actions.
 const mode=document.createElement('div');mode.id='workspaceDensity';mode.dataset.wesLiteral='';
 mode.setAttribute('role','radiogroup');historyMenu.before(mode);
 const densityChoices=[false,true].map(value=>{
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='radio';input.name='wes-density';input.value=value?'full':'simple';
  input.id=value?'wesDensityFull':'wesDensitySimple';
  const text=document.createElement('strong'),hint=document.createElement('small');
  input.onchange=()=>{if(input.checked)density(value)};
  label.append(input,text,hint);mode.append(label);
  return {input,text,hint,value};
 });
 let full=false;try{full=WESScope.storage.getItem('wes.workspace.density.v1')==='full';}catch{}
 const visualTools=document.querySelector('.visual-actions'),directBar=document.querySelector('.direct-bar'),advanced=document.createElement('details'),advSummary=document.createElement('summary');advanced.id='visualAdvanced';advanced.className='visual-disclosure';advSummary.dataset.wesLiteral='';advanced.append(advSummary);visualTools.before(advanced);advanced.append(visualTools,directBar);
 const insert=$('visualInsert');if(insert){insert.classList.add('compact-insert');const ib=document.createElementNS('http://www.w3.org/2000/svg','svg');ib.setAttribute('viewBox','0 0 24 24');ib.setAttribute('width','16');ib.setAttribute('height','16');ib.setAttribute('fill','none');ib.setAttribute('stroke','currentColor');ib.setAttribute('stroke-width','1.7');ib.setAttribute('aria-hidden','true');const path=document.createElementNS(ib.namespaceURI,'path');path.setAttribute('d','M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8h.01');ib.append(path);insert.prepend(ib);$('sourcetab').after(insert);}
 function densityLabels(){
  mode.setAttribute('aria-label',tr('编辑工具密度','Tool density','Densité des outils'));
  for(const {input,text,hint,value} of densityChoices){
   input.checked=full===value;
   text.textContent=value?tr('完整工作区','Full workspace','Espace complet'):tr('简洁工作区','Simple workspace','Espace simplifié');
   hint.textContent=value?tr('展开侧栏和编辑工具，方便排版与配图。','Keep the sidebar and editing tools open for layout and images.','Affichez le volet et les outils pour la mise en page et les images.'):tr('收起侧栏和更多工具，专注写作。','Collapse the sidebar and extra tools to focus on writing.','Repliez le volet et les outils pour vous concentrer sur le texte.');
  }
  advSummary.textContent=tr('编辑工具','Editing tools','Outils d’édition');}
 function density(v,initial=false){full=v;$('workspace').classList.toggle('simple-workspace',!full);advanced.open=full||$('directMode').getAttribute('aria-pressed')==='true';if(!initial||!full){const closed=$('workspace').classList.contains('left-collapsed');if(full&&closed||!full&&!closed)$('toggleLeft').click();}densityLabels();if(!initial)try{WESScope.storage.setItem('wes.workspace.density.v1',full?'full':'simple');}catch{}}
 density(full,true);$('uiLanguage').addEventListener('change',densityLabels);
 // Supplemental help belongs in the header, not in the article canvas.
 const help=document.createElement('div');help.id='gettingStarted';help.className='header-help';help.dataset.wesLiteral='';
 const hs=document.createElement('button');hs.id='quickHelpTrigger';hs.type='button';hs.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>';
 const hp=document.createElement('div');hp.id='quickHelpPanel';hp.className='quick-help-panel';hp.hidden=true;const htitle=document.createElement('strong'),hbody=document.createElement('p');const demo=document.createElement('button');demo.id='quickHelpDemo';demo.type='button';demo.className='quick-help-demo';demo.dataset.wesLiteral='';hp.append(htitle,hbody,demo);help.append(hs,hp);header.querySelector('.brandrow h1').after(help);
 hs.setAttribute('aria-controls',hp.id);
 hs.setAttribute('aria-expanded','false');
 function reveal(show){
  hp.hidden=!show||!!document.querySelector('dialog[open]');
  hs.setAttribute('aria-expanded',String(!hp.hidden));
  if(hp.hidden)return;
  const r=hs.getBoundingClientRect();
  hp.style.left=Math.max(8,Math.min(r.left,innerWidth-hp.offsetWidth-8))+'px';
  hp.style.top=Math.max(8,Math.min(r.bottom+7,innerHeight-hp.offsetHeight-8))+'px';
 }
 window.WESSetQuickHelpOpen=reveal;
 hs.addEventListener('click',()=>reveal(hp.hidden));
 help.addEventListener('focusout',e=>{if(!help.contains(e.relatedTarget))reveal(false)});
 document.addEventListener('pointerdown',e=>{if(!help.contains(e.target))reveal(false)});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!hp.hidden){reveal(false);hs.focus();e.preventDefault();e.stopPropagation();}
 },true);
 window.addEventListener('resize',()=>{if(!hp.hidden)reveal(true)});
 demo.onclick=()=>window.WESOpenMediaSample(hs);
 function helpLabels(){
  demo.textContent=tr('试用多媒体示例','Try the multimedia sample','Essayer l’exemple multimédia');
  const title=tr('帮助与示例','Help and sample','Aide et exemple');
  hs.setAttribute('aria-label',title);hs.title=title;htitle.textContent=title;
  hbody.textContent=tr(
   '可以先试一篇图文稿，也可以跟着引导熟悉工作台。',
   'Try editing a finished example or take a short tour of the workspace.',
   'Essayez un article illustré ou suivez la visite de l’espace de travail.'
  );
 }
 // Put secondary paragraph operations behind a disclosure. Basic type, color, size and bold stay in view.
 const row=$('styleBlockReset').parentNode,more=document.createElement('details'),summary=document.createElement('summary');more.className='style-disclosure paragraph-actions';summary.dataset.wesLiteral='';row.before(more);more.append(summary,row);
 function refresh(){labels();helpLabels();summary.textContent=tr('更多段落操作','More paragraph actions','Autres actions de paragraphe');}
 $('uiLanguage').addEventListener('change',refresh);new MutationObserver(labels).observe($('versionList'),{childList:true});new MutationObserver(labels).observe($('lockState'),{childList:true,characterData:true,subtree:true});
 // Keep history popover inside the viewport in every locale and at narrow widths.
 function placeHistory(){if(!historyMenu.open)return;const r=trigger.getBoundingClientRect(),width=Math.min(330,innerWidth-20),top=Math.min(r.bottom+6,Math.max(8,innerHeight-90));versions.style.left=Math.max(10,Math.min(r.right-width,innerWidth-width-10))+'px';versions.style.top=top+'px';versions.style.maxHeight=Math.max(60,innerHeight-top-10)+'px';}
 historyMenu.addEventListener('toggle',placeHistory);window.addEventListener('resize',placeHistory);$('uiLanguage').addEventListener('change',()=>requestAnimationFrame(placeHistory));
 const refreshVersionIcons=()=>{
  const glyph=trigger.querySelector('svg:first-child');
  glyph?.replaceWith(WESIcons.create('versionFile',17));
  const headerGlyph=versions.querySelector('.version-label svg');
  headerGlyph?.replaceWith(WESIcons.create('versionFile',17));
  $('restoreVersion').prepend(WESIcons.create('restoreCycle',16));
 };
 queueMicrotask(refreshVersionIcons);
 const restored=document.createElement('p');restored.id='wesVersionFeedback';restored.dataset.wesLiteral='';
 versions.append(restored);
 let restoreTimer;
 function closeHistory(){historyMenu.open=false;trigger.focus({preventScroll:true});}
 document.addEventListener('wes-version-restored',()=>{
  restored.textContent=tr('版本已恢复。恢复前的稿件已存为版本。','Version restored. The previous draft was saved as a version.','Version restaurée. Le brouillon précédent a été enregistré comme version.');
  window.WESActionFeedback?.show('restoreVersion','restore');
  clearTimeout(restoreTimer);restoreTimer=setTimeout(()=>{if(historyMenu.open)closeHistory()},2100);
 });
 trigger.addEventListener('click',()=>{if(!historyMenu.open){clearTimeout(restoreTimer);restored.textContent='';}});
 historyMenu.addEventListener('click',e=>{if(e.target.closest('#saveVersion'))setTimeout(closeHistory,0);});
 document.addEventListener('click',e=>{if(!historyMenu.contains(e.target))historyMenu.open=false;});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&historyMenu.open)closeHistory();});refresh();
})();

/* one contextual paragraph inspector; whole-text editing remains separate. */
(()=>{
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const pane=$('rightBlock'), text=$('rightText'), toolbar=$('inlineToolbar'), textarea=$('paraText');
 const meta=$('selectedLabel');meta.after(text);pane.classList.add('unified-inspector');text.classList.add('paragraph-content');$('editSelection').hidden=true;
 // Text is immediately below its commit row. Selection tools follow the selected text.
 textarea.after(toolbar);
 const layout=document.createElement('h3');layout.id='paragraphLayoutHeading';layout.dataset.wesLiteral='';pane.querySelector('label[for="role"]').before(layout);
 const note=document.createElement('p');note.className='inspector-scope-hint';note.dataset.wesLiteral='';layout.after(note);
 const help=text.querySelector(':scope > p.hint');if(help)help.hidden=true;
 const more=toolbar.querySelector('.inline-more'),sum=more.querySelector('summary');
 // Keep More in a full-width row when expanded, without relocating its summary.
 const bottom=toolbar.querySelector('.inline-bottom');bottom.classList.add('stable-more');
 bottom.append($('inlineReset'));
 const label=(el,zh,en,fr)=>{el.dataset.wesLiteral='';el.textContent=tr(zh,en,fr);};
 function refresh(){label(pane.querySelector('.pane-title'),'段落编辑','Paragraph editor','Éditeur de paragraphe');label($('tabBlock'),'当前段落','Paragraph','Paragraphe');label($('tabGlobal'),'整篇样式','Article style','Style de l’article');label(layout,'段落排版','Paragraph layout','Mise en page du paragraphe');label(note,'只调整当前段落的默认样式；上方文字格式可选择应用范围。','Default style for this paragraph only. Text formatting above has its own scope.','Style par défaut de ce paragraphe uniquement. La mise en forme du texte ci-dessus a sa propre portée.');label($('visualtab'),'文章预览','Article preview','Aperçu de l’article');label($('sourcetab'),'全文原文','Full article text','Texte intégral');$('visualtab').title=$('visualtab').textContent;$('sourcetab').title=$('sourcetab').textContent;label($('editParagraph'),'返回段落编辑','Back to paragraph','Retour au paragraphe');label($('editWhole'),'全文原文','Full article text','Texte intégral');label(sum,'更多文字操作','More text actions','Autres actions de texte');}
 $('uiLanguage').addEventListener('change',refresh);refresh();
})();
