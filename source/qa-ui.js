// Session-only publication QA; never modify the persisted draft schema.
let qaChecks={},qaId=null,qaSignature=null,qaMode='standard',qaManualMode=false;
const qaTr=(zh,en,fr)=>({zh,en,fr}[window.WESLocale?.language]||zh);
const qaIssueFrench={
 'Unresolved template fields':'Champs du modèle à renseigner',
 'Asset library not ready':'Médiathèque indisponible',
 'Missing linked images':'Images liées manquantes',
 'Unplaced images':'Images non placées',
 'Verify image rights':'Vérifier les droits des images',
 'Tiny images may fail WeChat parsing':'WeChat peut échouer à lire les très petites images',
};
function qaIssueText(issue){
 const [zh,en]=issue.split(' / ',2);
 if(!en)return issue;
 const [label,count]=en.split(': ',2),fr=qaIssueFrench[label];
 if(!fr)return issue;
 const suffix=count?` · ${count}`:'';
 return qaTr(zh+suffix,en,fr+suffix);
}
let qaStage='export';
function qaMedia(s){const assets=window.WESPreviewAssets?.()||[],available=!!window.WESVisualAssets?.available();const plan=window.WESDeliveryPlan?.forArticle(s,assets);return {signature:[available,WESQA.mediaSignature(assets),s.galleries||[]],summary:{available,missing:plan?.missing||0,unplaced:plan?.unplaced.length||0,tinyImages:plan?.placed.filter(a=>WESAssets.tinyImageRisk(a)).length||0,unknownRights:assets.filter(a=>a.rights==='unknown').length}};}
function qaRender(){
 const s=snapshot(),id=active()?.id||'',m=qaMedia(s);
 if(id!==qaId){qaId=id;qaSignature=null;qaManualMode=false;}
 if(!qaManualMode)qaMode=WESQA.recommendMode(s);
 $('qaArticleTitle').textContent=s.title;
 $('qaMode').value=qaMode;
 const sig=WESQA.signature(id,s,qaMode,m.signature);
 if(qaSignature!==sig){qaChecks={};qaSignature=sig;qaStage='export';}
 const pending=$('paraText').value!==(WES.bodyLines(s.body)[selected]??'');
 let renderValid=false;try{if(s.metrics?.length)WESNativeMetrics.check(s);renderValid=WES.validateRendered(WES.render(s.body,s.template,s.roles,s.marks,s.style,s.inlineMarks||{}),document)}catch{}
 const result=WESQA.evaluate({state:s,mode:qaMode,checks:qaChecks,renderValid,pending,media:m.summary});
 const counts=`标题 ${result.counts.title}/64 · 摘要 ${result.counts.digest}/120 · 正文 ${result.counts.body} 字符（参考计数）`;
 $('qaCounts').textContent=window.WESLocale?.text(counts)||counts;
 const post=qaStage==='publish';$('qaDialogTitle').textContent=qaTr('发布前检查','Publication checks','Vérifications de publication');$('qaIntro').textContent=qaTr('自动检查与可选核对。正式发布前建议完成，工具不代表审批。','Automatic checks and optional review. Recommended before publication; not approval.','Contrôles automatiques et vérifications facultatives. Recommandés avant publication ; sans approbation.');
 $('qaProgress').textContent=result.blocks.length?qaTr(`发现 ${result.blocks.length} 项需处理问题`,` ${result.blocks.length} issue(s) to address`,`${result.blocks.length} problème(s) à traiter`):qaTr('自动检查未发现阻断问题，可复制','No automatic blockers; ready to copy','Aucun blocage automatique ; copie possible');
 $('qaProgress').dataset.statusKind=result.blocks.length?'danger':'success';$('qaMeter').max=result.total;$('qaMeter').value=result.checked;
 $('qaPreHeading').textContent=qaTr(`导出前人工核对（可选 · ${WESQA.PRE.length-result.exportMissing.length}/${WESQA.PRE.length}）`,`Optional review before export · ${WESQA.PRE.length-result.exportMissing.length}/${WESQA.PRE.length}`,`Vérification facultative avant export · ${WESQA.PRE.length-result.exportMissing.length}/${WESQA.PRE.length}`);
 $('qaPostSwitch').textContent=post?qaTr('返回导出前检查','Back to export checks','Retour aux contrôles avant export'):qaTr('已转移到微信？发布前核对','Transferred to WeChat? Review before publishing','Transféré vers WeChat ? Vérifier avant publication');
 $('qaPostPanel').hidden=!post;$('qaPreDetails').hidden=post;$('qaPostHeading').textContent=qaTr(`发布前人工核对（推荐 · ${WESQA.POST.length-result.publishMissing.length}/${WESQA.POST.length}）`,`Recommended review before publishing · ${WESQA.POST.length-result.publishMissing.length}/${WESQA.POST.length}`,`Vérification recommandée avant publication · ${WESQA.POST.length-result.publishMissing.length}/${WESQA.POST.length}`);$('qaAdvancedLabel').textContent=qaTr('更多选项与检查报告','More options & QA report','Options et rapport');$('qaCopy').textContent=qaTr('复制正文','Copy body','Copier le texte');$('qaSkip').textContent=qaTr('仍然复制草稿','Copy draft anyway','Copier le brouillon quand même');$('qaSkip').hidden=!result.blocks.length;
 $('qaIssues').replaceChildren();for(const [kind,issue] of [...result.blocks.map(x=>['block',x]),...result.warnings.filter(x=>!x.startsWith('Source Lock')).map(x=>['warning',x])]){const p=document.createElement('div');p.dataset.kind=kind;p.textContent=qaIssueText(issue);if(issue.startsWith(WESQA.TINY_IMAGE_WARNING)){const b=document.createElement('button');b.type='button';b.dataset.wesLiteral='';b.textContent=qaTr('查看兼容副本','View compatibility copies','Voir les copies de compatibilité');b.onclick=()=>{$('qaImageHandoff').open=true;$('imageDeliveryOrder').open=true;window.WESImageHandoffRefresh?.();$('imageDeliveryOrder').scrollIntoView({block:'nearest'});$('imageDeliveryOrder').querySelector('summary').focus({preventScroll:true})};p.append(' ',b)}$('qaIssues').append(p)}
 for(const [key] of WESQA.ITEMS){$('qa_'+key).checked=qaChecks[key]===true;}
 $('qaCopy').disabled=!result.exportReady;window.WESImageHandoffRefresh?.();return {state:s,mode:qaMode,checks:qaChecks,renderValid,pending,media:m.summary,result};
}
for(const phase of [WESQA.PRE,WESQA.POST]){const host=phase===WESQA.PRE?$('qaChecklist'):$('qaPostChecklist');for(const [key,label] of WESQA.ITEMS.filter(([k])=>phase.includes(k))){const l=document.createElement('label');l.className='qa-check';const c=document.createElement('input');c.type='checkbox';c.id='qa_'+key;l.append(c,document.createTextNode(' '+label));host.append(l);c.onchange=()=>{const val=c.checked;qaRender();qaChecks[key]=val;qaRender()};}}
$('qaPostSwitch').onclick=()=>{qaStage=qaStage==='publish'?'export':'publish';qaRender()};
$('uiLanguage').addEventListener('change',()=>qaRender());
$('qaMode').onchange=()=>{qaManualMode=true;qaMode=$('qaMode').value;qaRender()};
$('qaReset').onclick=()=>{qaChecks={};qaRender()};
const qaDialog=$('qaDialog');
$('qaClose').classList.add('wes-panel-close');
let qaOpener=null;
function openQA(opener,markers=false){if(qaDialog.open)return;qaOpener=opener;qaStage='export';$('qaPreDetails').open=false;$('qaAdvanced').open=false;const fallback=$('qaImageHandoff'),choice=$('qaImageMarkers');fallback.open=false;choice.checked=false;qaRender();if(markers&&!choice.disabled&&!fallback.hidden){fallback.open=true;choice.checked=true;}window.WESMediaReview?.('qa');$('qaActionStatus').textContent='';qaDialog.showModal();$('qaClose').focus();}
const qaSkipConfirm=$('qaSkipConfirm');
function closeQA(){if(qaSkipConfirm.open)qaSkipConfirm.close();if(qaDialog.open)qaDialog.close();}
function openSkipConfirm(){if(!qaDialog.open||qaSkipConfirm.open)return;qaSkipConfirm.showModal();$('qaSkipBack').focus();}
function closeSkipConfirm(){if(qaSkipConfirm.open)qaSkipConfirm.close();if(qaDialog.open)$('qaSkip').focus();}
qaSkipConfirm.addEventListener('cancel',e=>{e.preventDefault();closeSkipConfirm()});
qaDialog.addEventListener('close',()=>{
 if(qaSkipConfirm.open)qaSkipConfirm.close();
 if(!document.querySelector('dialog[open]')&&qaOpener?.isConnected)qaOpener.focus({preventScroll:true});
 qaOpener=null;
});
async function copyThroughQA(reviewed){
 $('qaActionStatus').textContent='';
 if(reviewed&&!qaRender().result.exportReady){$('qaActionStatus').textContent='自动检查发现需处理的问题。';return;}
 if(!pendingGuard()){$('qaActionStatus').textContent='复制已取消；请先完成未提交的文字修改或输入法组字。';return;}
 if(!update()){$('qaActionStatus').textContent='正文校验未通过，无法复制。请返回编辑器处理。';return;}
 if(!WES.assertLocked(locked,$('title').value,$('body').value,$('digest').value)||!WES.validateRendered(current,document)){$('qaActionStatus').textContent='正文校验未通过，无法复制。';return;}
 if(reviewed&&!qaRender().result.exportReady){$('qaActionStatus').textContent='自动检查发现需处理的问题。';return;}
 let payload;try{payload=await window.WESGalleryArticle($('qaImageMarkers').checked&&!$('qaImageHandoff').hidden?'markers':'embedded');}catch(e){$('qaActionStatus').textContent=$('status').textContent=e.message;return;}closeQA();copy(payload.html,payload.plain,false,'rich');
}
$('copy').onclick=()=>{if(!qaRender().result.exportReady){openQA($('copy'));return;}$('qaImageMarkers').checked=false;copyThroughQA(true)};$('navQA').onclick=()=>openQA($('navQA'));
$('qaClose').onclick=$('qaCancel').onclick=closeQA;
$('qaSkip').onclick=openSkipConfirm;$('qaSkipBack').onclick=closeSkipConfirm;
$('qaSkipProceed').onclick=()=>{if(!qaDialog.open||!qaSkipConfirm.open)return;closeSkipConfirm();copyThroughQA(false)};$('qaCopy').onclick=()=>copyThroughQA(true);
// Keep global document shortcuts out of the modal; native input undo remains available.
document.addEventListener('keydown',e=>{if(!qaDialog.open||!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();if(!['s','o','z','y','b','i','u'].includes(k))return;e.stopImmediatePropagation();if(['s','o'].includes(k)||!e.target.matches('input,textarea,select'))e.preventDefault();},true);

$('qaReport').onclick=()=>{const q=qaRender();save('wechat-publication-qa.json',JSON.stringify(WESQA.report({...q,draftName:active()?.name||'',created:now()}),null,2),'application/json')};
$('qaCopyMeta').onclick=()=>{const q=qaRender();const s=q.state;copy(null,`标题：${s.title}\n摘要：${s.digest}\n排版：${WES.presets[s.template].name}\n导出前 QA：${q.result.exportReviewed?'人工核对完成':q.result.exportReady?'自动检查无阻断（人工核对可选）':'存在需处理问题'}\n发布前 QA：${q.result.publishReady?'本地确认完成':'未完成'}（非发布批准）`)};
// Explicit refresh hooks run after all mutations (including history, template and draft switch).
window.WESQARefresh=qaRender;
window.WESQAReset=()=>{qaChecks={};qaSignature=null;qaRender()};
$('paraText').addEventListener('input',qaRender);
qaRender();
