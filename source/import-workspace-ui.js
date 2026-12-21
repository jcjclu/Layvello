/* clipboard import + resizable workspace. */
(()=>{
 const dialog=$('gptDialog'),raw=$('gptRaw'),mode=$('gptSourceMode'),fallback=$('gptPlainFallback'),review=$('gptReview');let parsed=null,reviewed=null,changed=false,clipboardHtml="",explicitMode=false,openToken=0,fileToken=0,fileNotes=[],readingFile=false,mediaFile=null,mediaCount=0,mediaToken=0,mediaRefs=[],mediaChosen=[],mediaURLs=[],importBusy=false,htmlStage=null,smartStart=0,sourceKind="",sourceInventory=null,auditResult=null;const destination=$('gptDestination');const strategy=$('gptStrategy'),keepLinks=$('gptKeepLinks');const errorDialog=$('gptErrorDialog');
 const tr=(zh,en,fr)=>({zh,en,fr}[window.WESLocale?.language]||zh);
 const imageReview=document.createElement('div');
 const warningIcon=document.createElement('span');
 warningIcon.className='gpt-image-warning-icon';
 warningIcon.setAttribute('aria-hidden','true');
 warningIcon.textContent='!';
 const warningContent=document.createElement('div'),warningTitle=document.createElement('strong'),warningList=document.createElement('ul');
 warningContent.append(warningTitle,warningList);
 imageReview.append(warningIcon,warningContent);
 imageReview.id='gptImageReview';imageReview.dataset.wesLiteral='';
 imageReview.setAttribute('role','status');imageReview.hidden=true;
 $('gptImportOverview').after(imageReview);
 let extractionAttempted=false,partialPasteImagesSkipped=false;
 const imageReasons={
  external:['外链或本地路径未读取，可从图片工作台补入原文件。','Linked images and local paths were not loaded. Add the originals from Images.','Les liens et chemins locaux n’ont pas été chargés. Ajoutez les originaux depuis Images.'],
  unsupported:['内嵌图片格式不受支持，请用 PNG 或 JPEG 补入。','The embedded format is unsupported. Add a PNG or JPEG copy.','Format intégré non pris en charge. Ajoutez une copie PNG ou JPEG.'],
  invalid:['内嵌图片数据格式有误。','Embedded image data is invalid.','Données d’image intégrée invalides.'],
  limit:['图片数量或体积超过导入限制。','The image count or size exceeds import limits.','Le nombre ou la taille des images dépasse les limites.'],
  missing:['原文没有提供图片文件或有效来源。','The source provides no image file or usable address.','La source ne fournit ni fichier image ni adresse utilisable.'],
  unsafe:['图片位于无法安全导入的内容中。','Images are inside content excluded by the importer.','Les images sont dans du contenu exclu par l’importateur.']
 };
 const hasImageMarkup=html=>/<img\b/i.test(html);
 function showImageReview(valid){
  const messages=[];
  if(valid&&partialPasteImagesSkipped)messages.push(tr(
   '刚才的粘贴只插入文字，图片未带入。可在图片工作台补入原图。',
   'The partial paste inserted text only. Add the originals from Images.',
   'Le collage partiel a ajouté le texte seul. Ajoutez les originaux depuis Images.'
  ));
  if(valid&&mode.value!=='html'&&hasImageMarkup(clipboardHtml)){
   messages.push(clipboardHtml.length>WESSmartImport.htmlLimit?tr(
    '剪贴板的 HTML 超过解析上限，当前只导入文字。可在图片工作台补入原图。',
    'Clipboard HTML is above the parsing limit. Only text will be imported. Add the originals from Images.',
    'Le HTML du presse-papiers dépasse la limite. Seul le texte sera importé. Ajoutez les originaux depuis Images.'
   ):tr(
    '当前使用文字导入，剪贴板 HTML 中的图片将被跳过。',
    'The current text import will skip the images from the clipboard HTML.',
    'L’import en texte ignore les images du HTML du presse-papiers.'
   ));
  }else if(valid&&mode.value==='html'){
   for(const [reason,count] of Object.entries(htmlStage?.omitted||{}))messages.push(count+' · '+tr(...imageReasons[reason]));
   const mapped=(reviewed?.media||[]).length;
   if(mediaRefs.length>mapped)messages.push(tr(
    '有 '+(mediaRefs.length-mapped)+' 处图片未能关联到正文段落。',
    (mediaRefs.length-mapped)+' images could not be matched to body paragraphs.',
    (mediaRefs.length-mapped)+' images n’ont pas pu être associées au texte.'
   ));
   const chosen=new Set(mediaChosen.map(image=>image.id));
   const pending=(reviewed?.media||[]).filter(ref=>!chosen.has(ref.id)).length;
   if(pending)messages.push(extractionAttempted?tr(
    '有 '+pending+' 处图片未能提取或解码，可查看图片提取结果。',
    pending+' images could not be extracted or decoded. Review the image extraction results.',
    pending+' images n’ont pas pu être extraites ou décodées. Consultez le résultat de l’extraction.'
   ):tr(
    '有 '+pending+' 处图片尚未确认提取，提交会跳过这些图片。',
    pending+' images have not been confirmed for extraction and will be skipped on import.',
    pending+' images n’ont pas été confirmées et seront ignorées à l’import.'
   ));
   if(!mediaRefs.length&&mediaCount>0)messages.push(tr(
    '文件里有媒体，但未找到可定位的正文图片。可在图片工具中单独提取。',
    'The file has media but no matched body images. Use the image tools to extract files separately.',
    'Le fichier contient des médias sans position dans le texte. Extrayez-les séparément avec les outils d’images.'
   ));
   if(!smartOn()&&hasImageMarkup(raw.value)&&!mediaRefs.length)messages.push(tr(
    '智能导入已关闭，HTML 图片将被跳过。',
    'Smart import is off. HTML images will be skipped.',
    'L’import intelligent est désactivé. Les images HTML seront ignorées.'
   ));
  }
  imageReview.hidden=!messages.length;
  const title=tr('图片导入提醒','Image import warnings','Alertes d’import d’images');
  if(warningTitle.textContent!==title)warningTitle.textContent=title;
  if(messages.length===warningList.children.length&&messages.every((message,i)=>message===warningList.children[i].textContent))return;
  warningList.replaceChildren(...messages.map(message=>{
   const note=document.createElement('li');
   note.textContent=message;
   return note;
  }));
 }
 const metaLabel=document.createElement('label'),meta=document.createElement('input'),metaText=document.createElement('span');meta.type='checkbox';meta.id='gptExtractMetadata';meta.checked=true;metaLabel.className='row';metaLabel.dataset.wesLiteral='';metaLabel.append(meta,metaText);$('gptMapping').prepend(metaLabel);metaText.textContent=tr('智能分离标题和摘要','Detect title and summary','Détecter titre et résumé');meta.onchange=()=>{if(changed&&!confirm(tr('重新识别会覆盖手动正文，继续？','Reparse and discard manual edits?','Relancer et abandonner les modifications ?'))){meta.checked=!meta.checked;return}parse()};
 const tableLabel=document.createElement('label'),tableGrid=document.createElement('input'),tableText=document.createElement('span');tableGrid.type='checkbox';tableGrid.id='gptTableGrid';tableGrid.checked=true;tableLabel.dataset.wesLiteral='';tableLabel.className='row';tableLabel.append(tableGrid,tableText);$('gptMapping').append(tableLabel);const smart=$('smartImport');const smartOn=()=>smart.checked;const extract=()=>mediaFile?.kind==='html'?WESSmartImport.extract(mediaRefs):WESFileImport.extractMedia(mediaFile);
 const descriptions={tableImage:['表格内图片已移至所在行之后','Table image placed after its row','Image placée après sa ligne'],tableReview:['简单表格保留网格；复杂布局可能降级，请在微信核对','Simple grids retained; complex layouts may fall back; verify in WeChat','Grilles simples conservées ; vérifiez dans WeChat'],heading:['HTML 标题级别映射为章节标题及近似字号','HTML heading levels mapped to section headings with approximate sizes','Niveaux de titres convertis en titres de section et tailles approximatives'],table:['表格按行转为文本（单元格用 | 分隔）；网格、跨行跨列和单元格排版不保留','Tables converted to row text (cells separated by |); grid, spans and cell layout not retained','Tableaux convertis en lignes de texte (cellules séparées par |) ; grille, fusions et disposition non conservées'],unsafeLink:['不安全或相对链接仅保留文字','Unsafe or relative links reduced to text','Liens dangereux ou relatifs réduits au texte'],class:['CSS 类与外部样式无法还原；请核对颜色、字号和布局','CSS classes and external styles cannot be restored; check colors, sizes and layout','Classes CSS et styles externes non restaurés ; vérifiez couleurs, tailles et disposition'],rule:['分隔线采用模板样式，原始属性不保留','Dividers use template style; original attributes not retained','Séparateurs au style du modèle ; attributs originaux non conservés'],brand:['已应用品牌格式策略：源颜色、字号、背景、对齐及内边距不保留','Brand strategy: source colors, sizes, backgrounds, alignment and padding not retained','Stratégie de marque : couleurs, tailles, fonds, alignements et marges internes source non conservés'],active:['活动内容或事件属性已忽略','Active elements or event attributes ignored','Éléments actifs ou attributs événementiels ignorés'],image:['图片未导入；保留可用替代文本','Images not imported; available alt text retained','Images non importées ; texte alternatif conservé'],link:['链接目标未应用，链接文字保留','Link destinations not applied; labels retained','Destinations des liens non appliquées ; libellés conservés'],style:['不支持的 CSS 已忽略','Unsupported CSS ignored','CSS non pris en charge ignoré'],structure:['复杂结构降级为文本','Complex structures flattened to text','Structures complexes converties en texte'],grapheme:['跨字符边界格式已忽略','Marks crossing grapheme boundaries ignored','Styles coupant un graphème ignorés']};
 const auto=document.createElement('button'),mediaExtract=$('gptMediaExtract'),mediaResults=$('gptMediaResults');
 auto.id='gptMediaAuto';
 auto.type='button';
 auto.className='primary';
 auto.onclick=offerMedia;
 mediaExtract.before(auto);
 auto.hidden=true;
 function clearMedia(){extractionAttempted=partialPasteImagesSkipped=false;htmlStage=null;sourceInventory=null;mediaToken++;mediaFile=null;mediaCount=0;mediaRefs=[];mediaChosen=[];for(const u of mediaURLs)URL.revokeObjectURL(u);mediaURLs=[];$('gptMediaPane').hidden=true;auto.hidden=true;auto.disabled=false;mediaExtract.disabled=false;mediaResults.replaceChildren();}
 function mediaLabels(){
  $('gptMediaHeading').textContent=tr('图片导入','Image import','Import des images');
  auto.hidden=!mediaRefs.length;
  auto.textContent=tr('按原位置提取并预览','Extract & place in preview','Extraire et placer dans l’aperçu');
  mediaExtract.textContent=tr('查看可下载原图','View originals for download','Voir les originaux à télécharger');
  if(mediaRefs.length){
   const count=mediaRefs.length;
   $('gptMediaHint').textContent=tr(
    '检测到 '+count+' 处正文图片。可按原位置预览，或单独下载原图。',
    'Found '+count+' images in the body. Preview them in place or download the originals separately.',
    count+' images repérées dans le texte. Prévisualisez-les en place ou téléchargez les originaux.'
   );
   return;
  }
  $('gptMediaHint').textContent=tr(
   '发现 '+mediaCount+' 个 DOCX 媒体文件。可单独下载 PNG 或 JPEG 原图。',
   'Found '+mediaCount+' DOCX media files. PNG and JPEG originals can be downloaded separately.',
   mediaCount+' médias DOCX détectés. Les originaux PNG et JPEG peuvent être téléchargés séparément.'
  );
 }
 mediaExtract.onclick=async()=>{
  if(!mediaFile)return;
  const token=++mediaToken;
  mediaResults.textContent=tr('正在检查图片…','Checking images…','Vérification des images…');
  auto.disabled=true;
  mediaExtract.disabled=true;
  try{
   const result=await extract();
   if(token!==mediaToken||!dialog.open)return;
   mediaResults.replaceChildren();
   for(const item of result.items){
    const row=document.createElement('div'),label=document.createElement('div');
    const filename=document.createElement('span'),size=document.createElement('small');
    row.className='docx-media-row';
    label.className='gpt-media-file';
    filename.textContent=item.name;
    size.textContent=item.w+' × '+item.h;
    label.append(filename,size);
    const download=document.createElement('button');
    download.type='button';
    download.textContent=tr('下载原图','Download original','Télécharger l’original');
    download.setAttribute('aria-label',download.textContent+' · '+item.name);
    download.onclick=()=>{
     const url=URL.createObjectURL(item.blob),link=document.createElement('a');
     link.href=url;
     link.download=item.name;
     link.click();
     setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    row.append(label,download);
    mediaResults.append(row);
   }
   for(const detail of result.skipped){
    const note=document.createElement('p');
    note.className='hint';
    note.textContent=detail;
    mediaResults.append(note);
   }
   if(!result.items.length){
    const note=document.createElement('p');
    note.textContent=tr('没有可安全提取的 PNG/JPEG。','No supported PNG/JPEG extracted.','Aucun PNG/JPEG pris en charge extrait.');
    mediaResults.append(note);
   }
  }catch(error){
   if(token===mediaToken)mediaResults.textContent=error.message;
  }finally{
   if(token===mediaToken){
    auto.disabled=false;
    mediaExtract.disabled=false;
   }
  }
 };
 // E3.04B2: explicit confirmation before local image decode, then stage thumbnails.
 const offer=document.createElement('dialog');offer.id='wordImageOffer';offer.setAttribute('aria-labelledby','wordImageHeading');offer.dataset.wesLiteral='';offer.innerHTML='<h2 id="wordImageHeading"></h2><p id="wordImageMessage"></p><div class="row"><button id="wordImageSkip" type="button"></button><button id="wordImageAccept" class="primary" type="button"></button></div>';document.body.append(offer);
 function offerMedia(){if(!mediaRefs.length)return; $('wordImageHeading').textContent=tr('检测到正文内嵌图片','Embedded body images detected','Images intégrées détectées');$('wordImageMessage').textContent=tr(`检测到 ${mediaRefs.length} 处可定位图片。是否提取并在预览中显示？确认导入时创建独立图文草稿；请核对图片使用权。`,`Detected ${mediaRefs.length} body image references. Extract and preview? Confirm import to create a separate illustrated draft; verify rights.`,`${mediaRefs.length} images référencées. Extraire et prévisualiser ? L’import crée un brouillon illustré distinct ; vérifiez les droits.`);$('wordImageSkip').textContent=tr('仅导入文字','Text only','Texte uniquement');$('wordImageAccept').textContent=tr('提取图片','Extract images','Extraire les images');offer.showModal();}
 $('wordImageSkip').onclick=()=>offer.close();offer.addEventListener('cancel',()=>{});
 $('wordImageAccept').onclick=async()=>{const token=mediaToken,f=mediaFile;offer.close();extractionAttempted=true;readingFile=true;ready();$('gptClipboardStatus').textContent=tr('正在检查内嵌图片…','Checking embedded images…','Vérification des images…');try{const r=await extract();if(token!==mediaToken||!dialog.open)return;const byName=new Map(r.items.map(x=>[x.id||x.name,x]));for(const u of mediaURLs)URL.revokeObjectURL(u);mediaURLs=[];mediaChosen=[];const dataByName=new Map();for(const ref of mediaRefs){const item=byName.get(ref.id)||byName.get(ref.name);if(!item)continue;if(!dataByName.has(ref.id||ref.name)){const url=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Image preview read failed'));r.readAsDataURL(item.blob);});dataByName.set(ref.id||ref.name,url);}if(token!==mediaToken||!dialog.open)return;mediaChosen.push({...ref,...item,url:dataByName.get(ref.id||ref.name)});}destination.value='new';targetHint();const missing=mediaRefs.length-mediaChosen.length;$('gptMediaResults').textContent=tr(`已提取 ${mediaChosen.length} 处正文图片；${missing} 处未能提取。图文导入限独立草稿。`,`Extracted ${mediaChosen.length} body image occurrences; ${missing} unavailable. Illustrated import creates a new draft.`,`${mediaChosen.length} images extraites ; ${missing} indisponibles. Import illustré en nouveau brouillon.`)+(r.skipped.length?'\n'+r.skipped.join('\n'):'');$('gptClipboardStatus').textContent=tr('图片已检查，请核对预览。','Images checked; review preview.','Images vérifiées ; contrôlez l’aperçu.');}catch(e){if(token===mediaToken){mediaChosen=[];$('gptMediaResults').textContent=e.message;errorPopup(e.message);}}finally{if(token===mediaToken){readingFile=false;review.checked=false;preview();ready();const first=$('gptPreview').querySelector('.word-import-image');if(first)$('gptPreview').scrollTop=Math.max(0,first.offsetTop-$('gptPreview').offsetTop-32);}}};
 function previewImages(el,line,side,draft){if(mode.value!=='html'||!draft)return;for(const ref of draft.media||[]){if(ref.line!==line||ref.side!==side)continue;const item=mediaChosen.find(x=>x.id===ref.id);if(!item){if(smartOn()){const marker=document.createElement('div');marker.className='smart-image-marker';marker.textContent=tr('图片位置 · 待提取或不可用','Image position · pending extraction or unavailable','Position image · extraction en attente ou indisponible')+' · '+(mediaRefs.find(x=>x.id===ref.id)?.name||ref.id);el.append(marker);}continue;}const figure=document.createElement('figure'),im=document.createElement('img'),caption=document.createElement('figcaption');figure.className='word-import-image';im.src=item.url;im.alt=item.name;caption.textContent=item.name;figure.append(im,caption);el.append(figure);}}
 function digestNotice(){const el=$('gptDigestNotice'),v=$('gptDigest').value.trim();el.hidden=!v;el.textContent=v?tr('摘要：','Summary: ','Résumé : ')+v:''}
 $('gptDigest').addEventListener('input',digestNotice);
 function showImportNotice(message){$('gptWarnings').textContent=message;$('gptInlineNotice').textContent=message;$('gptInlineNotice').hidden=false;}
 function reviewLayout(valid){
  const before=dialog.dataset.stage,source=$('gptSourceDetails');
  dialog.dataset.stage=valid?'review':'source';
  if(!valid)source.open=true;
  else if(before!=='review'&&document.activeElement!==raw)source.open=false;
  if(!valid){$('gptImportOverview').textContent='';$('gptDigestNotice').hidden=true;$('gptReviewIssues').hidden=true;return}digestNotice();
  const out=$('gptImportOverview'),issues=(parsed.issues||[]).length,materialIssues=(parsed.issues||[]).filter(([k,n])=>{if(['heading','rule','brand'].includes(k))return false;if(k==='active'){const loc=(parsed.locations||[]).filter(x=>x.key===k);if(loc.length===n&&loc.every(x=>['META','TITLE'].includes(x.tag)))return false}return true}),material=materialIssues.length,missing=auditResult?.missing?.length||0,partial=!!auditResult?.truncated,manual=reviewed?.body!==$('gptBody').value,mdImage=mode.value==='markdown'&&/!\[[^\]\n]*\]/.test(raw.value);
  const count=$('gptBody').value.split('\n').filter(l=>l.trim()).length;
  let notes=[tr(count+' 个非空正文段',''+count+' nonempty body paragraphs',''+count+' paragraphes non vides')];
  if(auditResult)notes.push(tr('原文核对 '+auditResult.located+'/'+auditResult.total,'Source match '+auditResult.located+'/'+auditResult.total,'Source '+auditResult.located+'/'+auditResult.total));
  if(issues)notes.push(material?tr(material+' 类差异待核对',material+' difference types to review',material+' types de différences à vérifier'):tr(issues+' 类格式映射',issues+' formatting mapping types',issues+' types de correspondance'));
  if(missing)notes.push(tr(missing+' 个文字单元未匹配',missing+' unmatched text units',missing+' unités non appariées'));
  if(partial)notes.push(tr('核对未完成（达到上限）','Audit incomplete (limit reached)','Contrôle incomplet (limite atteinte)'));
  if(mdImage)notes.push(tr('图片引用仅保留为文字','Image references kept as text','Références d’images en texte'));
  if(manual)notes.push(tr('正文修改尚不能采用','Body edit cannot be applied yet','Modification non applicable'));
  else if(changed)notes.push(tr('正文已手动修改，须核对','Body manually edited; review required','Texte modifié ; vérifiez'));
  out.textContent=notes.join(' · ');out.dataset.attention=String(!!(missing||partial||manual||mdImage||material));
  const details=$('gptReviewIssues'),list=$('gptIssueList'),messages=materialIssues.map(([k,n])=>(descriptions[k]?tr(...descriptions[k]):tr('其他格式差异','Other formatting differences','Autres différences de mise en forme'))+' · '+n);
  if(missing){messages.push(tr('以下原文字段未匹配，请核对后导入：','Check these unmatched source excerpts before import:','Vérifiez ces extraits source non appariés :'));for(const m of auditResult.missing.slice(0,20))messages.push(m.text);if(missing>20)messages.push(tr('更多未匹配项见技术详情。','More unmatched text in technical details.','Autres extraits dans les détails techniques.'))}
  if(partial)messages.push(tr('原文核对达到上限，请对照完整原稿。','Source audit hit a limit; compare against the full original.','Limite de contrôle ; comparez au texte original complet.'));
  if(manual)messages.push(tr('正文修改不能采用，请撤销该次编辑。','Body change cannot be applied; undo this edit.','Modification non applicable ; annulez-la.'));
  if(mdImage)messages.push(tr('从图片工作台补入本地原图。','Add local originals from Images.','Ajoutez les images originales depuis Images.'));
  details.hidden=!messages.length;list.replaceChildren(...messages.map(message=>{const li=document.createElement('li');li.textContent=message;return li}));if(missing||partial||manual)details.open=true;
 }
 function focusReview(){if(dialog.dataset.stage==='review'){$('gptSourceDetails').open=false;$('gptPreviewPanel').tabIndex=-1;$('gptPreviewPanel').focus({preventScroll:true})}}
 function requireReview(){return mode.value==='html'||changed||destination.value!=='new';}
 tableGrid.onchange=()=>{if(changed){tableGrid.checked=!tableGrid.checked;showImportNotice(tr('正文已修改，请先重新识别，再切换表格方式。','Body edited; reparse before changing table mode.','Corps modifié ; relancez l’analyse avant de changer le mode tableau.'));return;}const title=$('gptTitle').value,digest=$('gptDigest').value;parse();if(parsed){$('gptTitle').value=title;$('gptDigest').value=digest;digestNotice();}};function ready(){tableLabel.hidden=!smartOn()||strategy.value!=='preserve';const valid=!readingFile&&!!parsed&&!!parsed.body.trim();reviewLayout(valid);$('gptReviewPane').hidden=!valid;$('gptMediaPane').hidden=!valid||!mediaFile;$('gptFooter').hidden=!valid;$('gptMapping').hidden=!valid||mode.value!=='html';$('gptFallbackPane').hidden=!fallback.value;$('gptFormatLabel').hidden=mode.value!=='markdown';$('gptReviewLabel').hidden=!valid||!requireReview();$('gptStepSource').dataset.active=String(!valid);$('gptStepReview').dataset.active=String(valid);showImageReview(valid);$('gptApply').disabled=importBusy||readingFile||(destination.value!=='new'&&!!locked)||!parsed||reviewed?.body!==$('gptBody').value||!$('gptBody').value.trim()||(requireReview()&&!review.checked);}
 function preview(){const el=$('gptPreview');el.replaceChildren();if(!parsed)return;const body=$('gptBody').value,draft=reviewed?.body===body?reviewed:null;let g;try{const id=$('gptTemplate').value||'standard';const q={title:'',digest:'',body,template:template,roles:{},marks:{},locked:null,selected:0};const t=window.WESResolveTemplate?window.WESResolveTemplate(q,id):{...q,template:id};g=destination.value==='new'?{...WESStyle.defaults(t.template,WES.presets[t.template]),...(t.style?.global||{})}:{...WESStyle.defaults(template,WES.presets[template]),...(styleConfig?.global||{})};}catch{g=WESStyle.defaults('standard',WES.presets.standard);}const addRule=()=>{const hr=document.createElement('hr');hr.style.border='0';hr.style.borderTop='1px solid '+g.accent;el.append(hr);};if(draft?.style?.leading)for(let j=0;j<Math.min(draft.style.leading,10);j++)addRule();for(const [i,line] of body.split('\n').slice(0,100).entries()){previewImages(el,i,'before',draft);const p=document.createElement('div');const r=draft?.roles[i]||'body';const layout=draft?.style?.blocks?.[i]||{};p.style.fontSize=(layout.size??(r==='heading'?g.heading:r==='quote'?g.quoteSize:g.size))+'px';p.style.color=layout.ink||(r==='heading'?g.accent:g.ink);p.style.lineHeight=String(g.line);p.style.letterSpacing=g.letter+'px';p.style.textAlign=layout.align||g.align;p.style.marginBottom=g.after+'px';if(r==='heading'||r==='bold')p.style.fontWeight='bold';if(layout.bg)p.style.backgroundColor=layout.bg;if(layout.padding!=null)p.style.padding=layout.padding+'px';else if(layout.bg||r==='quote')p.style.padding=g.padding+'px';if(r==='quote'&&!layout.bg){if(g.quoteMode==='rule')p.style.borderLeft='2px solid '+g.accent;else p.style.backgroundColor=g.quote;}if(draft){const b=(draft.marks[i]||[]).map(([a,z])=>[a,z,true]),marks={...(draft.inlineMarks?.[i]||{}),...(b.length?{bold:b}:{})};try{for(const seg of WESRich.segments(line,marks)){const span=document.createElement('span');span.textContent=seg.text;const m=seg.style;if(m.bold)span.style.fontWeight='bold';if(m.italic)span.style.fontStyle='italic';if(m.underline||m.strike)span.style.textDecoration=[m.underline?'underline':'',m.strike?'line-through':''].filter(Boolean).join(' ');if(m.size)span.style.fontSize=m.size+'px';if(m.color)span.style.color=m.color;if(m.background)span.style.backgroundColor=m.background;if(m.link){span.style.textDecoration=[m.strike?'line-through':'','underline'].filter(Boolean).join(' ');span.title=m.link;}p.append(span);}}catch{p.textContent=line;}}else p.textContent=line;if(!line)p.textContent='\u00a0';if(layout.tableRow){try{const out=WES.render(line,'standard',{0:r},{0:draft.marks[i]||[]},{global:{},blocks:{0:layout},leading:0},{0:draft.inlineMarks?.[i]||{}});p.innerHTML=out.html;}catch{}}el.append(p);previewImages(el,i,'after',draft);if(layout.rules)for(let j=0;j<Math.min(layout.rules,10);j++)addRule();}if(body.split('\n').length>100){const more=document.createElement('div');more.textContent=tr('仅预览前 100 段；正文框显示完整文本。','Preview limited to 100 paragraphs; full text remains in body field.','Aperçu limité à 100 paragraphes ; texte complet dans le champ du corps.');el.append(more);}}
 function parse(){const start=performance.now();changed=false;review.checked=false;auditResult=null;$('gptInlineNotice').hidden=true;$('gptReviewIssues').open=false;$('gptSourceError').hidden=true;$('gptSourceError').textContent='';try{let input=raw.value,smartNotes=[];if(mode.value==='html'&&smartOn()&&(!mediaFile||mediaFile.kind==='html')){if(!htmlStage||htmlStage.raw!==raw.value){const inv=sourceInventory;clearMedia();sourceInventory=inv;const stage=WESSmartImport.html(raw.value);htmlStage={raw:raw.value,...stage};if(stage.refs.length){mediaFile={kind:'html'};mediaRefs=stage.refs;mediaCount=stage.mediaCount;mediaLabels();}}input=htmlStage.source;smartNotes=htmlStage.notes;}parsed=mode.value==='html'?WESSafeImport.html(input,document,{strategy:strategy.value,keepLinks:keepLinks.checked,docxRefs:new Set(mediaRefs.map(x=>x.id)),smartTableImages:smartOn(),smartComplexTables:smartOn(),smartTables:smartOn()&&tableGrid.checked&&strategy.value==='preserve'}):mode.value==='plain'?WESSafeImport.plain(raw.value):WESImport.parse(raw.value,$('gptFormat').checked);metaLabel.hidden=!(smartOn()&&mode.value==='html'&&destination.value==='new');if(!metaLabel.hidden&&meta.checked)parsed=WESExtractImportMetadata(parsed,input);parsed.strategy=strategy.value;parsed.keepLinks=keepLinks.checked;WESSafeImport.validateBody(parsed.body);$('gptTitle').value=parsed.title;$('gptDigest').value=parsed.digest;$('gptBody').value=parsed.body;const warnings=[...fileNotes,...smartNotes,...(parsed.warnings||[])];
 if(['DOCX','MD','MARKDOWN'].includes(sourceKind)){
  warnings.push(tr(
   '工作区备份保留导入后的可编辑稿件和已加入的图片。请保留原始文件。',
   'Workspace backups include the editable draft and its added images. Keep the original file.',
   'Les sauvegardes incluent le brouillon modifiable et les images ajoutées. Conservez le fichier original.'
  ));
 }
 if(mode.value==='markdown'&&/!\[[^\]\n]*\]/.test(raw.value)){
  warnings.push(tr(
   'Markdown 图片引用保留为文字。要把图片加入备份，请在图片工作台选择本地图片并定位。',
   'Markdown image references remain as text. To include an image in a backup, select the local file in Images and place it in the draft.',
   'Les références aux images Markdown restent du texte. Ajoutez le fichier local dans Images et placez-le dans le brouillon pour le sauvegarder.'
  ));
 }
 if(smartOn()&&raw.value.trim()){warnings.unshift(tr(`智能识别 · ${sourceKind||mode.value.toUpperCase()} · ${parsed.body.split("\n").length} 段 · ${(parsed.media||[]).length} 个图片位置`,`Smart import · ${sourceKind||mode.value.toUpperCase()} · ${parsed.body.split("\n").length} paragraphs · ${(parsed.media||[]).length} image positions`,`Import intelligent · ${sourceKind||mode.value.toUpperCase()} · ${parsed.body.split("\n").length} paragraphes · ${(parsed.media||[]).length} images`));}if(mode.value==='html'){warnings.push(parsed.metadataExtracted?tr('已分离标题/摘要，正文不再重复；元数据使用文章标题样式，原格式可通过关闭分离选项保留在正文。请核对。','Title/summary separated without body duplication. Metadata uses article styling; disable separation to retain original body formatting. Review.','Titre/résumé séparés sans doublon. Style de métadonnées ; désactivez la séparation pour conserver le format du corps.'):tr('未自动分离标题/摘要；原文保留在正文中，请手动核对。','Title/summary not separated; source retained in body. Review manually.','Titre/résumé non séparés ; texte conservé dans le corps. Vérifiez.'));for(const [k,n] of parsed.issues)warnings.push((descriptions[k]?tr(...descriptions[k]):k)+': '+n);if(parsed.links?.length)warnings.push((keepLinks.checked?tr('安全链接将保留在导出 HTML；预览中不可点击。请检查地址。','Safe links retained in exported HTML; not clickable in preview. Verify destinations.','Liens sûrs conservés dans le HTML exporté ; non cliquables en aperçu. Vérifiez les destinations.'):tr('链接目标（仅供核对）','Link destinations (review only)','Destinations des liens (pour vérification)'))+':\n'+parsed.links.join('\n'));if(fallback.value)warnings.push(tr('请同时核对纯文本备份。','Compare against the plain-text fallback.','Comparez avec le texte brut de secours.'));} if(smartOn()&&mode.value==='html'){const inv=sourceInventory||WESSourceAudit.html(raw.value);const a=WESSourceAudit.compare(inv,parsed);auditResult=a;warnings.push(tr(`原文核对：按顺序匹配 ${a.located}/${a.total} 个文字单元；未匹配 ${a.missing.length}；额外非空白字符 ${a.extra}（含列表及表格分隔符）。`,`Source review: ${a.located}/${a.total} text units matched in order; ${a.missing.length} unmatched; ${a.extra} extra non-whitespace characters (including list/table separators).`,`Contrôle source : ${a.located}/${a.total} unités appariées ; ${a.missing.length} non appariées ; ${a.extra} caractères supplémentaires (séparateurs inclus).`));if(a.truncated)warnings.push(tr('核对达到上限，结果不完整。','Audit limit reached; partial result.','Limite atteinte ; résultat partiel.'));for(const m of a.missing.slice(0,20))warnings.push(`⚠ #${m.index} ${m.tag}: ${m.text}`);for(const e of a.extraExcerpts.filter(x=>/[^\d.()|•/—:;–-]/u.test(x.text)).slice(0,6))warnings.push(tr(`额外文字 · ${typeof e.where==='number'?'正文 '+(e.where+1):e.where}（可能含生成编号）：${e.text}`,`Extra text · ${typeof e.where==='number'?'body '+(e.where+1):e.where} (may include generated numbering): ${e.text}`,`Texte supplémentaire · ${typeof e.where==='number'?'corps '+(e.where+1):e.where} (numérotation possible) : ${e.text}`));warnings.push(tr(`原文图片引用 ${a.images}；已定位 ${(parsed.media||[]).length}（解码及提取需确认）。`,`Source image references ${a.images}; ${(parsed.media||[]).length} mapped (decoding and extraction require confirmation).`,`Références images ${a.images} ; ${(parsed.media||[]).length} positionnées (extraction à confirmer).`));for(const loc of (parsed.locations||[]).filter(x=>['table','tableImage','style','image','active','structure'].includes(x.key)).slice(0,15))warnings.push(`${loc.tag} · ${loc.key}: ${loc.excerpt}`);} $('gptWarnings').textContent=warnings.join('\n')||tr('已识别，请核对原文和格式。','Parsed; review source and formatting.','Analyse terminée ; vérifiez le texte et les styles.');}catch(e){parsed=null;$('gptTitle').value='';$('gptDigest').value='';$('gptBody').value='';$('gptWarnings').textContent=e.message;if(raw.value.trim()){$('gptSourceError').textContent=e.message;$('gptSourceError').hidden=false;}}reviewed=parsed;preview();ready();if(smartOn()&&parsed&&raw.value.trim()){$('gptWarnings').textContent+='\n'+tr('本地解析及预览：','Local parse and preview: ','Analyse et aperçu : ')+Math.round(performance.now()-start)+' ms';}document.dispatchEvent(new Event('wes-import-source-change'));}
 function showClipboard(plain,html){fallback.value=plain||'';clipboardHtml=html||'';$('gptUsePlain').disabled=!plain;if(smartOn()&&!explicitMode){mode.value=WESSmartImport.detect(plain,html);sourceKind=mode.value==='html'?'HTML clipboard':mode.value.toUpperCase();raw.value=mode.value==='html'?html:plain;}else if(mode.value==='plain')raw.value=plain||'';else if(mode.value==='html'){raw.value=html||plain||'';}else if(html&&!explicitMode&&$('gptFormat').checked&&!/^\s*#{1,6}\s|\*\*[^*]+\*\*/m.test(plain||'')){mode.value='html';raw.value=html;}else if(plain){mode.value='markdown';raw.value=plain;}else if(html){mode.value='html';raw.value=html;}parse();focusReview();if(smartOn()&&mediaRefs.length&&dialog.open&&!offer.open)offerMedia();}
 function errorPopup(detail){$('gptErrorTitle').textContent=tr('导入失败','Import failed','Échec de l’import');$('gptErrorMessage').textContent=tr('文件无法读取、格式不受支持或内容超出限制。原文章没有被修改。','The file could not be read, its format is unsupported, or a limit was exceeded. The original article was not changed.','Le fichier est illisible, son format est non pris en charge ou une limite est dépassée. L’article original n’a pas été modifié.');$('gptErrorDetail').textContent=String(detail||'');$('gptErrorOK').textContent=tr('确认','OK','OK');if(dialog.open&&!errorDialog.open){errorDialog.showModal();$('gptErrorOK').focus();}}
 function closeError(){if(errorDialog.open)errorDialog.close();if(dialog.open)$('gptDrop').focus();}
 $('gptErrorOK').onclick=$('gptErrorClose').onclick=closeError;errorDialog.addEventListener('cancel',e=>{e.preventDefault();closeError();});let importOpener=null;dialog.addEventListener('close',()=>{if(dialog.open)return;const opener=importOpener;importOpener=null;clearMedia();fileToken++;openToken++;readingFile=false;if(errorDialog.open)errorDialog.close();if(offer.open)offer.close();
  // Older WebEngines (and some programmatic opening paths) lose the dialog return focus.
  // Leave native restoration and intentional focus transitions alone.
  requestAnimationFrame(()=>{if(dialog.open||document.querySelector('dialog[open]'))return;const focused=document.activeElement;if(focused&&focused!==document.body&&focused!==document.documentElement&&focused.isConnected&&!dialog.contains(focused))return;
   const usable=n=>n?.isConnected&&!n.disabled&&n.getClientRects().length&&!n.closest('[hidden]');const target=usable(opener)?opener:usable($('gptImport'))?$('gptImport'):null;
   target?.focus({preventScroll:true});
  });
 });
 function labels(){$('gptSourceSummary').textContent=tr('来源与重新导入','Source & reimport','Source et réimportation');$('gptAdvancedSummary').textContent=tr('高级导入设置','Advanced import settings','Paramètres avancés');$('gptEditSummary').textContent=tr('手动编辑摘要与正文','Edit summary & body','Modifier résumé et texte');$('gptDiagnosticsSummary').textContent=tr('查看技术详情','Technical details','Détails techniques');$('gptReviewIssuesSummary').textContent=tr('查看需要核对的内容','Review the differences','Vérifier les différences');tableText.textContent=tr('简单表格保留网格（可关闭）','Keep simple table grids (optional)','Conserver les grilles simples (facultatif)');metaText.textContent=tr('智能分离标题和摘要','Detect title and summary','Détecter titre et résumé');$('smartImportText').textContent=tr('智能导入 · 优先保留原文结构','Smart import · preserve source structure','Import intelligent · préserver la structure');$('smartImportHint').textContent=tr('本地识别 Word 样式、HTML 格式和内嵌图片。可关闭并手动选来源；不下载外部图片。','Local Word styles, HTML formatting and embedded images. Turn off for manual source selection; no remote image downloads.','Styles Word, HTML et images intégrées en local. Désactivez pour choisir la source ; aucun téléchargement distant.');if(mediaFile)mediaLabels();$('gptStepSource').textContent=tr('1 选择来源','1 Choose source','1 Choisir la source');$('gptStepReview').textContent=tr('2 核对并导入','2 Review and import','2 Vérifier et importer');$('gptDrop').textContent=tr('点击选择文件，或拖放到此处\nDOCX / HTML / MD / TXT / JSON · 单个文件 · JSON 作为独立草稿恢复','Choose a file or drop it here\nDOCX / HTML / MD / TXT / JSON · One file · JSON restores separate drafts','Choisissez ou déposez un fichier\nDOCX / HTML / MD / TXT / JSON · Un fichier · JSON en brouillons distincts');$('gptReadClipboard').textContent=tr('读取剪贴板','Read clipboard','Lire le presse-papiers');}
 $('gptImport').onclick=()=>{if(dialog.open)return;const focused=document.activeElement;importOpener=focused&&focused!==document.body&&focused!==document.documentElement&&!dialog.contains(focused)?focused:$('gptImport');for(const id of ['gptAdvanced','gptEditFields','gptDiagnostics','gptReviewIssues'])$(id).open=false;$('gptSourceDetails').open=true;meta.checked=true;tableGrid.checked=true;clearMedia();++openToken;fileToken++;fileNotes=[];readingFile=false;$('gptFile').value='';destination.value='new';destination.querySelector('[value=insert]').disabled=!!locked;destination.querySelector('[value=replace]').disabled=!!locked;labels();targetHint();explicitMode=false;sourceKind='';clipboardHtml='';raw.value='';fallback.value='';$('gptUsePlain').disabled=true;mode.value='markdown';strategy.value='preserve';keepLinks.checked=false;$('gptTemplate').value=template;parse();$('gptClipboardStatus').textContent=tr('选择本地文件，或在下方 Ctrl+V / Cmd+V 粘贴。','Choose a local file or paste below with Ctrl+V / Cmd+V.','Choisissez un fichier local ou collez ci-dessous avec Ctrl+V / Cmd+V.');dialog.showModal();raw.focus();};
 // Only invoked by a user paste in the non-editable article preview.
 window.WESOpenPasteImport=(plain,html)=>{
  if(document.querySelector('dialog[open]')||(!plain&&!html))return false;
  $('gptImport').click();
  if(!dialog.open)return false;
  showClipboard(plain,html);
  if(dialog.dataset.stage!=='review')raw.focus();
  return true;
 };
 $('gptReadClipboard').onclick=async()=>{clearMedia();const token=openToken,request=++fileToken,before=raw.value;readingFile=false;$('gptClipboardStatus').textContent=tr('正在读取剪贴板…','Reading clipboard…','Lecture du presse-papiers…');try{let plain='',html='',imageOnly=false;if(navigator.clipboard?.read){try{const items=await navigator.clipboard.read();for(const it of items){if(it.types.some(type=>type.startsWith('image/')))imageOnly=true;if(it.types.includes('text/plain'))plain=await (await it.getType('text/plain')).text();if(it.types.includes('text/html'))html=await (await it.getType('text/html')).text();if(plain||html)break;}}catch{if(navigator.clipboard?.readText)plain=await navigator.clipboard.readText();}}else if(navigator.clipboard?.readText)plain=await navigator.clipboard.readText();if(token!==openToken||request!==fileToken||!dialog.open||raw.value!==before)return;if(plain||html){showClipboard(plain,html);$('gptClipboardStatus').textContent=tr('已读取剪贴板，请核对。','Clipboard read; please review.','Presse-papiers lu ; veuillez vérifier.');}else $('gptClipboardStatus').textContent=imageOnly?tr('剪贴板里只有图片。请把图片存为文件，再从图片工作台导入。','The clipboard contains only an image. Save it as a file, then import it from Images.','Le presse-papiers contient uniquement une image. Enregistrez-la, puis importez-la depuis Images.'):tr('剪贴板中没有可导入的文字。','No importable text in the clipboard.','Aucun texte importable dans le presse-papiers.');}catch{if(token!==openToken||request!==fileToken||!dialog.open)return;$('gptClipboardStatus').textContent=tr('请在下方 Ctrl+V / Cmd+V。','Paste below with Ctrl+V / Cmd+V.','Collez ci-dessous avec Ctrl+V / Cmd+V.');}};
 raw.addEventListener('paste',e=>{clearMedia();fileToken++;readingFile=false;fileNotes=[];const p=e.clipboardData?.getData('text/plain')||'',h=e.clipboardData?.getData('text/html')||'';if(!p&&!h){
 if(Array.from(e.clipboardData?.items||[]).some(item=>item.type.startsWith('image/')))$('gptClipboardStatus').textContent=tr(
  '剪贴板里只有图片。请把图片存为文件，再从图片工作台导入。',
  'The clipboard contains only an image. Save it as a file, then import it from Images.',
  'Le presse-papiers contient uniquement une image. Enregistrez-la, puis importez-la depuis Images.'
 );
 return;
}e.preventDefault();if(!raw.value||raw.selectionStart===0&&raw.selectionEnd===raw.value.length){showClipboard(p,h);return;}const v=mode.value==='html'?h||p.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'):p;if(!v){$('gptClipboardStatus').textContent=$('gptWarnings').textContent=tr('请清空原始内容后粘贴 HTML。','Clear the source before pasting HTML.','Effacez la source avant de coller le HTML.');return;}partialPasteImagesSkipped=mode.value!=='html'&&hasImageMarkup(h);raw.setRangeText(v,raw.selectionStart,raw.selectionEnd,'end');fallback.value='';clipboardHtml='';$('gptUsePlain').disabled=true;parse();});raw.addEventListener('input',()=>{clearMedia();fileToken++;readingFile=false;fileNotes=[];explicitMode=true;fallback.value='';clipboardHtml='';$('gptUsePlain').disabled=true;parse();});mode.onchange=()=>{if(mediaFile&&mode.value!=='html')clearMedia();explicitMode=true;if(mode.value==='html'&&clipboardHtml)raw.value=clipboardHtml;else if(mode.value!=='html'&&fallback.value)raw.value=fallback.value;parse();};$('gptUsePlain').onclick=()=>{explicitMode=true;mode.value='plain';raw.value=fallback.value;parse();};strategy.onchange=keepLinks.onchange=()=>{if(changed){strategy.value=parsed?.strategy||'preserve';keepLinks.checked=!!parsed?.keepLinks;showImportNotice(tr('正文已手动修改；如需更改 HTML 策略，请先重新识别（将覆盖手动正文）。','Body edited; reparse before changing HTML strategy (manual body edits will be replaced).','Corps modifié ; relancez l’analyse avant de changer la stratégie (les modifications seront remplacées).'));return;}const title=$('gptTitle').value,digest=$('gptDigest').value;parse();if(parsed){$('gptTitle').value=title;$('gptDigest').value=digest;digestNotice();}};$('gptTemplate').addEventListener('change',()=>{review.checked=false;preview();ready();});$('gptFormat').onchange=parse;smart.onchange=()=>{if(raw.value.trim()){if(!confirm(tr('切换模式需重新识别，手动修改及图片选择将清除。Word 文件请重新上传以应用模式。','Switching mode requires reparsing; manual edits and image choices will be cleared. Reupload Word to apply the mode.','Relance de l’analyse ; modifications et sélection d’images effacées. Rechargez Word.'))){smart.checked=!smart.checked;return;}if(sourceKind==='DOCX'){clearMedia();raw.value='';fileNotes=[];sourceKind='';}else{clearMedia();fileNotes=[];}parse();}};$('gptParse').onclick=()=>{parse();if(smartOn()&&mediaRefs.length&&!offer.open&&!mediaChosen.length)offerMedia();if(raw.value.trim()&&(!parsed||!$('gptBody').value.trim()))errorPopup($('gptWarnings').textContent);};dialog.addEventListener('cancel',e=>{if(importBusy)e.preventDefault();});$('gptCancel').onclick=()=>{if(importBusy)return;fileToken++;readingFile=false;dialog.close();};review.onchange=ready;$('gptBody').oninput=()=>{
  if(!parsed)return;
  const body=$('gptBody').value;
  changed=body!==parsed.body;
  review.checked=false;
  try{
   reviewed=changed?WESImportTransaction.reviewBody(reviewed||parsed,body):parsed;
   $('gptWarnings').textContent=tr(
    '请核对正文、排版和已选图片后导入。',
    'Review the text, formatting and selected images before importing.',
    'Vérifiez le texte, la mise en forme et les images sélectionnées avant l’import.'
   );
  }catch{
   $('gptWarnings').textContent=tr(
    '此修改可能改变段落结构、表格或图片位置。请撤销这次修改，先导入，再在编辑器中调整。',
    'This edit could change paragraph structure, a table or image placement. Undo this edit, import the draft and make the change in the editor.',
    'Cette modification peut changer la structure, un tableau ou la position des images. Annulez-la, importez le brouillon puis modifiez-le dans l’éditeur.'
   );
  }
  preview();ready();
 };
 function showImportedPreview(){
  const toggle=$('jointPreview');
  if(toggle?.getAttribute('aria-pressed')==='false')toggle.click();
 }
 $('gptApply').onclick=async()=>{try{if(!parsed||$('gptApply').disabled)return;const body=$('gptBody').value,title=$('gptTitle').value,digest=$('gptDigest').value;if(!body.trim()||reviewed?.body!==body)return;WESSafeImport.validateBody(body);const {roles,marks,style,inlineMarks}=reviewed;const rawState={title,digest,body,template,roles,marks,locked:null,selected:0,...(style?{style}:{}),...(Object.keys(inlineMarks||{}).length?{inlineVersion:1,inlineMarks}:{})};const s=WESDrafts.state(destination.value!=='new'?rawState:window.WESResolveTemplate?window.WESResolveTemplate(rawState,$('gptTemplate').value):{...rawState,template:$('gptTemplate').value});if(mediaChosen.length&&mode.value==='html'){if(destination.value!=='new')throw Error(tr('图文导入暂仅支持独立草稿；如需插入或替换请先取消图片提取。','Illustrated import currently supports new drafts only.','Import illustré : nouveau brouillon uniquement.'));const items=(reviewed.media||[]).flatMap(ref=>{const item=mediaChosen.find(x=>x.id===ref.id);return item?[{...item,...ref}]:[];});if(items.length){importBusy=true;ready();$('gptMain').inert=true;$('gptCancel').disabled=true;try{await window.WESCommitImportedDraft((title||tr('导入图文草稿','Imported illustrated draft','Brouillon illustré importé')).slice(0,150),s,items);showImportedPreview();document.dispatchEvent(new Event('wes-import-completed'));dialog.close();$('status').textContent=tr('图文草稿已保存；请核对原文和图片授权。','Illustrated draft saved; verify text and image rights.','Brouillon illustré enregistré ; vérifiez texte et droits.');}finally{importBusy=false;$('gptMain').inert=false;$('gptCancel').disabled=false;ready();}return;}}if(destination.value!=='new'){applyTransaction(s,destination.value);return;}if(!proceed())return;loadDraft(newRecord((title||tr('导入草稿','Imported draft','Brouillon importé')).slice(0,150),s).id);showImportedPreview();document.dispatchEvent(new Event('wes-import-completed'));dialog.close();$('status').textContent=dirty?tr('已创建草稿，但尚未保存，请立即备份 JSON。','Draft created but not saved; export a JSON backup now.','Brouillon créé mais non enregistré ; exportez une sauvegarde JSON.'):tr('已创建独立导入草稿；未批准、未发布。','Created separate imported draft; not approved or published.','Brouillon indépendant créé ; non approuvé, non publié.');}catch(e){showImportNotice(e.message);}};
 function targetHint(){const target=destination.value;$('gptTemplate').disabled=target!=='new'; $('gptTargetHint').textContent=target==='new'?tr('创建独立草稿；Ctrl+Z 不跨草稿。','Create separate draft; undo does not cross drafts.','Créer un brouillon distinct ; annulation limitée au brouillon.'):target==='insert'?tr('插入第 '+(selected+1)+' 行之后；保留当前标题、摘要和全局模板。','Insert after line '+(selected+1)+'; keep current title, summary and global template.','Insérer après la ligne '+(selected+1)+' ; conserver titre, résumé et modèle actuel.'):tr('替换整个正文；保留当前标题、摘要和全局模板，原素材位置待核对。','Replace entire body; keep title, summary and global template; image placements need review.','Remplacer le corps ; conserver titre, résumé et modèle ; positions des images à vérifier.');}
 destination.onchange=()=>{if(mediaChosen.length&&destination.value!=='new'){destination.value='new';targetHint();return}if(destination.value!=='new'&&parsed?.metadataExtracted){if(changed){destination.value='new';targetHint();showImportNotice(tr('正文已手动修改；请关闭标题摘要分离并重新核对后再更改导入位置。','Body edited; turn off metadata separation and review again before changing the destination.','Corps modifié ; désactivez la séparation des métadonnées et vérifiez avant de changer la destination.'));return}parse()}else if(destination.value==='new'&&!changed&&smartOn()&&mode.value==='html'&&meta.checked){parse()}if(mediaChosen.length&&destination.value!=='new'){destination.value='new';$('gptMediaResults').textContent=tr('图文自动关联仅支持独立草稿。','Automatic image association supports new drafts only.','Association automatique : nouveau brouillon uniquement.');}review.checked=false;targetHint();preview();ready();};
 async function readFile(files){if(!files.length)return;const htmlFile=/\.html?$/i.test(files[0].name);clearMedia();const token=++fileToken;explicitMode=true;readingFile=true;parsed=null;raw.value='';fallback.value='';clipboardHtml='';$('gptUsePlain').disabled=true;fileNotes=[];parse();ready();$('gptClipboardStatus').textContent=tr('正在本地读取文件…','Reading local file…','Lecture du fichier local…');try{if(files.length!==1)throw Error(tr('请选择单个文件。','Choose one file.','Choisissez un seul fichier.'));const started=performance.now(),f=files[0];
 if(/\.json$/i.test(f.name)){
  const imported=await importDraftJSON(f,()=>token===fileToken&&dialog.open);
  if(token!==fileToken||!dialog.open)return;
  readingFile=false;ready();
  if(imported){document.dispatchEvent(new Event('wes-import-completed'));dialog.close();return;}
  $('gptClipboardStatus').textContent=tr('未导入 JSON，原稿未变。','JSON not imported. Draft unchanged.','JSON non importé. Brouillon intact.');
  return;
 }
 const r=await WESFileImport.read(f,{smart:smartOn()});if(token!==fileToken||!dialog.open)return;fileNotes=r.notes;sourceInventory=r.inventory||null;sourceKind=f.name.split('.').pop().toUpperCase();mediaRefs=r.refs||[];if(r.mediaCount){mediaFile=f;mediaCount=r.mediaCount;mediaLabels();}mode.value=r.mode;raw.value=r.source;readingFile=false;parse();if(!parsed||!$('gptBody').value.trim())throw Error($('gptWarnings').textContent||'No importable text');focusReview();$('gptClipboardStatus').textContent=f.name+' · '+tr('本地文件已读取，请核对。','Local file read; review before importing.','Fichier local lu ; vérifiez avant import.');if(smartOn())$('gptWarnings').textContent+='\n'+tr('文件读取至预览：','File to preview: ','Fichier à aperçu : ')+Math.round(performance.now()-started)+' ms';if(mediaRefs.length)offerMedia();}catch(e){if(token!==fileToken||!dialog.open)return;clearMedia();readingFile=false;parsed=null;raw.value='';$('gptBody').value='';$('gptTitle').value='';$('gptDigest').value='';$('gptPreview').replaceChildren();const message=htmlFile&&/text file exceeds|html exceeds/i.test(e.message)?tr(
    'HTML 超过解析上限，正文和图片未导入。请尝试较小的 HTML 文件，或分开导入文字和原图。',
    'The HTML is above the parsing limit. Text and images were not imported. Use a smaller file or import text and originals separately.',
    'Le HTML dépasse la limite d’analyse. Aucun texte ni image importé. Utilisez un fichier plus petit ou importez le texte et les originaux séparément.'
   ):e.message;$('gptWarnings').textContent=message;$('gptSourceError').textContent=message;$('gptSourceError').hidden=false;$('gptClipboardStatus').textContent=tr('读取失败，未修改文章。','Read failed; article unchanged.','Lecture échouée ; article inchangé.');ready();errorPopup(message);}}
 $('gptFile').onchange=()=>{const f=[...$('gptFile').files];$('gptFile').value='';readFile(f);};$('gptDrop').onclick=()=>$('gptFile').click();$('gptDrop').ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';$('gptDrop').dataset.drag='true';};$('gptDrop').ondragleave=()=>{$('gptDrop').dataset.drag='false';};$('gptDrop').ondrop=e=>{e.preventDefault();$('gptDrop').dataset.drag='false';readFile([...e.dataTransfer.files]);};

 function applyTransaction(s,action){if(locked)throw Error(tr('请先解锁原稿。','Unlock the source first.','Déverrouillez le texte.'));if(!proceed())return;if(!WESVisualAssets.available())throw Error('Image library not ready / 素材库未就绪');if(action==='replace'&&!confirm(tr('确认替换当前文章全部正文？保留标题、摘要；可撤销。','Replace the entire current body? Title and summary retained; undo available.','Remplacer tout le corps ? Titre et résumé conservés ; annulation possible.')))return;const old=snapshot(),next=WESImportTransaction.merge(old,s,action,()=>uid());const r=WES.render(next.body,next.template,next.roles,next.marks,next.style,next.inlineMarks||{});if(!WES.validateRendered(r,document))throw Error('Import render validation failed');const records=WESVisualAssets.read(),projected=WESAnchorLedger.project(next,records,next.assetAnchors||[]).records;const before=[],after=[];for(const x of projected){const prior=records.find(p=>p.id===x.id);if(JSON.stringify(prior)!==JSON.stringify(x)){before.push(prior);after.push(x);}}if(after.length){WESVisualAssets.apply(after);old.visualUndo={before,after};}restore(next);history.push(old);if(history.length>100)history.shift();future=[];last=snapshot();buttons();window.WESAnchorReview?.();queueDraftSave();window.WESQAReset?.();showImportedPreview();document.dispatchEvent(new Event('wes-import-completed'));dialog.close();$('status').textContent=tr('已导入当前文章，可一次撤销。','Imported into current article; undo in one step.','Importé dans l’article ; annulation en une étape.');}
 // Save widths separately; no changes to drafts or QA.
 const work=$('workspace'),key='wes.workspace.widths.v1';let widths={left:210,right:310};try{const x=JSON.parse(WESScope.storage.getItem(key)||'null');if(x&&Number.isFinite(x.left)&&Number.isFinite(x.right))widths=x;}catch{}
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function renderWidths(which){if(innerWidth<=900)return;const max=innerWidth-48-400;let l=clamp(widths.left,160,Math.min(420,max-260)),r=clamp(widths.right,260,Math.min(520,max-160));if(l+r>max){if(which==='left')l=max-r;else r=max-l;}work.style.setProperty('--left-width',l+'px');work.style.setProperty('--right-width',r+'px');$('resizeLeft').setAttribute('aria-valuenow',Math.round(l));$('resizeRight').setAttribute('aria-valuenow',Math.round(r));return {left:l,right:r};}
 function remember(){try{WESScope.storage.setItem(key,JSON.stringify(widths))}catch{}}
 for(const side of ['left','right']){const el=$(side==='left'?'resizeLeft':'resizeRight');let x,start;el.addEventListener('pointerdown',e=>{if(e.button!==0||innerWidth<=900)return;e.preventDefault();x=e.clientX;start=parseFloat(getComputedStyle(work).getPropertyValue('--'+side+'-width'));el.setPointerCapture(e.pointerId);work.classList.add('resizing');});el.addEventListener('pointermove',e=>{if(!el.hasPointerCapture(e.pointerId))return;widths[side]=start+(side==='left'?1:-1)*(e.clientX-x);const a=renderWidths(side);if(a)widths[side]=a[side];});const end=e=>{work.classList.remove('resizing');remember();};el.addEventListener('pointerup',end);el.addEventListener('lostpointercapture',end);el.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();const current=parseFloat(getComputedStyle(work).getPropertyValue('--'+side+'-width'));widths[side]=e.key==='Home'?(side==='left'?210:310):current+(side==='left'?1:-1)*(e.key==='ArrowRight'?16:-16);const a=renderWidths(side);if(a)widths[side]=a[side];remember();});el.ondblclick=()=>{widths[side]=side==='left'?210:310;renderWidths(side);remember();};}
 addEventListener('resize',()=>renderWidths());renderWidths();
 const paint=()=>{const el=$('storageState'),t=window.WESLocale?.originalText(el)??el.textContent;el.dataset.state=/未保存|停止|不可用|失败/.test(t)?'danger':/等待/.test(t)?'pending':el.dataset.statusKind==='success'?'ok':/保存|读取/.test(t)?'ok':'';};new MutationObserver(paint).observe($('storageState'),{childList:true,subtree:true,characterData:true});paint();
})();
