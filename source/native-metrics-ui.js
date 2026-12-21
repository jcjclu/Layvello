/* Native dual metrics: stable anchor, one draft/history commit, no network. */
(()=>{
 'use strict';
 const M=WESDualMetrics,N=WESNativeMetrics,tr=(z,e,f)=>({zh:z,en:e,fr:f}[WESLocale.language]||z);
 const p=$('preview'),body=$('body'),make=(tag,txt,cls)=>{const n=document.createElement(tag);n.dataset.wesLiteral='';if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
 const btn=make('button','','wm-launch');btn.id='metricsDelivery';btn.type='button';btn.setAttribute('aria-haspopup','dialog');$('galleryAdd').after(btn);
 const icon=()=>{const span=make('span','','wm-glyph');span.setAttribute('aria-hidden','true');span.innerHTML='<i><b></b><b></b></i><i><b></b><b></b></i>';return span};
 const caption=make('span');btn.append(icon(),caption);
 const dialog=make('dialog');dialog.id='wmEditor';dialog.setAttribute('aria-labelledby','wmTitle');document.body.append(dialog);
 const head=make('header'),heading=make('h2');heading.id='wmTitle';const close=make('button');close.type='button';head.append(heading,close);
 const main=make('div','','wm-main'),form=make('section','','wm-controls'),paper=make('section','','wm-preview'),preview=make('article','','wm-paper');const previewHeading=make('div','','wm-preview-head');paper.append(previewHeading,preview);main.append(paper,form);
 const info=make('p','','wm-muted'),anchor=make('select'),mode=make('select'),input=make('textarea');input.id='wmPaste';input.rows=3;input.spellcheck=false;
 const status=make('p','','wm-status');status.setAttribute('role','status');
 const cardHost=make('div','','wm-fields'),actions=make('div','','wm-actions'),pasteActions=make('div','','wm-actions');
 const field=(par,label,node)=>{const f=make('label',null,'wm-field');f.append(make('span',label),node);par.append(f);return f};
 function button(par,id,label,fn){const b=make('button',label);b.type='button';b.id=id;b.onclick=fn;par.append(b);return b}
 const placement=make('div','','wm-placement');form.append(placement);const aLabel=field(placement,'',anchor),mLabel=field(placement,'',mode);mode.append(new Option('','dual'),new Option('','single'));
 form.prepend(info);
 const sources=make('details','','wm-source-details'),sourceTitle=make('summary');sources.append(sourceTitle);form.append(sources);const inputLabel=field(sources,'',input);inputLabel.classList.add('wm-paste-field');
 const parseBtn=button(pasteActions,'wmParse','',()=>parsePaste()),fromSource=button(pasteActions,'wmSource','',()=>fromParagraphs()),sample=button(pasteActions,'wmSample','',()=>loadSample()),file=make('input');file.type='file';file.accept='.json,application/json';file.hidden=true;sources.append(file,pasteActions);
 const replaceSource=button(pasteActions,'wmReplaceSource','',()=>stageReplace());const template=button(pasteActions,'wmTemplate','',()=>{file.value='';file.click()});
 const presetHost=make('div','','wm-presets'),groupNav=make('div','','wm-group-nav'),batchBar=make('div','','wm-batch-bar'),batchPanel=make('section','','wm-batch-panel');batchPanel.hidden=true;const multiBtn=button(batchBar,'wmMulti','',()=>toggleMulti()),allBtn=button(batchBar,'wmSelectAll','',()=>selectAll()),clearBtn=button(batchBar,'wmClearCards','',()=>{selectedCards.clear();refreshBatch()});const count=make('span','','wm-muted');count.id='wmMultiCount';count.setAttribute('role','status');batchBar.append(count);const layoutTools=make('div','','wm-layout-tools'),layoutFile=make('input');layoutFile.id='wmLayoutFile';layoutFile.type='file';layoutFile.accept='.json,application/json';layoutFile.hidden=true;
 const saveLayout=button(layoutTools,'wmSaveLayout','',()=>downloadLayout()),loadLayout=button(layoutTools,'wmLoadLayout','',()=>{try{requireLayout();layoutFile.value='';layoutFile.click()}catch(e){say(e.message,true)}});layoutTools.append(layoutFile);
 const shelf=make('details','','wm-layout-shelf');shelf.id='wmLayoutShelf';const shelfTitle=make('summary');shelfTitle.id='wmLayoutShelfTitle';shelf.append(shelfTitle);
 const shelfRow=make('div','','wm-shelf-row'),shelfSelect=make('select');shelfSelect.id='wmSavedLayoutSelect';shelfRow.append(shelfSelect);const shelfApply=button(shelfRow,'wmSavedLayoutApply','',()=>applySavedLayout());shelf.append(shelfRow);
 const shelfNameRow=make('div','','wm-shelf-row'),shelfName=make('input');shelfName.id='wmSavedLayoutName';shelfName.type='text';shelfName.maxLength=60;shelfNameRow.append(shelfName);const shelfSave=button(shelfNameRow,'wmSaveNamedLayout','',()=>changeLibrary('add'));shelf.append(shelfNameRow);
 const shelfManage=make('details','','wm-shelf-manage'),shelfManageTitle=make('summary');shelfManage.append(shelfManageTitle);const shelfTools=make('div','','wm-shelf-tools'),shelfRename=button(shelfTools,'wmRenameLayout','',()=>changeLibrary('rename')),shelfRemove=button(shelfTools,'wmDeleteLayout','',()=>changeLibrary('remove')),shelfExport=button(shelfTools,'wmExportNamedLayout','',()=>exportSavedLayout());shelfManage.append(shelfTools);shelf.append(shelfManage);
 const shelfStatus=make('p','','wm-shelf-status');shelfStatus.id='wmLayoutLibraryStatus';shelfStatus.setAttribute('role','status');shelf.append(shelfStatus);
 form.append(presetHost,shelf,layoutTools,batchBar,groupNav,cardHost,batchPanel,actions);const add=button(actions,'wmAdd','',()=>{try{groups=M.add(groups);activeGroup=groups.length-1;activeCard=0;drawFields();render()}catch(e){say(e.message,true)}});const addStyled=button(actions,'wmAddStyled','',()=>{try{requireLayout();if(replaceIds)throw Error('Source conversion is fixed');groups=N.repeatLayoutGroup(groups,activeGroup);activeGroup=groups.length-1;activeCard=0;drawFields();render()}catch(e){say(e.message,true)}});
 const footer=make('footer'),remove=button(footer,'wmRemove','',()=>commit(true)),cancel=button(footer,'wmCancel','',()=>dialog.close()),apply=button(footer,'wmApply','',()=>commit(false));apply.classList.add('primary');footer.prepend(status);dialog.append(head,main,footer);
 let base=null,groups=[],editing=null,pasteHTML='',pastePlain='',pending=false,pasteBlocked=false,epoch=0,activeGroup=0,activeCard=0,replaceIds=null,replaceId=null,multiMode=false;const selectedCards=new Set();let shelfState=null,returnControlId=null;
 const say=(text,error=false)=>{status.textContent=text;status.dataset.error=String(error)};
 const currentKey=()=>{const s=WESDrafts.state(snapshot());delete s.selected;return JSON.stringify([active()?.id,s])};
 function permitted(){
  if(locked)throw Error(tr('原文已锁定，请先解锁再编辑双列。','Source locked. Unlock to edit the columns.','Texte verrouillé. Déverrouillez-le pour modifier les colonnes.'));
  if(!active()||blocked||imageHistoryBusy||hasUnappliedParagraph()||(window.WESMulti?.active()&&window.WESMulti.indices().length!==2)||window.WESE1b?.isComposing()||p.classList.contains('direct-mode')||$('visualPaint').getAttribute('aria-pressed')==='true')throw Error(tr('请先完成当前编辑。','Finish the current edit first.','Terminez la modification en cours.'));
 }
 function live(){permitted();if(!base||currentKey()!==base)throw Error(tr('原稿已变化，请关闭重开。','Draft changed. Reopen the editor.','Le brouillon a changé. Rouvrez l’éditeur.'))}
 const textField=(host,label,value,fn,limit)=>{const n=make('input');n.type='text';n.maxLength=limit;n.value=value;n.readOnly=!!replaceIds;n.oninput=()=>{pasteBlocked=false;fn(n.value);render()};field(host,label,n);return n};
 const cardField=(host,c,key,label)=>{
  const main=key==='value',n=make(main?'textarea':'input');if(main){n.rows=2;n.dataset.wmValue='';}else n.type='text';
  if(!main)n.maxLength=M.LIMITS[key];n.value=c[key];n.readOnly=!!replaceIds;n.spellcheck=false;let hint=null;
  const fkey=M.fieldFormat(key);
  n.addEventListener('beforeinput',e=>{hint={value:c[key],start:n.selectionStart,end:n.selectionEnd,type:e.inputType}});
  n.oninput=()=>{pasteBlocked=false;if(c[fkey]){try{const next=M.editField(c,key,n.value,hint);delete c[fkey];Object.assign(c,next)}catch(e){n.value=c[key];say(tr('无法精确保留局部格式。请选择完整文字后再修改，原文字未改。','Cannot safely map formatting. Select complete text before editing; original retained.','Impossible de préserver le format. Sélectionnez le texte entier avant modification ; original conservé.'),true);hint=null;return}}else c[key]=n.value;hint=null;render()};
  const f=field(host,label,n);if(main)f.classList.add('wm-value-field');
  if(c[fkey])f.append(make('small',tr('已保留支持的原文格式。','Supported original formatting retained.','Formats compatibles conservés.'),'wm-muted'));
  return n
 };
 function presentationHints(){
  dialog.classList.toggle('wm-long-content',groups.some(g=>g.presentation==='body'||g.cards.some(c=>M.longText(c.value))));
  for(const node of cardHost.querySelectorAll('.wm-group')){
   const g=groups[+node.dataset.group];if(!g)continue;
   const bodyMode=g.presentation==='body';node.dataset.presentation=bodyMode?'body':'metric';
   for(const n of node.querySelectorAll('[data-wm-value]'))n.rows=bodyMode?4:2;
   const hint=node.querySelector('.wm-presentation-hint');if(hint){const long=g.cards.some(c=>M.longText(c.value));hint.hidden=bodyMode||!long;const message=tr('文字较长，建议使用正文式；也可保持指标式。','Long content: body style may read better. Metric style remains available.','Contenu long : le style texte est conseillé. Le style indicateur reste disponible.');if(hint.textContent!==message)hint.textContent=message}
  }
 }
 const numField=(host,label,value,min,max,fn)=>{const n=make('input');n.type='number';n.required=true;n.min=min;n.max=max;n.step=1;n.value=value;n.onchange=()=>{const a=Number(n.value);if(Number.isInteger(a)&&a>=min&&a<=max){fn(a);render()}else{say(tr('请检查数值。','Check the number.','Vérifiez la valeur.'),true);apply.disabled=true}};field(host,label,n)};
 const words={top:()=>tr('上边线','Top border','Bordure haute'),right:()=>tr('右边线','Right border','Bordure droite'),bottom:()=>tr('下边线','Bottom border','Bordure basse'),left:()=>tr('左边线','Left border','Bordure gauche'),all:()=>tr('全部边线','All borders','Toutes les bordures'),none:()=>tr('无边线','No borders','Sans bordure'),inner:()=>tr('中间分隔线（左卡右边线）','Center divider (left card right edge)','Séparateur (bord droit de la carte gauche)')};
 function borderIcon(side){
  const n=make('span','','wm-edge-icon');n.dataset.edge=side;n.setAttribute('aria-hidden','true');for(const k of M.SIDES){const line=make('i');line.dataset.edge=k;n.append(line)}if(side==='inner'){const line=make('b');n.append(line)}return n;
 }
 function borderButton(host,side,fn){const b=make('button','','wm-edge-button');b.type='button';b.dataset.edge=side;b.title=words[side]();b.setAttribute('aria-label',b.title);b.append(borderIcon(side));b.onclick=fn;host.append(b);return b}
 function markBorders(){
  for(const b of cardHost.querySelectorAll('.wm-edge-button')){
   const g=groups[+b.dataset.group],c=g.cards[+b.dataset.card],side=b.dataset.edge;
   const on=side==='all'?M.SIDES.every(k=>c.border.sides[k]):side==='none'?M.SIDES.every(k=>!c.border.sides[k]):side==='inner'?g.cards[0].border.sides.right||g.cards[1].border.sides.left:c.border.sides[side];b.setAttribute('aria-pressed',String(on));
   if(side==='inner')b.disabled=mode.value==='single';
  }
 }
 function loadSample(){
  if(groups.some(g=>g.intro||g.note||g.cards.some(c=>c.label||c.value||c.desc))&&!confirm(tr('用虚构示例替换当前未确认的模块内容？','Replace the pending module with the fictional sample?','Remplacer le module en attente par l’exemple fictif ?')))return;
  activeGroup=activeCard=0;setGroups(M.decode(JSON.stringify(WES_GATE07_METRICS)));
 }
 const presetSpecs=[
  ['lines',()=>tr('细线','Fine rules','Filets')],
  ['frames',()=>tr('卡框','Framed','Encadré')],
  ['divider',()=>tr('中线','Divider','Séparateur')],
  ['single',()=>tr('通栏','Single column','Une colonne')]
 ];
 function choosePreset(kind){
  groups=groups.map(g=>({...g,layout:{left:50,gap:kind==='divider'?0:14},cards:g.cards.map((c,j)=>({...c,border:{width:1,color:'#8BACA5',sides:{top:kind==='lines'||kind==='single'||kind==='frames',right:kind==='frames'||kind==='divider'&&j===0,bottom:kind==='frames',left:kind==='frames'}}}))}));mode.value=kind==='single'?'single':'dual';drawFields();render();
 }
 function drawPresets(){
  presetHost.replaceChildren();
  const label=make('strong',tr('版式模板','Layout templates','Modèles de mise en page'));presetHost.append(label);
  const items=make('div','','wm-preset-grid');presetHost.append(items);
  for(const [kind,name] of presetSpecs){const b=make('button','','wm-preset');b.type='button';b.dataset.preset=kind;b.title=tr('应用版式，保留文字','Apply layout, keep text','Appliquer la mise en page, conserver le texte');b.setAttribute('aria-label',name()+' · '+b.title);const visual=make('span','','wm-preset-preview');visual.dataset.preset=kind;for(let i=0;i<2;i++){const c=make('i');c.append(make('b'),make('em'));visual.append(c)}b.append(visual,make('span',name()));b.onclick=()=>choosePreset(kind);items.append(b)}
 }
 let locateTimer=0,located=null;
 function locateCard(){const node=preview.querySelectorAll('.metric-group')[activeGroup]?.querySelectorAll('.metric-card')[activeCard];if(!node)return;clearTimeout(locateTimer);located?.classList.remove('wm-card-located');node.classList.remove('wm-card-located');void node.offsetWidth;node.classList.add('wm-card-located');located=node;locateTimer=setTimeout(()=>{node.classList.remove('wm-card-located');if(located===node)located=null},850);if(innerWidth>720)node.scrollIntoView({block:'nearest',inline:'nearest',behavior:WESMotion.reduced()?'auto':'smooth'});else{const r=node.getBoundingClientRect();const parent=dialog.querySelector('.wm-main');const v=parent.getBoundingClientRect();if(r.top<v.top||r.bottom>v.bottom)parent.scrollBy({top:r.top-v.top-10,behavior:WESMotion.reduced()?'auto':'smooth'})}}
 const keyFor=(i,j)=>i+':'+j;
 const targets=()=>[...selectedCards].map(k=>k.split(':').map(Number)).filter(([i,j])=>groups[i]?.cards[j]);
 const allTargets=()=>groups.flatMap((g,i)=>g.cards.map((_,j)=>[i,j]));
 const sameValue=(arr,fn)=>{const a=arr.map(fn);return a.every(v=>v===a[0])?a[0]:null};
 function selectionMarks(){for(const [i,g] of [...preview.querySelectorAll('.metric-group')].entries())for(const [j,c] of [...g.querySelectorAll('.metric-card')].entries())c.classList.toggle('wm-card-selected',multiMode&&selectedCards.has(keyFor(i,j)))}
 function toggleMulti(){multiMode=!multiMode;selectedCards.clear();if(multiMode)selectedCards.add(keyFor(activeGroup,activeCard));refreshBatch()}
 function selectAll(){selectedCards.clear();for(const [i,j] of allTargets())selectedCards.add(keyFor(i,j));refreshBatch()}
 function toggleTarget(i,j){const k=keyFor(i,j);if(selectedCards.has(k))selectedCards.delete(k);else selectedCards.add(k);refreshBatch()}
 function refreshBatch(){showActive();selectionMarks();drawBatch()}
 function applyBatch(patch,allowText=false){try{live();if(!multiMode||replaceIds&&allowText)throw Error('Text is protected');groups=N.batchEdit(groups,targets(),patch,allowText);drawFields();render()}catch(e){say(e.message,true)}}
 function drawBatch(){
  batchBar.classList.toggle('wm-batch-active',multiMode);multiBtn.textContent=multiMode?tr('退出多选','Done','Terminer'):tr('多选','Multi-select','Multisélection');multiBtn.setAttribute('aria-pressed',String(multiMode));allBtn.textContent=tr('全选','Select all','Tout sélectionner');clearBtn.textContent=tr('清空','Clear','Effacer');allBtn.hidden=clearBtn.hidden=count.hidden=!multiMode;count.textContent=tr('已选 '+targets().length+' / '+allTargets().length+' 张卡',targets().length+' / '+allTargets().length+' cards selected',targets().length+' / '+allTargets().length+' cartes sélectionnées');allBtn.disabled=targets().length===allTargets().length;clearBtn.disabled=!targets().length;
  batchPanel.hidden=!multiMode;batchPanel.replaceChildren();if(!multiMode)return;
  const tt=targets(),cards=tt.map(([i,j])=>groups[i].cards[j]);if(!cards.length){batchPanel.append(make('p',tr('请选择卡片或全选。','Choose cards or select all.','Sélectionnez des cartes.'),'wm-muted'));return}
  batchPanel.append(make('strong',tr('批量边框样式','Batch border styles','Style des bordures groupé')),make('p',tr('仅影响所选卡片，文字保留。','Only selected cards change; text is preserved.','Seules les cartes sélectionnées changent ; texte conservé.'),'wm-muted'));
  const row=make('div','','wm-border');batchPanel.append(row);
  const completeGroups=tt.every(([i,j])=>selectedCards.has(keyFor(i,1-j)));
  const innerOn=([i])=>groups[i].cards[0].border.sides.right||groups[i].cards[1].border.sides.left;
  for(const side of [...M.SIDES,'inner','all','none']){
   const state=side==='inner'?sameValue(tt,innerOn):sameValue(cards,c=>side==='all'?M.SIDES.every(k=>c.border.sides[k]):side==='none'?M.SIDES.every(k=>!c.border.sides[k]):c.border.sides[side]);
   const b=borderButton(row,side,()=>{if(side==='inner')applyBatch({inner:state!==true});else if(side==='all'||side==='none')applyBatch({sides:Object.fromEntries(M.SIDES.map(k=>[k,side==='all']))});else applyBatch({sides:{[side]:state!==true}})});
   b.id='wmBatchEdge-'+side;b.setAttribute('aria-pressed',state===null?'mixed':String(state));if(side==='inner'){b.disabled=mode.value==='single'||!completeGroups;if(b.disabled)b.title=tr('中线须同时选中每组的两张卡','Select both cards in each group for divider','Sélectionnez les deux cartes de chaque groupe')}
  }
  const styles=make('div','','wm-border-style');batchPanel.append(styles);const color=make('input');color.type='color';color.id='wmBatchColor';const val=sameValue(cards,c=>c.border.color);color.value=val||'#000000';const host=make('div','','wm-color-field');const colorLabel=val?tr('颜色','Color','Couleur'):tr('颜色 · 多值','Color · mixed','Couleur · mixte');host.append(make('label',colorLabel));styles.append(host);window.WESColorChooser(host,color,val||'',v=>applyBatch({color:v}),colorLabel,'text');if(!val){host.querySelector('.color-chip').classList.add('wm-mixed-swatch');host.querySelector('.color-code').textContent='—'}
  const w=make('select');w.id='wmBatchWidth';const width=sameValue(cards,c=>c.border.width);if(width===null){const o=new Option(tr('多值','Mixed','Mixte'),'');o.disabled=true;w.append(o)}w.append(...[1,2,3].map(n=>new Option(n+' px',n)));w.value=width===null?'':String(width);w.onchange=()=>{if(w.value)applyBatch({width:+w.value})};field(styles,tr('宽度','Width','Épaisseur'),w);
  if(replaceIds)return;
  const textBox=make('details','','wm-batch-text');textBox.id='wmBatchText';textBox.append(make('summary',tr('批量替换文字（可选）','Replace text in bulk (optional)','Remplacer le texte (facultatif)')));batchPanel.append(textBox);textBox.append(make('p',tr('只替换勾选的字段；将覆盖所选卡片原文字。替换主要内容会清除其局部强调，保留整段格式。','Only checked fields are replaced. Replacing main content clears its inline marks, retaining paragraph typography.','Seuls les champs cochés sont remplacés. Le remplacement du contenu principal efface ses styles locaux, pas la typographie du paragraphe.'),'wm-muted'));
  const checked={};for(const [k,l] of [['label',tr('小字','Label','Libellé')],['value',tr('主要内容','Main content','Contenu principal')],['desc',tr('说明','Description','Description')]]){const row=make('div','','wm-batch-text-field'),lab=make('label'),check=make('input');check.type='checkbox';check.id='wmBatchTextCheck-'+k;const n=make(k==='value'?'textarea':'input');if(k==='value'){n.rows=2;n.spellcheck=false}else{n.type='text';n.maxLength=M.LIMITS[k]}n.id='wmBatchText-'+k;n.disabled=true;n.setAttribute('aria-label',l);lab.append(check,make('span',l));row.append(lab,n);textBox.append(row);check.onchange=()=>{n.disabled=!check.checked;if(check.checked)n.focus();textApply.disabled=!Object.values(checked).some(v=>v.check.checked)};checked[k]={check,n}}
  const textApply=button(textBox,'wmBatchTextApply',tr('替换所选卡片文字','Replace selected text','Remplacer le texte sélectionné'),()=>{const text=Object.fromEntries(Object.entries(checked).filter(([,v])=>v.check.checked).map(([k,v])=>[k,v.n.value]));if(Object.keys(text).length&&confirm(tr('确认在待采用方案中覆盖所选卡片文字？','Replace text in the selected cards of the pending plan?','Remplacer le texte des cartes sélectionnées dans le plan ?')))applyBatch({text},true)});textApply.disabled=true;
 }
 function showActive(){dialog.classList.toggle('wm-multi-mode',multiMode);activeGroup=Math.max(0,Math.min(activeGroup,groups.length-1));for(const node of cardHost.querySelectorAll('.wm-group')){node.hidden=+node.dataset.group!==activeGroup;for(const card of node.querySelectorAll('.wm-card-controls'))card.hidden=multiMode||+card.dataset.card!==activeCard;for(const tab of node.querySelectorAll('.wm-card-tab'))tab.setAttribute('aria-pressed',String(multiMode?selectedCards.has(keyFor(+node.dataset.group,+tab.dataset.card)):+tab.dataset.card===activeCard))}for(const tab of groupNav.querySelectorAll('button')){const i=+tab.dataset.group,n=targets().filter(t=>t[0]===i).length;tab.setAttribute('aria-pressed',String(i===activeGroup));tab.textContent=tr('第 '+(i+1)+' 组','Group '+(i+1),'Groupe '+(i+1))+(multiMode&&n?' · '+n+'/2':'')}}
 function drawFields(){cardHost.replaceChildren();groupNav.replaceChildren();drawPresets();
  groups.forEach((g,i)=>{const tab=button(groupNav,'wmGroupTab'+i,tr('第 '+(i+1)+' 组','Group '+(i+1),'Groupe '+(i+1)),()=>{activeGroup=i;showActive();locateCard()});tab.dataset.group=i;
   const section=make('section','','wm-group');section.dataset.group=i;cardHost.append(section);
   textField(section,tr('通栏说明（可选）','Intro (optional)','Introduction (facultative)'),g.intro,v=>g.intro=v,M.LIMITS.intro);
   const geometry=make('div','','wm-geometry');section.append(geometry);numField(geometry,tr('左列占比 %','Left column %','Colonne gauche %'),g.layout.left,25,75,v=>g.layout.left=v);numField(geometry,tr('列间距 px','Gap px','Espacement px'),g.layout.gap,0,24,v=>g.layout.gap=v);
   const presentation=make('select');presentation.id='wmPresentation'+i;presentation.append(new Option(tr('指标式 · 突出内容','Metric · Emphasis','Indicateur · Accentuation'),'metric'),new Option(tr('正文式 · 普通阅读','Body · Reading','Texte · Lecture'),'body'));presentation.value=g.presentation==='body'?'body':'metric';presentation.onchange=()=>{if(presentation.value==='body')g.presentation='body';else delete g.presentation;render()};const presentationField=field(section,tr('内容显示','Content style','Style du contenu'),presentation);presentationField.classList.add('wm-presentation-field');const presentationHint=make('p','','wm-presentation-hint wm-muted');presentationHint.hidden=true;presentationHint.setAttribute('role','status');presentationField.append(presentationHint);
   const tabs=make('div','','wm-card-tabs');section.append(tabs);
   g.cards.forEach((c,j)=>{const title=tr('卡 '+(j+1),'Card '+(j+1),'Carte '+(j+1));const cb=button(tabs,'wmCardTab'+i+'-'+j,title,()=>{activeCard=j;if(multiMode)toggleTarget(i,j);else showActive();locateCard()});cb.classList.add('wm-card-tab');cb.dataset.card=j;
    const card=make('div','','wm-card-controls');card.dataset.card=j;section.append(card);
    const content=make('div','','wm-card-content');card.append(content);cardField(content,c,'label',tr('小字','Label','Libellé'));cardField(content,c,'value',tr('主要内容','Main content','Contenu principal'));cardField(content,c,'desc',tr('说明','Description','Description'));
    const borders=make('fieldset','','wm-border-panel');borders.append(make('legend',tr('边框','Borders','Bordures')));card.append(borders);
    const row=make('div','','wm-border');borders.append(row);
    for(const k of [...M.SIDES,'inner','all','none']){
     const b=borderButton(row,k,()=>{
      if(k==='all'||k==='none')for(const side of M.SIDES)c.border.sides[side]=k==='all';
      else if(k==='inner'){const on=g.cards[0].border.sides.right||g.cards[1].border.sides.left;g.cards[0].border.sides.right=!on;g.cards[1].border.sides.left=false}
      else c.border.sides[k]=!c.border.sides[k];
      render();
     });b.dataset.group=i;b.dataset.card=j;
    }
    const styles=make('div','','wm-border-style');borders.append(styles);
    const color=make('input');color.type='color';color.id='wmBorderColor'+i+'-'+j;color.value=c.border.color;const host=make('div','','wm-color-field');const colorLabel=tr('颜色','Color','Couleur');host.append(make('label',colorLabel));styles.append(host);window.WESColorChooser(host,color,c.border.color,v=>{c.border.color=v;render()},colorLabel,'text');numField(styles,tr('宽度 px','Width px','Épaisseur px'),c.border.width,1,3,v=>c.border.width=v);
   });textField(section,tr('通栏脚注（可选）','Footnote (optional)','Note (facultative)'),g.note,v=>g.note=v,M.LIMITS.note);
   if(groups.length>1)button(section,'wmGroupRemove'+i,tr('移除此组','Remove group','Retirer le groupe'),()=>{groups=M.remove(groups,i);activeGroup=Math.min(activeGroup,groups.length-1);drawFields();render()});
  });
  add.disabled=addStyled.disabled=!!replaceIds||groups.length>=M.MAX_GROUPS;showActive();markBorders();drawBatch();
 }
 preview.addEventListener('click',e=>{const group=e.target.closest('.metric-group'),card=e.target.closest('.metric-card');if(!group)return;activeGroup=[...preview.querySelectorAll('.metric-group')].indexOf(group);if(card){activeCard=[...group.querySelectorAll('.metric-card')].indexOf(card);if(multiMode)toggleTarget(activeGroup,activeCard)}showActive();locateCard()});
 function render(){try{presentationHints();apply.textContent=replaceIds?tr('确认原位转换','Confirm conversion','Confirmer la conversion'):tr('确认并插入 / 更新','Apply to article','Appliquer au texte');anchor.disabled=!!replaceIds;const valid=M.validate(groups);preview.innerHTML=M.fragment(valid,mode.value);markBorders();selectionMarks();apply.disabled=pasteBlocked||pending||!!M.missing(valid).length||!!cardHost.querySelector('input[type=number]:invalid');saveLayout.disabled=loadLayout.disabled=pending||pasteBlocked||!!cardHost.querySelector('input[type=number]:invalid');addStyled.disabled=saveLayout.disabled||!!replaceIds||groups.length>=M.MAX_GROUPS;syncShelf();if(pasteBlocked)return;if(replaceIds){say(tr('待确认：仅转换选中两段，保留文字、顺序及支持的局部格式；可一次撤销。','Pending: convert only the chosen pair; keep wording, order and supported local formatting. Undo available.','En attente : convertir uniquement les deux paragraphes ; texte, ordre et formats compatibles conservés. Annulation possible.'));return}say(apply.disabled?tr('请填写每张卡的主要内容。','Enter the main content for each card.','Renseignez le contenu principal de chaque carte.'):tr('预览未写入原稿。确认后进入主预览。','Preview only. Apply to add to the main article.','Aperçu seul. Confirmez pour insérer.'));}catch(e){apply.disabled=true;saveLayout.disabled=loadLayout.disabled=addStyled.disabled=true;syncShelf();shelfSave.disabled=shelfApply.disabled=true;const bad=groups.some(g=>g.cards.some(c=>c.value.length>M.LIMITS.value||/[\r\n\t]/.test(c.value)));say(bad?tr('主要内容过长或含换行、制表符。每卡最多 '+M.LIMITS.value+' 字符，请调整；文字未截断。','Main content is too long or contains line breaks/tabs. Up to '+M.LIMITS.value+' characters per card; input retained.','Contenu trop long ou avec retours à la ligne/tabulations. '+M.LIMITS.value+' caractères maximum par carte ; saisie conservée.'):e.message,true)}}
 function setGroups(value){replaceIds=null;replaceId=null;multiMode=false;selectedCards.clear();groups=M.validate(value);pasteBlocked=false;activeGroup=activeCard=0;sources.open=false;drawFields();render()}
 function htmlRows(html){
  if(typeof html!=='string'||html.length>200000)throw Error('Invalid HTML');
  const t=document.createElement('template');t.innerHTML=html;const root=t.content;
  // The document title and charset are file metadata, not visible article content.
  root.querySelectorAll('title,meta').forEach(n=>n.remove());
  if(root.querySelector('script,style,link,iframe,object,embed,img,svg,video,a,form,input,button,table table'))throw Error('Unsupported rich HTML');
  const tables=root.querySelectorAll('table');if(tables.length!==1)throw Error('Expected exactly one table');
  const table=tables[0];if(!table.rows.length||table.rows.length>M.MAX_GROUPS+1||[...table.rows].some(row=>row.cells.length!==2)||table.querySelectorAll('*').length>3000)throw Error('Unsupported table dimensions');
  for(let parent=table.parentElement;parent;parent=parent.parentElement)if(!['DIV','SECTION','ARTICLE','MAIN','BODY'].includes(parent.tagName))throw Error('Unsupported table context');
  const rest=root.cloneNode(true);rest.querySelector('table').remove();if(rest.textContent.trim())throw Error('Text outside table would be lost');
  const tableRemainder=table.cloneNode(true);tableRemainder.querySelectorAll('td,th').forEach(n=>n.remove());if(tableRemainder.textContent.trim()||table.querySelector('caption'))throw Error('Table caption or extra content would be lost');
  if(table.querySelector('[rowspan]:not([rowspan="1"]),[colspan]:not([colspan="1"])'))throw Error('Merged cells not supported');
  const allowed=new Set(['TD','TH','P','DIV','SPAN','B','STRONG','I','EM','U','S','STRIKE','DEL','MARK','BR']);
  const tableTags=new Set(['TABLE','THEAD','TBODY','TFOOT','TR','COLGROUP','COL']);
  // Only data-bearing typography enters WES. Table geometry is intentionally
  // replaced by the selected WES layout; unknown meaningful styling fails closed.
  const textCSS=new Set(['font-weight','font-style','text-decoration','text-decoration-line','color','background-color','background','font-size','text-align']);
  const geometry=/^(?:width|height|min-width|max-width|min-height|max-height|table-layout|border(?:-[-a-z]+)?|padding(?:-[-a-z]+)?|margin(?:-[-a-z]+)?|vertical-align|border-spacing|border-collapse|box-sizing)$/;
  const cleanStyle=(n,isCellLayout=false)=>{
   if([...n.attributes].some(a=>/^on/i.test(a.name)||['hidden','aria-hidden','inert','src','href','srcdoc'].includes(a.name.toLowerCase())))throw Error('Hidden or active cell content');
   const parts=[];
   for(const raw of (n.getAttribute('style')||'').split(';')){
    if(!raw.trim())continue;const i=raw.indexOf(':');if(i<1)throw Error('Unsupported cell style');
    const k=raw.slice(0,i).trim().toLowerCase(),v=raw.slice(i+1).trim();
    if(/url\s*\(|expression\s*\(|[{}]/i.test(v))throw Error('Unsupported cell style');
    if(geometry.test(k)||isCellLayout&&['background','background-color'].includes(k))continue;
    if(!textCSS.has(k))throw Error('Unsupported cell style');
    parts.push(k+':'+v);
   }
   if(n.hasAttribute('align')&&!parts.some(x=>x.startsWith('text-align:')))parts.push('text-align:'+n.getAttribute('align'));
   if(n.tagName==='TH'&&!parts.some(x=>x.startsWith('font-weight:')))parts.push('font-weight:bold');
   return parts.join(';');
  };
  // Validate table scaffolding; ignore geometry/class conventions of clipboard
  // HTML, not hidden content or executable attributes.
  for(const n of [table,...table.querySelectorAll('*')])if(tableTags.has(n.tagName))cleanStyle(n,true);
  function cell(n){
   if([...n.querySelectorAll('*')].some(x=>!allowed.has(x.tagName)))throw Error('Unsupported cell format');
   const holder=document.createElement('template');const chain=[];for(let a=n;a&&a.nodeType===1;a=a.parentElement){if(chain.length>=100)throw Error('Cell hierarchy too deep');chain.unshift(a);}
   let parent=holder.content;for(const a of chain){const wrap=document.createElement('div'),css=cleanStyle(a,true);if(css)wrap.setAttribute('style',css);parent.append(wrap);parent=wrap;}
   const copy=node=>{if(node.nodeType===3)return document.createTextNode(node.nodeValue);if(node.nodeType!==1)return null;const el=document.createElement(node.tagName.toLowerCase()),css=cleanStyle(node,false);if(css)el.setAttribute('style',css);for(const ch of node.childNodes){const child=copy(ch);if(child)el.append(child)}return el};
   for(const child of n.childNodes){const item=copy(child);if(item)parent.append(item)}
   const raw=holder.innerHTML,parsed=WESSafeImport.html(raw,document,{strategy:'preserve',keepLinks:false});
   if(parsed.issues.length||parsed.media.length)throw Error('Unsupported cell typography');
   const audit=WESSourceAudit.compare(WESSourceAudit.html(raw),parsed);if(audit.truncated||audit.missing.length||audit.extra||audit.located!==audit.total)throw Error('Unmatched cell text');
   return parsed.body.split('\n').map((line,i)=>{
    const text=line.trim();if(!text)throw Error('Empty cell line');
    const start=line.length-line.trimStart().length,end=start+text.length;
    const f=N.sourceFormat(parsed,i,line),clip=r=>r.flatMap(([a,b,v])=>Math.max(a,start)<Math.min(b,end)?[[Math.max(a,start)-start,Math.min(b,end)-start,v]]:[]);
    return {text,format:f?M.format(text,{block:f.block,marks:Object.fromEntries(Object.entries(f.marks).map(([k,r])=>[k,clip(r)]))}):undefined};
   });
  }
  const rows=[...table.rows].map(row=>[...row.cells].map(cell));
  const top=table.rows[0],header=!!top&&[...top.cells].every(c=>c.tagName==='TH');
  const labelValue=rows.length===2&&rows.every(r=>r.length===2&&r.every(c=>c.length===1))&&rows[0].every(c=>!/\d/.test(c[0].text))&&rows[1].some(c=>/\d/.test(c[0].text));
  return N.structuredRichGrid(rows,header||labelValue);

 }
 function parseStructured(raw,rich){return rich&&/<table[\s>]/i.test(rich)?htmlRows(rich):N.recognizeText(raw).groups}
 function parsePaste(){try{live();setGroups(parseStructured(input.value,input.value===pastePlain?pasteHTML:/<table[\s>]/i.test(input.value)?input.value:''));say(tr('已识别双列，请核对后确认。','Two columns recognized. Review before applying.','Deux colonnes reconnues. Vérifiez avant de confirmer.'));}catch(e){pasteBlocked=true;apply.disabled=true;say(tr('未识别可靠的双列结构，原稿未变。请核对或填写卡片。','No reliable two-column structure. Source unchanged. Enter cards manually.','Structure non reconnue. Texte intact. Remplissez les cartes.'),true)}}
 input.addEventListener('paste',e=>{const h=e.clipboardData?.getData('text/html')||'',s=e.clipboardData?.getData('text/plain')||'';if(!s&&!h)return;e.preventDefault();pasteHTML=h;pastePlain=s;input.value=s;parsePaste()});
 input.addEventListener('input',()=>{pasteHTML=pastePlain=''});
 function fromParagraphs(){try{live();const lines=body.value.split('\n'),indices=(window.WESMulti?.indices()||[]);let i=Number(anchor.value?stableIds.indexOf(anchor.value):selected);if(i<0)i=0;
   const two=indices.length===2?indices.map(j=>lines[j]):[lines[i],lines[i+1]];if(two.some(x=>!x?.trim()))throw Error('Missing lines');if(!confirm(tr('把选定两段（或当前与下一段）复制为左右卡片？原段落仍保留，请核对避免重复。','Copy this and the next paragraph into two cards? Original paragraphs stay.','Copier ce paragraphe et le suivant dans deux cartes ? Les originaux restent.')))return;
   setGroups(N.fromRows([two.map(v=>[v])]));}catch(e){say(tr('请选择两段可识别的正文，或手动填写。','Choose two supported paragraphs, or fill manually.','Choisissez deux paragraphes compatibles ou remplissez les cartes.'),true)}}
 function mediaGuard(){if(!window.WESVisualAssets?.available()||WESVisualAssets.read().length||active().mediaPlan?.length)throw Error('Media or media plan requires review')}
 // A rejected conversion explains the first actionable guard; no text is modified.
 function pairAvailability(){
  const no=reason=>({allowed:false,reason});
  try{permitted()}catch(e){return no(e.message)}
  const idx=window.WESMulti?.indices()||[];
  if(idx.length!==2||idx[1]<=idx[0]||body.value.split('\n').slice(idx[0]+1,idx[1]).some(x=>x!==''))return no(tr('请选中连续两段正文。','Select two consecutive paragraphs.','Sélectionnez deux paragraphes consécutifs.'));
  try{mediaGuard()}catch{return no(!window.WESVisualAssets?.available()?tr('素材尚在加载，请稍后重试。','Assets are still loading. Try again shortly.','Chargement des médias. Réessayez bientôt.'):tr('有素材或素材计划；请使用独立插入双列。','Media or a media plan exists; insert a separate metric block.','Des médias sont présents ; insérez un bloc distinct.'))}
  try{const s=snapshot();N.replacePair(s,idx.map(i=>s.blockIds[i]),'probe-pair');return {allowed:true,reason:''}}
  catch(e){const reasons={
   'Invalid preceding anchor':tr('所选两段前需要非空、非表格的正文。','A nonempty, non-table paragraph must precede the pair.','Un paragraphe non vide, hors tableau, doit précéder la sélection.'),
   'Only plain, unformatted paragraphs supported':tr('两段须非空且无前后空白。','Both paragraphs must be nonempty without surrounding whitespace.','Deux paragraphes non vides sans espaces en bordure sont requis.'),
   'Unsupported paragraph structure or formatting':tr('当前段落含标题、引用、链接、背景或其他尚不可无损映射的格式；请保留原文。','Heading, quote, link, background or other unsupported formatting. Keep the original text.','Titre, citation, lien, fond ou autre format non pris en charge. Conservez le texte original.'),
   'Reading order would change':tr('当前段落与空行组合无法保持原文顺序和换行，请核对后重试。','This paragraph and blank-line combination cannot preserve exact source order and line breaks.','Impossible de conserver exactement l’ordre et les sauts de ligne de cette sélection.'),
   'Leading structural divider requires review':tr('文首有分隔线，请先调整该结构。','A leading divider requires review.','Un séparateur initial nécessite une vérification.'),
   'Existing component in the conversion range':tr('所选位置附近已有指标模块，请另选位置。','A metric block already occupies this range. Choose another position.','Un bloc existe déjà à cet emplacement. Choisissez un autre emplacement.'),
   'Invalid value':tr('每段最多 '+M.LIMITS.value+' 字符，不含制表符等特殊字符。','Each paragraph must be at most '+M.LIMITS.value+' characters, without tabs or unsupported characters.',''+M.LIMITS.value+' caractères maximum par paragraphe, sans tabulations ni caractères non pris en charge.'),
   'Media placement requires review':tr('有素材定位，请使用独立插入双列。','Media placement exists; insert a separate metric block.','Des médias sont positionnés ; insérez un bloc distinct.')
  };return no(reasons[e.message]||tr('当前选择无法安全原位转换，请另选两段普通正文。','This selection cannot be safely converted in place. Choose two other plain paragraphs.','Cette sélection ne peut pas être convertie en toute sécurité. Choisissez deux autres paragraphes simples.'))}
 }
 function canReplace(){return pairAvailability().allowed}
 function openReplace(){const check=pairAvailability();if(!check.allowed){$('status').textContent=check.reason;return}open();if(dialog.open)stageReplace()}
 function stageReplace(){try{live();if(editing)throw Error(tr('请新建指标模块后再原位转换。','Create a new metric block before conversion.','Créez un nouveau bloc avant la conversion.'));
  const check=pairAvailability();if(!check.allowed){pasteBlocked=true;apply.disabled=true;say(check.reason,true);return}
  const indices=[...(window.WESMulti?.indices()||[])].sort((a,b)=>a-b);
  const old=snapshot(),ids=indices.map(i=>old.blockIds[i]),id=uid(),next=N.replacePair(old,ids,id);
  setGroups(next.metrics.at(-1).groups);replaceIds=ids;replaceId=id;anchor.value=next.metrics.at(-1).placement==='start'?'@start':next.metrics.at(-1).anchor;drawFields();render();
 }catch(e){pasteBlocked=true;apply.disabled=true;say(tr('无法安全原位转换，请核对选择并重试。原稿未变。','Unable to safely convert. Check the selection and retry. Source unchanged.','Conversion impossible en toute sécurité. Vérifiez la sélection et réessayez. Texte intact.'),true)}}
 function commitPair(old){
  mediaGuard();const next=WESDrafts.state(N.replacePair(old,replaceIds,replaceId,groups,mode.value));
  if(!WES.validateRendered(WES.render(next.body,next.template,next.roles,next.marks,next.style,next.inlineMarks||{}),document))throw Error('Conversion render validation failed');
  const priorHistory=history.slice(),priorFuture=future.slice();
  try{restore(next);if(JSON.stringify(WESDrafts.state(snapshot()))!==JSON.stringify(next))throw Error('Conversion state mismatch');
   history.push(old);if(history.length>100)history.shift();future=[];last=snapshot();buttons();queueDraftSave();window.WESQAReset?.();
   if(!persist())throw Error('Local save failed');dialog.close();$('status').textContent=tr('原位转换已保存 · 可一次撤销','Converted and saved · Undo available','Conversion enregistrée · Annulation possible');
  }catch(e){restore(old);history=priorHistory;future=priorFuture;last=snapshot();buttons();queueDraftSave();persist();throw e}
 }
 const L=WESMetricLayouts;
 const shelfSay=(message,error=false)=>{shelfStatus.textContent=message;shelfStatus.dataset.error=String(error)};
 const defaultShelfNote=()=>tr('只保存版式，不含稿件文字；收藏与稿件撤销独立。','Styles only, no article text; saved layouts are independent of article undo.','Styles seuls, sans texte ; la bibliothèque est indépendante de l’annulation du brouillon.');
 const currentLayout=()=>shelfState?.library.layouts.find(r=>r.id===shelfSelect.value);
 function syncShelf(){
  const ready=!!shelfState&&!pending&&!pasteBlocked&&!cardHost.querySelector('input[type=number]:invalid'),chosen=!!currentLayout();
  shelfSelect.disabled=!shelfState||!shelfState.library.layouts.length||pending;shelfName.disabled=!ready;
  shelfSave.disabled=!ready||shelfState.library.layouts.length>=L.MAX;
  shelfApply.disabled=!ready||!chosen;shelfRename.disabled=shelfRemove.disabled=shelfExport.disabled=!ready||!chosen;
 }
 function listShelf(id=shelfSelect.value){
  shelfSelect.replaceChildren(new Option(tr('选择已保存版式','Choose a saved layout','Choisir une mise en page'),''));
  if(shelfState)for(const r of shelfState.library.layouts)shelfSelect.add(new Option(r.name+' · '+r.recipe.groups.length+' '+tr('组','groups','groupes'),r.id));
  shelfSelect.value=shelfState?.library.layouts.some(r=>r.id===id)?id:'';shelfTitle.textContent=tr('我的版式','My layouts','Mes mises en page')+(shelfState?.library.layouts.length?' · '+shelfState.library.layouts.length:'');
  shelfName.value=currentLayout()?.name||'';syncShelf();
 }
 function readShelf(id=shelfSelect.value){
  try{shelfState=L.read(WESScope.storage);listShelf(id);shelfSay(defaultShelfNote())}
  catch{shelfState=null;listShelf();shelfSay(tr('版式库无法读取，未覆盖原数据；仍可使用版式文件。','Layout library unreadable; data preserved. Layout files remain available.','Bibliothèque illisible ; données conservées. Les fichiers restent disponibles.'),true)}
 }
 function shelfError(e){
  const m=e.message||'';
  if(/changed in another window/.test(m)){readShelf();shelfSay(tr('版式库已在其他窗口变化，已刷新，请重试。','Library changed in another window; refreshed. Try again.','Bibliothèque modifiée dans une autre fenêtre ; actualisée. Réessayez.'),true);return}
  shelfSay(/Duplicate/.test(m)?tr('名称已存在，请换一个名称。','Name already exists. Choose another.','Ce nom existe déjà. Choisissez-en un autre.'): /group count/.test(m)?tr('组数不匹配，请选择单组版式或相同组数的版式。','Group count differs. Use one group or a matching layout.','Nombre de groupes différent. Choisissez un groupe ou une mise en page compatible.'): /Invalid layout name/.test(m)?tr('请输入 1–60 字的有效名称。','Enter a valid name (1–60 characters).','Saisissez un nom valide (1–60 caractères).'):tr('操作未完成；请检查本地存储或当前编辑。','Action not completed. Check local storage or current edit.','Action non terminée. Vérifiez le stockage local ou la modification.'),true)
 }
 function requireShelf(){requireLayout();if(!shelfState)throw Error('Layout library unavailable');if(WESScope.storage.getItem(L.KEY)!==shelfState.raw)throw Error('Layout library changed in another window')}
 function changeLibrary(action){
  try{requireShelf();const current=currentLayout();let next,id;
   if(action==='add'){id=uid();next=L.add(shelfState.library,id,shelfName.value,N.captureLayout(groups,mode.value))}
   else if(action==='rename'&&current){id=current.id;next=L.rename(shelfState.library,id,shelfName.value)}
   else if(action==='remove'&&current){if(!confirm(tr('删除该收藏版式？已插入稿件不受影响。','Remove this saved layout? Existing articles are unaffected.','Supprimer cette mise en page ? Les articles restent inchangés.')))return;next=L.remove(shelfState.library,current.id);id=''}
   else return;
   const raw=L.write(WESScope.storage,next,shelfState.raw);shelfState={raw,library:next};listShelf(id);shelfSay(action==='add'?tr('已收藏当前版式，不含原文。','Layout saved without article text.','Mise en page enregistrée sans texte.'):action==='rename'?tr('版式名称已更新。','Layout renamed.','Mise en page renommée.'):tr('已移除收藏，稿件不变。','Saved layout removed; article unchanged.','Mise en page supprimée ; texte intact.'));
  }catch(e){shelfError(e)}
 }
 function stageLayout(recipe){const next=N.applyLayout(groups,recipe);groups=next.groups;mode.value=next.mode;activeGroup=Math.min(activeGroup,groups.length-1);drawFields()}
 function applySavedLayout(){try{requireShelf();const current=currentLayout();if(!current)return;stageLayout(current.recipe);render();shelfSay(tr('已套用版式；文字不变，确认后进入稿件。','Layout staged; text unchanged. Apply to save.','Mise en page préparée ; texte intact. Confirmez pour enregistrer.'));}catch(e){shelfError(e)}}
 function exportSavedLayout(){try{requireShelf();const current=currentLayout();if(!current)return;downloadRecipe(current.recipe);shelfSay(tr('已下载所选版式文件。','Selected layout downloaded.','Mise en page sélectionnée téléchargée.'))}catch(e){shelfError(e)}}
 shelfSelect.onchange=()=>{shelfName.value=currentLayout()?.name||'';syncShelf();shelfSay(defaultShelfNote())};
 shelf.addEventListener('toggle',()=>{if(shelf.open&&dialog.open&&!pending){try{if(!shelfState||WESScope.storage.getItem(L.KEY)!==shelfState.raw)readShelf()}catch{readShelf()}}});
 function requireLayout(){live();if(pending||pasteBlocked||cardHost.querySelector('input[type=number]:invalid'))throw Error(tr('请先完成当前编辑。','Finish the current edit first.','Terminez la modification en cours.'))}
 function downloadRecipe(recipe){const url=URL.createObjectURL(new Blob([JSON.stringify(N.validateLayout(recipe),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='wes-metrics-layout.json';document.body.append(a);try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}}
 function downloadLayout(){try{requireLayout();downloadRecipe(N.captureLayout(groups,mode.value));say(tr('已下载版式文件（不含稿件文字）。','Layout downloaded (without article text).','Mise en page téléchargée (sans texte).'))}catch(e){say(tr('版式下载失败，原稿未变。','Layout download failed; draft unchanged.','Téléchargement échoué ; texte intact.'),true)}}
 layoutFile.onchange=async()=>{const f=layoutFile.files?.[0],binding=base,token=epoch;if(!f)return;let message='',failure=false;
  try{requireLayout();pending=true;form.inert=true;render();const saved=JSON.stringify([groups,mode.value,replaceIds]);if(f.size>32000)throw Error('Invalid layout file size');const raw=await f.text();if(!dialog.open||base!==binding||token!==epoch)return;live();if(saved!==JSON.stringify([groups,mode.value,replaceIds]))throw Error('Staged layout changed');stageLayout(N.decodeLayout(raw));message=tr('已应用版式，文字保留；确认后写入稿件。','Layout staged; text retained. Apply to save.','Mise en page préparée ; texte conservé. Confirmez pour enregistrer.');}
  catch(e){failure=true;message=/group count/.test(e.message)?tr('组数不匹配。使用单组版式或相同组数的文件。','Group count differs. Use a single-group or matching layout.','Nombre de groupes différent. Utilisez un modèle à un groupe ou de même taille.'):tr('版式文件无效或当前编辑已变化；原稿未变。','Invalid layout or changed edit; draft unchanged.','Mise en page invalide ou modification changée ; texte intact.');}
  finally{if(token===epoch){pending=false;form.inert=false;if(dialog.open){render();if(message)say(message,failure)}}}};
 file.onchange=async()=>{const f=file.files?.[0],binding=base,token=epoch;if(!f)return;pending=true;render();try{live();if(f.size>M.MAX_TEMPLATE_BYTES)throw Error('Template too large');const raw=await f.text();if(!dialog.open||base!==binding||token!==epoch)return;live();setGroups(M.decode(raw))}catch(e){if(token!==epoch)return;pasteBlocked=true;apply.disabled=true;say(tr('模板无效，未修改稿件。','Invalid template; draft unchanged.','Modèle invalide ; texte intact.'),true)}finally{if(token===epoch){pending=false;if(dialog.open&&!pasteBlocked)render()}}};
 function open(id=null,pasted=null,trigger=null){
  try{permitted();if(document.querySelector('dialog[open]'))return;if(!persist())throw Error(tr('请先解决草稿保存问题。','Resolve draft storage first.','Résolvez le stockage du brouillon.'));
   epoch++;base=currentKey();editing=id;returnControlId=id?'wmEdit-'+id:trigger?.id||null;replaceSource.disabled=!!id;pasteHTML=pastePlain='';input.value='';const current=stableMetrics.find(c=>c.id===id);
   if(id&&!current)throw Error('Missing component');const lines=body.value.split('\n');anchor.replaceChildren(new Option(tr('文首','Start of article','Début du texte'),'@start'),new Option(tr('文末','End of article','Fin du texte'),''));
   const liveState=snapshot();lines.forEach((line,i)=>{if(!line.trim())return;const isTable=!!liveState.style?.blocks?.[i]?.tableRow;if(!isTable||N.tableBoundary(liveState,i))anchor.append(new Option((i+1)+' · '+(isTable?tr('表格末尾','End of table','Fin du tableau')+' · ':'')+line.slice(0,42),stableIds[i]))});
   if(current?.anchor&&N.orphan(snapshot(),current))anchor.append(new Option(tr('原段落已删除 · 请选择新位置','Original paragraph removed · choose placement','Paragraphe supprimé · choisissez la position'),current.anchor));
   anchor.value=current?(current.placement==='start'?'@start':current.anchor||''):lines[selected]?.trim()?stableIds[(window.WESMulti?.indices()||[]).length===2?Math.max(...window.WESMulti.indices()):selected]:'';if(anchor.selectedIndex<0)anchor.value='';
   mode.value=current?.mode||'dual';activeGroup=activeCard=0;pending=false;form.inert=false;remove.hidden=!current;shelf.open=false;shelfManage.open=false;readShelf();setGroups(pasted||current?.groups||[M.empty()]);sources.open=!current&&!pasted;dialog.showModal();if(!current&&!pasted)input.focus();else anchor.focus();
  }catch(e){$('status').textContent=e.message}
 }
 function commit(del){try{live();if(pending||(!del&&(pasteBlocked||apply.disabled)))return;if(del&&!confirm(tr('移除此指标模块？可以撤销。','Remove this component? You can undo.','Retirer ce module ? Annulation possible.')))return;
   if(!persist())throw Error(tr('无法保存草稿。','Cannot save draft.','Impossible d’enregistrer.'));
   const old=snapshot();if(replaceIds&&!del){commitPair(old);return}const c={id:editing||uid(),anchor:anchor.value==='@start'?null:anchor.value||null,mode:mode.value,groups:M.validate(groups),...(anchor.value==='@start'?{placement:'start'}:old.style?.blocks?.[old.blockIds.indexOf(anchor.value)]?.tableRow?{placement:'after-table'}:{})};
   const next=del?stableMetrics.filter(x=>x.id!==editing):editing?stableMetrics.map(x=>x.id===editing?c:x):[...stableMetrics,c];
   const clean=N.validate(next);if(!del&&N.orphan(old,c))throw Error(tr('请选择有效插入位置。','Select a valid insertion point.','Choisissez une position valide.'));
   // A single atomic native history snapshot; no changes to source body or image bytes.
   stableMetrics=clean;update();checkpoint();const saved=persist();dialog.close();$('status').textContent=saved?tr('指标模块已保存 · 可撤销一次','Metrics saved · Undo available','Indicateurs enregistrés · Annulation possible'):tr('指标已在内存中更新，保存失败，请立即备份。','Metrics updated in memory; save failed. Back up now.','Indicateurs en mémoire ; échec de sauvegarde. Sauvegardez.');
  }catch(e){say(e.message,true)}}
 btn.onclick=()=>open(null,null,btn);close.onclick=cancel.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{epoch++;clearTimeout(locateTimer);located=null;base=null;groups=[];editing=null;replaceIds=null;replaceId=null;pending=false;form.inert=false;multiMode=false;selectedCards.clear();const targetId=returnControlId;returnControlId=null;setTimeout(()=>{if(document.querySelector('dialog[open]'))return;const a=document.activeElement,target=targetId&&$(targetId);if(a&&a!==document.body&&a!==document.documentElement&&!dialog.contains(a)&&a!==p&&a!==target&&!(a===btn&&targetId?.startsWith('wmEdit-')))return;(target?.getClientRects().length?target:p).focus({preventScroll:true})},30)});dialog.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['z','y','s','o'].includes(e.key.toLowerCase()))e.stopPropagation()});
 mode.onchange=()=>{render();drawBatch()};
 function labels(){caption.textContent=tr('双列指标','Dual metrics','Indicateurs');btn.title=tr('插入双列指标到当前稿件','Insert dual metrics in the current draft','Insérer des indicateurs dans le brouillon');btn.setAttribute('aria-label',btn.title);
  heading.textContent=tr('双列指标','Dual metrics','Indicateurs');close.textContent=cancel.textContent=tr('取消','Cancel','Annuler');apply.textContent=tr('确认并插入 / 更新','Apply to article','Appliquer au texte');remove.textContent=tr('移除模块','Remove module','Retirer le module');info.textContent=tr('调整后确认，直接进入稿件。','Apply to insert into the article.','Appliquez pour insérer dans l’article.');previewHeading.textContent=tr('实时预览','Live preview','Aperçu en direct');sourceTitle.textContent=tr('内容来源 · GPT 粘贴 / 原文 / 示例','Content · GPT paste / source / sample','Contenu · coller GPT / texte / exemple');input.placeholder=tr('在 GPT 选中双列表格并复制，然后点此处 Ctrl+V / Cmd+V。','Copy a two-column table from GPT, then paste here (Ctrl+V / Cmd+V).','Copiez un tableau à deux colonnes depuis GPT, puis collez ici (Ctrl+V / Cmd+V).');aLabel.firstChild.textContent=tr('插入位置','Placement','Position');mLabel.firstChild.textContent=tr('布局','Layout','Disposition');mode.options[0].textContent=tr('双列','Two columns','Deux colonnes');mode.options[1].textContent=tr('单列备选','Single column','Une colonne');inputLabel.firstChild.textContent=tr('粘贴 GPT 表格','Paste a GPT table','Coller un tableau GPT');parseBtn.textContent=tr('识别双列','Recognize columns','Reconnaître les colonnes');fromSource.textContent=tr('复制原文两段','Copy two source paragraphs','Copier deux paragraphes');replaceSource.textContent=tr('原位转换两段','Convert selected pair in place','Convertir deux paragraphes sur place');replaceSource.disabled=!!editing;sample.textContent=tr('填入示例','Fill sample','Remplir l’exemple');template.textContent=tr('内容模板 JSON','Content template JSON','Modèle de contenu JSON');saveLayout.textContent=tr('导出版式文件','Export layout file','Exporter le fichier');loadLayout.textContent=tr('载入版式文件','Load layout file','Charger le fichier');
  shelfApply.textContent=tr('套用','Apply','Appliquer');shelfSave.textContent=tr('收藏当前版式','Save current layout','Enregistrer le style');shelfName.placeholder=tr('版式名称','Layout name','Nom du style');shelfName.setAttribute('aria-label',shelfName.placeholder);shelfSelect.setAttribute('aria-label',tr('我的版式','My layouts','Mes mises en page'));shelfManageTitle.textContent=tr('管理收藏','Manage saved layouts','Gérer les styles');shelfRename.textContent=tr('重命名','Rename','Renommer');shelfRemove.textContent=tr('删除','Delete','Supprimer');shelfExport.textContent=tr('导出所选','Export selected','Exporter la sélection');listShelf();shelfSay(defaultShelfNote());saveLayout.title=tr('仅下载列宽、间距、边框及内容显示，不含文字','Download widths, gap, borders and content style; no text','Télécharger largeurs, espace, bordures et style du contenu, sans texte');loadLayout.title=tr('从本地 JSON 应用版式，保留原文字','Apply local JSON layout, retain text','Appliquer la mise en page JSON, conserver le texte');addStyled.textContent=tr('添加同版式空白组','Repeat empty layout','Répéter le style (vide)');add.textContent=tr('添加一组','Add group','Ajouter un groupe');if(dialog.open){drawFields();render()}}
 $('uiLanguage').addEventListener('change',labels);labels();
 // Render the verified native source without modifying source nodes. Insert after
 // already positioned images and galleries, then preserve component order.
 function place(fragment,rendered,s,kind){
  const items=N.validate(s.metrics||[]);if(!items.length)return;
  if(kind==='delivery')N.check(s);
  const blocks=[...(rendered.advanced?fragment.querySelectorAll('[data-wes-line]'):fragment.children)].filter(n=>!n.hasAttribute('data-wes-preview-image')&&!n.hasAttribute('data-wes-metrics')&&!n.hasAttribute('data-wes-reader-gallery')&&!n.__wesDeliveryImage&&!n.__wesDeliveryGallery);
  const slots=WESVisual.slots(s.body);if(blocks.length!==slots.length)throw Error('Metrics placement could not be verified');
  const byId=new Map(slots.map((i,j)=>[s.blockIds[i],blocks[j]])),tails=new Map();
  const fallbackGallery=(s.galleries||[]).some(g=>!g.blockId||!s.body.split('\n')[s.blockIds.indexOf(g.blockId)]);const end=rendered.advanced&&!fallbackGallery?fragment.querySelector('[data-wes-paper]')||fragment:fragment;
  for(const c of items){
   const t=document.createElement('template');t.innerHTML=M.delivery(c.groups,c.mode).html;const content=t.content.firstElementChild;
   const node=content; // Same in-flow article element as the reader and delivery.
   // Internal flags are added only to edit/reader DOM, never to delivered HTML.
   if(kind!=='delivery')node.dataset.wesMetrics=c.id;
   if(kind==='preview'){
    node.classList.add('wm-native');const bar=make('div','','wm-native-bar'),orphan=N.orphan(s,c);
    const label=tr('编辑指标模块','Edit metric component','Modifier le module'),warning=tr('位置待确认','Placement needs review','Position à vérifier');
    const lockedMessage=tr('原文已锁定 · 解锁后编辑','Source locked · Unlock to edit','Texte verrouillé · Déverrouillez pour modifier');let lockTimer=0,lockNote=null;
    const edit=button(bar,'wmEdit-'+c.id,'',()=>{if(locked){$('status').textContent=lockedMessage;if(!lockNote){lockNote=make('span','','wm-lock-note');lockNote.setAttribute('role','status');node.append(lockNote)}lockNote.textContent=lockedMessage;lockNote.hidden=false;clearTimeout(lockTimer);lockTimer=setTimeout(()=>{if(lockNote)lockNote.hidden=true},2500);return}open(c.id,null,edit)});edit.className='wm-native-edit';edit.setAttribute('aria-label',s.locked?lockedMessage:orphan?warning+' · '+label:label);
    if(s.locked){edit.setAttribute('aria-disabled','true');edit.classList.add('wm-native-locked')}else{edit.title=orphan?warning+' · '+label:label;edit.setAttribute('aria-haspopup','dialog')}
    edit.innerHTML=s.locked?'<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2"/></svg>':orphan?'<span aria-hidden="true">!</span>':'<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5 4 4M4 20l5-1 12-12-4-4L5 15z"/></svg>';
    if(orphan){bar.dataset.orphan='true';const note=make('span',warning,'wm-orphan');note.setAttribute('role','status');bar.prepend(note)}
    node.append(bar);
    // Keep an inset edit target clickable through a short pointer-leave grace period.
    let linger=0;
    edit.addEventListener('focus',()=>node.classList.add('wm-edit-focus'));edit.addEventListener('blur',()=>node.classList.remove('wm-edit-focus'));
    node.addEventListener('mouseenter',()=>{clearTimeout(linger);node.classList.add('wm-edit-linger')});
    node.addEventListener('mouseleave',()=>{clearTimeout(linger);linger=setTimeout(()=>node.classList.remove('wm-edit-linger'),420)});
   }
   if(c.placement==='start'){
    const host=rendered.advanced?fragment.querySelector('[data-wes-paper]')||fragment:fragment;
    // Keep multiple start components in stored order before all body content.
    const previous=tails.get('@start');if(previous)previous.after(node);else host.prepend(node);tails.set('@start',node);continue;
   }
   const block=N.orphan(s,c)?null:byId.get(c.anchor);
   if(block&&c.placement==='after-table'){
    if(!block.hasAttribute('data-wes-table-row')||block.tagName!=='SECTION'||!block.parentElement?.hasAttribute('data-wes-paper')||block.firstElementChild?.tagName!=='TABLE')throw Error('Table boundary could not be verified');
    node.style.marginTop='12px'; // Distinguish the new independent module from the preceding ordinary table.
   }
   let tail=tails.get(block)||block;
   while(tail?.nextSibling&&(tail.nextSibling.__wesDeliveryImage==='after'||tail.nextSibling.__wesDeliveryGallery||tail.nextSibling.dataset?.wesGallery||tail.nextSibling.dataset?.wesPreviewImageSide==='after'))tail=tail.nextSibling;
   if(tail){tail.after(node);tails.set(block,node)}else end.append(node);
  }
 }
 let drawing=false;
 window.WESMetricsDraw=()=>{if(drawing)return;drawing=true;try{[...p.querySelectorAll('[data-wes-metrics]')].forEach(n=>n.remove());place(p,current,snapshot(),'preview')}catch(e){$('status').textContent=tr('指标显示需复核：','Review metrics: ','Vérifiez les indicateurs : ')+e.message}finally{drawing=false}};
 window.WESMetricsDelivery=(f,r,s)=>{place(f,r,s,'delivery');return N.plain(s)};
 window.WESMetricsReader=(f,r,s)=>place(f,r,s,'reader');
 window.WESMetricsPlain=s=>{N.check(s);return N.reading(s)};
 // Import dialog: capture a structured paste only while unmodified. Keep standard
 // clipboard import unchanged; explicit secondary action targets the current draft.
 const raw=$('gptRaw'),gpt=$('gptDialog');
 const box=make('section','','wm-import-choice'),choiceHint=make('p','','wm-muted');$('gptConversionActions').append(box);box.append(choiceHint);
 const richFor=v=>/<table[\s>]/i.test(v)?v:'';
 // Bounded mixed-article route: user selects tables individually; other
 // content uses the established local importer. Only a separate draft is created.
 function discoverMixed(source){
  if(typeof source!=='string'||source.length>200000)return null;
  const candidates=[];
  const marker=i=>{let k='WESMIXEDTABLE'+i+'X';while(source.includes(k))k=k.slice(0,-1)+'AX';return k};
  if(/<table[\s>]/i.test(source)){
   const t=document.createElement('template');t.innerHTML=source;const root=t.content;
   if(root.querySelector('img,svg,video,audio,iframe,object,embed,script,style,link,form,canvas,math,template,table table'))return null;
   const tables=[...root.querySelectorAll('table')];if(tables.length>20)return null;
   for(const [i,table] of tables.entries())try{
    // Keep the original ancestors in detached HTML, so hidden/unsupported
    // inherited styling is not accidentally stripped before validation.
    let branch=table.cloneNode(true);for(let a=table.parentElement;a;a=a.parentElement){const wrap=a.cloneNode(false);wrap.append(branch);branch=wrap}
    const groups=htmlRows(branch.outerHTML);candidates.push({i,number:i+1,marker:marker(i),groups})
   }catch{}
   const copy=root.cloneNode(true);copy.querySelectorAll('table,title,meta,style,link').forEach(n=>n.remove());if(!candidates.length||tables.length===1&&!copy.textContent.trim())return null;
   return {kind:'html',source,candidates,totalTables:tables.length,parse(chosen){const q=document.createElement('template');q.innerHTML=source;const nodes=[...q.content.querySelectorAll('table')];for(const c of chosen){const p=document.createElement('p');p.textContent=c.marker;nodes[c.i].replaceWith(p)}const skeleton=q.innerHTML;
    const parsed=WESSafeImport.html(skeleton,document,{strategy:'preserve',keepLinks:true,smartTables:true,smartComplexTables:true});
    const audit=WESSourceAudit.compare(WESSourceAudit.html(skeleton),parsed);if(audit.truncated||audit.missing.length||audit.located!==audit.total||parsed.media?.length)throw Error('The remaining article cannot be matched safely');
    // Artificial marker text may inherit the selected table's wrapper font/color.
    // The rich cards already captured those. Strip only metadata for the exact
    // artificial marker, never formatting or structure on ordinary imported rows.
    const markers=new Set(chosen.map(c=>c.marker));for(const [i,line] of parsed.body.split('\n').entries())if(markers.has(line)){
     const role=parsed.roles?.[i],block=parsed.style?.blocks?.[i];if(role&&role!=='body'||block?.rules||block?.tableRow||parsed.inlineMarks?.[i]?.link?.length)throw Error('Unsupported table marker structure');
     delete parsed.roles?.[i];delete parsed.marks?.[i];delete parsed.inlineMarks?.[i];delete parsed.style?.blocks?.[i];
    }return parsed}};
  }
  // Restrict Markdown to pipe-delimited GFM tables. Other Markdown remains
  // with the normal importer. Refuse fenced code, inline media and links here.
  if(/```|~~~|!\[|\[[^\]]+\]\(|<[^>]+>/.test(source))return null;
  const lines=source.replace(/\r\n?/g,'\n').split('\n');let totalTables=0;const separator=/^\s*\|\s*:?-{3,}:?\s*\|(?:\s*:?-{3,}:?\s*\|)+\s*$/;
  for(let i=0;i<lines.length-1;i++){if(!/^\s*\|.*\|\s*$/.test(lines[i])||!separator.test(lines[i+1]))continue;let end=i+2;while(end<lines.length&&/^\s*\|.*\|\s*$/.test(lines[end]))end++;
   totalTables++;try{const groups=N.recognizeText(lines.slice(i,end).join('\n')).groups;candidates.push({i,end,number:totalTables,marker:marker(i),groups})}catch{}i=end-1;if(totalTables>20)return null;
  }
  if(!candidates.length||totalTables===1&&!lines.some((l,i)=>l.trim()&&!candidates.some(c=>i>=c.i&&i<c.end)&&!/^\s*\|/.test(l)))return null;
  return {kind:'markdown',source,candidates,totalTables,parse(chosen){const selected=new Map(chosen.map(c=>[c.i,c])),out=[];for(let i=0;i<lines.length;i++){const c=selected.get(i);if(c){out.push(c.marker);i=c.end-1}else out.push(lines[i])}return WESImport.parse(out.join('\n'),true)}};
 }
 const mixDialog=make('dialog');mixDialog.id='wmMixedDialog';mixDialog.setAttribute('aria-labelledby','wmMixedTitle');document.body.append(mixDialog);
 const mixHead=make('header'),mixTitle=make('h2');mixTitle.id='wmMixedTitle';mixHead.append(mixTitle);const mixClose=button(mixHead,'wmMixedClose','',()=>mixDialog.close());
 const mixMain=make('div','','wm-main'),mixLeft=make('section','','wm-preview'),mixPaper=make('article','','wm-paper'),mixRight=make('section','','wm-controls'),mixHelp=make('p','','wm-muted'),mixChoices=make('div','','wm-mix-choices');mixLeft.append(mixPaper);
 const mixTemplate=make('select');mixTemplate.id='wmMixedTemplate';
 const mixTemplateLabel=field(mixRight,'',mixTemplate);mixTemplateLabel.classList.add('wm-mix-template');mixTemplateLabel.firstElementChild.id='wmMixedTemplateLabel';mixTemplate.setAttribute('aria-labelledby','wmMixedTemplateLabel');
 const mixTemplateNote=make('small','','wm-muted');mixTemplateNote.id='wmMixedTemplateNote';mixTemplate.setAttribute('aria-describedby',mixTemplateNote.id);mixTemplateLabel.append(mixTemplateNote);
 mixRight.append(mixHelp,mixChoices);mixMain.append(mixLeft,mixRight);
 const mixFooter=make('footer'),mixStatus=make('p','','wm-status');mixStatus.setAttribute('role','status');mixFooter.append(mixStatus);const mixCancel=button(mixFooter,'wmMixedCancel','',()=>mixDialog.close()),mixApply=button(mixFooter,'wmMixedApply','',()=>commitMixed());mixApply.classList.add('primary');mixDialog.append(mixHead,mixMain,mixFooter);
 let mixed=null,mixedState=null,mixedTemplateId=null;mixTemplate.onchange=showMixed;const mixSelected=()=>[...mixChoices.querySelectorAll('input:checked')].map(n=>mixed.candidates[+n.value]);
 function mixedWords(){mixTitle.textContent=tr('混合稿 · 区块转换预览','Mixed article · conversion preview','Article mixte · aperçu de conversion');mixClose.textContent=mixCancel.textContent=tr('取消','Cancel','Annuler');mixApply.textContent=tr('创建独立草稿','Create separate draft','Créer un brouillon distinct');mixTemplateLabel.firstElementChild.textContent=tr('应用模板','Apply template','Appliquer un modèle');mixTemplateNote.textContent=tr('只应用正文全局样式，保留双列及局部格式。','Global article styles only; two-column and local formatting stay intact.','Styles globaux uniquement ; colonnes et styles locaux conservés.');const customOptions=mixTemplate.querySelector('[data-custom-templates]');if(customOptions)customOptions.label=tr('自定义模板','Personal templates','Modèles personnels');mixHelp.textContent=tr('按原始内容勾选要转换的双列表（不合并导入核对区的手动修改）。其余内容走普通导入；不会覆盖当前草稿。','Choose tables from the original source (review-area edits are not merged). Other content uses regular import. Current draft stays intact.','Choisissez les tableaux de la source (les modifications de la zone de contrôle ne sont pas fusionnées). Le reste suit l’import normal. Brouillon actuel intact.')}
 function showMixed(){
  mixedState=null;mixedTemplateId=null;mixApply.disabled=true;mixPaper.replaceChildren();mixStatus.removeAttribute('title');if(!mixed)return;
  const chosen=mixSelected();if(!chosen.length){mixStatus.textContent=tr('请选择至少一张表格。','Select at least one table.','Sélectionnez au moins un tableau.');return}
  try{const parsed=mixed.parse(chosen),base=N.assembleMixed(parsed,chosen,()=>uid()),id=mixTemplate.value;
   if(!id||!Array.from(mixTemplate.options).some(o=>o.value===id))throw Error('Select an available template');
   // Share the ordinary import's resolver; the template must not rebind anchors or rewrite text.
   const s=WESDrafts.state(window.WESResolveTemplate(base,id));N.check(s);
   if(N.reading(s)!==N.reading(base)||JSON.stringify(s.metrics)!==JSON.stringify(base.metrics))throw Error('Template changed article content');
   const r=WES.render(s.body,s.template,s.roles,s.marks,s.style,s.inlineMarks||{});if(!WES.validateRendered(r,document))throw Error('Mixed render validation failed');
   const t=document.createElement('template');t.innerHTML=r.html;place(t.content,r,s,'reader');for(const a of t.content.querySelectorAll('a[href]')){a.removeAttribute('href');a.style.textDecoration='underline'}
   if(s.title)mixPaper.append(make('h2',s.title));if(s.digest)mixPaper.append(make('p',s.digest,'wm-muted'));mixPaper.append(t.content);mixedState=s;mixedTemplateId=id;mixStatus.textContent=tr('已转换预览 '+chosen.length+' / '+mixed.totalTables+' 张表格，其余保留普通导入；请核对顺序。','Previewing '+chosen.length+' / '+mixed.totalTables+' converted tables. Others use regular import. Verify order.',''+chosen.length+' / '+mixed.totalTables+' tableaux convertis en aperçu. Vérifiez l’ordre.');mixApply.disabled=false;
  }catch(e){mixStatus.textContent=tr('该选择的表格边界或原文顺序无法安全确认。请调整勾选，或使用普通导入。','Table boundary or reading order cannot be verified. Adjust selection or use regular import.','Limite du tableau ou ordre non vérifié. Modifiez la sélection ou importez normalement.');mixStatus.title=e.message}
 }
 function openMixed(){try{const m=discoverMixed(raw.value);if(!m)return;mixed=m;const sourceTemplate=$('gptTemplate');
  mixTemplate.replaceChildren(...Array.from(sourceTemplate.children,n=>n.cloneNode(true)));
  // A new independent draft is always created here, even if the ordinary import
  // target was insert/replace. Reuse its selection as a starting point only.
  mixTemplate.value=sourceTemplate.value;mixChoices.replaceChildren();for(const [i,c] of m.candidates.entries()){const label=make('label','','wm-mix-choice'),n=make('input');n.type='checkbox';n.value=String(i);n.id='wmMixedTable'+i;n.onchange=showMixed;const first=c.groups[0].cards.map(x=>[x.label,x.value].filter(Boolean).join(' / ')).join('  ·  ');label.append(n,make('span',tr('表格 '+c.number,'Table '+c.number,'Tableau '+c.number)+' — '+first));mixChoices.append(label)}mixedWords();showMixed();mixDialog.showModal()}catch(e){choiceHint.textContent=e.message}}
 function commitMixed(){
  try{if(mixedState&&mixedTemplateId!==mixTemplate.value)throw Error(tr('模板已变化，请重新选择并核对预览。','Template changed. Select again and review the preview.','Le modèle a changé. Sélectionnez-le et vérifiez l’aperçu.'));
   if(!mixed||!mixedState||raw.value!==mixed.source||!gpt.open||mixApply.disabled||!pendingGuard()||blocked||!persist())throw Error(tr('来源已变化或本地保存不可用。','Source changed or local save unavailable.','Source modifiée ou enregistrement local indisponible.'));
   const current=active()?.id,prior=WESDrafts.copy(lib),oldHistory=history.slice(),oldFuture=future.slice(),s=WESDrafts.state(mixedState);if(!current)throw Error('Missing current draft');
   try{const d=newRecord((s.title||tr('混合导入稿','Mixed import','Import mixte')).slice(0,150),s);if(!loadDraft(d.id))throw Error('Local save failed')}catch(e){lib=prior;loadDraft(current);history=oldHistory;future=oldFuture;buttons();throw e}document.dispatchEvent(new Event('wes-import-completed'));mixDialog.close();gpt.close();$('status').textContent=tr('已创建独立混合稿 · 原稿未变','Separate mixed draft created · original unchanged','Brouillon mixte créé · original intact');
  }catch(e){mixStatus.textContent=e.message;mixApply.disabled=true}
 }
 mixDialog.addEventListener('close',()=>{mixed=null;mixedState=null;mixedTemplateId=null;mixTemplate.replaceChildren();mixChoices.replaceChildren();mixPaper.replaceChildren()});
 mixDialog.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['z','y','s','o'].includes(e.key.toLowerCase()))e.stopPropagation()});
 const mixedAction=button(box,'wmMixedImport','',openMixed);mixedAction.hidden=true;
 const candidate=()=>parseStructured(raw.value,richFor(raw.value));
 const importAction=button(box,'wmImportFromGPT','',()=>{
   try{permitted();const result=candidate();gpt.close();open(null,result)}catch(e){choiceHint.textContent=tr('无法转换：请解锁原稿并检查双列结构，原稿未变。','Cannot convert: unlock the draft and check the two-column structure. Source unchanged.','Conversion impossible : déverrouillez le brouillon et vérifiez les deux colonnes. Texte intact.')}
 });
 function importLabels(){
  let mix=null;try{mix=discoverMixed(raw.value)}catch{}mixedAction.hidden=!mix;mixedAction.textContent=tr('预览混合稿转换','Preview mixed article conversion','Aperçu de conversion mixte');mixedWords();
  importAction.textContent=tr('转换为双列指标','Convert to dual metrics','Convertir en indicateurs');
  try{const result=candidate();importAction.hidden=false;importAction.disabled=!!locked;box.dataset.ready='true';box.hidden=false;$('gptConversionActions').hidden=false;choiceHint.textContent=locked?tr('识别到双列；须先解锁当前稿，或继续普通导入。','Two columns detected. Unlock current draft or use regular import.','Deux colonnes détectées. Déverrouillez le brouillon ou importez normalement.'):tr('识别到 '+result.length+' 组指标候选。转换保留支持的文字格式，重新排版；普通导入仍保留表格。','Detected '+result.length+' metric group(s). Conversion retains supported text formatting and restyles the layout. Normal import retains the table.',''+result.length+' groupe(s) détecté(s). Conversion : formats de texte compatibles, nouvelle mise en page. Import normal : tableau conservé.')}
  catch{const hasTable=/<table[\s>]/i.test(raw.value)||/^\s*\|?.*\|.*\n\s*\|?\s*:?-{3,}/m.test(raw.value);importAction.hidden=true;importAction.disabled=true;box.dataset.ready=String(!!mix||hasTable);box.hidden=!mix&&!hasTable;$('gptConversionActions').hidden=!mix&&!hasTable;choiceHint.textContent=mix?tr('识别到 '+mix.candidates.length+' 张可选双列表格。可预览转换为原生指标，其他内容保留。','Detected '+mix.candidates.length+' selectable tables. Preview conversion; other content is retained.',''+mix.candidates.length+' tableaux sélectionnables. Aperçu de conversion ; le reste est conservé.'):tr('检测到表格，但无法安全转换其结构或格式。请使用普通导入，保留原始内容。','A table was detected, but its structure or formatting cannot be safely converted. Use regular import.','Tableau détecté, mais sa structure ou son format ne peut pas être converti de façon sûre. Utilisez l’import normal.')}
 }
 importAction.classList.add('wm-import-action');
 raw.addEventListener('input',importLabels);
 document.addEventListener('wes-import-source-change',importLabels);
 $('uiLanguage').addEventListener('change',importLabels);importLabels();
 // Explicit paste gesture on the non-editable article preview stages the ordinary
 // import dialog. Never intercept contenteditable, fields, other dialogs or IME.
 p.tabIndex=0;
 p.addEventListener('click',e=>{if(!p.classList.contains('direct-mode')&&!e.target.closest('button,a,input,textarea,select,[contenteditable=true]')&&window.getSelection()?.isCollapsed)p.focus({preventScroll:true})});
 p.addEventListener('paste',e=>{if(e.defaultPrevented||p.classList.contains('direct-mode')||e.target.closest('input,textarea,select,[contenteditable=true]')||window.WESE1b?.isComposing())return;const plain=e.clipboardData?.getData('text/plain')||'',html=e.clipboardData?.getData('text/html')||'';if(window.WESOpenPasteImport?.(plain,html))e.preventDefault()});
 window.WESNativeMetricsUI=Object.freeze({parseStructured,open,canReplace,pairAvailability,openReplace,discoverMixed});
 window.WESMetricsDraw();
})();
