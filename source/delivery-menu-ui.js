/* delivery menu and truthful copy feedback. No content/storage mutation. */
(()=>{
 'use strict';
 const el=id=>document.getElementById(id),tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const more=el('moreMenu'),menu=more.querySelector('.menu'),trigger=more.querySelector('summary');
 const localized=[];function local(n,fn){n.dataset.wesLiteral='';localized.push(()=>{const value=fn();if(n.textContent!==value)n.textContent=value});return n;}
 function make(tag,cls,id){const n=document.createElement(tag);if(cls)n.className=cls;if(id)n.id=id;return n}
 function group(id,label){const s=make('section','wes-delivery-group',id);const h=local(make('h3','wes-delivery-heading',id+'Title'),label);s.setAttribute('aria-labelledby',h.id);s.append(h);return s;}
 const groups=[group('wesCopyMetaActions',()=>tr('标题与摘要','Title and summary','Titre et résumé')),group('wesFallbackActions',()=>tr('其他复制方式','Other copy methods','Autres modes de copie')),group('wesExportActions',()=>tr('文章文件','Article files','Fichiers de l’article'))];
 const advanced=make('details','wes-delivery-advanced','wesArticleFileOptions');
 const advancedTrigger=local(make('summary'),()=>tr('文件与源码','Files and source','Fichiers et code source'));
 advanced.append(advancedTrigger,groups[2]);
 const postExport=el('exportPost');
 postExport.hidden=true;
 more.after(postExport);
 const items=[
 [0,'quickCopyTitle','copy',()=>tr('复制标题','Copy title','Copier le titre'),()=>tr('仅标题','Title only','Titre uniquement')],
 [0,'quickCopySummary','copy',()=>tr('复制摘要','Copy summary','Copier le résumé'),()=>tr('仅摘要','Summary only','Résumé uniquement')],
 [1,'legacy','copy',()=>tr('兼容方式复制正文','Copy body · compatibility','Copier le corps · compatibilité'),()=>tr('保留富文本；常规粘贴异常时使用。直接复制，不重新执行 QA。','Keeps rich formatting; use if regular paste fails. Copies directly without rerunning QA.','Conserve le texte enrichi ; si le collage normal échoue. Copie directe sans relancer le contrôle.')],
 [1,'plain','text',()=>tr('复制正文纯文本','Copy body · plain text','Copier le corps · texte brut'),()=>tr('不含排版及图片；直接复制。','No formatting or images; direct copy.','Sans mise en forme ni images ; copie directe.')],
 [2,'export','download',()=>tr('导出正文 HTML 文件','Export body HTML file','Exporter le fichier HTML du corps'),()=>tr('保存富文本、已定位单图和图集','Includes formatting, placed images and galleries','Inclut les styles, les images placées et les galeries')],
 [2,'copySource','text',()=>tr('复制正文 HTML 源码','Copy body HTML source','Copier le code HTML du corps'),()=>tr('复制代码而非排版，用于技术调试','Copies code, not formatted content; for technical use','Copie le code, non la mise en forme ; usage technique')],
 [2,'backup','archive',()=>tr('导出当前稿件 JSON','Export current draft JSON','Exporter le brouillon JSON'),()=>tr('仅当前稿件，不含完整素材；非工作区备份','Current draft only, without full assets; not a workspace backup','Brouillon seul, sans toutes les images ; pas une sauvegarde complète')]
 ];
 const moreCopies=make('details','wes-delivery-advanced','wesMoreCopyOptions');
 moreCopies.append(local(make('summary'),()=>tr('其他复制方式','Other copy methods','Autres modes de copie')),groups[1]);
 menu.prepend(groups[0],moreCopies,advanced);
 for(const [i,id,name,label,desc] of items){const b=el(id),copy=make('span','wes-delivery-labels');const primary=local(make('span','wes-delivery-label'),label),hint=local(make('span','wes-delivery-hint',id+'Hint'),desc);copy.append(primary,hint);b.dataset.wesLiteral='';b.classList.add('wes-delivery-action');b.replaceChildren(WESIcons.create(name,18),copy);b.setAttribute('aria-describedby',hint.id);localized.push(()=>{b.setAttribute('aria-label',label());b.title=label()});groups[i].append(b);}
 // Keep the command label and lock state in sync without moving the control.
 const lock=el('lock');let lockLabel;
 function syncLock(){const name=locked?'lock':'unlock';const label=locked?tr('已锁定','Locked','Verrouillé'):tr('原文锁定','Source lock','Verrouiller');if(lockLabel!==label||lock.querySelector(':scope > svg')?.dataset.wesIcon!==name){lockLabel=label;lock.dataset.wesLiteral='';const caption=make('span','wes-lock-label');caption.textContent=label;const glyph=WESIcons.create(name,19);
  const shackle=document.createElementNS(glyph.namespaceURI,'path');
  shackle.classList.add('wes-shackle');
  shackle.setAttribute('d',locked?'M7 11V8a5 5 0 0 1 10 0v3':'M7 11V7a5 5 0 0 1 9.85-1.2');
  glyph.firstChild.setAttribute('d','M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1ZM12 15v2');
  glyph.append(shackle);lock.replaceChildren(glyph,caption);}lock.classList.add('wes-icon-action');const hint=locked?tr('点击解锁标题、摘要和正文；排版与图片仍可调整','Unlock title, summary and body; formatting and images remain editable','Déverrouiller le titre, le résumé et le texte ; mise en forme et images modifiables'):tr('锁定标题、摘要、正文及段落顺序；仍可调整排版和图片','Protect title, summary, body and paragraph order; formatting and images stay editable','Protéger le titre, le résumé, le texte et son ordre ; mise en forme et images modifiables');if(lock.title!==hint)lock.title=hint;if(lock.getAttribute('aria-label')!==label)lock.setAttribute('aria-label',label);lock.setAttribute('aria-pressed',String(!!locked));lock.dataset.locked=String(!!locked);}
 new MutationObserver(syncLock).observe(lock,{childList:true,subtree:true,characterData:true});
 new MutationObserver(syncLock).observe(el('lockState'),{childList:true,subtree:true,characterData:true});
 // Keep ungrouped legacy items, if a later version adds any, visible rather than silently losing them.
 function labels(){localized.forEach(f=>f());const title=tr('更多文章操作','More article actions','Autres actions de l’article');trigger.dataset.wesLiteral='';trigger.title=title;trigger.setAttribute('aria-label',title);syncLock();}
 el('uiLanguage').addEventListener('change',labels);labels();
 more.addEventListener('toggle',()=>{if(!more.open)advanced.open=moreCopies.open=false});
 more.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&more.open){
   e.preventDefault();e.stopPropagation();
   if(advanced.open&&advanced.contains(document.activeElement)){advanced.open=false;advancedTrigger.focus();}
   else{more.open=false;trigger.focus();}
   return;
  }
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  if(!more.open&&e.key==='ArrowDown'&&e.target===trigger)more.open=true;
  if(!more.open)return;
  const entries=[...menu.querySelectorAll('button,summary')].filter(node=>!node.disabled&&node.getClientRects().length);
  if(!entries.length)return;
  const i=entries.indexOf(document.activeElement);
  const j=e.key==='Home'?0:e.key==='End'?entries.length-1:e.key==='ArrowDown'?(i+1)%entries.length:i<0?entries.length-1:(i-1+entries.length)%entries.length;
  e.preventDefault();entries[j].focus();
 });
 menu.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled){queueMicrotask(()=>{if(!more.open&&!document.querySelector('dialog[open]')&&(!document.activeElement||document.activeElement===document.body||menu.contains(document.activeElement)))trigger.focus({preventScroll:true});});}});
 // A non-blocking toast: success only after clipboard API/legacy copy reports success.
 const toast=make('div','wes-copy-toast','wesCopyToast');toast.hidden=true;toast.dataset.wesLiteral='';const symbol=make('span','wes-copy-toast-symbol'),message=make('div','wes-copy-toast-message'),head=make('strong'),detail=make('p'),close=make('button','wes-copy-toast-close');close.type='button';close.append(WESIcons.create('close',18));message.append(head,detail);toast.append(symbol,message,close);document.body.append(toast);
 const live=make('div','wes-copy-live','wesCopyLive');live.setAttribute('role','status');live.setAttribute('aria-live','polite');live.setAttribute('aria-atomic','true');live.dataset.wesLiteral='';document.body.append(live);
 let timer,serial=0,currentResult=null;function dismiss(){clearTimeout(timer);toast.hidden=true;live.textContent='';currentResult=null;}close.onclick=dismiss;
 function renderToast(r){const dialogs=[...document.querySelectorAll('dialog[open]')];const host=dialogs.at(-1)||document.body;if(toast.parentNode!==host)host.append(toast,live);const {ok,method,kind}=r;head.textContent=ok?tr('复制成功','Copied successfully','Copie réussie'):tr('复制失败','Copy failed','Échec de la copie');
 const what={gallery:()=>tr('图集','Gallery','Galerie'),rich:()=>tr('正文富文本','Formatted body','Corps mis en forme'),compat:()=>tr('正文富文本（兼容方式）','Formatted body (compatibility)','Corps mis en forme (compatibilité)'),plain:()=>tr('正文纯文本','Plain-text body','Corps en texte brut'),title:()=>tr('标题','Title','Titre'),digest:()=>tr('摘要','Summary','Résumé'),source:()=>tr('HTML 源码','HTML source','Code HTML'),text:()=>tr('文本','Text','Texte')}[kind]?.()||tr('内容','Content','Contenu');
 detail.textContent=ok? (kind==='rich'||kind==='compat'?tr(`${what}已复制。请在微信粘贴并核对图片与位置。`,`${what} copied. Check images and their placement after pasting into WeChat.`,`${what} copié. Vérifiez les images et leurs emplacements après le collage dans WeChat.`):tr(`${what}已复制到剪贴板。`,`${what} copied to the clipboard.`,`${what} copié dans le presse-papiers.`)):tr('未能写入剪贴板。请重试、手动复制或导出 HTML。','Clipboard write failed. Retry, copy manually, or export HTML.','Écriture impossible. Réessayez, copiez manuellement ou exportez le HTML.');
 if(ok&&method==='legacy'&&kind!=='compat')detail.textContent+=' '+tr('使用兼容方式。','Compatibility method used.','Mode de compatibilité utilisé.');
 close.setAttribute('aria-label',tr('关闭提示','Dismiss notification','Fermer la notification'));close.title=close.getAttribute('aria-label');toast.dataset.kind=ok?'success':'error';symbol.replaceChildren(WESIcons.create(ok?'checkmark':'alert',20));toast.hidden=false;live.textContent=head.textContent+' '+detail.textContent;}
 window.WESCopyFeedback=Object.freeze({begin(){dismiss();return ++serial;},finish(id,result){if(id!==serial)return;currentResult=result;renderToast(result);timer=setTimeout(dismiss,result.ok?4500:10000);}});
 el('uiLanguage').addEventListener('change',()=>{if(currentResult)renderToast(currentResult)});document.addEventListener('close',e=>{if(e.target.tagName==='DIALOG'&&e.target.contains(toast)){document.body.append(toast,live);if(currentResult)renderToast(currentResult)}},true);
 const copyButtons=new Set(['copy','legacy','plain','quickCopyTitle','quickCopySummary','copySource','ct','cd','qaCopy','qaSkipProceed','qaCopyMeta']);document.addEventListener('click',e=>{if(copyButtons.has(e.target.closest('button')?.id)){++serial;dismiss();}},true);
})();
