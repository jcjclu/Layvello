/* transient free-crop geometry and local batch resize. No persistence schema change. */
(()=>{
 const el=id=>document.getElementById(id),tr=(zh,en,fr)=>({zh,en,fr}[WESLocale.language]||zh),make=(tag,cls)=>{const n=document.createElement(tag);n.dataset.wesLiteral='';if(cls)n.className=cls;return n};
 const ratio=el('cropRatio'),list=el('assetList'),frame=document.querySelector('.processing-source-frame'),box=frame.querySelector('.processing-crop-box'),settings=ratio.closest('.style-grid');
 const free=new Option('', 'free'),original=new Option('', 'original'),custom=new Option('', 'custom');ratio.prepend(original);ratio.append(new Option('3:2','1.5'),custom,free);for(const o of [free,original,custom])o.dataset.wesLiteral='';const source=()=>WESPreviewAssets().find(a=>a.id===list.value);let rect=null,key='',gesture=null,sourceData='',geometryMode='';
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const customW=make('input'),customH=make('input');for(const [n,id,v] of [[customW,'cropCustomW',4],[customH,'cropCustomH',3]]){n.type='number';n.min=1;n.max=10000;n.step=1;n.value=v;n.id=id;n.setAttribute('aria-label',id.endsWith('W')?'Ratio W':'Ratio H')}
 const customRatio=make('div','crop-custom-ratio');customRatio.append(customW,document.createTextNode(' : '),customH);settings.after(customRatio);
 function target(a){if(ratio.value==='free')return null;if(ratio.value==='original')return a.w/a.h;if(ratio.value==='custom')return clamp(Number(customW.value)||1,1,10000)/clamp(Number(customH.value)||1,1,10000);return Number(ratio.value)||a.w/a.h}
 function fit(a){const r=target(a);if(!r)return {x:0,y:0,w:a.w,h:a.h};const w=Math.min(a.w,a.h*r),h=w/r;return {x:(a.w-w)/2,y:(a.h-h)/2,w,h}}
 function modeKey(a){return ratio.value+':'+target(a)}
 function ensure(a){if(key!==a.id||sourceData!==a.data||!rect||geometryMode!==modeKey(a)){key=a.id;sourceData=a.data;geometryMode=modeKey(a);rect=fit(a)}return rect}
 window.WESManualCrop=a=>{const r=ensure(a);return {...r,ratio:target(a)||r.w/r.h}};
 window.WESLegacyCropRestore=s=>{const a=source();if(!a||!s)return;ratio.value=s.ratio;customW.value=s.customW;customH.value=s.customH;rect={x:s.rect.x,y:s.rect.y,w:s.rect.w,h:s.rect.h};key=a.id;sourceData=a.data;geometryMode=modeKey(a);update(true)};
 const fields=make('div','manual-crop-fields'),fieldMap={};customRatio.after(fields);const size=make('p','manual-crop-size');fields.append(size);
 function sized(a,r,w,h){const k=target(a);if(k){w=clamp(w,Math.min(1,k),Math.min(a.w-r.x,(a.h-r.y)*k));h=w/k}else{w=clamp(w,1,a.w-r.x);h=clamp(h,1,a.h-r.y)}return {...r,w,h}}
 for(const [k,lab] of [['x','X'],['y','Y'],['w','W'],['h','H']]){const l=make('label'),s=make('span'),i=make('input');s.textContent=lab+' (px)';i.type='number';i.step='1';i.min=k==='x'||k==='y'?'0':'1';i.id='manualCrop-'+k;l.append(s,i);fields.append(l);fieldMap[k]=i;i.addEventListener('change',()=>{const a=source();if(!a)return;const r=ensure(a),v=Math.round(Number(i.value)),kRatio=target(a);if(!Number.isFinite(v)||i.value===''){paint();return}if(k==='x')r.x=clamp(v,0,a.w-r.w);if(k==='y')r.y=clamp(v,0,a.h-r.h);if(k==='w')rect=sized(a,r,v,kRatio?v/kRatio:r.h);if(k==='h')rect=sized(a,r,kRatio?v*kRatio:r.w,v);update(true)})}
 const reset=make('button');reset.type='button';reset.id='manualCropReset';settings.prepend(reset);reset.onclick=()=>WESActionFeedback.after(reset.id,()=>rect,()=>{const a=source();if(a){rect=fit(a);key=a.id;geometryMode=modeKey(a);update(true)}});
 const ratioLabel=ratio.closest('label'),toggle=make('button','crop-mode-toggle');toggle.id='cropModeToggle';toggle.type='button';ratioLabel.after(toggle);toggle.after(reset,el('cropReset'));settings.classList.add('e504-crop-grid');let fixedRatio=ratio.value;free.hidden=true;
 toggle.onclick=()=>{if(ratio.disabled)return;if(ratio.value==='free')ratio.value=fixedRatio;else{fixedRatio=ratio.value;ratio.value='free'}ratio.dispatchEvent(new Event('change',{bubbles:true}))};
 for(const dir of ['nw','n','ne','e','se','s','sw','w']){const h=make('span','manual-handle manual-'+dir);h.dataset.handle=dir;h.setAttribute('aria-hidden','true');box.append(h)}
 function paint(){const a=source(),on=ratio.value==='free';frame.classList.toggle('is-free-crop',!!a);fields.hidden=!a;customRatio.hidden=ratio.value!=='custom';reset.hidden=!a;toggle.disabled=ratio.disabled;toggle.setAttribute('aria-pressed',String(on));if(!on)fixedRatio=ratio.value;for(const id of ['cropX','cropY','cropReset']){const n=el(id);(n.closest('label')||n).hidden=true}if(!a)return;const r=ensure(a);for(const k of Object.keys(fieldMap)){fieldMap[k].value=Math.round(r[k]);fieldMap[k].max=Math.ceil(k==='x'?a.w-r.w:k==='y'?a.h-r.h:k==='w'?a.w-r.x:a.h-r.y);}size.textContent=tr('选区','Selection','Sélection')+` · ${Math.round(r.w)} × ${Math.round(r.h)} px · ${(r.w/r.h).toFixed(2)}:1`;}
 function update(preview){paint();el('assetWidth').dispatchEvent(new Event('input',{bubbles:true}));if(preview){el('assetCrop').click();recordCrop()}}
 function pos(e,a){const r=frame.getBoundingClientRect();return {x:clamp(Math.round((e.clientX-r.left)*a.w/r.width),0,a.w),y:clamp(Math.round((e.clientY-r.top)*a.h/r.height),0,a.h)}}
 frame.addEventListener('pointerdown',e=>{const a=source();if(!a||list.disabled||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();const q=pos(e,a),r={...ensure(a)},h=e.target.dataset.handle;const inside=q.x>=r.x&&q.x<=r.x+r.w&&q.y>=r.y&&q.y<=r.y+r.h;gesture={id:e.pointerId,asset:a.id,start:q,rect:r,kind:h||(inside?'move':'draw')};frame.setPointerCapture(e.pointerId)},true);
 frame.addEventListener('pointermove',e=>{const a=source(),g=gesture;if(!a||!g||g.id!==e.pointerId||g.asset!==a.id)return;e.stopImmediatePropagation();const q=pos(e,a),r=g.rect,dx=q.x-g.start.x,dy=q.y-g.start.y,k=target(a);let l=r.x,t=r.y,b=r.y+r.h,rr=r.x+r.w;if(g.kind==='move'){l=clamp(r.x+dx,0,a.w-r.w);t=clamp(r.y+dy,0,a.h-r.h);rr=l+r.w;b=t+r.h}else if(!k){if(g.kind==='draw'){l=Math.min(q.x,g.start.x);rr=Math.max(q.x,g.start.x);t=Math.min(q.y,g.start.y);b=Math.max(q.y,g.start.y);if(rr===l||b===t)return}else{if(g.kind.includes('w'))l=clamp(r.x+dx,0,rr-1);if(g.kind.includes('e'))rr=clamp(r.x+r.w+dx,l+1,a.w);if(g.kind.includes('n'))t=clamp(r.y+dy,0,b-1);if(g.kind.includes('s'))b=clamp(r.y+r.h+dy,t+1,a.h)}}else{
 const draw=g.kind==='draw',sx=draw?(dx<0?-1:1):g.kind.includes('w')?-1:g.kind.includes('e')?1:0,sy=draw?(dy<0?-1:1):g.kind.includes('n')?-1:g.kind.includes('s')?1:0;
 const ax=draw?g.start.x:sx<0?r.x+r.w:sx>0?r.x:r.x+r.w/2,ay=draw?g.start.y:sy<0?r.y+r.h:sy>0?r.y:r.y+r.h/2;
 const maxW=sx<0?ax:sx>0?a.w-ax:2*Math.min(ax,a.w-ax),maxH=sy<0?ay:sy>0?a.h-ay:2*Math.min(ay,a.h-ay);
 const desired=draw?Math.max(Math.abs(dx),Math.abs(dy)*k):sx&&sy?(Math.abs(dx)>=Math.abs(dy)*k?r.w+sx*dx:(r.h+sy*dy)*k):sx?r.w+sx*dx:(r.h+sy*dy)*k;
 const cap=Math.min(maxW,maxH*k);if(cap<=0)return;const w=clamp(desired,Math.min(cap,Math.max(1,k)),cap),h=w/k;l=sx<0?ax-w:sx>0?ax:ax-w/2;t=sy<0?ay-h:sy>0?ay:ay-h/2;rr=l+w;b=t+h;
 }rect={x:l,y:t,w:rr-l,h:b-t};update(false)},true);
 function finish(e,cancel=false){if(!gesture||gesture.id!==e.pointerId)return;e.stopImmediatePropagation();if(cancel)rect=gesture.rect;gesture=null;update(true)}
 frame.addEventListener('pointerup',e=>finish(e),true);frame.addEventListener('pointercancel',e=>finish(e,true),true);frame.addEventListener('lostpointercapture',e=>finish(e,true),true);
 ratio.addEventListener('change',()=>{rect=null;update(true)});for(const n of [customW,customH])n.addEventListener('change',()=>{n.value=clamp(Math.round(Number(n.value)||1),1,10000);rect=null;update(true)});list.addEventListener('change',()=>{ensure(source()||{id:'',data:'',w:1,h:1});paint()});new MutationObserver(paint).observe(list,{childList:true,attributes:true,attributeFilter:['disabled']});
 const cropDialog=el('imageQuickStudio'),outputWidth=el('assetWidth'),cropTools=make('div','compose-history crop-history');
 let currentCrop=null,cropSource=null,cropPast=[],cropNext=[],restoringCrop=false;
 const undoCrop=make('button'),redoCrop=make('button');undoCrop.id='cropUndo';redoCrop.id='cropRedo';
 for(const button of [undoCrop,redoCrop])button.type='button';
 cropTools.append(undoCrop,redoCrop);settings.before(cropTools);
 function cropSnapshot(){
  const a=source();
  if(!a||!cropSource||a.id!==cropSource.id||a.data!==cropSource.data||active()?.id!==cropSource.draft)return null;
  return {ratio:ratio.value,customW:customW.value,customH:customH.value,rect:WESManualCrop(a),width:outputWidth.value};
 }
 function refreshCropHistory(){
  undoCrop.textContent=tr('撤销','Undo','Annuler');redoCrop.textContent=tr('重做','Redo','Rétablir');
  undoCrop.title=tr('撤销 · Ctrl+Z','Undo · Ctrl+Z','Annuler · Ctrl+Z');
  redoCrop.title=tr('重做 · Ctrl+Shift+Z / Ctrl+Y','Redo · Ctrl+Shift+Z / Ctrl+Y','Rétablir · Ctrl+Maj+Z / Ctrl+Y');
  const ready=cropDialog.open&&cropDialog.dataset.mode==='crop'&&!list.disabled&&!!cropSnapshot();
  undoCrop.disabled=!ready||!cropPast.length;redoCrop.disabled=!ready||!cropNext.length;
 }
 function recordCrop(){
  if(restoringCrop||gesture||!cropDialog.open||cropDialog.dataset.mode!=='crop')return;
  const next=cropSnapshot();
  if(!next||!currentCrop||JSON.stringify(next)===JSON.stringify(currentCrop))return;
  cropPast.push(currentCrop);if(cropPast.length>50)cropPast.shift();
  cropNext=[];currentCrop=next;refreshCropHistory();
 }
 function moveCropHistory(from,to){
  if(!from.length||!cropSnapshot()||list.disabled||gesture)return;
  to.push(currentCrop);currentCrop=from.pop();
  restoringCrop=true;
  try{outputWidth.value=currentCrop.width;WESLegacyCropRestore(currentCrop);WESActionFeedback.show(from===cropPast?'cropUndo':'cropRedo',from===cropPast?'undo':'redo')}
  finally{restoringCrop=false;refreshCropHistory()}
 }
 window.WESCropHistoryStart=mode=>{
  const a=mode==='crop'?source():null;
  cropSource=a?{id:a.id,data:a.data,draft:active()?.id}:null;
  cropPast=[];cropNext=[];currentCrop=cropSnapshot();refreshCropHistory();
 };
 window.WESCropHistory=()=>({past:cropPast.slice(),present:currentCrop,next:cropNext.slice()});
 undoCrop.onclick=()=>moveCropHistory(cropPast,cropNext);
 redoCrop.onclick=()=>moveCropHistory(cropNext,cropPast);
 outputWidth.addEventListener('change',recordCrop);
 cropDialog.addEventListener('close',()=>WESCropHistoryStart());
 document.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(!cropDialog.open||cropDialog.dataset.mode!=='crop'||!(e.ctrlKey||e.metaKey)||e.altKey||!['z','y'].includes(key)||
     document.querySelector('dialog:modal:not(#imageQuickStudio)')||
     e.target.matches('input:not([type=range]),textarea,[contenteditable=true]'))return;
  e.preventDefault();e.stopPropagation();
  if(key==='y'||e.shiftKey)redoCrop.click();else undoCrop.click();
 },true);
 new MutationObserver(refreshCropHistory).observe(list,{childList:true,attributes:true,attributeFilter:['disabled']});
 el('uiLanguage').addEventListener('change',refreshCropHistory);refreshCropHistory();
 // Batch resize: explicit input selection, dimensions preflight, one ZIP download.
 const quick=el('imageQuickStudio'),stage=quick.querySelector('.image-quick-stage'),right=quick.querySelector('.image-quick-controls'),footer=quick.querySelector('.image-quick-footer');const batch=make('section','batch-stage'),controls=make('section','batch-controls'),title=make('h3'),summary=make('p'),grid=make('div','batch-grid');batch.append(title,summary,grid);stage.append(batch);right.append(controls);const head=make('h3'),desc=make('p'),widthLabel=make('label'),bw=make('input'),widthText=make('span');bw.id='batchWidth';bw.type='number';bw.min=320;bw.max=2160;bw.step=1;bw.value=1080;widthLabel.append(widthText,bw);const noLabel=make('label','batch-check'),no=make('input'),noText=make('span');no.type='checkbox';no.checked=true;no.id='batchNoUpscale';noLabel.append(no,noText);const choices=make('div','batch-actions');const all=make('button'),none=make('button');all.type=none.type='button';all.id='batchAll';none.id='batchNone';choices.append(all,none);controls.append(head,desc,widthLabel,noLabel,choices);const exportBtn=make('button','primary');exportBtn.type='button';exportBtn.id='batchExport';footer.append(exportBtn);const status=make('p','batch-status');status.setAttribute('role','status');controls.append(status);let selected=new Set(),lastKey='',running=false,plan=[];
 const outDims=(a,w)=>{const ow=no.checked?Math.min(w,a.w):w,h=Math.max(1,Math.round(a.h*ow/a.w));WESAssets.dimensions(ow,h);if(h>WESAssets.MAX_HEIGHT)throw Error('Output height exceeds limit');return [ow,h]};
 function refreshBatch(){const on=quick.dataset.mode==='batch';batch.hidden=controls.hidden=exportBtn.hidden=!on;if(!on)return;const assets=WESPreviewAssets(),k=assets.map(a=>a.id).join('|');if(k!==lastKey){selected=new Set(assets.filter(a=>selected.has(a.id)).map(a=>a.id));lastKey=k}const w=Number(bw.value),valid=Number.isInteger(w)&&w>=320&&w<=2160;plan=[];grid.replaceChildren();let error=false,pixels=0;
 for(const a of assets){const card=make('label','batch-card'),img=make('img'),check=make('input'),name=make('span','batch-name'),dim=make('small');check.type='checkbox';check.checked=selected.has(a.id);check.disabled=running;check.setAttribute('aria-label',a.name);img.src=a.data;img.alt='';name.textContent=a.name;name.title=a.name;let d;try{if(valid)d=outDims(a,w)}catch(e){if(check.checked)error=true;}dim.textContent=`${a.w} × ${a.h} → ${d?d.join(' × '):'—'} px`;if(check.checked&&d){plan.push({a,w:d[0],h:d[1]});pixels+=d[0]*d[1]}check.onchange=()=>{check.checked?selected.add(a.id):selected.delete(a.id);refreshBatch();grid.querySelectorAll('input')[assets.indexOf(a)]?.focus()};card.append(img,name,dim,check);grid.append(card)}
 summary.textContent=tr('已选择','Selected','Sélection')+` ${selected.size} / ${assets.length}`;exportBtn.disabled=running||!valid||error||!plan.length||pixels>64000000||!WESVisualAssets.available();all.disabled=none.disabled=bw.disabled=no.disabled=running;status.textContent=error||pixels>64000000?tr('输出尺寸或合计像素超限，请减少图片或降低宽度。','Output dimensions or total pixels exceed limits. Reduce selection or width.','Dimensions ou pixels totaux excessifs. Réduisez la sélection ou la largeur.'):!valid?tr('请输入 320–2160 px 的整数。','Enter an integer from 320–2160 px.','Saisissez un entier de 320 à 2160 px.') : '';}
 all.onclick=()=>{selected=new Set(WESPreviewAssets().map(a=>a.id));refreshBatch()};none.onclick=()=>{selected.clear();refreshBatch()};bw.oninput=no.onchange=refreshBatch;
 // Store-only ZIP, UTF-8 names, CRC32. Bounded by 40 MiB of actual output bytes.
 function zip(files){const enc=new TextEncoder(),parts=[],central=[];let offset=0,cs=0;const crc=b=>{let c=-1;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0};for(const f of files){const n=enc.encode(f.name),b=f.bytes,c=crc(b),l=new Uint8Array(30+n.length),v=new DataView(l.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,c,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);l.set(n,30);parts.push(l,b);const z=new Uint8Array(46+n.length),d=new DataView(z.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,33,true);d.setUint32(16,c,true);d.setUint32(20,b.length,true);d.setUint32(24,b.length,true);d.setUint16(28,n.length,true);d.setUint32(42,offset,true);z.set(n,46);central.push(z);cs+=z.length;offset+=l.length+b.length}const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'})}
 exportBtn.onclick=async()=>{if(running||exportBtn.disabled)return;const rows=plan.slice();running=true;refreshBatch();const other=quick.querySelectorAll('.image-quick-tabs button,#imageQuickClose');other.forEach(b=>b.disabled=true);try{let total=0;const files=[];for(const [i,r] of rows.entries()){status.textContent=`${i+1} / ${rows.length}`;const im=new Image();im.src=r.a.data;await im.decode();const c=document.createElement('canvas');c.width=r.w;c.height=r.h;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,r.w,r.h);ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,r.w,r.h);const b=await new Promise((res,rej)=>c.toBlob(x=>x?res(x):rej(Error('PNG export failed')),'image/png'));c.width=c.height=1;total+=b.size;if(total>40*1024*1024)throw Error('ZIP exceeds 40 MiB; reduce selection or size.');const name=r.a.name.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,100);files.push({name:`${String(i+1).padStart(2,'0')}-${name}-${r.w}x${r.h}.png`,bytes:new Uint8Array(await b.arrayBuffer())})}const blob=zip(files),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='wechat-batch-resize.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);running=false;refreshBatch();status.textContent=tr('已请求下载 ZIP，请核对文件。','ZIP download requested; check the file.','Téléchargement ZIP demandé ; vérifiez le fichier.')}catch(e){running=false;refreshBatch();status.textContent=e.message}finally{other.forEach(b=>b.disabled=false)}};
 quick.addEventListener('cancel',e=>{if(running)e.preventDefault()});new MutationObserver(refreshBatch).observe(quick,{attributes:true,attributeFilter:['data-mode','open']});new MutationObserver(refreshBatch).observe(list,{childList:true});
 function locale(){original.textContent=tr('原图比例','Original ratio','Ratio original');custom.textContent=tr('自定义比例','Custom ratio','Ratio personnalisé');free.textContent=tr('自由裁切','Free crop','Recadrage libre');reset.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 1 3 6.7M3 5v7h7"/></svg><span>'+tr('重置选区','Reset selection','Réinitialiser')+'</span>';toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v13h13M3 8h13v13"/><path d="M19 3h2v2M3 19v2h2"/></svg><span>'+tr('自由裁切','Free crop','Recadrage libre')+'</span>';toggle.title=tr('切换自由裁切与固定比例','Toggle free crop and fixed ratio','Basculer libre / ratio fixe');title.textContent=tr('选择批量处理的图片','Select images to resize','Choisir les images');head.textContent=tr('批量等比缩放','Batch proportional resize','Redimensionnement proportionnel');desc.textContent=tr('仅输出新 PNG，不修改原图或插图位置。','New PNG files only; originals and placements stay unchanged.','Nouveaux PNG uniquement ; originaux et emplacements préservés.');widthText.textContent=tr('目标宽度 (px)','Target width (px)','Largeur cible (px)');noText.textContent=tr('不放大较小的图片','Do not upscale smaller images','Ne pas agrandir les petites images');all.textContent=tr('全选','Select all','Tout sélectionner');none.textContent=tr('取消全选','Clear selection','Tout désélectionner');exportBtn.textContent=tr('下载 PNG ZIP','Download PNG ZIP','Télécharger ZIP PNG');paint();refreshBatch()}
 el('uiLanguage').addEventListener('change',locale);locale();
})();
