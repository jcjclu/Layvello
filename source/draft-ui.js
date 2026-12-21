// Draft library controller. All persistent writes stay on this device.
let lib=WESDrafts.empty(),lastRaw=null,storage=null,timer=null,dirty=false,blocked=false,draftLibraryReadFailed=false,draftSaveFailed=false,problem='';
const uid=()=>globalThis.crypto?.randomUUID?.()||'d'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2);
const now=()=>new Date().toISOString();
const migrateIds=l=>WESDrafts.library(WESAnchorLedger.migrate(l,uid));
const active=()=>lib.drafts.find(d=>d.id===lib.active);
const draftStatus=(message,kind='neutral')=>{
 const status=$('storageState');
 status.dataset.statusKind=kind;
 if(window.WESLocale)WESLocale.setText(status,message);
 else status.textContent=message;
};
function notifyVersionSaved(draft){document.dispatchEvent(new CustomEvent('wes-version-saved',{detail:{draftId:draft.id,versionId:draft.versions[0].id}}))}
function hasUnappliedParagraph(){return $('paraText').value!==(WES.bodyLines($('body').value)[selected]??'')}
function pendingGuard(){if(window.WESE1b?.isComposing()){ $('status').textContent='Finish composing text before continuing / 请先完成输入法组字';return false;}const el=$('paraText');const line=WES.bodyLines($('body').value)[selected]??'';if(!hasUnappliedParagraph())return true;if(!confirm('当前段落有尚未应用的文字。放弃这部分修改并继续？取消后可点击「应用文字」。'))return false;el.value=line;window.WESE1b?.discardParagraph();return true}
function renderLibrary(){const list=$('draftList');list.replaceChildren();for(const d of lib.drafts){if(d.id!==lib.active&&!window.WESDraftMatches?.(d)&&window.WESDraftMatches)continue;const o=document.createElement('option');o.value=d.id;o.textContent=d.name+(d.state.locked?' · 已锁定':'');list.append(o)}list.value=lib.active||'';const v=$('versionList');const old=v.value;v.replaceChildren();for(const x of active()?.versions||[]){const o=document.createElement('option');o.value=x.id;o.textContent=x.label+' · '+new Date(x.created).toLocaleString(document.documentElement.lang);v.append(o)}if([...v.options].some(x=>x.value===old))v.value=old;$('restoreVersion').disabled=!v.options.length;$('deleteDraft').disabled=!active();}
function capture(){if(window.WESE1b?.isComposing())throw Error('Finish composing text before saving');const d=active();if(!d)return;const s=WESDrafts.state(snapshot());if(JSON.stringify(d.state)!==JSON.stringify(s)){d.state=s;d.updated=now();dirty=true}}
function persist(){clearTimeout(timer);timer=null;try{capture();if(!dirty)return !blocked;if(blocked||!storage)throw Error(problem||'本地存储不可用');lastRaw=WESDrafts.write(storage,lib,lastRaw);dirty=false;draftSaveFailed=false;renderLibrary();draftStatus('已自动保存 · '+new Date().toLocaleTimeString(document.documentElement.lang),'success');return true}catch(e){draftSaveFailed=true;problem=e.message;draftStatus('未保存：'+e.message+'。请立即备份 JSON。','danger');return false}}
function queueDraftSave(){if(!active())return;dirty=true;draftStatus('等待自动保存…','warning');clearTimeout(timer);timer=setTimeout(persist,500)}
function resetQA(){window.WESQAReset?.();}
function loadDraft(id){lib.active=id;const d=active();if(!d)return;history=[];future=[];restore(WESDrafts.copy(d.state));resetQA();renderLibrary();dirty=true;const saved=persist();window.WESAssetsSwitch?.();return saved}
function blank(){return {title:'',digest:'',body:'',roles:{},marks:{},locked:null,template:'standard',selected:0}}
function newRecord(name,s,versions=[],slots=[]){if(lib.drafts.length>=WESDrafts.MAX_DRAFTS)throw Error('草稿库已达 100 篇，请备份后清理');const d=WESDrafts.makeDraft(name,s,uid(),now());d.versions=WESDrafts.copy(versions);
 if(slots.length)d.mediaPlan=slots.map(({type,label,after,required})=>({type,label,required,blockId:after==='metadata'?null:after}));
 lib.drafts.unshift(d);dirty=true;return d}
