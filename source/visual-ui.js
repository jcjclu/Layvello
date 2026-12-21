/* local visual editing. Preview decorations never enter the exported HTML. */
(()=>{
 const V=WESVisual, preview=$('preview'), pane=$('visualpane');
 const tr=(zh,en)=>WESLocale.pair(zh,en);
 const status=(zh,en)=>{$('status').textContent=tr(zh,en)};
 const key='wes.visual.preferences.v1';
 const palette=WESPalette;
 const rolesAllowed=['body','heading','quote','bold'];
 const empty=()=>({presets:[],recent:[]});
 function validateArticleColors(value){
  if(value===undefined)return;
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid article palettes');
  for(const [kind,lists] of Object.entries(value)){
   if(!['text','background'].includes(kind)||!lists||typeof lists!=='object'||Array.isArray(lists))throw Error('Invalid palette type');
   for(const [name,colors] of Object.entries(lists)){
    const max=name==='recent'?5:name==='custom'?12:0;
    if(!max||!Array.isArray(colors)||colors.length>max||new Set(colors).size!==colors.length||colors.some(hex=>!/^#[0-9A-F]{6}$/.test(hex)))throw Error('Invalid article palette colors');
   }
  }
 }
 function validate(p){if(!p||!Array.isArray(p.presets)||p.presets.length>30||!Array.isArray(p.recent)||p.recent.length>8||p.recent.some(c=>!/^#[0-9A-F]{6}$/i.test(c)))throw Error('Invalid visual preferences / 无效视觉偏好');if(p.customColors!==undefined&&(!Array.isArray(p.customColors)||p.customColors.length>12||new Set(p.customColors).size!==p.customColors.length||p.customColors.some(c=>!/^#[0-9A-F]{6}$/.test(c))))throw Error('Invalid custom palette');validateArticleColors(p.articleColors);const names=new Set();for(const x of p.presets){if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.length>80||names.has(x.name)||!rolesAllowed.includes(x.role))throw Error('Invalid block preset / 无效区块预设');names.add(x.name);WESStyle.validate({global:{},blocks:{0:x.style},leading:0},'x');if(Object.hasOwn(x.style,'rules'))throw Error('Preset cannot include dividers');}return p}
 let prefs=empty(),prefBlocked=false;try{const raw=WESScope.storage.getItem(key);if(raw)prefs=validate(JSON.parse(raw));}catch{prefBlocked=true;status('无法读取视觉偏好；保留原记录。','Visual preferences could not be read; original record preserved.')}
 const listFor=(kind,key)=>prefs.articleColors?.[kind]?.[key]||[];
 window.WESRecentArticleColors=kind=>[...listFor(kind,'recent')];
 function saveColors(kind,key,colors){
  const articleColors={...prefs.articleColors,[kind]:{...prefs.articleColors?.[kind],[key]:colors}};
  savePrefs({...prefs,articleColors});
 }
 function savePrefs(next){validate(next);if(prefBlocked)throw Error('Visual preferences unavailable / 视觉偏好不可用');WESScope.storage.setItem(key,JSON.stringify(next));prefs=next;}
 window.WESVisualPreferences={KEY:key,validate,read:()=>{if(prefBlocked)throw Error('Visual preferences unavailable / 视觉偏好不可用');return clone(prefs)}};
 window.WESRememberColor=(c,kind='text')=>{
  const hex=palette.parseColor(c);
  if(!hex||!['text','background'].includes(kind))return;
  const recent=listFor(kind,'recent');
  if(recent[0]===hex)return;
  try{saveColors(kind,'recent',[hex,...recent.filter(x=>x!==hex)].slice(0,5))}catch{status('最近颜色未保存。','Recent color not saved.');}
 };
 // One color trigger per field; popover only opens on demand. Native picker + HEX remain available.
 let colorOpen=null;
 function closeColors(focus=false){if(!colorOpen)return;const {pop,button}=colorOpen;colorOpen=null;pop.remove();button.setAttribute('aria-expanded','false');if(focus&&button.isConnected)button.focus()}
 const colorText=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||en);
 function colorInput(native,value,kind,choose,move){
  const panel=document.createElement('div');panel.className='custom-colors wes-color-value';
  const input=document.createElement('input');input.type='text';input.maxLength=28;
  input.placeholder='#336699 / 51, 102, 153';input.value=value;
  input.setAttribute('aria-label',colorText('HEX 或 RGB 色值','HEX or RGB color','Couleur HEX ou RGB'));
  const fieldLabel=document.createElement('span');fieldLabel.className='wes-color-field-label';
  fieldLabel.dataset.wesLiteral='';fieldLabel.textContent='HEX / RGB';
  native.setAttribute('aria-label',colorText('打开系统取色器','Open system color picker','Ouvrir le sélecteur système'));
  const hint=document.createElement('small');hint.setAttribute('role','status');
  const actions=document.createElement('div');actions.className='row';
  function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;actions.append(b);return b;}
  const selectedColor=()=>palette.parseColor(input.value);
  const apply=button(colorText('应用','Apply','Appliquer'),()=>{const hex=selectedColor();if(hex)choose(hex);});apply.className='primary';
  const copyHex=button(colorText('复制 HEX','Copy HEX','Copier le HEX'),()=>{const hex=selectedColor();if(hex)copy(null,hex);});
  const pin=button('',()=>{
   const hex=selectedColor();if(!hex)return;
   const pins=listFor(kind,'custom');
   const next=pins.includes(hex)?pins.filter(color=>color!==hex):[hex,...pins];
   if(next.length>12){hint.textContent=colorText('色板最多 12 色','Palette limit: 12 colors','Palette : 12 couleurs maximum');return;}
   try{saveColors(kind,'custom',next);move();refresh();}catch(e){hint.textContent=e.message;}
  });
  function refresh(){
   const hex=selectedColor(),pinned=!!hex&&listFor(kind,'custom').includes(hex);
   input.setAttribute('aria-invalid',String(!hex));
   apply.disabled=copyHex.disabled=pin.disabled=!hex;
   pin.textContent=pinned?colorText('从色板移除','Remove from palette','Retirer de la palette'):colorText('加入色板','Save to palette','Ajouter à la palette');
   hint.textContent=hex?`${hex} · RGB ${palette.rgb(hex)}`:colorText('输入六位 HEX 或 0–255 的 RGB 值','Enter six-digit HEX or RGB values from 0 to 255','Saisissez un HEX à six chiffres ou des valeurs RGB de 0 à 255');
   if(hex)native.value=hex;
  }
  input.oninput=refresh;
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply.click();}};
  native.oninput=native.onchange=()=>{input.value=native.value.toUpperCase();refresh();};
  panel.append(fieldLabel,input,native,hint,actions);refresh();return {panel,input};
 }
 window.WESArticlePalette=(host,{kind,native,value,choose,onLayout=()=>{}})=>{
  const make=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;el.dataset.wesLiteral='';return el;};
  const recent=make('div','wes-palette-recent'),recentTitle=make('small',''),recentRow=make('div','wes-palette-row');
  recentTitle.textContent=palette.label('recent',WESLocale.language);recent.append(recentTitle,recentRow);
  const defaults=make('div','wes-palette-defaults'),defaultTitle=make('small',''),defaultRow=make('div','wes-palette-row');
  defaultTitle.textContent=kind==='text'?colorText('常用文字色','Text colors','Couleurs du texte'):colorText('常用背景色','Background colors','Couleurs de fond');
  defaults.append(defaultTitle,defaultRow);
  const custom=make('details','wes-palette-custom');
  const summary=make('summary','');summary.textContent=colorText('自定义色板 · HEX／RGB','Custom palette · HEX / RGB','Palette personnalisée · HEX / RGB');
  const customRow=make('div','wes-palette-row');
  const renderCustom=()=>swatches(customRow,listFor(kind,'custom'));
  const {panel,input}=colorInput(native,value,kind,apply,renderCustom);
  custom.append(summary,customRow,panel);
  if(prefs.customColors?.length){
   const legacy=make('select','wes-palette-legacy');
   const label=colorText('旧色板：选色后可加入当前色板','Previous palette: choose a color to add','Ancienne palette : choisissez une couleur');
   legacy.setAttribute('aria-label',label);
   legacy.append(new Option(label,''),...prefs.customColors.map(hex=>new Option(hex,hex)));
   legacy.onchange=()=>{if(!legacy.value)return;input.value=legacy.value;input.dispatchEvent(new Event('input'));legacy.value='';};
   custom.append(legacy);
  }
  let selectedColor=palette.parseColor(value);
  function apply(hex){
   const accepted=choose(hex);
   if(accepted!==false){
    selectedColor=hex;WESRememberColor(hex,kind);renderRecent();
    for(const button of host.querySelectorAll('.wes-palette-swatch'))button.setAttribute('aria-pressed',String(button.title===hex));
   }
  }
  function swatches(row,values){
   row.replaceChildren(...values.map(hex=>{
    const b=make('button','wes-palette-swatch');b.type='button';b.style.backgroundColor=hex;b.title=hex;
    b.setAttribute('aria-label',hex);b.setAttribute('aria-pressed',String(hex===selectedColor));b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=()=>apply(hex);return b;
   }));
  }
  function renderRecent(){
   swatches(recentRow,listFor(kind,'recent'));
   if(!recentRow.childElementCount){const hint=make('span','hint');hint.textContent=colorText('暂无','None yet','Aucune');recentRow.append(hint);}
  }
  swatches(defaultRow,palette.colorsFor(kind));renderRecent();renderCustom();
  custom.addEventListener('toggle',onLayout);
  host.append(recent,defaults,custom);
  return {renderRecent};
 };
 window.WESColorChooser=(host,native,value,change,label,kind)=>{const b=document.createElement('button');b.type='button';b.className='color-trigger';b.id=native.id+'-trigger';b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');host.querySelector('label').htmlFor=b.id;const chip=document.createElement('span');chip.className='color-chip';chip.style.backgroundColor=value;const code=document.createElement('span');code.className='color-code';code.textContent=String(value).toUpperCase();const arrow=document.createElement('span');arrow.className='chevron';arrow.textContent='▾';b.append(chip,code,arrow);host.append(b);
 b.onclick=()=>{if(colorOpen?.button===b){closeColors(true);return;}closeColors();const pop=document.createElement('div');pop.className='wes-color-popover';pop.setAttribute('role','dialog');pop.setAttribute('aria-label',label);const title=document.createElement('strong');title.textContent=label;pop.append(title);
 const choose=c=>{closeColors();change(c);value=c;chip.style.backgroundColor=c;code.textContent=c.toUpperCase();document.getElementById(b.id)?.focus()};
 WESArticlePalette(pop,{kind,native,value,choose,onLayout:position});
 if(['整块背景','整篇背景','色块背景','引言背景'].includes(label)){const n=document.createElement('small');n.className='contrast-note';n.textContent='推荐浅蓝背景；深色需检查文字对比度。';pop.append(n);const g={...WESStyle.defaults(template,WES.presets[template]),...styleConfig?.global},block=styleConfig?.blocks[selected]||{},ink=label==='整块背景'?(block.ink||(roles[selected]==='heading'?g.accent:g.ink)):g.ink;if(/^#[0-9a-f]{6}$/i.test(value)&&V.contrast(value,ink)<4.5){const warn=document.createElement('small');warn.className='contrast-note';warn.style.color='#A4262C';warn.textContent='当前文字与背景对比度低于 4.5:1。';pop.append(warn)}}
 function position(){const r=b.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;pop.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';const y=r.bottom+5+h<=innerHeight-8?r.bottom+5:r.top-h-5>=8?r.top-h-5:Math.max(8,Math.min(r.bottom+5,innerHeight-h-8));pop.style.top=y+'px'}(b.closest('dialog[open]')||document.body).append(pop);colorOpen={pop,button:b};b.setAttribute('aria-expanded','true');position();pop.querySelector('button')?.focus()};};
 document.addEventListener('pointerdown',e=>{if(colorOpen&&!colorOpen.pop.contains(e.target)&&!colorOpen.button.contains(e.target))closeColors()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&colorOpen){e.preventDefault();e.stopPropagation();closeColors(true)}});document.addEventListener('close',e=>{if(colorOpen&&e.target.contains(colorOpen.button))closeColors()},true);document.addEventListener('cancel',e=>{if(colorOpen&&e.target.contains(colorOpen.button)){e.preventDefault();closeColors(true)}},true);window.addEventListener('resize',()=>closeColors());document.addEventListener('scroll',e=>{if(colorOpen&&!colorOpen.pop.contains(e.target))closeColors()},true);const oldStyleRefresh=WESStyleRefresh;window.WESStyleRefresh=function(){closeColors();oldStyleRefresh()};
 // Refresh after installing palette. Custom HEX and native color picker remain available.
 WESStyleRefresh();
 const defaultPresets=[{zh:'标准正文',en:'Standard body',role:'body',style:{size:15,align:'left',ink:'#333333',padding:0,bold:false,box:false}},{zh:'章节标题',en:'Section heading',role:'heading',style:{size:18,align:'left',ink:'#7DA4DE',padding:0,bold:true,box:false}},{zh:'引言 · 浅蓝背景',en:'Quote · light blue',role:'quote',style:{size:15,align:'left',ink:'#333333',bg:'#E8F0FA',padding:16,box:true,bold:false}},{zh:'说话者署名 · 12px 右对齐',en:'Speaker · 12px right',role:'body',style:{size:12,align:'right',ink:'#333333',padding:0,box:false,bold:false}},{zh:'重点强调',en:'Highlight',role:'body',style:{size:15,align:'left',ink:'#333333',bg:'#E8F0FA',padding:12,box:true,bold:true}}];
 let copied=null,drag=null,focused=null,paint=null;
 // Only the active, same-draft internal image drag may enter editable text.
 window.WESVisualDraggingImage=()=>!!drag&&drag.item.kind==='image'&&drag.draft===active()?.id&&drag.body===$('body').value;
 let menuReturn=null;const menu=document.createElement('div');menu.id='visualContext';menu.className='visual-context';menu.hidden=true;menu.setAttribute('role','menu');document.body.append(menu);
 const tool=document.createElement('div');tool.className='visual-actions';const hint=document.createElement('small');hint.textContent='拖拽区块排序 · 右键应用格式';tool.append(hint);const action=(id,zh,fn)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=zh;b.onclick=fn;tool.append(b);return b};
 const up=action('visualUp','上移',()=>step(-1)),down=action('visualDown','下移',()=>step(1));for(const [b,zh,d] of [[up,'上移','M12 19V5m-6 6 6-6 6 6'],[down,'下移','M12 5v14m-6-6 6 6 6-6']]){b.title=zh;b.setAttribute('aria-label',zh);b.className='visual-move';b.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';}const quick=action('visualMenu','快捷格式',()=>{const node=nodeFor(target());if(node){const r=node.getBoundingClientRect();openMenu(target(),r.right,r.top)}});const painter=action('visualPaint','格式刷',()=>{if(paint){cancelPaint();return}if(preview.classList.contains('direct-mode'))return;if(target().kind!=='text'||selected<0||!pendingGuard())return;paint={format:styleOf(selected),draft:active()?.id};decorate();status('格式刷已就绪：点击目标段落；Esc 取消。','Format painter ready: click a target paragraph; Esc cancels.');});painter.className='paint-btn';painter.title='格式刷：选中源段落，再点击目标段落';painter.setAttribute('aria-label',painter.title);painter.setAttribute('aria-pressed','false');const insert=action('visualInsert','插入图片',()=>openInsert());pane.prepend(tool);
 function cancelPaint(){if(!paint)return;paint=null;decorate();status('已取消格式刷。','Format painter cancelled.');}
 function paintTarget(e){if(!paint)return;const x=nodeItem(e.target);if(!x||x.kind!=='text')return;e.preventDefault();e.stopImmediatePropagation();const p=paint;paint=null;if(p.draft!==active()?.id){decorate();return}if(!pendingGuard()){decorate();return}applyPreset(x.id,p.format);decorate();status('已刷入格式 · 原文及局部加粗保留','Format painted · Text and inline emphasis preserved');}
 preview.addEventListener('click',paintTarget,true);preview.addEventListener('keydown',e=>{if(paint&&['Enter',' '].includes(e.key))paintTarget(e)},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelPaint()});

 const M=WESMediaPicker;
 const mediaText=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 function pickerNode(tag,id,cls){const n=document.createElement(tag);if(id)n.id=id;if(cls)n.className=cls;n.dataset.wesLiteral='';if(tag==='button')n.type='button';return n;}
 const picker=pickerNode('dialog','visualInsertDialog'),h=pickerNode('h2','visualInsertTitle');
 const targetLabel=pickerNode('p','visualInsertTarget','media-picker-target');
 const importRow=pickerNode('div','visualInsertImportRow','media-picker-import');
 const importButton=pickerNode('button','visualInsertImport'),limits=pickerNode('p','visualInsertLimits','hint');
 const file=pickerNode('input','visualInsertFiles');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.hidden=true;
 const error=pickerNode('p','visualInsertError','media-picker-error');error.setAttribute('role','alert');
 const choices=pickerNode('div','','visual-image-choices');choices.setAttribute('role','group');
 const close=pickerNode('button','visualInsertCancel'),confirmInsert=pickerNode('button','visualInsertConfirm','primary');
 const info=pickerNode('p','visualInsertStatus','media-picker-info');info.setAttribute('role','status');
 const advisory=pickerNode('p','visualInsertAdvisory','wes-tiny-advisory');advisory.setAttribute('role','status');advisory.hidden=true;
 importRow.append(importButton,limits);
 picker.append(h,targetLabel,importRow,error,choices,advisory,close,confirmInsert,info,file);
 picker.setAttribute('aria-labelledby',h.id);picker.setAttribute('aria-describedby',targetLabel.id);
 document.body.append(picker);
 let request=null;
 const valid=()=>request&&(request.target.original?
  V.replacementValid(request.target,active()?.id,snapshot(),WESVisualAssets.read()):
  V.mediaLine(request.target,active()?.id,snapshot())!==null);
 const replaceMode=()=>!!request?.target.original;
 const eligible=a=>!!a&&(!replaceMode()||a.id!==request.target.original.id&&!a.anchor);
 function pickerState(){
  if(!request)return;
  const stale=!valid(),busy=request.busy,chosen=WESPreviewAssets().find(a=>a.id===request.chosen);
  for(const button of choices.querySelectorAll('button[data-asset-id]')){
   button.setAttribute('aria-pressed',String(button.dataset.assetId===request.chosen));
   const candidate=WESPreviewAssets().find(a=>a.id===button.dataset.assetId);
   button.disabled=busy||stale||!eligible(candidate);
  }
  importButton.disabled=busy||stale;close.disabled=busy;
  if($('visualInsertClose'))$('visualInsertClose').disabled=busy;
  confirmInsert.disabled=busy||stale||!eligible(chosen);
  const placed=chosen&&V.anchorValid(chosen.anchor,$('body').value);
  confirmInsert.textContent=replaceMode()?mediaText('替换图片','Replace image','Remplacer l’image'):placed?mediaText('移动到此处','Move here','Déplacer ici'):mediaText('插入图片','Insert image','Insérer l’image');
  if(request.imported&&!busy&&M.storageWarning())error.textContent=M.storageWarning();
  M.riskLabel(advisory,chosen&&!busy&&!stale?[chosen]:[]);
  info.textContent=busy?M.busy():stale?M.stale():request.imported?M.retained():chosen?mediaText('已选：','Selected: ','Sélection : ')+chosen.name:mediaText('选择一张图片后确认。','Select an image, then confirm.','Choisissez une image, puis confirmez.');
 }
 function drawImageChoices(){
  if(!request)return;
  const assets=WESPreviewAssets().filter(a=>!replaceMode()||a.id!==request.target.original.id);
  choices.replaceChildren();
  if(!assets.length){
   const empty=pickerNode('p','','media-picker-empty');empty.textContent=mediaText('还没有图片。请选择本地文件。','No images yet. Choose a local file.','Aucune image. Choisissez un fichier local.');choices.append(empty);
  }
  for(const a of assets){
   const b=pickerNode('button');b.dataset.assetId=a.id;
   const im=document.createElement('img');im.src=a.data;im.alt='';
   const label=pickerNode('span');label.textContent=a.name;b.append(im,label);
   b.onclick=()=>{if(!request||request.busy||!valid()||!eligible(WESPreviewAssets().find(item=>item.id===a.id)))return;request.chosen=a.id;pickerState()};
   choices.append(b);
  }
  pickerState();
 }
 function openInsert(){
  if(picker.open)return;
  if(!WESVisualAssets.available()||selected<0){status('请先选择非空段落，等待素材库就绪。','Select a paragraph and wait for the image library.');return}
  if(!pendingGuard())return;
  const target=V.mediaTarget(active()?.id,snapshot(),selected);
  if(!target)return;
  openImagePicker(target);
 }
 function openReplace(id){
  if(picker.open||!WESVisualAssets.available()||imageHistoryBusy||!pendingGuard())return;
  const target=V.replacementTarget(active()?.id,snapshot(),WESVisualAssets.read(),id);
  if(!target){status('图片位置已变化，请重新选择。','Image position has changed; choose again.');return;}
  openImagePicker(target);
 }
 function openImagePicker(target){
  request={target,chosen:null,busy:false,imported:false};
  const source=target.original&&WESPreviewAssets().find(a=>a.id===target.original.id);
  picker.dataset.mode=source?'replace':'insert';
  picker.dataset.returnImage=source?.id||'';
  h.textContent=source?mediaText('替换图片','Replace image','Remplacer l’image'):mediaText('插入图片','Insert image','Insérer une image');
  targetLabel.textContent=source?mediaText('替换：','Replace: ','Remplacer : ')+source.name+' · '+mediaText('原位置不变，原图保留在素材库。','Keep its position; the original stays in the library.','La position est conservée ; l’original reste dans la médiathèque.'):M.targetLabel(target);
  importButton.textContent=mediaText('从本地导入…','Import local image…','Importer une image locale…');
  limits.textContent=M.limits();
  close.textContent=mediaText('取消','Cancel','Annuler');error.textContent='';
  choices.setAttribute('aria-label',mediaText('当前草稿图片','Draft images','Images du brouillon'));
  drawImageChoices();picker.showModal();
  (choices.querySelector('button:not(:disabled)')||importButton).focus({preventScroll:true});
 }
 close.onclick=()=>{if(!request?.busy)picker.close()};
 picker.addEventListener('cancel',e=>{if(request?.busy)e.preventDefault()});
 picker.addEventListener('close',()=>{
  if(picker.open)return;
  request=null;
  if(picker.dataset.mode==='replace') (nodeFor({kind:'image',id:picker.dataset.returnImage})||$('visualInsert')).focus({preventScroll:true});
 });
 importButton.onclick=()=>file.click();
 file.onchange=async()=>{
  const r=request,files=Array.from(file.files);file.value='';
  if(!r||r.busy||!files.length)return;
  if(!valid()){error.textContent=M.stale();pickerState();return;}
  if(files.length!==1){error.textContent=mediaText('请选择一张图片。','Choose one image.','Choisissez une image.');return;}
  r.busy=true;error.textContent='';pickerState();
  try{
   const added=await WESImportGalleryAssets(files,r.target.draft);
   if(request!==r||!picker.open)return;
   r.imported=!!added.length||r.imported;
   if(!valid()){error.textContent=M.stale();return;}
   if(added.length)r.chosen=added[0];
   drawImageChoices();
  }catch(e){if(request===r&&picker.open)M.showImportError(error,e)}
  finally{r.busy=false;if(request===r&&picker.open){pickerState();(confirmInsert.disabled?importButton:confirmInsert).focus({preventScroll:true})}}
 };
 confirmInsert.onclick=()=>{
  if(!request||request.busy||!pendingGuard())return;
  const line=V.mediaLine(request.target,active()?.id,snapshot());
  if(!valid()||line===null||line<0||!WESVisualAssets.available()){error.textContent=M.stale();pickerState();return}
  const assets=WESPreviewAssets(),a=assets.find(a=>a.id===request.chosen);
  if(!a){error.textContent=mediaText('所选图片已不存在，请重新选择。','The selected image is no longer available. Choose again.','L’image sélectionnée est indisponible. Choisissez de nouveau.');drawImageChoices();return;}
  if(replaceMode()){
   if(!eligible(a)){error.textContent=mediaText('此图已有正文位置，请另选或导入新图。','This image already has a placement. Choose another or import a new one.','Cette image a déjà une position. Choisissez-en une autre ou importez une nouvelle image.');pickerState();return;}
   try{
    if(!window.WESReplacePreviewImage(request.target,a.id)){error.textContent=M.stale();pickerState();return;}
    focused={kind:'image',id:a.id};picker.dataset.returnImage=a.id;decorate();
    picker.close();$('status').textContent=mediaText('图片已原位替换 · 可撤销，原图保留。','Image replaced in place · Undo available; original retained.','Image remplacée sur place · Annulation possible ; original conservé.');
   }catch(e){error.textContent=e.message}
   return;
  }
  const b=$('body').value,seq=V.sequence(b,assets),from={kind:'image',id:a.id},to={kind:'text',id:line};
  if(!seq.some(x=>eq(x,from)))seq.push(from);
  const next=V.move(seq,from,to,true);
  // A no-op existing placement is a successful selection; do not generate undo.
  if(V.anchorValid(a.anchor,b)&&JSON.stringify(next)===JSON.stringify(seq)){picker.close();if($('jointPreview').getAttribute('aria-pressed')!=='true')$('jointPreview').click();return;}
  if(commit(next,from,seq,true)){
   picker.close();if($('jointPreview').getAttribute('aria-pressed')!=='true')$('jointPreview').click();
  }else error.textContent=$('status').textContent;
 };
 const eq=(a,b)=>!!a&&!!b&&a.kind===b.kind&&a.id===b.id;
 function items(){const b=$('body').value;return V.sequence(b,$('jointPreview').getAttribute('aria-pressed')==='true'?WESPreviewAssets():[])}
 function nodeItem(node){const n=node?.closest?.('[data-visual-line],[data-wes-preview-image]');if(!n||!preview.contains(n)||n.hasAttribute('data-wes-gallery'))return null;return n.hasAttribute('data-wes-preview-image')?{kind:'image',id:n.dataset.wesPreviewImage}:{kind:'text',id:+n.dataset.visualLine}}
 function nodeFor(item){if(!item)return null;return [...preview.querySelectorAll('[data-visual-line],[data-wes-preview-image]')].find(n=>eq(nodeItem(n),item))}
 function target(){return focused?.kind==='image'&&nodeFor(focused)?focused:{kind:'text',id:selected}}
 function refreshButtons(){const seq=items(),item=target(),i=seq.findIndex(x=>eq(x,item)),deny=!!locked&&item.kind==='text';const a=item.kind==='image'?WESPreviewAssets().find(x=>x.id===item.id):null;hint.textContent=paint?tr('点击目标段落 · Esc 取消','Click target · Esc cancels'):a?tr('当前图片：','Selected image: ')+a.name:(preview.classList.contains('direct-mode')?tr('拖动图片调整位置 · 文字可直接编辑','Drag images to reposition · Edit text directly'):tr('拖拽区块排序 · 右键应用格式','Drag to reorder · Right-click for styles'));painter.setAttribute('aria-pressed',String(!!paint));painter.disabled=preview.classList.contains('direct-mode')||!paint&&(item.kind!=='text'||i<0);pane.classList.toggle('paint-mode',!!paint);hint.dataset.wesLiteral='';up.disabled=deny||i<=0;down.disabled=deny||i<0||i>=seq.length-1;quick.disabled=i<0;insert.disabled=selected<0||!WESVisualAssets.available()}
 function decorate(){const b=$('body').value,ls=V.slots(b),nodes=[...(current.advanced?preview.querySelectorAll('[data-wes-line]'):preview.children)].filter(n=>!n.hasAttribute('data-wes-preview-image')&&!n.hasAttribute('data-wes-metrics'));nodes.forEach((n,i)=>{n.dataset.visualLine=ls[i];n.draggable=!locked&&!paint&&!preview.classList.contains('direct-mode');n.classList.toggle('visual-draggable',n.draggable)});for(const im of preview.querySelectorAll('[data-wes-preview-image]:not([data-wes-gallery])')){im.draggable=true;im.tabIndex=0;im.classList.add('visual-draggable');im.classList.toggle('visual-image-selected',eq(focused,nodeItem(im)))}refreshButtons()}
 // The Phase11 mutation observer refreshes images, so decorate only after its refresh.
 const oldRefresh=WESRefreshImages;window.WESRefreshImages=function(){oldRefresh();decorate()};
 const oldUpdate=update;update=function(){menu.hidden=true;if(paint&&paint.draft!==active()?.id)paint=null;const r=oldUpdate();decorate();window.WESRefreshPlacement?.();return r};const oldSelect=select;select=function(i){focused=null;return oldSelect(i)};
 function placement(anchor){return `草稿：${active()?.name||$('title').value||'未命名'}（${active()?.id||''}）\n在第 ${anchor.line+1} 行${anchor.side==='before'?'前':'后'}插入：${anchor.text.slice(0,160)}${anchor.text.length>160?'…':''}`}
 function commit(seq,from,original=items(),force=false,preserveAnchors=false){try{if(!pendingGuard())return false;if(!force&&JSON.stringify(seq)===JSON.stringify(original))return false;if(!WESVisualAssets.available())throw Error('Image library busy / 素材库正忙');const old=snapshot(),body=old.body;const textOrder=seq.filter(x=>x.kind==='text').map(x=>x.id),orig=V.slots(body),textMoved=textOrder.some((x,i)=>x!==orig[i]);if(locked&&textMoved){status('原文已锁定：不能移动文字区块。','Source locked: text blocks cannot be reordered.');return false}const result=V.reorder(body,textOrder,roles,marks,styleConfig);const beforeAll=WESVisualAssets.read();const planned=V.plan(seq,result.body,result.map);const patchBefore=[],patchAfter=[];
 // Hidden joint preview: remap valid anchors with their own paragraph, rather than detaching them.
 if(textMoved&&(preserveAnchors||$('jointPreview').getAttribute('aria-pressed')!=='true')){for(const a of beforeAll){if(V.anchorValid(a.anchor,body)&&result.map.has(a.anchor.line))planned.set(a.id,V.position(result.body,result.map.get(a.anchor.line),a.anchor.side||'after',a.anchor.order??0))}}
 for(const a of beforeAll){const next=planned.get(a.id);if(!next)continue;const record={id:a.id,anchor:next,placement:placement(next)};if(JSON.stringify(a)!==JSON.stringify(record)){patchBefore.push(a);patchAfter.push(record)}}
 // All changes validated before committing. History carries only small placement metadata, not image bytes.
 if(patchAfter.length)WESVisualAssets.apply(patchAfter);if(textMoved){const moved=[...stableIds];for(const [src,dst] of result.map)moved[dst]=stableIds[src];stableIds=moved;const rich={};for(const [src,dst] of result.map)if(inlineMarks[src])rich[dst]=inlineMarks[src];inlineMarks=rich;}$('body').value=result.body;roles=result.roles;marks=result.marks;styleConfig=result.style;selected=from.kind==='text'?result.map.get(from.id):result.map.get(selected)??orig[0];focused=from.kind==='image'?from:null;window.WESAnchorSync?.();
 if(textMoved||patchAfter.length){if(from.kind==='image')window.WESSelectPreviewAsset?.(from.id);window.WESRefreshPlacement?.();if(patchAfter.length)old.visualUndo={before:patchBefore,after:patchAfter};history.push(old);if(history.length>100)history.shift();future=[];last=snapshot();update();buttons();queueDraftSave();WESQAReset?.();status('区块位置已更新 · 可撤销','Block position updated · Undo available');return true}return false;
 }catch(e){$('status').textContent=e.message;return false}}
 // Outline reorders text slots, keeping each valid image anchor on its original paragraph.
 window.WESOutlineMove=(fromId,toId,after)=>{if(locked||paint||preview.classList.contains('direct-mode')||window.WESMulti?.active()||window.WESE1b?.isComposing())return false;const a=stableIds.indexOf(fromId),b=stableIds.indexOf(toId),seq=V.sequence($('body').value);if(!V.slots($('body').value).includes(a)||!V.slots($('body').value).includes(b))return false;const from={kind:'text',id:a};return commit(V.move(seq,from,{kind:'text',id:b},after),from,seq,false,true);};
 window.WESVisualHistory=patch=>{const now=WESVisualAssets.read();for(const r of patch.after){const a=now.find(x=>x.id===r.id);if(!a||JSON.stringify(a)!==JSON.stringify(r))throw Error('Image placement changed elsewhere; undo stopped / 素材位置已另行修改，已停止撤销');}WESVisualAssets.apply(patch.before);};
 function step(dir,item=target()){const seq=items(),i=seq.findIndex(x=>eq(x,item)),j=i+dir;if(i<0||j<0||j>=seq.length)return;commit(V.move(seq,item,seq[j],dir>0),item)}
 preview.addEventListener('click',e=>{const x=nodeItem(e.target);focused=x?.kind==='image'?x:null;if(focused)window.WESSelectPreviewAsset?.(focused.id);decorate()});
 preview.addEventListener('focusin',e=>{const x=nodeItem(e.target);if(x?.kind==='image'){focused=x;decorate()}});
 preview.addEventListener('dragstart',e=>{const x=nodeItem(e.target);if(!x||x.kind==='text'&&(locked||window.WESMulti?.active()||preview.classList.contains('direct-mode'))){e.preventDefault();return}drag={item:x,draft:active()?.id,body:$('body').value};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','WES visual module');nodeFor(x)?.classList.add('visual-dragging')});
 const clearDrop=()=>preview.querySelectorAll('.visual-drop-before,.visual-drop-after,.visual-dragging').forEach(n=>n.classList.remove('visual-drop-before','visual-drop-after','visual-dragging'));
 preview.addEventListener('dragover',e=>{const x=nodeItem(e.target);if(!drag)return;if(!x||eq(x,drag.item)){clearDrop();nodeFor(drag.item)?.classList.add('visual-dragging');return;}e.preventDefault();e.dataTransfer.dropEffect='move';clearDrop();nodeFor(drag.item)?.classList.add('visual-dragging');const n=nodeFor(x);if(n)n.classList.add(e.clientY>n.getBoundingClientRect().top+n.getBoundingClientRect().height/2?'visual-drop-after':'visual-drop-before')});
 preview.addEventListener('dragleave',e=>{if(drag&&!preview.contains(e.relatedTarget)){clearDrop();nodeFor(drag.item)?.classList.add('visual-dragging')}});
 preview.addEventListener('drop',e=>{if(!drag)return;e.preventDefault();const x=nodeItem(e.target),d=drag;drag=null;const n=nodeFor(x);clearDrop();if(!x||!n||d.draft!==active()?.id||d.body!==$('body').value)return;const seq=items();commit(V.move(seq,d.item,x,e.clientY>n.getBoundingClientRect().top+n.getBoundingClientRect().height/2),d.item)});preview.addEventListener('dragend',()=>{drag=null;clearDrop()});
 function applyPreset(i,p){if(!p||!pendingGuard()||!rolesAllowed.includes(p.role))return;const previous=styleConfig?clone(styleConfig):{global:{},blocks:{},leading:0};const targets=window.WESMulti?.active()&&WESMulti.has(i)?WESMulti.targets():[i];for(const j of targets){const rules=previous.blocks[j]?.rules;previous.blocks[j]={...clone(p.style),...(rules!==undefined?{rules}:{})};roles[j]=p.role;}styleConfig=WESStyle.validate(previous,$('body').value);selected=i;focused=null;update();checkpoint();status('已应用区块格式 · 原文及局部加粗保留','Block format applied · Text and inline emphasis preserved');}
 function styleOf(i){const g={...WESStyle.defaults(template,WES.presets[template]),...styleConfig?.global},role=roles[i]||'body',b=WESStyle.blockStyle(g,role,styleConfig?.blocks[i]);const st={font:g.font,size:role==='heading'?g.heading:role==='quote'?g.quoteSize:g.size,ink:role==='heading'?g.accent:g.ink,align:g.align,bold:false,box:false,padding:role==='quote'?g.padding:0,...clone(b)};if(role==='quote'&&!st.bg&&g.quoteMode==='panel'){st.bg=g.quote;st.box=true}if(st.box&&!st.bg)st.bg=g.block;delete st.rules;return {role,style:st}}
 const icons={text:'M4 5h16M4 10h16M4 15h11M4 20h8',copy:'M9 9h11v11H9zM15 9V4H4v11h5',paste:'M8 5H5v16h14V5h-3M9 3h6v4H9z',save:'M5 3h12l3 3v15H4V3h1m3 0v6h8V3M8 21v-7h8v7',reset:'M4 10a8 8 0 1 1 2 7M4 4v6h6',up:'M12 20V4m-6 6 6-6 6 6',down:'M12 4v16m-6-6 6 6 6-6',color:'M4 5h16v15H4zM4 13h16',select:'M4 4h16v16H4zM8 12l3 3 5-6',image:'M3 4h18v16H3zM3 17l5-5 4 4 4-5 5 6M8 8h.1',trash:'M5 7h14M9 7V4h6v3M7 7l1 14h8l1-14'};
 function menuButton(zh,en,fn,disabled=false,literal=false,icon='text'){const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');const label=document.createElement('span');label.textContent=literal?zh:tr(zh,en);if(window.WESIcons?.names.includes(icon))b.append(WESIcons.create(icon,16));else b.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[icon]+'"/></svg>';b.append(label);b.dataset.wesLiteral='';if(icon==='trash')b.classList.add('visual-danger');b.disabled=disabled;b.onclick=()=>{menu.hidden=true;try{fn()}catch(e){$('status').textContent=e.message}};menu.append(b)}
 function menuGroup(zh,en){const el=document.createElement('div');el.className='context-group';el.dataset.wesLiteral='';el.textContent=tr(zh,en);menu.append(el);}
 function openMenu(item,x,y){if(!item)return;menuReturn=nodeFor(item)||document.activeElement;menu.replaceChildren();const multi=item.kind==='text'&&window.WESMulti?.active()&&WESMulti.has(item.id),targets=multi?WESMulti.targets():[item.id];const heading=document.createElement('strong');heading.textContent=multi?tr('已选 '+targets.length+' 个段落',targets.length+' selected paragraphs'):tr(item.kind==='text'?'段落操作':'图片操作',item.kind==='text'?'Paragraph actions':'Image actions');heading.dataset.wesLiteral='';menu.append(heading);if(item.kind==='text'){
 menuButton('编辑排版属性','Edit paragraph styles',()=>{if($('workspace').classList.contains('right-collapsed'))$('toggleRight').click();$('tabBlock').click();$('paragraphLayoutHeading')?.scrollIntoView({block:'nearest'});},false,false,'color');
 if(!multi){
  const words={zh:'插入组件…',en:'Insert component…',fr:'Insérer un composant…'};
  const label=words[WESLocale.language]||words.en;
  menuButton(label,label,()=>window.WESComponentLibrary?.open(),!!locked,true,'select');
  if(locked)menu.lastElementChild.title=({zh:'原文锁定，解锁后可插入组件',en:'Source locked; unlock to insert a component',fr:'Texte verrouillé ; déverrouillez pour insérer un composant'})[WESLocale.language];
 }

 if(multi&&targets.length===2&&window.WESNativeMetricsUI){const eligibility=window.WESNativeMetricsUI.pairAvailability(),eligible=eligibility.allowed;const zh='原位转换为双列指标',en='Convert to dual metrics in place',fr='Convertir en indicateurs sur place';menuButton(WESLocale.language==='fr'?fr:zh,en,()=>window.WESNativeMetricsUI.openReplace(),!eligible,WESLocale.language==='fr','select');if(!eligible){const b=menu.lastElementChild,h=document.createElement('div');b.title=eligibility.reason;h.id='wmPairContextReason';h.className='wm-pair-hint';h.dataset.wesLiteral='';h.textContent=eligibility.reason;b.setAttribute('aria-describedby',h.id);menu.append(h);}}
 menuGroup('快速排版','Quick styles');for(const p of defaultPresets)menuButton(p.zh,p.en,()=>applyPreset(item.id,p));for(const p of prefs.presets)menuButton(p.name,p.name,()=>applyPreset(item.id,p),false,true);
 menuGroup('样式管理','Style actions');menuButton('复制样式','Copy style',()=>{copied=styleOf(item.id);status('已复制样式，不包含文字。','Style copied, no text included.');},!!multi,false,'copy');menuButton('粘贴样式','Paste style',()=>applyPreset(item.id,copied),!copied,false,'paste');menuButton('保存当前为预设','Save as block preset',()=>{const n=prompt(tr('预设名称（最多80字符）','Preset name (max 80 characters)'),'');if(!n?.trim())return;const name=n.trim().slice(0,80);if(prefs.presets.some(p=>p.name===name))throw Error('Preset name already exists / 预设名已存在');savePrefs({...prefs,presets:[...prefs.presets,{name,...styleOf(item.id)}]});status('已保存区块预设。','Block preset saved.');},!!multi,false,'save');if(prefs.presets.length)menuButton('删除自定义预设','Delete custom preset',()=>{const names=prefs.presets.map(p=>p.name);const n=prompt(tr('输入要删除的预设名称：','Enter the preset name to delete:')+'\n'+names.join('\n'),'');if(n&&names.includes(n)&&confirm(tr('删除此预设？已排版文章不受影响。','Delete this preset? Existing articles remain unchanged.')))savePrefs({...prefs,presets:prefs.presets.filter(p=>p.name!==n)})},!!multi,false,'trash');menuButton('清除区块局部样式','Reset block formatting',()=>{if(!pendingGuard())return;for(const j of targets){const rules=styleConfig?.blocks[j]?.rules;if(styleConfig){if(rules!==undefined)styleConfig.blocks[j]={rules};else delete styleConfig.blocks[j]}delete roles[j];}selected=item.id;update();checkpoint()},false,false,'reset');if(multi)menuButton('取消多选','Clear selection',()=>WESMulti.clear(),false,false,'select');}
 if(item.kind==='image'){
  menuButton('在视觉工作台编辑图片','Edit image in Visual Studio',()=>window.WESOpenPreviewImageEditor?.(item.id),!WESVisualAssets.available(),false,'image');
  const replaceLabel=mediaText('替换图片…','Replace image…','Remplacer l’image…');
  menuButton(replaceLabel,replaceLabel,()=>openReplace(item.id),!WESVisualAssets.available(),true,'swapImage');
  menu.lastElementChild.id='visualReplaceImage';
  const fr=WESLocale.language==='fr';
  menuButton(fr?'Retirer de l’article':'从正文移除此图片','Remove image from article',()=>{
   const message=fr?'Retirer cette image de l’article ? Elle reste dans la médiathèque.':tr('从正文移除此图片？原图会保留在素材库。','Remove this image from the article? The original stays in the image library.');
   if(confirm(message)&&window.WESUnplacePreviewImage?.(item.id)){
    focused=null;
    decorate();
    $('jointPreview').focus({preventScroll:true});
    $('status').textContent=fr?'Image retirée. Vous pouvez annuler.':tr('图片已移出正文，可撤销。','Image removed from the article. Undo is available.');
   }else nodeFor(item)?.focus({preventScroll:true});
  },!WESVisualAssets.available(),fr,'trash');
 }
 if(!multi){if(item.kind==='text')menuGroup('区块位置','Block position');const seq=items(),i=seq.findIndex(t=>eq(t,item));menuButton('上移','Move up',()=>step(-1,item),i<=0||locked&&item.kind==='text',false,'up');menuButton('下移','Move down',()=>step(1,item),i<0||i>=seq.length-1||locked&&item.kind==='text',false,'down');}if(item.kind==='text'&&$('workspace').classList.contains('simple-workspace')){
  const labels=[tr(defaultPresets[3].zh,defaultPresets[3].en),...prefs.presets.map(p=>p.name),tr('保存当前为预设','Save as block preset'),tr('删除自定义预设','Delete custom preset'),tr('清除区块局部样式','Reset block formatting')];
  const advanced=[...menu.querySelectorAll('button')].filter(b=>labels.includes(b.textContent));
  if(advanced.length){
   const b=document.createElement('button'),group=document.createElement('div');
   const name=({zh:'更多样式操作',en:'More style actions',fr:'Autres actions de style'})[WESLocale.language]||'More style actions';
   b.type='button';b.dataset.wesLiteral='';b.setAttribute('role','menuitem');b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','wesContextStyleExtra');b.append(WESIcons.create('chevronRight',16),document.createTextNode(name));
   group.id='wesContextStyleExtra';group.className='wes-context-extra';group.hidden=true;group.setAttribute('role','group');group.setAttribute('aria-label',name);
   advanced[0].before(b,group);group.append(...advanced);
   b.onclick=()=>{group.hidden=!group.hidden;b.setAttribute('aria-expanded',String(!group.hidden));placeContext()};
  }
 }
 function placeContext(){menu.style.left=Math.max(6,Math.min(x,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(6,Math.min(y,innerHeight-menu.offsetHeight-8))+'px';}
 menu.hidden=false;placeContext();menu.querySelector('button:not(:disabled)')?.focus()}
 preview.addEventListener('contextmenu',e=>{const item=nodeItem(e.target);if(!item)return;e.preventDefault();focused=item.kind==='image'?item:null;if(item.kind==='text'&&!pendingGuard())return;if(item.kind==='text'&&window.WESMulti?.active()&&WESMulti.has(item.id)){decorate();}else if(item.kind==='text'&&selected!==item.id)select(item.id);else {if(item.kind==='image'&&window.WESMulti?.active())WESMulti.clear();decorate();}openMenu(item,e.clientX,e.clientY)});$('blocks').addEventListener('contextmenu',e=>{const b=e.target.closest('button.block');if(!b)return;const i=V.slots($('body').value)[[...$('blocks').querySelectorAll('button.block')].indexOf(b)];if(i===undefined)return;e.preventDefault();if(!pendingGuard()||preview.classList.contains('direct-mode'))return;focused=null;if(!(window.WESMulti?.active()&&WESMulti.has(i))){if(window.WESMulti?.active())WESMulti.clear();if(selected!==i)select(i);}openMenu({kind:'text',id:i},e.clientX,e.clientY);});document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==quick)menu.hidden=true});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){menu.hidden=true;menuReturn?.focus({preventScroll:true});}if(e.altKey&&!window.WESMulti?.active()&&['ArrowUp','ArrowDown'].includes(e.key)&&preview.contains(document.activeElement)){e.preventDefault();step(e.key==='ArrowUp'?-1:1,nodeItem(document.activeElement)||target())}if(!menu.hidden&&['ArrowDown','ArrowUp'].includes(e.key)&&menu.contains(document.activeElement)){e.preventDefault();const a=[...menu.querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length);const i=a.indexOf(document.activeElement);a[(i+(e.key==='ArrowDown'?1:-1)+a.length)%a.length]?.focus()}});
 $('uiLanguage').addEventListener('change',()=>{menu.hidden=true;closeColors();decorate()});$('jointPreview').addEventListener('click',decorate);decorate();
})();
