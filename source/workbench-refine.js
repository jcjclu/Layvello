/* Gate08 visual hierarchy, theme-aware tooltips, real connection status and width presets. */
(()=>{
 const tr=(z,e,f)=>({zh:z,en:e,fr:f}[WESLocale.language]||z),mk=(tag,cls)=>{let n=document.createElement(tag);n.className=cls||'';n.dataset.wesLiteral='';return n};
 const delivery=$('wesDeliveryOpen'),copyButton=$('copy'),ai=$('formatGuideOpen'),metrics=$('metricsDelivery'),width=$('width');
 delivery.classList.add('wm-delivery-primary');copyButton.classList.remove('primary');copyButton.classList.add('wm-copy-secondary');copyButton.dataset.wesLiteral='';
 // The existing icon is re-used, keeping its QA/clipboard handlers.
 function labels(){
  delivery.lastElementChild.textContent=tr('交付','Deliver','Livrer');
  const label=tr('复制正文（含指标、已定位图片和图集）','Copy body (metrics, placed images and galleries)','Copier le texte (indicateurs, images et galeries)');
  copyButton.title=label;copyButton.setAttribute('aria-label',label);
  copyButton.replaceChildren(WESIcons.create('copy',19));
  explain.setAttribute('aria-label',tr('预览说明','Preview details','Détails de l’aperçu'));measure();
  labelWidths();status();

 }
 const explain=mk('button','wm-preview-info');explain.type='button';explain.textContent='i';explain.id='wmPreviewDetails';$('visualpane').querySelector('.hint').append(explain);
 explain.onclick=()=>showTip(explain);
 const presets=[320,350,360,375,390,393,412,414,430,640],prior=width.value;let custom=375;
 let saved=prior;try{const v=WESScope.storage.getItem('wes.preview.width.v1');if(/^\d+$/.test(v)&&Number(v)>=240&&Number(v)<=760)saved=v}catch{}
 width.replaceChildren(...presets.map(v=>new Option(v+' px',String(v))),new Option('', 'custom'));if(!presets.includes(Number(saved))){custom=Number(saved);width.insertBefore(new Option(saved+' px',saved),width.lastElementChild)}width.value=saved;
 const phone=$('phone');
 function measure(){const b=phone.getBoundingClientRect();const style=getComputedStyle(phone);const pad=['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((n,k)=>n+(parseFloat(style[k])||0),0);const v=Math.round(Math.max(0,b.width-pad));const title=tr('外框 '+width.value+' px · 实际正文 '+v+' px。受工作区及内边距影响；正式效果以微信手机预览为准。','Frame '+width.value+' px · Actual body '+v+' px. Limited by workspace and padding; verify in WeChat mobile.','Cadre '+width.value+' px · Texte réel '+v+' px. Selon espace et marges ; vérifier dans WeChat mobile.');explain.title=title;width.title=title}
 const labelWidths=()=>{width.options[width.options.length-1].textContent=tr('自定义…','Custom…','Personnalisé…')};
 let lastWidth=width.value;
 const setWidth=()=>{if(width.value==='custom'){const v=prompt(tr('预览外框宽度（240–760 px）','Preview frame width (240–760 px)','Largeur du cadre (240–760 px)'),String(custom));if(v===null||!/^\d+$/.test(v)||Number(v)<240||Number(v)>760){width.value=lastWidth;return}custom=Number(v);if(![...width.options].some(o=>o.value===String(custom)))width.insertBefore(new Option(custom+' px',String(custom)),width.lastElementChild);width.value=String(custom)}lastWidth=width.value;phone.style.width=lastWidth+'px';width.dataset.wmFrameWidth=lastWidth;try{WESScope.storage.setItem('wes.preview.width.v1',lastWidth)}catch{}requestAnimationFrame(measure)};
 width.onchange=setWidth;new ResizeObserver(measure).observe(phone);setWidth();
 const badge=mk('button','wm-network');badge.type='button';const dot=mk('i');dot.setAttribute('aria-hidden','true');badge.append(dot);
 const saveGroup=mk('div','wm-save-summary'),imageInfo=$('wesPreviewAssetInfo'),saveStatus=$('storageState');
 saveStatus.before(saveGroup);saveGroup.append(saveStatus,imageInfo,badge);
 imageInfo.replaceChildren(WESIcons.create('alert',19));
 const actions=mk('div','wm-header-actions');$('gettingStarted').before(actions);actions.append($('gettingStarted'),$('workspaceTools'),$('wesSettingsButton'));
 function status(){const c=window.WESAssistantConnection||{mode:'offline',online:false,available:false};const state=c.online&&c.available?'online':c.mode==='online'?'unavailable':'offline';badge.dataset.state=state;
  const word=state==='online'?tr('在线','Online','En ligne'):state==='unavailable'?tr('在线不可用','Unavailable','Indisponible'):tr('离线','Offline','Hors ligne');
  const detail=state==='online'?tr('在线服务可用','Online service available','Service en ligne disponible'):c.mode==='smart'?tr('智能切换 · 当前离线，在线服务未接入','Auto · offline; no online service configured','Auto · hors ligne ; service indisponible'):state==='unavailable'?tr('已选择在线，但服务未接入','Online selected, service unavailable','Mode en ligne choisi, service indisponible'):tr('本机规则 · 不发送稿件','Local rules · no draft transmission','Règles locales · aucune transmission');
  badge.dataset.wesTooltip=word+' · '+detail;badge.setAttribute('aria-label',badge.dataset.wesTooltip)}
 badge.onclick=()=>{$('wesSettingsButton').click();$('wesSetting-editor').click();$('wesAssistantMode')?.focus();};document.addEventListener('wes-assistant-connection',status);
 // The insertion family shares a static outline and one additive hover badge.
 const insertionPaths={
  galleryAdd:'M5 8h13a1.5 1.5 0 0 1 1.5 1.5v10H5z M8 5h13v11 M5 16l4-4 3 3 2-2 5 5 M15 10h.01',
  metricsDelivery:'M4 5h16v14H4z M12 5v14 M6.5 9h3 M6.5 12h3 M14.5 9h3 M14.5 12h3',
  visualInsert:'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15.5 8h.01'
 };
 for(const [id,path] of Object.entries(insertionPaths)){
  const b=$(id),glyph=mk('span','wm-insert-glyph');glyph.setAttribute('aria-hidden','true');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.65');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const node=document.createElementNS('http://www.w3.org/2000/svg','path');node.setAttribute('d',path);svg.append(node);glyph.append(svg);const plus=mk('i','wm-add-badge');plus.textContent='+';glyph.append(plus);
  b.querySelector('svg,.wm-glyph')?.remove();b.prepend(glyph);b.classList.add('wm-insert-action');
 }
 // One calm, standalone assistant button: authored geometric symbol, static
 // at rest; the halo lights up on hover without translating the mark.
 const glyph=mk('span','wm-ai-glyph');glyph.setAttribute('aria-hidden','true');const monogram=mk('i','wm-ai-core');monogram.textContent='AI';glyph.append(monogram);
 ai.querySelector('svg')?.remove();ai.prepend(glyph);ai.classList.add('wm-assistant-action');
 // Quiet, theme-aware app tooltips. Explicit status/help, unfamiliar icon actions,
 // truncated labels, disabled reasons and shortcuts only. Never duplicate visible labels.
 const tip=mk('div','wm-tooltip');tip.id='wmTooltip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.append(tip);
 let target=null,hovered=null,timer=0,modality='keyboard';
 const mutedTitles=new Map();
 function hide(){clearTimeout(timer);timer=0;tip.hidden=true;if(target){const ids=(target.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tip.id);if(ids.length)target.setAttribute('aria-describedby',ids.join(' '));else target.removeAttribute('aria-describedby');target=null;}}
 function restoreTitles(){for(const [n,value] of mutedTitles){if(n.isConnected&&!n.hasAttribute('title'))n.setAttribute('title',value);}mutedTitles.clear();}
 function suppressTitles(from){
  for(let n=from;n instanceof Element&&n!==document.body;n=n.parentElement){
   if(n.hasAttribute('title')){mutedTitles.set(n,n.getAttribute('title'));n.removeAttribute('title');}
   if(n===hovered)break;
  }
 }
 const actionable='button,summary,[role=button],input,select,textarea';
 function control(n){return n instanceof Element?(n.closest(actionable)||n.closest('[data-wes-tooltip],[title]')||([...mutedTitles.keys()].find(a=>a.contains(n)))):null;}
 const acceptable=n=>n&&!n.closest('#mobilePreviewReader,[contenteditable=true],.wm-native-locked')&&(!n.closest('#phone,#preview')||n.matches('button,summary,[role=button]'));
 function visibleInfo(n){
  const pieces=[],walker=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let q,clipped=n.scrollWidth>n.clientWidth+2&&n.clientWidth>0;
  while(q=walker.nextNode()){
   let show=true;
   for(let p=q.parentElement;p&&p!==n.parentElement;p=p.parentElement){
    if(p.matches('svg,[aria-hidden=true],[hidden]')||getComputedStyle(p).display==='none'||getComputedStyle(p).visibility==='hidden'){show=false;break;}
    if(p.clientWidth>0&&p.scrollWidth>p.clientWidth+2&&getComputedStyle(p).overflowX!=='visible')clipped=true;
   }
   if(show&&q.textContent.trim())pieces.push(q.textContent.trim());
  }
  return {visible:pieces.join(' '),clipped};
 }
 function messageFor(n){
  if(!acceptable(n)||n.hidden||!n.getClientRects().length)return '';
  const {visible,clipped}=visibleInfo(n),title=n.getAttribute('title')||mutedTitles.get(n)||'';
  const label=n.getAttribute('aria-label')||'',close=/^(关闭|取消|退出引导|close\b|cancel\b|dismiss\b|fermer\b|annuler\b|quitter\b)/i.test(label||title)&&(!visible||/^[×✕✖]$/.test(visible));
  return WESTooltipPolicy.choose({title,explicit:n.dataset.wesTooltip||'',label,visible,clipped,
   iconOnly:n.matches('button,summary,[role=button]')&&(!visible||/^[×✕✖]$/.test(visible)),
   close,disabled:n.disabled||n.getAttribute('aria-disabled')==='true',detail:n.id==='lock'||n.id==='wmPreviewDetails'||n.hasAttribute('data-wes-tooltip-detail')});
 }
 function showTip(n){hide();const value=messageFor(n);if(!value)return;target=n;tip.textContent=value;(n.closest('dialog[open]')||document.body).append(tip);tip.hidden=false;
  const ids=new Set((n.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));ids.add(tip.id);n.setAttribute('aria-describedby',[...ids].join(' '));
  const r=n.getBoundingClientRect(),b=tip.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-b.width-8,r.left+(r.width-b.width)/2))+'px';tip.style.top=(r.bottom+b.height+8<innerHeight?r.bottom+6:Math.max(8,r.top-b.height-6))+'px';
 }
 function endHover(){hide();restoreTitles();hovered=null;}
 document.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch')return;
  const n=control(e.target);if(!acceptable(n)){endHover();return;}
  if(n===hovered){suppressTitles(e.target);return;}
  endHover();hovered=n;suppressTitles(e.target);
  if(messageFor(n))timer=setTimeout(()=>{if(hovered===n)showTip(n);},700);
 },true);
 document.addEventListener('pointerout',e=>{if(hovered&&(!e.relatedTarget||!hovered.contains(e.relatedTarget)))endHover();},true);
 document.addEventListener('pointerdown',()=>{modality='pointer';hide();},true);
 document.addEventListener('click',hide,true);
 document.addEventListener('keydown',e=>{modality='keyboard';if(e.key==='Escape')hide();},true);
 document.addEventListener('focusin',e=>{const n=control(e.target);if(modality==='keyboard'&&acceptable(n)&&!n.closest('#phone,#preview'))showTip(n);else hide();});
 document.addEventListener('focusout',hide);window.addEventListener('resize',endHover);document.addEventListener('scroll',hide,true);document.addEventListener('close',endHover,true);
 document.addEventListener('wes-image-warning-changed',()=>{if(target===imageInfo){if(imageInfo.hidden)hide();else showTip(imageInfo);}});
 $('uiLanguage').addEventListener('change',()=>{endHover();labels()});labels();
})();