function guard(fn){return (...args)=>{try{fn(...args)}catch(e){draftStatus(e.message,'danger')}}}
function proceed(){if(!pendingGuard())return false;return persist()||confirm('当前草稿尚未写入本地存储。继续会保留在当前页面内存中，但关闭页面可能丢失。是否继续？建议先备份。')}
$('draftList').onchange=guard(()=>{const id=$('draftList').value;if(!proceed()){$('draftList').value=lib.active;return}loadDraft(id)});
$('newDraft').onclick=guard(()=>{if(!proceed())return;const n=prompt('草稿名称',window.WESLocale?.text('新草稿')||'新草稿');if(n===null)return;loadDraft(newRecord(n.trim()||(window.WESLocale?.text('新草稿')||'新草稿'),blank()).id)});
$('renameDraft').onclick=guard(()=>{if(!active())return;const n=prompt('草稿名称',active().name);if(n===null)return;const name=n.trim();if(!name||name.length>150)throw Error('名称需为 1–150 字符');active().name=name;dirty=true;renderLibrary();persist()});
$('duplicateDraft').onclick=guard(()=>{if(!proceed())return;const d=active();const {assetAnchors,...state}=d.state;const copy=newRecord((d.name+' · 副本').slice(0,150),state);if(d.mediaPlan)copy.mediaPlan=WESDrafts.copy(d.mediaPlan);loadDraft(copy.id)});
$('saveDraft').onclick=guard(()=>{
  if(!pendingGuard())return;
  dirty=true;
  if(persist()){
    draftStatus('当前草稿已保存','success');
  }
});
$('deleteDraft').onclick=guard(()=>{if(!active()||!pendingGuard())return;const d=active();if(!confirm('删除草稿「'+d.name+'」及其版本？无法撤销，请先备份。'))return;lib.drafts=lib.drafts.filter(x=>x.id!==d.id);if(!lib.drafts.length)newRecord('新草稿',blank());loadDraft(lib.drafts[0].id)});
$('saveVersion').onclick=guard(()=>{
 if(!pendingGuard())return;
 capture();
 const label=prompt('版本名称（最多保留最近 20 个）',window.WESLocale?.pair('版本','Version')||'版本');
 if(label===null)return;
 const draft=active();
 const next=WESDrafts.addVersion(draft,label.trim()||(window.WESLocale?.pair('未命名版本','Untitled version')||'未命名版本'),uid(),now());
 lib.drafts[lib.drafts.indexOf(draft)]=next;
 dirty=true;
 renderLibrary();
 if(persist())notifyVersionSaved(next);
});
$('restoreVersion').onclick=guard(()=>{if(!pendingGuard())return;capture();const d=active(),id=$('versionList').value;if(!id)return;if(!confirm('恢复该版本？当前内容将先创建一个恢复前备份。'))return;const next=WESDrafts.restoreVersion(d,id,uid(),now(),window.WESLocale?.pair('恢复前备份','Before restore')||'恢复前备份');next.state.assetAnchors=WESAnchorLedger.historical(d.state,next.state);WESDrafts.state(next.state);lib.drafts[lib.drafts.indexOf(d)]=next;if(loadDraft(next.id)){notifyVersionSaved(next);document.dispatchEvent(new Event('wes-version-restored'));}});
function draftLibraryBackup(){capture();return JSON.stringify(WESDrafts.library(lib),null,2)}
$('exportLibrary').onclick=guard(()=>{if(!pendingGuard())return;save('wechat-drafts-'+now().slice(0,10)+'.json',draftLibraryBackup(),'application/json')});
$('importDraft').onclick=()=>{$('importFile').click()};
// Shared JSON import for the content dialog and the backup picker. The
// asynchronous read may outlive either picker; reject stale requests.
let jsonImportRevision=0;
async function importDraftJSON(file,isCurrent=()=>true){
 const rev=++jsonImportRevision,origin=lib.active,opener=document.querySelector('dialog[open]');
 const current=()=>rev===jsonImportRevision&&origin===lib.active&&isCurrent()&&document.querySelector('dialog[open]')===opener;
 const tr=(zh,en,fr)=>({zh,en,fr}[window.WESLocale?.language]||zh);
 if(!file||file.size>WESWorkspaceFolder.maxBytes)throw Error(tr('无文件或超过 72 MiB 备份上限。','Missing file or above the 72 MiB backup limit.','Fichier absent ou au-delà de 72 Mio.'));
 const text=await file.text();
 if(!current())return false;
 let parsed;try{parsed=JSON.parse(text)}catch{throw Error(tr('JSON 无法解析。','Invalid JSON.','JSON non valide.'))}
 const kind=WESDrafts.backupKind(parsed);
 if(kind==='workspace'||kind==='verification'){
  if(!window.WESReviewWorkspaceBackup?.(file,parsed,opener))throw Error(tr('请先关闭当前窗口，再打开工作区备份与恢复。','Close the current dialog, then open Workspace backup and restore.','Fermez la fenêtre, puis ouvrez Sauvegarde et restauration.'));
  return false; // Preflight only. No draft has been imported.
 }
 const x=WESDrafts.parseImport(text);
 const items=x.kind==='snapshot'?[{name:x.state.title||'Imported draft',state:x.state,versions:[]}]:x.kind==='draft'?[x.draft]:x.drafts;
 if(!items.length)throw Error(tr('备份无草稿','Backup contains no drafts','Aucun brouillon dans la sauvegarde'));
 if(lib.drafts.length+items.length>WESDrafts.MAX_DRAFTS)throw Error(tr('导入后超过 100 篇上限','Import exceeds the 100-draft limit','Limite de 100 brouillons dépassée'));
 const migration=x.kind==='v01'?tr('v0.1 迁移：保留正文、标题、摘要、锁定与区块样式；多行色块按行拆分，空段视觉间距可能变化，请核对。\n','v0.1 migration: source text and supported styles retained. Review block spacing.\n','Migration v0.1 : texte et styles pris en charge conservés. Vérifiez les espacements.\n'):'';
 const partial=tr('\n\n这是草稿 JSON，不含图片原文件或完整工作区设置；单图定位需重新安排，图集可能需要补图。完整恢复请使用统一工作区备份。','\n\nDraft JSON does not contain original images or all workspace settings; standalone image placement needs rearranging and galleries may need repair. For full recovery, use a workspace backup.','\n\nCe JSON de brouillons ne contient pas les images originales ni tous les réglages ; les images simples sont à repositionner et les galeries peuvent nécessiter une réparation. Utilisez une sauvegarde de l’espace pour la restauration complète.');
 if(!confirm(migration+tr('导入 '+items.length+' 篇草稿为独立副本，不覆盖现有草稿？','Import '+items.length+' draft(s) as separate copies without replacing existing drafts?','Importer '+items.length+' brouillon(s) en copies distinctes, sans remplacer les brouillons existants ?')+partial))return false;
 if(!current()||!pendingGuard())return false;
 // Build and validate every copy before changing the library.
 const built=items.map(d=>{
  const r=WESDrafts.makeDraft(('导入 · '+d.name).slice(0,150),d.state,uid(),now());
  r.versions=WESDrafts.copy(d.versions);if(d.mediaPlan)r.mediaPlan=WESDrafts.copy(d.mediaPlan);
  delete r.state.assetAnchors;for(const v of r.versions)delete v.state.assetAnchors;
  return migrateIds({schema:7,active:r.id,drafts:[r]}).drafts[0];
 });
 capture();
 lib.drafts.unshift(...built);dirty=true;loadDraft(built[0].id);
 return true;
}
$('importFile').onchange=async()=>{const f=$('importFile').files[0];$('importFile').value='';if(!f)return;try{await importDraftJSON(f)}catch(e){draftStatus('导入失败：'+e.message+'。现有草稿未被替换。','danger')}};

