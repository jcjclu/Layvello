/* non-destructive crop framing and output dimensions. Existing engine/export handlers remain authoritative. */
(()=>{
 const el=id=>document.getElementById(id),tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh);
 const width=el('assetWidth'),ratio=el('cropRatio'),x=el('cropX'),y=el('cropY'),list=el('assetList'),crop=el('assetCrop').closest('details');
 const make=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.dataset.wesLiteral='';return e};
 const widths=make('div','processing-widths');width.after(widths);widths.setAttribute('role','group');
 for(const w of [640,750,1080,1440,2160]){const b=make('button');b.type='button';b.textContent=w+' px';b.dataset.width=w;b.onclick=()=>{if(width.disabled)return;width.value=w;width.dispatchEvent(new Event('change',{bubbles:true}));refresh()};widths.append(b)}
 const metric=make('div','processing-metrics');metric.setAttribute('aria-live','polite');widths.after(metric);
 const warning=make('div','processing-warning');warning.setAttribute('role','status');metric.after(warning);
 const figure=make('div','processing-source');const caption=make('p','processing-caption'),frame=make('div','processing-source-frame'),image=make('img'),box=make('div','processing-crop-box');image.alt='';frame.append(image,box);figure.append(caption,frame);crop.querySelector('summary').after(figure);
 const settings=ratio.closest('.style-grid');settings.classList.add('processing-crop-settings');const output=make('p','processing-caption');el('cropExport').before(output);output.setAttribute('aria-live','polite');
 const presets=make('div','processing-crop-presets');settings.before(presets);presets.setAttribute('role','group');
 const presetWidth=1080;
 const cropPresets=[
  {id:'cropPresetPortrait',aspect:3/4,label:'3:4',name:()=>tr('竖版','Portrait','Portrait')},
  {id:'cropPresetLandscape',aspect:4/3,label:'4:3',name:()=>tr('横版','Landscape','Paysage')},
 ];
 for(const preset of cropPresets){
  const option=new Option(preset.label,String(preset.aspect));option.dataset.wesLiteral='';ratio.add(option);
  const button=preset.button=make('button');button.id=preset.id;button.type='button';
  preset.title=make('span');
  const dimensions=make('small');dimensions.textContent=`${presetWidth} × ${Math.round(presetWidth/preset.aspect)} px`;
  button.append(preset.title,dimensions);presets.append(button);
  button.onclick=()=>{
   if(button.disabled)return;
   const nextRatio=String(preset.aspect),ratioChanged=ratio.value!==nextRatio;
   width.value=String(presetWidth);
   if(ratioChanged){
    ratio.value=nextRatio;
    ratio.dispatchEvent(new Event('change',{bubbles:true}));
   }
   width.dispatchEvent(new Event('change',{bubbles:true}));
  };
 }
 const source=()=>WESPreviewAssets().find(a=>a.id===list.value);
 const metricRow=(label,value)=>{const d=make('div'),v=make('strong');d.textContent=label;v.textContent=value;d.append(v);return d};
 let currentId=null,dragging=null;
 function geometry(a){if(window.WESManualCrop)return window.WESManualCrop(a);return WESAssetAdvanced.crop(a.w,a.h,Number(ratio.value),Number(x.value)/100,Number(y.value)/100)}
 function refresh(){const a=source(),w=Number(width.value),busy=list.disabled;const change=a?.id!==currentId;currentId=a?.id;figure.hidden=!a;const title=ratio.value==='free'?tr('拖动四边或角点调整；框内移动，框外拖出新选区。','Drag edges or corners; move inside, draw a new crop outside.','Déplacez les bords ou coins ; déplacez le cadre ou tracez une nouvelle zone.'):tr('拖动角点或边缘调整大小，保持比例；框内移动。','Drag handles to resize with the ratio locked; move inside.','Redimensionnez avec les poignées, ratio verrouillé ; déplacez le cadre.');caption.textContent=title;widths.setAttribute('aria-label',tr('常用输出宽度（建议值）','Suggested output widths','Largeurs de sortie suggérées'));
 for(const b of widths.children){b.disabled=width.disabled||!a;b.setAttribute('aria-pressed',String(Number(b.dataset.width)===w))}
 presets.setAttribute('aria-label',tr('常用裁切比例','Crop presets','Formats de recadrage'));
 for(const preset of cropPresets){
  preset.title.textContent=`${preset.name()} ${preset.label}`;
  preset.button.disabled=!a||busy||width.disabled||ratio.disabled;
  preset.button.setAttribute('aria-pressed',String(Number(ratio.value)===preset.aspect&&w===presetWidth));
 }
 const none=tr('未选择图片','No image selected','Aucune image sélectionnée');warning.hidden=true;output.textContent='';width.removeAttribute('aria-invalid');let p=null,cp=null,cw=null,ch=null;
 if(a){p=geometry(a);const set=(k,v)=>box.style[k]=v+'%';set('left',p.x/a.w*100);set('top',p.y/a.h*100);set('width',p.w/a.w*100);set('height',p.h/a.h*100);frame.style.maxWidth=Math.min(480,Math.max(1,260*a.w/a.h))+'px';frame.style.setProperty('--source-ratio',String(a.w/a.h));frame.style.aspectRatio=a.w+'/'+a.h;if(image.getAttribute('src')!==a.data)image.src=a.data;
 try{cp=WESAssets.plan([a],w)}catch(e){width.setAttribute('aria-invalid','true');warning.textContent=tr('输出宽度或结果尺寸超限，请输入有效宽度（320–2160 px）。','Invalid output size. Enter a valid width (320–2160 px).','Taille invalide. Saisissez une largeur valide (320–2160 px).');warning.hidden=false;}
 try{cw=w;ch=Math.max(1,Math.round(w/(p.w/p.h)));WESAssets.plan([{id:a.id,w:cw,h:ch}],cw);output.textContent=tr('裁切输出','Crop output','Sortie recadrée')+` · ${cw} × ${ch} px`;if(w>p.w){output.textContent+=' · '+tr('将放大源图','Upscaling','Agrandissement');}}catch(e){cw=null;output.textContent=tr('裁切输出尺寸无效','Invalid crop output size','Taille de recadrage invalide')}
 if(cp&&cp.rows[0].upscale){warning.hidden=false;warning.textContent=tr('输出宽度大于源图，可能降低清晰度。','Output is wider than source; detail may be reduced.','Sortie plus large que la source ; netteté potentiellement réduite.')}
 }
 const cropMode=document.getElementById('imageQuickStudio')?.dataset.mode==='crop';if(cropMode&&a){warning.hidden=true;width.removeAttribute('aria-invalid');if(!cw){warning.hidden=false;width.setAttribute('aria-invalid','true');warning.textContent=tr('裁切输出尺寸无效','Invalid crop output size','Taille de recadrage invalide');}else if(w>p.w){warning.hidden=false;warning.textContent=tr('输出宽度大于裁切区域，可能降低清晰度。','Output is wider than the crop; detail may be reduced.','Sortie plus large que le recadrage ; netteté potentiellement réduite.');}}output.hidden=cropMode;
 metric.replaceChildren(metricRow(tr('原图','Original','Original'),a?`${a.w} × ${a.h} px`:none),metricRow(cropMode?tr('裁切输出','Crop output','Sortie recadrée'):tr('等比输出','Resize output','Sortie proportionnelle'),cropMode?(cw?`${cw} × ${ch} px`:'—'):(cp?`${cp.width} × ${cp.height} px`:'—')));
 el('assetResize').disabled=!a||busy||!cp;el('cropExport').disabled=!a||busy||!cw;frame.style.cursor=a&&!busy?'crosshair':'default';
 if(change&&a&&crop.open&&!busy)el('assetCrop').click();
 }
 function move(e){const a=source();if(!a||list.disabled)return;const r=frame.getBoundingClientRect(),p=geometry(a);const clamp=v=>Math.min(1,Math.max(0,v));const fx=a.w-p.w,fy=a.h-p.h;if(fx>0.001)x.value=Math.round(100*clamp(((e.clientX-r.left)/r.width*a.w-p.w/2)/fx));if(fy>0.001)y.value=Math.round(100*clamp(((e.clientY-r.top)/r.height*a.h-p.h/2)/fy));refresh()}
 frame.addEventListener('pointerdown',e=>{if(window.WESManualCrop||e.button!==0||list.disabled||!source())return;e.preventDefault();dragging=e.pointerId;frame.setPointerCapture(e.pointerId);move(e)});frame.addEventListener('pointermove',e=>{if(dragging===e.pointerId)move(e)});function end(e){if(dragging!==e.pointerId)return;dragging=null;el('assetCrop').click()}frame.addEventListener('pointerup',end);frame.addEventListener('pointercancel',end);frame.addEventListener('lostpointercapture',end);
 for(const input of [width,ratio,x,y]){input.addEventListener('input',refresh);input.addEventListener('change',refresh)}el('cropReset').addEventListener('click',refresh);crop.addEventListener('toggle',()=>{refresh();if(crop.open&&source()&&!list.disabled)el('assetCrop').click()});list.addEventListener('change',refresh);new MutationObserver(refresh).observe(list,{childList:true,attributes:true,attributeFilter:['disabled']});el('uiLanguage').addEventListener('change',refresh);refresh();
})();
