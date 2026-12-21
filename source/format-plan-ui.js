/* Preview in a detached WES document. Body inheritance also permits verified, selected paragraph size deletions. */
(()=>{
  const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
  const el=(tag,id,parent)=>{
    const node=document.createElement(tag);
    if(id)node.id=id;
    if(tag==='button')node.type='button';
    parent.append(node);return node;
  };
  const more=$('moreMenu');
  const launch=el('button','formatPlanOpen',more.querySelector('.menu'));
  launch.dataset.wesLiteral='';
  launch.className='menu-labeled';
  launch.append(WESIcons.create('sliders',17));
  const launchText=el('span','',launch);
  launch.setAttribute('aria-keyshortcuts','Control+Alt+K Meta+Alt+K');
  more.querySelector('.wes-command-overflow').after(launch);
  const guideLaunch=$('formatGuideOpen');
  guideLaunch.setAttribute('aria-haspopup','dialog');
  guideLaunch.setAttribute('aria-controls','formatPlan');
  guideLaunch.append(WESIcons.create('styleAssistant',19));
  const guideLaunchText=el('span','',guideLaunch);
  guideLaunch.setAttribute('aria-keyshortcuts','Control+Alt+J Meta+Alt+J');
  const mode=WESAssistantPreferences.mount({el,tr,editor:$('wesSettingsSection-editor'),settings:$('wesSettings'),
    storage:typeof WESScope==='undefined'?null:WESScope.storage});
  const dialog=el('dialog','formatPlan',document.body);
  dialog.dataset.wesLiteral='';
  dialog.setAttribute('aria-labelledby','fpTitle');
  const header=el('div','fpHeader',dialog),title=el('h2','fpTitle',header),local=el('span','fpLocal',header);
  const full=el('span','fpFull',local),compact=el('span','fpCompact',local);
  const scopeDock=el('div','fpScopeDock',header);scopeDock.hidden=true;
  const close=el('button','fpClose',header);close.append(WESIcons.create('close',17));
  const grid=el('div','fpGrid',dialog),view=el('section','fpView',grid);
  const desc=el('div','fpDesc',view),facts=el('div','fpFacts',view),paper=el('div','fpPaper',view);
  facts.hidden=true;facts.setAttribute('aria-live','polite');
  paper.setAttribute('aria-labelledby',desc.id);paper.setAttribute('role','region');
  paper.tabIndex=0;
  const adjustment=el('section','fpAdjustPane',grid),form=el('form','fpForm',adjustment);
  const field=(tag,id)=>{
    const l=el('label','',form);l.htmlFor=id;
    const c=el(tag,id,form);
    return [l,c];
  };
  const [scopeLabel,scope]=field('select','fpScope');
  const [promptLabel,input]=field('textarea','fpInput');
  // Move the existing field so the scope never diverges from the preview.
  function dockScope(on){
    scopeDock.hidden=!on;
    if(on){
      scope.setAttribute('form',form.id);
      scopeDock.append(scopeLabel,scope);
    }else{
      scope.removeAttribute('form');
      form.insertBefore(scopeLabel,promptLabel);
      form.insertBefore(scope,promptLabel);
    }
  }
  input.rows=2;input.autocomplete='off';input.spellcheck=false;
  const issueBox=el('div','fpIssue',form),excerpt=el('div','fpIssueText',issueBox);
  const issueWhy=el('div','fpIssueWhy',issueBox);
  issueBox.hidden=true;
  const examples=el('div','fpExamples',form),help=el('p','fpHelp',form);
  input.setAttribute('aria-describedby',help.id);
  const opt=el('label','fpOpt',form),overwrite=el('input','fpOverwrite',opt),optText=el('span','',opt);
  const pinOpt=el('label','fpPinOpt',form),pin=el('input','fpPin',pinOpt),pinText=el('span','',pinOpt);
  pin.type=overwrite.type='checkbox';
  const optHelp=el('small','fpOptHelp',opt),pinHelp=el('small','fpPinHelp',pinOpt);
  for(const [field,label,help] of [[overwrite,optText,optHelp],[pin,pinText,pinHelp]]){
    label.id=field.id+'Label';
    field.setAttribute('aria-labelledby',label.id);
    field.setAttribute('aria-describedby',help.id);
  }
  const footer=el('div','fpFooter',dialog);
  const progress=el('div','fpProgress',footer);
  progress.setAttribute('role','status');progress.setAttribute('aria-atomic','true');
  const icon=el('span','fpIcon',progress);icon.setAttribute('aria-hidden','true');
  const copy=el('div','fpCopy',progress),stateTitle=el('strong','fpState',copy),hint=el('span','fpHint',copy);
  const actions=el('div','fpActions',footer),cancel=el('button','fpCancel',actions);
  const go=el('button','fpRun',actions),stop=el('button','fpStop',actions),apply=el('button','fpApply',actions);
  const advance=el('button','fpNextStep',actions);
  advance.hidden=advance.disabled=true;
  actions.insertBefore(advance,stop);
  advance.setAttribute('aria-controls',paper.id);
  let releaseStep=null;
  go.type='submit';go.setAttribute('form',form.id);
  for(const button of [go,stop,apply])button.setAttribute('aria-controls',paper.id);
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const selectedIds=()=>(WESMulti.active()?WESMulti.indices():[]).map(i=>stableIds[i]);
  let base=null,request=null,candidate=null,origin=null;
  let guided=false,panel=null,audit=null;
  const auditKinds={
    color:{matches:text=>WESGuidedFormat.matchesColor(text),report:doc=>WESGuidedSelection.auditColors(doc)},
    line:{matches:text=>WESGuidedFormat.matchesLine(text),report:doc=>WESGuidedSelection.auditLineRepair(doc)},
    gap:{matches:text=>WESGuidedFormat.matchesGap(text),report:doc=>WESGuidedSelection.auditGapRepair(doc)},
    align:{matches:text=>WESGuidedFormat.matchesAlign(text),report:doc=>WESGuidedSelection.auditAlignment(doc)}
  };
  const metricAudit=()=>Object.hasOwn(auditKinds,audit?.report?.type);
  const repairAudit=()=>['align','line','gap'].includes(audit?.report?.type);
  const readOnlyAudit=()=>metricAudit()&&!repairAudit();
  const matchesReadOnly=text=>auditKinds[audit?.report?.type]?.matches(text)===true;
  const choiceKey=()=>audit?.report?JSON.stringify(['audit',audit.report.type||'size',audit.following,audit.selected()]):guided?panel.serialize():'';
  function guideChange(){
    audit?.clear();
    overwrite.checked=false;
    if(dialog.dataset.phase!=='idle')reset();
  }
  function labels(){
    guideLaunchText.textContent=tr('排版助手','Style assistant','Assistant de mise en forme');
    guideLaunch.title=guideLaunchText.textContent+' · Ctrl + Alt + J';
    guideLaunch.setAttribute('aria-label',guideLaunchText.textContent);
    guideLaunch.dataset.wesTooltip=guideLaunch.title;
    mode.labels();
    const label=tr('一句话排版','Quick formatting','Mise en forme express');
    launchText.textContent=label;title.textContent=label;
    launch.title=label+' · Ctrl + Alt + K';
    full.textContent=tr('本地规则','Local rules','Règles locales');
    compact.textContent=tr('本地','Local','Local');
    local.title=tr('仅使用本地排版规则','Uses local formatting rules','Règles de mise en forme locales');
    close.title=tr('关闭','Close','Fermer');close.setAttribute('aria-label',close.title);
    scopeLabel.textContent=tr('应用范围','Scope','Portée');
    promptLabel.textContent=tr('排版指令','Formatting instructions','Consignes');
    help.textContent=tr('用逗号或 Shift+Enter 分隔，最多 160 字符。支持 10–48 px、蓝色、深灰、绿色、#RRGGBB、加粗、斜体、下划线。',
      'Use commas or Shift+Enter (160 characters max). Try 10–48 px, blue, dark gray, green, #RRGGBB, bold, italic or underline.',
      'Virgules ou Maj+Entrée (160 caractères max.). Utilisez 10–48 px, bleu, gris foncé, vert, #RRGGBB, gras, italique ou souligné.');
    optText.textContent=tr('覆盖不同的局部格式','Replace conflicting local styles','Remplacer les styles locaux différents');
    optHelp.textContent=tr('例如输入 18 px 时，也会替换手动设置的 20 px。',
      'For example, 18 px will replace a size of 20 px set by hand.',
      'Par exemple, 18 px remplacera aussi une taille de 20 px définie manuellement.');
    pinText.textContent=tr('固定已匹配的格式','Pin matching styles','Fixer les styles déjà identiques');
    pinHelp.textContent=tr('例如固定 18 px 后，全局字号变了，这里仍是 18 px。',
      'A pinned size of 18 px stays at 18 px when the global size changes.',
      'Une taille fixée à 18 px reste à 18 px si la taille globale change.');
    go.textContent=tr('预览','Preview','Aperçu');
    stop.textContent=tr('停止','Stop','Arrêter');
    cancel.textContent=tr('取消','Cancel','Annuler');
    apply.textContent=tr('采用排版','Apply','Appliquer');
    examples.replaceChildren();
    for(const text of [tr('18号，蓝色，加粗','18 px, blue, bold','18 px, bleu, gras'),
      tr('16号，深灰，斜体','16 px, dark gray, italic','16 px, gris foncé, italique')]){
      const b=el('button','',examples);b.textContent=text;
      b.onclick=()=>{input.value=text;run()};
    }
    input.placeholder=examples.firstChild.textContent;
  }
  function busy(){
    return !active()||imageHistoryBusy||WESE1b.isComposing()||hasUnappliedParagraph()||
      !WESVisualAssets.available()||selected<0;
  }
  function currentBase(){
    // The editor replaces last on selection, checkpoint and restore, even after a round trip.
    return base&&base.revision===last&&!busy()&&active().id===base.id&&equal(selectedIds(),base.ids)&&equal(snapshot(),base.state);
  }
  function targets(){
    if(guided&&dialog.dataset.bodySize==='yes'){
      const rows=WESGuidedSelection.bodyTargets(base.doc,dialog.dataset.skipSized==='yes'),excluded=panel.readExcluded();
      if(excluded===null)return rows;
      if(!excluded.length)return [];
      const kept=new Set(excluded);
      return rows.filter(b=>!kept.has(b.id));
    }
    return WESFormattingScope.targets(base.doc,scope.value,base.doc.selectedId,base.ids);
  }
  // Only Locate supplies a spot. Tint the detached paper behind the glyphs;
  // the persistent dashed outline and the original article stay untouched.
  let locatePulse=null;
  function stopLocatePulse(){
    locatePulse?.cancel();
    locatePulse=null;
  }
  WESMotion.onChange(()=>{if(WESMotion.reduced())stopLocatePulse()});
  function cueLocation(node){
    if(WESMotion.reduced()||!node.animate)return;
    const tone=(typeof getComputedStyle==='function'?getComputedStyle(document.documentElement).getPropertyValue('--wes-chrome-focus').trim():'')||'#477ea4';
    const hex=/^#[0-9a-f]{6}$/i.test(tone)?tone:'#477ea4';
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',');
    const veil=(wash,edge)=>`inset 0 0 0 100vmax rgba(${rgb},${wash}), 0 0 0 3px rgba(${rgb},${edge})`;
    const clearShadow=veil(0,0);
    try{
      const pulse=node.animate([
        {boxShadow:clearShadow,easing:'ease-out'},
        {boxShadow:veil(.16,.22),offset:.18,easing:'ease-in-out'},
        {boxShadow:clearShadow}
      ],{duration:800,iterations:1,fill:'none'});
      locatePulse=pulse;
      pulse.onfinish=()=>{if(locatePulse===pulse)locatePulse=null};
    }catch{ /* The static marker still works without animation support. */ }
  }
  function paint(doc,result=null,spot=null){
    const rendered=WESE1.render(doc);
    if(!WES.validateRendered(rendered,document))throw Error('integrity');
    const template=document.createElement('template');template.innerHTML=rendered.html;
    for(const link of template.content.querySelectorAll('a'))link.removeAttribute('href');
    const wanted=new Set(result?result.changedIds:spot?[spot.id]:audit?.report?audit.rows.map(r=>r.id):targets().map(b=>b.id));
    const nodes=rendered.advanced?template.content.querySelectorAll('[data-wes-line]'):template.content.children;
    const lines=doc.blocks.filter(b=>b.text.length);
    let first=null;
    Array.from(nodes).forEach((node,i)=>{
      if(wanted.has(lines[i]?.id)){node.classList.add('fp-target');first??=node;}
    });
    paper.replaceChildren(template.content);
    if(first)paper.scrollTop+=first.getBoundingClientRect().top-paper.getBoundingClientRect().top-20;
    // Advanced lines wrap an opaque section. Pulse inside that background.
    if(spot&&first)cueLocation(first.querySelector('p')||first);
    const n=wanted.size;
    if(!result&&audit?.report){
      desc.textContent=spot?tr('原稿 · 第 '+spot.line+' 行','Draft · Line '+spot.line,'Brouillon · Ligne '+spot.line):
        audit.report.type==='color'?tr('字色待复核 · '+n,'Colors to review · '+n,'Couleurs à vérifier · '+n):
        audit.report.type==='line'?tr('行距待复核 · '+n,'Line spacing to review · '+n,'Interlignes à vérifier · '+n):
        audit.report.type==='gap'?tr('段距待复核 · '+n,'Paragraph spacing to review · '+n,'Espacements à vérifier · '+n):
        audit.report.type==='align'?tr('对齐待复核 · '+n,'Alignments to review · '+n,'Alignements à vérifier · '+n):
        tr('正文待检查 · '+n,'Body sizes to review · '+n,'Tailles à vérifier · '+n);
    }else if(result){
      const total=result.targetCount;
      desc.textContent=tr(`范围共 ${total} 段 · 将修改 ${n} 段`,
        `Preview · ${n} of ${total} will change`,
        `Aperçu · ${n} sur ${total} à modifier`);
    }else{
      desc.textContent=tr(`当前效果 · 范围共 ${n} 段`,`Current · ${n} paragraph${n===1?'':'s'}`,`Actuel · ${n} paragraphe${n===1?'':'s'}`);
    }
  }
  // Read only. Inspect local values on visible text, excluding separator characters.
  // An inline value takes precedence over a paragraph setting for its own span.
  function hasConflict(block,{key,value}){
    const local=block.style||{},row=local.tableRow;
    const field=key==='color'?'ink':key;
    const conflict=Object.hasOwn(local,field)&&local[field]!==value;
    const spans=(key==='bold'?block.marks:block.inline?.[key])||[];
    if(!conflict&&!spans.length)return false;
    let start=0,i=0;
    for(const [cell,end] of [...(row?.cuts||[]),block.text.length].entries()){
      const different=conflict&&!(key==='bold'&&row?.headers[cell]);
      let cursor=start;
      while(i<spans.length&&spans[i][1]<=start)i++;
      for(let j=i;j<spans.length&&spans[j][0]<end;j++){
        const [a,z,raw]=spans[j];
        if(different&&cursor<a)return true;
        if((key==='bold'?true:raw)!==value&&Math.max(a,start)<Math.min(z,end))return true;
        cursor=Math.max(cursor,z);
      }
      if(different&&cursor<end)return true;
      start=end+3;
    }
    return false;
  }
  function styleLabels(){
    return {size:tr('字号','Size','Taille'),color:tr('颜色','Color','Couleur'),bold:tr('加粗','Bold','Gras'),
      italic:tr('斜体','Italic','Italique'),underline:tr('下划线','Underline','Souligné')};
  }
  function review(next,steps,replace){
    const labels=styleLabels();
    const wanted=new Set(targets().map(b=>b.id));
    const changed=new Set(),conflicts=new Set();
    let count=0;
    const ranges=(b,key)=>key==='bold'?b.marks:b.inline?.[key];
    base.doc.blocks.forEach((b,i)=>{
      if(!wanted.has(b.id))return;
      let hit=false;
      for(const step of steps){
        const k=step.key;
        if(!changed.has(k)&&!equal(ranges(b,k),ranges(next.blocks[i],k)))changed.add(k);
        if(hasConflict(b,step)){conflicts.add(k);hit=true;}
      }
      if(hit)count++;
    });
    const list=set=>steps.filter(s=>set.has(s.key)).map(s=>labels[s.key]).join(tr('、',', ', ', '));
    const fields=list(conflicts);
    const note=!count?'':replace?
      tr(`将覆盖 ${count} 段的局部格式（${fields}）。`,`Will replace local styles in ${count} paragraph${count===1?'':'s'} · ${fields}`,`Remplacement dans ${count} paragraphe${count===1?'':'s'} · ${fields}`):
      tr(`${count} 段中有文字受已有格式保护（${fields}）。`,`Local styles kept in ${count} paragraph${count===1?'':'s'} · ${fields}`,`Styles conservés dans ${count} paragraphe${count===1?'':'s'} · ${fields}`);
    return {note,fields:list(changed)};
  }
  function feedback(state,message=''){
    const [glyph,label]={
      lineAudit:['previewEye',tr('正文行距检查','Body line spacing','Interligne du texte')],
      gapAudit:['previewEye',tr('正文段距检查','Body paragraph spacing','Espacement des paragraphes')],
      alignAudit:['previewEye',tr('正文对齐检查','Body alignment','Alignement du texte')],
      colorAudit:['previewEye',tr('正文字色检查','Body text colors','Couleurs du texte')],
      audit:['previewEye',tr('正文字号检查','Body font sizes','Taille du corps du texte')],
      idle:['previewEye',tr('文字预览','Text preview','Aperçu du texte')],
      clarify:['sliders',tr('还需选择参数','Choose settings','Précisez les réglages')],
      conflict:['alert',tr('已保留局部格式','Local styles kept','Styles locaux conservés')],
      step:['previewEye',tr('分步预览','Step preview','Aperçu par étape')],
      pending:['history',tr('正在排版','Formatting','Mise en forme en cours')],
      edit:['sliders',tr('调整排版','Edit settings','Ajuster les réglages')],
      stopped:['close',tr('已停止','Stopped','Interrompu')],
      timeout:['restoreCycle',tr('预览超时','Preview timed out','Délai dépassé')],
      error:['alert',tr('无法预览','Cannot preview','Aperçu indisponible')],
      unchanged:['previewEye',tr('无需修改','No changes','Aucun changement')],
      ready:['checkmark',tr('待采用','Ready to apply','Prêt à appliquer')]
    }[state];
    const pending=state==='pending',ready=state==='ready',retry=state==='timeout';
    dialog.dataset.phase=state;
    paper.setAttribute('aria-busy',String(pending));
    progress.toggleAttribute('data-error',state==='error'||retry);
    icon.replaceChildren(WESIcons.create(glyph,17));
    stateTitle.textContent=label;
    hint.textContent=message||tr('采用后可一次撤销。','Undo all changes in one step.','Annulation en une seule fois.');
    go.textContent=retry?tr('重试','Retry','Réessayer'):tr('预览','Preview','Aperçu');
    if(guided&&['idle','clarify'].includes(state))go.textContent=tr('继续','Continue','Continuer');
    const paused=state==='step';
    advance.hidden=advance.disabled=!paused;
    advance.textContent=tr('下一步','Next step','Étape suivante');
    cancel.hidden=paused||(guided&&ready);
    stop.textContent=guided&&ready?tr('返回调整','Back to edit','Ajuster'):tr('停止','Stop','Arrêter');
    go.hidden=paused||pending||(guided&&ready);go.disabled=paused||pending||ready;
    if(audit?.report){
      go.disabled=go.disabled||!audit.selected().length;
      if(!retry)go.textContent=tr('预览所选','Preview selected','Aperçu de la sélection');
    }
    const repairPicked=repairAudit()&&audit.selected().length>0;
    dialog.dataset.repairPicked=repairPicked?'yes':'no';
    apply.hidden=readOnlyAudit()||(repairAudit()&&!ready);
    if(readOnlyAudit()||(repairAudit()&&!repairPicked))go.hidden=true;
    stop.hidden=stop.disabled=!paused&&!pending&&!(guided&&ready);
    apply.disabled=!ready;
    go.classList.toggle('primary',!ready);
    apply.classList.toggle('primary',ready);
  }
  function clear(msg='',state='idle'){
    stopLocatePulse();
    issueBox.hidden=true;excerpt.replaceChildren();issueWhy.textContent='';
    input.removeAttribute('aria-invalid');input.setAttribute('aria-describedby',help.id);
    const previous=request;
    request=null;candidate=null;previous?.abort();
    releaseStep?.(false);
    feedback(state,msg);
  }
  function error(msg){clear(msg,'error');}
  function reset(){
    clear();
    try{paint(base.doc)}catch{error(tr('此稿件暂不支持预览。','Preview unavailable for this draft.','Aperçu indisponible pour ce brouillon.'))}
  }
  const stale=()=>error(tr('稿件或选区已变化，请重新打开。','Draft or selection changed. Reopen this panel.','Le brouillon ou la sélection a changé. Rouvrez ce panneau.'));
  // Only explain rejected input. The original parser remains the sole authority
  // for what the editor can preview. Offsets refer to unnormalized user text.
  function highlight(start,end,message){
    const value=input.value;
    if(start>=end||start<0||end>value.length)return;
    const edge=(offset,dir)=>/[\uDC00-\uDFFF]/.test(value[offset])?offset+dir:offset;
    const a=edge(Math.max(0,start-26),-1),z=edge(Math.min(end,start+80),1);
    const b=edge(Math.min(value.length,z+26),1);
    excerpt.replaceChildren();
    el('span','',excerpt).textContent=(a?'…':'')+value.slice(a,start);
    el('mark','',excerpt).textContent=value.slice(start,z)+(end>z?'…':'');
    if(z===end)el('span','',excerpt).textContent=value.slice(z,b)+(b<value.length?'…':'');
    issueWhy.textContent=message;
    issueBox.hidden=false;
    input.setAttribute('aria-invalid','true');
    input.setAttribute('aria-describedby',issueBox.id+' '+hint.id);
    input.focus({preventScroll:true});
    input.setSelectionRange(start,end);
    issueBox.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  function showGuidedIssue(check){
    const {start,end,kind}=check.issue;
    const reason={
      boundary:tr('此操作超出文字排版范围。','Outside text formatting.','Hors du champ de la mise en forme.'),
      conflict:tr('此处重复设置了同一属性。','This setting is repeated.','Ce réglage est en double.'),
      size:tr('字号应为 10–48 px 的整数。','Use a whole size from 10 to 48 px.','Utilisez une taille entière de 10 à 48 px.'),
      color:tr('请使用六位色值，例如 #245FA7。','Use six hex digits, e.g. #245FA7.','Utilisez six chiffres hexadécimaux, par exemple #245FA7.'),
      separator:tr('此处缺少指令，请删除多余的分隔符。','Missing item. Remove the extra separator.','Élément manquant. Retirez le séparateur.'),
      length:tr('超出 160 字符上限，原输入已保留。','Over the 160 character limit. Input preserved.','Limite de 160 caractères dépassée. Texte conservé.'),
      unknown:tr('未识别这部分，请改写或用逗号分开。','Unrecognized phrase. Reword or separate with a comma.','Passage non reconnu. Reformulez ou ajoutez une virgule.')
    }[kind]||check.message;
    highlight(start,end,reason);
  }
  function showIssue(message,start,end){
    reset();error(message);
    if(start<end)return highlight(start,end,message);
    input.setAttribute('aria-invalid','true');
    input.setAttribute('aria-describedby',hint.id+' '+help.id);
    input.focus({preventScroll:true});
    input.setSelectionRange(start,end);
    input.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  function explain(text){
    if(text.length>160){
      const cut=/[\uD800-\uDBFF]/.test(text[159])?159:160;
      return showIssue(tr('最多 160 个字符。请缩短指令，输入已完整保留。',
        'Limit of 160 characters. Shorten the text. Nothing was cut.',
        '160 caractères maximum. Texte conservé en entier, à raccourcir.'),cut,text.length);
    }
    if(!text.trim())return showIssue(tr('请输入排版指令，例如「18号，蓝色」。',
      'Enter a command such as “18 px, blue”.','Saisissez une consigne, par exemple « 18 px, bleu ».'),0,0);
    const seen=new Map();
    const parts=text.trim().split(/[,;、\n，；﹐﹑﹔︐︑︔]/u);
    let at=text.length-text.trimStart().length;
    for(const [i,raw] of parts.entries()){
      const n=i+1,last=n===parts.length;
      const token=raw.trim(),a=at+raw.length-raw.trimStart().length;
      const issue=msg=>showIssue(msg,a,a+token.length);
      if(!token){
        const x=last?at-1:at+raw.length;
        return showIssue(tr('第 '+n+' 项为空。请删除多余的分隔符。',
          'Item '+n+' is empty. Remove the extra separator.',
          'Élément '+n+' vide. Supprimez le séparateur en trop.'),x,x+1);
      }
      const clean=token.normalize('NFKC');
      if(!last&&/[。.！!]$/.test(clean))return issue(tr('第 '+n+' 项末尾有多余标点。',
        'Remove the punctuation after item '+n+'.','Retirez la ponctuation après l’élément '+n+'.'));
      let step;
      try{[step]=WESFormatPlan.parse(token)}
      catch{
        if(/^#/.test(clean))return issue(tr('第 '+n+' 项颜色应为 #RRGGBB，例如 #245FA7。',
          'Item '+n+' needs #RRGGBB, e.g. #245FA7.','Élément '+n+' · utilisez #RRGGBB, par exemple #245FA7.'));
        if(/^(?:字号\s*)?[+-]?\d+(?:\.\d+)?\s*(?:号|px)?[。.!]?$/i.test(clean))return issue(tr(
          '第 '+n+' 项字号请用 10–48 的整数，例如 18 px。',
          'Item '+n+' needs a whole size of 10–48 px.',
          'Élément '+n+' · indiquez une taille entière de 10 à 48 px.'));
        return issue(tr('无法识别第 '+n+' 项。请核对拼写或用逗号分开。',
          'Unknown item '+n+'. Check spelling or add a comma.',
          'Élément '+n+' inconnu. Vérifiez l’orthographe ou ajoutez une virgule.'));
      }
      if(seen.has(step.key)){
        const first=seen.get(step.key);
        const label=styleLabels()[step.key];
        // Include the separator so Delete removes one complete duplicate.
        return showIssue(tr('第 '+first+'、'+n+' 项都设置了'+label+'，请只保留一项。',
          label+' · Items '+first+' and '+n+' overlap. Keep one.',
          label+' · Éléments '+first+' et '+n+' en double. Gardez-en un seul.'),at-1,at+raw.length);
      }
      seen.set(step.key,n);at+=raw.length+1;
    }
    showIssue(tr('请检查分隔符，每种格式只保留一项。',
      'Check separators and use each style once.','Vérifiez les séparateurs et ne gardez chaque style qu’une fois.'),0,text.length);
  }
  function auditChange(spot=null,force=false){
    if(!dialog.open||!audit?.report||!currentBase())return stale();
    if(metricAudit()&&!matchesReadOnly(input.value))return stale();
    const repaint=force||spot||dialog.dataset.phase!=='audit';
    clear();
    if(repaint)try{paint(base.doc,null,spot)}catch{return stale()}
    const {total}=audit.report,{rows,eligible}=audit,n=audit.selected().length;
    if(repairAudit()){
      const type=audit.report.type,line=type==='line',gap=type==='gap';
      feedback(type+'Audit',!total?tr('没有可检查的普通正文。','No eligible body text.','Aucun paragraphe admissible.'):
        !rows.length?(gap?tr('所查正文段距均与基准一致。','All checked paragraph spacings match.','Tous les espacements vérifiés sont conformes.'):line?tr('所查正文行距均与基准一致。','All checked line spacings match.','Tous les interlignes vérifiés sont conformes.'):
          tr('所查正文对齐均与基准一致。','All checked alignments match.','Tous les alignements vérifiés sont conformes.')):
        !eligible?tr('差异仅供复核，原稿未变。','Review only. Draft unchanged.','À vérifier. Brouillon intact.'):
        !n?(gap?tr('分别选择需跟随正文的段前距或段后距。原稿未变。','Choose before or after spacing to follow body. Draft unchanged.','Choisissez les marges avant ou après à faire suivre au corps. Brouillon intact.'):line?tr('选择行距需跟随正文的段落。原稿未变。','Choose paragraphs to follow body line spacing. Draft unchanged.','Choisissez les paragraphes dont l’interligne doit suivre le corps. Brouillon intact.'):
          tr('选择需要跟随正文的段落。原稿未变。','Choose paragraphs to follow body alignment. Draft unchanged.','Choisissez les paragraphes à aligner sur le corps. Brouillon intact.')):
        (gap?tr('已选 '+n+' 项段距。预览后确认采用，原稿未变。',n+' margin fields selected. Preview before applying. Draft unchanged.',n+' marges sélectionnées. Prévisualisez puis confirmez. Brouillon intact.'):
          tr('已选 '+n+' 段。预览后再确认采用，原稿未变。',n+' selected. Preview before applying. Draft unchanged.',n+' sélectionné(s). Prévisualisez puis confirmez. Brouillon intact.')));
      if(spot){grid.scrollTop=0;paper.focus()}
      return;
    }
    if(readOnlyAudit()){
      const type=audit.report.type;
      feedback(type+'Audit',!total?tr('没有可检查的普通正文。','No eligible body text.','Aucun paragraphe admissible.'):
        !rows.length?({line:tr('所查正文行距均与基准一致。','All checked line spacings match.','Tous les interlignes vérifiés sont conformes.'),
          gap:tr('所查正文段距均与基准一致。','All checked paragraph spacings match.','Tous les espacements vérifiés sont conformes.'),
          align:tr('所查正文对齐均与基准一致。','All checked alignments match.','Tous les alignements vérifiés sont conformes.'),
          color:tr('所查正文字色均与基准一致。','All checked colors match.','Toutes les couleurs vérifiées sont conformes.')}[type]):
        tr('仅供复核。定位不会改稿。','Read only. Locate leaves the draft unchanged.','Lecture seule. Le repérage ne modifie rien.'));
      if(spot){grid.scrollTop=0;paper.focus()}
      return;
    }
    const message=!total?tr('没有可检查的正文。','No body paragraphs.','Aucun paragraphe de corps.'):
      !rows.length?tr('正文均符合基准。','All body sizes match.','Toutes les tailles correspondent.'):
      !eligible?tr('差异仅供复核，原稿未变。','Review only. Draft unchanged.','À vérifier. Brouillon intact.'):
      tr('已选 '+n+' 段，原稿未变。',n+' selected. Draft unchanged.',n+' sélectionné(s). Brouillon intact.');
    feedback('audit',message);
    if(spot){grid.scrollTop=0;paper.focus()}
  }
  // The intermediate view never owns an applicable candidate. Moving on is
  // explicit, and every reset releases the waiting task without adopting it.
  function waitForNext(){
    return new Promise(resolve=>{
      const finish=accepted=>{
        if(releaseStep!==finish)return;
        releaseStep=null;advance.onclick=null;advance.disabled=true;
        resolve(accepted);
      };
      releaseStep=finish;
      advance.onclick=()=>finish(true);
      advance.focus({preventScroll:true});
    });
  }
  function showSelectedLines(){
    const ids=new Set(base.ids),lines=[];
    for(const [index,block] of base.doc.blocks.entries()){
      if(ids.has(block.id))lines.push(index+1);
      if(lines.length===4)break;
    }
    const label=lines.join(', ')+(ids.size>lines.length?'…':'');
    desc.textContent+=' · '+tr('第 '+label+' 行','Lines '+label,'Lignes '+label);
  }
  function pairPatch(projected,changed,steps){
    const inline=structuredClone(base.state.inlineMarks||{}),wanted=new Set(base.ids);
    if(wanted.size!==base.ids.length||wanted.size<2)throw Error('selection');
    const positions=new Map(base.state.blockIds.map((id,i)=>[id,i]));
    for(const id of changed){
      const index=positions.get(id);
      if(index===undefined||!wanted.delete(id))throw Error('unexpected target');
      const raw=inline[index]||{};
      for(const {key:field} of steps){
        const ranges=projected.inlineMarks?.[index]?.[field];
        if(ranges&&!equal(ranges,base.doc.blocks[index].inline?.[field]))raw[field]=structuredClone(ranges);
      }
      inline[index]=raw;
    }
    const check=WESE1.project(WESE1.fromLegacy({...base.state,inlineMarks:inline,inlineVersion:1}));
    if(!equal(check,projected))throw Error('unexpected style change');
    return {marks:base.state.marks,inline};
  }
  async function run(){
    if(!dialog.open||!currentBase())return stale();
    const text=input.value;
    const auditKind=guided&&Object.values(auditKinds).find(kind=>kind.matches(text));
    const selectedMetric=guided&&repairAudit()&&matchesReadOnly(text)?audit.report.type:null;
    if(auditKind&&!selectedMetric){
      panel.reset();overwrite.checked=pin.checked=false;
      try{audit.open(auditKind.report(base.doc))}catch{audit.clear();return stale()}
      return auditChange(null,true);
    }
    if(guided&&metricAudit()&&!selectedMetric)return stale();
    if(guided&&WESSizeAudit.matches(text)&&!audit.report){
      panel.reset();overwrite.checked=pin.checked=false;
      try{audit.open(WESGuidedSelection.audit(base.doc))}catch{audit.clear();return stale()}
      return auditChange();
    }
    const selected=audit?.report?audit.selected():null;
    const following=!!selected&&audit.following;
    let steps,bodyOnly=false,excluded=null,skipSized=false;
    const choices=choiceKey();
    if(selected){
      if((!selectedMetric&&!WESSizeAudit.matches(text))||pin.checked||overwrite.checked)return stale();
      if(!selected.length)return auditChange();
      steps=selectedMetric?[{key:selectedMetric==='gap'?'gapFollow':selectedMetric==='line'?'lineFollow':'alignFollow',value:audit.report.baseline}]:
        following?[{key:'follow',value:audit.report.size}]:
        WESFormatPlan.validate([{key:'size',value:audit.report.size}]);
    }else if(guided){
      const check=panel.review();
      if(!check.steps){
        reset();feedback(check.kind,check.message);
        if(check.issue)showGuidedIssue(check);
        else (check.first||input).focus();
        return;
      }
      steps=check.steps;bodyOnly=!!check.bodyOnly;excluded=check.excluded;skipSized=!!check.skipSized;
    }else{
      try{steps=WESFormatPlan.parse(text)}catch{return explain(text)}
    }
    const pair=guided&&!selected&&!bodyOnly&&scope.value==='multi'&&steps.length===2&&
      steps.some(s=>s.key==='size')&&steps.some(s=>s.key==='color');
    if(pair){
      // Check the final typed size only after full request validation. Ignore hex
      // digits and retain original input offsets when normalization changes width.
      const normalized=text.normalize('NFKC');
      const typed=[...normalized.matchAll(/#[a-f\d]{6}|(\d{2})(?:\s*(号|px))?/giu)].filter(m=>m[1]).at(-1);
      if(typed&&typed[2]?.toLowerCase()!=='px'){
        const px=typed[1]+' px';
        const question=tr('你指的是 '+px+' 吗？请写明 px 后再预览。',
          'Do you mean '+px+'? Add px before previewing.',
          'Voulez-vous dire '+px+' ? Précisez px avant l’aperçu.');
        const start=normalized.length===text.length?typed.index:0;
        const end=normalized.length===text.length?start+typed[0].length:text.length;
        reset();feedback('clarify',question);highlight(start,end,question);return;
      }
    }
    const key=JSON.stringify([choices,text,scope.value,overwrite.checked,pin.checked]);
    if(request?.key===key)return;
    if(guided&&candidate)reset();
    clear();
    const job=WESFormatPlan.createAttempt(key,()=>{
      if(request!==job||!dialog.open)return;
      if(!currentBase())return stale();
      reset();
      feedback('timeout',tr('原稿未变，可重试或修改指令。',
        'Draft unchanged. Retry or edit the instructions.',
        'Brouillon intact. Réessayez ou modifiez les consignes.'));
    });
    request=job;
    const live=()=>request===job&&!job.signal.aborted&&dialog.open;
    try{
      const options={scope:scope.value,ids:base.ids,overwrite:overwrite.checked,pin:pin.checked,signal:job.signal};
      const current=()=>currentBase()&&choiceKey()===choices&&input.value===text&&scope.value===options.scope&&overwrite.checked===options.overwrite&&pin.checked===options.pin;
      feedback('pending',tr('可随时停止，原稿未变。','Stop at any time. Draft unchanged.','Arrêt possible à tout moment.'));
      const beforeStep=async(i,total)=>{
        await new Promise(resolve=>{
          const signal=job.signal;
          if(signal.aborted){resolve();return}
          let frame=null,timer=null,finished=false;
          const finish=()=>{
            if(finished)return;
            finished=true;
            if(frame!==null)cancelAnimationFrame(frame);
            if(timer!==null)clearTimeout(timer);
            signal.removeEventListener('abort',finish);
            resolve();
          };
          signal.addEventListener('abort',finish,{once:true});
          // Yield to painting when possible, but hidden or offscreen views may
          // not deliver a frame. The attempt's existing deadline still applies.
          timer=setTimeout(finish,80);
          frame=requestAnimationFrame(finish);
        });
        if(!live()||!current())return false;
        const {key,value}=steps[i];
        const label={gapFollow:tr('段距跟随正文','Follow body paragraph spacing','Suivre les marges du corps'),lineFollow:tr('行距跟随正文','Follow body line spacing','Suivre l’interligne du corps'),alignFollow:tr('对齐跟随正文','Follow body alignment','Suivre l’alignement du corps'),follow:tr('跟随正文','Follow body','Suivre le corps'),size:value+' px',color:value,bold:tr('加粗','Bold','Gras'),
          italic:tr('斜体','Italic','Italique'),underline:tr('下划线','Underline','Souligné')}[key];
        hint.textContent=(i+1)+' / '+total+' · '+label;
        return true;
      };
      const result=selectedMetric==='gap'?await WESSizeAudit.followGapSpacing(base.doc,selected,job.signal,beforeStep):
        selectedMetric==='line'?await WESSizeAudit.followLineSpacing(base.doc,selected,job.signal,beforeStep):
        selectedMetric==='align'?await WESSizeAudit.followAlignment(base.doc,selected,job.signal,beforeStep):
        bodyOnly?await WESGuidedSelection.bodyPreview(base.doc,steps,options,beforeStep,excluded,skipSized):
        following?await WESSizeAudit.follow(base.doc,selected,job.signal,beforeStep):
        selected?await WESSizeAudit.preview(base.doc,selected,steps,job.signal,beforeStep):guided?
        await WESFormatPlan.previewConfirmed(base.doc,steps,{status:'propose',actions:steps},options,beforeStep):
        await WESFormatPlan.preview(base.doc,steps,options,beforeStep);
      if(!live())return;
      if(!result||!current())return stale();
      const staged=pair&&result.status==='ready';
      // Preflight the complete command before displaying even the first change.
      const first=staged?await WESFormatPlan.preview(base.doc,[steps[0]],options):null;
      if(!live())return;
      if(!current())return stale();
      if(!job.accept())return;
      if(guided&&result.status!=='ready'){
        reset();
        if(result.status==='unchanged'){
          feedback('unchanged',tr('选定范围已符合指令。','The selection already matches.','La sélection correspond déjà.'));return;
        }
        if(['partial','protected'].includes(result.status)&&!options.overwrite){
          feedback('conflict',tr('未应用任何更改。如需替换局部样式，请勾选覆盖后重新预览。',
            'Nothing applied. To replace local styles, enable replacement and preview again.',
            'Aucune modification. Pour remplacer les styles locaux, cochez la case et relancez l’aperçu.'));
          const size=steps.find(s=>s.key==='size');
          if(!bodyOnly&&size&&result.unresolved.length===1&&result.unresolved[0].keys.join()==='size'){
            const draft=WESGuidedSelection.read(base.doc,scope.value,base.ids);
            if(draft.count===1&&draft.size){
              const diff=draft.size+' px → '+size.value+' px';
              hint.textContent=tr('已有局部字号 '+diff+'。如需替换，请勾选覆盖后重新预览。',
                'Local size '+diff+'. Enable replacement and preview again.',
                'Taille locale '+diff+'. Autorisez le remplacement et relancez l’aperçu.');
            }
          }
          overwrite.focus();return;
        }
        throw Error('incomplete');
      }
      if(staged){
        if(!first||first.unresolved.length)throw Error('invalid step');
        const show=step=>step.key==='size'?step.value+' px':step.value;
        const label=step=>styleLabels()[step.key]+' '+show(step);
        const count=options.ids.length;
        paint(first.doc,first);showSelectedLines();
        feedback('step',tr('已选 '+count+' 段。下一步预览'+label(steps[1])+'，原稿未变。',
          count+' selected. Next preview · '+label(steps[1])+'. Draft unchanged.',
          count+' paragraphes sélectionnés. Étape suivante · '+label(steps[1])+'. Brouillon intact.'));
        stateTitle.textContent='1 / 2 · '+label(steps[0]);
        if(grid.scrollHeight>grid.clientHeight)grid.scrollTop=0;
        if(!await waitForNext()||!live())return;
        if(!current())return stale();
      }
      const next=result.doc;
      paint(next,result);
      if(staged)showSelectedLines();
      const summary=selectedMetric==='gap'?{
        fields:tr('段距跟随正文','Follow body paragraph spacing','Suivre les marges du corps')+' · '+tr(result.changedIds.length+' 段',result.changedIds.length+' paragraphs',result.changedIds.length+' paragraphes'),
        note:tr('仅移除所选 '+selected.length+' 项段距覆盖，其他格式不变。采用后可一次撤销。',
          'Remove only '+selected.length+' selected margin overrides. Other styles stay. Undo in one step.',
          'Retirer uniquement '+selected.length+' marges locales choisies. Autres styles conservés. Annulation en une fois.')}:
        selectedMetric==='line'?{
        fields:tr('行距跟随正文','Follow body line spacing','Suivre l’interligne du corps')+' · '+selected.length,
        note:tr('仅移除所选 '+selected.length+' 段的行距覆盖，其他格式不变。采用后可一次撤销。',
          'Remove only line-spacing overrides in '+selected.length+' selected. Other styles stay. Undo in one step.',
          'Retirer uniquement l’interligne local ('+selected.length+'). Autres styles conservés. Annulation en une fois.')}:
        selectedMetric==='align'?{
        fields:tr('对齐跟随正文','Follow body alignment','Suivre l’alignement du corps')+' · '+selected.length,
        note:tr('仅移除所选 '+selected.length+' 段的对齐覆盖，其他格式不变。采用后可一次撤销。',
          'Remove only alignment overrides in '+selected.length+' selected. Other styles stay. Undo in one step.',
          'Retirer uniquement l’alignement local ('+selected.length+'). Autres styles conservés. Annulation en une fois.')}:
        following?{
        fields:tr('跟随正文','Follow body','Suivre le corps')+' · '+steps[0].value+' px',
        note:tr('移除所选 '+selected.length+' 段的固定字号，其他格式不变。可一次撤销。',
          'Remove fixed sizes in '+selected.length+' selected. Other formatting stays. Undo in one step.',
          'Retirer les tailles fixes ('+selected.length+'). Autres styles conservés. Annulation en une fois.')}:
        selected?{fields:styleLabels().size+' · '+steps[0].value+' px',
        note:tr('仅替换所选 '+selected.length+' 段的字号，可一次撤销。',
          'Replace size only in '+selected.length+' selected. Undo in one step.',
          'Taille seule sur la sélection ('+selected.length+'). Annulation en une fois.')}:
        review(next,steps,options.overwrite);
      if(!result.changedIds.length){
        clear(summary.note||tr('选定范围已符合指令，原稿未变。','The selection already matches. Draft unchanged.','La sélection correspond déjà. Brouillon intact.'),'unchanged');
        if(summary.note)stateTitle.textContent=tr('保留局部格式','Local styles kept','Styles locaux conservés');
        return;
      }
      const projected=WESE1.project(next);
      const fields=selectedMetric==='gap'?WESSizeAudit.patchGapSpacing(base.state,selected,projected):
        selectedMetric==='line'?WESSizeAudit.patchLineSpacing(base.state,selected,projected):
        selectedMetric==='align'?WESSizeAudit.patchAlignment(base.state,selected,projected):
        staged?pairPatch(projected,result.changedIds,steps):bodyOnly?WESGuidedSelection.bodyPatch(base.state,base.doc,projected,result.changedIds,excluded,skipSized):
        following?WESSizeAudit.patch(base.state,selected,projected):
        {marks:projected.marks,inline:projected.inlineMarks||{}};
      if(guided&&!selected)panel.remember(steps);
      candidate={job,choices,...fields,text:input.value,scope:scope.value,overwrite:overwrite.checked,pin:pin.checked};
      feedback('ready',summary.note||tr('原稿未变，采用后可一次撤销。','Draft unchanged. Undo in one step after applying.','Brouillon intact. Annulation en une seule fois après application.'));
      if(result.unresolved.length){
        stateTitle.textContent=tr('仅部分可改','Partial preview','Aperçu partiel');
      }
      if(staged){
        const values=steps.map(s=>s.key==='size'?s.value+' px':s.value).join(' · ');
        stateTitle.textContent='2 / 2 · '+stateTitle.textContent+' · '+values;
        stop.focus({preventScroll:true});
      }else stateTitle.textContent+=' · '+summary.fields;
      if(grid.scrollHeight>grid.clientHeight)grid.scrollTop=0;
    }catch{
      if(!live())return;
      reset();
      error(tr('无法完整应用，请检查范围和指令。','Check the scope and all instructions.','Vérifiez la portée et les consignes.'));
    }
  }
  function open(useGuide=false){
    if(document.querySelector('dialog[open]'))return;
    origin=more.open?more.querySelector('summary'):document.activeElement;
    more.open=false;
    if(busy()){
      $('status').textContent=tr('请先选中有文字的段落，完成待处理的编辑。','Select a paragraph and finish pending edits.','Sélectionnez un paragraphe et terminez les modifications.');
      return;
    }
    try{
      const state=snapshot(),doc=WESE1.fromLegacy(state,WESVisualAssets.read());
      base={id:active().id,state,doc,ids:selectedIds(),revision:last};
      if(guided!==useGuide)dockScope(useGuide);
      guided=useGuide;
      dialog.dataset.guided=guided?'yes':'no';
      labels();
      if(guided&&!panel){
        panel=WESGuidedPanel.mount({el,tr,form,scope,facts,dialog,
          bodyRows:skipSized=>{
            const eligible=new Set(WESGuidedSelection.bodyTargets(base.doc,skipSized));
            return base.doc.blocks.flatMap((b,i)=>eligible.has(b)?[{line:i+1,id:b.id,text:b.text}]:[]);
          },
          readSelection:()=>WESGuidedSelection.read(base.doc,scope.value,base.ids),input,examples,help,title,full,compact,promptLabel,change:guideChange,run});
        form.insertBefore(panel.box,opt);
        audit=WESSizeAudit.mount({el,tr,form,adjustment,dialog,change:auditChange,exit:()=>{
          input.value='';panel.reset();guideChange();input.focus();
        }});
      }
      audit?.clear();
      if(panel)panel.box.hidden=!guided;
      help.hidden=false;
      facts.hidden=!guided;
      scope.replaceChildren();
      if(base.ids.length)scope.add(new Option(tr('已选段落','Selected paragraphs','Sélection'),'multi'));
      scope.add(new Option(tr('当前整段','Current paragraph','Paragraphe actif'),'block'));
      scope.add(new Option(tr('同类型段落','Same paragraph type','Même type de paragraphe'),'type'));
      scope.add(new Option(tr('整篇正文','Whole article','Article entier'),'article'));
      input.value='';pin.checked=overwrite.checked=false;
      if(guided){
        panel.start();
        const badge=mode.badge();full.textContent=badge.full;compact.textContent=badge.compact;local.title=badge.title;
      }
      dialog.showModal();form.scrollTop=grid.scrollTop=0;reset();input.focus();
    }catch{
      $('status').textContent=tr('暂时无法打开排版预览。','Formatting preview unavailable.','Aperçu indisponible.');
    }
  }
  apply.onclick=()=>{
    const c=candidate;
    if(!dialog.open||!c)return;
    if(c.choices!==choiceKey()||c.job!==request||c.job.signal.aborted||!currentBase()||input.value!==c.text||scope.value!==c.scope||overwrite.checked!==c.overwrite||pin.checked!==c.pin)return stale();
    const old=base.state;
    const verify=WES.render(old.body,old.template,old.roles,c.marks,c.style??old.style,c.inline);
    if(!WES.assertLocked(old.locked,old.title,old.body,old.digest)||!WES.validateRendered(verify,document))return stale();
    // Claim before any editor update can trigger another Apply event.
    if(!c.job.consume())return;
    candidate=null;apply.disabled=true;
    // Keep asset anchors, draft identity, selections, block roles and protected text untouched.
    const prevMarks=marks,prevInline=inlineMarks,prevStyle=c.style?styleConfig:null;
    try{
      marks=clone(c.marks);inlineMarks=clone(c.inline);
      if(c.style)styleConfig=clone(c.style);
      if(update()===false)throw Error('render validation');
    }catch{
      marks=prevMarks;inlineMarks=prevInline;
      if(c.style)styleConfig=prevStyle;
      try{update()}finally{stale()}
      return;
    }
    checkpoint();clear();dialog.close();
    $('status').textContent=tr('排版已采用，可一次撤销。','Formatting applied. Undo in one step.','Mise en forme appliquée. Annulation en une fois.');
  };
  stop.onclick=()=>{
    if(audit?.report){
      auditChange();
      if(['audit','alignAudit','lineAudit','gapAudit'].includes(dialog.dataset.phase)){
        stateTitle.textContent=tr('已退出预览','Preview stopped','Aperçu arrêté');
        go.focus({preventScroll:true});
      }
      return;
    }
    const editing=guided&&dialog.dataset.phase==='ready';
    if(guided)overwrite.checked=false;
    if(editing){
      reset();
      feedback('edit',tr('已退出预览，保留所选参数。原稿未变。',
        'Choices kept. Your draft is unchanged.',
        'Réglages conservés. Brouillon intact.'));
      panel.focusChoice();
      return;
    }
    reset();feedback('stopped',tr('原稿未变，可重新预览。','Draft unchanged. Preview again.','Brouillon intact. Relancez l’aperçu.'));
    go.focus({preventScroll:true});
  };
  form.onsubmit=e=>{e.preventDefault();run()};
  input.onkeydown=e=>{
    if(e.key!=='Enter'||e.isComposing||e.keyCode===229||e.shiftKey)return;
    e.preventDefault();
    if(!e.repeat)run();
  };
  input.oninput=()=>{
    if(guided){panel.reset(true);guideChange()}
    else if(dialog.dataset.phase!=='idle')reset();
  };
  scope.onchange=()=>{
    if(guided){audit.clear();panel.changeScope();overwrite.checked=false}
    reset();
  };
  overwrite.onchange=pin.onchange=reset;
  close.onclick=cancel.onclick=()=>{clear();dialog.close()};
  dialog.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.isComposing)return;
    const k=e.key.toLowerCase();
    if(['s','o','z','y','b','i','u'].includes(k))e.stopPropagation();
    if(['s','o'].includes(k))e.preventDefault();
  });
  function abandon(){
    if(!base&&!request)return;
    clear();base=null;origin=null;
    input.value='';if(guided){audit.clear();panel.reset()}paper.replaceChildren();
    if(dialog.open)dialog.close();
  }
  document.addEventListener('wes-before-restore',abandon);
  window.addEventListener('pagehide',abandon);
  dialog.addEventListener('cancel',()=>clear());
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    clear();base=null;input.value='';if(guided){audit.clear();panel.reset()}paper.replaceChildren();origin?.focus({preventScroll:true});
  });
  launch.onclick=()=>open(false);
  guideLaunch.onclick=()=>open(true);
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.repeat||!(e.ctrlKey||e.metaKey)||!e.altKey)return;
    const guide=e.key.toLowerCase()==='j'||e.code==='KeyJ';
    if(!guide&&e.key.toLowerCase()!=='k'&&e.code!=='KeyK')return;
    e.preventDefault();open(guide);
  });
  $('uiLanguage').addEventListener('change',labels);labels();
})();
