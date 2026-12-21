/* staged paragraph inline format toolbar. No DOM HTML used for user content. */
(()=>{
 const P=$('paraText'),panel=document.createElement('section');panel.id='inlineToolbar';panel.setAttribute('aria-label','选区格式');panel.className='inline-toolbar';
 const heading=document.createElement('div');heading.className='inline-heading';const label=document.createElement('span');label.textContent='选区格式';const count=document.createElement('span');count.className='inline-count';count.dataset.wesLiteral='';heading.append(label,count);panel.append(heading);
 const controls=document.createElement('div');controls.className='inline-controls';panel.append(controls);
 const buttons=[];const bold=$('boldMark'),clear=$('clearMarks'),apply=$('applyText'),oldRow=apply.parentElement;controls.append(bold);bold.dataset.mark='bold';oldRow.classList.add('inline-commit-row');const paraLabel=document.querySelector('label[for=paraText]');if(paraLabel)oldRow.prepend(paraLabel);function button(id,label,title,fn){const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;b.title=title;b.setAttribute('aria-label',title);b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=fn;controls.append(b);buttons.push(b);return b;}
 const toggles=[['italic','I','斜体'],['underline','U','下划线'],['strike','S','删除线']];for(const [k,l,t] of toggles){const b=button('inline-'+k,l,t,()=>WESE1b.applyInline(k,'toggle'));b.dataset.mark=k;b.style.cssText=k==='italic'?'font-style:italic':k==='underline'?'text-decoration:underline':'text-decoration:line-through';}
 const size=document.createElement('select');size.id='inlineSize';size.setAttribute('aria-label','局部字号');for(const n of ['',...Array.from({length:39},(_,i)=>i+10)]){const o=document.createElement('option');o.value=String(n);o.textContent=n===''?'字号':n+' px';size.append(o);}controls.append(size);size.onchange=()=>{if(size.value)WESE1b.applyInline('size',Number(size.value));size.value='';};
 const colors=document.createElement('div');colors.className='inline-colors';panel.append(colors);const paletteLabels=[];
 for(const [key,label] of [['color','文字颜色'],['background','文字背景色']]){
  const group=document.createElement('div');group.className='inline-color-group';const name=document.createElement('span');name.className='inline-color-name';name.textContent=label;
  const color=document.createElement('input');color.type='color';color.className='wes-inline-color-well';color.value=key==='color'?'#333333':'#FFF2CC';color.id='inline-'+key+'-value';color.setAttribute('aria-label',label);color.title=label;
  const kind=key==='background'?'background':'text';
  let mounted;
  function applyInlineColor(hex){
   const applied=window.WESApplyToolbarColor?window.WESApplyToolbarColor(key,hex):WESE1b.applyInline(key,hex);
   if(!applied)return false;
   color.value=hex;
   return true;
  }
  const applyColor=button('inline-'+key,'应用',label+' · 应用',()=>{
   if(applyInlineColor(color.value)){window.WESRememberColor?.(color.value,kind);mounted?.renderRecent();}
  });
  const reset=button('inline-'+key+'-reset','清除','恢复'+label,()=>WESActionFeedback.after('inline-'+key+'-reset',()=>inlineMarks,()=>WESE1b.applyInline(key,null)));
  const palettePanel=document.createElement('div');palettePanel.className='inline-palette';palettePanel.id='inline-'+key+'-palette';palettePanel.hidden=true;
  const paletteButton=document.createElement('button'),paletteBody=document.createElement('div');
  paletteButton.type='button';paletteButton.id=palettePanel.id+'-toggle';paletteButton.className='inline-palette-toggle';
  paletteButton.dataset.wesLiteral='';paletteButton.setAttribute('aria-controls',palettePanel.id);
  paletteButton.setAttribute('aria-expanded','false');
  paletteButton.addEventListener('pointerdown',event=>event.preventDefault());
  palettePanel.append(paletteBody);
  group.append(name,color,paletteButton,applyColor,reset,palettePanel);
  applyColor.classList.add('color-apply');reset.classList.add('color-clear');colors.append(group);
  function renderPalette(){
   paletteBody.replaceChildren();mounted=null;
   if(palettePanel.hidden||!window.WESArticlePalette)return;
   const picker=document.createElement('input');picker.type='color';picker.setAttribute('aria-label',paletteButton.getAttribute('aria-label'));
   mounted=WESArticlePalette(paletteBody,{kind,native:picker,value:color.value,choose:applyInlineColor});
  }
  function translatePalette(){
   const labels=key==='color'?['文字色板','Text color palette','Palette de texte']:['背景色板','Highlight palette','Palette de surlignage'];
   const title=labels[{zh:0,en:1,fr:2}[WESLocale.language]??0];
   paletteButton.title=title;paletteButton.setAttribute('aria-label',title);
   if(!paletteButton.querySelector('svg'))paletteButton.textContent='◫';
   renderPalette();
  }
  paletteLabels.push(translatePalette);translatePalette();
  function openPalette(open){
   palettePanel.hidden=!open;paletteButton.setAttribute('aria-expanded',String(open));renderPalette();
  }
  paletteButton.onclick=()=>openPalette(palettePanel.hidden);
  group.addEventListener('keydown',event=>{
   if(event.key!=='Escape'||palettePanel.hidden||event.defaultPrevented)return;
   event.preventDefault();event.stopPropagation();openPalette(false);paletteButton.focus();
  });
 }
 const bottom=document.createElement('div');bottom.className='inline-bottom';const resetAll=button('inlineReset','清除选区格式','清除选区格式',()=>WESActionFeedback.after('inlineReset',()=>[marks,inlineMarks],()=>WESE1b.applyInline('reset',null)));bottom.append(resetAll);
 const more=document.createElement('details');more.className='inline-more';const summary=document.createElement('summary');summary.textContent='更多';more.append(summary,clear);clear.textContent='清除整段局部加粗';clear.title='清除整段局部加粗';bottom.append(more);panel.append(bottom);
 const note=document.createElement('p');note.className='hint';note.textContent='清除选区格式保留段落继承样式。';more.append(note);P.before(panel);
 const css=document.createElement('style');css.textContent=`
 .inline-toolbar{border:1px solid var(--wes-border,#dce3ec);border-radius:9px;padding:9px;display:grid;gap:8px;flex-shrink:0;background:var(--wes-surface,#fff);min-width:0;}
 .inline-heading{display:flex;align-items:center;justify-content:space-between;gap:6px;color:var(--wes-muted,#405770);font-size:11px;font-weight:650;flex-wrap:wrap;}.inline-count{font-weight:400;color:var(--wes-muted,#657182);font-size:11px;}
 .inline-controls{display:flex;align-items:center;flex-wrap:wrap;gap:4px;min-width:0;}.inline-toolbar button{min-height:30px;padding:4px 7px;}.inline-controls button{width:32px;padding:0;flex:none;font-size:14px;}.inline-toolbar #boldMark{min-width:32px;font-size:14px;}.inline-controls button[aria-pressed=true]{background:var(--wes-selected,#e8f0fa);color:var(--wes-accentText,#235ea7);border-color:#7da4de;}.inline-controls select{width:auto;min-width:60px;max-width:90px;padding:5px;flex:1;height:30px;font-size:12px;}
 .inline-colors{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:6px;}.inline-color-group{display:grid;grid-template-columns:minmax(0,1fr) 28px 25px 25px;align-items:center;gap:3px;border:1px solid var(--wes-border,#e1e7ef);border-radius:6px;padding:4px;min-width:0;}.inline-color-name{font-size:10px;line-height:1.2;color:var(--wes-muted,#405770);overflow-wrap:anywhere;}.inline-color-group button{width:25px;min-height:27px;padding:0;font-size:13px;color:var(--wes-muted,#405770);}.inline-color-group button:disabled{opacity:.45;}
 .inline-palette{grid-column:1/-1;min-width:0}.inline-palette summary{cursor:pointer;font-size:11px;color:var(--wes-muted,#52657a)}.inline-palette small{display:block;margin:4px 0 2px;color:var(--wes-muted,#52657a)}.inline-palette-swatches{display:flex;flex-wrap:wrap;gap:4px}.inline-palette-swatch{min-width:23px!important;min-height:23px!important;width:23px!important;padding:0!important;border:1px solid var(--wes-border,#b6c1cf)!important}.inline-palette-swatch:focus-visible{outline:2px solid var(--wes-focus,#527aac)}.inline-bottom{display:flex;align-items:flex-start;gap:6px;flex-wrap:wrap;border-top:1px solid var(--wes-divider,#edf0f4);padding-top:6px;}.inline-bottom #inlineReset{font-size:11px;padding:3px 6px;min-height:26px;}.inline-more{flex:1;min-width:48px;font-size:11px;}.inline-more summary{cursor:pointer;color:var(--wes-muted,#52657a);min-height:26px;line-height:26px;padding:0 4px;text-align:right;}.inline-more[open]{flex-basis:100%;}.inline-more[open] summary{text-align:left;}.inline-more .hint{margin:5px 0 0;}.inline-more #clearMarks{width:100%;text-align:left;}.inline-commit-row{justify-content:space-between;align-items:center;margin:0!important;}.inline-commit-row label{margin:0;font-size:12px;}.inline-commit-row #applyText{margin-left:auto;}.inline-toolbar button:focus-visible,.inline-toolbar select:focus-visible,.inline-toolbar input:focus-visible,.inline-more summary:focus-visible{outline:2px solid var(--wes-focus,#527aac);outline-offset:2px;}
 `;document.head.append(css);
 function refresh(){const a=P.selectionStart,z=P.selectionEnd,enabled=selected>=0&&z>a&&WESSelection.boundary(P.value,a)&&WESSelection.boundary(P.value,z);for(const b of buttons){b.disabled=!enabled;if(b.dataset.mark){const ranges=inlineMarks[selected]?.[b.dataset.mark]||[];const valid=enabled&&P.value===WES.bodyLines($('body').value)[selected];b.setAttribute('aria-pressed',valid&&ranges.some(([x,y])=>x<=a&&y>=z)?'true':valid&&ranges.some(([x,y])=>x<z&&y>a)?'mixed':'false');}}const validBold=enabled&&P.value===WES.bodyLines($('body').value)[selected],br=marks[selected]||[];bold.setAttribute('aria-pressed',validBold&&br.some(([x,y])=>x<=a&&y>=z)?'true':validBold&&br.some(([x,y])=>x<z&&y>a)?'mixed':'false');const lang=WESLocale.language;count.textContent=enabled?({zh:`已选 ${Array.from(P.value.slice(a,z)).length} 字符`,en:`${Array.from(P.value.slice(a,z)).length} selected`,fr:`${Array.from(P.value.slice(a,z)).length} sélectionnés`}[lang]||''):({zh:'请选中文字',en:'Select text',fr:'Sélectionnez du texte'}[lang]||'');size.disabled=!enabled;for(const k of ['color','background'])$('inline-'+k+'-value').disabled=!enabled;}
 $('uiLanguage').addEventListener('change',()=>{refresh();paletteLabels.forEach(fn=>fn());});window.WESInlineRefresh=refresh;for(const e of ['select','keyup','pointerup','input','focus'])P.addEventListener(e,refresh);const prior=update;update=function(){const r=prior();refresh();return r};P.addEventListener('keydown',e=>{if(e.isComposing||WESE1b.isComposing()||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey)return;const k={i:'italic',u:'underline'}[e.key.toLowerCase()];if(k){e.preventDefault();e.stopPropagation();WESE1b.applyInline(k,'toggle');}});refresh();
})();
