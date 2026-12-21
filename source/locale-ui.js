/* Presentation-only locale layer. Never translate draft content, persisted values, or clipboard output. */
(()=>{
 const dict=/*LOCALE_DICT*/{};const french=/*FR_DICT*/{};
 const key=WES_UI_LANGUAGE_KEY;let lang='zh';try{const saved=WESScope.storage.getItem(key);if(['zh','en','fr'].includes(saved))lang=saved}catch{}
 const patterns=[
  [/^(.+?)行距 (.*?) \/ 段后 (.*)$/,'{T1} · Line height $2 / After $3'],
  [/^操作未应用：(.*)$/s,'Edit not applied: {T1}'],
  [/^Edit not applied: (.*)$/s,'Edit not applied: {T1}'],
  [/^Modification non appliquée : (.*)$/s,'Modification non appliquée : {T1}'],

  [/^已自动保存 · (.*)$/s,'Autosaved · $1'],[/^已读取本地草稿 · (\d+) 篇$/,'Loaded $1 local drafts'],
  [/^第 (\d+) 行 · (\d+) 字符$/,'Line $1 · $2 characters'],[/^(\d+) 字符 · (\d+)px · 本地工作区$/,'$1 characters · $2px · Local workspace'],
  [/^(.*)px · 行距 (.*?) · 段后 (.*?)px · 字距 (.*?)px$/,'$1px · Line height $2 · After $3px · Letter spacing $4px'],
  [/^行距 (.*?) \/ 段后 (.*)$/,'Line height $1 / After $2'],[/^(.*?) · (.*?)px · 行距 (.*?) · 段后 (.*?)px · (.*)$/,'$1 · $2px · Line height $3 · After $4px · $5'],
  [/^恢复(.*?)为全局默认$/,'Reset {T1} to global default'],[/^(.*?) HEX 色号$/,'{T1} HEX color'],
  [/^标题 (.*?)\/64 · 摘要 (.*?)\/120 · 正文 (.*?) 字符（参考计数）$/,'Title $1/64 · Summary $2/120 · Body $3 characters (reference)'],
  [/^(\d+\/\d+) 人工确认 · (.*)$/,'$1 confirmed · {T2}'],
  [/^当前草稿：(.*)$/s,'Current draft: $1'],[/^(.*?)px · (横图|竖图) · 比例 (.*)$/,'$1px · {T2} · Ratio $3'],
  [/^(\d+) 张当前草稿素材 · 全库 (\d+)\/30 张 · (.*)$/,'$1 assets in this draft · Library $2/30 images · $3'],
  [/^导入 (\d+) 张。已加入当前草稿。$/,'Imported $1 images into this draft.'],
  [/^已生成 (\d+) 段 · 保持原顺序、无额外间距 · 不切断单张图片$/,'Generated $1 segments · Original order · No extra gaps · No split images'],
  [/^下载 (.*)$/,'Download $1'],[/^裁切预览 · (.*):1 · 原图保持不变$/,'Crop preview · $1:1 · Original unchanged'],
  [/^(.*?) 张 · 0px 插入间距$/,'$1 images · 0px inserted gap'],[/^(.*?) · (\d+) 张 · 0px 插入间距$/,'$1 · $2 images · 0px inserted gap'],
  [/^接缝 (\d+)（y=(\d+)）：(.*)$/,'Seam $1 (y=$2): {T3}'],[/^(\d+\/\d+) 像素颜色不同$/,'$1 pixels differ in color'],
  [/^已导入 (\d+) 套独立模板；未覆盖原模板。$/,'Imported $1 separate templates. Existing templates unchanged.'],
  [/^删除草稿「(.*)」及其版本？无法撤销，请先备份。$/s,'Delete draft “$1” and its versions? Cannot be undone. Back up first.'],
  [/^导入 (\d+) 篇草稿为独立副本，不覆盖现有草稿？$/,'Import $1 drafts as separate copies without overwriting existing drafts?'],
  [/^导入 (\d+) 张独立素材副本？不会覆盖已有素材。$/,'Import $1 independent image copies? Existing assets will not be overwritten.'],
  [/^将「(.*)」的素材移动到当前草稿？$/s,'Move assets from “$1” to the current draft?'],
  [/^选择要恢复到当前草稿的未关联素材组（原组将清空，插图位置须重新核对）：$/,'Choose an unlinked asset group to restore to this draft (the old group will be emptied; recheck placement):'],
  [/^(\d+\. .*) · (\d+) 张$/,'$1 · $2 images'],
  [/^待处理：(.*)$/s,'Action required: {T1}'],[/^保存失败：(.*)$/s,'Save failed: {T1}'],[/^导入失败：(.*)。现有草稿未被替换。$/s,'Import failed: {T1}. Existing drafts unchanged.'],[/^导入失败：(.*)$/s,'Import failed: {T1}'],
  [/^未保存：(.*)。请立即备份 JSON。$/s,'Not saved: {T1}. Back up JSON immediately.'],[/^停止自动保存：(.*)。请备份后重新打开。$/s,'Autosave stopped: {T1}. Back up and reopen.'],[/^无法读取已有本地数据：(.*)$/s,'Cannot read existing local data: {T1}'],
  [/^素材未保存：(.*)。请备份当前草稿素材。$/s,'Assets not saved: {T1}. Back up assets for this draft.'],[/^本地素材存储不可用：(.*)。仅会话模式，请备份。$/s,'Local asset storage unavailable: {T1}. Session-only mode; back up assets.'],[/^操作未完成：(.*)$/s,'Action incomplete: {T1}'],[/^裁切失败：(.*)$/s,'Crop failed: {T1}'],
  [/^模板存储不可用或损坏，原数据不会被覆盖。(.*)$/s,'Template storage unavailable or corrupt. Existing data will not be overwritten. {T1}'],
  [/^单张素材超过分段高度：(.*)。提高分段高度或降低输出宽度。$/s,'One image exceeds the segment height: $1. Increase height or reduce width.'],
  [/^无效或过长：(.*)$/s,'Invalid or too long: {T1}'],[/^无效样式：(.*)$/s,'Invalid style: $1'],[/^未知全局样式：(.*)$/s,'Unknown global style: $1'],[/^未知区块样式：(.*)$/s,'Unknown block style: $1']
 ];
 function en(s){if(!s)return s;const trimmed=s.trim();if(Object.hasOwn(dict,trimmed))return s.replace(trimmed,()=>dict[trimmed]);for(const [re,out] of patterns){const m=trimmed.match(re);if(m){return out.replace(/\{T(\d+)\}|\$(\d+)/g,(_,a,b)=>a?en(m[+a]||''):(m[+b]||''))}}if(s.includes('\n'))return s.split('\n').map(en).join('\n');return s;}
 function fr(s){if(!s)return s;if(Object.hasOwn(french,s))return french[s];const t=s.trim();if(Object.hasOwn(french,t))return s.replace(t,()=>french[t]);for(const [re,out] of frPatterns){const m=t.match(re);if(m)return out.replace(/\{F(\d+)\}|\$(\d+)/g,(_,a,b)=>a?fr(m[+a]||''):(m[+b]||''))}return s;}
 const frPatterns=[
  [/^Imported (\d+) images into this draft\.$/,'$1 images importées dans ce brouillon.'],
 [/^(.+?) · Line height (.*?) \/ After (.*)$/,'{F1} · Interligne $2 / Après $3'],
 [/^Edit not applied: (.*)$/s,'Modification non appliquée : {F1}'],
 [/^Modification non appliquée : (.*)$/s,'Modification non appliquée : {F1}'],

 
 [/^Autosaved · (.*)$/s,'Enregistré automatiquement · $1'],[/^Loaded (\d+) local drafts$/,'$1 brouillons locaux chargés'],[/^Line (\d+) · (\d+) characters$/,'Ligne $1 · $2 caractères'],[/^(\d+) characters · (\d+)px · Local workspace$/,'$1 caractères · $2px · Espace local'],[/^Current draft: (.*)$/s,'Brouillon actif : $1'],[/^Download (.*)$/,'Télécharger $1'],[/^Title (.*?)\/64 · Summary (.*?)\/120 · Body (.*?) characters \(reference\)$/,'Titre $1/64 · Résumé $2/120 · Corps $3 caractères (indicatif)'],[/^Saving visual projects…$/,'Enregistrement des projets visuels…'],[/^Visual project (\d+)$/,'Projet visuel $1'],[/^Delete visual project “(.*)”\? Export JSON first if needed. Only the last deleted project can be restored in this page session\.$/,'Supprimer le projet visuel « $1 » ? Exportez le JSON si nécessaire. Seul le dernier projet supprimé peut être restauré dans cette session.'],[/^Save failed: (.*)$/s,'Échec de l’enregistrement : $1'],[/^Import failed: (.*)$/s,'Échec de l’import : $1'],[/^Action incomplete: (.*)$/s,'Action inachevée : $1'],[/^Crop failed: (.*)$/s,'Échec du recadrage : $1'],[/^(\d+) assets in this draft · Library (\d+)\/30 images · (.*)$/,'$1 images dans ce brouillon · Bibliothèque $2/30 · $3'],[/^Generated (\d+) segments · Original order · No extra gaps · No split images$/,'$1 segments générés · Ordre d’origine · Aucun espace ni image coupée'],[/^Crop preview · (.*):1 · Original unchanged$/,'Aperçu du recadrage · $1:1 · Original intact'],[/^Delete draft “(.*)” and its versions\? Cannot be undone. Back up first\.$/s,'Supprimer le brouillon « $1 » et ses versions ? Irréversible. Sauvegardez d’abord.'],[/^Import (\d+) drafts as separate copies without overwriting existing drafts\?$/,'Importer $1 brouillons en copies distinctes sans écrasement ?'],[/^Import (\d+) independent image copies\? Existing assets will not be overwritten\.$/,'Importer $1 copies d’images ? Les images existantes ne seront pas écrasées.'] ];
 function tr(s){s=String(s);return lang==='zh'?s:lang==='fr'?fr(en(s)):en(s)}
 function pair(zh,enText){return lang==='zh'?zh:lang==='fr'?fr(enText):enText}
 const textCache=new WeakMap(),attrCache=new WeakMap();
 function keepOriginal(cache,node,actual){let r=cache.get(node);if(!r||r.rendered!==actual){r={original:actual,rendered:actual};cache.set(node,r)}return r;}
 // Explicit exclusions: article content/preview, user-provided names, and native file input UI.
 function excluded(el){return !el||!!el.closest('script,style,svg,textarea,#preview,#previewTitle,#blocks,#activeDraftName,#assetList,#versionList,#assetThumb,#stitchPreview,[data-custom-templates] option,#uiLanguage,#languageLabel,[data-wes-literal]');}
 function localizedText(n){const el=n.parentElement;if(excluded(el))return; if(el.matches('#customTemplateList option')&&el.value)return;
  const r=keepOriginal(textCache,n,n.nodeValue);let wanted;
  if(el.matches('#draftList option')){wanted=lang==='zh'?r.original:r.original.replace(/ · 已锁定$/,lang==='fr'?' · Verrouillé':' · Locked');}else wanted=tr(r.original);
  r.rendered=wanted;if(n.nodeValue!==wanted)n.nodeValue=wanted;
 }
 function localizeAttr(el,a){if((excluded(el)&&!el.matches('textarea')&&!(a==='aria-label'&&el.matches('#versionList,#assetList')))||!el.hasAttribute(a))return;let m=attrCache.get(el);if(!m){m=new Map();attrCache.set(el,m)}const actual=el.getAttribute(a);let r=m.get(a);if(!r||r.rendered!==actual){r={original:actual,rendered:actual};m.set(a,r)}const wanted=tr(r.original);r.rendered=wanted;if(actual!==wanted)el.setAttribute(a,wanted);}
 function render(){document.documentElement.lang=lang==='zh'?'zh-CN':lang;const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=walk.nextNode())localizedText(n);for(const el of document.querySelectorAll('[title],[aria-label],[placeholder],optgroup[label]'))for(const a of ['title','aria-label','placeholder','label'])localizeAttr(el,a);const selector=document.getElementById('uiLanguage');selector.value=lang;const label=document.getElementById('languageLabel'),name=pair('语言','Language');if(label.textContent!==name)label.textContent=name;}
 let scheduled=false;function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;render()})}
 const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder','label']});
 const nativeConfirm=window.confirm.bind(window),nativePrompt=window.prompt.bind(window),nativeAlert=window.alert.bind(window);
 window.confirm=message=>nativeConfirm(tr(message));window.prompt=(message,initial)=>nativePrompt(tr(message),initial);window.alert=message=>nativeAlert(tr(message));
 function setText(el,original){
  const rendered=tr(original),node=document.createTextNode(rendered);
  textCache.set(node,{original,rendered});
  el.replaceChildren(node);
 }
 window.WESLocale={text:tr,pair,setText,originalText:el=>Array.from(el.childNodes).map(n=>(textCache.get(n)?.rendered===n.textContent?textCache.get(n).original:n.textContent)).join(''),get language(){return lang;}};
 function updateWorkspaceControls(){
  document.getElementById('uiLanguage').setAttribute('aria-label',tr('语言'));
  const rail={navDrafts:['草稿','Drafts','Brouillons'],navOutline:['大纲','Outline','Plan'],navTemplates:['模板','Templates','Modèles'],navAssets:['图片','Images','Images']};
  for(const [id,names] of Object.entries(rail)){
   const button=document.getElementById(id),label=names[['zh','en','fr'].indexOf(lang)];
   if(!button)continue;
   button.dataset.wesLiteral='';
   button.title=label;
   button.setAttribute('aria-label',label);
   const text=button.querySelector('.rail-label');
   if(text)text.textContent=label;
  }
 }
 // Commit the new language before feature listeners render their own labels.
 document.getElementById('uiLanguage').addEventListener('change',e=>{
  lang=['zh','en','fr'].includes(e.target.value)?e.target.value:'zh';
  try{WESScope.storage.setItem(key,lang)}catch{}
  updateWorkspaceControls();render();
 },{capture:true});
 updateWorkspaceControls();render();
})();
