/* Main preview gallery editor. Image files remain in the active draft's asset store. */
(() => {
  const G = WESGalleryModel, R = WESGallery, M=WESMediaPicker;
  const preview = $('preview');
  const previewPane = $('visualpane');
  const tr = (zh,en,fr) => ({zh,en,fr}[WESLocale.language] || zh);
  const message = value => { panelStatus.textContent = value; };
  const make = (tag, text, id) => {
    const node = document.createElement(tag);
    node.dataset.wesLiteral = '';
    if (text) node.textContent = text;
    if (id) node.id = id;
    if (tag === 'button') node.type = 'button';
    return node;
  };
  function intent(node,value) {node.dataset.intent=value;return node;}
  const add = intent(make('button', '', 'galleryAdd'),'add');
  $('visualtab').after(add);
  const picker = make('dialog', '', 'galleryPicker');
  const title = make('h2','', 'galleryPickerTitle');
  const pickerHeader = make('div','','galleryPickerHeader');
  const pickerHint = make('p','','galleryPickerHint');
  const pickerTarget=make('p','','galleryPickerTarget');pickerTarget.className='media-picker-target';
  const pickerImport = make('div','','galleryPickerImport');
  const pickerLimits = make('p','','galleryPickerLimits');
  pickerHeader.append(title,pickerHint,pickerTarget);
  picker.setAttribute('aria-labelledby',title.id);
  picker.setAttribute('aria-describedby',pickerHint.id);
  const choices = make('div','','galleryChoices');
  const pickerStatus = make('p','','galleryPickerStatus');
  pickerStatus.setAttribute('role','status');
  const pickerAdvisory=make('p','','galleryPickerAdvisory');pickerAdvisory.className='wes-tiny-advisory';pickerAdvisory.setAttribute('role','status');pickerAdvisory.hidden=true;
  const pickerError=make('p','','galleryPickerError');
  pickerError.setAttribute('role','alert');
  const pickerActions = make('div','','galleryPickerActions');
  const importButton = intent(make('button','','galleryImport'),'add');
  const importField = make('input','','galleryImportFiles');
  importField.type='file';
  importField.accept='image/png,image/jpeg,image/webp';
  importField.hidden=true;
  const cancel = make('button','','galleryCancel');
  const insert = make('button','','galleryInsert'); insert.className = 'primary';
  intent(insert,'add');
  pickerImport.append(importButton,pickerLimits);
  pickerActions.append(pickerStatus,cancel,insert);
  picker.append(pickerHeader,pickerImport,pickerError,choices,pickerAdvisory,pickerActions,importField);
  document.body.append(picker);
  const panel = make('section','','galleryInspector');
  panel.hidden = true;
  const heading = make('div','','galleryInspectorHeading');
  const headingText = make('h2','','galleryInspectorTitle');
  const previewCueButton=make('button','','galleryShowCue');previewCueButton.hidden=true;
  const close = intent(make('button','','galleryClose'),'remove');
  const pin=make('button','','galleryPin');
  heading.append(headingText,previewCueButton,pin,close);
  panel.setAttribute('aria-labelledby',headingText.id);
  const controls = make('div','','galleryControls');
  const panelStatus = make('p','','galleryStatus');
  panelStatus.setAttribute('role','status');
  controls.append(panelStatus);
  panel.append(heading,controls);
  document.body.append(panel);
  const moreMenu=make('div','','galleryMoreMenu');moreMenu.hidden=true;
  document.body.append(moreMenu);
  let moreTrigger=null,moreScroll=0;
  function dismissMore(returnFocus=false){
    const trigger=moreTrigger;
    moreTrigger=null;moreMenu.hidden=true;moreMenu.replaceChildren();
    if(!trigger)return;
    trigger.parentElement.open=false;
    trigger.setAttribute('aria-expanded','false');
    if(returnFocus)trigger.focus({preventScroll:true});
  }
  function showMore(trigger,remove){
    if(moreTrigger===trigger){dismissMore(true);return;}
    dismissMore();moreTrigger=trigger;
    moreMenu.append(remove);moreMenu.hidden=false;
    trigger.parentElement.open=true;trigger.setAttribute('aria-expanded','true');
    const r=trigger.getBoundingClientRect(),width=moreMenu.offsetWidth,height=moreMenu.offsetHeight;
    moreScroll=controls.scrollTop;
    moreMenu.style.left=Math.max(6,Math.min(r.right-width,innerWidth-width-6))+'px';
    moreMenu.style.top=Math.max(6,r.bottom+4+height<=innerHeight-6?r.bottom+4:r.top-height-4)+'px';
    remove.focus({preventScroll:true});
  }
  document.addEventListener('pointerdown',event=>{
    if(moreTrigger&&!moreTrigger.contains(event.target)&&!moreMenu.contains(event.target))dismissMore();
  });
  document.addEventListener('keydown',event=>{
    if(!moreTrigger||event.key!=='Escape')return;
    event.preventDefault();event.stopPropagation();dismissMore(true);
  },true);
  moreMenu.addEventListener('focusout',event=>{if(!moreMenu.contains(event.relatedTarget)&&event.relatedTarget!==moreTrigger)dismissMore()});
  controls.addEventListener('scroll',()=>{if(controls.scrollTop!==moreScroll)dismissMore();});
  window.addEventListener('resize',()=>dismissMore());
  let dockBelow=false;
  const placement=WESGalleryGestures.panel(panel,heading,pin,placeInspector,tr);
  function placeInspector() {
    const pane=previewPane.getBoundingClientRect();
    panel.style.visibility=pane.width?'':'hidden';
    if(!pane.width)return;
    const width=Math.min(innerWidth-12,Math.max(268,Math.min(640,pane.width-16)));
    const height=Math.min(innerHeight-12,Math.max(160,Math.min(420,pane.height*.48)));
    const fit=(n,max)=>Math.max(6,Math.min(n,max-6));
    panel.style.width=width+'px';
    panel.style.height='auto';
    panel.style.maxHeight=height+'px';
    panel.style.left=fit(pane.left+(pane.width-width)/2,innerWidth-width)+'px';
    panel.style.top=dockBelow?'auto':fit(pane.top+6,innerHeight-height)+'px';
    panel.style.bottom=dockBelow?fit(innerHeight-pane.bottom+6,innerHeight-height)+'px':'auto';
    placement.apply();
    panel.toggleAttribute('data-short',panel.offsetHeight<=218);
  }
  const inspectorObserver=new ResizeObserver(placeInspector);
  inspectorObserver.observe(previewPane);
  inspectorObserver.observe(panel);
  window.addEventListener('resize',placeInspector);
  const contextActions = make('div','','galleryContextActions');
  contextActions.hidden = true;
  document.body.append(contextActions);
  const animatedCues=new Map();
  const railCues=new WeakMap();
  let inspectorCue=null;
  const cueObserver = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      const state=animatedCues.get(target);
      if(state){state.visible=isIntersecting;syncCue(target,state);}
    }
  });
  const syncCues=()=>animatedCues.forEach((state,image)=>syncCue(image,state));
  document.addEventListener('visibilitychange',syncCues);
  WESMotion.onChange(()=>{
    syncCues();
    inspectorCue?.();
    const reader=$('mobilePreviewArticleBody');
    if(reader)for(const image of reader.querySelectorAll('img[data-wes-reader-cue]'))syncReaderCue(image);
  });

  let focusedGallery = null;
  let selectedCards = new Set();
  let multi = false;
  let presetName = '';
  let draftId = null;
  let stage = null;
  let drawn = null;
  let inspected = null;
  let commandMenu = null;
  let pickerRequest = null;
  let revealCard = null;
  const derivatives = new Map();
  const selectedGallery = () => stableGalleries.find(g=>g.id === focusedGallery);
  const galleryHost=id=>[...preview.querySelectorAll('[data-wes-gallery]')].find(node=>node.dataset.wesGallery===id);
  const assetsById = () => new Map((window.WESPreviewAssets?.() || []).map(asset=>[asset.id,asset]));
  const guard = () => !imageHistoryBusy && pendingGuard();
  function removeSelection() {
    if (!selectedCards.size || !guard()) return;
    const next=G.removeCards(stableGalleries,focusedGallery,selectedCards);
    selectedCards.clear();
    multi=false;
    commit(next);
  }

  function commit(value, redraw = true) {
    const next = G.galleries(value);
    if (JSON.stringify(next) === JSON.stringify(stableGalleries)) return;
    stableGalleries = next;
    checkpoint();
    if (!redraw) inspected = selectedGallery();
    refresh();
    // Gallery nodes are intentionally ignored by the standalone-image observer.
    // Reevaluate shared placement status after a gallery-only transaction.
    window.WESRefreshMediaStatus?.();
    window.WESRefreshAssetReview?.();
  }
  function safely(action) {
    return async () => {
      try { await action(); } catch (error) { message(error.message); }
    };
  }
  function mutateGallery(changes) {
    if (!guard()) return;
    commit(stableGalleries.map(g=>g.id === focusedGallery ? {...g,...changes} : g));
  }
  function mutateCards(changes) {
    if (!guard()) return;
    commit(G.patch(stableGalleries,focusedGallery,selectedCards,changes),!Object.hasOwn(changes,'caption'));
  }
  function focusGallery(id, cardId = null) {
    message('');
    const host=galleryHost(id);
    const target=cardId && Array.from(host?.querySelectorAll('[data-gallery-card]')||[])
      .find(el=>el.dataset.galleryCard===cardId) || host?.querySelector('.gallery-edit');
    if(target){
      const point=target.getBoundingClientRect(),pane=previewPane.getBoundingClientRect();
      dockBelow=(point.top+point.bottom)/2 < (pane.top+pane.bottom)/2;
    }
    multi = false;
    focusedGallery = id;
    selectedCards = new Set(cardId ? [cardId] : []);
    drawInspector();
    markCards();
  }
  function chooseCard(galleryId, cardId, additive) {
    if ((!multi && !additive) || focusedGallery !== galleryId) {
      focusGallery(galleryId,cardId);
      return;
    }
    if (selectedCards.has(cardId)) selectedCards.delete(cardId);
    else selectedCards.add(cardId);
    drawInspector();
    markCards();
  }
  function selectAll() {
    const gallery=selectedGallery();
    if (!gallery) return;
    multi=true;
    selectedCards=new Set(gallery.cards.map(card=>card.id));
    drawInspector();
    markCards();
  }
  function selectField(label, id, options, value, apply, container=controls) {
    const host = make('label',label);
    const input = make('select','',id);
    input.append(...options.map(([key,text])=>new Option(text,key)));
    input.value = value;
    input.onchange = safely(()=>apply(input.value));
    host.append(input);
    container.append(host);
    return input;
  }
  function button(label,id,action,container) {
    const node = make('button',label,id);
    node.onclick = safely(action);
    container.append(node);
    return node;
  }
  function ratios() { return [
    ['original',tr('原始比例','Original ratio','Ratio d’origine')], ...Object.keys(R.presets).map(key=>[key,key]),
    ['custom',tr('自定义','Custom','Personnalisé')],
  ]; }
  function cardField(cards,key,label,id,options,apply,container) {
    const first = cards[0][key];
    const same = cards.every(card=>card[key]===first);
    const values = same && options.some(([key])=>key===String(first)) ? options : [
      ['',tr('混合值','Mixed values','Valeurs mixtes')],...options,
    ];
    const current = values===options ? String(first) : '';
    const input = selectField(label,id,values,current,value=>{if(value!=='')apply(value);},container);
    if (!current) input.options[0].disabled=true;
  }
  function readPresets() {
    const raw = WESScope.storage.getItem(G.KEY);
    return {raw,library:raw===null?G.library():G.library(JSON.parse(raw))};
  }
  const fitChoices = () => [
    ['contain',tr('完整显示','Contain','Image entière')], ['cover',tr('居中裁切','Center crop','Recadrage centré')],
  ];
  const captionChoices = () => [
    ['true',tr('显示','Show','Afficher')], ['false',tr('隐藏','Hide','Masquer')],
  ];
  function setRatio(ratio) {
    mutateCards(ratio==='custom'?{ratio,ratioWidth:4,ratioHeight:3}:{ratio});
  }
  function drawPresets(gallery) {
    let data;
    try { data=readPresets(); } catch(error) { message(error.message);return; }
    const styles=data.library.styles;
    const {body}=disclosure(controls,'galleryPresets',tr('样式收藏','Saved styles','Styles enregistrés'),
      expanded.presets,open=>{expanded.presets=open;});
    const field=make('select','','galleryPreset');
    field.setAttribute('aria-label',tr('已收藏的图集样式','Saved gallery styles','Styles de galerie enregistrés'));
    field.append(new Option(tr('选择样式','Choose a style','Choisir un style'),''),...styles.map(s=>new Option(s.name,s.name)));
    field.value=styles.some(s=>s.name===presetName)?presetName:'';
    const apply=make('button',tr('应用样式','Apply style','Appliquer le style'),'galleryApplyStyle');
    apply.disabled=!field.value;
    field.onchange=()=>{presetName=field.value;apply.disabled=!field.value;};
    apply.onclick=safely(()=>{
      if (!guard()) return;
      const style=readPresets().library.styles.find(s=>s.name===field.value);
      if (style) commit(G.applyStyle(stableGalleries,gallery.id,style));
    });
    const save=make('button',tr('收藏当前样式','Save current style','Enregistrer le style'),'gallerySaveStyle');
    intent(save,'save');
    save.onclick=safely(()=>{
      const name=prompt(tr('样式名称','Style name','Nom du style'),field.value);
      if (name===null || !name.trim()) return;
      const key=name.trim(), current=readPresets();
      if (current.library.styles.some(s=>s.name===key) &&
          !confirm(tr('更新同名样式？','Update the style with this name?','Mettre à jour le style portant ce nom ?'))) return;
      if(WESScope.storage.getItem(G.KEY)!==current.raw) throw Error(tr('样式收藏已更改，请重试。','Saved styles changed. Try again.','Styles modifiés. Réessayez.'));
      WESScope.storage.setItem(G.KEY,JSON.stringify(G.saveStyle(current.library,key,gallery)));
      presetName=key;
      drawInspector();
      message(tr('图集样式已收藏。','Gallery style saved.','Style de galerie enregistré.'));
    });
    body.append(field,apply,save);
  }
  const expanded = { layout:null, motion:false, presets:false, image:false };
  let sampleCount=0;
  const replayData=data=>data.replace('image/gif;','image/gif;preview='+(++sampleCount)+';');
  const motionOptions=()=>[
    ['guide',tr('轻推箭头','Gliding arrow','Flèche glissante')],
    ['wave3',tr('三枚三角渐隐','Three fading triangles','Trois triangles en fondu')],
    ['wave4',tr('四枚三角渐隐','Four fading triangles','Quatre triangles en fondu')],
    ['double',tr('双箭头递进','Twin chevrons','Doubles chevrons')],
    ['track',tr('滑轨提示','Sliding track','Rail coulissant')],
    ['cards',tr('卡片接力','Advancing cards','Cartes en mouvement')],
    ['steps',tr('三点引导','Stepping dots','Points successifs')],
  ];
  function disclosure(owner,id,label,open,updated) {
    const box=make('details','',id);
    box.className='gallery-disclosure';
    const summary=make('summary',label);
    const body=make('div');body.className='gallery-fields';
    box.append(summary,body);
    box.open=open;
    summary.addEventListener('click',event=>{
      // Native Enter/Space and assistive activations have zero click count.
      if(event.detail && event.clientX-summary.getBoundingClientRect().left>36){
        event.preventDefault();
        return;
      }
      updated(!box.open);
    });
    owner.append(box);
    return {box,summary,body};
  }
  function drawMotion(g) {
    const motionId=G.motionAsset(g);
    const modes=[
      ['off',tr('关闭','Off','Désactivée')], ['static',tr('静态','Static','Statique')], ['gif',tr('动态 GIF','Animated GIF','GIF animé')],
    ];
    const {box,summary,body}=disclosure(controls,'galleryMotion',
      tr('滑动动效','Swipe animation','Animation de défilement'),expanded.motion,open=>{
        expanded.motion=open;
        if(open && !WESMotion.reduced())visual?.play();
        if(!open)visual?.stop();
      });
    const badge=make('span',g.hint==='gif'?motionOptions().find(([id])=>id===motionId)[1]:modes.find(([mode])=>mode===g.hint)[1]);
    badge.className='gallery-motion-badge';summary.append(badge);
    selectField(tr('显示方式','Display mode','Mode d’affichage'),'galleryHint',modes,g.hint,key=>mutateGallery({hint:key}),body);
    let visual=null;
    if (g.hint==='off') return;
    selectField(tr('提示语言','Hint language','Langue de l’indication'),'galleryLanguage',[
      ['zh','中文'],['en','English'],['both',tr('中英双语','Chinese and English','Chinois et anglais')],
    ],g.language,key=>mutateGallery({language:key}),body);
    if (g.hint!=='gif') return;
    selectField(tr('动效样式','Motion style','Style d’animation'),'galleryMotionStyle',motionOptions(),motionId,key=>{
      const arrowCount=G.WAVE_COUNTS.find(count=>`wave${count}`===key);
      mutateGallery({motion:arrowCount?'guide':key,arrowCount});
    },body);
    const sample=make('div','','galleryGifSample');
    const loop=make('span',tr('循环播放','Looping GIF','GIF en boucle'));
    loop.className='gallery-loop-label';
    const image=make('img','','galleryGifImage');image.alt='';
    const asset=WESGalleryMotion[motionId];
    image.src=asset.poster;
    const previewLabel=make('span',R.hintLabels[g.language]);previewLabel.className='gallery-sample-cue';
    const replay=button(tr('播放 GIF','Play GIF','Lire le GIF'),'galleryReplayGif',()=>{
      visual.play();
      galleryHost(g.id)?.querySelector('.gallery-replay')?.click();
    },sample);
    visual={stop(){image.src=asset.poster;},play(){
      if(WESMotion.reduced())return;
      image.src=replayData(asset.gif);
      replay.textContent=tr('重播 GIF','Replay GIF','Relire le GIF');
    }};
    const still=make('p',tr('减少动画已启用，提示以静态图显示。','Reduced motion shows a still cue.','Le mode réduit affiche un repère fixe.'));
    inspectorCue=()=>{
      const reduced=WESMotion.reduced();
      const replayHadFocus=document.activeElement===replay;
      replay.hidden=reduced;loop.hidden=reduced;
      still.hidden=!reduced;
      if(reduced){
        if(replayHadFocus)summary.focus({preventScroll:true});
        image.src=asset.poster;
        replay.textContent=tr('播放 GIF','Play GIF','Lire le GIF');
      }else if(box.open)visual.play();
    };
    sample.prepend(previewLabel,image,loop);
    body.append(sample,still,make('p',tr('提示在主预览中图集的上方，可随时重播。','Find and replay the cue above the gallery in the main preview.','Le repère peut être relu au-dessus de la galerie dans l’aperçu principal.')));
    inspectorCue();
  }
  function drawImageOutput(card) {
    const {body}=disclosure(controls,'galleryImageOutput',tr('图片兼容与排查','Image compatibility','Compatibilité de l’image'),
      expanded.image,open=>{expanded.image=open;});
    const asset=assetsById().get(card.assetId);
    if (asset) body.append(make('p',[asset.name,asset.mime,asset.w+' × '+asset.h,asset.bytes+' B'].join(' · ')));
    selectField(tr('复制图片编码','Copied image encoding','Encodage de l’image copiée'),'galleryOutputEncoding',[
      ['original',tr('默认输出','Default output','Sortie normale')],
      ['png',tr('重编码 PNG · 保留透明','Re-encode PNG · keep transparency','PNG réencodé · transparence')],
      ['opaque',tr('不透明 PNG · 白底','Opaque PNG · white background','PNG opaque · fond blanc')],
    ],card.output,output=>mutateCards({output}),body);
    button(tr('只复制这张图','Copy only this image','Copier uniquement cette image'),'galleryCopyCard',copySelectedCard,body);
    button(tr('下载此图','Download image','Télécharger l’image'),'galleryDownloadCard',downloadSelectedCard,body);
  }
  function drawInspector() {
    dismissMore();
    const g = selectedGallery();
    inspected = g;
    panel.hidden = !g;
    previewCueButton.hidden=g?.hint!=='gif'||g.cards.length<2;
    const scroll=controls.scrollTop;
    controls.replaceChildren();
    inspectorCue=null;
    if (!g) return;
    placeInspector();
    selectedCards = new Set(g.cards.filter(card=>selectedCards.has(card.id)).map(card=>card.id));
    const cards = g.cards.filter(card=>selectedCards.has(card.id));
    headingText.textContent=cards.length
      ? tr('图集编辑 · 已选 '+cards.length+' 张','Gallery · '+cards.length+' selected','Galerie · '+cards.length+' sélectionnée(s)')
      : tr('图集编辑','Gallery editor','Modifier la galerie');
    if(cards.length){
      headingText.setAttribute('aria-label',headingText.textContent);
      const full=make('span',headingText.textContent),compact=make('span',tr('图集','Gallery','Galerie')+' · '+cards.length+' / '+g.cards.length);
      compact.className='gallery-compact-count';
      headingText.replaceChildren(full,compact);
    }else headingText.removeAttribute('aria-label');
    const actions=make('div');actions.className='gallery-actions';
    controls.append(actions);
    button(tr('复制图集','Copy gallery','Copier la galerie'),'galleryCopy',copySelectedGallery,actions).classList.add('primary');
    const multiselect=button(tr('多选图片','Select multiple','Sélection multiple'),'galleryMulti',()=>{
      multi=!multi;
      if (!multi && selectedCards.size>1) selectedCards=new Set([selectedCards.values().next().value]);
      drawInspector();markCards();
    },actions);
    multiselect.setAttribute('aria-pressed',String(multi));
    multiselect.title=tr('按住 Ctrl 或 ⌘ 点击图片，也可以用此按钮开启多选',
      'Ctrl- or ⌘-click images, or use this button to select multiple',
      'Utilisez Ctrl ou ⌘ et cliquez, ou activez la sélection multiple ici');
    if (multi || cards.length>1) {
      button(tr('全选','Select all','Tout sélectionner'),'gallerySelectAll',selectAll,actions);
      const count=make('span',tr('已选 '+cards.length+' 张',cards.length+' selected',cards.length+' sélectionnée(s)'),'gallerySelectionCount');
      count.className='gallery-visually-hidden';actions.append(count);
    }
    if(cards.length) intent(button(cards.length===1?tr('移除此图','Remove image','Retirer l’image'):
      tr('移除所选','Remove selection','Retirer la sélection'),'galleryRemoveCards',removeSelection,actions),'remove');
    if(cards.length===1) intent(button(tr('替换图片','Replace image','Remplacer l’image'),'galleryReplaceCard',
      ()=>openPicker(g.id,cards[0].id),actions),'add');
    const more=make('details','','galleryMore');
    const moreSummary=make('summary',tr('更多','More','Plus'));
    moreSummary.append(WESIcons.create('chevronRight',16));
    moreSummary.setAttribute('aria-controls',moreMenu.id);moreSummary.setAttribute('aria-expanded','false');
    more.append(moreSummary);
    actions.append(more);
    const remove=intent(make('button',tr('移除图集','Remove gallery','Retirer la galerie'),'galleryRemove'),'remove');
    remove.onclick=safely(()=>{
      if (!guard()) return;
      focusedGallery = null;
      commit(stableGalleries.filter(item=>item.id !== g.id));
    });
    moreSummary.onclick=event=>{event.preventDefault();showMore(moreSummary,remove);};
    const photoFields=make('div');photoFields.className='gallery-fields';
    if (cards.length) {
      controls.append(make('h3',cards.length===1?tr('当前图片','Selected image','Image sélectionnée')
        :tr('所选图片','Selected images','Images sélectionnées')),photoFields);
      cardField(cards,'ratio',tr('画框比例','Frame ratio','Ratio du cadre'),'galleryRatio',
        ratios().filter(([key])=>cards.length===1||key!=='custom'),setRatio,photoFields);
      cardField(cards,'fit',tr('图片适配','Image fit','Ajustement'),'galleryFit',fitChoices(),key=>mutateCards({fit:key}),photoFields);
      cardField(cards,'showCaption',tr('显示图注','Show captions','Afficher les légendes'),'galleryShowCaption',captionChoices(),
        value=>mutateCards({showCaption:value==='true'}),photoFields);
      cardField(cards,'captionAlign',tr('图注对齐','Caption alignment','Alignement de la légende'),'galleryCaptionAlign',[
        ['left',tr('左','Left','Gauche')],['center',tr('居中','Center','Centre')],['right',tr('右','Right','Droite')],
      ],value=>mutateCards({captionAlign:value}),photoFields);
    }
    if (cards.length === 1) {
      const [card] = cards;
      const label = make('label',tr('图片图注','Image caption','Légende de l’image'));
      const input = make('input','','galleryCaption');
      input.maxLength = 160;
      input.value = card.caption;
      input.onchange = safely(()=>mutateCards({caption:input.value}));
      label.className='gallery-wide-field';label.append(input);photoFields.append(label);
      if (card.ratio === 'custom') {
        const wrap = make('label',tr('自定义比例（宽:高）','Custom ratio (W:H)','Ratio personnalisé (L:H)'));
        const ratio = make('input','','galleryCustomRatio');
        ratio.value = card.ratioWidth+':'+card.ratioHeight;
        ratio.onchange = safely(()=>{
          const parts = /^(\d+):(\d+)$/.exec(ratio.value.trim());
          if (!parts) throw Error(tr('请输入宽:高，例如 4:3','Enter W:H, for example 4:3','Saisissez L:H, par exemple 4:3'));
          mutateCards({ratioWidth:Number(parts[1]),ratioHeight:Number(parts[2])});
        });
        wrap.append(ratio);photoFields.append(wrap);
      }
      if (!assetsById().has(card.assetId)) {
        const choices = [['',tr('选择本稿已导入图片','Choose an image in this draft','Choisir une image du brouillon')],
          ...Array.from(assetsById().values(),a=>[a.id,a.name])];
        selectField(tr('补回缺失图片','Relink missing image','Relier l’image manquante'),'galleryRelink',choices,'',assetId=>{
          if (assetId) mutateCards({assetId});
        },photoFields);
      }
    }
    if (g.cards.length>1) drawMotion(g);
    const {body:layout}=disclosure(controls,'galleryLayout',tr('图集布局','Gallery layout','Disposition de la galerie'),
      expanded.layout ?? !cards.length,open=>{expanded.layout=open;});
    selectField(tr('纵向对齐','Vertical alignment','Alignement vertical'),'galleryAlignment',[
      ['top',tr('顶部','Top','Haut')],['middle',tr('居中','Middle','Milieu')],['bottom',tr('底部','Bottom','Bas')],
    ],g.alignment,key=>mutateGallery({alignment:key}),layout);
    selectField(tr('卡片间距','Card spacing','Espacement'),'gallerySpacing',[
      ['spaced',tr('留边','Spaced','Espacé')],['flush',tr('无缝','Seamless','Sans espace')],
    ],g.spacing,key=>mutateGallery({spacing:key}),layout);
    const portrait = make('label',tr('加宽窄图','Widen narrow portraits','Élargir les portraits étroits'));
    const check = make('input','','galleryPortrait');check.type = 'checkbox';check.checked = g.protectPortrait;
    portrait.className='gallery-check';
    check.onchange = safely(()=>mutateGallery({protectPortrait:check.checked}));portrait.prepend(check);layout.append(portrait);
    layout.append(make('p',tr('画框宽高比小于 3:4 时才加宽。',
      'Only frames narrower than 3:4 are widened.','Seuls les cadres plus étroits que 3:4 sont élargis.')));
    if(cards.length===1) drawImageOutput(cards[0]);
    drawPresets(g);
    const icons={galleryCopy:'copy',galleryMulti:'batch',gallerySelectAll:'selectAll',
      galleryRemoveCards:'trash',galleryReplaceCard:'swapImage',gallerySaveStyle:'save',
      galleryApplyStyle:'check',galleryCopyCard:'copy',galleryDownloadCard:'download'};
    for(const action of controls.querySelectorAll('button')){
      if(icons[action.id])WESGalleryGestures.label(action,icons[action.id],action.textContent);
    }
    WESGalleryGestures.label(previewCueButton,'previewEye',previewCueButton.textContent);
    placement.labels();
    controls.append(panelStatus);
    controls.scrollTop=scroll;
  }

  function pickerSelection() {
    const request=pickerRequest;
    if(!request)return;
    const stale=!validRequest(request);
    for (const tile of choices.querySelectorAll('label')) {
      const box=tile.querySelector('input'),order=Array.from(request.chosen).indexOf(box.value)+1;
      box.checked=Boolean(order);
      box.disabled=request.busy||stale||(!request.cardId&&!order&&request.chosen.size>=request.limit);
      tile.querySelector('.gallery-pick-order').textContent=order?String(order):'';
    }
    pickerStatus.textContent=request.busy?M.busy():tr('已选 '+request.chosen.size+' / '+request.limit,
      request.chosen.size+' / '+request.limit+' selected',request.chosen.size+' / '+request.limit+' sélection');
    M.riskLabel(pickerAdvisory,request.busy||stale?[]:Array.from(assetsById().values()).filter(a=>request.chosen.has(a.id)));
    if(stale&&!request.busy)pickerStatus.textContent=M.stale();
    else if(request.imported&&!request.busy)pickerStatus.textContent+=' · '+M.retained();
    if(request.imported&&!request.busy&&M.storageWarning())pickerError.textContent=M.storageWarning();
    insert.disabled=request.busy||stale||request.chosen.size<(request.galleryId?1:2);
    importButton.disabled=request.busy||stale;
    cancel.disabled=request.busy;
  }
  function drawPicker() {
    const request=pickerRequest;
    if(!request)return;
    const gallery=stableGalleries.find(g=>g.id===request.galleryId);
    const used=new Set(gallery?.cards.map(c=>c.assetId));
    choices.replaceChildren();
    for (const asset of assetsById().values()) {
      if(used.has(asset.id))continue;
      const label=make('label'),box=make('input'),thumb=make('img');
      const order=make('span');order.className='gallery-pick-order';order.setAttribute('aria-hidden','true');
      const name=make('span',asset.name);name.className='gallery-pick-name';name.title=asset.name;
      box.type=request.cardId?'radio':'checkbox';box.name='galleryPickerAsset';box.value=asset.id;
      thumb.src=asset.data;thumb.alt='';thumb.loading='lazy';
      label.append(box,thumb,order,name);choices.append(label);
      box.onchange=()=>{
        if(request.cardId)request.chosen.clear();
        if(box.checked)request.chosen.add(asset.id);
        else request.chosen.delete(asset.id);
        pickerSelection();
      };
    }
    if(!choices.children.length){
      const empty=make('p',tr('导入本地图片后即可选择。','Import an image to pick it here.','Importez une image pour la choisir ici.'));
      empty.className='gallery-picker-empty';choices.append(empty);
    }
    pickerSelection();
  }
  function validRequest(request){
    if(!request||request.draft!==active()?.id)return false;
    if(request.galleryId)return JSON.stringify(stableGalleries.find(g=>g.id===request.galleryId))===request.gallerySnapshot;
    return WESVisual.mediaLine(request.target,active()?.id,snapshot())!==null;
  }
  function openPicker(galleryId=null,cardId=null) {
    if (!guard()||!WESVisualAssets.available()||picker.open) return;
    const gallery=stableGalleries.find(g=>g.id===galleryId);
    if ((galleryId&&!gallery) || (!galleryId&&stableGalleries.length>=G.MAX_GALLERIES)) return;
    const limit=cardId?1:G.MAX_CARDS-(gallery?.cards.length||0);
    if(!limit)return;
    const activeId = active()?.id;
    const target=galleryId?null:WESVisual.mediaTarget(activeId,snapshot(),selected,true);
    if(!galleryId&&!target)return;
    pickerRequest={draft:activeId,galleryId,cardId,limit,chosen:new Set(),busy:false,imported:false,target,gallerySnapshot:JSON.stringify(gallery)};
    title.textContent=cardId?tr('替换图片','Replace image','Remplacer l’image'):
      galleryId?tr('加入此图集','Add to gallery','Ajouter à la galerie'):tr('插入图集','Insert gallery','Insérer une galerie');
    pickerHint.textContent=cardId?tr('保留此卡片的位置、比例和图注。','The card keeps its position, ratio and caption.','La carte conserve sa position, son format et sa légende.'):
      galleryId?tr('按选择顺序加入图集。','Images are added in selection order.','Les images sont ajoutées dans l’ordre de sélection.'):
      tr('选择 2–6 张图片，按选择顺序插入文章。','Choose 2–6 images. They appear in selection order.','Choisissez 2 à 6 images. Elles suivent l’ordre de sélection.');
    pickerTarget.hidden=!target;pickerTarget.textContent=target?M.targetLabel(target):'';
    pickerLimits.textContent=M.limits();
    insert.textContent=cardId?tr('替换','Replace','Remplacer'):
      galleryId?tr('加入图集','Add to gallery','Ajouter'):tr('插入图集','Insert gallery','Insérer la galerie');
    importField.multiple=!cardId;
    pickerError.textContent='';
    drawPicker();
    picker.showModal();
    const first=choices.querySelector('input');
    (first||importButton).focus({preventScroll:true});
  }
  add.onclick = ()=>openPicker();
  cancel.onclick = ()=>{if(!pickerRequest?.busy)picker.close()};
  picker.addEventListener('cancel',e=>{if(pickerRequest?.busy)e.preventDefault();});
  picker.addEventListener('close',()=>{if(!picker.open)pickerRequest=null;});
  importButton.onclick=()=>importField.click();
  importField.onchange=async()=>{
    const request=pickerRequest,files=Array.from(importField.files);
    importField.value='';
    if(!request||request.busy||!files.length)return;
    if(!validRequest(request)){pickerError.textContent=M.stale();pickerSelection();return;}
    request.busy=true;
    pickerError.textContent='';
    pickerSelection();
    try {
      const added=await WESImportGalleryAssets(files,request.draft);
      if(pickerRequest!==request||!picker.open)return;
      request.imported=!!added.length||request.imported;
      if(!validRequest(request)){pickerError.textContent=M.stale();return;}
      if(request.cardId&&added.length)request.chosen.clear();
      added.slice(0,request.limit-request.chosen.size).forEach(id=>request.chosen.add(id));
      drawPicker();
    }catch(error){if(pickerRequest===request&&picker.open)M.showImportError(pickerError,error);}
    finally{request.busy=false;if(pickerRequest===request&&picker.open){pickerSelection();(insert.disabled?importButton:insert).focus({preventScroll:true});}}
  };
  insert.onclick = ()=>{
    const request=pickerRequest;
    if(!request||request.busy||!guard())return;
    if(!validRequest(request)||!WESVisualAssets.available()){pickerError.textContent=M.stale();pickerSelection();return;}
    const assets = assetsById();
    const cards = Array.from(request.chosen,assetId=>({id:uid(),assetId,caption:''}));
    if(request.draft!==active()?.id||cards.some(card=>!assets.has(card.assetId)))return;
    if(request.galleryId){
      const gallery=stableGalleries.find(g=>g.id===request.galleryId);
      if(!gallery||!cards.length)return;
      if(request.cardId){
        const [card]=cards;
        if(!gallery.cards.some(item=>item.id===request.cardId))return;
        revealCard=request.cardId;
        picker.close();
        commit(G.patch(stableGalleries,gallery.id,new Set([revealCard]),{assetId:card.assetId,output:'original'}));
        focusGallery(gallery.id,revealCard);
      }else{
        if(gallery.cards.length+cards.length>G.MAX_CARDS)return;
        revealCard=cards[0].id;
        picker.close();
        commit(stableGalleries.map(g=>g.id===gallery.id?{...g,cards:[...g.cards,...cards]}:g));
        focusGallery(gallery.id,revealCard);
      }
      return;
    }
    if(cards.length<2||cards.length>G.MAX_CARDS)return;
    const id = uid();
    const blockId = request.target.blockId;
    const newGallery = {id,blockId,language:WESLocale.language==='zh'?'zh':'en',cards};
    picker.close();
    focusGallery(id);
    commit([...stableGalleries,newGallery]);
  };

  async function picture(asset,card,alignment) {
    const ratio = R.ratioFor(card.ratio,card.ratioWidth,card.ratioHeight);
    const input=WESAssets.normalizeStoredImage(asset);
    if (!ratio && card.output==='original') return {data:input.data,width:asset.w,height:asset.h};
    const cacheKey = [asset.id,ratio,card.fit,alignment,card.output].join('/');
    const old = derivatives.get(cacheKey);
    if (old?.original === input.data) return old.result;
    if (derivatives.size >= 24) derivatives.delete(derivatives.keys().next().value);
    const original = input.data;
    const result = (async ()=>{
      const image = new Image();image.src = original;await image.decode();
      const scale=Math.min(1,1600/Math.max(image.naturalWidth,image.naturalHeight));
      const width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale));
      const shape=ratio?R.geometry(image.naturalWidth,image.naturalHeight,ratio,card.fit,alignment)
        :{width,height,x:0,y:0,drawWidth:width,drawHeight:height};
      const canvas = make('canvas');canvas.width = shape.width;canvas.height = shape.height;
      const ctx = canvas.getContext('2d',{alpha:card.output!=='opaque'});ctx.imageSmoothingQuality='high';
      if(card.output==='opaque'){
        ctx.fillStyle='#fff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
      }
      ctx.drawImage(image,shape.x,shape.y,shape.drawWidth,shape.drawHeight);
      const data=card.output==='opaque'?await WESGalleryRaster.opaquePng(canvas,ctx):canvas.toDataURL('image/png');
      return {data,width:shape.width,height:shape.height};
    })();
    derivatives.set(cacheKey,{original,result});
    result.catch(()=>{if(derivatives.get(cacheKey)?.result===result)derivatives.delete(cacheKey);});
    return result;
  }
  async function projection(g,assets) {
    const hint = {mode:g.hint,text:R.hintLabels[g.language],data:WESGalleryMotion[G.motionAsset(g)].gif,wide:!!g.arrowCount};
    const cards = [];
    for (const card of g.cards) {
      const asset = assets.get(card.assetId);
      if (!asset) throw Error(tr('图集有缺失图片，请先补回。','Relink missing gallery images first.','Reliez les images manquantes de la galerie.'));
      cards.push({...await picture(asset,card,g.alignment),alt:asset.name,caption:{
        enabled:card.showCaption,text:card.caption,align:card.captionAlign,size:14,color:'#233946',
      }});
    }
    return {html:R.fragment(cards,hint,'inline',g),plain:R.plain(cards,hint,'inline')};
  }
  function start(assets) {
    if (stage && stage.draft === active()?.id && stage.galleries === stableGalleries && stage.assets.size === assets.size &&
      Array.from(assets,([id,asset])=>{
        const old = stage.assets.get(id);
        return old?.data===asset.data && old?.name===asset.name && old?.w===asset.w && old?.h===asset.h;
      }).every(Boolean)) return stage;
    const own = {draft:active()?.id,galleries:stableGalleries,assets:new Map(Array.from(assets,([id,a])=>[id,{...a}])),results:new Map(),ready:false};
    own.promise = Promise.all(stableGalleries.map(async gallery=>{
      try{own.results.set(gallery.id,await projection(gallery,own.assets));}
      catch(error){own.results.set(gallery.id,{error:error.message});}
    }));
    stage = own;
    own.promise.then(()=>{own.ready=true;if(stage===own) drawPreview(own);});
    return own;
  }
  function position(fragment, rendered, state, items, append) {
    const blocks = Array.from(rendered.advanced?fragment.querySelectorAll('[data-wes-line]'):fragment.children)
      .filter(node=>!node.hasAttribute('data-wes-preview-image')&&!node.__wesDeliveryImage&&!node.hasAttribute('data-wes-metrics'));
    const lines = WESVisual.slots(state.body);
    if (blocks.length !== lines.length) throw Error('Gallery placement did not match the article');
    const byId = new Map(lines.map((line,i)=>[state.blockIds[line],blocks[i]]));
    const tails = new Map();
    for (const item of items) {
      const block = byId.get(item.blockId);
      let tail = tails.get(block)||block;
      while (tail?.nextSibling?.__wesDeliveryImage==='after' || tail?.nextSibling?.dataset?.wesPreviewImageSide==='after') tail=tail.nextSibling;
      const node = append(item, !!block);
      if (tail) {tail.after(node);tails.set(block,node);} else fragment.append(node);
    }
  }
  function syncCue(image,state) {
    const reduced=WESMotion.reduced();
    const playing=state.visible&&!state.paused&&!state.dismissed&&!document.hidden&&!reduced;
    if(state.playing!==playing){
      state.playing=playing;
      image.src=playing?replayData(state.asset.gif):state.asset.poster;
    }
    if((reduced||state.dismissed)&&document.activeElement===state.button)state.replay.focus({preventScroll:true});
    state.button.hidden=reduced||state.dismissed;
    state.replay.textContent=reduced?tr('显示提示','Show swipe cue','Afficher le repère'):
      tr('重播提示','Replay swipe cue','Relire le repère');
  }
  function decorate(host,g,projection) {
    const tools=make('div');tools.className='gallery-preview-tools';
    if (projection?.html) {
      host.innerHTML = projection.html;
      const rendered = host.firstElementChild;
      const hint=rendered.querySelector(':scope > p');
      const icon=g.hint==='gif'&&rendered.querySelector(':scope > p > img');
      const rail = rendered.lastElementChild;rail.classList.add('gallery-rail');
      rail.setAttribute('aria-label',tr('图集图片','Gallery images','Images de la galerie'));
      if (icon) {
        const toggle=make('button',tr('暂停动效','Pause animation','Mettre en pause'));
        const replay=make('button');replay.className='gallery-replay';
        const state={asset:WESGalleryMotion[G.motionAsset(g)],visible:false,paused:false,dismissed:false,playing:null,button:toggle,replay};
        icon.classList.add('gallery-preview-cue');
        toggle.className='gallery-pause';
        toggle.onclick=()=>{
          state.paused=!state.paused;
          toggle.textContent=state.paused?tr('播放动效','Play animation','Lire l’animation'):tr('暂停动效','Pause animation','Mettre en pause');
          syncCue(icon,state);
        };
        replay.onclick=()=>{
          state.paused=false;state.playing=null;
          toggle.textContent=tr('暂停动效','Pause animation','Mettre en pause');
          railCues.get(rail)?.replay();
        };
        const playback=make('div');playback.className='gallery-preview-playback';
        playback.append(toggle,replay);tools.append(playback);
        animatedCues.set(icon,state);
        syncCue(icon,state);
        cueObserver.observe(icon);
      }
      if(hint){
        hint.classList.add('wes-gallery-scroll-hint');
        railCues.set(rail,WESGalleryScrollCue.bind(rail,hint,{restoreAfter:850,onChange:dismissed=>{
          const state=animatedCues.get(icon);
          if(state){state.dismissed=dismissed;syncCue(icon,state);}
        }}));
      }
      [...rail.children].forEach((card,i)=>{card.dataset.galleryCard=g.cards[i].id;if(g.cards.length>1)describeCard(card);card.tabIndex=0;card.setAttribute('role','button');});
      if(g.cards.length<G.MAX_CARDS){
        const append=make('button');
        append.className='gallery-add-card';
        append.append(make('span','+'),make('span',tr('添加图片','Add images','Ajouter des images')));
        append.firstElementChild.setAttribute('aria-hidden','true');
        append.hidden=true;
        append.onclick=()=>openPicker(g.id);
        rail.append(append);
        if(g.cards.length===1)rail.classList.add('gallery-rail-single');
      }
    } else {
      const missing = make('p',projection?.error || tr('正在准备图集…','Preparing gallery…','Préparation de la galerie…'));
      host.append(missing);
      for (const card of g.cards) {
        const index = g.cards.indexOf(card)+1;
        const pick = make('button',tr('编辑图片 ','Edit image ','Modifier l’image ')+index);
        pick.dataset.galleryCard = card.id;host.append(pick);
      }
    }
    const edit = make('button',tr('编辑图集','Edit gallery','Modifier la galerie'));
    edit.className='gallery-edit';edit.setAttribute('aria-label',edit.textContent);
    tools.prepend(edit);
    host.prepend(tools);
  }
  function railPosition(host) {
    const rail=host.querySelector('.gallery-rail');
    if(!rail)return null;
    const left=rail.getBoundingClientRect().left;
    const card=Array.from(rail.querySelectorAll('[data-gallery-card]')).find(node=>node.getBoundingClientRect().right>left+1);
    return {id:card?.dataset.galleryCard,offset:card?left-card.getBoundingClientRect().left:0,scroll:rail.scrollLeft};
  }
  function restoreRail(host,position) {
    if(!position)return;
    const rail=host.querySelector('.gallery-rail');
    if(!rail)return;
    const card=Array.from(rail.children).find(node=>node.dataset.galleryCard===position.id);
    rail.scrollLeft=card
      ? card.getBoundingClientRect().left-rail.getBoundingClientRect().left + Math.min(position.offset,card.offsetWidth-1)
      : position.scroll;
  }
  function drawPreview(own) {
    if (own !== stage) return;
    const previous = [...preview.querySelectorAll('[data-wes-gallery]')];
    if (!stableGalleries.length && !previous.length) {
      cueObserver.disconnect();
      animatedCues.clear();
      return;
    }
    if (!own.ready && previous.length && own.galleries.length) return;
    if (drawn?.own===own && drawn.resultCount===own.results.size && drawn.language===WESLocale.language &&
        previous.length===own.galleries.length) return;
    drawn = {own,resultCount:own.results.size,language:WESLocale.language};
    const offsets = new Map(previous.map(node=>[node.dataset.wesGallery,railPosition(node)]));
    const vertical=previewPane.scrollTop;
    const key = revealCard || document.activeElement?.closest('[data-gallery-card]')?.dataset.galleryCard;
    cueObserver.disconnect();
    animatedCues.clear();
    previous.forEach(node=>node.remove());
    position(preview,current,snapshot(),own.galleries,(g,anchored)=>{
      const host = make('section');host.dataset.wesGallery=g.id;host.dataset.wesPreviewImage='';
      decorate(host,g,own.results.get(g.id));
      if (g.blockId && !anchored) host.prepend(make('small',tr('原段落已移除，图集位于文末。','Original paragraph removed; the gallery is at the end.','Paragraphe supprimé ; galerie en fin d’article.')));
      return host;
    });
    for (const host of preview.querySelectorAll('[data-wes-gallery]')) {
      restoreRail(host,offsets.get(host.dataset.wesGallery));
    }
    previewPane.scrollTop=vertical;
    markCards();
    const card=key&&Array.from(preview.querySelectorAll('[data-gallery-card]')).find(el=>el.dataset.galleryCard===key);
    if(card&&revealCard===key){
      const rail=card.closest('.gallery-rail');
      if(rail)rail.scrollLeft+=card.getBoundingClientRect().left-rail.getBoundingClientRect().left;
      revealCard=null;
    }
    card?.focus({preventScroll:true});
    for (const rail of preview.querySelectorAll('.gallery-rail')) railCues.get(rail)?.rebase();
    window.WESMetricsDraw?.();
  }
  function markCards() {
    for (const host of preview.querySelectorAll('[data-wes-gallery]')) {
      const active = host.dataset.wesGallery===focusedGallery;
      host.toggleAttribute('data-gallery-active',active);
      const append=host.querySelector('.gallery-add-card');
      if(append)append.hidden=!active;
      for (const card of host.querySelectorAll('[data-gallery-card]')) card.setAttribute('aria-pressed',String(active && selectedCards.has(card.dataset.galleryCard)));
    }
  }
  function refresh() {
    if (draftId !== active()?.id) {
      hideContextMenu();
      draftId=active()?.id;derivatives.clear();focusedGallery=null;revealCard=null;selectedCards.clear();multi=false;drawInspector();
    }
    add.disabled=!active()||stableGalleries.length>=G.MAX_GALLERIES;
    if (focusedGallery && !selectedGallery()) focusGallery(null);
    if (inspected !== selectedGallery()) drawInspector();
    const own = start(assetsById());
    drawPreview(own);
  }
  function pick(event) {
    const context = event.target.closest('[data-wes-gallery]');
    if (!context) return;
    const card = event.target.closest('[data-gallery-card]');
    if (card) chooseCard(context.dataset.wesGallery,card.dataset.galleryCard,event.ctrlKey||event.metaKey);
    else if (event.target.closest('.gallery-edit')) focusGallery(context.dataset.wesGallery);
  }
  const describeCard=WESGalleryGestures.sort(preview,tr,(host,id,to)=>{
    const g=stableGalleries.find(item=>item.id===host.dataset.wesGallery);
    if(!g || galleryHost(g.id)!==host || !guard())return;
    const cards=g.cards.slice(),from=cards.findIndex(c=>c.id===id);
    if(from<0 || from===to || to<0 || to>=cards.length)return;
    const nodes=host.querySelectorAll('.gallery-rail > [data-gallery-card]');
    if(nodes.length!==cards.length || cards.some((c,i)=>c.id!==nodes[i].dataset.galleryCard))return;
    cards.splice(to,0,...cards.splice(from,1));
    revealCard=id;
    commit(stableGalleries.map(item=>item===g?{...g,cards}:item));
  });
  preview.addEventListener('click',pick);
  preview.addEventListener('keydown',event=>{
    if (event.key === 'Escape' && focusedGallery && event.target.closest('[data-wes-gallery]')) {
      event.preventDefault();closeInspector();return;
    }
    const card=event.target.closest('[data-gallery-card]');
    if (!card) return;
    if ((event.shiftKey&&event.key==='F10')||event.key==='ContextMenu') {
      event.preventDefault();
      const {left,bottom}=card.getBoundingClientRect();
      openContextMenu(card,left,bottom);
      return;
    }
    if ((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='a') {
      event.preventDefault();
      focusedGallery=card.closest('[data-wes-gallery]').dataset.wesGallery;
      selectAll();
    } else if (card.tagName==='SECTION' && ['Enter',' '].includes(event.key)) {
      event.preventDefault();pick(event);
    }
  });
  function closeInspector() {
    const host=galleryHost(focusedGallery);
    hideContextMenu();
    focusGallery(null);
    host?.querySelector('.gallery-edit')?.focus({preventScroll:true});
  }
  close.onclick=closeInspector;
  previewCueButton.onclick=safely(async()=>{
    const id=focusedGallery;
    await verifiedStage();
    if(focusedGallery!==id)return;
    const replay=galleryHost(id)?.querySelector('.gallery-replay');
    if(!replay)return;
    closeInspector();replay.scrollIntoView({block:'nearest'});
    replay.focus({preventScroll:true});replay.click();
  });
  panel.addEventListener('keydown',event=>{
    if(event.key!=='Escape' || event.defaultPrevented)return;
    event.preventDefault();event.stopPropagation();closeInspector();
  });
  function hideContextMenu(returnFocus=false) {
    const card=commandMenu?.card;
    contextActions.hidden=true;
    commandMenu=null;
    if(returnFocus)card?.focus({preventScroll:true});
  }
  function renderContextMenu(entries,status='') {
    const buttons=entries.map(([label,action,tone,checked])=>{
      const item=make('button',label);
      if(tone)intent(item,tone);
      item.setAttribute('role',checked===undefined?'menuitem':'menuitemradio');
      if(checked!==undefined)item.setAttribute('aria-checked',String(checked));
      if(checked||tone==='remove'){
        const icon=make('span',checked?'✓':'×');
        icon.className='gallery-menu-mark';
        icon.setAttribute('aria-hidden','true');
        item.append(icon);
      }
      item.onclick=safely(action);
      return item;
    });
    const heading=status?make('p',status):null;
    if(heading)heading.className='gallery-context-state';
    contextActions.replaceChildren(...(heading?[heading]:[]),...buttons);
    contextActions.hidden=false;
    const {x,y}=commandMenu;
    contextActions.style.left=Math.max(0,Math.min(x,innerWidth-contextActions.offsetWidth-8))+'px';
    contextActions.style.top=Math.max(0,Math.min(y,innerHeight-contextActions.offsetHeight-8))+'px';
    (buttons.find(button=>button.getAttribute('aria-checked')==='true')||buttons[0])?.focus({preventScroll:true});
  }
  function openContextMenu(card,x,y) {
    const id=card.closest('[data-wes-gallery]').dataset.wesGallery;
    if (focusedGallery!==id || !selectedCards.has(card.dataset.galleryCard)) focusGallery(id,card.dataset.galleryCard);
    const gallery=selectedGallery();
    if(!gallery)return;
    commandMenu={card,x,y};
    const batch=selectedCards.size>1;
    const ratio=tr('画框比例','Frame ratio','Ratio du cadre');
    const fit=tr('图片适配','Image fit','Ajustement');
    const captions=tr('显示／隐藏图注','Show or hide captions','Afficher ou masquer les légendes');
    const submenu=(options,apply,current,status)=>()=>renderContextMenu([
      [tr('‹ 返回','‹ Back','‹ Retour'),root],
      ...options.map(([value,label])=>[label,()=>{
        hideContextMenu(true);apply(value);
      },null,current===undefined?undefined:value===current]),
    ],status);
    const selected=gallery.cards.filter(item=>selectedCards.has(item.id));
    const allShown=selected.every(item=>item.showCaption);
    const allHidden=selected.every(item=>!item.showCaption);
    const captionMode=allShown?'true':allHidden?'false':null;
    const editField=field=>{
      hideContextMenu();
      $(field)?.focus();
    };
    const root=()=>renderContextMenu([
      [tr('编辑所选图片','Edit selected images','Modifier les images sélectionnées'),()=>editField('galleryRatio')],
      [(batch?tr('批量设比例','Set ratios','Définir les ratios'):ratio)+' ›',
        submenu(ratios().filter(([key])=>key!=='custom'),setRatio)],
      [(batch?tr('批量设适配','Set fit on selection','Ajuster la sélection'):fit)+' ›',
        submenu(fitChoices(),key=>mutateCards({fit:key}))],
      [captions+' ›',submenu(captionChoices(),value=>mutateCards({showCaption:value==='true'}),captionMode,
        captionMode===null?tr('当前为混合状态','Mixed selection','Sélection mixte'):'')],
      ...(!batch?[[tr('编辑图注','Edit caption','Modifier la légende'),()=>editField('galleryCaption')]]:[]),
      ...(!batch?[[tr('替换图片','Replace image','Remplacer l’image'),()=>{
        hideContextMenu(true);openPicker(id,card.dataset.galleryCard);
      }]]:[]),
      ...(!batch?[[tr('只复制这张图','Copy only this image','Copier uniquement cette image'),()=>{
        hideContextMenu(true);return copySelectedCard();
      }]]:[]),
      [batch?tr('移除所选图片','Remove selected images','Retirer la sélection'):
        tr('移除此图','Remove image','Retirer l’image'),()=>{hideContextMenu(true);removeSelection();},'remove'],
      [tr('全选此图集','Select all in gallery','Tout sélectionner'),()=>{
        selectAll();editField('galleryRatio');
      }],
    ]);
    root();
  }
  contextActions.setAttribute('role','menu');
  contextActions.addEventListener('keydown',event=>{
    if(event.key==='Tab'){hideContextMenu(true);return;}
    const items=Array.from(contextActions.querySelectorAll('button'));
    const index=items.indexOf(document.activeElement);
    const moves={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1};
    if(event.key!=='Escape'&&!Object.hasOwn(moves,event.key))return;
    event.preventDefault();event.stopPropagation();
    if(event.key==='Escape')hideContextMenu(true);
    else items[moves[event.key]]?.focus({preventScroll:true});
  });
  preview.addEventListener('contextmenu',event=>{
    const card=event.target.closest('[data-gallery-card]');
    if(!card)return;
    event.preventDefault();
    openContextMenu(card,event.clientX,event.clientY);
  });
  document.addEventListener('pointerdown',event=>{if(!contextActions.contains(event.target))hideContextMenu();});
  window.addEventListener('resize',()=>hideContextMenu());
  async function verifiedStage() {
    const own = start(assetsById());
    await own.promise;
    if (own !== start(assetsById())) throw Error(tr('图集已更改，请重试。','Gallery changed. Try again.','La galerie a changé. Réessayez.'));
    return own;
  }
  async function copySelectedGallery() {
    if (!guard() || !update()) return;
    const id = focusedGallery;
    const payload = (await verifiedStage()).results.get(id);
    if (!payload?.html) throw Error(payload?.error || 'Gallery unavailable');
    await copy(payload.html,payload.plain,false,'gallery');
  }
  async function copySelectedCard() {
    if(!guard()||!update())return;
    const gallery=selectedGallery(),currentDraft=active()?.id;
    const cards=gallery?.cards.filter(card=>selectedCards.has(card.id));
    if(cards?.length!==1)return;
    const payload=await projection({...gallery,cards},assetsById());
    if(active()?.id!==currentDraft || selectedGallery()!==gallery)
      throw Error(tr('图集已更改，请重试。','Gallery changed. Try again.','La galerie a changé. Réessayez.'));
    await copy(payload.html,payload.plain,false,'gallery');
  }
  async function downloadSelectedCard() {
    if(!guard())return;
    const gallery=selectedGallery(),currentDraft=active()?.id;
    const card=gallery?.cards.find(item=>selectedCards.has(item.id));
    const asset=card&&assetsById().get(card.assetId);
    if(!asset||selectedCards.size!==1)return;
    const {data}=await picture(asset,card,gallery.alignment);
    if(active()?.id!==currentDraft || selectedGallery()!==gallery)
      throw Error(tr('图集已更改，请重试。','Gallery changed. Try again.','La galerie a changé. Réessayez.'));
    const extension=data.slice('data:image/'.length,data.indexOf(';'));
    const name=asset.name.slice(0,asset.name.lastIndexOf('.')>0?asset.name.lastIndexOf('.'):undefined);
    const filename=name+(card.output==='opaque'?'-white':card.output==='png'?'-reencoded':'');
    const link=make('a');
    link.href=data;link.download=filename+'.'+(extension==='jpeg'?'jpg':extension);
    document.body.append(link);link.click();link.remove();
  }
  function checkedPayload(own,g,allowMissing) {
    const payload = own.results.get(g.id);
    if (payload?.html) return payload;
    if (!allowMissing) throw Error(payload?.error || tr('图集未准备就绪。','Gallery is not ready.','La galerie n’est pas prête.'));
    const placeholder = make('p',payload?.error || tr('正在准备图集…','Preparing gallery…','Préparation de la galerie…'));
    return {html:placeholder.outerHTML,plain:placeholder.textContent};
  }
  function syncReaderCue(image) {
    const asset=WESGalleryMotion[image.dataset.wesReaderCue];
    const reduced=WESMotion.reduced();
    if(image.dataset.wesCueStill!==String(reduced)){
      image.dataset.wesCueStill=String(reduced);
      image.src=reduced?asset.poster:replayData(asset.gif);
    }
  }
  function appendGalleries(fragment,rendered,state,own,reader=false) {
    position(fragment,rendered,state,own.galleries,g=>{
      const source = document.createElement('template');
      source.innerHTML=checkedPayload(own,g,reader).html;
      const element=source.content.firstElementChild;element.__wesDeliveryGallery=true;
      if(reader){
        element.dataset.wesReaderGallery='';
        const icon=g.hint==='gif'&&element.querySelector(':scope > p > img');
        if(icon){
          icon.dataset.wesReaderCue=G.motionAsset(g);
          syncReaderCue(icon);
        }
      }
      return element;
    });
  }
  async function article(imageMode='embedded') {
    const rendered=current, state=snapshot(), draftId=active()?.id;
    const own=stableGalleries.length?await verifiedStage():null;
    if (current!==rendered||active()?.id!==draftId) throw Error(tr('正文已更改，请重试。','Article changed. Try again.','L’article a changé. Réessayez.'));
    const fragment=document.createElement('template');fragment.innerHTML=rendered.html;
    const decorated=WESImageHandoffPayload(fragment,rendered,state,imageMode);
    if(!own&&!state.metrics?.length) return {html:fragment.innerHTML,plain:decorated.plain};
    if(own)appendGalleries(fragment.content,rendered,state,own);
    const lines = WESVisual.lines(state.body);
    const after = new Map(),fallback = [];
    for (const g of own?.galleries||[]) {
      const index = state.blockIds.indexOf(g.blockId);
      const line = checkedPayload(own,g,false).plain;
      if (index >= 0 && lines[index]) after.set(index,[...(after.get(index)||[]),line]);
      else fallback.push(line);
    }
    const metrics=window.WESMetricsDelivery?.(fragment.content,rendered,state)||{map:new Map(),end:[],start:[]};
    const plain = [...metrics.start,...(state.body===''&&metrics.start.length?[]:lines).flatMap((line,index)=>[...(decorated?.before.get(index)||[]),line,...(decorated?.after.get(index)||[]),...(after.get(index)||[]),...(metrics.map.get(index)||[])]),...fallback,...metrics.end].join('\n');
    return {html:fragment.innerHTML,plain};
  }
  function labels() {
    const label=tr('插入图集','Insert gallery','Insérer une galerie');const caption=add.querySelector('.wes-tool-label');if(caption)caption.textContent=label;else add.textContent=label;title.textContent=label;
    importButton.textContent=tr('导入本地图片','Import from device','Importer depuis cet appareil');
    cancel.textContent=tr('取消','Cancel','Annuler');insert.textContent=tr('插入','Insert','Insérer');
    placement.labels();
    close.title=tr('关闭图集编辑','Close gallery controls','Fermer les réglages');
    close.setAttribute('aria-label',close.title);
    previewCueButton.textContent=tr('预览滑动提示','Preview swipe cue','Prévisualiser le repère');
    contextActions.setAttribute('aria-label',tr('图集图片快捷操作','Gallery image shortcuts','Raccourcis de la galerie'));
    drawInspector();refresh();
  }
  $('uiLanguage').addEventListener('change',labels);
  window.WESRefreshGalleries=refresh;
  window.WESGalleryArticle=article;
  window.WESGalleryReader=(fragment,rendered)=>{
    if (stableGalleries.length && stage) appendGalleries(fragment,rendered,snapshot(),stage,true);
    window.WESMetricsReader?.(fragment,rendered,snapshot());
  };
  labels();
})();
