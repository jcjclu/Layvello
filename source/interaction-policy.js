/* Approved Quiet Precision role/size routing for application chrome.
   Roles are presentation metadata only, never persisted or exported.
   Never route user content or actual preview paper. Existing handlers, labels,
   selected state, modal behavior, dimensions of author objects remain authoritative. */
(()=>{
 const chrome='.workspace-header,.editorbar,#rail,.wes-edge,#leftside,#rightside,#rightText,#wholeText,.visual-actions,.direct-bar,#galleryInspector,#galleryMoreMenu,#galleryContextActions,dialog,#floatingFormat,#visualContext,#quickHelpPanel,#wesTourCard,.wes-color-popover,.moremenu,.wes-draft-actions';
 const paper='#preview,#phone,#mobilePreviewReader,#mobilePreviewArticle,#fpPaper,.wm-paper,.fp-paper,[contenteditable=true],canvas';
 const quietIds=new Set('saveDraft newDraft undo redo copy openCanvasStudio articleOperationHistory openMobilePreview quickHelpTrigger wesSettingsButton inlineReset floatReset sb-align-reset sb-bg-reset sb-ink-reset sb-size-reset sb-bold-reset sb-box-reset'.split(' '));
 const primaryIds=new Set('gptImport wesDeliveryOpen qaCopy gptApply gptErrorOK galleryInsert wmApply wmMixedApply visualInsertConfirm fpApply saveVersion wesMediaSampleOpen'.split(' '));
 const dangerIds=new Set('deleteDraft deleteCustomTemplate assetRemove qaSkip qaSkipProceed imageLeaveDiscard vcProjectDel vcPresetDel vcDel wmRemove wmDeleteLayout'.split(' '));
 const ordinaryReset=new Set('floatReset floatResetColor inlineReset clearMarks styleBlockReset styleReset removeRule qaReset vcResetCrop vcResetTone inline-color-reset inline-background-reset'.split(' '));
 const denseIds=new Set('sb-align-reset sb-bg-reset sb-ink-reset sb-size-reset sb-bold-reset sb-box-reset'.split(' '));
 const choice='.template,.media-tile,.wm-preset,.wes-theme-options button,.wes-editor-style-options button,.wes-delivery-card,.wes-workflow-stage,.gallery-pick-card,.gallery-add-card,.draft-picker-row,.wes-theme-card,.recipe-card,.wes-component-card';
 const color='.color-trigger,.color-apply,.color-clear,.swatch,.float-palette button,.color-swatch,.wes-color-popover button,.vpalette button,.vcolor button,.vcolors button,[data-color],[data-swatch]';
 function role(n){
  if(n.id==='formatGuideOpen')return 'ai';
  if(n.matches('.wm-network,.wm-image-warning'))return 'status';
  if(ordinaryReset.has(n.id))return 'quiet';
  if(n.matches(color)||n.closest('.vpalette,.vcolors,.vcolor'))return 'field';
  if(n.id==='lock'||n.matches('.wes-lock-attention'))return 'lock';
  if(dangerIds.has(n.id)||n.matches('.wes-destructive,.visual-danger,.danger,.vred'))return 'danger';
  // A symbol-only close is quiet; a labeled cancel stays a labeled secondary action.
  const glyph=n.querySelector(':scope > svg[data-wes-icon="close"]');
  if((glyph&&!n.textContent.trim())||/^[×✕✖]$/.test(n.textContent.trim())||
      n.matches('#wesSettingsClose,#wesTourClose,.wes-panel-close,.wes-kit-close,.workspace-close,.wes-image-dialog-close'))return 'close';
  if(n.matches('[data-intent=remove]')&&n.id!=='galleryClose')return 'danger';
  if(n.matches('.wes-caution'))return 'caution';
  if(n.matches(choice))return 'choice';
  if(n.id==='gptDrop')return 'drop';
  if(primaryIds.has(n.id)||n.matches('button.primary'))return 'primary';
  if(n.matches('#visualContext button,#galleryMoreMenu button,[role=menuitem],.wes-command-overflow button,.wes-preview-more-menu button,.moremenu .menu button'))return 'menu';
  if(n.hasAttribute('aria-pressed')||n.hasAttribute('aria-selected')||n.matches('[role=tab],.wm-edge-button,.wes-settings-nav button,.wes-editor-modes button'))return 'toggle';
  if(quietIds.has(n.id)||n.matches('.wm-insert-action,#rail button,.wes-preview-more > summary,#moreMenu > summary,#historyMenu > summary,.wes-draft-actions > summary,button[id$="-reset"]'))return 'quiet';
  if(n.tagName==='SUMMARY')return 'disclosure';
  return 'secondary';
 }
 function route(n){
  if(!n.isConnected||!n.closest(chrome)||n.closest(paper))return;
  const r=role(n);if(n.dataset.wesUiRole!==r)n.dataset.wesUiRole=r;
  // Whitelist only known fixed geometry families; no forcing broad button heights.
  const size=r==='close'?'close':n.matches('.wm-edge-button')?'edge':
    denseIds.has(n.id)?'dense':n.closest('#wmEditor,#wmMixedDialog,#gptDialog,#visualInsertDialog,#imageStudioHub,#floatingFormat,#canvasStudio')&&
      ['primary','secondary','menu'].includes(r)&&n.matches('button')&&!n.closest('#canvasStudio .vbody')?'regular':null;
  if(size)n.dataset.wesUiSize=size;else if(n.hasAttribute('data-wes-ui-size'))delete n.dataset.wesUiSize;
 }
 const candidates='button,summary';
 function scan(root){
  if(root.nodeType!==1||root.closest(paper))return;
  if(root.matches(candidates))route(root);
  root.querySelectorAll(candidates).forEach(route);
 }
 scan(document.body);
 // Batch after existing controllers add/replace/reparent controls (including overflow).
 new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes)scan(node);
 }).observe(document.body,{childList:true,subtree:true});
})();