window.addEventListener('storage',e=>{
 const key=WESScope.id?WESScope.key(WESScope.id):'layvello.v1.'+WESDrafts.KEY;
 if(draftLibraryReadFailed||(e.key!==key&&e.key!==null))return;
 if(e.key!==null){
  try{if(storage.getItem(WESDrafts.KEY)===lastRaw)return;}catch{/* The scoped record may have been removed. */}
 }
 blocked=true;
 problem='其他窗口或浏览器清理已修改草稿库';
 draftStatus('停止自动保存：'+problem+'。请备份后重新打开。','danger');
});
window.addEventListener('pagehide',()=>{if(dirty)persist()});window.addEventListener('beforeunload',e=>{const pending=window.WESE1b?.isComposing()||hasUnappliedParagraph();if(dirty)persist();if(pending||dirty){e.preventDefault();e.returnValue=''}});
// Initialize without overwriting a corrupt store or a storage access denial.
try{storage=WESScope.storage;lastRaw=storage.getItem(WESDrafts.KEY);if(lastRaw!==null){const old=WESDrafts.library(JSON.parse(lastRaw));lib=migrateIds(old);if(JSON.stringify(old)!==JSON.stringify(lib))dirty=true;}}catch(e){draftLibraryReadFailed=blocked=true;problem='无法读取已有本地数据：'+e.message;lib=WESDrafts.empty()}
if(!lib.drafts.length){
 let language;try{language=WESScope.storage.getItem(WES_UI_LANGUAGE_KEY)}catch{}
 const {name,title,digest,body}=WESSampleArticles.article(language);
 newRecord(name,{...snapshot(),title,digest,body,selected:0,blockIds:body.split('\n').map(()=>uid())});lib.active=lib.drafts[0].id;
}
if(!active())lib.active=lib.drafts[0].id;
history=[];future=[];restore(WESDrafts.copy(active().state));renderLibrary();if(dirty)persist();else draftStatus('已读取本地草稿 · '+lib.drafts.length+' 篇');
