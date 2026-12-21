/* design system: application-only state; no document mutation. */
(()=>{
 'use strict';
 const el=id=>document.getElementById(id),tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh),key='wes.ui.appearance.v1';
 const themes=[
  {id:'system',icon:'sunMoon',name:['自动 · 季节/系统','Auto · Seasonal/system','Auto · Saison/système']},
  {id:'light',icon:'sun',name:['浅色','Light','Clair']},
  {id:'dark',icon:'moon',name:['深色','Dark','Sombre'],dark:true},
  {id:'mist',icon:'palette',name:['雾蓝','Mist Blue','Bleu brume']},
  {id:'sand',icon:'palette',name:['暖砂','Warm Sand','Sable chaud']},
  {id:'deep-sea',icon:'palette',name:['深海','Deep Sea','Bleu profond'],dark:true},
  {id:'forest',icon:'palette',name:['森林','Forest','Forêt'],extra:true},
  {id:'forest-night',icon:'palette',name:['夜林','Forest Dark','Forêt sombre'],extra:true,dark:true},
  {id:'clay',icon:'palette',name:['陶土','Clay','Argile'],extra:true},
  {id:'clay-night',icon:'palette',name:['夜陶','Clay Dark','Argile sombre'],extra:true,dark:true},
  {id:'noel',icon:'palette',name:['圣诞','Christmas','Noël'],extra:true},
  {id:'noel-night',icon:'palette',name:['圣诞夜','Christmas Dark','Noël sombre'],extra:true,dark:true},
  {id:'lunar',icon:'palette',name:['春节','Lunar New Year','Nouvel An lunaire'],extra:true},
  {id:'lunar-night',icon:'palette',name:['春节夜','Lunar Dark','Nouvel An sombre'],extra:true,dark:true},
 ];
 const themeById=new Map(themes.map(theme=>[theme.id,theme]));
 const baseTheme=WESAppearancePreferences.base;
 const media=matchMedia('(prefers-color-scheme: dark)'),seasonal=WESSeasonalAppearance,seasonKey='wes.ui.seasonal-appearance.v1';
 let preference='system',override=null,active=seasonal.season(),clockTimer;
 try{
  const v=WESScope.storage.getItem(key);
  if(themeById.has(v)){
   if(seasonal.family(v)){if(seasonal.available(v,active))override={palette:v,season:active};}
   else preference=v;
  }
  const saved=JSON.parse(WESScope.storage.getItem(seasonKey)||'null');
  if(seasonal.activeOverride(saved,active))override=saved;
 }catch{}
 const refresh=[];const localized=(node,fn)=>{node.dataset.wesLiteral='';refresh.push(()=>{const text=fn();if(node.textContent!==text)node.textContent=text});return node};
 const make=(tag,cls,id)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(id)n.id=id;return n};
 const paths={person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 20v-1a7 5 0 0 1 14 0v1',panelLeft:'M3 4h18v16H3zM9 4v16',panelRight:'M3 4h18v16H3zM15 4v16',phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm3 17h4',palette:'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.4-3.4 1.1 1.1 0 0 1 .8-1.9H18a3 3 0 0 0 3-3C21 7 17 3 12 3zM7 11h.01M10 7h.01M15 7h.01M18 11h.01',settings:'M9.5 3.5l.7-1h3.6l.7 1 .5 2.1 1.8 1 2.1-.6 1.2 1.2.9 2.5-1.6 1.5v2l1.6 1.5-.9 2.5-1.2 1.2-2.1-.6-1.8 1-.5 2.1-.7 1h-3.6l-.7-1-.5-2.1-1.8-1-2.1.6-1.2-1.2-.9-2.5 1.6-1.5v-2L3 9.7l.9-2.5L5.1 6l2.1.6 1.8-1zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',archive:'M4 4h16v4H4zM5 8v12h14V8M10 12h4',restore:'M4 4h16v4H4zM5 8v12h14V8M12 17v-6m-3 3 3-3 3 3',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',package:'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10M8 5l8 4',sun:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',moon:'M20 15a8.5 8.5 0 0 1-11-11 9 9 0 1 0 11 11z',monitor:'M3 4h18v13H3zM12 17v4m-4 0h8',language:'M3 5h12M9 3v2M5 5c1 5 5 8 10 10M13 5c-1 5-5 8-10 10M14 21l4-10 4 10m-6-3h4',sliders:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-5 0v6',help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5m0-8h.01',close:'M6 6l12 12M18 6 6 18',new:'M5 3h10l4 4v14H5zM15 3v5h4M9 14h6m-3-3v6',folder:'M3 5h7l2 3h9v12H3z',save:'M4 3h13l3 3v15H4zM7 3v6h9V3M7 21v-8h10v8',import:'M5 4h14v16H5zM9 4v3h6V4M8 12h8m-4-3 3 3-3 3',undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6',redo:'M15 5l6 6-6 6m6-6H10a6 6 0 0 0-6 6',history:'M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4-2v6l4 2',list:'M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1',layout:'M3 4h18v16H3zM3 10h18M10 10v10',image:'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8h.01',left:'M3 4h18v16H3zM9 4v16m-3-6 2-2-2-2',right:'M3 4h18v16H3zM15 4v16m3-10-2 2 2 2',copy:'M8 8h12v13H8zM16 8V3H3v13h5',reset:'M4 9a8 8 0 1 1 0 6M4 4v5h5',rule:'M4 17h16M12 3v10M7 8h10',removeRule:'M4 17h16M7 8h10',check:'M5 3h14v18H5zM8 11l3 3 5-6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 7-2.6M12 14v3',more:'M5 12h.1M12 12h.1M19 12h.1',paintRoller:'M4 4h13v6H4zM17 7h3v6l-9 2v3M9 18h4v4H9z',checkmark:'M5 12l4 4L19 6',alert:'M12 3l10 18H2zM12 9v5m0 3h.01',chevronDown:'M6 9l6 6 6-6',chevronLeft:'M15 5l-7 7 7 7',chevronRight:'M9 5l7 7-7 7',up:'M12 20V4m-6 6 6-6 6 6',down:'M12 4v16m-6-6 6 6 6-6',crop:'M8 3v13h13M3 8h13v13',resize:'M8 3H3v5M16 21h5v-5M3 3l7 7M21 21l-7-7',stitch:'M4 3h16v7H4zM4 14h16v7H4z',segment:'M4 3h16v18H4zM4 12h16M8 10v4M16 10v4',batch:'M4 4h12v12H4zM8 16v4h12V8h-4',rotateLeft:'M3 11a9 9 0 1 1 3 7M3 4v7h7',rotateRight:'M21 11a9 9 0 1 0-3 7M21 4v7h-7',flipX:'M12 3v18M9 5L3 12l6 7zM15 5l6 7-6 7z',flipY:'M3 12h18M5 9l7-6 7 6zM5 15l7 6 7-6z',compare:'M3 4h18v16H3zM12 4v16',paste:'M8 5H5v16h14V5h-3M9 3h6v4H9z',trash:'M5 7h14M9 7V4h6v3M7 7l1 14h8l1-14',text:'M4 5h16M4 10h16M4 15h11M4 20h8',color:'M4 17 12 3l8 14M7 12h10M3 21h18',background:'M4 13l9-9 7 7-9 9H4zM11 6l7 7M3 22h18',select:'M4 4h16v16H4zM8 12l3 3 5-6',alignTop:'M4 4h16M7 7v13h10V7z',alignMiddle:'M3 12h18M7 6h10v12H7z',alignBottom:'M4 20h16M7 4v13h10V4z',bold:'M7 4h7a4 4 0 0 1 0 8H7zm0 8h8a4 4 0 0 1 0 8H7z',italic:'M12 4h8M4 20h8M15 4 9 20',underline:'M6 4v8a6 6 0 0 0 12 0V4M5 21h14',strike:'M5 12h14M16 5c-2-2-8-2-9 2-1 3 2 4 5 5m-5 5c2 4 10 4 11 0',clearFormatting:'M4 5h14M11 5v13M7 18h8m2-6 5 7m0-7-5 7'};
 Object.assign(paths,{
  styleAssistant:'M2.5 8V5h11v3M8 5v15M5 20h6M18 3l1.1 3.9L23 8l-3.9 1.1L18 13l-1.1-3.9L13 8l3.9-1.1L18 3ZM17 16v5m-2.5-2.5h5',
  /* SunMoon, Lucide. Relative segment expressed in absolute coordinates for the single path.
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

  */
  sunMoon:'M12 2v2M14.837 16.385a6 6 0 1 1-7.223-7.222c.624-.147.97.66.715 1.248a4 4 0 0 0 5.26 5.259c.589-.255 1.396.09 1.248.715M16 12a4 4 0 0 0-4-4M19 5l-1.256 1.256M20 12h2',
  pin:'M8 3h8l-1 7 4 4v1H5v-1l4-4zM12 15v7',
  previewEye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  selectAll:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m4-3 3 3 7-7',
  swapImage:'M4 8h16l-4-4m4 12H4l4 4',
  home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',
  mail:'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM2 6l10 7L22 6',
  coffee:'M3 9h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM17 10h2a3 3 0 0 1 0 6h-2M6 3v2m4-2v2m4-2v2',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  outward:'M6 18 18 6M6 6h12v12',
  versionFile:'M13 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v2M12 3v5h5m5 9a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-5-2v2l1.5 1',
  galleryStack:'M4 10h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm2-4h13a1 1 0 0 1 1 1v10M10 3h12v10M2 18l4-4 3 3 2-2 6 6M12 13h.01',
  imagePlus:'M13 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M3 16l5-5 5 5 2-2 5 5m-8-10h.01M19 2v6m-3-3h6',
  artboard:'M3 7V4h3m12 0h3v3m0 10v3h-3M6 20H3v-3m4-8h10v6H7z',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm4 12-6.3-6.3',
  restoreCycle:'M3 12a9 9 0 1 1 3 6.7M3 12V6m0 6h6'
 });
 function icon(name,size=18){const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,fill:'none',stroke:'currentColor','stroke-width':'2','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false','data-wes-icon':name}))s.setAttribute(k,v);p.setAttribute('d',paths[name]);s.append(p);return s;}
 window.WESIcons=Object.freeze({names:Object.freeze(Object.keys(paths)),create:icon});
 const known={visualInsertClose:'close',newDraft:'new',importDraft:'folder',saveDraft:'save',exportLibrary:'archive',gptImport:'import',undo:'undo',redo:'redo',navDrafts:'folder',navOutline:'list',navTemplates:'layout',navAssets:'image',toggleLeft:'panelLeft',toggleRight:'panelRight',ct:'copy',cd:'copy',styleBlockReset:'reset',addRule:'rule',removeRule:'removeRule',copySelected:'copy',qaClose:'close',gptErrorClose:'close',galleryClose:'close',wesDeliveryClose:'close',imageHubClose:'close',imageQuickClose:'close',quickHelpTrigger:'help',visualInsert:'image',workspaceTools:'archive',workspaceBackup:'download',workspaceRestore:'restore',workspaceClose:'close',batchDraftClose:'close',exportPost:'package',visualPaint:'paintRoller',navQA:'check',copy:'copy',imageDownloadAll:'package',openCanvasStudio:'image',visualUp:'up',visualDown:'down',articleOperationHistory:'history',composeOperationHistory:'history',adjustOperationHistory:'history',adjustRotateLeft:'rotateLeft',adjustRotateRight:'rotateRight',adjustFlipX:'flipX',adjustFlipY:'flipY',adjustUndo:'undo',adjustRedo:'redo',adjustBefore:'compare',adjustReset:'reset',adjustDownload:'download',vcTextTop:'alignTop',vcTextMiddle:'alignMiddle',vcTextBottom:'alignBottom',floatClose:'close',floatReset:'clearFormatting','float-bold':'bold','float-italic':'italic','float-underline':'underline','float-strike':'strike','float-color':'color','float-background':'background','imageMode-compose':'layout','imageMode-crop':'crop','imageMode-resize':'resize','imageMode-adjust':'sliders','imageMode-stitch':'stitch','imageMode-segment':'segment','imageMode-batch':'batch'};
 Object.assign(known,{articleOperationHistory:'list',openCanvasStudio:'artboard',visualInsert:'imagePlus',galleryAdd:'galleryStack'});
 const disclosureSummaries=[
  '.paragraph-actions','.workspace-backup-details','.gallery-disclosure','#wesCustomStyleLibrary','#placementNotes',
  '#qaPreDetails','#qaAdvanced','#qaImageHandoff','#imageDeliveryOrder','#wesPostContents','#wesDeliveryFallback','#wesMoreCopyOptions','#imageLegacyTools','#wesArticleFileOptions'
 ].map(selector=>selector+'>summary').join(',');
 function decorate(n){
  if(n.closest('.wm-insert-action,.wm-assistant-action'))return;
  if(n.matches(disclosureSummaries)){
   n.classList.add('wes-shared-disclosure');
   if(!n.querySelector(':scope > svg[data-wes-icon="chevronRight"]'))n.prepend(icon('chevronRight',16));
  }
  if(n.closest('#preview,#phone,canvas,[contenteditable=true]'))return;const name=known[n.id]||(n.matches('#moreMenu > summary')?'more':n.matches('button[id$="-reset"]')&&n.querySelector('svg')?'reset':null);if(name){const old=n.querySelector(':scope > svg');if(old?.dataset.wesIcon===name)return;const s=icon(name,old?Number(old.getAttribute('width'))||18:16);if(old)old.replaceWith(s);else n.prepend(s);n.classList.add('wes-icon-action');return}if(n.matches('svg')&&n.closest('button,summary,[role=button],.media-empty-icon,.gallery-empty,.qa-confirm-symbol,.version-label')){n.setAttribute('aria-hidden','true');n.setAttribute('focusable','false');const vb=n.getAttribute('viewBox')?.split(/\s+/).map(Number),weight=vb?.length===4&&vb[2]>0?2*vb[2]/24:2;for(const q of [n,...n.querySelectorAll('[stroke="currentColor"]')])if(q.getAttribute('stroke')==='currentColor'){q.setAttribute('stroke-width',String(weight));q.setAttribute('stroke-linecap','round');q.setAttribute('stroke-linejoin','round');}const owner=n.closest('button,summary');if(owner&&!owner.textContent.trim()&&!owner.getAttribute('aria-label')&&owner.title)owner.setAttribute('aria-label',owner.title);}}
 const editorialContent='#preview,#phone,#mobilePreviewArticle,[contenteditable=true]';
 function scan(root){if(root.nodeType!==1||root.closest(editorialContent))return;decorate(root);root.querySelectorAll('button,summary,svg').forEach(decorate)}
 function btn(id,name,label,action){const b=make('button','wes-icon-action',id);b.type='button';b.append(icon(name),localized(make('span'),label));b.onclick=action;return b}
 let paletteFrame=0;
 function apply(){
  const {dataset}=document.documentElement;
  const effective=seasonal.resolve(preference,override,active,media.matches);
  const scheme=effective==='system'?(media.matches?'dark':'light'):baseTheme(effective);
  if(dataset.wesTheme!==scheme||dataset.wesPalette!==effective){
   // A theme swap is atomic: do not tween a light foreground against a new dark surface.
   dataset.wesPaletteChanging='true';
   cancelAnimationFrame(paletteFrame);
   dataset.wesTheme=scheme;
   dataset.wesPalette=effective;
   paletteFrame=requestAnimationFrame(()=>{paletteFrame=requestAnimationFrame(()=>{delete dataset.wesPaletteChanging;paletteFrame=0})});
  }
  const selected=seasonal.activeOverride(override,active)?override.palette:preference;
  for(const b of themeButtons){
   const hidden=!seasonal.available(b.dataset.theme,active),pressed=String(b.dataset.theme===selected);
   if(hidden&&document.activeElement===b)el('wesTheme-system')?.focus();
   if(b.hidden!==hidden)b.hidden=hidden;
   if(b.disabled!==hidden)b.disabled=hidden;
   if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
  }
  if(seasonStatus){const value=active.startsWith('noel:')?tr('圣诞季 · 12月18–27日','Christmas · 18–27 Dec','Noël · 18–27 déc.'):active.startsWith('lunar:')?tr('春节季','Lunar New Year season','Période du Nouvel An lunaire'):'';if(seasonStatus.textContent!==value)seasonStatus.textContent=value;seasonStatus.hidden=!value;}
 }
 function tick(){
  const now=new Date();active=seasonal.season(now);
  if(override&&!seasonal.activeOverride(override,active))override=null;
  apply();
  const clock=el('wesLocalClock'),value=seasonal.clock(now);
  if(clock&&clock.textContent!==value){clock.textContent=value;clock.dateTime=value;clock.setAttribute('aria-label',tr('本地时间','Local time','Heure locale')+' '+value);}
  clearTimeout(clockTimer);
  if(!document.hidden)clockTimer=setTimeout(tick,seasonal.nextMinute(now));
 }
 function set(v){
  active=seasonal.season();
  if(!themeById.has(v)||!seasonal.available(v,active))return false;
  if(seasonal.family(v))override={palette:v,season:active};else{preference=v;override=null;}
  let persisted=true;
  try{
   // Seasonal overrides are temporary workspace preferences; backups retain the base palette.
   WESScope.storage.setItem(key,preference);
   WESScope.storage.setItem(seasonKey,JSON.stringify(override));
  }catch{persisted=false}
  tick();if(status)status.textContent=persisted?'':tr('无法保存主题偏好，本次会话仍可使用。','Theme preference could not be saved; it remains active for this session.','Préférence non enregistrée ; active pour cette session.');return persisted;
 }
 const themeButtons=[];let status,seasonStatus;
 window.WESAppearance=Object.freeze({get:()=>preference,set,baseTheme,valid:value=>themeById.has(value)});
 media.addEventListener?.('change',tick);
 for(const event of ['pageshow','focus'])window.addEventListener(event,tick);
 document.addEventListener('visibilitychange',tick);
 const brand=document.querySelector('.brandrow'),settings=make('dialog','wes-settings','wesSettings');settings.dataset.wesLiteral='';settings.setAttribute('aria-labelledby','wesSettingsTitle');document.body.append(settings);
 const title=localized(make('h2','','wesSettingsTitle'),()=>tr('设置','Settings','Paramètres'));const head=make('div','wes-settings-head');
 const close=make('button','wes-icon-action','wesSettingsClose');
 close.type='button';close.append(icon('close'));close.onclick=()=>settings.close();
 refresh.push(()=>{const label=tr('关闭设置','Close settings','Fermer les paramètres');close.setAttribute('aria-label',label);close.title=label;});
 const build=make('small','wes-build-label');
 build.textContent=document.title.split(' · ').at(-1).replace(/^.*preview\.(\d+).*$/,'Preview $1');
 head.append(title,build,close);settings.append(head);
 const body=make('div','wes-settings-body'),nav=make('nav','wes-settings-nav'),content=make('div','wes-settings-content');body.append(nav,content);settings.append(body);const panels={};const links={};
 // Two scopes: persistent interface preferences versus workspace services.
 const prefNav=make('div','wes-settings-nav-group'),serviceNav=make('div','wes-settings-nav-group');
 for(const [group,words] of [[prefNav,['工作区偏好','Preferences','Préférences']],[serviceNav,['数据与帮助','Data & help','Données et aide']]]){
  const label=localized(make('span','wes-settings-nav-label'),()=>tr(...words));group.setAttribute('role','group');refresh.push(()=>group.setAttribute('aria-label',tr(...words)));group.append(label);nav.append(group);
 }
 let articleExit=false;

 // Navigation is private to this tab and workspace. Never write into a draft or its backup.
 const navKey='wes.gate08.settings.nav.v1:'+location.pathname+':'+(WESScope.id||'');
 const positions=new Map();
 let lastSection='appearance',lastHealth=false,lastLibrary=false;
 try{
  const state=JSON.parse(sessionStorage.getItem(navKey));
  if(typeof state?.section==='string')lastSection=state.section;
  lastHealth=state?.health===true;lastLibrary=state?.library===true;
 }catch{}
 function remember(){
  if(!settings.open)return;
  lastHealth=storageHealth.open;lastLibrary=advanced.open;
  try{sessionStorage.setItem(navKey,JSON.stringify({section:lastSection,health:lastHealth,library:lastLibrary}))}catch{}
 }
 function selectSection(k){
  if(!Object.hasOwn(panels,k))k='appearance';
  if(settings.open&&lastSection!==k)positions.set(lastSection,content.scrollTop);
  for(const [id,p] of Object.entries(panels)){
   p.hidden=id!==k;links[id].setAttribute('aria-pressed',String(id===k));
  }
  lastSection=k;
  if(settings.open){
   if(k==='data')readStorageHealth();
   content.scrollTop=positions.get(k)||0;
   remember();
  }
 }
 function section(k,name,label){const p=make('section','wes-settings-section',k==='author'?'wesAuthorSection':'wesSettingsSection-'+k);const b=btn('wesSetting-'+k,name,label,()=>selectSection(k));b.setAttribute('aria-controls',p.id);(['appearance','general','editor'].includes(k)?prefNav:serviceNav).append(b);links[k]=b;panels[k]=p;p.append(localized(make('h3'),label));content.append(p);return p;}
 refresh.push(()=>nav.setAttribute('aria-label',tr('设置分类','Settings categories','Catégories des paramètres')));
 const appearance=section('appearance','sun',()=>tr('外观','Appearance','Apparence'));
 const themePanel=make('section','wes-settings-card');
 const themeTitle=localized(make('h4','','wesThemeTitle'),()=>tr('工作区主题','Workspace theme','Thème de l’espace'));
 const themeHint=localized(make('p','hint'),()=>tr('自动随本地节日及系统明暗切换；手动配色优先。节日配色仅在节日期间可选，不改变文章。','Auto follows local holidays and system appearance. Manual palettes take priority; seasonal palettes are available only in season. Your article is unchanged.','Auto suit les fêtes locales et l’apparence système. Les palettes manuelles sont prioritaires ; celles des fêtes sont saisonnières. L’article reste inchangé.'));
 seasonStatus=make('p','hint','wesSeasonStatus');seasonStatus.dataset.wesLiteral='';
 const themeGroup=make('div','wes-theme-options wes-palette-grid');themeGroup.setAttribute('role','group');themeGroup.setAttribute('aria-labelledby',themeTitle.id);
 const extraPalettes=make('details','wes-settings-advanced wes-extra-palettes','wesExtraPalettes');
 const extraSummary=make('summary','wes-shared-disclosure','wesExtraPaletteLabel');
 extraSummary.append(icon('chevronRight',16),localized(make('span'),()=>tr('更多配色 · 森林、陶土、节日','More palettes · Forest, clay, seasonal','Autres palettes · Forêt, argile, fêtes')));
 const extraGroup=make('div','wes-theme-options wes-palette-grid');
 extraGroup.setAttribute('role','group');extraGroup.setAttribute('aria-labelledby',extraSummary.id);
 extraPalettes.append(extraSummary,extraGroup);
 extraPalettes.open=!!themeById.get(override?.palette||preference)?.extra;
 
 for(const theme of themes){
  const b=btn('wesTheme-'+theme.id,theme.icon,()=>tr(...theme.name),()=>set(theme.id));b.dataset.theme=theme.id;
  const swatch=make('span','wes-theme-swatch');swatch.dataset.palette=theme.id;swatch.setAttribute('aria-hidden','true');
  if(theme.id==='system')swatch.append(b.firstElementChild);
  else{
   b.firstElementChild.remove();
   for(const role of ['canvas','selected','accentText'])swatch.append(make('i','wes-dot-'+role));
  }
  b.prepend(swatch);
  const tick=icon('checkmark',14);tick.classList.add('wes-theme-tick');b.append(tick);
  themeButtons.push(b);(theme.extra?extraGroup:themeGroup).append(b);
 }
 status=make('p','hint');status.setAttribute('role','status');themePanel.append(themeTitle,themeHint,seasonStatus,themeGroup,status);appearance.append(themePanel);
 const motionGroup=make('fieldset','wes-settings-card wes-motion-options','wesMotionOptions');
 const motionLegend=localized(make('legend'),()=>tr('界面动效','Interface motion','Animations de l’interface'));
 const motionHint=localized(make('p','hint','wesMotionHint'),()=>tr(
  '默认克制；灵动增加鼠标跟随光效和操作反馈。系统减少动效始终优先。',
  'Quiet is the default. Lively adds pointer lighting and action feedback. System reduced motion always takes priority.',
  'Mode calme par défaut. Le mode dynamique ajoute un éclairage au pointeur et des retours visuels. La réduction des animations du système est prioritaire.'
 ));
 const motionStatus=make('p','hint','wesMotionStatus');motionStatus.setAttribute('role','status');
 motionGroup.setAttribute('aria-describedby',motionHint.id);
 const choices=make('div','wes-motion-choices');motionGroup.append(motionLegend,motionHint,choices);
 for(const [value,text] of [
  ['system',['克制（默认）','Quiet (default)','Calme (par défaut)']],
  ['lively',['灵动','Lively','Dynamique']],
  ['reduce',['减少动画','Reduce motion','Réduire les animations']]
 ]){
  const label=make('label','wes-motion-choice');
  const input=make('input','','wesMotion-'+value);input.type='radio';input.name='wes-motion';
  input.value=value;input.checked=WESMotion.get()===value;
  input.onchange=()=>{
   if(!input.checked)return;
   const saved=WESMotion.set(value);
   motionStatus.textContent=saved?(WESMotion.get()==='lively'&&WESMotion.reduced()?tr('当前系统已启用减少动效。','System reduced motion is active.','La réduction des animations du système est active.'):''):tr(
    '动效设置已在本次会话生效，浏览器未能保存偏好。',
    'Motion setting is active for this session. The browser could not save it.',
    'Préférence active pour cette session. Le navigateur n’a pas pu l’enregistrer.'
   );
  };
  label.append(input,localized(make('span'),()=>tr(...text)));choices.append(label);
 }
 motionGroup.append(motionStatus);appearance.append(motionGroup,extraPalettes);
 WESMotion.onChange(()=>{
  for(const input of choices.querySelectorAll('input'))input.checked=input.value===WESMotion.get();
  motionStatus.textContent=WESMotion.get()==='lively'&&WESMotion.reduced()
    ?tr('当前系统已启用减少动效。','System reduced motion is active.','La réduction des animations du système est active.'):'';
 });
 refresh.push(()=>{
  if(WESMotion.get()==='lively'&&WESMotion.reduced())motionStatus.textContent=tr('当前系统已启用减少动效。','System reduced motion is active.','La réduction des animations du système est active.');
 });
 
 const general=section('general','language',()=>tr('常规','General','Général'));const locale=document.querySelector('.locale-picker');general.append(locale);const editor=section('editor','sliders',()=>tr('编辑工作区','Editor workspace','Espace d’édition'));editor.append(el('workspaceDensity'));const previewLabel=localized(make('label'),()=>tr('文章预览宽度（仅工作区显示）','Article preview width (workspace display only)','Largeur de l’aperçu (affichage uniquement)'));previewLabel.htmlFor='wesPreviewWidthSetting';const previewWidth=make('select','','wesPreviewWidthSetting');function syncWidths(){const source=el('width');previewWidth.replaceChildren(...[...source.options].map(o=>new Option(o.textContent,o.value)));previewWidth.value=source.value;}previewWidth.onchange=()=>{const source=el('width');source.value=previewWidth.value;source.dispatchEvent(new Event('change',{bubbles:true}));syncWidths();};el('width').addEventListener('change',()=>queueMicrotask(syncWidths));new MutationObserver(syncWidths).observe(el('width'),{childList:true,subtree:true,characterData:true});syncWidths();editor.append(previewLabel,previewWidth);
 const data=section('data','archive',()=>tr('工作区与数据','Workspace & data','Espace et données'));data.append(localized(make('p','hint'),()=>tr('备份整个工作区，恢复时创建独立副本。备份窗口可查看具体包含与排除的内容。','Back up the entire workspace and restore to a separate copy. See included and excluded items in the backup dialog.','Sauvegardez tout l’espace et restaurez une copie distincte. Consultez le détail des éléments inclus et exclus dans la fenêtre de sauvegarde.')));
 const backupLabel=()=>tr('工作区备份与恢复','Workspace backup & restore','Sauvegarde de l’espace');
 const recovery=()=>{settings.close();el('workspaceTools').click()};data.append(btn('wesBackupSetting','archive',backupLabel,recovery));
 const storageHealth=make('details','wes-settings-advanced','wesStorageHealth');
 function addDisclosure(box,words){
  const summary=make('summary','wes-shared-disclosure');
  summary.append(icon('chevronRight',16),localized(make('span'),()=>tr(...words)));
  box.append(summary);
  box.addEventListener('toggle',remember);
 }
 addDisclosure(storageHealth,['存储用量','Storage Health','État du stockage']);
 const meter=make('span','wes-storage-meter'),bar=make('span','wes-storage-bar'),legend=make('span','wes-storage-legend');
 meter.dataset.wesLiteral='';
 bar.setAttribute('aria-hidden','true');
 meter.append(bar,legend);
 storageHealth.querySelector('summary').append(meter);
 const storageRows=make('dl');
 const storageFields=new Map();
 for(const [field,labels] of [
  ['usage',['已用空间（估算）','Estimated usage','Espace utilisé estimé']],
  ['quota',['浏览器配额（估算）','Estimated browser quota','Quota estimé du navigateur']],
  ['remaining',['可用空间（估算）','Estimated remaining space','Espace disponible estimé']],
 ]){
  const row=make('div');
  const value=make('dd','','wesStorage-'+field);
  value.dataset.wesLiteral='';
  storageFields.set(field,value);
  row.append(localized(make('dt'),()=>tr(...labels)),value);
  storageRows.append(row);
 }
 const storageStatus=make('p','hint','wesStorageEstimateStatus');
 storageStatus.setAttribute('role','status');
 storageStatus.dataset.wesLiteral='';
 const storageLimits=localized(make('p','hint'),()=>tr(
  `Layvello 图片库上限为 ${WESAssets.MAX_ITEMS} 张、原始文件合计 ${WESAssets.MAX_BYTES/1048576} MiB，单张 ${WESAssets.MAX_FILE/1048576} MiB。`,
  `Layvello image limits: ${WESAssets.MAX_ITEMS} images, ${WESAssets.MAX_BYTES/1048576} MiB of originals in total, ${WESAssets.MAX_FILE/1048576} MiB per image.`,
  `Limites Layvello : ${WESAssets.MAX_ITEMS} images, ${WESAssets.MAX_BYTES/1048576} Mio d’originaux au total, ${WESAssets.MAX_FILE/1048576} Mio par image.`
 ));
 storageHealth.append(storageRows,storageStatus,localized(make('p','hint'),()=>tr(
  '浏览器提供此页面的估算。磁盘可用空间未知，各类存储可能另有写入限制。',
  'The browser estimates storage for this page. Disk free space is unknown. Individual storage mechanisms may have separate write limits.',
  'Le navigateur estime le stockage de cette page. L’espace disque libre est inconnu. Certains types de stockage ont leurs propres limites d’écriture.'
 )),storageLimits);
 data.append(storageHealth);

 let storageEstimate=null,readingStorage=false;
 function formatStorageBytes(bytes){
  if(bytes===undefined)return tr('未知','Unknown','Inconnu');
  const unit=bytes>=1048576?[1048576,'MiB','Mio']:bytes>=1024?[1024,'KiB','Kio']:[1,'B','o'];
  return new Intl.NumberFormat(WESLocale.language,{maximumFractionDigits:2}).format(bytes/unit[0])+' '+tr(unit[1],unit[1],unit[2]);
 }
 // Use only browser-reported origin totals and optional breakdown, never infer article sizes.
 function renderMeter({usage,quota,remaining,details}){
  bar.replaceChildren();legend.replaceChildren();
  if(remaining===undefined||!quota){
   legend.textContent=readingStorage?tr('正在估算…','Estimating…','Estimation…'):
    quota===0&&usage!==undefined?tr('可用配额为零','No quota available','Aucun quota disponible'):
     tr('无法估算可用空间','Available space unknown','Espace disponible inconnu');
   return;
  }
  function segment(kind,label,bytes){
   const part=make('span'),item=make('span');
   part.dataset.kind=item.dataset.kind=kind;
   part.style.width=Math.min(100,100*bytes/quota)+'%';
   item.textContent=label+' '+formatStorageBytes(bytes);
   bar.append(part);legend.append(item);
  }
  const sources=[
   ['indexedDB',tr('数据库','Database','Base de données')],
   ['caches',tr('缓存','Cache','Cache')],
   ['fileSystem',tr('文件','Files','Fichiers')]
  ].filter(([key])=>Number.isFinite(details?.[key])&&details[key]>0);
  const known=sources.reduce((sum,[key])=>sum+details[key],0);
  if(known>0&&known<=usage){
   for(const [key,label] of sources)segment(key,label,details[key]);
   if(usage>known)segment('other',tr('其他','Other','Autres'),usage-known);
  }else segment('used',tr('已用','Used','Utilisé'),usage);
  segment('free',tr('可用（估算）','Free (est.)','Libre (est.)'),remaining);
  if(remaining<WESAssets.MAX_FILE){
   const warning=make('strong','wes-low-space');
   warning.textContent=tr('余量偏低','Low space','Espace faible');
   legend.append(warning);
  }
 }
 function renderStorageHealth(){
  renderMeter(storageEstimate||{});
  const {usage,quota,remaining}=storageEstimate||{};
  for(const [field,bytes] of Object.entries({usage,quota,remaining})){
   const value=storageFields.get(field),text=formatStorageBytes(bytes);
   if(value.textContent!==text)value.textContent=text;
  }
  let message='';
  storageStatus.dataset.severity=!readingStorage&&remaining!==undefined&&remaining<WESAssets.MAX_FILE?'warning':'';
  if(readingStorage)message=tr('正在读取估算…','Reading storage estimate…','Lecture de l’estimation…');
  else if(storageEstimate){
   if(remaining===undefined)message=tr('浏览器未提供完整的配额估算。','The browser did not provide a complete quota estimate.','Le navigateur n’a pas fourni d’estimation complète du quota.');
   else if(remaining<WESAssets.MAX_FILE)message=tr(
    '估算余量偏低。导入更多素材前，建议先导出工作区备份。',
    'Estimated space is low. Export a workspace backup before importing more assets.',
    'L’espace estimé est faible. Exportez une sauvegarde avant d’importer d’autres ressources.'
   );
  }
  if(storageStatus.textContent!==message)storageStatus.textContent=message;
 }
 async function readStorageHealth(){
  if(readingStorage)return;
  storageEstimate=null;
  readingStorage=true;
  renderStorageHealth();
  try{
   const estimate=await navigator.storage?.estimate?.();
   const validBytes=bytes=>Number.isFinite(bytes)&&bytes>=0?bytes:undefined;
   const usage=validBytes(estimate?.usage),quota=validBytes(estimate?.quota);
   const remaining=usage===undefined||quota===undefined?undefined:Math.max(0,quota-usage);
   storageEstimate={usage,quota,remaining,details:estimate?.usageDetails};
  }catch{
   storageEstimate={};
  }finally{
   readingStorage=false;
   renderStorageHealth();
  }
 }
 refresh.push(renderStorageHealth);
 const advanced=make('details','wes-settings-advanced');addDisclosure(advanced,['草稿 JSON（不含图片原文件）','Draft JSON (no original images)','JSON de brouillons (sans images originales)']);for(const id of ['exportLibrary','importDraft'])advanced.append(el(id));data.append(advanced);
 const help=section('help','help',()=>tr('帮助','Help','Aide'));const buildVersion=document.title.split(' · ').at(-1);help.append(localized(make('p'),()=>tr(`版本 ${buildVersion} · 离线内容工作台`,`Version ${buildVersion} · Offline editorial workspace`,`Version ${buildVersion} · Espace éditorial hors ligne`)));const website=make('a','wes-contact','layvelloOfficialSite');
 website.href='https://jcjclu.github.io/Layvello/';
 website.target='_blank';website.rel='noopener noreferrer';
 const caption=make('span');
 caption.append(localized(make('strong'),()=>tr('官网与最新版本','Website and latest version','Site officiel et dernière version')),localized(make('small'),()=>tr('jcjclu.github.io/Layvello/ · 新标签页','jcjclu.github.io/Layvello/ · New tab','jcjclu.github.io/Layvello/ · Nouvel onglet')));
 website.append(icon('home',19),caption,icon('outward',16));help.append(website);
 help.append(btn('wesHelpDemo','new',()=>tr('试用多媒体示例','Try the multimedia sample','Essayer l’exemple multimédia'),()=>{settings.close();window.WESOpenMediaSample(el('wesSettingsButton'))}));help.append(localized(make('p','hint'),()=>tr('快捷键：Ctrl/Cmd+S 保存；Ctrl/Cmd+Z 撤销；Ctrl/Cmd+Shift+Z 重做。','Shortcuts: Ctrl/Cmd+S save; Ctrl/Cmd+Z undo; Ctrl/Cmd+Shift+Z redo.','Raccourcis : Ctrl/Cmd+S enregistrer ; Ctrl/Cmd+Z annuler ; Ctrl/Cmd+Maj+Z rétablir.')));
 const author=section('author','person',()=>tr('关于作者','About the author','À propos de l’auteur'));
 const intro=make('div','wes-author-intro'),monogram=make('span','wes-monogram');
 monogram.setAttribute('aria-hidden','true');// FSA by Jc · Caveat Bold, Jc lettering converted to outlines from Memo.woff.
 const signature=document.createElementNS('http://www.w3.org/2000/svg','svg');
 signature.setAttribute('viewBox','-59.76470588235294 -697.125 762.1932773109244 917.1964285714286');
 const ink=document.createElementNS(signature.namespaceURI,'path');
 ink.setAttribute('d','M92 204Q69 217 42.0 216.0Q15 215 -9.5 204.0Q-34 193 -50 176Q-57 168 -55.5 146.5Q-54 125 -50 112Q-45 94 -37 94Q-26 94 -12 113Q16 138 43.5 127.0Q71 116 102 68Q108 53 121.0 25.0Q134 -3 148.5 -35.0Q163 -67 175.0 -94.5Q187 -122 191 -134Q191 -134 191.5 -137.5Q192 -141 196 -145Q197 -149 201.0 -161.0Q205 -173 209 -189Q213 -200 220.5 -222.0Q228 -244 236.5 -268.0Q245 -292 251 -308Q256 -329 263.5 -353.5Q271 -378 276 -391Q280 -399 288.0 -423.5Q296 -448 306 -477Q318 -516 327.5 -545.0Q337 -574 341.5 -591.5Q346 -609 344 -612Q344 -612 326.5 -609.0Q309 -606 288 -602Q271 -595 253.5 -593.0Q236 -591 239 -604Q239 -608 239.0 -611.5Q239 -615 239 -615Q236 -613 231.0 -619.0Q226 -625 222.0 -634.5Q218 -644 218 -649Q218 -657 241.5 -667.5Q265 -678 296 -682Q316 -685 344.5 -687.5Q373 -690 386 -692Q390 -695 404.0 -690.0Q418 -685 433.0 -678.0Q448 -671 453 -665Q459 -657 460.5 -648.0Q462 -639 458.0 -623.0Q454 -607 443.5 -577.5Q433 -548 414 -497Q392 -435 375.0 -384.5Q358 -334 344 -301Q341 -290 333.5 -269.0Q326 -248 319.0 -226.5Q312 -205 308 -191Q300 -172 293.0 -150.0Q286 -128 282 -115Q282 -107 278.0 -97.0Q274 -87 269 -82Q269 -82 262.0 -64.5Q255 -47 245 -23Q237 -3 227.5 21.5Q218 46 210 59Q205 71 198.0 81.5Q191 92 191 96Q191 96 190.5 99.0Q190 102 186 102Q186 102 183.0 104.5Q180 107 180 112Q178 118 167.0 131.0Q156 144 142.0 159.5Q128 175 114.0 187.0Q100 199 92 204ZM514 4Q485 9 456.5 -1.0Q428 -11 409.5 -33.5Q391 -56 391 -88Q388 -118 396.5 -159.5Q405 -201 422.5 -243.0Q440 -285 463 -314Q483 -338 503.0 -358.0Q523 -378 539 -385Q553 -391 573.5 -394.5Q594 -398 602 -398Q618 -394 637.5 -385.0Q657 -376 657 -364Q657 -364 659.5 -361.5Q662 -359 662 -359Q668 -359 675.5 -344.5Q683 -330 687.0 -311.5Q691 -293 685 -282Q681 -263 669.5 -245.0Q658 -227 650 -227Q646 -227 642.5 -226.5Q639 -226 639 -221Q639 -216 628.5 -216.0Q618 -216 607.0 -220.0Q596 -224 593 -232Q593 -237 595.0 -245.0Q597 -253 601 -272Q607 -300 602.0 -309.5Q597 -319 577 -311Q552 -297 536.0 -278.5Q520 -260 507.5 -227.0Q495 -194 480 -135Q474 -112 478.5 -99.0Q483 -86 486 -85Q500 -81 516.5 -83.5Q533 -86 544 -92Q560 -100 572.5 -109.5Q585 -119 600 -130Q605 -133 609.0 -141.5Q613 -150 621 -154Q629 -166 641.5 -166.5Q654 -167 666 -167Q674 -165 683.0 -157.0Q692 -149 696.5 -141.5Q701 -134 695 -131Q691 -131 690.5 -128.5Q690 -126 690 -126Q692 -122 681.5 -108.0Q671 -94 655.0 -78.0Q639 -62 624.5 -50.5Q610 -39 604 -39Q594 -39 594 -33Q594 -31 579.5 -23.0Q565 -15 546.5 -7.0Q528 1 514 4Z');
 signature.append(ink);monogram.append(signature);
 const welcome=localized(make('h4'),()=>tr('你好，我是 Jc','Hi, I’m Jc','Bonjour, moi, c’est Jc'));
 const line=localized(make('p'),()=>tr(
  '在巴黎，我喜欢带着相机四处走走，找家小店喝杯咖啡。',
  'One of my favourite ways to spend an afternoon in Paris is to take my camera for a walk and stop somewhere for coffee.',
  'À Paris, j’aime me balader avec mon appareil photo et faire une pause pour prendre un café.'
 ));
 const story=localized(make('p'),()=>tr(
  '我排公众号时，常常就为了两段之间的一点空隙，来回看好几遍预览。做了这个小工具，也想分享给同样在排版的你。',
  'Does this photo work here? Are these paragraphs too close together? I can spend ages on those little things when I edit a WeChat post. I made Layvello to make them easier to change.',
  'Est-ce le bon endroit pour cette photo ? Faut-il un peu plus d’espace entre ces deux paragraphes ? Quand je mets en page un article pour WeChat, je reviens souvent sur ces petits détails. C’est pour simplifier ces ajustements que j’ai créé Layvello.'
 ));
 intro.append(monogram,welcome,line,story);
 const invitation=localized(make('p','wes-author-note'),()=>tr(
  '用着还顺手吗？哪儿不方便，欢迎写几句告诉我。',
  'How’s Layvello working for you so far? If anything was hard to find or took an extra step, I’d love to hear from you.',
  'Comment ça se passe avec Layvello ? Si un bouton est difficile à trouver ou si une étape vous ralentit, écrivez-moi.'
 ));
 const linksList=make('div','wes-author-links');
 author.append(intro,invitation,linksList);
 // Links are inert until explicitly activated. No external fonts, avatars or previews.
 for(const [key,glyph,href,names,details] of [
  ['feedback','mail','mailto:jiaxilu.career@gmail.com',['写信反馈或洽谈合作','Feedback or business enquiries','Vos retours ou propositions de collaboration'],
   ['打开邮件应用','Opens your email app','Ouvre votre application de messagerie']],
  ['homepage','home','https://jcjclu.github.io/career-portfolio-2027/',['我的个人主页','My website','Mon site personnel'],
   ['新标签页','New tab','Nouvel onglet']],
  ['coffee','coffee','https://ko-fi.com/jcjclu',['请我喝杯咖啡，支持我','Support my work with a coffee','Me soutenir en m’offrant un café'],
   ['自愿支持 · 新标签页','Optional support · New tab','Soutien libre · Nouvel onglet']]
 ]){
  if(key==='coffee')continue;
  const link=make('a','wes-contact','wesAuthor-'+key);
  const external=href.startsWith('https:');
  link.href=href;link.rel='noopener noreferrer';
  if(external)link.target='_blank';
  if(key==='homepage')refresh.push(()=>{link.href=tr(href+'zh/',href,href+'fr/')});
  const target=key==='homepage'?new URL(href).host:external?href.slice(8):href.slice(7);
  const label=make('span');
  label.append(localized(make('strong'),()=>tr(...names)),localized(make('small'),()=>target+' · '+tr(...details)));
  link.append(icon(glyph,19),label,icon(external?'outward':'chevronRight',16));
  linksList.append(link);
 }
 function groupCard(owner,nodes,heading){
  const box=make('section','wes-settings-card');
  owner.insertBefore(box,nodes[0]);
  if(heading)box.append(localized(make('h4'),()=>tr(...heading)));
  box.append(...nodes);
 }
 groupCard(general,[locale]);
 groupCard(editor,[el('workspaceDensity')],['编辑工具密度','Tool density','Densité des outils']);
 groupCard(editor,[previewLabel,previewWidth]);
 const currentDraft=make('section','wes-settings-card','wesCurrentDraftRoute');
 currentDraft.append(localized(make('h4'),()=>tr('当前稿件','Current draft','Brouillon actif')),localized(make('p','hint'),()=>tr(
  '工具密度与预览宽度属于工作区偏好，不改变正文排版。','Tool density and preview width are workspace preferences; they do not change article formatting.','La densité des outils et la largeur d’aperçu sont des préférences de l’espace, sans effet sur la mise en forme du texte.'
 )),btn('wesOpenArticleStyle','sliders',()=>tr('打开整篇样式','Open article style','Ouvrir le style de l’article'),()=>{articleExit=true;settings.close()}));
 editor.append(currentDraft);

 groupCard(data,[data.querySelector('p'),el('wesBackupSetting')],['备份与恢复','Backup and restore','Sauvegarde et restauration']);
 groupCard(help,[...help.children].slice(1));
 groupCard(author,[...author.children].slice(1));
 const saveDraft=el('saveDraft');saveDraft.dataset.wesLiteral='';
 saveDraft.classList.replace('iconbtn','wes-icon-action');
 const draftLabel=()=>tr('保存当前草稿','Save current draft','Enregistrer le brouillon actif');
 saveDraft.replaceChildren(icon('save',16));
 refresh.push(()=>{const label=draftLabel();saveDraft.setAttribute('aria-label',label);saveDraft.title=label+' (Ctrl/Cmd+S)';});
 // Move the existing recovery button itself: no duplicate backup handlers.
 const backup=el('workspaceTools');backup.classList.add('wes-backup-entry');backup.dataset.wesLiteral='';backup.replaceChildren(icon('archive',16),localized(make('span'),backupLabel));backup.setAttribute('aria-haspopup','dialog');
 const settingsBtn=btn('wesSettingsButton','settings',()=>tr('设置','Settings','Paramètres'),()=>{
  selectSection(lastSection);
  storageHealth.open=lastHealth;advanced.open=lastLibrary;
  settings.showModal();
  if(lastSection==='data')readStorageHealth();
  content.scrollTop=positions.get(lastSection)||0;
  close.focus({preventScroll:true});
 });settingsBtn.setAttribute('aria-haspopup','dialog');settingsBtn.setAttribute('aria-controls','wesSettings');brand.append(backup,settingsBtn);
 settings.addEventListener('close',()=>{
  if(settings.open)return;storageHealth.open=false;
  if(articleExit){
   articleExit=false;
   if(el('workspace').classList.contains('assets-mode'))el('navAssets').click();
   if(el('workspace').classList.contains('right-collapsed'))el('toggleRight').click();
   el('tabGlobal').click();el('tabGlobal').focus({preventScroll:true});return;
  }
  if(!el('workspaceRecoveryDialog').open&&!el('gptDialog').open)settingsBtn.focus({preventScroll:true})
 });
 el('workspaceRecoveryDialog').addEventListener('close',()=>backup.focus({preventScroll:true}));
 // One ZIP of actual available images: placed in delivery order, then explicitly unplaced. Missing anchors stop a misleading complete export.
 const handoff=el('qaImageHandoff'),order=el('imageDeliveryOrder'),batch=make('div','wes-image-batch');const batchStatus=make('p','hint','imageDownloadStatus');batchStatus.setAttribute('role','status');batchStatus.dataset.wesLiteral='';
 const download=btn('imageDownloadAll','package',()=>tr('下载全部图片（ZIP）','Download all images (ZIP)','Télécharger toutes les images (ZIP)'),downloadAll);batch.append(download,batchStatus);handoff.insertBefore(batch,order);
 function plan(){return WESDeliveryPlan.forArticle(snapshot(),window.WESPreviewAssets()||[])}
 let busy=false;
 function message(p){return tr(`${p.placed.length} 张已定位 · ${p.unplaced.length} 张待定位 · ${p.missing} 张缺失`,`${p.placed.length} placed · ${p.unplaced.length} unplaced · ${p.missing} missing`,`${p.placed.length} placée(s) · ${p.unplaced.length} non placée(s) · ${p.missing} manquante(s)`)}
 function syncBatch(){const p=plan();download.disabled=busy||!p.all.length||p.missing>0||!WESVisualAssets.available();if(!busy)batchStatus.textContent=message(p)+(p.missing?tr('。请先恢复缺失素材。','. Recover missing assets first.','. Récupérez les images manquantes.'):p.unplaced.length?tr('。待定位图片在 ZIP 中单独标记。','. Unplaced images are marked separately in the ZIP.','. Images non placées signalées séparément dans le ZIP.'):'');}
 async function downloadAll(){if(busy)return;const p=plan();if(!p.all.length||p.missing||!WESVisualAssets.available())return;busy=true;download.disabled=true;batchStatus.textContent=tr('正在打包图片…','Preparing image ZIP…','Préparation du ZIP…');try{const draftId=active().id,entries=[],manifest=[];for(const {asset,number,order,placement,locations} of p.rows){const a=WESAssets.normalizeStoredImage(asset);const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[a.mime];if(!ext)throw Error('Unsupported image format');const base=String(a.name||'image').replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').replace(/^[. ]+|[. ]+$/g,'').slice(0,80)||'image';const path=placement+'/'+number+'-'+base+'.'+ext;entries.push([path,await WESDeliveryZip.imageBytes(a)]);manifest.push({path,name:a.name,assetId:a.id,placement,order,number,locations,anchor:placement==='placed'?(a.anchor??null):null,bytes:a.bytes});}entries.push(['manifest.json',JSON.stringify({schema:'wes-image-delivery-v1',placed:p.placed.length,unplaced:p.unplaced.length,missing:p.missing,images:manifest},null,2)]);WESDeliveryZip.download('wechat-images-'+draftId+'.zip',WESDeliveryZip.zip(entries));batchStatus.textContent=tr(`已请求下载 ${p.all.length} 张图片。`,`Download requested: ${p.all.length} images.`,`Téléchargement demandé : ${p.all.length} images.`);}catch(e){batchStatus.textContent=tr('打包失败：','ZIP failed: ','Échec du ZIP : ')+e.message}finally{busy=false;const next=plan();download.disabled=!next.all.length||next.missing>0||!WESVisualAssets.available();}}
 const original=window.WESImageHandoffRefresh;window.WESImageHandoffRefresh=()=>{original();syncBatch();};
 function labels(){refresh.forEach(f=>f());tick();el('wesLocalClock')?.setAttribute('aria-label',tr('本地时间','Local time','Heure locale')+' '+seasonal.clock());for(const [node,label] of [[settingsBtn,tr('设置','Settings','Paramètres')],[backup,backupLabel()]]){node.dataset.wesTooltip=label;node.setAttribute('aria-label',label)}syncBatch()}
 content.addEventListener('scroll',()=>{if(settings.open)positions.set(lastSection,content.scrollTop)});
 el('uiLanguage').addEventListener('change',labels);selectSection(lastSection);tick();labels();scan(document.body);
 // Only inspect added UI nodes; don't rescan article DOM or mutate its content.
 const observer=new MutationObserver(records=>{for(const r of records){for(const n of r.addedNodes)scan(n);if(r.target.nodeType===1&&(known[r.target.id]||r.target.matches(disclosureSummaries)))decorate(r.target)}});observer.observe(document.body,{childList:true,subtree:true});
})();
