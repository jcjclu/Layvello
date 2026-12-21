/* T0.4 — explicit design inheritance and versioned template snapshots. */
(()=>{
 const K=WESDesignKits,R=WESRecipes,host=$('leftTemplates'),tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||en);
 const panel=document.createElement('details');panel.id='designKitLibrary';panel.className='custom-library';panel.dataset.wesLiteral='';const summary=document.createElement('summary');panel.append(summary);host.insertBefore(panel,$('componentLibrary'));
 const content=document.createElement('div');content.className='wes-kit-content';panel.append(content);
 const labels=[];function mk(tag,id,parent=content){const e=document.createElement(tag);if(id)e.id=id;e.dataset.wesLiteral='';parent.append(e);return e}
 function lab(tag,id,parent,zh,en,fr){const e=mk(tag,id,parent);labels.push(()=>e.textContent=tr(zh,en,fr));return e}
 function btn(id,parent,z,e,f){const b=lab('button',id,parent,z,e,f);b.type='button';return b}
 const note=lab('p',null,content,'建立自己的设计套件；继承指定版本，既有文章不自动变化。','Create your design kit. Pin revisions; existing articles never change automatically.','Créez un kit. Versions figées ; les articles existants ne changent pas automatiquement.');
 const kl=lab('label',null,content,'设计套件','Design kit','Kit de design');kl.htmlFor='kitSelect';const sel=mk('select','kitSelect');
 const vl=lab('label',null,content,'套件版本','Kit revision','Version du kit');vl.htmlFor='kitRevision';const rev=mk('select','kitRevision');
 const revisionActions=mk('div','kitRevisionActions');revisionActions.className='wes-kit-actions';
 const renameRevision=btn('kitRenameRevision',revisionActions,'重命名版本','Rename revision','Renommer la version');
 const archiveRevision=btn('kitArchiveRevision',revisionActions,'移除版本','Remove revision','Retirer la version');
 const revisionHint=mk('small','kitRevisionHint');revisionHint.className='hint';rev.setAttribute('aria-describedby',revisionHint.id);
 const archive=mk('details','kitRevisionArchive');
 lab('summary',null,archive,'已移除的版本','Removed revisions','Versions retirées');
 const archiveList=mk('div',null,archive);archiveList.className='wes-kit-archived-list';
 const swatches=mk('div','kitSwatches');swatches.className='wes-kit-swatches';const detail=mk('p','kitDetail');
 const row=mk('div',null);row.className='wes-kit-actions';
 const create=btn('kitCapture',row,'从当前样式新建','New from current style','Créer depuis le style'),edit=btn('kitEdit',row,'编辑为新版本','Edit as new revision','Nouvelle version'),apply=btn('kitApply',row,'应用到当前文章','Apply to article','Appliquer à l’article'),role=btn('kitCaptureRole',row,'记录选中段落角色样式','Capture selected role style','Capturer le style du rôle');
 lab('h3',null,content,'版本化文章模板','Versioned article templates','Modèles d’article versionnés');
 const expl=lab('p',null,content,'先在文章模板库选模板，再建立版本。全局设计套件优先；模板局部覆盖保留。','Select an article template first, then create a version. Kit global styles take precedence; local overrides stay.','Choisissez un modèle, puis créez une version. Le kit prime ; les styles locaux restent.');
 const source=mk('p','kitSource');const flags=mk('div',null);flags.className='wes-kit-flags';
 const groups=[['colors',['ink','accent','paper','quote','block'],['保留原模板颜色','Keep template colors','Conserver les couleurs']],['type',['font','size','heading','quoteSize','line','letter','align'],['保留原模板字体与行距','Keep template typography','Conserver la typographie']],['space',['before','after','padding','joinBackground'],['保留原模板间距','Keep template spacing','Conserver les espacements']]];
 for(const g of groups){const l=mk('label',null,flags),c=mk('input','kitOverride-'+g[0],l);c.type='checkbox';const sp=mk('span',null,l);labels.push(()=>sp.textContent=tr(...g[2]));}
 const sourceChoice=btn('kitTemplateCreate',content,'从所选文章模板建立 v1','Create v1 from selected template','Créer v1 depuis le modèle');
 const tl=lab('label',null,content,'模板版本记录','Template history','Historique du modèle');tl.htmlFor='kitTemplateSelect';const tsel=mk('select','kitTemplateSelect');
 const tvl=lab('label',null,content,'模板版本','Template revision','Version du modèle');tvl.htmlFor='kitTemplateRevision';const trev=mk('select','kitTemplateRevision');
 const td=mk('p','kitTemplateDetail'),mini=mk('div','kitTemplatePreview');mini.className='wes-library-preview';
 const actions=mk('div',null);actions.className='wes-kit-actions';
 const append=btn('kitTemplateRevise',actions,'从此版本派生新版本','Revise with selected kit','Nouvelle version avec le kit'),fromSelected=btn('kitTemplateReplaceSource',actions,'使用所选模板新增版本','Revise from selected template','Version depuis le modèle choisi'),copy=btn('kitTemplateCopy',actions,'保存独立模板副本','Save independent copy','Enregistrer une copie'),draft=btn('kitTemplateDraft',actions,'从此版本新建草稿','Create draft from revision','Créer un brouillon');
 const comp=btn('kitComponentCopy',content,'从所选组件派生样式副本','Style selected component as copy','Créer une copie stylée du composant');
 const transfers=mk('div',null);transfers.className='wes-kit-actions';const imp=btn('kitImport',transfers,'导入设计库 JSON','Import design library JSON','Importer la bibliothèque JSON'),exp=btn('kitExport',transfers,'导出设计库 JSON','Export design library JSON','Exporter la bibliothèque JSON'),flat=btn('kitExportTemplate',transfers,'导出此版本模板 JSON','Export resolved recipe JSON','Exporter le modèle résolu');
 const file=mk('input','kitFile');file.type='file';file.accept='.json,application/json';file.hidden=true;const status=mk('p','kitStatus');status.setAttribute('role','status');
 let raw=WESScope.storage.getItem(K.KEY),lib,failed=false;
 const msg=x=>status.textContent=x;
 try{lib=raw===null?K.empty():K.library(JSON.parse(raw))}catch(e){lib={schema:K.SCHEMA,kits:[],templates:[]};failed=true;msg(e.message)}
 const current=()=>lib.kits.find(k=>k.id===sel.value),version=()=>current()?.revisions.find(v=>v.n===Number(rev.value)),historyItem=()=>lib.templates.find(t=>t.id===tsel.value),historyRevision=()=>historyItem()?.revisions.find(v=>v.n===Number(trev.value));
 function optionList(e,rows,choose,last=false){e.replaceChildren(...rows.map(([v,n])=>new Option(n,v)));if(rows.some(([v])=>String(v)===String(choose)))e.value=String(choose);else if(last&&rows.length)e.selectedIndex=rows.length-1}
 const revisionTitle=v=>`v${v.n} · ${v.label||v.created.slice(0,10)}`;
 function refreshRevisionActions(kit,v,activeCount){
  renameRevision.disabled=failed||!v;
  const pinned=!!v&&K.isPinned(lib,kit.id,v.n),last=activeCount<2;
  archiveRevision.disabled=failed||!v||pinned||last;
  revisionHint.textContent=pinned?tr('此版本已被模板引用，可以重命名。','A template uses this revision. You can rename it.','Un modèle utilise cette version. Vous pouvez la renommer.'):last?tr('套件至少保留一个可用版本。','Keep at least one active revision.','Conservez au moins une version active.'):'';
  revisionHint.hidden=!revisionHint.textContent;
  const archived=kit?.revisions.filter(item=>item.archived)||[];
  archive.hidden=!archived.length;
  archiveList.replaceChildren();
  for(const item of archived){
   const row=mk('div',null,archiveList),title=mk('span',null,row),restore=mk('button',null,row);
   title.textContent=revisionTitle(item);
   restore.type='button';restore.textContent=tr('恢复','Restore','Restaurer');restore.disabled=failed;
   restore.setAttribute('aria-label',`${restore.textContent} ${title.textContent}`);
   restore.onclick=()=>perform(()=>{
    commit(K.setRevisionArchived(lib,kit.id,item.n,false),kit.id,item.n);
    msg(tr('版本已恢复','Revision restored','Version restaurée'));
    rev.focus();
   });
  }
 }
 function currentSource(){const r=window.WESRecipeLibrary.selected();source.textContent=tr('当前选择：','Selected: ','Sélection : ')+(window.WESRecipeLibrary.displayName(r)||'—')}
 function refreshHist(n){const h=historyItem();optionList(trev,(h?.revisions||[]).map(v=>[v.n,'v'+v.n]),n??trev.value,true);const r=historyRevision();td.textContent=r?`v${r.n} · ${lib.kits.find(k=>k.id===r.kitId).name} · ${revisionTitle(K.getKit(lib,r.kitId,r.kitRevision))} · ${tr('草案','Draft','Brouillon')}`:tr('尚无版本记录','No version history yet','Aucun historique');try{WESLibraryPreview.show(mini,r?R.compile(window.WESRecipeLibrary.localizedRecipe(K.materialize(lib,h.id,r.n,r.source.id,r.source.name)),{},{includeOptional:true}).state:null)}catch{mini.replaceChildren()}
  for(const b of [append,fromSelected,copy,draft,flat])b.disabled=failed||!r;
 }
 function refreshKit(n){const kit=current(),active=(kit?.revisions||[]).filter(v=>!v.archived);optionList(rev,active.map(v=>[v.n,revisionTitle(v)]),n??rev.value,true);const v=version(),g=v?.tokens.global;refreshRevisionActions(kit,v,active.length);swatches.replaceChildren();if(g)for(const k of ['ink','accent','paper','quote','block'])if(g[k]){const e=mk('span',null,swatches);e.style.background=g[k];e.title=k+' '+g[k];e.setAttribute('aria-label',e.title)}detail.textContent=v?`${g.size??'—'} px · ${tr('行距','Line height','Interligne')} ${g.line??'—'} · ${tr('角色样式','Role styles','Styles de rôle')} ${Object.keys(v.tokens.roleStyles).length}`:'—';for(const b of [edit,apply,role,sourceChoice,comp])b.disabled=failed||!v;currentSource();refreshHist()}
 function refresh(kid=sel.value,kn=rev.value,tid=tsel.value,tn=trev.value){optionList(sel,lib.kits.map(k=>[k.id,k.name]),kid);optionList(tsel,lib.templates.map(t=>[t.id,t.name]),tid);refreshKit(kn);refreshHist(tn);create.disabled=imp.disabled=exp.disabled=failed}
 function commit(x,kid,kn,tid,tn){if(failed)throw Error('Unreadable design library');raw=K.write(WESScope.storage,x,raw);lib=K.library(JSON.parse(raw));refresh(kid,kn,tid,tn)}
 function safe(){return !imageHistoryBusy&&!window.WESMulti?.active()&&!$('preview').classList.contains('direct-mode')&&$('visualPaint').getAttribute('aria-pressed')!=='true'&&pendingGuard()}
 function perform(fn){try{fn()}catch(e){msg(e.message)}}
 const stamp=()=>new Date().toISOString(),id=p=>p+uid(),overrides=()=>groups.filter(g=>$('kitOverride-'+g[0]).checked).flatMap(g=>g[1]);
 const ask=(z,e,f,def)=>prompt(tr(z,e,f),def);
 function pinned(){const v=version();if(!v)throw Error('Choose a design kit');return v}
 renameRevision.onclick=()=>perform(()=>{
  const kit=current(),item=pinned();
  const label=ask('版本名称（留空则显示创建日期）','Revision name (blank shows date)','Nom de la version (vide : date affichée)',item.label||'');
  if(label===null)return;
  commit(K.renameRevision(lib,kit.id,item.n,label),kit.id,item.n);
  msg(tr('版本名称已更新','Revision name updated','Nom de version mis à jour'));
 });
 archiveRevision.onclick=()=>perform(()=>{
  const kit=current(),item=pinned();
  if(!confirm(tr(`移除「${revisionTitle(item)}」？可在「已移除的版本」中恢复。`,`Remove “${revisionTitle(item)}”? You can restore it from Removed revisions.`,`Retirer « ${revisionTitle(item)} » ? Vous pourrez la restaurer.`)))return;
  commit(K.setRevisionArchived(lib,kit.id,item.n,true),kit.id,'');
  msg(tr('版本已移除，可恢复。','Revision removed. It can be restored.','Version retirée. Elle peut être restaurée.'));
  rev.focus();
 });
 create.onclick=()=>perform(()=>{if(!safe())return;const nm=ask('设计套件名称（只保存样式）','Design kit name (styles only)','Nom du kit (styles uniquement)','My design kit');if(nm===null)return;const kid=id('KIT-');commit(K.addKit(lib,kid,nm,K.capture(snapshot()),stamp()),kid,1);msg(tr('套件 v1 已保存','Kit v1 saved','Kit v1 enregistré'))});
 apply.onclick=()=>perform(()=>{if(!safe())return;const next=K.apply(snapshot(),pinned().tokens);styleConfig=next.style;update();checkpoint();msg(tr('样式已应用，原文与局部覆盖保留。','Design applied; source and local overrides preserved.','Design appliqué ; texte et styles locaux conservés.'))});
 role.onclick=()=>perform(()=>{if(!safe()||selected<0)return;const r=snapshot().roles[selected]||'body';if(!confirm(tr('将选中段落的局部样式作为角色默认值，新增套件版本？','Capture the selected paragraph’s local style as a role default in a new revision?','Capturer ce style local dans une nouvelle version ?')))return;const k=current(),v=K.captureRole(pinned().tokens,snapshot(),r);commit(K.reviseKit(lib,k.id,v,stamp(),tr(...roleNames[r])+' · '+tr('样式','Style','Style')),k.id,k.revisions.length+1);msg(tr('角色样式已保存为新版本','Role style saved as new revision','Style enregistré dans une nouvelle version'))});
 // Editable global tokens are typed by the existing renderer's validator.
 const dialog=mk('dialog','kitEditDialog',document.body);dialog.className='wes-kit-dialog';dialog.setAttribute('aria-labelledby','kitEditorTitle');const header=mk('div',null,dialog);header.className='wes-kit-dialog-head';lab('h2','kitEditorTitle',header,'编辑设计套件','Edit design kit','Modifier le kit');const close=btn('kitEditClose',header,'关闭','Close','Fermer');close.replaceChildren(WESIcons.create('close',18));close.setAttribute('aria-label','Close');close.className='wes-kit-close';
 const fields=mk('div','kitTokenFields',dialog);fields.className='wes-kit-fields';const editors={};const spec=[['font','select',['sans','hei','serif','system'],'字体','Font','Police'],['size','number',[12,26,1],'正文大小','Body size','Corps'],['heading','number',[14,32,1],'标题大小','Heading size','Titre'],['quoteSize','number',[12,26,1],'引言大小','Quote size','Citation'],['line','number',[1.2,2.5,.05],'行距','Line height','Interligne'],['letter','number',[0,3,.1],'字间距','Letter spacing','Espacement'],['before','number',[0,40,1],'段前','Before','Avant'],['after','number',[0,40,1],'段后','After','Après'],['padding','number',[0,40,1],'内边距','Padding','Marge interne'],['ink','color',null,'文字色','Text color','Texte'],['accent','color',null,'强调色','Accent color','Accent'],['paper','color',null,'文章背景','Article background','Fond'],['quote','color',null,'引言背景','Quote background','Fond citation'],['block','color',null,'色块背景','Panel background','Fond bloc'],['align','select',['left','center','right','justify'],'对齐','Alignment','Alignement'],['method','select',['section','table'],'输出结构','Output structure','Structure'],['quoteMode','select',['rule','panel'],'引言样式','Quote style','Style citation']];
 const nameRow=mk('label','kitRevisionNameRow',fields);
 lab('span','kitRevisionNameLabel',nameRow,'新版本名称（可选）','New revision name (optional)','Nom de la nouvelle version (facultatif)');
 const revisionName=mk('input','kitRevisionName',nameRow);revisionName.maxLength=80;
 labels.push(()=>{revisionName.placeholder=tr('例如：标题色与正文间距','e.g. Heading color and body spacing','Ex. Couleur des titres et espacement')});
 const revisionNumber=mk('small','kitNextRevision',nameRow);revisionName.setAttribute('aria-describedby',revisionNumber.id);
 for(const [key,type,options,z,e,f] of spec){const l=mk('label',null,fields),span=lab('span',null,l,z,e,f),x=mk(type==='select'?'select':'input','kitToken-'+key,l);editors[key]=x;if(type==='select')x.replaceChildren(...options.map(v=>new Option(v,v)));else{x.type=type;if(type==='number')[x.min,x.max,x.step]=options}}
 const roleEditor=mk('details','kitRoleEditor',fields);
 lab('summary',null,roleEditor,'角色默认样式','Role defaults','Styles par rôle');
 lab('p',null,roleEditor,'留空以沿用全局设置。段落局部设置优先。','Leave blank to use article settings. Paragraph overrides take priority.','Laissez vide pour utiliser le style global. Les réglages locaux restent prioritaires.');
 const roleNames={body:['正文','Body','Corps'],heading:['标题','Heading','Titre'],quote:['引用','Quote','Citation'],bold:['加粗段落','Bold paragraph','Paragraphe gras']};
 const roleInputs={};
 for(const [role,names] of Object.entries(roleNames)){
  const group=mk('details',null,roleEditor);
  lab('summary',null,group,...names);
  const grid=mk('div',null,group);grid.className='wes-role-grid';
  const controls=roleInputs[role]={};
  for(const [key,caption,limits] of [
   ['before',['段前 px','Before · px','Avant · px'],[0,40,1]],
   ['after',['段后 px','After · px','Après · px'],[0,40,1]],
   ['line',['行距','Line height','Interligne'],[1,2.5,.05]],
   ['ink',['文字色 · HEX / RGB','Text color · HEX / RGB','Texte · HEX / RGB'],null]
  ]){
   const label=mk('label',null,grid);lab('span',null,label,...caption);
   const input=mk('input',`kitRole-${role}-${key}`,label);controls[key]=input;
   input.type=limits?'number':'text';
   if(limits)[input.min,input.max,input.step]=limits;else input.maxLength=28;
  }
 }
 function loadRoleInputs(roleStyles){
  for(const [role,controls] of Object.entries(roleInputs))for(const [key,input] of Object.entries(controls))input.value=roleStyles[role]?.[key]??'';
 }
 function readRoleInputs(previous){
  const next=structuredClone(previous);
  for(const [role,controls] of Object.entries(roleInputs)){
   const style={...previous[role]};
   for(const [key,input] of Object.entries(controls)){
    if(!input.checkValidity())throw Error(input.labels[0].textContent);
    if(!input.value.trim()){delete style[key];continue;}
    const value=key==='ink'?WESPalette.parseColor(input.value):Number(input.value);
    if(value===null)throw Error(tr('无效 HEX / RGB 色值','Invalid HEX / RGB color','Couleur HEX / RGB invalide'));
    style[key]=value;
   }
   if(Object.keys(style).length)next[role]=style;else delete next[role];
  }
  return next;
 }
 const saveRevision=btn('kitSaveRevision',dialog,'保存为新版本','Save new revision','Enregistrer nouvelle version');saveRevision.className='primary';const err=mk('p','kitEditStatus',dialog);err.setAttribute('role','status');
 let editBase=null;edit.onclick=()=>perform(()=>{const k=current(),v=pinned();editBase={kid:k.id,n:v.n,raw};const g={...K.empty().kits[0].revisions[0].tokens.global,...v.tokens.global};for(const [key,x] of Object.entries(editors))x.value=g[key];revisionName.value='';revisionNumber.textContent='v'+(k.revisions.length+1);loadRoleInputs(v.tokens.roleStyles);err.textContent='';dialog.showModal()});
 close.onclick=()=>dialog.close();saveRevision.onclick=()=>{try{if(!editBase||editBase.raw!==raw)throw Error('Library changed');const k=lib.kits.find(k=>k.id===editBase.kid),v=k.revisions.find(v=>v.n===editBase.n),g={...v.tokens.global};for(const [key,x] of Object.entries(editors)){if(x.type==='number'&&!x.checkValidity())throw Error('Invalid numeric value: '+key);g[key]=x.type==='number'?Number(x.value):x.value}const n=k.revisions.length+1;commit(K.reviseKit(lib,k.id,{global:g,roleStyles:readRoleInputs(v.tokens.roleStyles)},stamp(),revisionName.value),k.id,n);dialog.close();msg(tr('已新增版本，历史版本不变。','New revision saved; earlier revisions unchanged.','Nouvelle version enregistrée ; historique inchangé.'))}catch(e){err.textContent=e.message}};
 sourceChoice.onclick=()=>perform(()=>{const r=window.WESRecipeLibrary.selected();if(!r)throw Error('Choose an article template');const nm=ask('版本化模板名称','Versioned template name','Nom du modèle versionné',window.WESRecipeLibrary.displayName(r));if(nm===null)return;const tid=id('HIST-'),k=current(),v=pinned();commit(K.addTemplate(lib,tid,nm,r,k.id,v.n,overrides(),stamp()),k.id,v.n,tid,1);msg(tr('模板 v1 已保存','Template v1 saved','Modèle v1 enregistré'))});
 function revise(useSelected){perform(()=>{const h=historyItem(),r=historyRevision(),source=useSelected?window.WESRecipeLibrary.selected():r?.source;if(!h||!source)throw Error('Choose a template');if(!confirm(tr('保存新版本？历史版本与母版保持不变。','Save a new revision? Earlier versions and masters remain unchanged.','Enregistrer une nouvelle version ? L’historique reste intact.')))return;const k=current(),v=pinned();commit(K.reviseTemplate(lib,h.id,source,k.id,v.n,overrides(),stamp()),k.id,v.n,h.id,h.revisions.length+1);msg(tr('新版本已保存','New revision saved','Nouvelle version enregistrée'))})}
 append.onclick=()=>revise(false);fromSelected.onclick=()=>revise(true);
 function resolved(newId){const h=historyItem(),r=historyRevision();if(!h||!r)throw Error('Choose a template revision');const suffix=' · v'+r.n;return K.materialize(lib,h.id,r.n,newId,h.name.slice(0,80-suffix.length)+suffix)}
 copy.onclick=()=>perform(()=>{const r=resolved(id('CUSTOM-'));window.WESRecipeLibrary.add(r);msg(tr('已保存独立模板副本','Independent template saved','Copie indépendante enregistrée'))});
 draft.onclick=()=>perform(()=>{if(!safe()||!persist()||!confirm(tr('从此模板版本新建独立草稿？','Create a separate draft from this revision?','Créer un brouillon distinct ?')))return;const r=resolved(id('CUSTOM-')),d=newRecord(r.name,R.compile(r,{}, {includeOptional:true}).state,[],r.slots);loadDraft(d.id);msg(tr('新草稿已创建','New draft created','Nouveau brouillon créé'))});
 comp.onclick=()=>perform(()=>{const c=window.WESComponentLibrary.selected();if(!c)throw Error('Choose a component');const suffix=' · '+current().name+' v'+pinned().n;const r=K.component(c,pinned().tokens,id('CUSTOM-CMP-'),(c.name+suffix).slice(0,200));window.WESComponentLibrary.add(r);msg(tr('组件样式副本已保存','Styled component copy saved','Copie de composant enregistrée'))});
 exp.onclick=()=>save('wes-design-library.json',JSON.stringify(K.library(lib),null,2),'application/json');flat.onclick=()=>perform(()=>{const r=resolved(id('CUSTOM-'));save(historyItem().id+'-v'+historyRevision().n+'.recipe.json',JSON.stringify(r,null,2),'application/json')});
 imp.onclick=()=>file.click();file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>K.MAX+10000)throw Error('File too large');const x=K.library(JSON.parse(await f.text()));
 commit(K.merge(lib,x));msg(tr('设计库已导入；历史记录未覆盖','Design library imported; no history overwritten','Bibliothèque importée ; historique conservé'))}catch(e){msg(e.message)}finally{file.value=''}};
 sel.onchange=()=>refreshKit('');rev.onchange=()=>refreshKit(rev.value);tsel.onchange=()=>refreshHist('');trev.onchange=()=>refreshHist(trev.value);$('recipeSelect').addEventListener('change',currentSource);panel.addEventListener('toggle',currentSource);
 function locale(){summary.textContent=tr('设计套件与模板版本','Design kits & template versions','Kits et versions de modèles');for(const f of labels)f();close.replaceChildren(WESIcons.create('close',18));close.setAttribute('aria-label',tr('关闭','Close','Fermer'));refresh()}
 $('uiLanguage').addEventListener('change',locale);locale();
 // User-reported image placement close button: use the shared SVG glyph and center it.
 const x=$('placementCancel');if(x){x.replaceChildren(WESIcons.create('close',18));x.classList.add('wes-placement-close')}
})();
