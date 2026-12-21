/* position relative to the preview scroll range, not the document or text editor. */
(()=>{
 const pane=$('visualpane');
 const hud=document.createElement('div');hud.id='previewScrollProgress';hud.className='wes-scroll-progress';hud.setAttribute('aria-hidden','true');hud.setAttribute('data-wes-literal','');hud.hidden=true;
 const row=document.createElement('div');row.className='progress-top';const label=document.createElement('span');label.className='progress-label';const value=document.createElement('span');value.className='progress-value';row.append(label,value);
 const track=document.createElement('div');track.className='progress-track';const fill=document.createElement('div');fill.className='progress-fill';track.append(fill);hud.append(row,track);document.body.append(hud);
 let timer=0,frame=0,lastTop=pane.scrollTop,visible=false;
 const delay=850;
 function hide(){visible=false;hud.classList.remove('is-visible');clearTimeout(timer);timer=0;}
 function conceal(){hide();hud.hidden=true;lastTop=pane.scrollTop;}
 function geometry(){const r=pane.getBoundingClientRect();return r.width>0&&r.height>0&&pane.getClientRects().length?r:null;}
 function render(){frame=0;const r=geometry(),range=pane.scrollHeight-pane.clientHeight,top=pane.scrollTop;if(!r||range<=1){conceal();return;}if(Math.abs(top-lastTop)<.01)return;lastTop=top;
  const pct=Math.min(100,Math.max(0,Math.round(top/range*100)));label.textContent=window.WESLocale?.pair('浏览位置','Position')||'浏览位置';value.textContent=pct+'%';fill.style.width=pct+'%';hud.hidden=false;
  // Fixed overlay near the preview scrollbar, independent of preview layout or article width.
  hud.style.left=Math.max(r.left+4,r.right-hud.offsetWidth-22)+'px';hud.style.top=Math.max(r.top+4,r.bottom-hud.offsetHeight-18)+'px';hud.classList.add('is-visible');visible=true;clearTimeout(timer);timer=setTimeout(hide,delay);
 }
 pane.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(render)},{passive:true});
 // Resizing, switching workspace, or shrinking an article must never leave a stale position.
 new ResizeObserver(()=>{conceal();}).observe(pane);
 new ResizeObserver(()=>{if(visible&&pane.scrollHeight-pane.clientHeight<=1)conceal();}).observe($('phone'));
 window.addEventListener('resize',conceal,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)conceal();});
 $('uiLanguage').addEventListener('change',()=>{if(visible)label.textContent=window.WESLocale?.pair('浏览位置','Position')||'浏览位置';});
})();
