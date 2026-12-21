/* A temporary, isolated copy of the selected recipe. The article is never read here. */
const WESRecipeStructure=(()=>{
 'use strict';
 const tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const types=()=>[['image',tr('图片','Image','Image')],['gif','GIF'],['video',tr('视频','Video','Vidéo')],['qr',tr('二维码','QR code','Code QR')]];
 const roles=()=>[['body',tr('正文','Body','Texte')],['heading',tr('小标题','Heading','Intertitre')],['bold',tr('强调','Emphasis','Gras')],['quote',tr('引用','Quote','Citation')]];
 const field=(r,c)=>r.fields.find(f=>f.id===c.field);
 const position=(r,id)=>{
  if(id==='metadata')return tr('正文前','Before text','Avant le texte');
  const i=r.components.findIndex(c=>c.id===id);
  return tr('第 '+(i+1)+' 段后','After block '+(i+1),'Après le bloc '+(i+1));
 };
 function describe(r,m){
  return [m.label,types().find(([v])=>v===m.type)[1],position(r,m.after)].join(' · ');
 }
 function node(parent,tag,cls='',text=''){
  const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n;
 }
 function action(parent,label,fn,glyph){
  const b=node(parent,'button');b.type='button';b.onclick=fn;
  if(glyph){b.append(WESIcons.create(glyph,16));b.title=label;b.setAttribute('aria-label',label);}
  else b.textContent=label;
  return b;
 }
 function control(parent,tag,label,value,update,choices){
  const wrap=node(parent,'label','',label),n=node(wrap,tag);
  if(choices)for(const [v,t] of choices)n.add(new Option(t,v));
  n.value=value;
  n.addEventListener(choices?'change':'input',()=>update(n.value));
  return n;
 }
 function open(source,trigger,save,options={}){
  const r=structuredClone(source);
  const dialog=node(document.body,'dialog','wes-workspace-dialog');
  dialog.id='recipeStructure';dialog.dataset.wesLiteral='';
  dialog.setAttribute('aria-labelledby','structureTitle');
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onclose=()=>{
   dialog.remove();
   // Entering a compact width closes both drawers. Return to the template that opened this editor.
   if($('workspace').classList.contains('left-collapsed')&&!document.querySelector('dialog[open]'))$('navTemplates').click();
   trigger.focus({preventScroll:true});
  };
  const head=node(dialog,'div','workspace-dialog-head');
  node(head,'h2','',options.capture?tr('保存当前稿件为模板','Save draft as template','Enregistrer le brouillon comme modèle'):tr('编辑模板副本','Edit a template copy','Modifier une copie')).id='structureTitle';
  const cancel=()=>dialog.close();
  action(head,tr('关闭','Close','Fermer'),cancel,'close').className='workspace-close';
  const main=node(dialog,'div','workspace-dialog-body');
  const name=control(main,'input',tr('新模板名称','New template name','Nom du nouveau modèle'),
    (options.capture?source.name:source.name.slice(0,68)+tr(' · 副本',' · Copy',' · Copie')),()=>{});
  name.id='structureName';name.maxLength=80;
  node(main,'p','workspace-help',options.capture?tr('保留段落结构、整稿与段落样式、有效媒体位置；不复制原文、标题、摘要、行内格式、图片或原媒体名称。','Keep paragraph structure, global and block styles and valid media positions. Do not copy source text, title, summary, inline formatting, images or original media labels.','Conservez la structure, les styles globaux et de bloc et les positions médias valides. Le texte, le titre, le résumé, les styles en ligne, les images et les libellés d’origine ne sont pas copiés.'):tr(
   '另存后可用新结构创建草稿。套用到现有稿件只更新全局样式，媒体需手动插入。',
   'Use the copy to start a new draft. Applying it to an existing draft changes global style only. Insert media manually.',
   'La copie sert à créer un brouillon. Sur un article existant, seul le style global change. Insérez les médias manuellement.'));
  if(options.notice)node(main,'p','recipe-capture-notice',options.notice).id='recipeCaptureNotice';
  const toolbar=node(main,'div','structure-switch');
  const blocks=action(toolbar,'',()=>show(false)),media=action(toolbar,'',()=>show(true));
  const rows=node(main,'div','structure-rows');
  const add=action(main,'',append);
  add.id='structureAdd';
  const footer=node(dialog,'div','workspace-actions recipe-apply-footer');
  const feedback=node(footer,'span','structure-error');feedback.setAttribute('role','alert');
  action(footer,tr('取消','Cancel','Annuler'),cancel).id='structureCancel';
  const submit=action(footer,tr('保存为新模板','Save as new template','Enregistrer une copie'),commit);
  submit.id='structureSave';
  let editingSlots=false;
  const items=()=>editingSlots?r.slots:r.components;
  function show(slots,focusIndex){
   editingSlots=slots;
   blocks.textContent=tr('正文结构','Text blocks','Blocs de texte')+' · '+r.components.length;
   media.textContent=tr('媒体槽位','Media slots','Médias')+' · '+r.slots.length;
   blocks.setAttribute('aria-pressed',String(!slots));media.setAttribute('aria-pressed',String(slots));
   rows.replaceChildren();feedback.textContent='';
   add.textContent=slots?tr('＋ 添加媒体槽位','＋ Add media slot','＋ Ajouter un média'):tr('＋ 添加段落','＋ Add block','＋ Ajouter un bloc');
   add.disabled=slots?r.slots.length>=100:r.fields.length>=100;
   if(!items().length)node(rows,'p','workspace-help',tr('暂无媒体槽位。','No media slots yet.','Aucun média prévu.'));
   items().forEach((item,index)=>{
    const row=node(rows,'div','structure-row');
    const f=slots?item:field(r,item);
    const fixed=f.defaultText!==undefined;
    const label=slots?tr('素材说明','Media label','Description'):fixed?tr('预设文字','Default text','Texte initial'):tr('占位提示','Placeholder','Indication');
    const input=control(row,'input',(index+1)+' · '+label,f.label,value=>{
     f.label=value;
     if(!slots){
      if(fixed)f.defaultText=f.sourceText=value;
      else f.sourceText='【'+value+'】';
     }
    });
    input.maxLength=slots?180:150;
    if(slots){
     control(row,'select',tr('类型','Type','Type'),item.type,v=>item.type=v,types());
     const anchors=[['metadata',position(r,'metadata')],...r.components.map(c=>[c.id,position(r,c.id)+' · '+field(r,c).label])];
     control(row,'select',tr('插入位置','Position','Position'),item.after,v=>item.after=v,anchors);
     const required=node(row,'label','structure-required');
     const check=node(required,'input');check.type='checkbox';check.checked=item.required;
     check.onchange=()=>item.required=check.checked;
     required.append(tr('必需','Required','Requis'));
    }else{
     control(row,'select',tr('段落样式','Role','Style'),item.role,v=>item.role=v,roles());
    }
    const group=node(row,'div','structure-actions');
    const move=delta=>{
     const list=items();
     [list[index],list[index+delta]]=[list[index+delta],list[index]];
     show(slots,index+delta);
    };
    action(group,tr('上移','Move up','Monter')+' '+(index+1),()=>move(-1),'up').disabled=index===0;
    action(group,tr('下移','Move down','Descendre')+' '+(index+1),()=>move(1),'down').disabled=index===items().length-1;
    const remove=action(group,tr('移除','Remove','Retirer')+' '+(index+1),()=>{
     if(!slots&&r.slots.some(m=>m.after===item.id)){
      feedback.textContent=tr('请先调整关联媒体的插入位置。','Move the linked media first.','Déplacez d’abord les médias associés.');return;
     }
     if(!slots&&f.required&&!r.components.some(c=>c!==item&&field(r,c).required)){
      feedback.textContent=tr('至少保留一个必需段落。','Keep one required block.','Conservez un bloc obligatoire.');return;
     }
     if(!slots)r.fields.splice(r.fields.indexOf(f),1);
     items().splice(index,1);show(slots,Math.min(index,items().length-1));
    },'trash');
    remove.className='structure-remove';
   });
   if(focusIndex!==undefined)(rows.children[focusIndex]?.querySelector('input')||add).focus();
  }
  function append(){
   if(editingSlots)r.slots.push({id:'m-'+uid(),label:tr('新图片','New image','Nouvelle image'),required:false,type:'image',delivery:'manual',after:r.components.at(-1).id});
   else{
    const id='f-'+uid(),label=tr('新段落','New block','Nouveau bloc');
    r.fields.push({id,label,required:true,sourceText:'【'+label+'】'});
    r.components.push({id:'b-'+uid(),kind:'Paragraph',field:id,role:'body'});
   }
   show(editingSlots,items().length-1);
  }
  function commit(){
   const empty=tr('请填写名称或提示文字。','Enter a name or label.','Renseignez le nom ou le libellé.');
   if(!name.value.trim()){feedback.textContent=empty;name.focus();return;}
   for(const slots of [false,true]){
    const i=(slots?r.slots:r.components).findIndex(x=>!(slots?x:field(r,x)).label.trim());
    if(i!==-1){show(slots,i);feedback.textContent=empty;return;}
   }
   try{save(r,name.value.trim());dialog.close();}
   catch(e){
    feedback.textContent=e.message==='CAPTURE_STALE'?tr('稿件或媒体计划已变化，请关闭后重新保存结构。','The draft or media plan changed. Close and capture again.','Le brouillon ou les médias ont changé. Fermez puis recommencez.'):e.message.includes('another window')?
     tr('模板库已在其他窗口更改，请刷新后重试。','Library changed in another window. Reload and retry.','Bibliothèque modifiée ailleurs. Rechargez la page.'):
     tr('未能保存，请检查模板内容、库容量及浏览器存储。','Could not save. Check the template, library limit and browser storage.','Échec. Vérifiez le modèle, la capacité et le stockage local.');
   }
  }
  show(false);dialog.showModal();name.focus();name.select();
 }
 return Object.freeze({open,describe});
})();
